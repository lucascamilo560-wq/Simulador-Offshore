'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const S=require('../core'),{tick}=require('../tools/test-port.cjs');
const ctx=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync(require.resolve('../render.js'),'utf8'),ctx);
const R=vm.runInContext('({boomBoat,containmentGeo,boomPath})',ctx);
function alongside(id,side){
 const s=S.newRotation({role:11,sky:'calmo'},()=>.62);
 s.voyage.index=7;s.rotation.from=id;
 Object.assign(s,S.berthTarget(id,side),{moored:true,anchor:'pronto',berthId:id,berthSide:side,bulk:null});
 s.mooringLines.fill(true);
 return s;
}
const resume=s=>S.migrate(JSON.parse(JSON.stringify(s)));
for(const [id,side] of [['norte1','BB'],['im1a','BE']]){
 let s=alongside(id,side);
 assert.equal(resume(s).boom.phase,'secured');
 S.installBoom(s);
 const command=phase=>{
  assert.equal(s.boom.phase,phase);
  assert.ok(s.mooringLines.every(Boolean)&&s.moored);
  const a=S.action(s);assert.ok(a.ok,a.msg);
 };
 assert.equal(S.portTask(s).station,id==='im1a'?'Imbetiba':'Açu VTS');
 assert.equal(S.boomFraction(s),0);
 assert.ok(!S.action(s).ok&&!S.mainRunning(s,1));
 tick(s,S.boomDuration/2);assert.ok(Math.abs(S.boomFraction(s)-.5)<1e-6);
 const boat=R.boomBoat(s);assert.ok(side==='BB'?boat.x>10:boat.x< -10);
 tick(s,S.boomDuration/2);assert.equal(S.boomFraction(s),1);
 assert.ok(!S.startMooring(s,'release').ok);
 for(const key of ['hose','pump','liftActive']){
  s[key]=true;assert.ok(!S.portCommand(s).ok);s[key]=false;
 }
 command('secured');tick(s,12);
 const portion=S.boomFraction(s);s=resume(s);
 assert.equal(S.boomFraction(s),portion);assert.equal(s.boom.phase,'recover');
 assert.equal(s.voyage.index,7);assert.ok(!S.action(s).ok);
 tick(s,S.boomDuration-12);assert.equal(S.boomFraction(s),0);
 assert.ok(!S.mainRunning(s,0)&&!S.mainRunning(s,1));
 command('stopped');tick(s,3);
 assert.ok(S.mainRunning(s,0)&&!S.mainRunning(s,1));
 S.failure(s,1);tick(s,1);
 assert.equal(s.boom.phase,'stopped');assert.ok(!S.action(s).ok);
 S.failure(s,1);command('stopped');tick(s,7);
 assert.ok(S.mainRunning(s,0)&&S.mainRunning(s,1));
 const target={x:s.x+520,z:s.z,h:-Math.PI/2,id:'PSV Sul',kind:'support',speed:4,start:s.navSeconds,min:1000};
 assert.equal(S.portConflict(s,[{...target,h:Math.PI/2}]),null);
 s.rotation.contact=target;
 command('running');tick(s,10);
 assert.equal(s.boom.traffic,target.id);assert.equal(s.voyage.index,7);
 assert.ok(!S.startMooring(s,'release').ok);
 s.rotation.contact=null;command('blocked');tick(s,10);
 assert.equal(s.voyage.index,8);assert.equal(s.boom.phase,'cleared');
 // A second contact between permission and the first line cancels permission.
 s.rotation.contact={...target,x:s.x+165,start:s.navSeconds,speed:.1};
 assert.ok(!S.action(s).ok);assert.equal(s.boom.phase,'blocked');
 s.rotation.contact=null;command('blocked');tick(s,10);
 assert.equal(s.voyage.index,8);
 command('cleared');tick(s,14);
 assert.ok(!s.moored&&!s.boom&&s.dp&&s.dpHandover);assert.equal(s.voyage.index,10);
}
for(const s of [alongside('im1a','BB'),alongside('norte1','BE'),{...S.slips[2],slipId:3,moored:true}]){
 S.installBoom(s);
 for(const phase of ['deploy','recover'])for(const elapsed of [0,1,3,7,16,25,31,32,40,45,47,48]){
  Object.assign(s.boom,{phase,elapsed});
  const g=R.containmentGeo(s,elapsed);
  assert.ok(g.d.length>1000&&g.d.every(Number.isFinite));
  const boat=R.boomBoat(s);assert.ok(Math.abs(boat.x)>9||boat.z>32||boat.z< -50);
 }
}
console.log('PASS — contenção, retomada, motores, tráfego, autorização e entrega ao DP');
