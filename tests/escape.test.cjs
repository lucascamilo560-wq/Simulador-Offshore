'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),S=require('../core.js');
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const R=vm.runInContext('({ship,walkStep,walkLevels,escapeRoute,musterZ,paintEscape})',c);
R.ship();
let seed=37;
const s={...S.fresh(),stowage:S.generateService('full',()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)).stowage};
for(const side of [-1,1]){
 const path=R.escapeRoute(side);
 const p={x:path[0][0],z:path[0][1],y:R.walkLevels[1],level:1};
 for(const [x,z,level] of path.slice(1)){
  for(let i=0;i<150;i++){
   const d=Math.hypot(x-p.x,z-p.z);
   if(d<.001)break;
   p.yaw=Math.atan2(x-p.x,z-p.z);
   R.walkStep(p,1,0,Math.min(.10,d/2.05),s);
  }
  assert.ok(Math.hypot(x-p.x,z-p.z)<.001,JSON.stringify({side,x,z,p}));
  assert.ok(Math.abs(p.y-R.walkLevels[level])<.01);
 }
 assert.equal(p.level,0);
 assert.ok(Math.abs(p.x)<.001);
 assert.ok(Math.abs(p.z-R.musterZ)<.01);
}
let bow=0;
R.paintEscape({tri(a,b,d){if(a[2]>22.8){bow++;assert.ok(a[2]<b[2]&&a[2]<d[2])}},quad(){},cyl(){}},R.walkLevels[1],'yellow');
assert.equal(bow,3);
console.log('PASS — from bow to bay 1 via BB and BE, loaded deck, painted arrows');
