const assert=require('node:assert/strict'),S=require('../core');
const trial=(draft=5,tideFixed=0)=>({...S.fresh(),...S.practiceStart,bankExercise:true,draft,tideFixed});
const at=(s,p)=>S.keel(s,p.x,p.z,s.h);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
assert.equal(S.keel({...S.fresh(),x:100000,z:10000}),null);
assert.equal(S.keel({...S.fresh(),...S.anchorage.externo}),null);
assert.equal(S.bedAt(S.anchorage.interno.x,S.anchorage.interno.z),10);
for(const p of [...S.soundings,...S.shoals])close(S.bedAt(p.x,p.z),p.depth);
for(const f of S.fairways){
 for(let i=1;i<f.path.length;i++){
  const a=f.path[i-1],b=f.path[i];
  for(const [p,q] of [[a,b],[b,a]]){
   assert.ok(S.clearLeg(p,q),f.name);
   const h=Math.atan2(q.x-p.x,q.z-p.z);
   for(let n=0;n<=30;n++){
    const s={...S.fresh(),x:p.x+(q.x-p.x)*n/30,z:p.z+(q.z-p.z)*n/30,draft:5.87,h};
    const k=S.keel(s);
    assert.ok(k&&k.ukc>1.5,f.name+' / '+n);
   }
  }
 }
}
for(const p of S.slips)assert.ok(at(trial(),p).ukc>2);
console.log('PASS — acessos em ambos os sentidos, gavetas, sondagens e áreas sem cobertura');
for(const [draft,level,contact] of [[4.5,0,false],[5,0,true],[5,.6,false],[5.87,1.2,false]]){
 const s=trial(draft,level);
 close(at(s,S.trainingBank).ukc,4.7+level-draft);
 assert.ok(S.setThrottle(s,65));
 let warning=false;
 for(let j=0;j<420&&!s.grounded&&s.z<S.trainingBank.z+160;j++){
  S.step(s,.25);
  if(!s.grounded&&S.keel(s).ukc<1)warning=true;
 }
 assert.ok(warning);
 assert.equal(s.grounded,contact);
 if(!contact){assert.ok(s.z>S.trainingBank.z+150);continue}
 assert.equal(S.keel(s).part,'proa');
 assert.ok(S.bedAt(s.x,s.z,true)>s.draft);
 assert.equal(S.setThrottle(s,100),false);
 assert.equal(S.dp(s),false);
 assert.equal(S.headingHold(s,45),false);
 assert.equal(S.setThruster(s,0,100),false);
 const pos=[s.x,s.z,s.h,s.damage,s.groundings,s.incidents];
 assert.deepEqual(pos.slice(3),[10,1,1]);
 for(let j=0;j<50;j++)S.step(s,.25,{jx:1,be:true});
 assert.deepEqual([s.x,s.z,s.h,s.damage,s.groundings,s.incidents],pos);
 assert.equal(s.collisionCount,0);
 assert.equal(S.groundSpeed(s),0);
 const restored=S.migrate(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.grounded,true);
 assert.ok(S.recoverGrounding(restored));
 assert.equal(restored.grounded,false);
 assert.ok(S.keel(restored).ukc>.84);
 assert.equal(restored.damage,10);
 assert.equal(restored.throttle,0);
 assert.equal(S.recoverGrounding(restored),false);
 assert.ok(S.depthSettings(s,5,.6));assert.equal(s.grounded,false);
}
console.log('PASS — calado, maré, contato de proa, avaria única, persistência e recuperação');
{
 const s={...trial(),...S.trainingBank};
 assert.ok(S.bedAt(s.x,s.z)>10,'fictional bank leaked to campaign');
 assert.equal(S.depthSettings(s,NaN,1.2),false);
 assert.equal(S.depthSettings(s,5,10),false);
 assert.ok(S.depthSettings(s,5,null));assert.ok(s.grounded);
 close(S.tideAt(s),0);
 s.seconds=22356;S.step(s,.1);close(S.tideAt(s),1.2);assert.ok(!s.grounded);
 s.z+=84;assert.equal(S.keel(s).part,'popa');
 s.h=Math.PI;s.z-=168;assert.equal(S.keel(s).part,'popa');
 const fast=trial();fast.factor=600;S.setThrottle(fast,100);
 assert.equal(S.timeFactor(fast),1);
 for(let i=0;i<120&&!fast.grounded;i++)S.step(fast,.5);
 assert.ok(fast.grounded);assert.equal(fast.factor,1);
 const old=S.fresh();delete old.draft;delete old.tideFixed;
 assert.equal(S.migrate(old).draft,5);
}
console.log('PASS — banco restrito ao treino, inversão de proa, ciclo de maré e alta aceleração');
