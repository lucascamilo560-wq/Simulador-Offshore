'use strict';
const {installed,clear}=require('../tools/test-port.cjs');
const S=require('../core'),assert=require('node:assert/strict');
let s=S.newRotation({role:11,sky:'calmo'},()=>.62);
const step=seconds=>{for(let t=0;t<seconds;t+=.5)S.step(s,Math.min(.5,seconds-t))};
const phase=()=>S.current(s)[3];
const run=()=>{
 if(phase()==='dock'){assert.ok(S.hailPort(s));if(S.portCall(s).wait){s.seconds=S.portCall(s).ready;step(.5)}assert.ok(S.authorize(s,'port',S.entryChecks.port.map(()=>true)))}
 if(phase()==='vts'){clear(s);return}
 if(['depart','repair'].includes(phase())&&s.boom?.phase==='secured')clear(s);
 const p=S.pendingLift(s);
 const a=p?.ok?S.completeLift(s,p.anim):S.action(s);
 assert.ok(a.ok,phase()+' '+a.msg);
 if(s.mooringOp)step(14);
 installed(s);
 if(s.dpHandover){assert.ok(s.dp);assert.ok(S.dp(s));s.u=s.w=0}
};
const steady=()=>{
 let id=s.voyage.unit,u=S.unitCenter(id);
 S.stop(s);Object.assign(s,{x:u.x-710,z:u.z,h:0,u:0,w:0,yaw:0});
 s.driftReports[id]={x:-.12,z:.1,elapsed:60,heading:40,speed:.2};
 assert.ok(S.reportDrift(s,id));assert.ok(S.authorize(s,id,S.entryChecks.offshore.map(()=>true)));
 const {x,z,h}=s.approachPlans[id];Object.assign(s,{x,z,h});S.dp(s);step(3);
 assert.ok(S.station(s,id).ready,JSON.stringify(S.station(s,id)));
};
assert.equal(S.shipMinutes(s),480);assert.equal(phase(),'crew');
const seen=new Set(),parcels=new Set();
const previousTeam=s.rotation.team.slice();let team;
let paused=false,relief=false,repair=false;
for(let i=0;i<550&&phase()!=='done';i++){
 const r=s.rotation,v=s.voyage,b=s.bulk;
 seen.add(r.kind);
 if(!team&&phase()==='stores'){team=r.team;assert.equal(team.length,15);assert.ok(team.every(m=>!previousTeam.some(k=>k.full===m.full)))}
 if(phase()==='dock'){
  if(!repair&&v.index===14){
   s.damage=40;assert.ok(S.requestRepair(s));assert.equal(s.berthId,'navship');repair=true;
  }
  const {x,z,h}=S.berthTarget(s.berthId,s.berthSide);
  Object.assign(s,{x,z,h,u:0,w:0,yaw:0,anchor:'pronto'});
 }else if(phase()==='supplyIn'||phase()==='supplyOut'){
  const load=phase()==='supplyIn';
  assert.equal(b.stock,load?0:b.total);parcels.add(b.type);
  run();run();s.factor=1800;step(1);
  assert.ok(b.stock>0&&b.stock<b.total);assert.equal(b.stock,b.loaded-b.sent);
  if(!load&&!paused){
   const stock=b.stock;
   s.sky='manual';s.windKnots=28;step(.5);
   assert.equal(phase(),'recall');assert.ok(s.dp);assert.ok(S.dp(s));assert.equal(s.hose,false);assert.equal(s.clearance[v.unit],false);
   assert.equal(S.authorize(s,v.unit),false);s.windKnots=11;step(1);assert.equal(phase(),'recall');
   s.x-=700;step(1);assert.equal(phase(),'dp');assert.ok(!s.driftReports[v.unit]);steady();run();
   assert.equal(phase(),'supplyOut');assert.equal(b.stock,stock);
   assert.ok(b.stock>0&&b.stock<b.total);run();run();paused=true;s.factor=1800;
  }
  step(16);assert.equal(b.stock,load?b.total:0);s.factor=1;
 }else if(phase()==='dp'){
  if(r.number===1){
   Object.assign(s,{x:29000,z:-24222});
   const clock=s.seconds;
   const jump=S.seaJump(s,5,true);
   assert.ok(jump.ok,jump.msg);assert.ok(Math.abs(S.approachDistance(s)-5*S.NM)<1e-6);
   assert.ok(Math.abs(s.seconds-clock-jump.metres/S.NM*300)<1e-6);
  }
  steady();
 }else if(phase()==='drop'){
  Object.assign(s,{x:S.anchorage[v.zone].x,z:S.anchorage[v.zone].z,anchor:'pronto',u:0,w:0});
  assert.ok(S.setAnchor(s,'fundeado').ok);continue;
 }else if(phase()==='provisions'){relief=true}
 if(phase()==='dispatch'&&r.number===3&&!relief){s.seconds+=14*86400;continue}
 if(phase()==='dispatch'&&r.number===5&&S.rotationTime(s)<S.rotationLength){s.seconds+=15*86400;continue}
 run();
 if(i%8===0)s=S.migrate(JSON.parse(JSON.stringify(s)));
}
assert.equal(phase(),'done');assert.equal(s.rotation.repairs,1);assert.equal(s.damage,0);
assert.equal(seen.size,4);assert.equal(parcels.size,3);assert.ok(paused&&relief);
assert.equal(s.rotation.completed,5);assert.equal(s.voyage.crewChange.embarked,15);assert.ok(S.inZone(s,'interno'));
const date=S.shipDate(s),time=s.seconds,last=s.rotation.visits.slice(-3);
assert.equal(s.rotation.team.length,15);
assert.ok(s.rotation.team.every(m=>!team.some(k=>k.full===m.full)));
s=S.migrate(JSON.parse(JSON.stringify(s)));run();
assert.equal(phase(),'stores');assert.equal(S.shipDate(s),date);assert.equal(s.seconds,time);
assert.equal(s.rotation.tour,2);assert.equal(s.rotation.teamNumber,2);assert.equal(S.seaDay(s),1);
assert.ok(!last.includes(s.voyage.unit));assert.equal(s.stowage.length,0);
console.log('PASS — 15 substitutos, data contínua e histórico do segundo embarque');
console.log('PASS — 28 dias, 5 ordens, 3 produtos, interrupção, salto, fundeios, apoio, ATLAS e troca de turma');
for(const side of ['BB','BE']){
 const t=S.berthTarget('im3b',side);s={...S.fresh(),...t,berthId:'im3b',berthSide:side};
 s.h-=Math.PI*2;
 assert.equal(S.berthReading(s).side,side);assert.equal(S.berthCheck(s),'');
 assert.equal(S.berthReading(s).facing,side==='BB'?'proa para fora':'proa para dentro');
 s.h+=Math.PI;assert.match(S.berthCheck(s),/ordem por/);
 s.h=t.h;Object.assign(s,S.pierPoint(S.berthById('im3b'),10.56,20));assert.match(S.berthCheck(s),/marca/);
}
console.log('PASS — P3B, proa para fora com BB, para dentro com BE e erro longitudinal');
for(const loss of ['','emborcamento','naufrágio']){
 s=S.newRotation({});s.balance={loss,tons:650,water:S.holds.map(()=>0),breaches:[],elapsed:0,sink:0,heel:0,rate:0};
 assert.ok(S.abandon(s));step(1);
 for(let j=0;j<90&&s.rescue.stage!=='done';j++){
  S.rescueAction(s);step(1);
  const e=s.rescue;
  assert.equal(e.water+e.aboard+e.safe.reduce((a,b)=>a+b),15);
 }
 assert.equal(s.rescue.stage,'done');
}
console.log('PASS — bote, balsas, abandono após perda e conferência dos 15');

