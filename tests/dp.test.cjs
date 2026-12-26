'use strict';
const S=require('../core.js'),assert=require('node:assert/strict');

function approach(distance){
 const s=S.newVoyage({},()=>.56),id=s.voyage.unit,u=S.unitCenter(id);
 s.voyage.index=10;s.anchor='peado';
 s.x=u.x-750;s.z=u.z;
 s.driftReports[id]={x:-.21,z:.12,elapsed:60};
 assert.ok(S.reportDrift(s,id));
 assert.equal(S.station(s),null);
 assert.ok(S.authorize(s,id,S.entryChecks.offshore.map(()=>true)));
 const t=S.workPoint(s,id);
 s.x=t.x;s.z=t.z+distance;s.h=s.approachPlans[id].h-3*Math.PI/180;
 assert.ok(S.dp(s));
 return s;
}
for(const d of [8.3,9,9.01]){
 const s=approach(d);
 assert.equal(S.station(s).ready,d<=9);
 assert.equal(S.action(s).ok,d<=9);
 if(d>9)assert.match(S.reason(s),/9 m/);
}
{
 const s=approach(4);
 s.h+=.5;
 assert.equal(S.station(s).aligned,false);
 assert.equal(S.action(s).ok,false);
}
console.log('PASS — VHF, proa e limite inclusivo de 9 m na missão da FORTE');

for(const rough of [false,true]){
 const s=approach(5);
 s.rough=rough;
 const before=S.driveOutput(s).power.slice();
 assert.ok(before.every(v=>v>0));
 assert.ok(s.thrusterActual.every(v=>v<0));
 s.x+=1;s.z+=2;s.h+=.12;
 S.step(s,.25);
 assert.notEqual(s.dpDrive.power[0],s.dpDrive.power[1]);
 for(let i=0;i<480;i++){
  S.step(s,.25);
  assert.ok(s.dpDrive.power.every(v=>v>=0&&v<=100));
  assert.ok(s.thrusterActual.every(v=>Math.abs(v)<=1));
 }
 assert.ok(S.stable(s)&&S.groundSpeed(s)<.1);
 assert.ok(Math.hypot(s.x-s.dpX,s.z-s.dpZ)<.2);
 assert.ok(Math.abs(s.h-s.dpH)<.001);
 assert.ok(s.wakeTrail.some(p=>p.jets.every(j=>j?.dp)));
 assert.notDeepEqual(s.dpDrive.power,before);
 for(const op of ['hose','liftActive']){
  s[op]=true;S.step(s,.2,{left:true,be:true});
  assert.ok(s.dp&&S.propellerWash(s,0)&&S.propellerWash(s,1));
  assert.ok(s.thrusterActual.some(v=>Math.abs(v)>.001));
  s[op]=false;
 }
 const saved=S.migrate(JSON.parse(JSON.stringify(s)));
 assert.ok(saved.dp&&saved.dpDrive.power.every(v=>v>0));
 assert.ok(S.setThrottle(saved,10));
 assert.ok(!saved.dp&&!saved.dpDrive);
 assert.deepEqual(saved.thrusterActual,[0,0]);
 for(const failure of [S.failure,S.thrusterFailure]){
  const q=approach(5);failure(q,0);
  assert.ok(!q.dp&&!q.dpDrive);
  assert.equal(S.propellerWash(q,1),null);
  assert.deepEqual(q.thrusterActual,[0,0]);
 }
}
console.log('PASS — quatro propulsores, deriva, guinada, mangote, içamento, avarias e retomada manual');

const piers=S.macae.features.filter(f=>f.name?.startsWith('Pier'));
assert.equal(piers.length,3);
for(const f of piers){
 const [[x,z],[x2,z2],,b]=f.p,h=Math.atan2(x-b[0],z-b[1]),u=Math.sin(h),v=Math.cos(h);
 assert.ok(S.terrainDepth(x,z,h)>0);
 for(const dx of [-25,25]){
  const p={...S.fresh(),x:(x+x2)/2+v*dx-u*33,z:(z+z2)/2-u*dx-v*33,h,draft:5.87,tideFixed:0};
  assert.equal(S.terrainDepth(p.x,p.z,h),0);
  assert.equal(S.keel(p).bed,9);
  assert.equal(S.migrate({...p,grounded:true}).grounded,false);
  S.step(p,.2);assert.ok(!p.grounded);
 }
}
console.log('PASS — seis berços de Imbetiba com 9 m e estruturas sólidas');

assert.equal(S.crewSize,15);
assert.equal(new Set(S.roster.map(m=>m.name)).size,15);
for(const t of ['A','B']){
 assert.deepEqual(S.roster.filter(m=>m.watch===t).map(m=>m.name.split(' ')[0]),[t==='A'?'Imediato':'Comandante','Piloto','MNC','MNC','MNM']);
}
const v=S.newVoyage();
for(const [hour,watch] of [[6.5,'A'],[11.99,'A'],[12,'B'],[23.99,'B'],[24,'A']]){
 v.seconds=(hour-6.5)*3600;
 assert.equal(S.dutyWatch(v),watch);
 assert.equal(v.voyage.index,0);
 assert.equal(v.voyage.crewChange,undefined);
}
let previous={embarked:0,disembarked:0};
for(let i=0;i<=1000;i++){
 const p=S.crewExchange(i/1000);
 for(const k of ['embarked','disembarked'])assert.ok(p[k]>=previous[k]&&p[k]<=previous[k]+1);
 if(p.disembarked)assert.equal(p.embarked,15);
 assert.ok(p.walkers.length<=3);
 previous=p;
}
assert.equal(previous.disembarked,15);
console.log('PASS — rendição diária independente e troca integral dos 15 pelo acesso de boreste');
