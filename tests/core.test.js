'use strict';
const {installed,clear}=require('../tools/test-port.cjs');
const assert=require('node:assert/strict'),S=require('../core');let s=S.fresh();function act(){installed(s);if(S.portTask(s)?.phase==='secured')clear(s);let a=S.action(s);assert.equal(a.ok,true,a.msg);if(['references','hose'].includes(a.anim?.k))assert.ok(S.completeLift(s,a.anim).ok);for(let i=0;s.mooringOp&&i<200;i++)S.step(s,.1);assert.equal(s.mooringOp,null)}function positioningFixture(t){s.x=t.x;s.z=t.z;s.h=t===S.ports.port?S.dockHeading:0;s.u=s.w=s.throttle=0;s.dp=false;
 if(t!==S.ports.port){let id=Object.keys(S.ports).find(id=>S.ports[id]===t),u=S.unitCenter(id);s.x=u.x-650;s.z=u.z;s.factor=5;
 assert.equal(S.authorize(s,id),false);let test=S.startDrift(s,id);assert.ok(test.ok,test.msg);for(let i=0;i<610&&s.driftTest.status==='running';i++)S.step(s,.1);
 assert.equal(s.driftTest.status,'ready',s.driftTest.msg);assert.ok(s.driftReports[id].speed>0);assert.ok(S.reportDrift(s,id));assert.ok(S.authorize(s,id,S.entryChecks.offshore.map(()=>true)));
 let p=S.workPoint(s,id);s.x=p.x;s.z=p.z;s.h=s.approachPlans[id].h;s.u=s.w=s.yaw=s.throttle=0;s.factor=1;assert.ok(S.dp(s));assert.ok(S.stable(s));}}

act();assert.equal(S.action(s).ok,false);s.anchor='pronto';act();assert.equal(S.action(s).ok,false);assert.equal(S.route,undefined);positioningFixture(S.ports.port);
assert.match(S.action(s).msg,/VHF/);assert.ok(S.hailPort(s));
assert.ok(S.authorize(s,'port',S.entryChecks.port.map(()=>true)));
act();for(let i=0;i<5;i++)act();assert.equal(s.stage,4);assert.equal(s.bulk.stock,0);act();act();s.factor=1800;for(let i=0;i<30;i++)S.step(s,.5);assert.equal(s.bulk.stock,600);act();s.factor=1;act();positioningFixture(S.ports.a);assert.ok(S.stable(s));act();for(let i=0;i<3;i++)act();act();act();positioningFixture(S.ports.b);act();act();act();act();assert.equal(s.stage,11);assert.equal((600-s.volume)/s.rate,6);act();assert.ok(s.pump);s.factor=120;for(let i=0;i<1805;i++)S.step(s,.1);assert.equal(s.volume,600);act();act();act();assert.equal(s.stage,13);assert.ok(s.cargo.every(x=>x===2));assert.equal(s.hose,false);assert.equal(s.voyages,1);s=S.fresh();s.stage=11;positioningFixture(S.ports.b);s.hose=true;act();S.failure(s,1);assert.equal(s.pump,false);assert.equal(s.dp,false);assert.equal(S.dp(s),false);s=S.fresh();assert.equal(S.task(s,0),true);assert.equal(S.finishTask(s),false);s.factor=120;s.moored=true;for(let i=0;i<100;i++)S.step(s,.01);assert.equal(S.finishTask(s),true);assert.equal(s.xp,25);console.log('PASS — campanha completa, DP, manifesto, 600m³, falha e carreira');
function water(){let q=S.fresh();q.x=12000;q.z=-12000;return q}
s=water();assert.equal(S.setAz(s,0,0,100),true);assert.equal(S.setAz(s,1,0,100),true);for(let i=0;i<300;i++)S.step(s,1/30);assert.ok(s.u>6.5);assert.ok(Math.abs(s.h)<.01);s=water();S.setAz(s,0,0,100);S.setAz(s,1,180,100);for(let i=0;i<120;i++)S.step(s,1/30);assert.ok(Math.abs(s.u)<.01);assert.ok(Math.abs(s.h)>.5);S.failure(s,0);assert.equal(s.power[0],0);assert.equal(S.setAz(s,0,40,50),false);S.zeroAz(s);assert.equal(s.azMode,false);assert.equal(s.power[1],0);s=water();S.setAz(s,0,90,60);S.setAz(s,1,90,60);for(let i=0;i<120;i++)S.step(s,1/30);assert.ok(s.w>1);S.dp(s);assert.equal(s.azMode,false);assert.deepEqual(s.power,[0,0]);console.log('PASS — propulsores independentes, rotação, lateral, falha e transição DP');


