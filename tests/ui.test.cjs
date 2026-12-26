const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync('index.html','utf8');const ids=[...html.matchAll(/id="([^"]+)"/g)].map(x=>x[1]);let nodes={},callbacks=[];const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}}}, {get(o,p){return p in o?o[p]:()=>{}},set(o,p,v){o[p]=v;return true}});function node(id){let el={id,textContent:'',value:'0',hidden:false,style:{},classList:{toggle(){},add(){},remove(){}},clientWidth:1366,clientHeight:900,width:1366,height:900,events:{},addEventListener(type,fn){this.events[type]=fn},getContext(type){return type==='2d'?ctx:null},cloneNode(){return node(id)},replaceWith(e){nodes[id]=e},setPointerCapture(){},setAttribute(){},getBoundingClientRect(){return {width:90,height:90,left:0,top:0}},dataset:{}};return el};for(let id of ids)nodes[id]=node(id);const doc={getElementById:id=>nodes[id]||null,querySelectorAll:()=>[],body:node('body'),addEventListener(){},activeElement:null,hidden:false};const c=vm.createContext({console,document:doc,window:{addEventListener(){}},performance:{now:()=>1000},localStorage:{getItem(){return null},setItem(){}},navigator:{},location:{protocol:'file:'},requestAnimationFrame(f){callbacks.push(f)},setTimeout:()=>1,clearTimeout(){},Math});vm.runInContext(fs.readFileSync('acu-map.js','utf8')+'\n'+fs.readFileSync('macae-map.js','utf8')+'\n'+fs.readFileSync('anp-units.js','utf8')+'\n'+fs.readFileSync('core.js','utf8')+'\n'+fs.readFileSync('render.js','utf8')+'\n'+fs.readFileSync('sound.js','utf8')+'\n'+fs.readFileSync('game.js','utf8'),c);assert.equal(nodes.title.textContent,'Chamada do porto');assert.equal(nodes.azpanel.hidden,true);nodes.azToggle.onclick();assert.equal(nodes.azpanel.hidden,false);nodes.azangle0.value='45';nodes.azpower0.value='50';nodes.azpower0.oninput();assert.equal(nodes.azModeLabel.textContent,'EMPUXO ATIVO');assert.equal(nodes.azpout0.textContent,'50%');nodes.azForward.onclick();assert.equal(nodes.azread0.textContent,'000°');assert.equal(nodes.azread1.textContent,'000°');assert.ok(Number(nodes.azpout0.textContent.replace('%',''))>0);nodes.azReverse.onclick();assert.equal(nodes.azread1.textContent,'180°');nodes.azLeft.onclick();assert.equal(nodes.azread0.textContent,'270°');nodes.azRight.onclick();assert.equal(nodes.azread1.textContent,'090°');nodes.azStop.onclick();assert.equal(nodes.azpout0.textContent,'0%');callbacks.shift()(1048);assert.equal(nodes.camera.textContent,'◉ Vante');nodes.azToggle.onclick();nodes.rev.onclick();assert.equal(nodes.thrust.textContent,'25% RÉ');nodes.fwd.onclick();assert.equal(nodes.thrust.textContent,'25% AVANTE');nodes.stop.onclick();assert.equal(nodes.thrust.textContent,'NEUTRO');nodes.action.onclick();assert.equal(nodes.title.textContent,'Entrada no canal');nodes.practiceBtn.onclick();assert.equal(nodes.title.textContent,'Treino de manobra');assert.equal(nodes.azpanel.hidden,true);
let evt=(x,y)=>({clientX:x,clientY:y,pointerId:1,button:0,preventDefault(){}});
nodes.throttle.events.pointerdown(evt(40,0));assert.equal(nodes.thrust.textContent,'100% AVANTE');nodes.throttle.events.pointerup(evt(40,0));nodes.joystick.events.pointerdown(evt(70,80));assert.equal(nodes.thrust.textContent,'100% AVANTE');for(let i=0;i<30;i++){const f=callbacks.shift();f(1100+i*40)}assert.equal(nodes.thrust.textContent,'100% AVANTE');nodes.joystick.events.pointerup(evt(70,80));nodes.throttle.events.pointerdown(evt(40,90));assert.equal(nodes.thrust.textContent,'100% RÉ');nodes.throttle.events.pointerup(evt(40,90));nodes.azToggle.onclick();assert.equal(nodes.azpanel.hidden,false);nodes.azForward.onclick();assert.notEqual(nodes.azpout0.textContent,'0%');nodes.practiceBtn.onclick();assert.equal(nodes.title.textContent,'Entrada no canal');console.log('PASS — initialization, software cockpit frame, UI azimuth controls, stop and mission action');

// External camera keeps a world-relative bearing when the bow turns, while following position.
const camTest=vm.runInContext(`(()=>{
 const q=Offshore.fresh(),a=externalCamera(q,-.92,.57,115,.65); q.h=Math.PI/2;
 const b=externalCamera(q,-.92,.57,115,.65);q.x+=15;q.z+=20;
 const d=externalCamera(q,-.92,.57,115,.65);
 q.throttle=100;q.rudder=-30;let bb=propellerWash(q,0);q.rudder=30;let be=propellerWash(q,0);
 Offshore.bothAz(q,90,80);let az=propellerWash(q,0);
 return {a,b,d,bb,be,az}
})()`,c);
assert.deepEqual(camTest.a,camTest.b);assert.ok(Math.abs(camTest.d.eye[0]-camTest.a.eye[0]-15)<1e-7);assert.ok(Math.abs(camTest.d.eye[2]-camTest.a.eye[2]-20)<1e-7);assert.ok(camTest.bb.x<0&&camTest.be.x>0&&camTest.az.x<0);
// Verify the time button opens a direct picker, and displays effective acceleration.
nodes.modal.showModal=function(){this.open=true};nodes.modal.close=function(){this.open=false};nodes.timeTop.onclick();
assert.equal(nodes.modaltitle.textContent,'Velocidade do tempo');assert.match(nodes.modalbody.innerHTML,/data-time="1800"/);assert.match(nodes.modalbody.innerHTML,/10 MN a 16 nós/);
vm.runInContext("setTime(120)",c);assert.equal(nodes.timeTop.textContent,"⏱ ×120");assert.match(nodes.clockMobile.textContent,/×120/);vm.runInContext("setTime(1)",c);
console.log('PASS — câmera fixa, direção do jato, seletor de tempo e relógio móvel');
const deckTest=vm.runInContext(`(()=>{
 let q=Offshore.fresh(),A=deckCamera(q,.3,-.2),B=deckCamera(q,.3+Math.PI*2,-.2),C=deckCamera(q,.3+Math.PI,-.2);
 let a={i:0,load:true,unit:'port',start:0},pos=[[-4,-17],[4,-17],[-4,-7],[4,-7],[0,-24]],local=(x,y,z)=>[q.x+x,y,q.z+z];
 let early=liftPose(q,a,1,local,pos),engage=liftPose(q,a,5,local,pos),hoist=liftPose(q,a,10,local,pos),final=liftPose(q,a,21,local,pos);
 let mesh=lifting(q,a,6,local,pos).geo;
 return {A,B,C,early,engage,hoist,final,meshOk:mesh.d.length>0&&mesh.d.every(Number.isFinite),keys:Object.keys(craneBases)}
})()`,c);
for(let i=0;i<3;i++)assert.ok(Math.abs(deckTest.A.look[i]-deckTest.B.look[i])<1e-7);
assert.ok(Math.hypot(deckTest.A.look[0]-deckTest.C.look[0],deckTest.A.look[2]-deckTest.C.look[2])>80);
assert.deepEqual(deckTest.early.pos,deckTest.engage.pos);assert.ok(deckTest.hoist.pos[1]>deckTest.engage.pos[1]);assert.ok(deckTest.final.pos[1]<deckTest.hoist.pos[1]);assert.ok(deckTest.meshOk);assert.ok(deckTest.keys.includes('b-leste-ré')&&deckTest.keys.includes('a-oeste-vante'));console.log('PASS — panorama 360°, gato, fases, geometria de marinheiros e quatro guindastes por unidade');