s=S.newRotation({sky:'calmo'},()=>.5);s.voyage.index=10;
Object.assign(s,{x:28192,z:-78000,h:0,anchor:'peado',u:4,throttle:55});
s.rotation.leg={index:8};step(.5);
assert.ok(S.transitContact(s));assert.equal(S.seaJump(s,10).ok,false);
const contact=S.transitContact(s);assert.ok(S.nearbyTraffic(s).some(n=>n.id===contact.id));
s=S.migrate(JSON.parse(JSON.stringify(s)));assert.deepEqual(S.transitContact(s),contact);
s.rotation.contact=null;s.seconds=62990;
const dateBefore=S.shipDate(s),jump=S.seaJump(s,10,true);
assert.ok(jump.ok);assert.notEqual(dateBefore,S.shipDate(s));assert.ok(Math.abs(S.approachDistance(s)/S.NM-10)<1e-7);
console.log('PASS — encontro na derrota, persistência e salto de 10 MN com virada de data');
// Check all campaign quay / platform / anchorage combinations against the local map.
function route(origin,id,berthId){
 const boat={...S.newRotation({},()=>.17),...origin,berthId};
 const dest=S.navDestination(boat,id),points=S.plotPassage(boat,id,dest);
 assert.ok(points.length&&S.dist(points.at(-1),dest)<.01);
 assert.ok(points.every((p,i)=>S.clearLeg(points[i-1]||boat,p,p.lateral?p.h:undefined)),[origin.id,id,berthId].join('/'));
}
for(const b of S.berths.filter(b=>['base','supply','imbetiba','repair'].includes(b.kind))){
 const t=S.berthTarget(b.id);
 for(const id of Object.keys(S.missionIds)){
  const u=S.unitCenter(id);
  route(t,id);route({...u,x:u.x-52},'port',b.id);
 }
 for(const id of ['alfa','delta','externo','interno']){
  route(t,id);route(S.anchorage[id],'port',b.id);
 }
}
console.log('PASS — derrotas entre berços, unidades e fundeadouros');