s=water(); assert.ok(S.setThrottle(s,70));for(let i=0;i<550;i++)S.step(s,.03,{jx:.7});assert.ok(s.h>.3);assert.ok(s.u>0);S.setThrottle(s,-100);for(let i=0;i<500;i++)S.step(s,.03);assert.ok(s.u<-3);S.stop(s);for(let i=0;i<500;i++)S.step(s,.03);assert.ok(Math.abs(s.u)<.05);console.log('PASS — manete avante/ré, guinada e inércia');
s=water();assert.ok(S.headingHold(s,90));S.setThrottle(s,50);for(let i=0;i<2000;i++)S.step(s,.03);assert.ok(Math.abs(S.angle(s.h-Math.PI/2))<.12);S.step(s,.03,{jx:1});assert.equal(s.guide,false);
// Autopilot does not select a destination, set power, brake, or correct COG.
s=water();s.x=12000;s.z=-12000;s.stage=5;s.rough=true;assert.ok(S.headingHold(s,0));assert.equal(s.throttle,0);let x0=s.x,z0=s.z;for(let i=0;i<200;i++)S.step(s,.025);assert.ok(s.x>x0+3);assert.ok(Math.abs(s.h)<.02);assert.equal(s.throttle,0);S.setThrottle(s,65);for(let i=0;i<600;i++)S.step(s,.025);assert.ok(s.z>z0+50);assert.ok(s.guide);assert.equal(s.setHeading,0);assert.ok(Math.abs(S.angle(s.h))<.02);assert.ok(S.course(s)>1&&S.course(s)<40);assert.equal(s.throttle,65);assert.equal(s.dp,false);assert.equal(s.moored,false);
s.stage=8;S.step(s,.1);assert.equal(s.setHeading,0);assert.equal(s.throttle,65);assert.equal(s.guide,true);
s=water();S.bothAz(s,0,45);S.headingHold(s,90);assert.equal(s.throttle,45);assert.equal(s.guide,true);assert.equal(s.azMode,false);
for(const [a,field,sign] of [[0,'u',1],[180,'u',-1],[90,'w',1],[270,'w',-1]]){s=water();s.x=12000;s.z=-12000;assert.ok(S.bothAz(s,a,70));for(let i=0;i<320;i++)S.step(s,.025);assert.ok(s[field]*sign>1.3,field);assert.ok(S.groundSpeed(s)>1);assert.ok(Math.abs(s.h)<.05);}
s=water();s.moored=true;assert.equal(S.bothAz(s,0),false);assert.match(S.propulsionBlock(s),/AMARRADO/);s.moored=false;s.anchor='fundeado';assert.match(S.propulsionBlock(s),/FUNDEADO/);s.anchor='peado';assert.ok(S.bothAz(s,0));console.log('PASS — quatro direções azimutais, bloqueios, piloto sem destino e COG sujeito à corrente');

assert.ok(S.dist(S.ports.port,S.ports.a)/S.NM>62&&S.dist(S.ports.port,S.ports.a)/S.NM<64);assert.ok(S.dist(S.ports.a,S.ports.b)/S.NM>3&&S.dist(S.ports.a,S.ports.b)/S.NM<3.2);assert.equal(S.allUnits.length,75);assert.equal(S.unitCenter('a').id,'P-25');assert.equal(S.unitCenter('b').id,'P-31');
s=water();s.stage=5;assert.equal(S.authorize(s),false);positioningFixture(S.ports.a);assert.equal(S.reason(s),'');s.clearance.a=false;assert.match(S.reason(s),/VHF/);S.step(s,.1);assert.ok(s.zoneBreach.a);assert.ok(s.incidents>0);
s=water();let t=S.trafficAt(s.seconds)[0];s.x=t.x;s.z=t.z;S.setThrottle(s,50);S.step(s,.05);assert.equal(s.collisionCount,1);assert.equal(s.damage,25);assert.equal(s.throttle,0);assert.ok(s.trafficContact);
s=water();s.x=180000;s.z=-170000;s.factor=1800;S.setThrottle(s,65);let z=s.z;S.step(s,.1);assert.ok(s.z-z>500);assert.ok(s.seconds>=170);console.log('PASS — distâncias em MN, controle de acesso, colisão com tráfego, tempo e deslocamento coerentes');

