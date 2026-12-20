'use strict';
const S=require('../core'),assert=require('node:assert/strict');
const at=(b,side,knots)=>{
 const t=S.berthTarget(b.id,side);
 return {...S.fresh(),...t,stage:2,anchor:'pronto',berthId:b.id,berthSide:side,
  x:t.x-.079*b.c,z:t.z+.079*b.a,w:(side==='BB'?-1:1)*knots/1.94384,sky:'manual',windKnots:0,dpExercise:true,exerciseCurrent:0,tideFixed:.6};
};
for(const b of S.berths)for(const side of ['BB','BE']){
 for(const speed of [.1,.2]){
  const s=at(b,side,speed);
  for(let i=0;i<6;i++)S.step(s,.1);
  assert.ok(S.pierGap(b,s)>=0&&S.pierGap(b,s)<.001,b.id+' '+side+' '+S.pierGap(b,s));
  assert.ok(!s.damage&&!s.contact&&!s.collisionCount&&!s.incidents&&!s.balance?.breaches.length,b.id+' '+side);
  assert.equal(S.berthCheck(s),'',b.id);
 }
 const hard=at(b,side,3);
 S.step(hard,.1);
 assert.ok(hard.damage&&hard.collisionCount,b.id+' impact');
}
for(const id of ['bport','im3b','norte1']){
 const b=S.berthById(id),slide=at(b,'BB',.2);
 slide.u=1;S.step(slide,.1);
 assert.ok(!slide.damage&&slide.u>.85&&S.pierGap(b,slide)>=0);
 const swing=at(b,'BB',0);
 swing.yaw=.04;S.step(swing,.1);
 assert.ok(swing.damage&&swing.balance.breaches.at(-1).z< -35,id+' stern swing');
}
console.log('PASS — soft, hard, oblique and rotating contact, 33 berths, BB/BE');