// Compact thruster controls work in both console modes, with explicit neutral.
assert.equal(nodes.thrusterPanel.hidden,true);nodes.practiceBtn.onclick();nodes.thrToggleNormal.onclick();
assert.equal(nodes.thrusterPanel.hidden,false);nodes.thr0.value='-60';nodes.thr0.oninput();nodes.thr1.value='60';nodes.thr1.oninput();
assert.equal(nodes.thrRead0.textContent,'60% BB');assert.equal(nodes.thrRead1.textContent,'60% BE');
nodes.fwd.onclick();assert.equal(nodes.thrRead0.textContent,'60% BB');assert.equal(nodes.thrust.textContent,'25% AVANTE');
nodes.azToggle.onclick();assert.equal(nodes.thrusterPanel.hidden,false);nodes.azForward.onclick();assert.equal(nodes.thrRead1.textContent,'60% BE');
nodes.thrZero0.onclick();assert.equal(nodes.thrRead0.textContent,'0%');assert.equal(nodes.thrRead1.textContent,'60% BE');
nodes.thrClose.onclick();assert.equal(nodes.thrusterPanel.hidden,true);assert.equal(nodes.thrRead1.textContent,'0%');
nodes.thrToggleAz.onclick();assert.equal(nodes.thrusterPanel.hidden,false);nodes.thr0.value='75';nodes.thr0.oninput();nodes.azStop.onclick();assert.equal(nodes.thrRead0.textContent,'0%');nodes.thrClose.onclick();
console.log('PASS — painel thrusters recolhível, controles manuais simultâneos, neutralização e AZ');
const geoCheck=vm.runInContext(`(()=>{let list=worldObjects(),p=Offshore.geo,port=list.find(x=>x.range===3500);return {len:list.length,valid:!!port&&port.geo.d.every(Number.isFinite),marks:p.marks.length}})()`,c);
assert.ok(geoCheck.len>45);assert.ok(geoCheck.valid);assert.ok(geoCheck.marks>=20);
vm.runInContext("if(campaign)togglePractice();togglePractice('port')",c);assert.equal(nodes.title.textContent,'Treino no Porto do Açu');nodes.map.hidden=true;nodes.mapToggle.onclick();assert.equal(nodes.mapScale.textContent,'Açu T2 · área local');assert.equal(nodes.geoAttribution.hidden,false);assert.match(nodes.geoLabel.textContent,/° S · .*° W/);
console.log('PASS — mapa local georreferenciado, modo de treino isolado, modelos 3D e atribuição');
vm.runInContext("togglePractice('berth')",c);assert.equal(nodes.mapScale.textContent,'Manobra 1 km');assert.equal(nodes.action.textContent,'Amarrar');assert.equal(vm.runInContext("Offshore.terrainDepth(s.x,s.z,s.h)",c),0);
vm.runInContext("s.x=Offshore.ports.port.x;s.z=Offshore.ports.port.z;s.h=Offshore.dockHeading;s.u=s.w=0;update()",c);
function portWait(seconds){
 vm.runInContext('for(let i=0;i<'+(seconds*2)+';i++)S.step(s,.5);update()',c);
}
function portDeparture(){
 for(const [label,time] of [['Chamar bote',48],['Ligar motores',7],['Chamar porto',10]]){
  assert.equal(nodes.action.textContent,label);assert.equal(nodes.action.disabled,false);
  nodes.action.onclick();assert.equal(nodes.action.disabled,true);portWait(time);
 }
 assert.equal(nodes.action.textContent,'Desamarrar');
}
nodes.action.onclick();assert.equal(nodes.action.textContent,'Aguarde…');assert.equal(nodes.action.disabled,true);
vm.runInContext("for(let i=0;i<160;i++)Offshore.step(s,.1);update()",c);assert.equal(nodes.action.textContent,'Aguarde');portWait(48);portDeparture();assert.equal(vm.runInContext("s.mooringLines.every(Boolean)",c),true);nodes.action.onclick();vm.runInContext("for(let i=0;i<160;i++)Offshore.step(s,.1);update()",c);assert.equal(nodes.action.textContent,'Amarrar');
console.log('PASS — exercício junto ao cais, amarração e desamarração independentes da campanha');
vm.runInContext("togglePractice('mooring');s.role=1;update()",c);
nodes.action.onclick();assert.equal(nodes.action.textContent,'Passar cabo');assert.equal(nodes.camera.textContent,'◉ Convés');assert.match(nodes.opStatus.textContent,/sua vez/);
nodes.action.onclick();assert.equal(nodes.action.disabled,true);
let geometry=vm.runInContext("(()=>{Offshore.step(s,.4);let g=mooringGeo(s,0,(x,y,z)=>[s.x+Math.cos(s.h)*x+Math.sin(s.h)*z,y,s.z-Math.sin(s.h)*x+Math.cos(s.h)*z]);return g.d.length>0&&g.d.every(Number.isFinite)})()",c);assert.ok(geometry);
vm.runInContext("for(let i=0;i<40;i++)Offshore.step(s,.1);update()",c);assert.equal(nodes.action.textContent,'Passar cabo');assert.match(nodes.opStatus.textContent,/2\/4/);
nodes.viewToggle.onclick();assert.equal(nodes.viewToggle.textContent,'Controles');nodes.viewNeutral.onclick();nodes.viewToggle.onclick();assert.equal(nodes.viewToggle.textContent,'Ver');
console.log('PASS — câmera do marinheiro, geometria dos cabos, interação por posto e modo vista livre com neutro');
// Forward and aft stations: full 360-degree view without moving or reversing vessel coordinates.
vm.runInContext("s.mooringOp=null;s.moored=false;switchCamera(1)",c);assert.equal(nodes.camera.textContent,'◉ Vante');assert.equal(nodes.bridgeSwitch.hidden,false);nodes.bridgeSwitch.onclick();assert.equal(nodes.camera.textContent,'◉ Ré');
let bridge=vm.runInContext(`(()=>{let q=Offshore.fresh(),A=bridgeCamera(q,true,.2,-.2),B=bridgeCamera(q,true,.2+2*Math.PI,-.2),C=bridgeCamera(q,false,0,-.2);return {A,B,C,model:bridgeInterior().d.every(Number.isFinite),models:worldObjects().filter(x=>x.range===12000).length,marker:!!projectTarget({x:0,y:10,z:100},[0,10,0],[0,10,100],400,800)}})()`,c);
for(let i=0;i<3;i++)assert.ok(Math.abs(bridge.A.look[i]-bridge.B.look[i])<1e-6);assert.ok(bridge.model);assert.ok(bridge.models>=75);assert.ok(bridge.marker);
vm.runInContext("s=Offshore.fresh();s.stage=5;s.x=Offshore.portEntry.x;s.z=Offshore.portEntry.z;plotTo('P-25');update()",c);
assert.match(nodes.plotInfo.textContent,/P-25/);assert.match(nodes.routeLeg.textContent,/RUMO \d{3}°/);assert.equal(nodes.plotGo.hidden,false);
assert.equal(vm.runInContext("s.guide",c),false);assert.equal(vm.runInContext("s.throttle",c),0);
vm.runInContext("let p0=s.plot.points[0];let h0=plannedHeading;s.x+=1000;refreshRoute();",c);assert.notEqual(vm.runInContext("plannedHeading",c),null);
nodes.clearPlot.onclick();assert.equal(nodes.routeLeg.hidden,true);
console.log('PASS — consoles vante/ré, rotação 360°, marcador 3D e carta ANP com rumo manual');
// An offshore waiting waypoint is never the visible structure marker or primary distance.
vm.runInContext("campaign=null;s=Offshore.fresh();s.stage=5;s.x=Offshore.unitCenter('a').x-717;s.z=Offshore.unitCenter('a').z;plotTo('a');update()",c);
assert.equal(nodes.radioBtn.hidden,false);
assert.equal(nodes.radioBtn.disabled,false);
assert.equal(nodes.action.disabled,false);
assert.match(nodes.distance.textContent,/P-25 · 717 m/);
assert.match(nodes.routeSummary.textContent,/Espera sugerida · 67 m/);
assert.equal(nodes.action.textContent,'VHF · deriva');
assert.match(nodes.plotInfo.textContent,/P-25 · 717 m/);
assert.equal(vm.runInContext("targetMarker(s).x===Offshore.unitCenter('a').x&&targetMarker(s).z===Offshore.unitCenter('a').z&&targetMarker(s).label==='P-25'",c),true);
assert.equal(vm.runInContext("Offshore.workMarker(s)",c),null);
vm.runInContext("s.x=Offshore.unitCenter('a').x-3705;update()",c);
assert.ok(nodes.radioBtn.disabled&&nodes.action.disabled);
vm.runInContext("s.x=Offshore.unitCenter('a').x-3704;update()",c);
assert.ok(!nodes.radioBtn.disabled&&!nodes.action.disabled);
vm.runInContext("s.x=Offshore.unitCenter('a').x-1852;update()",c);
assert.equal(nodes.radioBtn.hidden,false);assert.match(nodes.distance.textContent,/1.00 MN/);
assert.equal(vm.runInContext("radioUnit()",c),'a');
vm.runInContext("s.driftReports.a={x:.1,z:.1,speed:.27,heading:45,elapsed:60};Offshore.reportDrift(s,'a');update()",c);
assert.equal(vm.runInContext("Offshore.workMarker(s)",c),null);
vm.runInContext("Offshore.authorize(s,'a',Offshore.entryChecks.offshore.map(()=>true));update()",c);
assert.match(nodes.routeSummary.textContent,/Posição DP/);assert.equal(nodes.action.textContent,'Confirmar posição');
assert.equal(vm.runInContext("targetMarker(s).x===Offshore.unitCenter('a').x&&Offshore.workMarker(s).x===s.approachPlans.a.x&&s.plot.points[0].work",c),true);
assert.equal(vm.runInContext("projectTarget({x:0,y:0,z:-100},[0,0,0],[0,0,100],400,800)",c),null);
console.log('PASS — distâncias explícitas, VHF da unidade correta, seta ancorada à plataforma e marca DP autorizada');
const visualTest=vm.runInContext(`(()=>{
 let q=Offshore.fresh();q.x=Offshore.unitCenter('a').x-750;q.z=Offshore.unitCenter('a').z;
 let models=[ship(),bridgeInterior(),platform(),fpso(),fleetShip('support'),fleetShip('merchant'),fleetShip('tug'),fleetFar(),...crewMeshes(),wildlifeGeo(q,.5),wildlifeGeo(q,1.1)];
 return {all:models.every(g=>g.d.length>0&&g.d.every(Number.isFinite)),different:models[4].d.length!==models[5].d.length,walk:walkFrame(0)!==walkFrame(Math.PI)}
})()`,c);assert.ok(visualTest.all&&visualTest.different&&visualTest.walk);
console.log('PASS — geometria detalhada finita, três tipos de tráfego, aves, peixes e quadros de caminhada');
const slipVisual=vm.runInContext(`(()=>{
 let q=Offshore.slipById(6),state=Offshore.fresh();state.slipId=6;let a=lighting(state);state.seconds=13.5*3600;let b=lighting(state);
 return {geo:slipStructure(q).d.every(Number.isFinite),roof:slipStructure(q,true).d.length>0,instruments:bridgeInstruments(state,1,true).d.every(Number.isFinite),light:a.day>b.day}
})()`,c);assert.ok(slipVisual.geo&&slipVisual.roof&&slipVisual.instruments&&slipVisual.light);
vm.runInContext('campaign=null;s=Offshore.fresh();startSlip(6)',c);assert.match(nodes.title.textContent,/Slip 6/);assert.equal(vm.runInContext('s.slipId',c),6);assert.equal(vm.runInContext('s.throttle',c),0);assert.equal(vm.runInContext('startSlip(1)',c),false);
vm.runInContext('portOverview()',c);assert.match(nodes.title.textContent,/visão aérea/);
console.log('PASS — modelos das gavetas, luz diurna/noturna, instrumentos e treino independente');

