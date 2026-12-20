'use strict';
const assert=require('node:assert/strict'),S=require('../core'),fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const {shipMotion,lowerRooms,applyDents}=vm.runInContext('({shipMotion,lowerRooms,applyDents})',c);
const p=S.unitCenter('a');
const vessel=()=>({...S.fresh(),x:p.x-1600,z:p.z,h:0,trial:'carga',windFrom:90,sky:'calmo',stage:13});
function run(s,t,dt=.2){for(let i=0;i<Math.round(t/dt);i++)S.step(s,dt)}
for(const side of ['BB','BE','centro']){
 const s=vessel();assert.ok(S.arrangeTrial(s,side));run(s,30);
 assert.equal(s.balance.cargo,180);
 const sign=side==='centro'?0:side==='BB'?-1:1;
 if(sign){
  assert.ok(s.balance.heel*sign>.18);
  const m=shipMotion(s);
  assert.ok(m.point(7*sign,3,0)[1]<m.point(-7*sign,3,0)[1]);
 }else assert.ok(Math.abs(s.balance.heel)<.01);
}
for(const dt of [.05,.2,.5]){
 const storm=()=>({...vessel(),sky:'temporal',trial:'temporal'});
 const q=storm();S.arrangeTrial(q,'BB');run(q,20,dt);
 assert.equal(q.balance.loss,'emborcamento');assert.ok(Math.abs(shipMotion(q).roll)>3);
 assert.equal(S.setThrottle(q,50),false);
 const r=storm();S.arrangeTrial(r,'centro');run(r,90,dt);assert.equal(r.balance.loss,'');
 const a=storm();S.arrangeTrial(a,'BB');run(a,5,dt);S.arrangeTrial(a,'centro');run(a,60,dt);
 assert.equal(a.balance.loss,'');
}
const impact=()=>({...vessel(),trial:'colisao',x:p.x-121,h:Math.PI/2,u:7.4,throttle:100});
const q=impact();run(q,18);
const b=q.balance;assert.ok(b.tons>100&&b.trim<0&&b.water[6]>0);
assert.equal(q.collisionCount,1);assert.ok(b.breaches[0].area>0);
const restored=S.migrate(JSON.parse(JSON.stringify(q)));
assert.ok(S.damageControl(restored));run(restored,55);
assert.equal(restored.balance.tons,0);assert.equal(restored.balance.loss,'');
assert.equal(restored.shutDoors[lowerRooms[7][0]],true);
const isolated=impact();isolated.shutDoors={16.8:true};run(isolated,125);
assert.equal(isolated.balance.water[6],0);assert.ok(isolated.balance.tons<=S.holds[7][3]);assert.equal(isolated.balance.loss,'');
run(q,115);assert.equal(q.balance.loss,'naufrágio');assert.ok(shipMotion(q).lift<-20);
const renderer={};applyDents(renderer,q);const damaged=renderer.ship;
assert.ok(damaged.d.every(Number.isFinite));applyDents(renderer,q);assert.equal(damaged,renderer.ship);
applyDents(renderer,vessel());assert.notEqual(renderer.ship,damaged);
assert.ok(damaged.d.some((v,i)=>i%9===2&&v<renderer.ship.d[i]-.4));
console.log('PASS — estiva, banda, temporal, emborcamento, deformação, alagamento, portas, recuperação e naufrágio');
