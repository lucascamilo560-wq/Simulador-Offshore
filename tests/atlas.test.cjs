'use strict';
const {installed,clear}=require('../tools/test-port.cjs');
const S=require('../core'),assert=require('node:assert/strict');
const tick=(s,seconds)=>{for(let j=0;j<seconds*2;j++)S.step(s,.5)};
const command=s=>{
 if(s.moored&&!S.dockCycle(s)&&s.boom?.phase!=='yard'&&['repair','depart'].includes(phase(s)))clear(s);
 if(S.portCall(s)){assert.ok(S.hailPort(s));assert.ok(S.authorize(s,'port',S.entryChecks.port.map(()=>true)))}
 const a=S.action(s);assert.ok(a.ok,a.msg)};
const phase=s=>S.current(s)[3];
function position(s,id){
 const {x,z,h}=S.berthTarget(id);
 Object.assign(s,{x,z,h,u:0,w:0,yaw:0,anchor:'pronto',berthId:id,berthSide:'BB'});
}
for(const planned of [false,'Empresa','Contratante']){
 let s=S.newRotation({role:11,sky:'calmo'},()=>.33);
 s.voyage.index=planned?16:14;s.stowage=[];
 position(s,'im3b');
 const initial={...s.rotation.maintenance};
 if(planned){
  s.moored=true;s.mooringLines.fill(true);
  s.rotation.maintenance={by:planned,hours:planned==='Empresa'?8:12,at:s.seconds+10*86400,intro:planned==='Empresa'};
  s.seconds+=11*86400;
  assert.ok(S.maintenanceDue(s));assert.equal(phase(s),'dispatch');
  command(s);assert.equal(phase(s),'depart');
  command(s);tick(s,14);
 }else{
  s.damage=38;
  assert.ok(S.requestRepair(s));
 }
 assert.equal(s.berthId,'navship');
 position(s,'navship');command(s);tick(s,14);clear(s);
 assert.equal(phase(s),'repair');
 const start=s.seconds,origin=[s.x,s.z],saved=JSON.stringify(s.voyage),hours=s.rotation.repair.hours;
 command(s);tick(s,10);
 assert.ok(S.dockCycle(s).offset<=-9);
 tick(s,11);assert.equal(S.dockCycle(s).lift,7.81);
 assert.ok(S.dist(s,S.atlas)<9);
 if(!planned)assert.equal(s.damage,38);
 s=S.migrate(JSON.parse(JSON.stringify(s)));
 assert.ok(!s.mooringLines.some(Boolean));assert.equal(S.dockCycle(s).percent,47);
 if(planned==='Empresa')command(s);else tick(s,23);
 assert.deepEqual([s.x,s.z],origin);
 assert.ok(!S.dockCycle(s)&&s.mooringLines.every(Boolean)&&s.moored);
 assert.ok(Math.abs(s.seconds-start-hours*3600)<.001);
 assert.equal(s.damage,0);assert.equal(JSON.stringify(s.voyage),saved);
 assert.equal(phase(s),'depart');
 command(s);tick(s,14);
 assert.equal(s.rotation.repair,null);
 if(planned){
  const next={...s.rotation.maintenance};
  assert.ok(!next.intro&&!S.maintenanceDue(s));
  assert.ok(next.at>=start+365*86400&&next.at<=s.seconds+1460*86400);
  assert.equal(S.requestRepair(s,next.by),false);
  for(let j=0;j<6;j++){
   relieve(s);s=S.migrate(JSON.parse(JSON.stringify(s)));
   assert.deepEqual(s.rotation.maintenance,next);
   assert.ok(!S.maintenanceDue(s));
  }
  s.voyage.index=14;s.damage=13;assert.ok(S.requestRepair(s));
 }else{
  assert.equal(s.berthId,'im3b');
  assert.deepEqual(s.rotation.maintenance,initial);
 }
}
console.log('PASS — ATLAS, avaria, empresa e contratante, relógio, carga, retomada e saída');

function relieve(s){
 s.seconds=s.rotation.start+S.rotationLength;
 s.voyage.index=21;s.voyage.crewChange={at:s.seconds};s.rotation.relief=true;
 command(s);
}
const dates=new Set(),issuers=new Set();
for(let i=1;i<=10;i++){
 let s=S.newRotation({role:11,sky:'calmo'},()=>i/11);
 const first=(s.rotation.maintenance.at-s.seconds)/86400+1;
 assert.ok(s.rotation.maintenance.intro&&first>=10&&first<=18);
 // Miss the introductory call, then cross years and several changes of crew.
 relieve(s);
 const next={...s.rotation.maintenance};
 assert.ok(!next.intro);dates.add(next.at);issuers.add(next.by);
 while(s.seconds+S.rotationLength<=next.at)relieve(s);
 s.seconds=next.at-1;
 assert.ok(!S.maintenanceDue(s));s.seconds++;
 assert.ok(S.maintenanceDue(s));
 s.voyage.index=16;s.rotation.due=s.seconds+86400;s.moored=true;
 assert.equal(S.current(s)[2],'Aceitar docagem');command(s);
 assert.equal(s.rotation.repair.by,next.by);
}
assert.ok(dates.size>5&&issuers.size===2);
console.log('PASS — janela inicial, intervalos plurianuais, trocas de turma e reparo avulso');
