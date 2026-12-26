'use strict';
const assert=require('node:assert/strict'),S=require('../core');
const p=S.toLocal(-41.73933,-22.34034);
assert.ok(!S.chartLand(p.x,p.z)&&S.chartRelief(p.x,p.z)<0);
assert.equal(S.terrainDepth(p.x,p.z,0),0);
for(const coords of [[-41.74340,-22.33560],[-41.78756,-22.33906]]){
 const q=S.toLocal(...coords);
 assert.ok(S.chartLand(q.x,q.z)&&S.terrainDepth(q.x,q.z,0)>0);
 const old={...S.newRotation({},()=>.17),...q,anchor:'pronto'};
 delete old.coastVersion;
 const reload=s=>S.migrate(JSON.parse(JSON.stringify(s)));
 const fixed=reload(old);
 assert.ok(!S.chartLand(fixed.x,fixed.z)&&!S.terrainDepth(fixed.x,fixed.z,0));
 assert.equal(fixed.voyage.index,old.voyage.index);
 assert.deepEqual(fixed.cargo,old.cargo);
 assert.equal(S.dist(reload(fixed),fixed),0);
}
for(let z=-52686;z<=-4521;z+=533){
 let x=-Infinity;
 for(let i=1;i<S.coast.p.length-2;i++){
  const [a,b]=S.coast.p[i-1],[c,d]=S.coast.p[i];
  if((b>z)!==(d>z))x=Math.max(x,a+(c-a)*(z-b)/(d-b));
 }
 assert.ok(Number.isFinite(x));
 const sea={x:x+450,z},land={x:x-20,z};
 assert.ok(!S.chartLand(sea.x,z)&&S.terrainDepth(sea.x,z,0)===0);
 assert.ok(S.chartLand(land.x,z)&&S.terrainDepth(land.x,z,0)>0);
 assert.equal(S.clearLeg(land,sea),false);
}
const q={...S.fresh(),...S.toLocal(-41.535,-22.24),tideFixed:0,sky:'calmo',h:-.35,u:7,throttle:90,anchor:'pronto'};
for(let i=0;i<220&&!q.grounded;i++)S.step(q,1);
assert.ok(q.grounded&&q.groundings===1&&S.terrainDepth(q.x,q.z,q.h)===0);
assert.ok(S.recoverGrounding(q));
console.log('PASS — contorno entre cartas, posições de Macaé, encalhe e retomada de viagem');