// Regression: the joystick cannot accidentally override the separate throttle.
s=water();s.x=12000;s.z=-12000;let fromX=s.x,fromZ=s.z;S.setThrottle(s,100);for(let i=0;i<600;i++)S.step(s,.025,{jx:.2,jy:-.9});assert.equal(s.throttle,100);assert.ok(s.u>6);assert.ok(Math.hypot(s.x-fromX,s.z-fromZ)>20);assert.ok(s.h>.1);assert.ok(s.runMetres>20);assert.ok(S.bodyMotion(s).long>0);
S.setThrottle(s,-100);for(let i=0;i<600;i++)S.step(s,.025,{jx:-.1,jy:1});assert.equal(s.throttle,-100);assert.ok(s.u<-3.4);assert.ok(S.bodyMotion(s).long<0);
// An intersecting hull from an older save must be able to reverse out.
s=water();s.x=S.ports.a.x+4;s.z=S.ports.a.z;s.h=Math.PI/2;s.stage=5;fromX=s.x;S.setThrottle(s,-100);for(let i=0;i<400;i++)S.step(s,.025);assert.equal(s.throttle,-100);assert.ok(s.x<fromX-15);assert.equal(s.contact,false);assert.ok(S.groundSpeed(s)>2);
// Physical contact remains, and attempting to move toward the structure cannot tunnel.
s=water();s.x=S.ports.a.x-5;s.z=S.ports.a.z;s.h=Math.PI/2;s.stage=5;S.setThrottle(s,100);for(let i=0;i<320;i++)S.step(s,.025);assert.ok(s.x<=S.ports.a.x);assert.ok(s.contact);let stuck=s.x;S.setThrottle(s,-100);for(let i=0;i<400;i++)S.step(s,.025);assert.ok(s.x<stuck-12);assert.equal(s.contact,false);
console.log('PASS — manete independente da guinada, ré para afastar casco e colisão não atravessável');

// Collision regression: moving traffic cannot traverse the player ship, even when
// time is accelerated. Continuous contact scores exactly one impact and permits retreat.
s=S.fresh();let npc=S.trafficAt(0).find(t=>t.id==='Apoio 1');
function ahead(t,d,h){s.x=t.x+Math.sin(t.h)*d;s.z=t.z+Math.cos(t.h)*d;s.h=S.angle(t.h+h);}
function noOverlap(){for(let n of S.nearbyTraffic(s,110))assert.ok(S.hullDepth(s,n)<1e-6,n.id+' overlap');}
ahead(npc,110,Math.PI);s.factor=1800;S.setThrottle(s,100);
for(let i=0;i<600;i++){S.step(s,.05);noOverlap();}
assert.equal(s.collisionCount,1);assert.equal(s.damage,25);assert.equal(s.trafficContact,npc.id);assert.equal(s.factor,1);assert.ok(s.trafficDelay[npc.id]>10);
S.setThrottle(s,-100);for(let i=0;i<1000;i++){S.step(s,.05);noOverlap();}
assert.equal(s.trafficContact,null);assert.equal(s.collisionCount,1);assert.ok(s.u<-3);
// A moving vessel also stops when encountering a stationary/fundeado hull.
s=S.fresh();ahead(npc,110,Math.PI/2);s.anchor='fundeado';s.factor=1800;
for(let i=0;i<300;i++){S.step(s,.1);noOverlap();}
assert.equal(s.collisionCount,1);assert.equal(s.trafficContact,npc.id);assert.equal(s.factor,1);assert.ok(s.trafficDelay[npc.id]>0);
// Existing intersecting saves repair the offending traffic position before rendering.
s=S.fresh();s.x=npc.x;s.z=npc.z;s.h=npc.h;assert.ok(S.hullDepth(s,npc)>0);s=S.migrate(s);noOverlap();
assert.ok(s.trafficDelay[npc.id]>0);
// Time selection is physically coherent and leaves throttle untouched; slow near traffic or while steering.
s=S.fresh();s.x=180000;s.z=-170000;s.factor=120;S.setThrottle(s,100);let sec=s.seconds;
S.step(s,.5);assert.ok(s.seconds-sec>59);assert.equal(s.throttle,100);assert.equal(S.timeFactor(s),120);assert.equal(S.timeFactor(s,{jx:-1}),5);
s=S.fresh();ahead(npc,400,0);s.factor=1800;assert.equal(S.timeFactor(s),3);
assert.deepEqual(S.timeScales,[1,3,5,20,60,120,600,1200,1800]);console.log('PASS — dois cascos sólidos, NPC retido, avaria única, recuperação e aceleração progressiva');
// Offshore authorization is a two-message workflow using measured actual drift.
s=S.fresh();s.stage=5;let u=S.unitCenter('a');s.x=u.x-450;s.z=u.z;
assert.equal(S.startDrift(s,'a').ok,false);s.x=u.x-650;S.setThrottle(s,40);assert.equal(S.startDrift(s,'a').ok,false);
S.stop(s);s.u=s.w=0;assert.ok(S.startDrift(s,'a').ok);assert.equal(S.authorize(s,'a'),false);
S.setThrottle(s,30);S.step(s,.1);assert.equal(s.driftTest.status,'cancelled');S.stop(s);s.u=s.w=s.yaw=0;
s.x=u.x-650;s.z=u.z;s.factor=5;assert.ok(S.startDrift(s,'a').ok);let start={x:s.x,z:s.z};
for(let i=0;i<610&&s.driftTest.status==='running';i++)S.step(s,.1);
assert.equal(s.driftTest.status,'ready');let dr=s.driftReports.a;assert.ok(Math.abs(dr.speed-Math.hypot(s.x-start.x,s.z-start.z)/60*1.94384)<.002);
assert.equal(S.authorize(s,'a'),false);assert.ok(S.reportDrift(s,'a'));let pl=s.approachPlans.a;
assert.ok(['BB','BE'].includes(pl.side));assert.equal(pl.crane,dr.z>=0?'vante':'ré');assert.equal(Math.sign(pl.x-u.x),Math.sign(dr.x));assert.ok(S.authorize(s,'a',S.entryChecks.offshore.map(()=>true)));assert.equal(S.target(s).x,pl.x);
s.x=pl.x;s.z=pl.z;s.h=pl.h;s.u=s.w=0;assert.ok(S.dp(s));assert.equal(S.reason(s),'');
s.stage=6;s.cargo[0]=1;let lift=S.pendingLift(s);assert.equal(lift.anim.crane,pl.crane);assert.equal(lift.anim.side,pl.unitSide);assert.equal(s.cargo[0],1);s.liftActive=true;assert.equal(S.timeFactor(s),1);assert.equal(S.serviceFactor(s),1);assert.equal(S.setThrottle(s,20),false);assert.ok(S.completeLift(s,lift.anim).ok);s.liftActive=false;assert.equal(s.cargo[0],2);
// An old save at the FPSO finalization stage is compatible without retaking the test.
let old={...S.fresh(),v:2,stage:12,x:S.ports.b.x,z:S.ports.b.z,h:.1,dp:true,hose:true,volume:600,seconds:1234,clearance:{a:true,b:true}};
delete old.approachPlans;delete old.navSeconds;let resumed=S.migrate(old);resumed.dpX=resumed.x;resumed.dpZ=resumed.z;assert.equal(resumed.v,3);assert.equal(resumed.navSeconds,1234);assert.ok(resumed.approachPlans.b.legacy);assert.equal(S.reason(resumed),'');
resumed.factor=1800;let nav=resumed.navSeconds,clock=resumed.seconds;let traffic=S.trafficAt(nav,resumed.trafficDelay);
S.step(resumed,.5);assert.ok(Math.abs(resumed.seconds-clock-900)<.01);assert.ok(Math.abs(resumed.navSeconds-nav-.5)<.01);let later=S.trafficAt(resumed.navSeconds,resumed.trafficDelay);assert.ok(Math.hypot(later[0].x-traffic[0].x,later[0].z-traffic[0].z)<3);
console.log('PASS — deriva medida, autorização, bordo/guindaste, carga transacional, save legado e relógios separados');

