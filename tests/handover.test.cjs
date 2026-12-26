'use strict';
const {installed,clear}=require('../tools/test-port.cjs');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),S=require('../core');
const ctx=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync(require.resolve('../render.js'),'utf8'),ctx);
const R=vm.runInContext('({localFrame,rigCamera,lifting,hoseScene,hosePose,cargoAtRest,LIFT_DURATION})',ctx);
function checkFrames(s,a){
 const local=R.localFrame([s.x,0,s.z],s.h);
 a.start=0;
 for(const p of [0,.06,.18,.4,.58,.76,.86,1]){
  const t=R.LIFT_DURATION*p;
  const cam=R.rigCamera(s,a,t,local,[],.51);
  assert.ok([...cam.eye,...cam.look].every(Number.isFinite));
  const g=a.k==='hose'?R.hoseScene(s,a,t,local):R.lifting(s,a,t,local,[]).geo;
  assert.ok(g.d.length>1000&&g.d.every(Number.isFinite));
 }
}
for(const [id,side] of [['im1a','BB'],['norte1','BE']]){
 let s=Object.assign(S.fresh(),S.berthTarget(id,side),{role:11,berthId:id,berthSide:side,moored:true,mooringLines:Array(4).fill(true),sky:'calmo',anchor:'pronto'});
 S.installBoom(s,true,true);clear(s);assert.ok(S.startMooring(s,'release',true).ok);
 for(let n=0;n<27;n++)S.step(s,.5);
 assert.ok(s.moored&&!s.dp&&s.mooringLines.filter(Boolean).length===1);
 S.step(s,.5);
 assert.ok(!s.moored&&s.dp&&s.dpHandover);
 s=S.migrate(JSON.parse(JSON.stringify(s)));
 assert.ok(s.dp&&s.dpHandover);
 assert.equal(S.setThrottle(s,30),false);assert.equal(S.setThruster(s,0,60),false);assert.equal(S.setAz(s,0,30,10),false);
 assert.equal(S.clockLimit(s),1800);s.factor=1800;
 const before=s.seconds,nav=s.navSeconds;
 S.step(s,.5);
 assert.ok(Math.abs(s.seconds-before-900)<.001);assert.ok(Math.abs(s.navSeconds-nav-.5)<.001);
 assert.ok(S.dp(s));assert.equal(s.factor,1);assert.equal(s.dp,false);
}
const sea=Object.assign(S.fresh(),{x:31000,z:-21000,sky:'variavel'});
let prev,peak=0;
for(let h=0;h<=28*24;h++){
 sea.seconds=h*3600;const w=S.seaWeather(sea);
 if(prev)assert.ok(Math.abs(w.mean-prev.mean)<3.1);
 peak=Math.max(w.mean,peak);prev=w;
}
assert.ok(peak>35);sea.seconds=53*3600;assert.ok(S.dp(sea));
for(const f of S.timeScales){sea.factor=f;assert.equal(S.serviceFactor(sea),f);assert.equal(S.timeFactor(sea),1)}
for(const [product,id,dir] of [['water','a',-1],['cement','b',1],['diesel','g',-1]]){
 let s=Object.assign(S.fresh(),S.berthTarget('bport','BB'),{role:1,sky:'calmo',anchor:'pronto',moored:true,berthId:'bport',berthSide:'BB',stage:4,stowage:[]});
 s.bulk=S.parcel(product,'bport',id);
 const order=S.generateService('cement',()=>.2).order;
 s.serviceOrder=Object.assign(order,{units:[id],phase:'load'});
 assert.ok(S.task(s,2));s.factor=1800;S.step(s,.5);assert.ok(!s.task.ready);
 const receive=S.action(s).anim;assert.equal(receive.k,'hose');checkFrames(s,receive);
 assert.ok(!s.pump&&!s.hose&&s.bulk.loaded===0);
 assert.ok(S.completeLift(s,receive).ok);assert.ok(s.hose&&s.task.ready);
 assert.ok(!S.startMooring(s,'release').ok);
 assert.ok(!S.completeLift(s,receive).ok);
 assert.ok(S.action(s).ok&&s.pump);
 for(let i=0;i<26;i++)S.step(s,.5);
 assert.equal(s.bulk.loaded,s.bulk.total);
 assert.ok(S.completeLift(s,S.action(s).anim).ok);
 assert.ok(s.bulk.received&&!s.hose);
 const u=S.unitCenter(id);
 Object.assign(s,{x:u.x-800,z:u.z,moored:false,stage:5,berthId:null,factor:1});
 order.phase='approach';
 s.driftReports[id]={x:.16*dir,z:.11,speed:.4,heading:70,elapsed:60};
 assert.ok(S.reportDrift(s,id));assert.ok(S.authorize(s,id,S.entryChecks.offshore.map(()=>true)));
 Object.assign(s,S.workPoint(s,id),{h:s.approachPlans[id].h});assert.ok(S.dp(s));
 const bag=S.pendingLift(s).anim;
 assert.equal(bag.k,'references');assert.equal(S.hoseJob(s),null);
 checkFrames(s,bag);
 s.x+=20;assert.ok(!S.completeLift(s,bag).ok);s.x-=20;
 assert.equal(order.phase,'approach');assert.ok(!s.referenceDelivery);
 assert.ok(S.completeLift(s,bag).ok);assert.ok(!S.completeLift(s,bag).ok);
 assert.equal(order.phase,'work');assert.equal(s.stowage.length,0);
 assert.equal(R.cargoAtRest(s,null).filter(e=>e.item?.reference).length,1);
 const job=S.action(s).anim;
 assert.equal(job.k,'hose');assert.equal(job.item.product,product);checkFrames(s,job);
 assert.equal(s.bulk.sent,0);assert.ok(!s.pump&&!s.hose);
 assert.ok(S.completeLift(s,job).ok);
 assert.equal(s.pump,false);assert.ok(S.action(s).ok&&s.pump);
 s.factor=1800;for(let i=0;i<26;i++)S.step(s,.5);
 assert.equal(s.bulk.sent,s.bulk.total);
 const back=S.action(s).anim;assert.ok(!back.load&&s.hose&&!s.pump);
 checkFrames(s,back);assert.ok(S.completeLift(s,back).ok);
 assert.equal(S.current(s)[3],"recoverBag");
 const ref=S.action(s).anim;assert.ok(ref.load&&ref.k==="references");checkFrames(s,ref);
 assert.equal(R.cargoAtRest(s,ref).some(q=>q.item?.reference),false);
 assert.ok(S.completeLift(s,ref).ok);assert.ok(!S.completeLift(s,ref).ok);
 assert.ok(!s.referenceDelivery&&s.referencesAboard&&s.bulk.delivered&&!s.hose&&s.dp&&s.dpHandover&&s.factor===1);
}
console.log('PASS — DP, relógio, clima, bag e mangotes nos dois sentidos');
