'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('../core.js');
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const plan=vm.runInContext('({ship,machinery,walkStep,walkDeckAt,walkCollision,walkLevels,walkBlocks,walkRooms,stairways,newWalker,cargoPositions,cargoContainer,mooringGeo})',c);
const {ship,machinery,walkStep,walkDeckAt,walkCollision,walkLevels,walkBlocks,walkRooms,stairways}=plan;
const hull=ship(),plant=machinery();
const before=[walkBlocks.length,walkRooms.length];
assert.ok(hull.d.every(Number.isFinite)&&plant.d.every(Number.isFinite));
assert.equal(machinery(),plant);
ship();assert.deepEqual([walkBlocks.length,walkRooms.length],before);
const rail=S.vesselSpec.cargoRail;
assert.ok(Math.abs(rail.side-rail.outer-1.10)<1e-6);
for(const c of [plan.cargoContainer('#8a3a21'),plan.cargoContainer('#456773',true)]){
 let width=0;for(let i=0;i<c.d.length;i+=9)width=Math.max(width,Math.abs(c.d[i]));
 assert.ok(Math.abs(width-rail.containerHalf)<.001);
}
for(const i of [0,1,4])assert.ok(Math.abs(Math.abs(plan.cargoPositions[i][0])+rail.containerHalf-rail.inner)<1e-6);
for(const side of ['BE','BB']){
 const s={...S.fresh(),berthSide:side,mooringOp:{index:0,waiting:true,mode:'tie',elapsed:0}};
 const lines=S.mooringStations(s);assert.equal(lines.length,4);
 for(const [i,[x,y,z]] of lines.entries()){
  assert.equal(Math.sign(x),side==='BB'?-1:1);
  const level=z>0?1:0;
  assert.ok(Math.abs(y-walkLevels[level]-.62)<1e-6);
  if(level===0)assert.ok(Math.abs(x)-.24>=rail.outer&&Math.abs(x)+.24<=rail.side);
  else assert.ok(z>21.5);
  assert.ok(!walkRooms.some(r=>r.level===level&&r.x0<x&&x<r.x1&&r.z0<z&&z<r.z1));
  s.mooringOp.index=i;
  const crew=plan.mooringGeo(s,0,(x,y,z)=>[x,y,z]);
  assert.ok(crew.d.length>1000&&crew.d.every(Number.isFinite));
  const feet=walkLevels[level]+.01;
  let worker=false;
  for(let j=0;j<crew.d.length;j+=9)if(Math.abs(crew.d[j]-x)<1.5&&Math.abs(crew.d[j+2]-z)<1.55&&crew.d[j+1]>feet+1.5)worker=true;
  assert.ok(worker,'marinheiro no posto '+i);
 }
}
console.log('PASS — 1,10 m, quatro postos por bordo, marinheiro e batentes da estiva');
const s={...S.fresh(),stowage:S.generateService('full',()=>.14).stowage};
for(const item of s.stowage.filter(c=>c.type==='container'||c.type==='reefer')){
 assert.ok(Math.abs(Math.abs(item.x)+item.w/2-rail.inner)<1e-6||Math.abs(Math.abs(item.x)-item.w/2-1.64)<1e-6);
}
let p=plan.newWalker(-1);
function go(x,z,level){
 for(let i=0;i<400;i++){
  const d=Math.hypot(x-p.x,z-p.z);
  if(d<.01)break;
  p.yaw=Math.atan2(x-p.x,z-p.z);walkStep(p,1,0,Math.min(.12,d/2.05),s);
 }
 if(Math.hypot(x-p.x,z-p.z)>.04||p.level!==level)throw Error('Bloqueio a caminho de '+[x,z,level]+' em '+JSON.stringify(p));
}
function follow(pts){for(const v of pts)go(...v)}
go(0,-33.6,-1);go(2.35,-33.6,-1);go(2.35,-38,-1);go(0,-38,-1);go(0,-42,-1);
go(0,-38,-1);go(2.35,-38,-1);go(2.35,-33.6,-1);go(0,-33.6,-1);
go(0,12.15,-1);go(-3.35,12.15,-1);go(0,12.15,-1);
go(0,15.63,-1);go(2.88,15.63,-1);go(2.88,12.15,-1);go(4.37,12.15,-1);
go(2.88,12.15,-1);go(2.88,15.63,-1);go(0,15.63,-1);go(0,18.76,-1);go(0,8.25,-1);
console.log('PASS — praça de leme até bow thruster, com entrada no controle e no elétrico');
const stairs=[[1.78,8.25,-1],[1.78,15.55,0]];
for(let k=0;k<3;k++)stairs.push([0,15.55,k],[0,10.96,k],[1.78,10.96,k],[1.78,15.55,k+1]);
stairs.push([0,15.55,3],[0,13.55,3]);
follow(stairs);follow(stairs.reverse());go(0,8.25,-1);go(0,.84,-1);
const escape=[[-2.15,.84,-1],[-2.15,6.97,0],[0,6.97,0]];
follow(escape);
console.log('PASS — escadaria interna contínua até o passadiço e saída BB');
go(0,10.1,0);go(-1.84,10.1,0);go(4.2,10.1,0);go(0,10.1,0);
go(0,14.94,0);go(-2.5,14.94,0);go(0,14.94,0);go(0,19.92,0);go(-2.5,19.92,0);go(0,19.92,0);go(0,6.97,0);
for(const side of [-1,1]){
 go(side*7.85,6.97,0);go(side*7.85,19.5,0);go(side*7.85,-47.6,0);go(side*7.85,6.97,0);go(0,6.97,0);
}
follow(escape.reverse());
console.log('PASS — áreas comuns, dois corredores laterais, passagem junto aos cabeços com convés cheio e descida à PM');
const {doorFrames,changeDoor,nearestDoor}=vm.runInContext('({doorFrames,changeDoor,nearestDoor})',c);
for(const z of doorFrames){
 const person={level:-1,x:0,z:z+.95};
 assert.equal(nearestDoor(person),z);
 assert.ok(!changeDoor(s,{...person,z}));
 const threshold=walkDeckAt(0,z,walkLevels[-1]);
 assert.ok(!walkCollision(threshold,0,z,s));
 assert.ok(changeDoor(s,person)&&walkCollision(threshold,0,z,s));
 assert.ok(changeDoor(s,{...person,z:z-.91})&&!walkCollision(threshold,0,z,s));
}
console.log('PASS — sete portas estanques, bloqueio da passagem e proteção da soleira');