// Photo-inspired deck materials, original cargo models, light and quality setting.
let g085=vm.runInContext(`(()=>{
 let state=Offshore.fresh();state.cargo=state.cargo.map(()=>1);state.x=1000;state.z=2000;state.h=Math.PI/2;
 let deck=new Geo();cargoDeck(deck);let models=offshoreCargo();
 let light=deckIllumination(state,990,3.3,2000,0),day=deckIllumination(state,990,3.3,2000,1),away=deckIllumination(state,50,3.3,2000,0);
 return {valid:[deck,...models,cargoLashings(state),fleetShip('tug')].every(g=>g.d.length>0&&g.d.every(Number.isFinite)),lash:cargoLashings(state).d.length,skip:cargoLashings(state,0).d.length,clear:cargoPositions.every(p=>Math.abs(p[0])>=3.9),light,day,away,low:graphicsConfig('economy',400).pixel,high:graphicsConfig('high',400).pixel}
})()`,c);
assert.ok(g085.valid&&g085.clear&&g085.lash>g085.skip&&g085.light>0&&g085.day===0&&g085.away===0&&g085.low<g085.high);
vm.runInContext("campaign=null;s=Offshore.fresh();s.xp=87;inspectDeck(true);setGraphics('economy')",c);
assert.equal(nodes.camera.textContent,'◉ Convés');assert.equal(vm.runInContext("s.cargo.every(x=>x===1)",c),true);assert.equal(vm.runInContext("lighting(s).day",c),0);assert.equal(vm.runInContext("r.quality",c),'economy');assert.equal(vm.runInContext("campaign.xp",c),87);
vm.runInContext("inspectDeck(false)",c);assert.equal(vm.runInContext("lighting(s).day",c),1);assert.equal(vm.runInContext("campaign.xp",c),87);
console.log('PASS — convés numerado, modelos de carga, cintas condicionais, luz local, qualidade e inspeção isolada');
// CPU rasterization must depth-test even when the far triangle is submitted last.
const zTest=vm.runInContext(`(()=>{
 let saved=document.createElement;let output;
 document.createElement=()=>({width:0,height:0,getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){output=img.data}}}});
 let verts=[[1,1],[14,1],[1,14]],f=[{points:verts,depths:[.5,.5,.5],color:[12,240,55]},{points:verts,depths:[.1,.1,.1],color:[240,0,0]}];
 let ok=rasterFaces({quality:'economy'},{drawImage(){}},16,16,f),i=(3*16+3)*4;
 document.createElement=saved;return ok&&output[i]===12&&output[i+1]===240&&output[i+3]===255
})()`,c);assert.ok(zTest);console.log('PASS — profundidade por pixel: triângulo distante não encobre triângulo próximo');
// New upper-deck inspection views share the actual vessel pose; no change to campaign/physics.
const g086=vm.runInContext(`(()=>{
 let s=Offshore.fresh(),side=new Geo(),hook=new Geo();sidePassages(side);drawHook(hook,[0,0,0]);s.x=1000;s.z=2000;s.h=Math.PI/2;
 let bb=sideCamera(s,-1),be=sideCamera(s,1),d=davitCamera(s),turned=sideCamera(s,1,Math.PI+2*Math.PI,-.10);
 let lit=deckIllumination(s,1017.5,6.61,1991.6,0),day=deckIllumination(s,1017.5,6.61,1991.6,1);
 return {ok:[side,hook,ship()].every(g=>g.d.length>0&&g.d.every(Number.isFinite)),bb,be,d,turned,lit,day}
})()`,c);
assert.ok(g086.ok&&g086.lit>.3&&g086.day===0);
assert.ok(g086.bb.eye[2]>2000&&g086.be.eye[2]<2000&&g086.d.eye[2]>2000);
assert.ok(g086.turned.look.every((v,i)=>Math.abs(v-g086.be.look[i])<1e-7));
vm.runInContext("campaign=null;s=Offshore.fresh();s.xp=91;inspectDeck(true,8)",c);
assert.equal(nodes.camera.textContent,'◉ Corredor BE');
assert.equal(vm.runInContext("campaign.xp",c),91);
vm.runInContext("switchCamera(9)",c);
assert.equal(nodes.camera.textContent,'◉ Salvatagem');
assert.equal(vm.runInContext("lighting(s).day",c),0);
console.log('PASS — Deck 1, moitão 3D, câmeras laterais rotativas, luz localizada e campanha preservada');

