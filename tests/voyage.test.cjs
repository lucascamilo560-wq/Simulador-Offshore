'use strict';
const {installed,clear}=require('../tools/test-port.cjs');
const S=require('../core.js'),assert=require('node:assert/strict');
const run=(s,t)=>{for(let i=0;i<2*t;i++)S.step(s,.5)};
function ok(a){assert.ok(a.ok,a.msg)}
function transfer(s,n){
 for(let i=0;i<n;i++){
  const a=S.pendingLift(s);ok(a);
  const count=s.stowage.length;
  ok(S.completeLift(s,a.anim));
  assert.equal(S.completeLift(s,a.anim).ok,false);
  if(a.anim.k==='crew'){
   assert.equal(a.anim.item.type,'personnel');
   assert.equal(s.stowage.length,count);
   assert.equal(s.voyage.crewChange.embarked,15);
   assert.equal(s.voyage.crewChange.disembarked,15);
  }else if(a.anim.item.type!=='bag')assert.equal(s.stowage.length,count+(a.anim.load?1:-1));
 }
}
function cables(s,tie){
 if(!tie&&s.boom.phase!=='cleared')clear(s);
 ok(S.action(s));assert.ok(s.mooringOp);
 run(s,15);if(tie)installed(s);assert.equal(s.moored,tie);assert.equal(s.mooringOp,null);
 if(!tie){assert.ok(s.dp);assert.ok(S.dp(s));s.u=s.w=0}
}
function route(s,id){
 const path=S.plotPassage(s,id,S.navDestination(s,id));
 assert.ok(path.length,'No passage to '+id);
 for(let i=0;i<path.length;i++)assert.ok(S.clearLeg(path[i-1]||s,path[i],path[i].lateral?S.dockHeading:undefined),path[i].name);
}
const resume=s=>S.migrate(JSON.parse(JSON.stringify(s)));
for(const a of Object.values(S.anchorage)){
 assert.ok(S.inZone(a,a.id));assert.equal(S.terrainDepth(a.x,a.z),0);
 assert.ok(!S.inZone(S.ports.port,a.id));
 if(a.selectable)route({...S.fresh(),...S.ports.port},a.id);
 else assert.equal(S.navDestination(S.fresh(),a.id),null);
}
assert.equal(S.inZone({...S.anchorage.interno,x:S.anchorage.interno.x+81},'interno'),false);
for(const isle of S.macae.features.filter(a=>a.type==='island')){
 const [x,z]=isle.t[0].reduce(([x,z],i)=>[x+isle.p[i][0]/3,z+isle.p[i][1]/3],[0,0]);assert.ok(S.terrainDepth(x,z)>0);
}
console.log('PASS — áreas de fundeio, ilhas sólidas e derrotas locais');
for(const [j,zone] of ['externo','alfa','delta','alfa'].entries()){
 let s=S.newVoyage({},()=>.01+j*.25);
 const v=s.voyage,u=v.unit;
 assert.equal(u,'abcd'[j]);assert.equal(S.setAnchor(s,'peado').ok,false);
 transfer(s,1);transfer(s,1);s=resume(s);
 assert.equal(s.voyage.handled,1);transfer(s,1);transfer(s,1);ok(S.action(s));route(s,'port');
 assert.equal(S.action(s).ok,false);
 function atPort(){Object.assign(s,S.ports.port,{h:S.dockHeading,u:0,w:0,groundVX:0,groundVZ:0});
 assert.ok(S.hailPort(s));assert.ok(S.authorize(s,'port',S.entryChecks.port.map(()=>true)));cables(s,true)}
 atPort();transfer(s,2);assert.equal(s.stowage.length,0);
 transfer(s,v.out.length);assert.equal(s.stowage.length,v.out.length);
 assert.equal(S.current(s)[3],'vts');clear(s);cables(s,false);
 assert.equal(S.action(s).ok,false);route(s,u);
 Object.assign(s,S.portEntry);ok(S.action(s));assert.equal(S.action(s).ok,false);
 const center=S.unitCenter(u);
 Object.assign(s,{x:center.x-850,z:center.z,h:0});ok(S.startDrift(s,u));run(s,61);
 assert.ok(S.reportDrift(s,u)&&S.authorize(s,u,S.entryChecks.offshore.map(()=>true)));const pos=S.workPoint(s,u);
 Object.assign(s,{x:pos.x,z:pos.z,h:s.approachPlans[u].h});assert.ok(S.dp(s));run(s,3);const first=S.action(s);ok(first);assert.equal(first.anim.k,'references');transfer(s,1);
 S.dp(s);assert.equal(S.pendingLift(s).ok,false);S.dp(s);
 transfer(s,v.out.length);transfer(s,v.back.length);s=resume(s);
 assert.equal(s.stowage.length,v.back.length);assert.equal(S.current(s)[3],"recoverBag");transfer(s,1);ok(S.action(s));assert.ok(s.dp);assert.ok(S.dp(s));route(s,'port');
 atPort();transfer(s,v.back.length);assert.equal(s.stowage.length,0);
 assert.equal(S.action(s,'bravo').ok,false);ok(S.action(s,zone));route(s,zone);cables(s,false);
 ok(S.setAnchor(s,'pronto'));assert.equal(S.setAnchor(s,'fundeado').ok,false);
 const a=S.anchorage[zone];s.x=a.x;s.z=a.z;s.u=2;assert.equal(S.setAnchor(s,'fundeado').ok,false);s.u=0;
 ok(S.setAnchor(s,'fundeado'));s=resume(s);assert.equal(S.current(s)[5],6);
 ok(S.action(s));assert.equal(S.nearbyTraffic(s).length,3);
 run(s,330);assert.ok(s.voyage.encounter.failed);ok(S.action(s));
 S.headingHold(s,18);run(s,70);S.headingHold(s,0);run(s,300);
 assert.equal(s.voyage.encounter.passed,3,JSON.stringify(s.voyage.encounter));
 ok(S.action(s));assert.equal(S.current(s)[3],'done');assert.equal(s.voyages,1);
 const next=S.newVoyage(s,()=>.01+j*.25);assert.notEqual(next.voyage.unit,u);assert.notEqual(next.voyage.out[0].type,v.out[0].type);
 console.log('PASS — seis missões, retomada, '+center.id+' / '+zone+' / três passagens');
}
