'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),S=require('../core.js');
const c=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync(require.resolve('../render.js'),'utf8'),c);
const R=vm.runInContext('({hookGate,liftGuard,teamPosition,liftPose,lifting,stagedCargo,workLevel,socketZ,craneBases,platformWalkers,LIFT_DURATION,localFrame,deckCranePose})',c);
const diff=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
function audit(s,a,local){
 const area=R.liftGuard(s,a);
 assert.ok(area.clear,JSON.stringify([a.unit,a.load,a.item?.id]));
 const C=Math.cos(s.h),B=Math.sin(s.h);
 const deck=([x,,z])=>[(x-s.x)*C-(z-s.z)*B,(x-s.x)*B+(z-s.z)*C];
 for(let j=0;j<=60;j++){
  const q=R.liftPose(s,a,R.LIFT_DURATION*(.255+.569*j/60),local);
  assert.ok(area.unsafe(...deck(q.pos)));
  assert.ok(!q.present&&q.connected&&q.latch===0);
  for(const ship of [true,false])for(const i of [0,1]){
   const pt=R.teamPosition(s,a,q,local,ship,i,null);
   assert.ok(!area.unsafe(...deck(pt)),a.unit+' '+j+' crew '+ship+' '+i);
  }
 }
}
for(const id of ['a','b','c','d'])for(const load of [false,true]){
 const s=S.newVoyage({role:1},()=>.01),v=s.voyage;
 v.unit=id;v.index=load?12:11;
 for(const item of [...v.out,...v.back])item.unit=id;
 s.stowage=load?[]:v.out.slice();
 Object.assign(s,{anchor:'pronto',sky:'calmo',windKnots:8});
 s.x=S.unitCenter(id).x-750;s.z=S.unitCenter(id).z;
 s.driftReports[id]={x:-.13,z:.22,elapsed:60,speed:.48,heading:40};
 S.reportDrift(s,id);S.authorize(s,id,S.entryChecks.offshore.map(()=>true));
 const {x,z,h}=s.approachPlans[id];Object.assign(s,{x,z,h});S.stop(s);S.dp(s);
 for(let i=0;i<38;i++)S.step(s,.1);
 const pending=S.pendingLift(s);assert.ok(pending.ok,pending.msg);
 const a={...pending.anim,start:0},local=R.localFrame([s.x,0,s.z],s.h);
 audit(s,a,local);
 const pose=p=>R.liftPose(s,a,p*R.LIFT_DURATION,local);
 assert.equal(R.craneBases[id+'-oeste-vante'][1],R.workLevel(S.isFPSO(id)));
 assert.equal(pose(.14).connected,false);
 assert.equal(pose(.858).connected,true);
 assert.equal(pose(.881).connected,false);
 assert.equal(pose(.326).tension,1);
 assert.equal(pose(.858).tension,0);
 assert.ok(pose(.5).pos[1]>R.workLevel(S.isFPSO(id)));
 for(let i=0;i<=100;i++){
  const q=pose(i/100);
  if(i<=32)assert.ok(diff(q.pos,q.from)<1e-7);
  if(i>=75)assert.ok(diff(q.pos,q.to)<1e-7);
  if(q.tension>0)assert.ok(q.connected&&Math.abs(diff(q.hook,q.ring)-Math.hypot(.09,.594))<1e-7);
 }
 for(const p of [.198,.5,.858]){
  const q=R.lifting(s,a,p*R.LIFT_DURATION,local);
  assert.ok(q.geo.d.length&&q.geo.d.every(Number.isFinite));
  if(q.present)assert.ok(diff(q.worker,q.ring)<1.85);
 }
 const contains=anim=>R.stagedCargo(s,anim).some(e=>e.item.id===a.item.id);
 assert.equal(contains(null),load);
 assert.equal(contains(a),false);
 assert.ok(S.completeLift(s,a).ok);
 assert.equal(contains(null),!load);
 assert.equal(s.stowage.some(i=>i.id===a.item.id),load);
 assert.equal(S.completeLift(s,a).ok,false);
 let count=0;R.platformWalkers(s,1,()=>count++);assert.equal(count,4);
 s.sky='temporal';R.platformWalkers(s,1,()=>count++);assert.equal(count,4);
}
const bag=p=>R.deckCranePose({unit:'interno',k:'stores',item:{type:'bag'},load:true,i:0,start:0},p*R.LIFT_DURATION);
assert.equal(bag(.895).attached,true);
assert.ok(diff(bag(.895).link,bag(.895).hook)<.25);
assert.equal(bag(.917).attached,true);
assert.equal(bag(.953).attached,false);
assert.ok(diff(bag(.99).link,bag(.895).link)>.5);
console.log('PASS — apoio, tensão, engate, manifesto, pedestais, circulação e bags');
// Both crew members work together at the ring, then clear the moving load.
const {facilityLight,nightBeacons,shipMotion}=vm.runInContext('({facilityLight,nightBeacons,shipMotion})',c);
for(const u of S.allUnits){
 const y=R.workLevel(u.type==='fpso'),s={...S.fresh(),x:u.x+61,z:u.z,seconds:21*3600};
 assert.ok(facilityLight(u,u.x+17,y+1,u.z,0)>.85,u.id);
 assert.equal(facilityLight(u,u.x+17,y+1,u.z,1),0);
 assert.equal(facilityLight(u,u.x+61,4,u.z,0),0);
 let lamps=0;
 nightBeacons(s,[s.x,10,s.z],shipMotion(s),60,0,(x,Y,z)=>{if(Math.abs(x-u.x)<24&&Math.abs(z-u.z)<26&&Y>y)lamps++});
 assert.ok(lamps>=20,u.id);
}
for(const hand of [-1,1]){
 const s=S.newVoyage({},()=>.01);
 const item={...s.voyage.out[0],type:'container',x:hand*5.7};
 const a={item,i:0,unit:'g',start:0,load:false,voyage:true};
 const m=R.localFrame([s.x,0,s.z],s.h);
 for(const p of [.198,.868]){
  const q=R.liftPose(s,a,p*R.LIFT_DURATION,m);
  assert.ok(q.present&&q.assist>.9&&q.reach>.9&&q.latch>.99);
  assert.ok(diff(q.helper,q.worker)>.78);
  assert.ok(diff(q.helper,q.latchGrip)<1.85);
  assert.ok(diff(q.worker,q.ring)<1.6);
 }
 assert.ok(!R.liftPose(s,a,.5*R.LIFT_DURATION,m).present);
 for(let j=0;j<=1000;j++){
  const q=R.liftPose(s,a,j*R.LIFT_DURATION/1000,m);
  const [pin,tip]=R.hookGate(q.latch);
  assert.ok(Math.abs(diff(pin,tip)-.254)<1e-7);
  if(q.insertion>0&&q.insertion<.999999){
   assert.ok(q.latch>.99999&&q.tension===0);
   const [dx,dy,dz]=q.ring.map((x,k)=>x-q.hook[k]);
   const x=dx*Math.cos(q.hookYaw)-dz*Math.sin(q.hookYaw);
   assert.ok(x>=.09-1e-6&&x<=.415+1e-6);
   if(x>.124)assert.ok(dy+.163>-.242,'link below nose');
  }
 }
}
console.log('PASS — dupla de engate e iluminação das '+S.allUnits.length+' unidades');