// Walk from the main deck through every landing, a cabin and the wheelhouse.
const walk87=vm.runInContext(`(()=>{
 let p=newWalker(0),q=Offshore.fresh();q.cargo=q.cargo.map(()=>1);let seen=[];
 function go(x,z){let d=Math.hypot(x-p.x,z-p.z);for(let i=0;i<Math.ceil(d/(.15*2.05))+2;i++){let n=Math.hypot(x-p.x,z-p.z);if(n<.025)break;p.yaw=Math.atan2(x-p.x,z-p.z);walkStep(p,1,0,Math.min(.15,n/2.05),q)}if(Math.hypot(x-p.x,z-p.z)>.12)throw Error('Walk blocked '+x+','+z+' at '+p.x+','+p.z);seen.push(p.level)}
 const stairs=[[3.85,2.65],[3.85,6.7],[0,6.7],[0,9.6],[-2.5,9.6],[0,9.6],[0,6.7],[5.17,6.7],[5.17,2],
  [3.85,2],[3.85,7.04],[0,7.04],[0,9],[0,7.04],[3.85,7.04],[3.85,2],[6.49,2],[6.49,6.7],[8.3,6.7],[8.3,10.6],[5.7,10.6]];
 stairs.forEach(v=>go(...v));
 const bridge={...p};
 // Pass outboard of both uptakes, then use the inside passages on return.
 for(const x of [-8.3,8.3]){
  if(!walkCollision(walkDeckAt(x,13,walkLevels[3]),x,13,q))throw Error('Walk through funnel');
 }
 [[9.84,10.6],[9.84,15.32],[8.3,15.32],[8.3,21.1],[-8.3,21.1],[-8.3,15.32],
  [-9.84,15.32],[-9.84,10.6],[-8.3,10.6],[-8.3,8.4],[-6.97,8.4],[-6.97,21.1],
  [6.97,21.1],[6.97,10.6],[8.3,10.6]].forEach(v=>go(...v));
 stairs.reverse().forEach(v=>go(...v));go(0,2.65);
 if(p.level!==0||Math.abs(p.y-walkLevels[0])>.01)throw Error('Descida incompleta');
 for(let z=1;z<7.5;z+=.1)if(walkDeckAt(0,z,walkLevels[3]))throw Error('Passarela indevida a ré');
 return {seen,p:bridge}
})()`,c);assert.equal(walk87.p.level,3);assert.ok([0,1,2,3].every(n=>walk87.seen.includes(n)));console.log('PASS — circulação caminhável: três lances, camarote e passadiço');
// New Deck 01 links the crew accommodation, open crane area and raised bow.
const bow88=vm.runInContext(`(()=>{
 let s=Offshore.fresh(),p=newWalker(1);
 function go(x,z){for(let i=0;i<160;i++){let d=Math.hypot(x-p.x,z-p.z);if(d<.02)break;p.yaw=Math.atan2(x-p.x,z-p.z);walkStep(p,1,0,Math.min(.15,d/2.05),s)}if(Math.hypot(x-p.x,z-p.z)>.12)throw Error('Bow blocked '+x+','+z+' at '+p.x+','+p.z);}
 [[0,21.7],[0,23.4],[0,29.8],[0,23.4],[0,22.05],[8,22.05],[8,18],[8,8.4]].forEach(a=>go(...a));
 let q=walkDeckAt(2.7,26,walkLevels[1]);
 return {p,names:walkNames,blocked:walkCollision(q,2.7,26,s),light:deckIllumination({...s,x:0,z:0,h:0},0,5.75,26,0)}
})()`,c);
assert.equal(bow88.p.level,1);assert.equal(bow88.names.length,4);assert.match(bow88.names[1],/Tripulação/);assert.match(bow88.names[2],/Oficiais/);assert.match(bow88.names[3],/Passadiço/);assert.ok(bow88.blocked&&bow88.light>.3);
console.log('PASS — Deck 01 contínuo, proa acessível, molinetes sólidos e luz noturna');
const stow87=vm.runInContext(`(()=>{
 let largest=0,smallest=99,valid=true,geometry=true;for(let i=0;i<25;i++){let a=Offshore.generateService('full'),b=Offshore.generateService('emergency'),p=a.stowage;largest=Math.max(largest,p.length);smallest=Math.min(smallest,p.length);valid&&=b.stowage.length>=1&&b.stowage.length<=2&&p.every((x,j)=>Math.abs(x.x)-x.w/2>=1.64-1e-6&&Math.abs(x.x)+x.w/2<=Offshore.vesselSpec.cargoRail.inner+1e-6&&p.every((y,k)=>j===k||Math.abs(x.x-y.x)>=(x.w+y.w)/2+.24-1e-6||Math.abs(x.z-y.z)>=(x.l+y.l)/2+.24-1e-6));if(i===0)geometry=stowageGeo({stowage:p}).d.every(Number.isFinite)}return {largest,smallest,valid,geometry}
})()`,c);assert.ok(stow87.smallest>5&&stow87.valid&&stow87.geometry);
vm.runInContext("campaign=null;s=Offshore.fresh();s.xp=123;startService('emergency',true);serviceManifest()",c);assert.match(nodes.modaltitle.textContent,/ordem variável/);assert.match(nodes.modalbody.innerHTML,/Baia/);assert.equal(vm.runInContext('campaign.xp',c),123);
vm.runInContext(`(()=>{let u=s.serviceOrder.units[0];s.driftReports[u]={x:.15,z:.12,speed:.37,heading:51,elapsed:60};Offshore.reportDrift(s,u);Offshore.authorize(s,u,Offshore.entryChecks.offshore.map(()=>true));let p=Offshore.workPoint(s,u);s.x=p.x;s.z=p.z;s.h=s.approachPlans[u].h;Offshore.dp(s);s.dpError=0;for(let i=0;i<100;i++)Offshore.step(s,.1);update()})()`,c); 
vm.runInContext("serviceAction();advanceHoist(anim,LIFT_DURATION);finishHoist();for(let i=0;i<5&&s.serviceOrder.phase==='work';i++){serviceAction();if(anim){advanceHoist(anim,LIFT_DURATION);finishHoist()}}",c);
assert.equal(vm.runInContext('s.serviceOrder.phase',c),'return');
vm.runInContext("s.x=Offshore.ports.port.x;s.z=Offshore.ports.port.z;s.h=Offshore.dockHeading;s.u=s.w=0;s.contact=false;s.trafficContact=null;s.anchor='pronto';s.moored=true;S.installBoom(s,false,true);update()",c);portDeparture();nodes.action.onclick();portWait(15);assert.match(nodes.title.textContent,/Ordem concluída/);
vm.runInContext("startService('wait',true);s.anchor='fundeado';serviceTick(s.seconds);s.seconds+=1800;serviceTick(s.seconds);serviceAction()",c);assert.equal(vm.runInContext('s.serviceOrder.phase',c),'complete');
console.log('PASS — estiva variável sem sobreposição, manifesto, entrega urgente, retorno e espera fundeado');
const model090=vm.runInContext(`(()=>{
 let s=Offshore.fresh(),p=newWalker(0);p.yaw=Math.PI;
 for(let i=0;i<210;i++)walkStep(p,1,0,.12,s);
 let full=Offshore.generateService('full',()=>.14).stowage,g=ship();
 return {aft:p.z,edge:walkDeckAt(0,-50.5,walkLevels[0])===null,finite:g.d.every(Number.isFinite),light:deckIllumination({...s,x:0,z:0,h:0},0,3.3,-47,0),cargo:stowageGeo({stowage:full}).d.every(Number.isFinite)}
})()`,c);
assert.ok(model090.aft< -45&&model090.edge&&model090.finite&&model090.light>.16&&model090.cargo);
console.log('PASS — novo convés caminhável até a popa, luz de trabalho e modelos finitos');
const glass090=vm.runInContext(`(()=>{let s={...Offshore.fresh(),x:0,z:0,h:0};return {geometry:bridgeGlazing().d.every(Number.isFinite),external:exteriorGlazing(s,[80,15,10],0),inside:exteriorGlazing(s,[0,12,15],1),walking:exteriorGlazing(s,[0,12,15],10)}})()`,c);
assert.ok(glass090.geometry&&glass090.external&&!glass090.inside&&!glass090.walking);
console.log('PASS — vidros externos sem bloquear navegação nem circulação no passadiço');

