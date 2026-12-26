'use strict';
const S=require('../core'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({Offshore:S});
vm.runInContext(fs.readFileSync('render.js','utf8'),ctx);
const R=vm.runInContext('({shipMotion,ship,walkStep,walkLevels,machinery,stagedCargo,ccmDisplays})',ctx);
const run=(s,t)=>{for(let j=0;j<t*2;j++)S.step(s,.5)};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' ≠ '+y);
const dock=()=>Object.assign(S.fresh(),S.berthTarget('bport','BB'),{role:11,tideFixed:0,sky:'calmo',anchor:'pronto',moored:true,berthId:'bport',berthSide:'BB',stage:4,stowage:[]});
for(const [product,m] of [['diesel',510],['water',300],['cement',120]]){
 let s=dock();
 const t=S.tankPlan[product];
 s.bulk=S.parcel(product,'bport','a');
 s.serviceOrder=Object.assign(S.generateService('cement',()=>.2).order,{units:['a'],phase:'load'});
 assert.ok(S.setCargoLine(s,'BB'));
 assert.ok(S.completeLift(s,S.action(s).anim).ok);
 assert.ok(S.action(s).ok&&s.pump);
 assert.ok(!S.setCargoLine(s,'BE'));
 S.selectTime(s,1800);S.step(s,.5);
 near(S.tankPair(s.bulk)[0],s.bulk.stock);near(S.tankPair(s.bulk)[1],0);
 const half=S.loadReport(s);
 assert.ok(half.moment<0);
 assert.ok(half.mean>5);
 if(product!=='cement')assert.ok(half.free>S.loadReport(dock()).free);
 if(product==='cement')assert.ok(half.stern>half.bow&&S.keel(s).ukc>S.keel(dock()).ukc);
 else assert.ok(S.keel(s).ukc<S.keel(dock()).ukc);
 assert.ok(R.ccmDisplays(s).d.every(Number.isFinite));
 s=S.migrate(JSON.parse(JSON.stringify(s)));
 assert.ok(!s.pump);assert.equal(S.tankPair(s.bulk)[1],0);
 s.pump=true;S.selectTime(s,1800);run(s,15);
 near(s.bulk.stock,s.bulk.total);near(s.balance.bulk,m);
 near(S.actualDraft(s),5+m/1110);
 for(const v of S.tankPair(s.bulk))near(v,t.capacity);
 near(s.balance.moment,0);
 assert.equal(s.pump,false);
}
console.log('PASS — massas, tanques parciais e cheios, folga sob a quilha, silos e retomada');
{
 const s=Object.assign(S.fresh(),{trial:'carga',sky:'calmo',x:24000,z:-5400,anchor:'fundeado'});
 S.arrangeTrial(s,'BE');run(s,45);
 const moment=s.balance.moment,heel=s.balance.heel,ukc=S.actualDraft(s);
 assert.ok(!S.ballastOrder(s,0,1,61));assert.ok(S.ballastOrder(s,0,-1,50));
 assert.ok(!S.ballastCommand(s,'start'));assert.ok(S.ballastCommand(s,'align'));
 assert.ok(S.crewRoutine(s).some(q=>q.name.startsWith('MNM')&&q.place==='Praça de bombas'));
 run(s,9);near(s.balance.moment,moment);
 assert.ok(S.ballastCommand(s,'start'));
 S.selectTime(s,600);S.step(s,.5);
 near(s.ballast.moved,15);near(s.ballast.levels[0],75);
 const restored=S.migrate(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.ballast.phase,'idle');near(restored.ballast.levels[0],75);
 run(s,40);assert.ok(s.ballast.done);assert.equal(s.factor,1);
 near(s.ballast.levels.reduce((a,b)=>a+b),240);
 near(s.balance.moment,moment-2*50*6.2*1.025);
 near(S.actualDraft(s),ukc);assert.ok(Math.abs(s.balance.heel)<heel);
 assert.ok(!S.ballastOrder(s,0,-1,15));assert.ok(S.ballastOrder(s,1,1,20));
 S.ballastCommand(s,'align');run(s,8);S.ballastCommand(s,'start');run(s,2);
 S.ballastCommand(s,'stop');const levels=s.ballast.levels.slice();run(s,4);
 assert.deepEqual(s.ballast.levels,levels);
}
console.log('PASS — autorização, MNM, bomba, conservação de massa, correção da banda e parada');
{
 R.ship();R.machinery();
 const s=S.fresh(),p={x:1.50,z:-.7,level:-1,y:R.walkLevels[-1],yaw:Math.PI};
 for(let i=0;i<65;i++)R.walkStep(p,1,0,.05,s);
 near(p.y,R.walkLevels[-1]+1.87);assert.ok(p.z< -6);
 for(let i=0;i<65;i++)R.walkStep(p,-1,0,.05,s);
 near(p.y,R.walkLevels[-1]);
}
console.log('PASS — subida e descida do estrado superior do MCP');
{
 let s=S.newRotation({role:11,sky:'calmo'},()=>.4);
 const items=S.generateService('full',()=>.14).stowage;
 assert.equal(items.length,28);
 for(const c of items)c.unit=s.voyage.unit;
 Object.assign(s.voyage,{out:items,index:6,handled:0});
 Object.assign(s,dock(),{stage:4,voyage:s.voyage,rotation:s.rotation,bulk:null});
 S.installBoom(s,false,true);
 for(let i=0;i<28;i++){
  const a=S.pendingLift(s).anim;
  assert.equal(a.i,i);
  const slots=R.stagedCargo(s,null);
  assert.equal(new Set(slots.map(e=>e.pos.join())).size,slots.length);
  if(i===0){
   const choices=S.landingOptions(s,a),other=choices.find(o=>o.x>0&&o.bay===8);
   assert.ok(other);
   assert.ok(!S.completeLift(s,{...a,landing:{x:0,z:0}}).ok);
   assert.equal(s.stowage.length,0);
   a.landing=other;
  }
  assert.ok(S.completeLift(s,a).ok);
  if(i===0){assert.ok(s.stowage[0].x>0);assert.equal(s.stowage[0].bay,8)}
  s=S.migrate(JSON.parse(JSON.stringify(s)));
 }
 near(S.loadReport(s).dry,224);
 assert.equal(new Set(s.stowage.map(q=>q.x)).size,4);
 for(const a of s.stowage){
  assert.ok(Math.abs(a.x)-a.w/2>=1.64-1e-6);
  for(const b of s.stowage)if(a!==b)assert.ok(Math.abs(a.x-b.x)>=3.03-1e-6||Math.abs(a.z-b.z)>=6.74-1e-6);
 }
}
console.log('PASS — 28 lingadas, troca de baia, quatro fileiras, cais e corredor livres');
