'use strict';
const S=require('../core'),chart=require('../ocean'),assert=require('node:assert/strict');
const run=(s,n,hold)=>{for(let j=0;j<2*n;j++)S.step(s,.5,hold)};
const sea=()=>({...S.fresh(),x:23000,z:-25000,h:0,sky:'manual',windKnots:20,windFrom:90,dpExercise:true,exerciseCurrent:1.2,exerciseFrom:90});
const answers=kind=>S.entryChecks[kind].map(()=>true);
{
 const a=sea(),b=sea(),c=sea();
 c.windFrom=270;
 run(a,60);run(b,60,{left:true});run(c,60);
 assert.ok(a.h<-.15&&c.h>.15);
 assert.equal(a.h,b.h);assert.equal(a.throttle,0);
 const s={...sea(),windKnots:0,anchor:'pronto'};
 assert.ok(S.setAnchor(s,'fundeado').ok);
 const w={...s.anchorWatch};
 run(s,50);assert.ok(S.groundSpeed(s)>.02);
 run(s,250);assert.ok(Math.abs(s.h-Math.PI/2)<.05);
 const q=S.migrate(JSON.parse(JSON.stringify(s)));
 q.exerciseFrom=270;run(q,390);
 assert.ok(Math.abs(q.h+Math.PI/2)<.05);
 assert.equal(w.x,q.anchorWatch.x);assert.equal(w.z,q.anchorWatch.z);
 assert.ok(S.dist(w,q)<64);assert.ok(S.setAnchor(q,'pronto').ok);
 assert.equal(q.anchorWatch,null);
 console.log('PASS — deriva sem governo, ferro fixo após retomada e inversão da corrente');
}
{
 const s={...S.fresh(),x:0,z:0,h:0,groundVX:0,groundVZ:5};
 const t={id:'Mercante',x:0,z:3000,h:Math.PI,speed:5};
 const q=S.aisReport(s,t);
 assert.ok(q.risk);assert.equal(q.situation,'Roda a roda');assert.equal(q.tcpa,5);
 assert.ok(q.cpa<.01);assert.equal(q.cog,180);assert.ok(Math.abs(q.sog-9.72)<.01);
 assert.equal(S.aisReport(s,{...t,h:0}).tcpa,null);
 assert.equal(S.aisReport(s,{...t,h:0,speed:3}).situation,'Alcançamento');
 const crossing=S.aisReport(s,{...t,x:3000,h:-Math.PI/2});
 assert.ok(crossing.risk);assert.equal(crossing.situation,'Cruzamento por BE');
 const moving=S.aisReport(s,{...t,vx:-1.5,vz:-5});
 assert.notEqual(moving.cog,moving.hdg);
 const away=S.aisReport(s,{...t,z:-3000});
 assert.ok(!away.risk&&away.tcpa==null);
 console.log('PASS — AIS, CPA/TCPA, roda a roda, cruzamento, alcance e afastamento');
}
{
 const s=S.newRotation({role:11,sky:'calmo'},()=>.43);
 s.voyage.index=14;s.berthId='norte1';s.berthSide='BB';s.anchor='pronto';s.moored=false;
 Object.assign(s,S.berthTarget(s.berthId,s.berthSide));s.x+=6*S.NM+1;
 assert.equal(S.hailPort(s),false);s.x-=1;
 assert.ok(S.hailPort(s));assert.equal(S.portCall(s).channel,'10');
 assert.equal(S.authorize(s,'port',[true]),false);
 Object.assign(s,S.berthTarget(s.berthId,s.berthSide));
 assert.match(S.action(s).msg,/VHF/);
 assert.ok(S.authorize(s,'port',answers('port')));
 assert.ok(S.portCall(S.migrate(JSON.parse(JSON.stringify(s)))).cleared);
 s.berthId='im3b';
 assert.equal(S.portCall(s).channel,'14');assert.equal(S.portCall(s).cleared,false);
 s.voyage.index=10;s.voyage.unit='g';delete s.berthId;
 const u=S.unitCenter('g');
 Object.assign(s,{x:u.x-S.NM,z:u.z,h:0,groundVX:0,groundVZ:0});
 assert.ok(S.startDrift(s,'g').ok);run(s,61);assert.ok(S.reportDrift(s,'g'));
 const checks=answers('offshore');
 assert.equal(S.authorize(s,'g'),false);
 assert.equal(S.authorize(s,'g',[false,...checks.slice(1)]),false);
 s.thrusterAvailable[0]=false;assert.equal(S.authorize(s,'g',checks),false);
 s.thrusterAvailable[0]=true;assert.ok(S.authorize(s,'g',checks));assert.ok(s.clearance.g);
 console.log('PASS — VHF Açu, Imbetiba e P-08, alcance, chegada, bloqueios e liberação');
}
{
 assert.equal(chart.relief(0,0),null);
 assert.equal(S.oceanDepth(S.unitCenter('g')),414);
 assert.equal(S.oceanDepth(S.ports.port),null);
 assert.ok(S.allUnits.every(u=>Number.isFinite(chart.relief(...Object.values(S.toGeo(u.x,u.z))))));
 console.log('PASS — grade ETOPO, recorte, cobertura das unidades e prioridade da carta de porto');
}