const marine091=vm.runInContext(`(()=>{
 const q=S.fresh(),renderer={},l=lighting({...q,seconds:19800});
 q.cargo.fill(1);
 const at=(x,z,skip)=>deckShadows(renderer,q,l,skip)[Math.floor((52+z)*8)*256+Math.floor((10+x)*12.8)];
 const shadow=at(...cargoPositions[0]),empty=at(...cargoPositions[0],0);
 q.stowage=S.generateService('full',()=>.14).stowage;
 const load=q.stowage[0],loaded=at(load.x,load.z);
 q.stowage=[];const removed=at(load.x,load.z);
 const sample=Array.from({length:1501},(_,i)=>seaWeather({...q,seconds:i*180,navSeconds:i*180}));
 let storm=seaWeather({...q,sky:'temporal'}),calm=seaWeather({...q,sky:'calmo'});
 const drops=w=>squall(q,2,[0,8,-8],[0,0,-1],[1,0,0],[0,1,0],1,w);
 if(campaign)togglePractice();
 const original=s,stage=s.stage;inspectPSV('temporal');
 const demo=cam===0&&s.sky==='temporal'&&s.throttle===65&&s.stowage.length>5&&clearView;
 const portrait=sceneCamera(s,orbit,pitch,zoom,390/844);
 const fit=Math.hypot(portrait.eye[0]-s.x,portrait.eye[2]-s.z)>180;
 togglePractice();
 return {shadow,empty,loaded,removed,demo,fit,restore:original===s&&s.stage===stage&&!clearView,
  cache:marineNoise()===marineNoise()&&marineNoise().length===262144,
  dynamic:sample.some(a=>a.rain>.8)&&sample.some(a=>a.rain===0)&&sample.every((a,i)=>!i||Math.abs(a.sea-sample[i-1].sea)<.03),
  rain:drops(calm)===null&&drops(storm).d.every(Number.isFinite)&&storm.sea>calm.sea&&storm.knots>calm.knots}
})()`,c);
assert.ok(marine091.shadow>120&&marine091.empty===0&&marine091.loaded>120&&marine091.removed===0,JSON.stringify(marine091));
assert.ok(marine091.demo&&marine091.fit&&marine091.restore&&marine091.dynamic&&marine091.cache&&marine091.rain,JSON.stringify(marine091));
console.log('PASS — ondas, rajadas, chuva 3D, sombras de estiva, enquadramento móvel e retomada da campanha');

// Regression for the aft bridge view. Keep each bay centre clear of the ship structure.
const sightLines=vm.runInContext(`(()=>{
 const s={...Offshore.fresh(),x:0,z:0,h:0},eye=bridgeCamera(s,true,0,-.42).eye;
 // Segment-triangle intersection on the real opaque model, without cargo.
 const data=ship().d,blocked=[];
 for(let bay=1;bay<=PSV.bays;bay++){
  const ray=V.sub([0,3.35,PSV.bayFirst-(bay-1)*PSV.bayPitch],eye);
  for(let i=0;i<data.length;i+=27){
   if(Math.min(data[i],data[i+9],data[i+18])>0||Math.max(data[i],data[i+9],data[i+18])<0)continue;
   const a=data.slice(i,i+3),e=V.sub(data.slice(i+9,i+12),a),f=V.sub(data.slice(i+18,i+21),a);
   const p=V.cross(ray,f),det=V.dot(e,p);
   if(Math.abs(det)<1e-7)continue;
   const v=V.sub(eye,a),q=V.cross(v,e),u=V.dot(v,p)/det,w=V.dot(ray,q)/det,t=V.dot(f,q)/det;
   if(u>=0&&w>=0&&u+w<=1&&t>0&&t<1){blocked.push([bay,V.add(eye,V.mul(ray,t))]);break}
  }
 }
 return blocked;
})()
`,c);
assert.equal(sightLines.length,0,JSON.stringify(sightLines));
vm.runInContext('switchCamera(6)',c);
for(const side of [-1,1]){
 const button=side<0?nodes.wingBB:nodes.wingBE;
 button.onclick();
 assert.equal(vm.runInContext('wing',c),side);
 assert.equal(vm.runInContext('(()=>{let v=bridgeCamera({x:0,z:0,h:0},true,0,-.65,wing);return walkDeckAt(v.eye[0],v.eye[2],walkLevels[3])?.level})()',c),3);
 nodes.bridgeSwitch.onclick();
 assert.equal(vm.runInContext('wing',c),0);
 assert.equal(nodes.camera.textContent,'◉ Ré');
}
console.log('PASS — visada das dez baias, asas sobre as passarelas e volta à estação de ré');

