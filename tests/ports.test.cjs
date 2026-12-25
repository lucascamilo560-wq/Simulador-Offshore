'use strict';
const {installed,clear}=require('../tools/test-port.cjs');
const S=require('../core.js'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const settle=s=>{for(let i=0;i<28;i++)S.step(s,.5);assert.equal(s.mooringOp,null)};
assert.equal(S.berths.length,33);
assert.equal(new Set(S.berths.map(b=>b.id)).size,33);
assert.equal(S.berths.filter(b=>b.group==='Macaé').length,6);
assert.equal(S.berths.filter(b=>b.kind==='repair').length,2);
assert.equal(S.berths.filter(b=>b.kind==='yard'&&b.id.startsWith('dome')).length,5);
assert.ok(S.terrainDepth(S.atlas.x,S.atlas.z,S.atlas.h)>0);
for(const b of S.berths)for(const side of ['BB','BE']){
 const key=b.id+' '+side,t=S.berthTarget(b.id,side),a=S.berthStart(b.id,side);
 const s={...S.fresh(),...t,role:11,stage:13,anchor:'pronto',berthId:b.id,berthSide:side};
 for(let i=0;i<=30;i++){
  const x=a.x+(t.x-a.x)*i/30,z=a.z+(t.z-a.z)*i/30;
  assert.equal(S.terrainDepth(x,z,t.h),0,key+' approach '+i);
  assert.ok(S.keel(s,x,z,t.h)?.ukc>0,key+' depth '+i);
 }
 assert.ok(S.terrainDepth(t.x-b.c,t.z+b.a,t.h)>0,key+' fenders');
 assert.ok(S.pierGap(b,s)>0&&S.pierGap(b,s)<.1,key);
 assert.equal(S.berthCheck(s),'',key);
 assert.ok(S.berthCheck({...s,...a}),key);
 const stations=S.mooringStations(s);
 assert.equal(stations.length,4);
 for(const [x,,,u,v] of stations){
  const q=S.pierFrame(b,S.dockLocal(u,v));
  assert.ok(x*(side==='BB'?-1:1)>0&&q.x<0&&Math.abs(q.z)<b.length/2,key);
 }
 s.x+=2*b.c;s.z-=2*b.a;
 assert.ok(S.startMooring(s,'tie',true).ok,key);
 settle(s);assert.ok(s.moored&&s.mooringLines.every(Boolean),key);
 assert.ok(S.pierGap(b,s)>=0&&S.pierGap(b,s)<.12,key+' contact '+S.pierGap(b,s));
 clear(s);assert.ok(S.startMooring(s,'release',true).ok,key);settle(s);
 assert.ok(!s.moored&&!s.mooringLines.some(Boolean),key);
}
assert.equal(S.slips.length,9);
for(const [i,q] of S.slips.entries()){
 assert.equal(q.width,25);assert.equal(q.depth,70);
 if(i)assert.equal(q.along-S.slips[i-1].along,34);
 if(q.occupied){assert.equal(S.slipStart(q.id),null);continue}
 const a=S.slipStart(q.id);
 assert.ok(S.clearLeg(a,q,q.h));
 const s={...S.fresh(),x:q.x,z:q.z,h:q.h,role:11,slipId:q.id,stage:13,anchor:'pronto'};
 assert.ok(S.startMooring(s,'tie',true).ok);settle(s);assert.ok(s.moored);
}
assert.equal(S.launches.filter(t=>t.kind==='B-Port').length,4);
for(const t of S.launches){
 assert.ok(S.signedPolygon(t.x,t.z,S.geo.land.p)<-7);
 assert.ok(S.harbourDepth(t.x,t.z,t.h)>0);
}
for(const id of ['norte1','norte2','bport'])for(const side of ['BB','BE']){
 const s=S.newVoyage({},()=>.35);
 s.voyage.index=4;Object.assign(s,{role:11,anchor:'pronto',berthId:id,berthSide:side});
 for(const from of [S.anchorage.interno,S.portEntry]){
  const a={...s,...from},p=S.navDestination(a,'port'),legs=S.plotPassage(a,'port',p);
  assert.ok(legs.length&&legs.at(-1).lateral);
  for(const [i,b] of legs.entries())assert.ok(S.clearLeg(legs[i-1]||a,b,b.lateral?p.h:undefined),id+' '+b.name);
 }
 Object.assign(s,S.berthTarget(id,side));
 assert.ok(S.hailPort(s));assert.ok(S.authorize(s,"port",S.entryChecks.port.map(()=>true)));
 assert.ok(S.action(s).ok,id);settle(s);
 assert.equal(S.current(s)[3],'landOld');assert.ok(!S.pendingLift(s).ok);
 installed(s);assert.ok(S.pendingLift(s).ok);assert.ok(!S.portCommand(s).ok);
}
const ctx=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync(require.resolve('../render.js'),'utf8'),ctx);
const poses=[];
ctx.railTraffic({...S.fresh(),...S.slips[2]},5,(_,x,z)=>poses.push(S.dockFrame(x,z)));
assert.equal(poses.length,18);
for(const [i,q] of S.slips.entries()){
 const [a,b]=poses.slice(2*i,2*i+2);
 assert.ok(a.x>q.back&&b.x<q.edge&&b.x-a.x>14&&Math.abs(a.z-q.along)<.01);
}
console.log('PASS — 33 berths × 2 sides, approaches, mooring and release, campaign cargo, nine slips, 18 cranes, ATLAS and launches');
