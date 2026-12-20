'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('../core.js');
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const {navLamps,nightBeacons,anchorPose,anchorAssembly,bottomPatch,shipMotion,bedLevel,seabedCamera,lightWhite,lightRed,lightGreen}
 =vm.runInContext('({navLamps,nightBeacons,anchorPose,anchorAssembly,bottomPatch,shipMotion,bedLevel,seabedCamera,lightWhite,lightRed,lightGreen})',c);
const bank={...S.fresh(),...S.practiceStart,bankExercise:true,tideFixed:0,sky:'calmo'};
S.setThrottle(bank,65);
for(let i=0;i<420&&!bank.grounded;i++)S.step(bank,.2);
assert.ok(bank.grounded);
const k=S.keel(bank);
assert.equal(k.part,'proa');
const point=shipMotion(bank).point(k.side,S.shellY(k.side,k.end,8.1),k.end);
assert.ok(Math.abs(point[1]-bedLevel(bank,point[0],point[2])-k.ukc)<1e-6);
const eye=[bank.x,-30,bank.z],renderer={};
seabedCamera(bank,eye);
assert.ok(eye[1]>bedLevel(bank,bank.x,bank.z));
const patch=bottomPatch(renderer,bank,eye);
assert.ok(patch.geo.d.length>0&&patch.geo.d.every(Number.isFinite));
bank.tideFixed=1.2;
assert.equal(patch,bottomPatch(renderer,bank,eye));
assert.ok(Math.abs(S.keel(bank).ukc-k.ukc-1.2)<1e-6);
const p=S.anchorage.interno;
const s={...S.fresh(),x:p.x,z:p.z,stage:13,h:0,anchor:'pronto',tideFixed:0,sky:'calmo'};
assert.ok(S.setAnchor(s,'fundeado').ok);
const m=shipMotion(s),start=anchorPose(s,0,m),mid=anchorPose(s,4,m),end=anchorPose(s,Infinity,m);
assert.ok(start.crown[1]>0&&mid.crown[1]<0&&mid.crown[1]>end.crown[1]);
assert.ok(Math.abs(end.crown[1]+9.79)<1e-6);
assert.ok(end.settle===1&&end.head[2]>end.crown[2]);
for(const t of [0,2.1,4,6.15,Infinity])assert.ok(anchorAssembly(s,t,m,t>2.35).d.every(Number.isFinite));
const colors=angle=>{
 const a=angle*Math.PI/180+s.h;
 return Array.from(navLamps(s,[s.x+100*Math.sin(a),3,s.z+100*Math.cos(a)]),l=>l[3]);
};
assert.deepEqual(colors(179),[lightWhite,lightWhite]);
s.grounded=true;
assert.deepEqual(colors(48),[lightWhite,lightWhite,lightRed,lightRed]);
s.grounded=false;s.anchor='pronto';
for(s.h of [0,1.79,5.86]){
 assert.deepEqual(colors(-109),[lightWhite,lightWhite,lightRed]);
 assert.deepEqual(colors(109),[lightWhite,lightWhite,lightGreen]);
 assert.deepEqual(colors(-114),[lightWhite]);
 assert.deepEqual(colors(172),[lightWhite]);
}
for(const map of [S.geo,S.macae]){
 const b=map.marks.find(v=>v.colour.includes('red'));
 s.x=b.x;s.z=b.z;
 const lamps=(day,t)=>{
  const result=[];
  nightBeacons(s,[s.x,7,s.z-90],shipMotion(s),t,day,(...v)=>result.push(v));
  return result;
 };
 assert.equal(lamps(1,0).length,0);
 const levels=new Set();
 for(let t=0;t<5;t+=.5){
  const night=lamps(0,t);
  assert.ok(night.length>map.marks.length);
  levels.add(night.find(v=>v[0]===b.x&&v[2]===b.z&&v[3]===lightRed)[4]);
 }
 assert.equal(levels.size,2);
}
console.log('PASS — contato da quilha, maré, fundo, ferro, setores de luz e boias de Macaé e do Açu');