{
 const run=code=>vm.runInContext(code,c);
 for(const camera of [1,6]){
  run('consoleView=true;switchCamera('+camera+')');
  nodes.standUp.onclick();
  assert.equal(run('cam'),10);
  assert.equal(run('walker.level'),3);
  assert.match(nodes.walkLevel.textContent,/Piloto/);
  assert.match(nodes.walkExit.textContent,/Sentar/);
  nodes.walkExit.onclick();
  assert.equal(run('cam'),camera);
  assert.ok(run('consoleView'));
 }
 assert.ok(run(`(()=>{
  const sky=s.sky;s.sky='temporal';beginWalk(0);
  const z=walker.z;walkAdvance({up:true},.15);
  const free=walker.z<z&&walker.level===0&&cam===10;
  s.sky=sky;switchCamera(6);return free
 })()`));
 console.log('PASS — levantar, sentar em cada posto e circular no temporal');
}
{
 const memory=new Map();
 c.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
 const run=code=>vm.runInContext(code,c);
 run("if(campaign)togglePractice();enterCampaign();action()");
 assert.equal(run("anim.k"),"crew");
 run("cancelLift();action();anim.elapsed=LIFT_DURATION;frame(90000)");
 assert.equal(run("S.current(s)[3]"),"stores");
 run("action();anim.elapsed=LIFT_DURATION;frame(91000);save()");
 assert.equal(run("readCampaign().voyage.handled"),1);
 run("macaePractice();save()");
 assert.equal(nodes.mapScale.textContent,'Macaé · Imbetiba');
 assert.equal(run('S.terrainDepth(s.x,s.z,s.h)'),0);
 run("plotTo('delta')");
 assert.equal(run("s.plot.points.at(-1).id"),"delta");
 run('togglePractice();update()');
 assert.equal(run('s.voyage.handled'),1);
 assert.equal(run('s.plot'),null);
 run("returnClassic();enterCampaign()");
 assert.equal(run('s.voyage.handled'),1);
 console.log('PASS — lancha, bag, cancelamento, retomada, treino em Macaé e viagem clássica isolada');
}

{
 const run=code=>vm.runInContext(code,c);
 const classes={};
 doc.body.classList.toggle=(name,value)=>classes[name]=value;
 for(const [width,height] of [[360,800],[800,360],[915,412],[640,320]]){
  nodes.scene.clientWidth=width;nodes.scene.clientHeight=height;
  for(const cam of [0,1,6,0]){
   run('switchCamera('+cam+')');
   assert.equal(classes['bridge-helm'],true);
   for(const id of ['bridgeSwitch','wingBE','wingBB','fovToggle'])assert.equal(nodes[id].hidden,cam===0);
   assert.equal(run('viewHalfTan'),Math.tan(run(cam===0?'60':'helmFov')*Math.PI/360));
  }
 }
 run('held={jx:.5,bb:true};manetePointer=4;pointer={};releaseTouches()');
 assert.ok(run('!held.jx&&!held.bb&&manetePointer===null&&pointer===null'));
 assert.ok(classes['bag-work']);
 const {deckCranePose,deckCrane,S,LIFT_DURATION}=run('({deckCranePose,deckCrane,S,LIFT_DURATION})');
 for(const [index,i] of [[1,0],[1,1],[2,0]]){
  const ship=S.newVoyage({});ship.voyage.index=index;ship.voyage.handled=i;
  const a={...S.pendingLift(ship).anim,start:0};
  const pose=f=>deckCranePose(a,f*LIFT_DURATION);
  for(let j=0;j<=100;j++){
   const {tip,hook,bag,attached}=pose(j/100);
   assert.ok(tip[0]>0&&Math.abs(Math.hypot(tip[0]-deckCrane.x,tip[2]-deckCrane.z)-deckCrane.radius)<1e-6);
   if(attached)assert.ok(Math.hypot(hook[0]-bag[0],hook[2]-bag[2])<1e-6&&hook[1]>bag[1]);
  }
  assert.ok(pose(a.load?.25:.88).bag[0]>10);
  assert.equal(pose(a.load?.88:.25).bag[0],S.bagLanding.x);
 }
 console.log('PASS — câmeras externa e passadiço, troca de orientação, dois recebimentos e retirada pelo guindaste BE');
 const {wakeField,macaeInfill}=run('({wakeField,macaeInfill})');
 const ship={...S.fresh(),x:22000,z:6700,h:0,throttle:93};
 for(let i=0;i<185;i++)S.step(ship,.2,{jx:i>70?.56:0});
 assert.ok(ship.wakeTrail.length>32&&Math.abs(ship.h-ship.wakeTrail[0].h)>.5);
 assert.ok(ship.wakeTrail.some(q=>q.jets.every(j=>j?.p>.9)));
 ship.u=ship.throttle=0;
 const field=wakeField({},ship);
 assert.ok(field.some(a=>a>100));
 ship.h+=Math.PI/2;
 assert.deepEqual(wakeField({},ship),field);
 ship.navSeconds+=49;
 assert.ok(wakeField({},ship).every(a=>a===0));
 const infill=macaeInfill(S.macae);
 assert.ok(infill.some(b=>b.type==='house')&&infill.some(b=>b.type==='apartments'));
 assert.ok(infill.every(b=>b.p.every(([x,z])=>S.signedPolygon(x,z,S.macae.land.p)>5)));
 console.log('PASS — esteira persiste na água e se dissipa, edificações cenográficas em terra');
}

{
 const run=src=>vm.runInContext(src,c);
 for(const id of ['draftSelect','tideSelect','applyDepth','inspectBottom','showBottom','startBank','echoDetail','echoWater','echoClear','echoBed','echoTide','streamRead','floatAgain'])nodes[id]=node(id);
 nodes.chart.width=380;nodes.chart.height=270;
 const old=run('JSON.stringify(s.voyage)');
 run('shoalPractice()');
 assert.equal(nodes.title.textContent,'Banco de areia · treino');
 nodes.sonar.onclick();
 assert.equal(nodes.modaltitle.textContent,'Sonda e calado');
 assert.equal(nodes.echoTide.textContent,'0,00 m');
 nodes.showBottom.onclick();
 assert.equal(nodes.map.hidden,false);
 const tap=run('(()=>{const a=chartCoords($("chart"));return {clientX:a.X(S.trainingBank.x)*90/a.w,clientY:a.Y(S.trainingBank.z)*90/a.h}})()');
 nodes.chart.events.pointerdown(tap);
 assert.match(nodes.bottomLegend.textContent,/4,70 m/);
 assert.match(nodes.bottomLegend.textContent,/-0,30 m/);
 assert.ok(!run('s.plot'));
 nodes.mapToggle.onclick();
 run('setManete(65);for(let i=0;i<240&&!s.grounded;i++)S.step(s,.2);update()');
 assert.equal(nodes.mode.textContent,'ENCALHE');
 nodes.sonar.onclick();
 assert.equal(nodes.floatAgain.hidden,false);
 nodes.floatAgain.onclick();
 assert.ok(run('!s.grounded&&s.throttle===0'));
 nodes.sonar.onclick();
 nodes.draftSelect.value='4.5';nodes.tideSelect.value='0';nodes.applyDepth.onclick();
 assert.equal(run('s.draft'),4.5);
 nodes.practiceBtn.onclick();
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 assert.ok(!run('s.bankExercise'));
 console.log('PASS — sonda, clique sem desviar rota, painel de encalhe, recuperação e treino isolado');
}