// Tunneled bow and stern thrusters independently change lateral force and yaw.
function seaFixture(){let q=S.fresh();q.x=180000;q.z=-150000;return q}
function run(q,seconds=6,hold={}){for(let i=0;i<seconds*40;i++)S.step(q,.025,hold);return q}
for(const direction of [-1,1]){
 let q=seaFixture(),x=q.x;assert.ok(S.setThruster(q,0,100*direction));assert.ok(S.setThruster(q,1,100*direction));run(q);
 assert.equal(q.throttle,0);assert.ok(Math.abs(q.h)<1e-8);assert.ok(q.w*direction>2.5);assert.ok((q.x-x)*direction>10);
 q=seaFixture();S.setThruster(q,0,100*direction);run(q);assert.ok(q.h*direction>.5);
 q=seaFixture();S.setThruster(q,1,100*direction);run(q);assert.ok(q.h*direction<-.5);
 q=seaFixture();S.setThruster(q,0,100*direction);S.setThruster(q,1,-100*direction);run(q,3);assert.ok(q.h*direction>.5);assert.ok(Math.abs(q.w)<1e-8);assert.ok(Math.abs(q.u)<1e-8);
}
let q=seaFixture();S.setThruster(q,0,75);S.setThruster(q,1,50);S.setThrottle(q,65);run(q,4);assert.ok(q.u>3);assert.ok(q.w>0);assert.equal(q.thrusters[0],75);assert.equal(q.throttle,65);assert.ok(q.thrusterActual[0]<.5);
q=seaFixture();S.bothAz(q,0,40);S.setThruster(q,0,-80);run(q,4);assert.ok(q.azMode);assert.deepEqual(q.power,[40,40]);assert.ok(q.u>2);assert.ok(q.w<0);
q=seaFixture();q.factor=1800;S.setThruster(q,1,30);assert.equal(S.timeFactor(q),5);S.dp(q);assert.deepEqual(q.thrusters,[0,0]);assert.ok(q.dp);S.setThruster(q,0,30);assert.equal(q.dp,false);S.headingHold(q,0);assert.deepEqual(q.thrusters,[0,0]);S.setThruster(q,1,-50);assert.equal(q.guide,false);S.stop(q);assert.deepEqual(q.thrusters,[0,0]);assert.deepEqual(q.thrusterActual,[0,0]);
q=seaFixture();S.setThruster(q,0,50);S.thrusterFailure(q,0);assert.equal(q.thrusters[0],0);assert.equal(S.setThruster(q,0,50),false);assert.ok(S.setThruster(q,1,50));assert.equal(S.dp(q),false);S.thrusterFailure(q,0);assert.ok(S.dp(q));
for(const [k,v] of [['moored',true],['anchor','fundeado'],['hose',true],['liftActive',true]]){q=seaFixture();q[k]=v;assert.equal(S.setThruster(q,0,100),false);assert.equal(S.setThruster(q,1,-100),false);}
q=seaFixture();S.setThruster(q,0,60);q=S.migrate(q);assert.deepEqual(q.thrusters,[0,0]);q=seaFixture();q.stage=5;q.x=u.x-650;q.z=u.z;assert.ok(S.startDrift(q,'a').ok);S.setThruster(q,0,20);assert.equal(q.driftTest.status,'cancelled');
q=seaFixture();run(q,4,{be:true});assert.ok(q.w>2.5);assert.ok(Math.abs(q.h)<1e-8);run(q,4);assert.ok(Math.abs(q.w)<.2);
console.log('PASS — bow/stern independentes, translação BB/BE, giro oposto, manete e AZ, inércia, DP, avarias, deriva e aceleração');

