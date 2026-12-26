'use strict';
const S=require('../core'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const R=vm.runInContext('({swimmerTrack,survivalScene,crewLook,portrait,planRiggers,rigFoot,rigCamera,holdDeck,localFrame,lifting,deckTracks,transitTime,LIFT_DURATION})',c);
for(const teamNumber of [0,1,2,9]){
 const s=S.newRotation({});s.rotation.teamNumber=teamNumber;
 const people=S.roster.map((m,i)=>R.portrait(i,R.crewLook(s,i)));
 assert.equal(new Set(people.map(p=>[p.height,p.width,p.style,p.beard].join())).size,15);
 assert.ok(new Set(people.map(q=>q.style)).size>=5);
}
console.log('PASS — 15 perfis físicos em quatro trocas de turma');
{
 const s=S.newRotation({});s.sky='calmo';s.windKnots=3;
 Object.assign(s,S.berthTarget('bport','BB'),{moored:true,berthId:'bport',stowage:[]});
 const local=R.localFrame([s.x,0,s.z],s.h),item={type:'container',x:-5.7,z:-18,w:2.52,l:6.04};
 const id=S.dutyWatch(s)==='A'?4:6;
 R.holdDeck(s,id,.5,-38,0,0,0);
 const a={load:true,k:'take',voyage:true,unit:'port',i:0,item,start:0,elapsed:0,eyes:true};
 R.planRiggers(s,a);
 assert.equal(R.rigFoot(a,0,0).z,-38);
 let previous;
 // Sample real seconds including the walk from the prior bay.
 a.walkTime=0;
 for(let j=0;j<=240;j++){
  const time=a.elapsed;
  const cam=R.rigCamera(s,a,time,local,null,.48);
  assert.ok([...cam.eye,...cam.look].every(Number.isFinite));
  const result=R.lifting(s,a,time,local);
  assert.ok(result.geo.d.length>0);
  const current=R.deckTracks.get(s).get(id);
  if(previous)assert.ok(Math.hypot(current.x-previous.x,current.z-previous.z)<1.6);
  previous=current;
  if(a.elapsed>=R.LIFT_DURATION)break;
  const dt=.25,wait=Math.min(a.walkDelay-a.walkTime,Math.max(0,a.elapsed+dt-.036*R.LIFT_DURATION));
  a.walkTime+=wait;
  a.elapsed=Math.min(R.LIFT_DURATION,a.elapsed+R.transitTime(a,dt-wait));
 }
 assert.equal(a.elapsed,R.LIFT_DURATION);
 const next={...a,elapsed:0,item:{...item,x:5.7,z:-42},load:false};
 R.planRiggers(s,next);
 const begin=R.rigFoot(next,0,0);
 assert.ok(Math.hypot(begin.x-previous.x,begin.z-previous.z)<1e-5);
 assert.ok(next.walkDelay>0);
 console.log('PASS — continuidade dos MNC entre baias e visão do engate');
}
{
 let s=S.newRotation({});
 s.balance={loss:'naufrágio',tons:1200,water:S.holds.map(()=>0),breaches:[],elapsed:0,sink:0,heel:0,rate:0};
 assert.ok(S.abandon(s));
 let previous=new Map(),boarded=0;
 for(let j=0;j<550;j++){
  S.step(s,.1);const e=s.rescue;
  S.rescueAction(s);
  const ids=e.seats.flat().concat(e.swimmers.map(q=>q.id));
  assert.equal(ids.length,15);assert.equal(new Set(ids).size,15);
  for(const q of e.swimmers){
   const now=R.swimmerTrack(q,e.age),old=previous.get(q.id);
   if(old)assert.ok(Math.hypot(now.x-old.x,now.z-old.z)<.55,'salto do nadador '+q.id);
   previous.set(q.id,now);
  }
  if(boarded!==15-e.water){
   boarded=15-e.water;
   assert.ok(R.survivalScene(s).d.every(Number.isFinite));
   if(boarded===3)s=JSON.parse(JSON.stringify(s));
  }
  if(e.stage==='done')break;
 }
 assert.equal(s.rescue.stage,'done');
 assert.deepEqual([...s.rescue.safe],[0,8,7]);
 console.log('PASS — nadadores individuais, duas balsas, retomada e 15 identidades únicas');
}
