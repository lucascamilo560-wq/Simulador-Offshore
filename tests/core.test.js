const assert=require('node:assert/strict'),S=require('../core');let s=S.fresh();function act(){let a=S.action(s);assert.equal(a.ok,true,a.msg)}function positioningFixture(t){s.x=t.x;s.z=t.z;s.h=0;s.u=s.w=s.throttle=0;if(t!==S.ports.port){assert.ok(S.authorize(s));assert.ok(S.dp(s));assert.ok(S.stable(s))}}

act();assert.equal(S.action(s).ok,false);s.anchor='pronto';act();assert.equal(S.action(s).ok,false);assert.equal(S.route,undefined);positioningFixture(S.ports.port);act();for(let i=0;i<5;i++)act();assert.equal(s.stage,4);act();positioningFixture(S.ports.a);assert.ok(S.stable(s));act();for(let i=0;i<3;i++)act();act();positioningFixture(S.ports.b);act();act();act();act();assert.equal(s.stage,11);assert.equal((600-s.volume)/s.rate,6);act();assert.ok(s.pump);s.factor=120;for(let i=0;i<1805;i++)S.step(s,.1);assert.equal(s.volume,600);act();act();assert.equal(s.stage,13);assert.ok(s.cargo.every(x=>x===2));assert.equal(s.hose,false);assert.equal(s.voyages,1);s=S.fresh();s.x=S.ports.b.x;s.z=S.ports.b.z;s.stage=11;s.hose=true;S.authorize(s);S.dp(s);act();S.failure(s,1);assert.equal(s.pump,false);assert.equal(s.dp,false);assert.equal(S.dp(s),false);s=S.fresh();assert.equal(S.task(s,0),true);assert.equal(S.finishTask(s),false);s.factor=120;s.moored=true;for(let i=0;i<100;i++)S.step(s,.01);assert.equal(S.finishTask(s),true);assert.equal(s.xp,25);console.log('PASS — campanha completa, DP, manifesto, 600m³, falha e carreira');
s=S.fresh();assert.equal(S.setAz(s,0,0,100),true);assert.equal(S.setAz(s,1,0,100),true);for(let i=0;i<300;i++)S.step(s,1/30);assert.ok(s.u>6.5);assert.ok(Math.abs(s.h)<.01);s=S.fresh();S.setAz(s,0,0,100);S.setAz(s,1,180,100);for(let i=0;i<120;i++)S.step(s,1/30);assert.ok(Math.abs(s.u)<.01);assert.ok(Math.abs(s.h)>.5);S.failure(s,0);assert.equal(s.power[0],0);assert.equal(S.setAz(s,0,40,50),false);S.zeroAz(s);assert.equal(s.azMode,false);assert.equal(s.power[1],0);s=S.fresh();S.setAz(s,0,90,60);S.setAz(s,1,90,60);for(let i=0;i<120;i++)S.step(s,1/30);assert.ok(s.w>1);S.dp(s);assert.equal(s.azMode,false);assert.deepEqual(s.power,[0,0]);console.log('PASS — propulsores independentes, rotação, lateral, falha e transição DP');


s=S.fresh(); assert.ok(S.setThrottle(s,70));for(let i=0;i<160;i++)S.step(s,.03,{jx:.7});assert.ok(s.h>.3);assert.ok(s.u>0);S.setThrottle(s,-100);for(let i=0;i<500;i++)S.step(s,.03);assert.ok(s.u<-3);S.stop(s);for(let i=0;i<500;i++)S.step(s,.03);assert.ok(Math.abs(s.u)<.05);console.log('PASS — manete avante/ré, guinada e inércia');
s=S.fresh();assert.ok(S.headingHold(s,90));S.setThrottle(s,50);for(let i=0;i<600;i++)S.step(s,.03);assert.ok(Math.abs(S.angle(s.h-Math.PI/2))<.12);S.step(s,.03,{jx:1});assert.equal(s.guide,false);
// Autopilot does not select a destination, set power, brake, or correct COG.
s=S.fresh();s.x=0;s.z=-100;s.stage=5;s.rough=true;assert.ok(S.headingHold(s,0));assert.equal(s.throttle,0);let x0=s.x,z0=s.z;for(let i=0;i<200;i++)S.step(s,.025);assert.ok(s.x>x0+3);assert.ok(Math.abs(s.h)<.02);assert.equal(s.throttle,0);S.setThrottle(s,65);for(let i=0;i<600;i++)S.step(s,.025);assert.ok(s.z>z0+50);assert.ok(s.guide);assert.equal(s.setHeading,0);assert.ok(Math.abs(S.angle(s.h))<.02);assert.ok(S.course(s)>1&&S.course(s)<40);assert.equal(s.throttle,65);assert.equal(s.dp,false);assert.equal(s.moored,false);
s.stage=8;S.step(s,.1);assert.equal(s.setHeading,0);assert.equal(s.throttle,65);assert.equal(s.guide,true);
s=S.fresh();S.bothAz(s,0,45);S.headingHold(s,90);assert.equal(s.throttle,45);assert.equal(s.guide,true);assert.equal(s.azMode,false);
for(const [a,field,sign] of [[0,'u',1],[180,'u',-1],[90,'w',1],[270,'w',-1]]){s=S.fresh();s.x=0;s.z=-90;assert.ok(S.bothAz(s,a,70));for(let i=0;i<320;i++)S.step(s,.025);assert.ok(s[field]*sign>1.3,field);assert.ok(S.groundSpeed(s)>1);assert.ok(Math.abs(s.h)<.05);}
s=S.fresh();s.moored=true;assert.equal(S.bothAz(s,0),false);assert.match(S.propulsionBlock(s),/AMARRADO/);s.moored=false;s.anchor='fundeado';assert.match(S.propulsionBlock(s),/FUNDEADO/);s.anchor='peado';assert.ok(S.bothAz(s,0));console.log('PASS — quatro direções azimutais, bloqueios, piloto sem destino e COG sujeito à corrente');