// Shared geographic canvas and physics: genuine OSM coastline, static aids and true-north dock.
assert.ok(S.geo.land.p.length>200);assert.equal(S.geo.land.t.length,S.geo.land.p.length-2);assert.ok(S.geo.marks.length>=20);assert.ok(S.geo.buildings.length>200);
let ll=S.toGeo(S.ports.port.x,S.ports.port.z),xy=S.toLocal(ll.lon,ll.lat);assert.ok(Math.hypot(xy.x-S.ports.port.x,xy.z-S.ports.port.z)<1e-5);
assert.equal(S.dockDegrees,328);assert.equal(S.terrainDepth(S.ports.port.x,S.ports.port.z,S.dockHeading),0);
let shore=S.dockLocal(-45,0);assert.ok(S.terrainDepth(shore.x,shore.z,S.dockHeading)>10);
let entry=S.portEntry;assert.ok(S.localMap(entry.x,entry.z));assert.equal(S.terrainDepth(entry.x,entry.z,entry.h),0);
q=S.fresh();let starting=S.dockLocal(25,0);q.x=starting.x;q.z=starting.z;q.h=S.dockHeading;q.factor=5;
S.setThruster(q,0,-100);S.setThruster(q,1,-100);for(let i=0;i<500;i++){S.step(q,.025);assert.ok(S.terrainDepth(q.x,q.z,q.h)<1e-5);}
assert.ok(q.contact||q.collisionCount>0);
let legacy={...S.fresh(),stage:3,x:-70,z:100,h:0,moored:true};delete legacy.geoVersion;legacy=S.migrate(legacy);assert.equal(legacy.h,S.dockHeading);assert.equal(legacy.moored,true);assert.equal(S.terrainDepth(legacy.x,legacy.z,legacy.h),0);
console.log('PASS — coordenadas Açu T2, berço real aproximado, colisão costeira e recuperação da campanha');
// Role-specific mooring: real sequence state, no jump, persistent ropes and no port lines offshore.
let m=S.fresh();Object.assign(m,S.ports.port,{stage:2,anchor:'pronto',h:S.dockHeading,role:1,factor:1800});
assert.ok(S.dp(m));assert.ok(S.action(m).ok);assert.equal(m.moored,false);assert.equal(m.dp,false);
assert.equal(m.mooringOp.manual,true);assert.ok(m.mooringOp.waiting);assert.equal(S.timeFactor(m),1);assert.equal(S.serviceFactor(m),1);
for(let i=0;i<60;i++)S.step(m,.1);assert.equal(m.mooringOp.index,0);
for(let j=0;j<4;j++){assert.ok(S.mooringCommand(m).ok);for(let i=0;i<36;i++)S.step(m,.1);assert.equal(m.mooringLines.filter(Boolean).length,j+1);if(j<3)assert.equal(m.moored,false)}
assert.equal(m.stage,3);assert.equal(m.moored,true);assert.ok(S.migrate(m).mooringLines.every(Boolean));assert.equal(S.setThrottle(m,100),false);
installed(m);for(let i=0;i<5;i++)assert.ok(S.action(m).ok);assert.equal(m.stage,4);assert.ok(S.completeLift(m,S.action(m).anim).ok);assert.ok(S.action(m).ok);assert.equal(m.factor,1);m.factor=1800;for(let j=0;j<26;j++)S.step(m,.5);assert.equal(m.bulk.stock,600);assert.ok(S.completeLift(m,S.action(m).anim).ok);clear(m);assert.ok(S.action(m).ok);
for(let j=0;j<4;j++){assert.ok(S.mooringCommand(m).ok);for(let i=0;i<36;i++)S.step(m,.1);assert.equal(m.mooringLines.filter(Boolean).length,3-j);if(j<3)assert.equal(m.moored,true)}
assert.equal(m.stage,5);assert.equal(m.moored,false);assert.ok(m.dp&&m.dpHandover);
assert.equal(S.setThrottle(m,30),false);assert.ok(S.dp(m));assert.ok(S.setThrottle(m,30));
m=S.fresh();Object.assign(m,S.ports.port,{stage:2,anchor:'pronto',h:S.dockHeading,role:11});assert.ok(S.setThruster(m,0,-75));assert.ok(S.setThruster(m,1,-75));assert.ok(S.action(m).ok);assert.equal(m.mooringOp.manual,false);let initialX=m.x;for(let i=0;i<100;i++)S.step(m,.1);assert.ok(m.x<initialX);assert.equal(S.terrainDepth(m.x,m.z,m.h),0);for(let i=0;i<60;i++)S.step(m,.1);assert.deepEqual(m.thrusters,[0,0]);assert.ok(m.moored);assert.ok(m.mooringLines.every(Boolean));
console.log('PASS — quatro cabos persistentes, marinheiro ativo, comandante/NPC, deslocamento lateral e liberação sem teleporte');
// Official coordinates are fixed globally; route selection does not engage automation.
const listed=require('../anp-units.js');assert.equal(listed.length,75);
for(let p of S.allUnits){let geo=S.toGeo(p.x,p.z);assert.ok(Math.abs(geo.lon-p.lon)<1e-8);assert.ok(Math.abs(geo.lat-p.lat)<1e-8);assert.ok(p.x>=S.bounds.minX&&p.x<=S.bounds.maxX&&p.z>=S.bounds.minZ&&p.z<=S.bounds.maxZ);}
let v=S.fresh();Object.assign(v,S.ports.port,{stage:5,h:S.dockHeading});let wait=S.navDestination(v,'P-25');assert.ok(Math.abs(S.dist(wait,S.unitCenter('a'))-650)<1e-6);assert.equal(v.guide,false);assert.equal(v.throttle,0);let legs=S.plotPassage(v,'P-25',wait);assert.equal(legs.length,5);assert.equal(legs[0].name,'Área de manobra');assert.equal(legs.at(-1).id,'P-25');
for(let i=1;i<legs.length-1;i++){let a=legs[i-1],b=legs[i],h=Math.atan2(b.x-a.x,b.z-a.z);for(let j=0;j<=100;j++){let f=j/100;assert.equal(S.terrainDepth(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f,h),0)}}
let oldA={x:S.ports.port.x+Math.sin(120*Math.PI/180)*670*S.NM,z:S.ports.port.z+Math.cos(120*Math.PI/180)*670*S.NM};let previous={...S.fresh(),stage:6,x:oldA.x,z:oldA.z,h:0,xp:222,dp:true,dpX:oldA.x,dpZ:oldA.z,approachPlans:{a:{x:oldA.x,z:oldA.z}},plot:{points:[oldA]}};delete previous.worldVersion;
let moved=S.migrate(previous);assert.ok(S.dist(moved,S.ports.a)<.001);assert.equal(moved.stage,6);assert.equal(moved.xp,222);assert.equal(moved.plot,null);assert.ok(S.dist(moved.approachPlans.a,S.ports.a)<.001);
console.log('PASS — catálogo ANP, coordenadas, espera virtual, canal de jogo e migração geográfica');
// Every mapped offshore destination can be reached through the virtual channel
// and around local collision polygons. First/last berth leg is lateral.
for(let u of S.allUnits){
 let berth=S.ports.port,offshore=S.navDestination(berth,u.id);
 let points=S.plotPassage(berth,u.id,offshore);
 assert.ok(points.length>=5,u.id);
 assert.ok(S.clearLeg(berth,points[0],S.dockHeading),u.id+' lateral departure');
 for(let i=1;i<points.length;i++)assert.ok(S.clearLeg(points[i-1],points[i]),u.id+' departure leg '+i);
 let reverse=S.plotPassage(offshore,'port',S.navDestination(offshore,'port'));assert.ok(reverse.length>=5,u.id+' return');
 let prev=offshore;
 for(let i=0;i<reverse.length;i++){assert.ok(S.clearLeg(prev,reverse[i],i===reverse.length-1?S.dockHeading:undefined),u.id+' return leg '+i);prev=reverse[i]}
}
let south=S.allUnits.find(u=>u.id==='FPADG'),southRoute=S.plotPassage(S.portEntry,south.id,S.navDestination(S.portEntry,south.id));
assert.ok(southRoute.some(p=>p.name==='Afastamento da costa'));
console.log('PASS — 75 derrotas de ida e volta, canal e afastamento da costa conforme terreno local');