{
 const run=code=>vm.runInContext(code,c);
 const old=run('JSON.stringify(s.voyage)');
 run('dpPractice()');
 assert.equal(nodes.dpStrip.hidden,false);
 assert.match(nodes.dpRange.textContent,/8,3 m \/ 9 m/);
 assert.equal(nodes.dpConfirm.disabled,false);
 assert.equal(nodes.dpConfirm.textContent,'Confirmar DP');
 assert.equal(nodes.autoPower.hidden,false);
 assert.ok(run('wakeField({},s).some(x=>x>40)'));
 assert.match(nodes.thrToggleNormal.textContent,/Proa .*%\nPopa .*%/);
 assert.ok(nodes.thr0.disabled&&nodes.azpower0.disabled);
 run('s.z+=.72;update()');
 assert.ok(nodes.dpConfirm.disabled);
 assert.match(nodes.dpRange.textContent,/9,1 m/);
 run('s.z-=.72;update()');
 let direct=false;
 const previous=nodes.mission.classList.toggle;
 nodes.mission.classList.toggle=(key,value)=>{if(key==='has-task')direct=value};
 nodes.dpConfirm.onclick();
 assert.equal(run('s.serviceOrder.phase'),'approach');
 assert.equal(run('anim.k'),'references');
 run('cancelLift();update()');
 assert.equal(run('s.serviceOrder.phase'),'approach');
 nodes.dpConfirm.onclick();
 run('advanceHoist(anim,LIFT_DURATION);finishHoist()');
 assert.equal(run('s.serviceOrder.phase'),'work');
 assert.ok(direct);
 assert.equal(nodes.action.textContent,'Entregar volume');
 nodes.mission.classList.toggle=previous;
 assert.equal(nodes.dpStrip.hidden,true);
 nodes.practiceBtn.onclick();
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — confirmação sem abrir a missão, leituras dos propulsores e espuma em DP');

 run('togglePractice("route");switchCamera(0);close()');
 const press=(key,shiftKey=false)=>run('helmKeyDown({key:'+JSON.stringify(key)+',shiftKey:'+shiftKey+',preventDefault(){}})');
 const release=key=>run('helmKeyUp({key:'+JSON.stringify(key)+'})');
 press('w');press('W',true);
 assert.equal(run('s.throttle'),6);
 press('a');press('q');
 assert.ok(run('held.left&&held.bb'));
 release('a');assert.ok(run('!held.left&&held.bb'));
 run('releaseTouches()');
 assert.ok(run('!held.left&&!held.bb'));
 press(' ');assert.equal(run('s.throttle'),0);
 press('p');assert.ok(run('s.dp'));
 press('t');assert.equal(nodes.thrusterPanel.hidden,false);
 press('t');assert.ok(run('s.dp&&s.thrusterActual.some(Boolean)'));
 press('z');assert.equal(nodes.azpanel.hidden,false);
 press('z');press('s');assert.ok(run('!s.dp&&s.throttle===-5'));
 press('e');press('?');assert.ok(run('!held.be'));
 assert.match(nodes.modaltitle.textContent,/Teclado/);
 press('w');assert.equal(run('s.throttle'),-5);
 run('close();togglePractice()');
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — teclado, ajuste fino, alívio da guinada e suspensão dos comandos com menu aberto');

 for(const id of ['watchSummary','watchA','watchB'])nodes[id]=node(id);
 run('crewList()');
 assert.match(nodes.modaltitle.textContent,/15 a bordo/);
 assert.match(nodes.modalbody.innerHTML,/Subchefe de máquinas/);
 assert.match(nodes.modalbody.innerHTML,/Taifeiro/);
 assert.match(nodes.modalbody.innerHTML,/15 embarcaram e 15 desembarcaram/);
 run('s.seconds=5.5*3600;update()');
 assert.match(nodes.watchSummary.textContent,/Turma B/);
 run('s.seconds=17.5*3600;update()');
 assert.match(nodes.watchSummary.textContent,/Turma A/);
 run('close()');
 console.log('PASS — quadro da tripulação e atualização da turma à meia-noite e ao meio-dia');
}

{
 const run=src=>vm.runInContext(src,c),old=run('JSON.stringify(s.voyage)');
 const turns=[];
 for(const ebb of [false,true]){
  run('tideTrial('+ebb+')');
  assert.equal(nodes.speed.textContent,'6.0');
  assert.match(nodes.runLabel.textContent,ebb?/7\.1 kn/:/4\.9 kn/);
  nodes.sonar.onclick();
  assert.match(nodes.streamRead.textContent,ebb?/Vazante.*contra/:/Enchente.*a favor/);
  turns.push(run('(()=>{close();const h=s.h;for(let i=0;i<300;i++)S.step(s,.05,{jx:2/3});return S.angle(s.h-h)*180/Math.PI})()'));
  assert.ok(run('!s.grounded&&!s.contact&&s.rudder===20'));
 }
 assert.ok(turns[0]>12&&turns[1]>turns[0]+2);
 run('seaTrial(30,0)');
 assert.match(nodes.waveRead.textContent,/4,0 m/);
 run('togglePractice()');
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — treino a 6 nós no fundo, enchente, vazante, mar de proa e retorno à viagem');
}

{
 const run=src=>vm.runInContext(src,c),old=run('JSON.stringify(s.voyage)');
 run('inspectDeck(false);beginWalk(-1)');
 nodes.walkPlan.onclick();
 assert.match(nodes.modaltitle.textContent,/Praça de máquinas/);
 assert.match(nodes.modalbody.innerHTML,/data-visit="controle"/);
 run('close()');
 for(const id of run('visitPoints.map(p=>p[0])')){
  run('visitPoint("'+id+'")');
  assert.ok(run('visitPoints.some(p=>p[0]==="'+id+'"&&p[2]===walker.level&&p[3]===walker.x&&p[4]===walker.z)'),'Ponto bloqueado '+id);
 }
 run('visitPoint("mcp")');
 assert.equal(nodes.walkDoor.hidden,false);
 nodes.walkDoor.onclick();assert.match(nodes.walkDoor.textContent,/Abrir/);
 nodes.walkDoor.onclick();assert.match(nodes.walkDoor.textContent,/Fechar/);
 nodes.walkExit.onclick();run('togglePractice()');
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — planta, inspeção em 22 pontos, porta estanque e volta à viagem');
}
{
 const run=src=>vm.runInContext(src,c),old=run('JSON.stringify(s.voyage)');
 run('inspectStern()');assert.equal(run('cam'),11);assert.equal(nodes.sternPanel.hidden,false);
 nodes.sternBE.onclick();assert.equal(run('sternFocus'),1);
 nodes.sternBB.onclick();assert.equal(run('sternFocus'),-1);
 nodes.sternPair.onclick();assert.equal(run('sternFocus'),0);
 nodes.sternExit.onclick();assert.equal(run('cam'),0);
 run('dpTrial(40,1,90)');assert.equal(nodes.dpTestPanel.hidden,false);
 assert.equal(run('s.dp&&s.dpExercise'),true);
 assert.match(nodes.testLoad.textContent,/Desvio/);assert.match(nodes.mode.textContent,/DP .*%/);
 // This VM has no HTML parser. Supply the controls created by the modal.
 for(const id of ['testStart','testWind','testKnots','testFrom','testCurrentFrom'])nodes[id]=node(id);
 nodes.testEdit.onclick();assert.match(nodes.modalbody.innerHTML,/Corrente de/);
 for(const [id,v] of Object.entries({testWind:50,testKnots:2,testFrom:90,testCurrentFrom:270})){
  assert.ok(nodes.modalbody.innerHTML.includes('id="'+id+'"'));nodes[id].value=String(v);
 }
 nodes.testStart.onclick();assert.equal(run('s.exerciseFrom'),270);
 nodes.testExit.onclick();assert.equal(nodes.dpTestPanel.hidden,true);
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — inspeção da popa, ajuste do DP e retorno à campanha');
}
{
 const run=src=>vm.runInContext(src,c),old=run('JSON.stringify(s.voyage)');
 run("divePractice('bank')");
 assert.ok(run('s.grounded&&cam===11&&sternFocus===2'));
 assert.match(nodes.sternInfo.textContent,/ENCALHE.*proa/);
 nodes.sternSonar.onclick();nodes.inspectBottom.onclick();
 assert.equal(run('sternFocus'),2);
 nodes.sternSonar.onclick();nodes.floatAgain.onclick();
 assert.ok(run('!s.grounded&&cam===0'));
 run("divePractice('anchor')");
 assert.ok(run("s.anchor==='fundeado'&&cam===11&&sternFocus===3&&dropAge()===0"));
 run('advanceShot(9)');
 assert.ok(run("cam===0&&s.anchor==='fundeado'&&!dropShot"));
 nodes.replayDrop=node('replayDrop');
 run('switchCamera(6);wing=-1;anchor()');
 assert.match(nodes.modalbody.innerHTML,/Rever cena/);
 nodes.replayDrop.onclick();nodes.sternExit.onclick();
 assert.ok(run("cam===6&&wing===-1&&s.anchor==='fundeado'&&!dropShot"));
 for(const city of ['acu','macae']){
  run('afterDark("'+city+'")');
  assert.ok(run('s.seconds===15*3600&&cam===0&&!!campaign'));
 }
 run('togglePractice()');
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — fundo, recuperação, cena de fundeio, repetição, luzes e campanha preservada');
}
{
 const run=src=>vm.runInContext(src,c),old=run('JSON.stringify(s.voyage)');
 run("startTrial('carga')");
 assert.equal(nodes.heelPanel.hidden,false);
 nodes.loadBE.onclick();assert.equal(run('s.arrangement'),'BE');
 nodes.loadEven.onclick();assert.equal(run('s.arrangement'),'centro');
 run("startTrial('naufragio')");
 assert.ok(run('s.balance.tons>=1030&&!s.balance.loss'));
 nodes.floodStop.onclick();assert.ok(run('s.balance.bilge'));
 run("startTrial('temporal');for(let i=0;i<90;i++)S.step(s,.2);update()");
 assert.equal(run("s.balance.loss"),'emborcamento');
 nodes.trialAgain.onclick();assert.ok(run("s.trial==='temporal'&&!s.balance?.loss"));
 nodes.trialExit.onclick();assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — controles de estiva, contenção, repetição e retomada da campanha');
}
{
 const run=src=>vm.runInContext(src,c),old=run('JSON.stringify(s.voyage)');
 run('rigPractice(false);advanceHoist(anim,11);update()');
 assert.equal(run('anim.waiting'),'Pegar argola');
 const hold=run('anim.elapsed');
 run('advanceHoist(anim,90)');
 assert.equal(run('anim.elapsed'),hold);
 nodes.rigAct.onclick();run('advanceHoist(anim,2);update()');
 assert.equal(run('anim.waiting'),'Engatar gato');
 nodes.rigCancel.onclick();
 assert.ok(run('!anim&&!s.liftActive&&s.voyage.handled===0&&s.stowage.length===3'));
 run("action();rigPractice(true,'d');advanceHoist(anim,60);update()");
 assert.equal(run('anim.waiting'),'Desengatar gato');
 run("s.sky='temporal';frame(101000)");
 assert.ok(run('!anim&&!s.liftActive&&s.voyage.handled===0&&!s.stowage.length'));
 run('action();rigPractice(false);S.task(s,0);advanceHoist(anim,5);rigCommand();advanceHoist(anim,3);rigCommand()');
 assert.ok(run('!s.task.ready&&s.voyage.handled===0'));
 run('advanceHoist(anim,60);finishHoist()');
 assert.ok(run('s.task.ready&&s.voyage.handled===1&&s.stowage.length===2'));
 run('action()');
 assert.equal(run('JSON.stringify(s.voyage)'),old);
 console.log('PASS — espera manual, cancelamento, interrupção pelo tempo, tarefa de engate e retorno à missão');
}

