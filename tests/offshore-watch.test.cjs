'use strict';
const assert=require('node:assert/strict'),S=require('../core');
const ship=S.fresh();
for(const id of Object.keys(S.missionIds)){
 const u=S.unitCenter(id),sides=new Set(),cranes=new Set(),headings=new Set();
 for(let i=0;i<360;i++){
  const a=i*Math.PI/180,d={x:Math.sin(a),z:Math.cos(a)};
  const p=S.driftPlan(ship,id,d);
  assert.ok(p&&p.radius<=70,id+' '+i);
  const dx=p.x-u.x,dz=p.z-u.z;
  assert.ok(dx*d.x+dz*d.z>0);
  assert.ok(dx*d.x>=0&&dz*d.z>=0);
  const east=p.unitSide==='leste'?1:-1,fore=p.crane==='vante'?1:-1;
  const bearing=(x,z)=>(x-dx)*Math.cos(p.h)-(z-dz)*Math.sin(p.h);
  const side=p.side==='BE'?1:-1;
  assert.ok(side*bearing(0,0)>=6-1e-6);
  assert.ok(side*bearing(east*18,fore*(S.isFPSO(id)?40:25))>=6-1e-6);
  sides.add(p.side);cranes.add(p.crane);headings.add(Math.round(p.h*180/Math.PI));
 }
 assert.equal(sides.size,2);assert.equal(cranes.size,2);assert.ok(headings.size>180);
}
console.log('PASS — 360 direções por unidade, deriva afastando, bordo da unidade e do guindaste');
const checks=S.entryChecks.offshore.map(()=>true);
for(const seed of [1200,1]){
 let s=S.newRotation({role:11,sky:'calmo'},()=>.4);
 s.rotation.seed=seed;
 const u=S.unitCenter('f');
 Object.assign(s.voyage,{index:10,unit:'f'});
 Object.assign(s,{x:u.x-14*S.NM,z:u.z,anchor:'pronto',moored:false});
 assert.ok(!S.hourCall(s,'f'));s.x=u.x-10*S.NM;
 assert.ok(S.hourCall(s,'f'));assert.ok(!S.hourCall(s,'f'));
 s.x=u.x-900;
 assert.ok(!S.hourRange(s,'f'));
 s.driftReports.f={x:.1,z:.2};
 assert.ok(S.reportDrift(s,'f'));
 assert.ok(!S.submitCheck(s,'f',[]));
 assert.ok(S.submitCheck(s,'f',checks));
 assert.ok(!S.submitCheck(s,'f',checks));
 assert.equal(s.review.status,'checking');
 assert.ok(!s.clearance.f);
 s.seconds+=25;S.step(s,.1);
 if(seed===1200){
  assert.equal(s.review.status,'busy');
  s=S.migrate(JSON.parse(JSON.stringify(s)));
  s.seconds=s.review.available;s.x=u.x-450;S.step(s,.1);
  assert.equal(s.review.status,'pending');assert.ok(!s.clearance.f);
  s.x=u.x-900;S.step(s,.1);
 }
 assert.ok(s.clearance.f);assert.ok(!s.review);
}
console.log('PASS — PSV chama P-65, checklist por e-mail, bordo ocupado, retomada e liberação');
for(const cause of ['Berço ocupado','Janela de atracação','Carga em trânsito']){
 const s=S.newRotation({role:11,sky:'calmo'},()=>.4);
 s.voyage.index=14;
 Object.assign(s,{x:S.anchorage.alfa.x,z:S.anchorage.alfa.z,berthId:'im1a',berthSide:'BB',moored:false,anchor:'pronto'});
 s.rotation.booking={berth:s.berthId,cause,ready:s.seconds+600};
 assert.ok(S.hailPort(s));assert.equal(S.portCall(s).hold,cause);
 assert.ok(S.setAnchor(s,'fundeado').ok);
 S.selectTime(s,1800);S.step(s,.5);
 assert.equal(s.factor,1);assert.ok(!S.portCall(s).hold);assert.ok(!S.portCall(s).cleared);
 assert.equal(s.voyage.index,14);
}
console.log('PASS — espera antes da atracação, nova chamada na mesma ordem');
{
 const s=S.newRotation({role:11,sky:'calmo'},()=>.4),r=s.rotation,v=s.voyage;
 Object.assign(v,{index:16,back:[{}]});
 Object.assign(r,{seed:1972,to:'im1a',completed:1});
 Object.assign(s,{berthId:r.to,berthSide:'BB',moored:true,anchor:'pronto'});
 S.installBoom(s,false,true);
 assert.ok(S.action(s).ok);assert.equal(v.index,17);
 assert.ok([24,48].includes((r.rebook.ready-s.seconds)/3600));
 Object.assign(s,{x:S.anchorage.alfa.x,z:S.anchorage.alfa.z,moored:false});
 delete s.boom;delete s.berthId;v.index=18;
 assert.ok(S.setAnchor(s,'fundeado').ok);
 assert.equal(v.index,19);assert.ok(S.action(s).ok);
 assert.equal(v.index,3);assert.equal(r.from,'im1a');assert.ok(v.out.length>0);
}
console.log('PASS — offload atrasado, fundeio depois do backload e retorno à mesma base');