assert.ok(Math.abs(S.dist(S.ports.port,S.ports.a)/S.NM-670)<.001);assert.ok(Math.abs(S.dist(S.ports.a,S.ports.b)/S.NM-5)<.001);assert.ok(Math.abs(S.dist(S.ports.a,S.ports.c)/S.NM-2)<.001);assert.ok(Math.abs(S.dist(S.ports.a,S.ports.d)/S.NM-10)<.001);
s=S.fresh();s.stage=5;assert.equal(S.authorize(s),false);s.x=S.ports.a.x-600;s.z=S.ports.a.z;assert.ok(S.authorize(s));s.x=S.ports.a.x;s.z=S.ports.a.z;S.dp(s);assert.equal(S.reason(s),'');s.clearance.a=false;assert.match(S.reason(s),/Autorização/);S.step(s,.1);assert.ok(s.zoneBreach.a);assert.ok(s.incidents>0);
s=S.fresh();let t=S.trafficAt(s.seconds)[0];s.x=t.x;s.z=t.z;S.setThrottle(s,50);S.step(s,.05);assert.equal(s.collisionCount,1);assert.equal(s.damage,25);assert.equal(s.throttle,0);assert.ok(s.trafficContact);
s=S.fresh();s.x=400000;s.z=-170000;s.factor=1800;S.setThrottle(s,65);let z=s.z;S.step(s,.1);assert.ok(s.z-z>500);assert.ok(s.seconds>=170);console.log('PASS — distâncias em MN, controle de acesso, colisão com tráfego, tempo e deslocamento coerentes');

// Regression: the joystick cannot accidentally override the separate throttle.
s=S.fresh();s.x=300;s.z=-400;let fromX=s.x,fromZ=s.z;S.setThrottle(s,100);for(let i=0;i<240;i++)S.step(s,.025,{jx:.2,jy:-.9});assert.equal(s.throttle,100);assert.ok(s.u>6);assert.ok(Math.hypot(s.x-fromX,s.z-fromZ)>20);assert.ok(s.h>.1);assert.ok(s.runMetres>20);assert.ok(S.bodyMotion(s).long>0);
S.setThrottle(s,-100);for(let i=0;i<600;i++)S.step(s,.025,{jx:-.1,jy:1});assert.equal(s.throttle,-100);assert.ok(s.u<-3.4);assert.ok(S.bodyMotion(s).long<0);
// An intersecting hull from an older save must be able to reverse out.
s=S.fresh();s.x=S.ports.a.x+4;s.z=S.ports.a.z;s.h=Math.PI/2;s.stage=5;fromX=s.x;S.setThrottle(s,-100);for(let i=0;i<400;i++)S.step(s,.025);assert.equal(s.throttle,-100);assert.ok(s.x<fromX-15);assert.equal(s.contact,false);assert.ok(S.groundSpeed(s)>2);
// Physical contact remains, and attempting to move toward the structure cannot tunnel.
s=S.fresh();s.x=S.ports.a.x-5;s.z=S.ports.a.z;s.h=Math.PI/2;s.stage=5;S.setThrottle(s,100);for(let i=0;i<320;i++)S.step(s,.025);assert.ok(s.x<=S.ports.a.x);assert.ok(s.contact);let stuck=s.x;S.setThrottle(s,-100);for(let i=0;i<400;i++)S.step(s,.025);assert.ok(s.x<stuck-12);assert.equal(s.contact,false);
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
s=S.fresh();s.x=400000;s.z=-170000;s.factor=120;S.setThrottle(s,100);let sec=s.seconds;
S.step(s,.5);assert.ok(s.seconds-sec>59);assert.equal(s.throttle,100);assert.equal(S.timeFactor(s),120);assert.equal(S.timeFactor(s,{jx:-1}),5);
s=S.fresh();ahead(npc,400,0);s.factor=1800;assert.equal(S.timeFactor(s),5);
assert.deepEqual(S.timeScales,[1,5,20,60,120,600,1800]);console.log('PASS — dois cascos sólidos, NPC retido, avaria única, recuperação e aceleração progressiva');
