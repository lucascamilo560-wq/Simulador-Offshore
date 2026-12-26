'use strict';
const {installed,clear}=require('../tools/test-port.cjs');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),S=require('../core.js');
const s={...S.fresh(),sky:'calmo'},c=vm.createContext({Offshore:S,console,walker:{level:0}});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const R=vm.runInContext('({ship,crewCycle,walkCollision,changeDoor,roomDoors,nearestDoor,bridgeData,bridgeCamera,panelAt,accommodations,launchScene,cabinPanes})',c);
function at(m){s.seconds=(m+1050)%1440*60;return S.crewRoutine(s)}
for(let m=0;m<1440;m++){
 const crew=at(m);
 assert.equal(new Set(crew.map(a=>a.id)).size,15);
 assert.ok(crew.every(a=>a.task&&a.place));
 assert.equal(crew.filter(a=>a.station==='pilot').length,1);
 assert.equal(crew.filter(a=>a.station==='command').length,1);
 assert.equal(crew.filter(a=>a.station==='engine'&&a.position===0).length,1);
 assert.equal(crew.filter(a=>a.station==='engine'&&a.position===1).length,1);
 const meals=crew.filter(a=>a.station==='meal');
 assert.equal(new Set(meals.map(a=>a.position)).size,meals.length);
 assert.ok(meals.length<=8);
}
assert.equal(at(719)[2].station,'pilot');
assert.equal(at(720)[3].station,'pilot');
assert.equal(at(1439)[3].station,'pilot');
assert.equal(at(0)[2].station,'pilot');
for(const m of [360,690,1050,1410]){
 const diners=new Set([m,m+30,m+60].flatMap(t=>at(t).filter(a=>a.station==='meal').map(a=>a.id)));
 assert.equal(diners.size,15);
}
at(705);
assert.ok(R.accommodations(s,.3,10).d.every(Number.isFinite));
at(600);assert.equal(R.crewCycle(2,s).length,2);
const v=S.newVoyage({},()=>.42);v.sky='calmo';
const a=S.pendingLift(v);assert.equal(a.ok,true);
v.sky='temporal';
assert.equal(S.pendingLift(v).ok,false);
assert.equal(S.completeLift(v,a.anim).ok,false);
assert.equal(R.launchScene(v,null,0).d.length,0);
assert.equal(S.pendingLift({...s,sky:'temporal',stage:0}),null);
s.moored=true;S.installBoom(s,true,true);clear(s);assert.ok(S.startMooring(s,'release').ok);
s.sky='temporal';
const elapsed=s.mooringOp.elapsed;
S.step(s,.3);
assert.ok(s.mooringOp.elapsed>elapsed);
assert.equal(S.mooringCommand(s).ok,false);
for(let m=0;m<1440;m+=15){
 assert.ok(at(m).every(a=>a.station!=='deck'));
 assert.equal(at(m).filter(a=>a.station==='operation').length,2);
 assert.equal(R.crewCycle(1,s).length,0);
}
s.sky='calmo';S.step(s,.3);assert.ok(s.mooringOp.elapsed>elapsed);
assert.ok(S.roughWeather({...s,sky:'manual',windKnots:35}));
console.log('PASS — rotina de 24 horas, refeições, serviço contínuo e continuidade dos cabos e suspensão da lancha');
const n={...S.fresh(),x:40000,z:15100,h:Math.PI/2,sky:'vento'};
assert.ok(S.dp(n));n.x+=4;n.z+=3;
const d=R.bridgeData(n);
assert.equal(d.dp,5);assert.equal(d.hdg,90);
assert.deepEqual(d.power,S.driveOutput(n).power);
assert.equal(d.radar({x:n.x+15,z:n.z}).y,15);
assert.equal(Math.round(d.radar({x:n.x,z:n.z-20}).x),20);
for(const aft of [false,true]){
 const aim=aft?[[-1.289,-.289],[-1.059,-.326],[-.847,-.428],[-.604,-.721]]:[[-.540,-.475],[.450,-.495],[1.008,-.309],[1.212,-.207]];
 for(const [i,[yaw,pitch]] of aim.entries())assert.equal(R.panelAt(500,275,1000,550,aft,yaw,pitch),i);
 assert.equal(R.panelAt(450,170,1000,550,aft,0,-.095),-1);
 assert.notDeepEqual(R.bridgeCamera(n,aft,0,0,0,true).eye,R.bridgeCamera(n,aft,0,0).eye);
}
console.log('PASS — azimutes, posição DP, orientação do radar e seleção dos quatro instrumentos de vante e ré');
R.ship();
const p=S.fresh();
for(const d of R.roomDoors){
 const loc={level:d.level,z:d.z,x:d.x-.54*d.side};
 assert.equal(R.nearestDoor(loc),d.id);
 assert.equal(R.walkCollision(loc,d.x,d.z,p),false,d.id);
 assert.ok(R.changeDoor(p,loc));
 assert.equal(R.walkCollision(loc,d.x,d.z,p),true);
 assert.equal(R.changeDoor(p,{...loc,x:d.x}),false);
 assert.ok(R.changeDoor(p,loc));
 assert.equal(R.walkCollision(loc,d.x,d.z,p),false);
}
for(let level=0;level<3;level++)assert.ok(R.cabinPanes(level).d.every(Number.isFinite));
console.log('PASS — portas de todos os compartimentos, soleiras e vidros');
const job={...S.fresh(),role:1,sky:'temporal'};
assert.equal(S.task(job,0),false);
job.sky='calmo';assert.ok(S.task(job,0));
S.step(job,.2);const initial=job.task.progress;
job.sky='temporal';S.step(job,.2);assert.equal(job.task.progress,initial);
job.sky='calmo';S.step(job,.2);assert.equal(job.task.progress,0);
assert.equal(S.finishTask(job),false,'Engatar o gato não pode ser concluído pelo relógio');
const timed={...S.fresh(),role:1,sky:'calmo'};assert.ok(S.task(timed,1));S.step(timed,.2);
const before=timed.task.progress;timed.sky='temporal';S.step(timed,.2);assert.equal(timed.task.progress,before);
timed.sky='calmo';S.step(timed,.2);assert.ok(timed.task.progress>before);
assert.ok(S.task({...S.fresh(),role:0,sky:'temporal'},1));
console.log('PASS — atividade de convés suspensa e serviço interno permitido no temporal');
{
 const ship={...S.fresh(),x:20000,z:-25000,u:5,anchor:'pronto'};
 for(let m=0;m<1440;m++){
  ship.seconds=(m+1050)%1440*60;
  const team=S.crewRoutine(ship);
  const watch=team.filter(a=>a.station==='pilot'||a.station==='command');
  assert.equal(watch.length,2);
  assert.ok(watch.every(a=>a.id<4));
  if(m%60===0&&![6,12,18,0].includes(m/60)||[0,720].includes(m)){
   assert.equal(watch[0].name,m<720?'Imediato':'Comandante');
   assert.equal(watch[1].name,m<720?'Piloto 1':'Piloto 2');
  }
  if(m===480||m===960){
   const lookout=team.filter(a=>a.station==='lookout');
   assert.equal(lookout.length,1);
   assert.equal(lookout[0].watch,S.dutyWatch(ship));
   assert.equal(S.crewRoutine({...ship,dp:true}).some(a=>a.station==='lookout'),false);
  }
 }
}