// Every approach uses one fixed center reference; optional waiting point
// differs from platform distance, and the VHF test window runs from 500 m to 2 NM.
let ref=S.unitCenter('a');
for(let metres of [500,510,700,800,1000,S.NM,2*S.NM]){
 let q=S.fresh();Object.assign(q,{stage:5,x:ref.x-metres,z:ref.z,u:0,w:0,h:0});
 assert.ok(Math.abs(S.approachDistance(q,'a')-metres)<1e-6);
 assert.ok(S.startDrift(q,'a').ok,metres+' m: '+S.driftConditions(q,'a',true));
 assert.equal(S.workMarker(q),null);assert.equal(S.target(q).x,ref.x);
}
let case082=S.fresh();Object.assign(case082,{stage:5,x:ref.x-1000,z:ref.z,h:0,factor:5});
let optionalWait=S.navDestination(case082,'a');
case082.plot={routeVersion:1,origin:{x:case082.x,z:case082.z},points:[optionalWait]};
assert.equal(Math.round(S.approachDistance(case082,'a')),1000);
assert.equal(Math.round(S.dist(case082,optionalWait)),350);
assert.ok(S.startDrift(case082,'a').ok);
for(let i=0;i<610&&case082.driftTest.status==='running';i++)S.step(case082,.1);
assert.equal(case082.driftTest.status,'ready');assert.ok(case082.driftReports.a);
case082.x=ref.x-499;case082.z=ref.z;assert.equal(S.startDrift(case082,'a').ok,false);assert.equal(S.reportDrift(case082,'a'),false);assert.equal(S.authorize(case082,'a'),false);
assert.match(S.reason(case082),/sem autorização/);S.step(case082,.1);assert.equal(case082.zoneBreach.a,true);
case082.x=ref.x-S.NM;case082.z=ref.z;assert.ok(S.reportDrift(case082,'a'));assert.equal(S.workMarker(case082),null);assert.equal(S.target(case082).x,ref.x);
case082.x=ref.x-499;assert.equal(S.authorize(case082,'a'),false);case082.x=ref.x-S.NM;
assert.ok(S.authorize(case082,'a',S.entryChecks.offshore.map(()=>true)));assert.ok(S.workMarker(case082));assert.equal(case082.plot.points[0].work,true);assert.equal(case082.plot.points[0].wait,undefined);assert.equal(case082.plot.points[0].x,case082.approachPlans.a.x);
assert.equal(case082.guide,false);assert.equal(case082.throttle,0);
console.log('PASS — deriva entre 500 m e 2 MN, zona não autorizada, referência comum e alvo DP após autorização');

