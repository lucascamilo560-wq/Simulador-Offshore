'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('../core.js');
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const {shellY,gearMeshes,placeGear}=vm.runInContext('({shellY,gearMeshes,placeGear})',c);
const g=S.sternGear,parts=gearMeshes(x=>x);
for(const p of Object.values(parts).flat())assert.ok(p.d.length&&p.d.every(Number.isFinite));
for(const side of [-1,1]){
 for(let i=0;i<=60;i++){
  const a=i*Math.PI/60,x=g.x*side+g.duct*Math.cos(a),y=g.y+g.duct*Math.sin(a);
  for(const z of [g.z-.8,g.z,g.z+.83])assert.ok(shellY(x,z,8.65)>y,'tubulão livre do casco');
 }
}
assert.ok(shellY(0,g.z,8.65)<g.y-g.radius);
const s={...S.fresh(),x:12000,z:-12000,sky:'calmo'};
function assemble(){
 const list=[];
 placeGear(s,parts,(mesh,matrix)=>{assert.ok(matrix.every(Number.isFinite));list.push({mesh,matrix})});
 return mesh=>list.filter(p=>p.mesh===mesh).map(p=>p.matrix);
}
S.setThrottle(s,60);S.step(s,.1);
const first=s.shafts[0].rpm;
assert.ok(first>0&&s.shafts[0].phase>0&&s.shafts[1].phase<.48);
for(let i=0;i<30;i++)S.step(s,.1);
assert.ok(s.shafts[0].rpm>first&&s.shafts[0].pitch>0);
S.setThrottle(s,-60);
for(let i=0;i<35;i++)S.step(s,.1);
assert.ok(s.shafts[0].pitch<0&&s.shafts[0].rpm>0);
s.rudder=25;
let find=assemble();
assert.equal(find(parts.foil).length,2);assert.equal(find(parts.shaft).length,2);
for(const foil of find(parts.foil)){
 assert.ok(foil[14]<g.z-.8&&foil[8]<0);
 assert.ok(Math.abs(foil[12])===g.x);
}
for(const blade of parts.blades)assert.equal(find(blade).length,4);
S.failure(s,1);
for(let i=0;i<90;i++)S.step(s,.1);
assert.equal(s.shafts[1].rpm,0);
S.failure(s,1);S.dp(s);find=assemble();
assert.equal(find(parts.foil).length,0);assert.equal(find(parts.pod).length,2);
function trial(wind,current=1,from=90,currentFrom=from){
 const s={...S.fresh(),x:12000,z:-12000,h:0,sky:'manual',windKnots:wind,windFrom:from,dpExercise:true,exerciseCurrent:current,exerciseFrom:currentFrom};
 s.cargo.fill(1);assert.ok(S.dp(s));
 let load=0,dev=0;
 for(let k=0;k<900;k++){
  S.step(s,.1);const d=s.dpDrive;
  assert.ok(d.power.every(x=>x>=0&&x<=100)&&s.thrusterActual.every(x=>Math.abs(x)<=1));
  if(k>=300){load+=d.load/600;dev=Math.max(dev,Math.hypot(s.x-s.dpX,s.z-s.dpZ))}
 }
 return {load,dev};
}
const [a,b,d,e]=[25,35,40,50].map(w=>trial(w));
assert.ok(a.load<b.load&&b.load<d.load&&d.load<e.load);
assert.ok(d.dev<2&&e.dev>9&&Math.round(e.load)===100);
assert.ok(trial(40,1,0).load<d.load);
assert.ok(trial(40,0).load<d.load&&trial(40,2).dev>d.dev);
assert.ok(trial(40,1,90,270).load<trial(40,0).load);
const sat=trial(35,2);
assert.ok(Math.round(sat.load)===100&&sat.dev<2);
console.log('PASS — popa, lemes, eixos, saturação e deriva', [a,b,d,e]);
