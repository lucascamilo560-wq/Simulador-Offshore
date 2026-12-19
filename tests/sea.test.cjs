'use strict';
const S=require('../core.js'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const {oceanState,shipMotion,surfaceHeight,seaGrid,waveSpray}=vm.runInContext('({oceanState,shipMotion,surfaceHeight,seaGrid,waveSpray})',c);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);
const boat=(windFrom=0,windKnots=30)=>({...S.fresh(),x:12000,z:-12000,h:0,sky:'manual',windKnots,windFrom});
function run(s,seconds,command={}){
 for(let i=0;i<seconds*20;i++)S.step(s,.05,command);
}
{
 const q=boat();q.u=5;S.setThrottle(q,70);
 run(q,1,{right:true});near(q.rudder,4);near(q.rudderOrder,30);
 assert.ok(q.h>0&&q.h<.001);
 run(q,6.5,{right:true});near(q.rudder,30);
 const h=q.h;
 run(q,7.5);near(q.rudder,0);assert.ok(q.yaw>0&&q.h>h);
 const swing=q.yaw,hdg=q.h;
 run(q,1,{left:true});near(q.rudder,-4);
 assert.ok(q.h>hdg&&q.yaw<swing&&q.yaw>0);
 run(q,6.5,{left:true});near(q.rudder,-30);assert.ok(q.yaw<0);
 console.log('PASS — ordem, curso da máquina do leme, inércia e contraleme');
}
for(const id of [0,1,3]){
 const [a,b]=S.fairways[id].path;
 const s={...boat(0,0),x:(a.x+b.x)/2,z:(a.z+b.z)/2,h:Math.atan2(b.x-a.x,b.z-a.z),seconds:11178};
 const flood=S.currentVector(s);
 assert.ok(flood.x*Math.sin(s.h)+flood.z*Math.cos(s.h)>.5);
 s.seconds=33534;
 const ebb=S.currentVector(s);
 near(ebb.x,-flood.x);near(ebb.z,-flood.z);
 if(id===3){
  s.h+=Math.PI/2;
  const p={x:s.x,z:s.z};
  run(s,8,{right:true});
  assert.ok(Math.hypot(s.x-p.x,s.z-p.z)>4);
  near(s.yaw,0);near(s.u,0);
  s.h-=Math.PI/2;
  s.u=.58;
  near(S.hullFlow(s).inflow,.58);
  const v=S.currentVector(s);
  assert.ok(Math.hypot(s.u*Math.sin(s.h)+v.x,s.u*Math.cos(s.h)+v.z)<.001);
 }
 s.seconds=22356;near(S.currentVector(s).x,0);
 s.seconds=11178;s.tideFixed=.6;near(S.currentVector(s).z,0);
}
console.log('PASS — correntes nos três canais, estofa, través, deriva livre e fluxo a SOG zero');
{
 const q=boat();
 near(S.seaWeather(q).height,4);
 for(const p of [S.anchorage.interno,{x:-77620,z:-57435}])assert.ok(S.seaWeather({...q,...p}).height<.5);
 const head=boat(),following=boat(180);
 for(const s of [head,following]){S.setThrottle(s,70);run(s,30)}
 assert.ok(following.u-head.u>.4);
 const d=boat(90);
 assert.ok(S.dp(d));run(d,120);
 assert.ok(Math.hypot(d.x-12000,d.z+12000)<.3&&d.thrusterActual.some(Boolean));
 console.log('PASS — exposição, perda de velocidade no mar de proa e DP com vento de través');
}
function motion(from,knots){
 const s={...boat(from,knots),x:S.unitCenter('a').x-1800,z:S.unitCenter('a').z,u:4.9};
 let pitch=0,roll=0;
 for(let i=0;i<600;i++){
  const q={...s,navSeconds:i/10,z:s.z+i*.49},o=oceanState(q),m=shipMotion(q,o);
  pitch=Math.max(pitch,Math.abs(m.pitch));roll=Math.max(roll,Math.abs(m.roll));
  if(!i)near(seaGrid({},o)(0,0),surfaceHeight(o,0,0));
 }
 return {pitch,roll};
}
const head=motion(0,30),beam=motion(90,30);
assert.ok(head.pitch>beam.pitch*1.5&&beam.roll>head.roll*3);
assert.ok(motion(0,4).pitch<head.pitch*.2&&motion(0,45).pitch>head.pitch);
const q={...boat(),x:S.unitCenter('a').x-1800,z:S.unitCenter('a').z,u:4.9,navSeconds:4};
const calm={...q,windKnots:4};
assert.equal(waveSpray(calm,oceanState(calm),1,1),null);
for(const detail of [.35,1]){
 const o=oceanState(q),ext=waveSpray(q,o,0,detail),glass=waveSpray(q,o,1,detail);
 assert.ok(ext.d.length>0&&glass.d.length>ext.d.length&&glass.d.every(Number.isFinite));
}
console.log('PASS — arfagem, balanço, superfície, espuma e respingos no vidro em duas qualidades');