// Every complete NPC path clears every modeled offshore unit, not just its destination.
let corridors=S.transitCorridors();assert.equal(corridors.length,28);assert.ok(corridors.every(l=>l.minClearance>=S.trafficReserve));assert.ok(S.trafficReserve>=850);assert.equal(new Set(corridors.map(l=>l.kind)).size,3);
for(let sec=0;sec<=86400;sec+=600){for(let t of S.trafficAt(sec)){assert.ok(S.allUnits.every(p=>S.dist(t,p)>=S.trafficReserve-1e-6));assert.ok(t.kind);}}
for(let id of ['a','b','c','d']){let q=S.fresh(),u=S.unitCenter(id);q.x=u.x-750;q.z=u.z;q.driftReports[id]={x:.15,z:.12,speed:.37,heading:51,elapsed:60};assert.ok(S.reportDrift(q,id));assert.ok(S.authorize(q,id,S.entryChecks.offshore.map(()=>true)));Object.assign(q,S.workPoint(q,id));q.h=q.approachPlans[id].h;assert.ok(S.dp(q));q.factor=120;for(let j=0;j<1200;j++)S.step(q,.1);assert.equal(q.collisionCount,0);assert.ok(S.stable(q));}
console.log('PASS — 28 corredores, zonas de proteção para 75 unidades, 24 horas de tráfego e DP nas quatro unidades');
// Schematic B-Port slips: actual terrain cutouts, occupied/available positions and hull constraints.
assert.equal(S.slips.length,9);assert.equal(S.parkedVessels.length,4);
for(const q of S.slips){let start=S.slipStart(q.id);if(q.occupied){assert.equal(start,null);continue}assert.ok(start);
 for(let i=0;i<=100;i++){let p={x:start.x+(q.x-start.x)*i/100,z:start.z+(q.z-start.z)*i/100};assert.equal(S.terrainDepth(p.x,p.z,q.h),0,'slip '+q.id+' path '+i);}
 let wall=S.dockLocal(q.edge-63,q.along+q.width/2);assert.ok(S.terrainDepth(wall.x,wall.z,q.h)>0);
 let back=S.dockLocal(q.back-3,q.along);assert.ok(S.terrainDepth(back.x,back.z,q.h)>0);
 let ss={...S.fresh(),...q,slipId:q.id,h:q.h};assert.equal(S.slipAssessment(ss),'');ss.h+=1;assert.notEqual(S.slipAssessment(ss),'');
}
let sl=S.slipById(6),ss={...S.fresh(),...S.slipStart(6),slipId:6,stage:13};assert.ok(S.setThrottle(ss,-45));for(let j=0;j<250;j++)S.step(ss,.05);assert.ok(S.dist(ss,sl)<S.dist(S.slipStart(6),sl));
let parked=S.parkedVessels[0];ss={...S.fresh(),x:parked.x,z:parked.z,h:parked.h};S.step(ss,.05);assert.ok(ss.contact);
console.log('PASS — nove gavetas recortadas, cinco caminhos livres, paredes sólidas, ré manual e PSV ocupado sólido');
for(let id of [6,8]){
 let q=S.slipById(id),ss={...S.fresh(),x:q.x,z:q.z,h:q.h,slipId:id,role:11,stage:13,anchor:'pronto'};
 assert.equal(q.side,id===6?'BB':'BE');
 assert.ok(S.mooringStations(ss).every(line=>Math.sign(line[0])===(q.side==='BB'?-1:1)));
 assert.ok(S.startMooring(ss,'tie',true).ok);for(let i=0;i<160;i++)S.step(ss,.1);assert.ok(ss.moored);assert.ok(ss.mooringLines.every(Boolean));assert.equal(ss.stage,13);assert.equal(S.dist(ss,q),0);
 clear(ss);assert.ok(S.startMooring(ss,'release',true).ok);for(let i=0;i<160;i++)S.step(ss,.1);assert.ok(!ss.moored);assert.ok(ss.mooringLines.every(v=>!v));
}
let be={...S.fresh(),...S.ports.port,stage:2,berthSide:'BE',anchor:'pronto',role:11};be.h=S.berthHeading(be);assert.equal(S.reason(be),'');assert.ok(S.mooringStations(be).every(l=>l[0]>0));assert.ok(S.startMooring(be,'tie',true).ok);for(let i=0;i<160;i++)S.step(be,.1);assert.ok(be.moored);
console.log('PASS — ordem do cais BB/BE, quatro cabos no slip, desamarração e berço convencional BE');
// Same metric footprint drives collision and the 84.73 m PSV mesh.
const spec=S.vesselSpec;
assert.ok(Math.abs(Math.max(...S.playerHull.map(p=>p[1]))-Math.min(...S.playerHull.map(p=>p[1]))-84.73)<1e-8);
assert.ok(Math.abs(Math.max(...S.playerHull.map(p=>p[0]))-Math.min(...S.playerHull.map(p=>p[0]))-18.29)<1e-8);
let filled=S.generateService('full',()=>.14).stowage;
assert.ok(filled.length>=14&&filled.some(c=>c.bay===10)&&filled.every(c=>c.z-c.l/2>=spec.deckAft-1e-8));
assert.ok(S.hullDepth({x:0,z:0,h:0},{x:0,z:-89,h:0})>0,'new stern is solid beyond the previous length');
assert.equal(S.hullDepth({x:0,z:0,h:0},{x:0,z:-95,h:0}),0);
console.log('PASS — 84,73 × 18,29 m, popa sólida alongada e estiva em dez baias');