{
 const run=code=>vm.runInContext(code,c);
 run(`campaign=null;practiceMode='';s=S.newRotation({role:11,sky:'calmo'},()=>.43);
 s.voyage.index=14;s.rotation.to='norte1';s.bulk=null;
 Object.assign(s,{berthId:'norte1',berthSide:'BB',moored:false,anchor:'pronto'});
 s.x=S.target(s).x+4.57*S.NM;s.z=S.target(s).z;missionExpanded=true;update()`);
 assert.equal(nodes.action.textContent,'Amarrar');assert.ok(nodes.action.disabled);
 assert.ok(nodes.action.hidden);assert.match(nodes.msg.textContent,/50 m/);
 run('s.x=S.target(s).x+50.1;update()');assert.ok(nodes.action.hidden);
 run('s.x=S.target(s).x+50;update()');assert.ok(!nodes.action.hidden&&!nodes.action.disabled);
 run('s.x=S.target(s).x+60;update()');assert.ok(nodes.action.hidden);
 run("s.x=S.unitCenter('g').x-52;s.z=S.unitCenter('g').z;missionExpanded=false;update()");
 assert.match(nodes.watchLine.textContent,/Açu.*Saltar viagem/);
 nodes.watchLine.onclick();assert.match(nodes.modaltitle.textContent,/Norte 1/);
 assert.match(nodes.modalbody.innerHTML,/data-jump="5"/);
 console.log('PASS — ações por distância e salto de volta ao berço');
}
{
 const run=code=>vm.runInContext(code,c);
 const saved=run('JSON.stringify(s.voyage)');
 run('close();dischargePractice()');
 for(let i=0;i<10;i++){
  assert.equal(nodes.action.textContent,'Descarregar volume');
  assert.equal(nodes.action.hidden,false);
  nodes.action.onclick();
  assert.equal(run('anim.i'),i);
  run('finishHoist()');
  assert.equal(run('stagedCargo(s,null).length'),i+1);
  assert.equal(run('cam'),0);
 }
 portDeparture();nodes.action.onclick();portWait(15);
 assert.equal(nodes.action.textContent,'Retomar viagem');
 nodes.action.onclick();
 assert.equal(run('JSON.stringify(s.voyage)'),saved);
 console.log('PASS — dez lingadas em vagas distintas e retorno à campanha');
}
{
 const run=src=>vm.runInContext(src,c);
 run("if(campaign)togglePractice();cargoExercise(false)");
 assert.equal(run("cam"),6);
 run("switchCamera(1);wing=-1;bridgeLook=.37;anim.elapsed=22;finishHoist();action()");
 assert.ok(run("anim&&cam===1&&wing===-1&&bridgeLook===.37"));
 nodes.rigEyes.onclick();assert.ok(run("cam===2&&anim.eyes"));
 run("anim.elapsed=22;finishHoist();action()");
 assert.ok(run("cam===2&&anim.eyes"));
 nodes.rigCam.onclick();assert.ok(run("cam===6&&!anim.eyes"));
 run("anim.waiting='Engatar gato';rigCommand()");
 assert.equal(run("cam"),6);
 run("cancelLift();togglePractice();visitPoint('mcp');walker.x=1.46;walker.z=-.72;walker.yaw=Math.PI");
 assert.ok(run("cam===10"));
 run('walkAdvance({up:true},.02)');assert.ok(run('walker.forward>0&&walker.forward<1'));
 run("for(let j=0;j<130;j++)walkAdvance({up:true},1/45)");
 assert.ok(run('walker.z<-6&&Math.abs(walker.y-.57)<.01'));
 run('for(let j=0;j<30;j++)walkAdvance({},1/45)');
 assert.equal(run('walker.forward'),0);
 console.log('PASS — postos fixos entre lingadas, comando manual e caminhada assistida');
}
{
 const run=src=>vm.runInContext(src,c);
 run("if(campaign)togglePractice();cargoExercise(false);switchCamera(10);s.xp=35");
 assert.ok(run('!inLiftZone(anim,walker)'));
 run("Object.assign(walker,{x:anim.item.x,z:anim.item.z,level:0});advanceHoist(anim,30)");
 assert.ok(run('anim.blocked&&anim.elapsed===0&&s.xp===35'));
 assert.ok(run('!inLiftZone(anim,{...walker,level:-1})'));
 run('safeSpawn();advanceHoist(anim,.1)');
 assert.ok(run('!inLiftZone(anim,walker)&&!anim.blocked&&anim.elapsed>0'));
 run('warnLoad(anim);warnLoad(anim)');
 assert.equal(run('s.xp'),25);
 run('cancelLift();togglePractice()');
 console.log('PASS — área isolada, espera no chão e desconto único por lingada');
}
