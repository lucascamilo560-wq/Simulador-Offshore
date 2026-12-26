'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const S=require('../core');
const ctx=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync(require.resolve('../render.js'),'utf8'),ctx);
const R=vm.runInContext('({boomBoat,boomSkiff,containmentGeo,launchCamera,faces,bridgeHalf,windowEdge,screenPoint,panelAt,walkLevels,bridgeY,stations,consoles,monitorY,frontScreens,aftScreens,pilotSeat,seatZ,monitorPoint})',ctx);
for(const [index,face] of R.faces.entries()){
 const {f}=face,low=R.windowEdge(face,R.bridgeHalf,face.sill),high=R.windowEdge(face,R.bridgeHalf,12.77);
 assert.ok(f*(high[2]-low[2])>.6&&high[0]>low[0]&&high[0]<7);
 const z=R.stations[index].z;
 assert.ok(f*(R.screenPoint(f,z,0,11)[2]-R.screenPoint(f,z,0,10)[2])>0);
 // Aim at each monitor centre from the operator's eye on both bridges.
 const aft=index===1;
 for(const m of aft?R.aftScreens:R.frontScreens){
  const [wx,y,wz]=R.monitorPoint(f,m,.5,.5);
  const depth=f*(wz-R.seatZ(aft))-R.pilotSeat.face;
  const x=f*(wx+R.pilotSeat.spacing),dy=R.bridgeY(y)-R.walkLevels[3]-R.pilotSeat.height;
  const pitch=Math.atan2(dy,Math.hypot(x,depth));
  assert.equal(R.panelAt(200,420,400,840,aft,Math.atan2(x,depth),pitch),m.i);
 }
}
const hull=R.boomSkiff().d;
for(const [axis,min,max] of [[0,3,3.5],[2,7,8.5]]){
 let lo=Infinity,hi=-Infinity;
 for(let i=axis;i<hull.length;i+=9){lo=Math.min(lo,hull[i]);hi=Math.max(hi,hull[i])}
 assert.ok(hi-lo>=min&&hi-lo<max);
}
for(const side of ['BB','BE']){
 const s={...S.fresh(),...S.berthTarget('norte1',side),berthId:'norte1',berthSide:side,moored:true,sky:'calmo'};
 S.installBoom(s,true);
 for(const phase of ['deploy','recover']){
  const resumed=S.migrate({...s,boom:{phase,elapsed:16,practice:true}});
  assert.equal(resumed.boom.elapsed,S.boomDuration/2);
  assert.ok(Math.abs(S.boomFraction(resumed)-.5)<1e-6);
  Object.assign(s.boom,{phase,elapsed:S.boomDuration/2});
  s.navSeconds=11;
  const a=R.boomBoat(s);
  assert.ok(Math.cos(a.a)*a.sign>.96);
  const camera=R.launchCamera(s,.5);
  assert.ok(camera.eye.every(Number.isFinite)&&camera.look.every(Number.isFinite));
  s.navSeconds+=.84;
  const b=R.boomBoat(s);
  for(const key of ['roll','pitch','up'])assert.ok(Math.abs(a[key]-b[key])>1e-5);
  assert.ok(Math.abs(Math.hypot(...b.rotate(0,0,1))-1)<1e-6);
 }
 s.boom.phase='secured';
 assert.equal(R.launchCamera(s,1),null);
 const collar=R.containmentGeo(s,0).d;
 s.navSeconds++;
 const moved=R.containmentGeo(s,0).d;
 assert.ok(collar.some((v,i)=>i%9===1&&Math.abs(v-moved[i])>.025));
}
console.log('PASS — passadiço, monitores, porte e flutuação do bote, barreira e retomada da 0.9.30');