// Independent of hull side, the crawler must have clear space to slew even
// while discharging the last load. Test the swept volume, not just endpoints.
const apron=vm.runInContext('({workApron,shoreCargo})',c);
for(const b of S.berths.filter(p=>['base','supply','imbetiba'].includes(p.kind)))for(const side of ['BB','BE']){
 const s=S.newRotation({role:11,sky:'calmo'},()=>.43);
 Object.assign(s,S.berthTarget(b.id,side),{berthId:b.id,berthSide:side,moored:true,anchor:'pronto',bulk:null});
 s.rotation.to=b.id;s.stowage=[];
 for(const type of ['container','reefer','pipes','basket','tree','container','skid','basket','container','pipes']){
  s.stowage.push(S.packStowage(s.stowage,type,'g','volta','4-B'+(s.stowage.length+1)));
 }
 Object.assign(s.voyage,{index:15,unit:'g',handled:0,back:s.stowage.slice()});
 const plan=apron.workApron(s),local=R.localFrame([s.x,0,s.z],s.h);
 for(const [i,bay] of plan.bays.entries()){
  assert.ok(Math.abs(bay.z)+3.85<plan.b.length/2);
  assert.ok(Math.abs(bay.x-plan.x)+1.95<plan.width/2);
  for(const other of plan.bays.slice(0,i))assert.ok(Math.abs(other.z-bay.z)>7.7||Math.abs(other.x-bay.x)>3.9);
 }
 for(let i=0;i<10;i++){
  const pending=S.pendingLift(s);assert.ok(pending.ok,pending.msg);
  const a={...pending.anim,start:0},item=a.item;
  audit(s,a,local);
  const radius=Math.hypot(item.w,item.l)/2;
  const away=p=>Math.hypot(p[0]-plan.base[0],p[2]-plan.base[2]);
  for(let t=0;t<=50;t++){
   const pose=R.liftPose(s,a,t*R.LIFT_DURATION/50,local);
   assert.ok(away(pose.pos)>5.5+radius,b.id+' '+side+' load '+i+' at '+t);
   assert.ok(away(pose.hook)>5.5);
  }
  const end=R.liftPose(s,a,R.LIFT_DURATION,local);
  assert.ok(S.completeLift(s,a).ok);
  const landed=R.stagedCargo(s,null).filter(e=>e.unit==='port');
  assert.equal(landed.length,i+1);
  assert.ok(diff(end.pos,landed[i].pos)<1e-6);
 }
 assert.equal(s.stowage.length,0);assert.equal(s.voyage.index,16);
}
console.log('PASS — ten mixed lifts, rotating crane clearance and quay storage at Açu and Imbetiba');
