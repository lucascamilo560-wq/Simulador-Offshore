'use strict';
const assert=require('node:assert/strict'),S=require('../core');
const close=(v,w)=>assert.ok(Math.abs(v-w)<1e-6,v+' vs '+w);
const nm=S.NM;
const openSea=()=>({...S.fresh(),x:180000,z:-170000,h:0,factor:1200,sky:'calmo',anchor:'pronto'});
for(const [miles,rate] of [[3.1,1200],[3,20],[2.01,20],[2,5],[1.01,5],[1,3],[1001/nm,3],[1000/nm,1],[.5,1]]){
 for(const id of ['g','k']){
  const u=S.unitCenter(id),s={...openSea(),x:u.x-miles*nm,z:u.z};
  assert.equal(S.timeFactor(s),rate,id+' at '+miles+' NM');
  assert.equal(S.serviceFactor(s),rate);
  s.factor=5;assert.equal(S.timeFactor(s),Math.min(rate,5));
 }
 const s=openSea();
 s.plot={points:[{x:s.x,z:s.z+miles*nm}]};
 assert.equal(S.timeFactor(s),Math.max(3,rate));
}
for(const id of Object.keys(S.missionIds)){
 const u=S.unitCenter(id),s={...openSea(),x:u.x-2*nm-1,z:u.z};
 assert.equal(S.startDrift(s,id).ok,false);
 s.driftReports[id]={x:-.2,z:.1,elapsed:60};
 assert.equal(S.reportDrift(s,id),false);
 s.x+=1;assert.ok(S.reportDrift(s,id));
 s.x-=1;assert.equal(S.authorize(s,id),false);
 s.x+=1;assert.ok(S.authorize(s,id,S.entryChecks.offshore.map(()=>true)));
}
for(const p of [...Object.values(S.anchorage),...S.berths.map(b=>S.berthTarget(b.id))]){
 const s={...openSea(),x:p.x,z:p.z};
 assert.equal(S.clockLimit(s),1,p.name);assert.equal(S.timeFactor(s),1);
}
for(const p of [S.portEntry,{x:3450,z:3100},{x:-150,z:650},S.practiceStart]){
 const s={...openSea(),x:p.x,z:p.z};
 assert.equal(S.clockLimit(s),3);
 S.step(s,.1);assert.equal(s.factor,3);
}
for(const b of S.berths)for(const side of ['BB','BE']){
 const p=S.berthTarget(b.id,side),s={...openSea(),berthId:b.id,berthSide:side,z:p.z};
 for(const [d,rate] of [[201,3],[200,1],[50,1]]){
  s.x=p.x+d;assert.equal(S.clockLimit(s),rate,b.id+' '+d);
 }
}
const f11=S.anchorage.interno;
for(const d of [199,200,201])assert.equal(S.clockLimit({...openSea(),x:f11.x+d,z:f11.z}),d>200?3:1);
// Approach each threshold at cruise speed in a single accelerated frame.
for(const [distance,limit] of [[3*nm,20],[2*nm,5],[nm,3]]){
 const s=openSea();s.throttle=100;s.u=8;
 s.plot={points:[{x:s.x,z:s.z+distance+1}]};
 S.step(s,.5);
 assert.equal(s.factor,limit);
 assert.ok(s.seconds<.6+limit*.5);
 delete s.plot;S.step(s,.1);assert.equal(s.factor,limit);
}
console.log('PASS — caps at waypoints, platforms, anchorages, port entrances, 33 berths and drift VHF range');
const returning=(berth,side)=>{
 const s=S.newRotation({role:11,sky:'calmo'},()=>.43),u=S.unitCenter('g');
 Object.assign(s,{x:u.x-52,z:u.z-12,moored:false,anchor:'pronto',seconds:62000,berthId:berth,berthSide:side,bulk:null,throttle:65,u:5,factor:600});
 s.voyage.index=14;s.voyage.unit='g';s.rotation.to=berth;s.stowage=s.voyage.back;
 s.clearance.g=true;return s;
};
const length=(s,points)=>points.reduce((n,p,i)=>n+S.dist(points[i-1]||s,p),0);
for(const berth of ['norte1','im3b'])for(const side of ['BB','BE'])for(const miles of [10,5]){
 let s=returning(berth,side);
 const target=S.berthTarget(berth,side),date=S.shipDate(s),clock=s.seconds,log=s.runMetres;
 const total=length(s,S.plotPassage(s,'port',S.navDestination(s,'port')));
 const before=JSON.stringify(s),preview=S.seaJump(s,miles);
 assert.ok(preview.ok,preview.msg);assert.equal(JSON.stringify(s),before);
 const j=S.seaJump(s,miles,true);assert.deepEqual(j,preview);
 assert.equal(s.voyage.index,14);assert.equal(s.berthId,berth);assert.equal(s.berthSide,side);
 assert.deepEqual(s.stowage,s.voyage.back);assert.equal(s.factor,1);
 assert.ok(!s.dp&&!s.guide&&!s.throttle&&!s.u&&!s.w);
 assert.notEqual(S.shipDate(s),date);close(s.seconds-clock,300*j.metres/nm);
 close(s.runMetres-log,j.metres);close(S.dist(s,target),miles*nm);
 close(length(s,s.plot.points)+j.metres,total);
 close(S.dist(s.plot.points.at(-1),target),0);
 assert.ok(s.plot.points.every((p,i)=>S.clearLeg(s.plot.points[i-1]||s,p,p.lateral?p.h:undefined)));
 if(berth==='im3b')assert.equal(s.plot.points[0].name,miles===10?'Leste de Santana':'Imbetiba · acesso');
 assert.ok(!S.seaJump(s,miles,true).ok);
 s=S.migrate(JSON.parse(JSON.stringify(s)));close(S.dist(s,target),miles*nm);
 assert.equal(s.plot.points.at(-1).id,'port');
}
for(const change of [{dp:true},{grounded:true},{rescue:{}},{hose:true},{engines:[false,true]},{balance:{tons:4,breaches:[]}}]){
 const s=Object.assign(returning('im3b','BB'),change),prev=JSON.stringify(s);
 assert.ok(!S.seaJump(s,5,true).ok);assert.equal(JSON.stringify(s),prev);
}
const initial=returning('norte1','BB');initial.voyage.index=4;
assert.equal(S.jumpTarget(initial),null);assert.equal(S.seaJump(initial,5).ok,false);
console.log('PASS — 5/10 NM return legs, clock, route, reload, BB/BE, guards and manifest');
{
 const u=S.unitCenter('g'),s={...openSea(),x:u.x-2.5*nm,z:u.z,factor:1800};
 S.step(s,.1);assert.equal(s.factor,20);
 S.selectTime(s,1800);S.step(s,.005);assert.equal(s.factor,1800);
 s.x=u.x-1.5*nm;S.step(s,.02);assert.equal(s.factor,5);
 S.selectTime(s,120);S.step(s,.03);assert.equal(S.timeFactor(s),120);
 s.x=u.x-800;S.step(s,.02);assert.equal(s.factor,1);
 S.selectTime(s,60);S.step(s,.03);assert.equal(s.factor,60);
 s.x=u.x-4*nm;S.step(s,.02);assert.equal(s.factor,60);
 s.x=u.x-800;S.step(s,.02);assert.equal(s.factor,1);
 const port={...openSea(),...S.portEntry};
 S.step(port,.1);assert.equal(port.factor,3);
 S.selectTime(port,1200);S.step(port,.01);assert.equal(S.timeFactor(port),1200);
}
console.log('PASS — redução por faixa, aceleração manual e nova aproximação');