// A rudder command alone cannot turn a stationary hull, even when drifting.
{
 const simulateTurn=(q,hold={},seconds=5)=>{
  for(let i=0;i<seconds*20;i++)S.step(q,.05,hold);
 };
 for(const hold of [{jx:1},{jx:-1},{left:true},{right:true}]){
  const q=water();q.rough=true;
  const free={...water(),rough:true};
  simulateTurn(free,{},8);
  simulateTurn(q,hold,8);
  assert.ok(Math.abs(q.rudder)>29);
  assert.equal(q.u,0);
  assert.ok(S.groundSpeed(q)>.5);
  assert.equal(q.yaw,free.yaw);
  assert.equal(q.h,free.h);
 }
 const pilot={...water(),sky:'manual',windKnots:0};S.headingHold(pilot,90);
 simulateTurn(pilot,{},8);
 assert.equal(pilot.h,0);
 assert.equal(pilot.throttle,0);
 S.setThrottle(pilot,50);simulateTurn(pilot,{},15);
 assert.ok(pilot.h>.3);
 const dead={...water(),sky:'manual',windKnots:0};S.setThrottle(dead,80);S.failure(dead,0);S.failure(dead,1);
 simulateTurn(dead,{jx:1});
 assert.equal(dead.h,0);
 const coast={...water(),sky:'manual',windKnots:0};coast.u=3;
 simulateTurn(coast,{right:true},6);
 assert.ok(coast.h>.01&&coast.h<.05&&coast.throttle===0);
 simulateTurn(coast,{right:true},28);
 const stopped=coast.h;
 simulateTurn(coast,{right:true});
 assert.ok(Math.abs(coast.h-stopped)<1e-8);
 for(const power of [60,-60]){
  const q=water();S.setThrottle(q,power);
  simulateTurn(q,{left:true},12);
  assert.ok(q.h<-.1&&q.u*power>0);
 }
 const swivel=water();S.setThruster(swivel,0,60);S.setThruster(swivel,1,-60);
 simulateTurn(swivel);
 assert.ok(swivel.h>.3&&swivel.u===0);
 console.log('PASS — leme sem seguimento, corrente, piloto, inércia, ré e giro com thrusters');
}
