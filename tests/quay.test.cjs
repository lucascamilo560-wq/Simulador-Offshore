'use strict';
const assert=require('node:assert/strict'),S=require('../core');
const at=(x,along=0,side='BB')=>({...S.fresh(),...S.dockLocal(x,along),stage:2,anchor:'pronto',berthSide:side,role:11,h:S.berthHeading({berthSide:side}),sky:'calmo'});
const gap=s=>S.quayGap(s.x,s.z,s.h);
for(const side of ['BB','BE']){
 const q=at(0,0,side);q.h+=.025;
 assert.ok(S.startMooring(q,'tie',true).ok);
 for(let i=0;i<160;i++){
  S.step(q,.1);
  assert.ok(gap(q)>=-1e-7);
 }
 assert.ok(q.moored&&q.mooringLines.every(Boolean));
 assert.ok(gap(q)<.03&&Math.abs(S.angle(q.h-S.berthHeading(q)))<.001);
 assert.equal(q.damage,0);
 const old=at(-10,0,side);old.moored=true;
 const fixed=S.migrate(old);
 assert.ok(fixed.moored&&gap(fixed)>0&&gap(fixed)<.04&&fixed.mooringLines.every(Boolean));
 const hit=at(2,0,side);
 hit.w=side==='BB'?-3:3;
 hit.sky='manual';hit.windKnots=50;hit.windFrom=60;
 for(let j=0;j<2;j++)S.setThruster(hit,j,side==='BB'?-100:100);
 for(let i=0;i<120;i++){
  S.step(hit,.2);
  assert.ok(gap(hit)>=-1e-7);
  assert.equal(S.terrainDepth(hit.x,hit.z,hit.h),0);
 }
 assert.ok(hit.collisionCount>0);
}
const stuck=at(-10);
assert.equal(S.signedPolygon(stuck.x,stuck.z,S.geo.land.p)<0,true);
assert.ok(S.terrainDepth(stuck.x,stuck.z,stuck.h)>7);
const gentle=at(-2.09);
gentle.w=-.13;gentle.sky='manual';gentle.windKnots=0;gentle.exerciseCurrent=0;
S.step(gentle,.3);
assert.ok(gap(gentle)>=0&&gentle.damage===0);
console.log('PASS — T2, BB/BE, cabos, empuxo contra as defensas, toque leve e viagem antiga');
