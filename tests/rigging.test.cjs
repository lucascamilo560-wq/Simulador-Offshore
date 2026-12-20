'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),S=require('../core.js');
const c=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync(require.resolve('../render.js'),'utf8'),c);
const R=vm.runInContext('({liftPose,lifting,stagedCargo,workLevel,socketZ,craneBases,platformWalkers,LIFT_DURATION,localFrame,deckCranePose})',c);
const diff=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for(const id of ['a','b','c','d'])for(const load of [false,true]){
 const s=S.newVoyage({role:1},()=>.01),v=s.voyage;
 v.unit=id;v.index=load?12:11;
 for(const item of [...v.out,...v.back])item.unit=id;
 s.stowage=load?[]:v.out.slice();
 Object.assign(s,{anchor:'pronto',sky:'calmo',windKnots:8});
 s.driftReports[id]={x:-.13,z:.22,elapsed:60,speed:.48,heading:40};
 S.reportDrift(s,id);S.authorize(s,id);
 const {x,z,h}=s.approachPlans[id];Object.assign(s,{x,z,h});S.stop(s);S.dp(s);
 for(let i=0;i<38;i++)S.step(s,.1);
 const pending=S.pendingLift(s);assert.ok(pending.ok,pending.msg);
 const a={...pending.anim,start:0},local=R.localFrame([s.x,0,s.z],s.h);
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
assert.equal(bag(.903).attached,false);
assert.ok(diff(bag(.95).link,bag(.895).link)>.5);
console.log('PASS — apoio, tensão, engate, manifesto, pedestais, circulação e bags');
