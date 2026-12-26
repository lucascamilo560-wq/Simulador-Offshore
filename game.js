'use strict';
const S=Offshore,$=id=>document.getElementById(id),key='offshore-alpha-save',voyageKey='offshore-campaign-097';
let s={...S.fresh(),...S.portEntry},r;try{let saved=JSON.parse(localStorage.getItem(key));if([1,2,3].includes(saved?.v)&&saved.cargo?.length===5)s=S.migrate(saved)}catch{}try{r=new Render($('scene'))}catch(e){console.info('WebGL não disponível; renderização 3D por software ativada.');let old=$('scene'),fresh=old.cloneNode();old.replaceWith(fresh);try{r=new SoftRender(fresh)}catch(err){console.error(err);$('error').hidden=false;throw err}}
let classic=s;
let quality='auto';try{let mode=localStorage.getItem('offshore-graphics');if(['auto','economy','balanced','high'].includes(mode))quality=mode}catch{}r.quality=quality;
function setGraphics(mode){if(!['auto','economy','balanced','high'].includes(mode))return;quality=mode;r.quality=mode;try{localStorage.setItem('offshore-graphics',mode)}catch{}}
let campaign=null,practiceMode='',plannedHeading=null,mapMode=S.localMap(s.x,s.z)?4:0,radioNotified='',lastCollision=s.collisionCount,cam=1,azOpen=false,thrOpen=s.thrusters.some(Boolean),missionExpanded=false,bridgeLook=0,consoleView=true,bridgePitch=-.185,bowLook=0,bowTilt=0,deckYaw=Math.PI,deckPitch=-.15,sideYaw=Math.PI,sidePitch=-.10,deckFollow=false,orbit=-.92,pitch=.57,zoom=135,held={},last=performance.now(),ui=0,stored=0,anim=null,toastTimer,modalMode='',pointer=null;
const names=['Externa','Passadiço vante','Convés','Aérea','Manifold','Proa','Passadiço ré','Corredor BB','Corredor BE','Salvatagem','A pé','Popa submersa'];
let wing=0,helmFov=80,houseTour=null;
let addingPoint=false,radioOpenId=null,walker=newWalker(),walkHeld={},walkReturn=1;
// Inspection waypoints are separate from physical travel. The same walkStep
// collision check is applied to a selected landing before moving the camera.
const visitPoints=[
 ['leme','Praça de leme',-1,0,-40,-2.05],
 ['stern','Stern thruster',-1,0,-33,Math.PI],
 ['silos','Silos de granéis',-1,0,-22,-2.4],
 ['bombas','Bombas e válvulas',-1,-.55,-15.35,2.36],
 ['mcp','Motores principais',-1,0,-1.55,Math.PI],
 ['mca','Geradores e MCA',-1,0,1.02,.83],
 ['estrado','Estrado superior · MCP',-1,1.5,-5.6,2.5],
 ['controle','CCM · Centro de controle',-1,-2.85,12.1,-Math.PI/2],
 ['eletrica','Quadro elétrico',-1,3.94,12.1,Math.PI/2],
 ['bow','Bow thruster',-1,0,17.55,0],
 ['saida','Saída BB para o convés',-1,-2.15,.84,0],
 ['interna','Escada interna',-1,1.78,8.24,0],
 ['encontro','Ponto de encontro · baia 1',0,0,3.95,Math.PI],
 ['carga','Convés de carga',0,0,-3.9,Math.PI],
 ['amarracao','Espalha-cabo · BE',0,8.07,-6.15,Math.PI],
 ['cozinha','Cozinha',0,4.95,11.95,2.63],
 ['refeitorio','Refeitório',0,-5.96,8.12,.83],
 ['academia','Academia',0,-1.8,14.94,-1.03],
 ['banheiro','Banheiro',0,-2.01,19.92,-1.57],
 ['casario','Corredor interno',0,0,8.55,.1],
 ['camarotes','Camarotes · tripulação',1,-2.1,9.6,-1.6],
 ['vigia','Vigia do camarote BB 3',1,-5.62,20.33,-Math.PI/2],
 ['proa','Proa',1,0,22.63,0],
 ['fuga','Rota de fuga · proa',1,0,31.57,Math.PI],
 ['oficiais','Camarotes · oficiais',2,-1.8,10.3,-1.67],
 ['ponte','Passadiço',3,-2.6,11.85,.37],
 ['asaBB','Asa BB · chaminé',3,-9.83,10.01,.43],
 ['asaBE','Asa BE · chaminé',3,9.83,10.01,-.43]
];
function visitPoint(id){
 const pt=visitPoints.find(v=>v[0]===id);
 if(!pt)return;
 const [,name,level,x,z,yaw]=pt,y=walkLevels[level]+(id==='estrado'?1.87:0);
 const floor=walkDeckAt(x,z,y);
 if(inLiftZone(anim,{x,z,level})){warnLoad(anim);return}
 if(walkCollision(floor,x,z,s)){toast('A passagem está ocupada.');return}
 if(cam!==10)switchCamera(10);
 walker={x,z,level,y,yaw,pitch:id==='estrado'?-.42:id==='fuga'?-.47:id==='encontro'?-.71:id==='vigia'?-.081:id==='refeitorio'?-.28:id==='ponte'?-.112:id==='cozinha'?-.24:id==='interna'||id==='saida'?.32:-.12,place:name};
 resetWalk();walkHud();update();
}
function shipPlan(level=walker.level){
 machinery();
 const items=visitPoints.filter(pt=>pt[2]===level),W=330,H=level<1?150:235;
 const range=level===-1?[-46,25]:level===0?[-51,23]:[1,level===1?34:23];
 const scale=Math.min((W-20)/(range[1]-range[0]),(H-32)/(level===3?21.5:19.4));
 const X=z=>W/2+(z-(range[1]+range[0])/2)*scale,Y=x=>H/2+x*scale;
 function rect(b,k){return '<rect x="'+X(b.z0)+'" y="'+Y(b.x0)+'" width="'+Math.max(.8,(b.z1-b.z0)*scale)+'" height="'+Math.max(.8,(b.x1-b.x0)*scale)+'" fill="'+k+'"/>'}
 let plan='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Planta esquemática com proa para a direita">';
 for(const b of walkSurfaces)if(!b.stair&&b.level===level)plan+=rect(b,'#295563');
 for(const b of walkRooms)if(b.level===level)plan+=rect(b,'#366c71');
 for(const b of walkBlocks)if(b.level===level)plan+=rect(b,'#92a8a3');
 if(level===-1)for(const z of doorFrames)if(s.shutDoors?.[z])plan+=rect(BOX(-.86,.86,z-.15,z+.15),'#ff825b');
 if(level===0){
  const list=s.stowage||cargoPositions.flatMap(([x,z],i)=>s.cargo[i]===1?[{x,z,w:2.79,l:6.5}]:[]);
  for(const {x,z,w,l} of list)plan+=rect(BOX(x-w/2,x+w/2,z-l/2,z+l/2),'#ba7850');
 }
 for(const b of walkSurfaces)if(b.stair&&(b.level===level||b.level+1===level))plan+=rect(b,'#eab959');
 if(level===1||level===0){
  for(const sign of level===1?[-1,1]:[1]){
   const points=escapeRoute(sign).filter(p=>p[2]===level).map(([x,z])=>[X(z),Y(x)]);
   plan+='<polyline points="'+points.join(' ')+'" fill="none" stroke="#ffda51" stroke-width="1.8"/>';
   for(let j=1;j<points.length;j++){
    const [a,b]=points[j-1],[x,y]=points[j];
    if(Math.hypot(x-a,y-b)<10)continue;
    plan+='<path transform="translate('+((a+x)/2)+' '+((b+y)/2)+') rotate('+(Math.atan2(y-b,x-a)*180/Math.PI)+')" d="M4 0L-3 -3V3Z" fill="#ffda51"/>';
   }
  }
  if(!level)plan+='<circle cx="'+X(musterZ)+'" cy="'+Y(0)+'" r="4" fill="#008451" stroke="white"/>';
 }
 plan+='<g fill="#bfdbdd" font-size="9"><text x="6" y="11">BB</text><text x="6" y="'+(H-4)+'">BE</text><text x="276" y="11">PROA →</text></g>';
 for(const [,name,,x,z] of items)plan+='<circle cx="'+X(z)+'" cy="'+Y(x)+'" r="2.4" fill="#a2f5cf"><title>'+name+'</title></circle>';
 if(level===walker.level)plan+='<g transform="translate('+X(walker.z)+' '+Y(walker.x)+') rotate('+(walker.yaw*180/Math.PI)+')"><circle r="5" fill="#162d38" stroke="white"/><path d="M10 0L-3 4L-1 0L-3 -4Z" fill="#60f3bc"/></g>';
 plan+='</svg>';
 popup('Planta · '+walkNames[level],'<div class="tourTabs">'+[-1,0,1,2,3].map((l,i)=>'<button data-floor="'+l+'" class="'+(level===l?'primary':'')+'">'+['PM','Principal','01','02','03'][i]+'</button>').join('')+'</div><div class="planDrawing">'+plan+'</div>'+
 '<p>As setas amarelas levam da proa à escada e ao ponto de encontro na baia 1. A seta verde mostra sua direção. Toque em um local para visitá-lo.</p><div class="tourRooms">'+items.map(([id,name])=>'<button data-visit="'+id+'">'+name+'</button>').join('')+'</div>','plan');
 document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>shipPlan(+b.dataset.floor));
 document.querySelectorAll('[data-visit]').forEach(b=>b.onclick=()=>{close();visitPoint(b.dataset.visit)});
}
$('walkPlan').onclick=()=>shipPlan();

function useDoor(){
 if(!changeDoor(s,walker)){toast('Afaste-se da soleira para manobrar a porta.');return}
 save();walkHud();
}
$('walkDoor').onclick=useDoor;
function walkHud(){let activeWalk=cam===10;document.body.classList.toggle('walking',activeWalk);$('walkPanel').hidden=!activeWalk;$('walkInfo').hidden=!activeWalk;if(activeWalk){
 $('walkCCM').hidden=walker.level!==-1;
 txt('walkCCM',walker.z>=-21&&walker.z<=-14?'Válvulas':'CCM');
 const helm=walkReturn===1||walkReturn===6;
 txt('walkExit',helm?'Sentar · '+(walkReturn===6?'Ré':'Vante'):'Voltar à navegação');
 const door=nearestDoor(walker);
 $('walkDoor').hidden=door===null;
 if(door!==null)txt('walkDoor',(s.shutDoors?.[door]?'Abrir':'Fechar')+(typeof door==='string'?' porta':' estanque'));
 txt('walkLevel',walkNames[walker.level]+(walker.level===3?' · '+watchPilot().name:''));txt('walkPlace',walker.level===0&&Math.abs(walker.x)<1.45&&Math.abs(walker.z-musterZ)<1.34?'Ponto de encontro · baia 1':walker.place||'A bordo');}}
// Only a successful drop opens the cutaway. The operation is already saved,
// so leaving the camera, pausing or reloading can never repeat a mission step.
let dropShot=null;
function dropAge(){
 return dropShot?.ship===s&&s.anchor==='fundeado'?dropShot.age:Infinity;
}
function watchDrop(){
 const before=dropAge()<Infinity?dropShot.before:{cam,wing,walker,walkReturn,bridgeLook,bridgePitch,sideYaw,sidePitch,sternFocus,sternYaw,sternDepth,sternScale};
 switchCamera(11);focusGear(3);
 dropShot={ship:s,age:0,before};
 update();
}
function finishShot(){
 const shot=dropShot;dropShot=null;
 if(shot&&shot.ship===s&&cam===11&&sternFocus===3){
  const b=shot.before;
  // Restore the watch position, including an inspection in progress.
  ({cam,wing,walker,walkReturn,bridgeLook,bridgePitch,sideYaw,sidePitch,sternYaw,sternDepth,sternScale}=b);
  if(cam===11){focusGear(b.sternFocus);({sternYaw,sternDepth,sternScale}=b)}
  walkHud();update();
 }
}
function advanceShot(dt){
 if(!dropShot)return;
 if(dropAge()===Infinity){dropShot=null;return}
 const last=dropShot.age;
 dropShot.age+=dt;
 if(last<2.35&&dropShot.age>=2.35)playCue('line');
 if(last<5.9&&dropShot.age>=5.9)playCue('land');
 if(dropShot.age>=anchorSpan)finishShot();
}
function bottomView(local,aspect){
 const k=S.keel(s),x=k?.side||0,z=k?.end||0;
 const side=x<0?-1:1;
 const distance=Math.max(15,10.5/aspect)*sternScale;
 const above=s.draft-5;
 const angle=S.clamp(sternYaw,-.86,.86);
 return {eye:local(side*(9+distance*Math.cos(angle)),-1.25-sternDepth*2.6+above,z+Math.sin(angle)*distance),
  look:local(x,-3.55+above,z)};
}
function anchorView(local,aspect){
 const age=dropAge(),distance=Math.max(5.1,3.95/aspect)*sternScale;
 if(age<2.35)return {eye:local(5.7+distance,2.18,29+distance*.46),look:local(5.5,1.25,29)};
 const {crown}=anchorPose(s,age,shipMotion(s));
 const level=Math.min(-1,crown[1]+.62);
 return {eye:local(6.7+distance*Math.cos(sternYaw),level+1.15-sternDepth*1.3,30+distance*Math.sin(sternYaw)),
  look:local(6.53,level,30.2)};
}
function divePractice(kind){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 if(kind==='bank'){
  shoalPractice();s.sky='calmo';S.setThrottle(s,65);
  for(let j=0;j<420&&!s.grounded;j++)S.step(s,.2);
  switchCamera(11);focusGear(2);update();
  toast('Banco de areia · toque em Recuperar para sair.');
 }else{
  togglePractice('route');practiceMode='anchor';
  const p=S.anchorage.interno;
  Object.assign(s,{x:p.x,z:p.z,h:0,stage:13,seconds:4*3600,sky:'calmo',anchor:'pronto'});
  cam=0;orbit=.85;zoom=95;pitch=.25;
  $('map').hidden=true;active('mapToggle',false);
  const result=S.setAnchor(s,'fundeado');
  if(result.ok){watchDrop();playCue('drop');toast('F11 · largando o ferro de boreste.')}
  else{update();toast(result.msg)}
 }
}
function afterDark(city){
 if(anim||s.mooringOp)return;
 if(city==='macae')macaePractice();else togglePractice('port');
 s.seconds=15*3600;s.sky='calmo';
 cam=0;orbit=city==='macae'?1.08:1.82;pitch=.127;zoom=87;
 if(city==='macae'){s.x=-77311;s.z=-57467;s.h=1.02}else s.h=2.37;
 $('map').hidden=true;active('mapToggle',false);update();
 toast('Noite · '+(city==='macae'?'Imbetiba, Macaé':'Porto do Açu'));
}
let sternFocus=0,sternYaw=.34,sternDepth=.19,sternScale=1;
function focusGear(side){
 sternFocus=side;sternYaw=side===2?.34:side===3?.57:side?side*.66:.32;sternDepth=side===0?.055:.19;sternScale=1;
 for(const [i,key] of ['sternBB','sternPair','sternBE'].entries())active(key,i-1===side);
 active('sternBed',side===2);active('sternChain',side===3);
}
function sternView(local,aspect){
 if(sternFocus===2)return bottomView(local,aspect);
 if(sternFocus===3)return anchorView(local,aspect);
 const gear=S.sternGear,tx=sternFocus*gear.x,ty=gear.y+.32,tz=gear.z-.51;
 const distance=sternScale*(sternFocus?Math.max(6.2,4.85/aspect):Math.max(10.3,11.75/aspect));
 const d=distance*Math.cos(sternDepth);
 return {look:local(tx,ty,tz),eye:local(tx+d*Math.sin(sternYaw),ty-distance*Math.sin(sternDepth),tz-d*Math.cos(sternYaw))};
}
function inspectStern(side=0){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 inspectPSV('calmo');
 s.x=S.anchorage.interno.x;s.z=S.anchorage.interno.z;
 S.setThrottle(s,25);s.u=s.groundVZ=2;
 switchCamera(11);focusGear(side);
 toast('Arraste para girar · toque em Controles para manobrar.');
}
$('sternBB').onclick=()=>focusGear(-1);
$('sternPair').onclick=()=>focusGear(0);
$('sternBE').onclick=()=>focusGear(1);
$('sternBed').onclick=()=>{focusGear(2);update()};
$('sternChain').onclick=()=>{focusGear(3);update()};
$('sternSonar').onclick=()=>sounder();
$('sternExit').onclick=()=>{if(dropShot&&sternFocus===3){finishShot();return}if(clearView)$('viewToggle').onclick();switchCamera(0)};
function instrumentPanels(){
 const dive=cam===11,trial=s.dpExercise&&cam===0;
 document.body.classList.toggle('stern-view',dive);
 document.body.classList.toggle('dp-trial',!!trial);
 $('sternPanel').hidden=!dive;$('dpTestPanel').hidden=!trial;
 if(dive){
  txt('sternBB','BB '+Math.round(s.shafts?.[0].rpm||0));
  txt('sternBE','BE '+Math.round(s.shafts?.[1].rpm||0));
  const k=S.keel(s),age=dropAge();
  $('sternPanel').classList.toggle('dropping',age<Infinity&&sternFocus===3);
  $('sternChain').hidden=s.anchor!=='fundeado';
  txt('sternExit',age<Infinity&&sternFocus===3?'Pular':'Sair');
  txt('sternSonar',s.grounded?'Recuperar':'Sonda');
  txt('sternInfo',s.grounded?'ENCALHE · '+(k?.part||'quilha')+' · '+metres(k?.water||0,2):k?'Água '+metres(k.water)+' · Folga '+metres(k.ukc,2):'Fundo ilustrativo · sem sondagem');
  $('sternInfo').style.color=s.grounded?'#ffc185':'#93e7d3';
  if(sternFocus===3)txt('sternRead',age<2.35?'Largando o ferro · BE':age<5.9?'Pagando amarra':age<7.6?'Ferro no fundo':'Fundeado · boreste');
  else if(sternFocus===2)txt('sternRead','Quilha · Calado '+metres(S.actualDraft(s),2)+' · Maré '+metres(S.tideAt(s)));
  else txt('sternRead','RPM · '+(s.dp?'DP / AZ':s.azMode?'AZ':'Passo variável · Leme '+Math.round(s.rudder)+'°'));
 }
 const peak=s.dpDrive?.load||0;
 const color=s.dp?(s.dpDrive?.limit?'#ff977e':peak>=85?'#ffda82':'#84e6cd'):'';
 $('mode').style.color=color;
 $('mode').title=s.dp?'Maior utilização de empuxo entre os quatro propulsores':'';
 if(trial){
  const dev=Math.hypot(s.x-s.dpX,s.z-s.dpZ),weather=seaWeather(s);
  const d=s.dpDrive;
  const usage=d?[...d.power,...d.thrusters.map(n=>Math.abs(n)*100)]:[0,0,0,0];
  const most=['AZ BB','AZ BE','Proa','Popa'][usage.indexOf(Math.max(...usage))];
  txt('testLoad',s.dp?(peak?most:'DP')+' '+peak+'% · Desvio '+metres(dev):'DP desligado');
  $('testLoad').title=$('mode').title;
  $('testLoad').style.color=color;
  txt('testSea','Vento '+weather.knots+' kn · Corrente '+s.exerciseCurrent.toFixed(1).replace('.',',')+' kn · Mar '+metres(weather.height));
 }
}
function dpTrial(knots=40,current=1,from=90,currentFrom=from){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 if(![knots,current,from,currentFrom].every(Number.isFinite))return;
 togglePractice('route');practiceMode='dp-weather';
 Object.assign(s,{stage:13,x:12000,z:-12000,h:0,sky:'manual',seconds:4*3600,windKnots:S.clamp(knots,0,50),
  windFrom:S.clamp(from,0,359),dpExercise:true,exerciseCurrent:S.clamp(current,0,3),exerciseFrom:S.clamp(currentFrom,0,359)});
 s.cargo.fill(1);S.dp(s);cam=0;orbit=-.92;pitch=.25;zoom=97;missionExpanded=false;
 $('map').hidden=true;active('mapToggle',false);update();
 toast('DP · proa 000° · vento de '+degrees(s.windFrom)+' · corrente de '+degrees(s.exerciseFrom));
}
function dpTestMenu(){
 const field=(id,label,values,v,unit)=>'<div class="item"><label for="'+id+'">'+label+'</label><select id="'+id+'">'+
  [...new Set([...values,v])].sort((a,b)=>a-b).map(k=>'<option value="'+k+'" '+(k===v?'selected':'')+'>'+String(k).replace('.',',')+unit+'</option>').join('')+'</select></div>';
 const dirs=[0,45,90,135,180,225,270,315],trial=s.dpExercise;
 popup('Treino de DP','<p>Proa 000°. Escolha de onde vêm o vento e a corrente. 000° vem pela proa e 090° pelo través de boreste.</p>'+
  field('testWind','Vento',[0,10,15,20,25,30,35,40,45,50],trial?s.windKnots:40,' kn')+
  field('testFrom','Vento de',dirs,trial?s.windFrom:90,'°')+
  field('testKnots','Corrente',[0,.5,1,1.5,2,2.5,3],trial?s.exerciseCurrent:1,' kn')+
  field('testCurrentFrom','Corrente de',dirs,trial?s.exerciseFrom:90,'°')+
  '<p>O percentual mostra o empuxo do propulsor mais exigido. A 100%, acompanhe o desvio para saber se ainda segura. Valores simulados, sem validade operacional.</p><button id="testStart">Iniciar teste</button>','dp-test');
 $('testStart').onclick=()=>{const p=['testWind','testKnots','testFrom','testCurrentFrom'].map(k=>Number($(k).value));close();dpTrial(...p)};
}
$('testEdit').onclick=dpTestMenu;
$('testExit').onclick=()=>togglePractice();
function watchPilot(){return S.crewRoutine(s).find(m=>m.station==='pilot')||{name:'Piloto'}}
// Remember an explicit view until the player changes role or simulation.
const cargoViews=new WeakMap();
function switchCamera(i,eyes=false){
 if(cam===10&&i!==10)resetWalk();
 if(anim||s.liftActive||s.moored||s.dp)cargoViews.set(s,{role:s.role,cam:i,eyes});
 if(anim){deckFollow=i===2;anim.eyes=!!(deckFollow&&eyes&&anim.routes)}
 let prev=cam;
 if(prev===10&&(i===1||i===6))consoleView=true;
 if(i===11){focusGear(s.grounded?2:0);$('map').hidden=true;active('mapToggle',false);}if(i===10&&prev!==10){walkReturn=prev;walker=newWalker(prev===1||prev===6?3:prev>=7&&prev<=9||prev===5?1:0);if((prev===1||prev===6)&&wing){walker.x=wing*wingPlan.eye;walker.z=wingPlan.z;walker.yaw=wing*Math.PI/2; }else if(prev===1||prev===6){
  const aft=prev===6;
  Object.assign(walker,{x:-2.13,z:seatZ(aft)+bridgeOffset+(aft?.33:-.37),yaw:aft?Math.PI-.34:.34,pitch:-.17,place:'Junto ao banco · '+(aft?'ré':'vante')});
 }else if(prev===7||prev===8){walker.x=prev===7?-8.38:8.38;walker.z=19.3;walker.yaw=Math.PI;}else if(prev===9){walker.x=-8.38;walker.z=12.0;walker.yaw=Math.PI;}else if(prev===5){walker.x=0;walker.z=23.1;walker.yaw=0;}else if(walker.level===0){walker.x=0;walker.z=-4.5;walker.yaw=Math.PI;}held={};walkHeld={};releaseJoy();azOpen=false;thrOpen=false;$('map').hidden=true;active('mapToggle',false);}
 if(i===10&&prev!==10)safeSpawn();
 cam=i;wing=0;if(i===1||i===6){bridgeLook=0;bridgePitch=consoleView?(i===6?-.35:-.185):i===6?-.42:-.24}if(i>=7&&i<=9){sideYaw=i===9?.67:Math.PI;sidePitch=i===9?-.08:-.12}walkHud();update()}
function beginWalk(level=0){switchCamera(10);walker=newWalker(level);if(level===0){walker.z=-4.5;walker.yaw=Math.PI;}safeSpawn();walkHud();}
let walkingTouch=null;
function resetWalk(){
 walkingTouch=null;walkHeld={};
 walker.forward=walker.strafe=walker.sway=0;
 $('walkThumb').style.transform='';
}
// The isolation applies to the working deck, never to cabins below it.
function inLiftZone(a,w){
 if(!rigging(a)||a.k==='hose')return false;
 if(a.unit==='interno')return w.level===1&&w.x>=7.25&&w.z>5.7&&w.z<12;
 return w.level===0&&w.z<2&&!!liftAreas.get(a)?.unsafe(w.x,w.z);
}
function warnLoad(a){
 if(a.infringement)return;
 a.infringement=true;
 const cost=Math.min(10,s.xp);
 s.xp-=cost;
 const note='Área isolada · tentativa de entrada'+(cost?' · −'+cost+' XP':'');
 S.logEvent(s,note);toast(note);save();
}
function safeSpawn(){
 if(!inLiftZone(anim,walker))return;
 for(let z=-2;z>=-46;z--){
  if(!inLiftZone(anim,{x:0,z,level:0})&&!walkCollision(walkDeckAt(0,z,walkLevels[0]),0,z,s)){
   Object.assign(walker,newWalker(0),{x:0,z,yaw:Math.PI});return;
  }
 }
 walker=newWalker(3);
}
function walkAdvance(dir,dt){
 const w=walker;
 if($('modal').open){resetWalk();return}
 const axis=walkingTouch||{f:+!!dir.up-!!dir.down,x:+!!dir.right-!!dir.left};
 const norm=Math.max(1,Math.hypot(axis.f,axis.x));
 const duration=Math.min(.24,dt),n=Math.ceil(duration/.024);
 // Integrate intent in small steps. Steering uses the view direction, so a
 // second finger can turn the camera without lifting the movement thumb.
 for(let i=0;i<n;i++){
  const step=duration/n,blend=1-Math.exp(-step*(axis.f||axis.x?13:24));
  const ease=(v,goal)=>Math.abs(goal-v)<.005?goal:v+(goal-v)*blend;
  w.forward=ease(w.forward||0,axis.f/norm);
  w.strafe=ease(w.strafe||0,axis.x/norm);
  let f=w.forward,r=w.strafe;
  if(!f&&!r&&!w.sway)break;
  const a=Math.cos(w.yaw),b=Math.sin(w.yaw);
  const dx=b*f+a*r,dz=a*f-b*r;
  let guide=null;
  // Only ease towards a real opening when nearly aligned and advancing.
  if(Math.abs(dz)>.28&&Math.abs(dx)<.28){
   if(w.level===-1&&Math.abs(w.x)<.94&&doorFrames.some(z=>!s.shutDoors?.[z]&&Math.abs(z-w.z)<1.28&&(z-w.z)*dz>0))guide=0;
   const flight=stairways.find(q=>Math.abs(w.x-q.x)<.66&&(
    w.level===q.level&&dz>0&&w.z>q.from-1.06&&w.z<q.to||
    w.level===q.level+1&&dz<0&&w.z>q.to-.23&&w.z<q.to+1));
   if(flight)guide=flight.x;
   if(w.level===-1&&Math.abs(w.x-1.5)<.58&&w.z<-.25&&w.z>-10.81&&(w.z<-1.15||dz<0))guide=1.5;
  }
  if(guide!==null){
   const adjust=S.clamp((guide-w.x)*2.1-dx,-.61,.61);
   f+=b*adjust;r+=a*adjust;
  }
  const x=w.x,z=w.z;
  const before=anim?{...w}:null;
  walkStep(w,f,r,step,s);
  if(before&&!inLiftZone(anim,before)&&inLiftZone(anim,w)){
   Object.assign(w,before,{forward:0,strafe:0,sway:0});warnLoad(anim);break;
  }
  const dist=Math.hypot(x-w.x,z-w.z);
  w.stride=((w.stride||0)+dist*4.54)%(2*Math.PI);
  w.sway=ease(w.sway||0,Math.min(1,dist/(2.05*step)));
 }
}
function txt(id,t){if($(id).textContent!==String(t))$(id).textContent=t}function active(id,v){$(id).classList.toggle('active',!!v)}function save(){try{const state=campaign||s;localStorage.setItem(state.voyage?voyageKey:key,JSON.stringify({...state,wakeTrail:[],liftActive:false}));localStorage.setItem('offshore-active',state.voyage?'campaign':'classic')}catch{txt('offline','Não foi possível salvar')}}
function toast(t){txt('toast',t);$('toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('on'),2800)}
function popup(title,body,mode){releaseTouches();modalMode=mode;txt('modaltitle',title);$('modalbody').innerHTML=body;if(!$('modal').open)$('modal').showModal()}
function close(){$('modal').close();modalMode=''}$('close').onclick=close;$('modal').addEventListener('close',()=>modalMode='');
// Sound is opt-out after a user gesture. No permission or network access needed.
const audioKey='offshore-sound-v1',soundPrefs=ShipSound.preferences((()=>{
 try{return JSON.parse(localStorage.getItem(audioKey))}catch{return null}
})());
const AudioEngine=window.AudioContext||window.webkitAudioContext;
let audioCtx,soundGraph,soundWatch=ShipSound.watch(),lastMix=-1,soundFailed=false;
function syncSpeaker(){
 const on=audioCtx?.state==='running'&&!soundPrefs.muted&&soundPrefs.master>0;
 const label=on?'Silenciar som':'Ativar som';
 $('speaker').setAttribute('aria-label',label);$('speaker').title=label;
 $('speaker').setAttribute('aria-pressed',String(!!on));active('speaker',!!on);
 if($('muteAudio'))txt('muteAudio',label);
}
function saveSound(){
 try{localStorage.setItem(audioKey,JSON.stringify(soundPrefs))}catch{}
 syncSpeaker();lastMix=-1;
}
function audioProblem(e){
 if(!soundFailed)console.warn('Som indisponível',e);
 soundFailed=true;
 audioCtx?.close().catch(()=>{});syncSpeaker();
}
function unlockSound(){
 if(!AudioEngine||soundFailed||document.hidden||soundPrefs.muted||!soundPrefs.master)return;
 try{
  if(!audioCtx){
   audioCtx=new AudioEngine({latencyHint:'interactive'});
   audioCtx.onstatechange=syncSpeaker;
   soundGraph=ShipSound.graph(audioCtx);
  }
  if(audioCtx.state!=='running')audioCtx.resume().then(syncSpeaker).catch(syncSpeaker);
  syncSpeaker();
 }catch(e){audioProblem(e)}
}
function audioPause(){
 stopVoices();
 if(!audioCtx||soundFailed)return;
 soundWatch=ShipSound.watch();lastMix=-1;
 audioCtx.suspend().catch(()=>{});
}
function toggleSound(){
 if(!AudioEngine||soundFailed){toast('O áudio está indisponível neste navegador.');return}
 soundPrefs.muted=audioCtx?.state==='running'&&!soundPrefs.muted&&soundPrefs.master>0;
 if(!soundPrefs.muted){
  if(!soundPrefs.master)soundPrefs.master=62;
  if($('volmaster')){$('volmaster').value=soundPrefs.master;txt('readmaster',soundPrefs.master+'%')}
  unlockSound();
 }else audioPause();
 saveSound();
}
function horn(){
 if(soundPrefs.muted||!soundPrefs.master||!soundPrefs.effects){toast('Ative o som e o volume de manobras.');return}
 if(!soundGraph||soundFailed)return;
 // A keyboard gesture can start the context and the horn together.
 soundGraph.cue('horn',1,audioCtx.currentTime+.045);
}
// Speak only live exchanges. Never restore a transmission from a previous ship.
let radioShip=s,radioPreview=false,radioSpeaking=false,radioRequest=0;
// Short, alternating calls on the ship's internal circuit. Use an installed
// Portuguese voice only. The display remains live even without speech support.
let deckSpeech=null,reportKey='',nextCall=0,nextPost=0,reported=[],estimates=[];
function stopDeckSpeech(){
 if(!deckSpeech)return;
 deckSpeech=null;
 window.speechSynthesis?.cancel();
}
// A visual estimate, never a tape measure. A dead band at each change
// keeps slight sway from alternately calling two adjacent distances.
function estimateGap(n,previous){
 if(n==null)return null;
 if(previous!=null){
  const pad=previous>=25?3:previous>=2?.62:previous===1?.4:.28;
  if(Math.abs(n-previous)<pad)return previous;
 }
 if(n<.25)return 0;
 if(n<.75)return .5;
 return n>=20?5*Math.round(n/5):Math.round(n);
}
function spokenGap(n){
 if(n===0)return 'quase encostando';
 if(n===.5)return 'meio metro';
 if(n===1)return 'cerca de um metro';
 return 'uns '+n+' metros';
}
function reportChanged(last,post){
 return !last||last.contact?.id!==post.contact?.id||last.gap!==post.gap||
  last.end!==post.end||last.contact?.gap!==post.contact?.gap;
}
function voiceReports(rows){
 const synth=window.speechSynthesis,now=performance.now();
 if(!synth||!window.SpeechSynthesisUtterance||!rows.length||document.hidden||radioSpeaking||
   audioCtx?.state!=='running'||soundPrefs.muted||!soundPrefs.master||!soundPrefs.voices||$('modal').open){
  stopDeckSpeech();return;
 }
 if(now<nextCall||synth.speaking||synth.pending)return;
 for(let k=0;k<2;k++){
  const i=(nextPost+k)%2,p=rows[i],parts=[];
  if(p.wait||!reportChanged(reported[i],p))continue;
  if(p.gap!=null)parts.push('lateral '+spokenGap(p.gap));
  if(p.end!=null)parts.push('fim do slip, '+spokenGap(p.end));
  if(p.contact)parts.push('embarcação, '+spokenGap(p.contact.gap));
  if(!parts.length)continue;
  nextCall=now+3500;
  try{
   const voices=synth.getVoices().filter(v=>v.localService&&/^pt[-_]BR$/i.test(v.lang));
   if(!voices.length)return;
   const post=p.place.replace('BB','bombordo').replace('BE','boreste');
   const u=new window.SpeechSynthesisUtterance(post+'. '+parts.join('. ')+'.');
   u.voice=voices[i%voices.length];u.lang='pt-BR';u.rate=1.09;u.volume=soundPrefs.master*soundPrefs.voices/10000;
   u.onend=u.onerror=()=>{if(deckSpeech===u)deckSpeech=null};
   deckSpeech=u;synth.speak(u);
   reported[i]=p;nextPost=1-i;
  }catch{deckSpeech=null}
  break;
 }
}
function approachHUD(){
 const w=anim?null:S.approachWatch(s),rows=S.approachReports(s,w);
 const key=rows.length?[w.kind,w.slip?.id||w.b.id,w.side,S.dutyWatch(s)].join('/'):'';
 if(key!==reportKey){
  stopDeckSpeech();reportKey=key;reported=[];estimates=[];nextCall=nextPost=0;
 }
 $('mission').classList.toggle('reporting',!!key);
 $('approachCalls').hidden=!key;
 if(!key)return;
 const format=n=>n===0?'perto':n===.5?'½ m':'~'+n+' m';
 rows.forEach((p,i)=>{
  const prev=estimates[i];
  p.gap=estimateGap(p.gap,prev?.gap);
  p.end=estimateGap(p.end,prev?.end);
  if(p.contact)p.contact.gap=estimateGap(p.contact.gap,prev?.contact?.id===p.contact.id?prev.contact.gap:null);
  estimates[i]=p;
  const track=deckTracks.get(s)?.get(deckId(s,i));
  p.wait=!!(track&&(!track.post||track.post!==p.place||track.path?.length));
  const extra=p.end!=null?'Fim '+format(p.end):p.contact?'Navio '+format(p.contact.gap):'';
  txt('post'+i,p.place);
  txt('lateral'+i,p.wait?'A caminho':p.gap!=null?'Lat. '+format(p.gap):w.slip?'Fora':'—');
  txt('end'+i,p.wait?'':extra);
  $('post'+i).parentElement?.classList.toggle('closing',!p.wait&&[p.gap,p.end,p.contact?.gap].some(v=>v!=null&&v<1));
 });
 voiceReports(rows);
}
function stopVoices(){
 stopDeckSpeech();reportKey='';
 radioRequest++;soundGraph?.radio.stop();radioPreview=false;radioSpeaking=false;
 if($('vhfStatus'))txt('vhfStatus','Escolha uma chamada para ouvir.');
}
function transmit(ids,preview=false){
 if(document.hidden||!preview&&(s.rescue||s.balance?.loss)||soundFailed||!audioCtx||!soundGraph||
  soundPrefs.muted||!soundPrefs.master||!soundPrefs.voices)return;
 stopDeckSpeech();
 const request=++radioRequest;
 radioShip=s;radioPreview=preview;radioSpeaking=true;
 soundGraph.radio.speak(ids,soundPrefs.voices,id=>{
  radioSpeaking=!!id;
  if(!id)radioPreview=false;
  if($('vhfStatus'))txt('vhfStatus',id?VhfAudio[id].role+' · '+VhfAudio[id].text:'Fim da transmissão.');
 }).then(ok=>{
  if(ok||request!==radioRequest)return;
  radioSpeaking=radioPreview=false;
  if(preview&&$('vhfStatus'))txt('vhfStatus','Áudio indisponível. Confira o som do navegador.');
 });
}
function previewVHF(ids){
 if(!soundPrefs.master||soundPrefs.muted||!soundPrefs.voices){
  txt('vhfStatus','Ative o som geral e o volume de vozes VHF.');return;
 }
 unlockSound();
 if(!soundGraph||soundFailed){txt('vhfStatus','Áudio indisponível neste navegador.');return}
 transmit(ids,true);
}
function clearanceVoice(p,plan){
 if(p)return p.station==='Açu VTS'?'acuClear':'macaeClear';
 return plan.side+(plan.crane==='vante'?'v':'r');
}
function vhfPort(p){return p.station==='Açu VTS'?'acu':'macae'}
function callStation(id){
 if(radioSpeaking)return;
 if(audioCtx?.state==='running'&&!soundPrefs.muted&&!document.hidden)soundGraph?.cue('radio',soundPrefs.voices ? .23 : 1);
 transmit([id]);
}
$('modal').addEventListener('close',()=>{if(radioPreview)stopVoices()});
function soundMenu(){
 const fields={master:'Volume geral',voices:'Vozes do VHF',machines:'Motores e propulsores',sea:'Mar e tempo',birds:'Aves',effects:'Manobras, bipes e avisos'};
 popup('Som a bordo','<p>O som acompanha a câmera. Aproxime-se dos motores, caminhe até o convés ou experimente um temporal.</p>'+
  '<div class="soundButtons"><button id="muteAudio">Ativar som</button><button id="shipHorn">Apito do navio</button></div>'+
  '<section class="vhfDemo"><div class="vhfHead"><b>Rádio VHF</b><button id="vhfStop">Parar</button></div>'+
  '<div id="vhfStatus" role="status">Escolha uma chamada para ouvir.</div>'+
  '<div class="soundButtons"><button id="testPort">▶︎ Porto</button><button id="testUnit">▶︎ Plataforma</button></div></section>'+
  Object.entries(fields).map(([key,label])=>'<label class="soundRow" for="vol'+key+'">'+label+'<output id="read'+key+'">'+soundPrefs[key]+'%</output>'+
   '<input id="vol'+key+'" type="range" min="0" max="100" value="'+soundPrefs[key]+'"></label>').join('')+
  '<button id="testBird">Ouvir gaivotas</button><p>Gravações de Tony Phillips · <a href="https://commons.wikimedia.org/wiki/File:Larus_atricilla.ogg" target="_blank" rel="noopener">Larus atricilla</a> e <a href="https://commons.wikimedia.org/wiki/File:Chroicocephalus_philadelphia.ogg" target="_blank" rel="noopener">Chroicocephalus philadelphia</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Áudio filtrado e convertido para MP3 com ajustes de volume e transições.</p>'+
  '<p>Vozes sintéticas em português brasileiro · Piper · Cadu, Jeff e Faber. As gravações ficam disponíveis offline. Os informes de atracação usam a voz local pt-BR do aparelho, quando instalada.</p>'+
  '<p>Preferências salvas neste aparelho. Os avisos visuais continuam ativos com o som desligado.</p>','sound');
 $('testPort').onclick=()=>previewVHF(['demo','copy']);
 $('testUnit').onclick=()=>previewVHF(['drift','standby']);
 $('vhfStop').onclick=stopVoices;
 if($('testBird'))$('testBird').onclick=async()=>{
  if(soundPrefs.muted||!soundPrefs.master||!soundPrefs.birds){toast('Ative o som e o volume das aves.');return}
  unlockSound();
  if(!await soundGraph?.previewBird(soundPrefs.birds))toast('Gravação indisponível neste navegador.');
 };
 $('shipHorn').onclick=horn;$('muteAudio').onclick=toggleSound;syncSpeaker();
 for(const key in fields)$('vol'+key).oninput=e=>{
  soundPrefs[key]=Number(e.target.value);txt('read'+key,soundPrefs[key]+'%');
  if(key==='voices'&&!soundPrefs.voices)stopVoices();
  if(key==='master'){
   soundPrefs.muted=!soundPrefs.master;
   if(soundPrefs.muted)audioPause();else unlockSound();
  }
  saveSound();
 };
}
$('speaker').onclick=toggleSound;syncSpeaker();
for(const type of ['pointerup','keydown','click'])document.addEventListener(type,e=>{
 if(e.target?.closest?.('#speaker,#muteAudio')||e.repeat||audioCtx?.state==='running')return;
 unlockSound();
},true);
window.addEventListener('pagehide',audioPause);
function resumeAudio(){if(audioCtx)unlockSound()}
window.addEventListener('pageshow',resumeAudio);
document.addEventListener('visibilitychange',()=>document.hidden?audioPause():resumeAudio());
function playCue(name){
 if(!soundFailed&&!document.hidden&&audioCtx?.state==='running'&&!soundPrefs.muted)
  soundGraph.cue(name);
}
function mixAudio(eye,look){
 if(soundFailed||document.hidden||soundPrefs.muted||audioCtx?.state!=='running')return;
 const t=audioCtx.currentTime;
 if(t-lastMix<.085)return;
 lastMix=t;
 try{
  const ear=ShipSound.listener(s,cam===11&&sternFocus===3&&dropAge()<2.35?0:cam,eye,look,walker,wing),weather=seaWeather(s);
  const progress=anim?anim.elapsed/LIFT_DURATION:0;
  const extra={lift:anim,progress,feet:cam===10?{x:walker.x,y:walker.y,z:walker.z}:null,
   tender:anim?.unit==='interno'?tenderMotion(anim.k,progress,t):boomBoat(s),
   hit:weather.height>=.7?impactSampler(s,oceanState(s,weather)):null,
   traffic:S.nearbyTraffic(s,520).sort((a,b)=>S.dist(s,a)-S.dist(s,b))[0]};
  soundGraph.apply(ShipSound.mix(s,ear,weather,S.localMap(s.x,s.z),S.shipMinutes(s),t,extra),soundPrefs,t,weather,ear);
  soundWatch(s,extra,t,soundGraph.cue);
 }catch(e){audioProblem(e)}
}
function readCampaign(){
 try{
  const data=JSON.parse(localStorage.getItem(voyageKey));
  if(data?.voyage?.revision===1&&data.voyage.index>=0&&data.voyage.index<=21&&S.missionIds[data.voyage.unit])return S.migrate(data);
 }catch{}
}
function enterCampaign(restart=false){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 if(campaign)togglePractice();
 if(!s.voyage){save();classic=s}
 s=restart?S.newRotation(s):readCampaign()||S.newRotation(s);
 held={};releaseJoy();missionExpanded=false;thrOpen=azOpen=false;wing=0;
 mapMode=S.localMap(s.x,s.z)?4:0;cam=s.voyage.index<3?0:1;
 orbit=Math.PI/2-s.h-.28;pitch=.42;zoom=75;
 $('map').hidden=true;active('mapToggle',false);save();update();
}
function returnClassic(){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 if(campaign)togglePractice();save();if(s.voyage)s=classic;held={};releaseJoy();mapMode=S.localMap(s.x,s.z)?4:0;
 switchCamera(1);save();toast('Viagem clássica retomada.');
}
function rotationMenu(data){
 const d=data?.rotation?data:null,r=d?.rotation;
 const name=d?'Embarque '+r.tour+' · dia '+S.seaDay(d)+'/28':'Embarque de 28 dias';
 const log=r?r.log.map(e=>'<div class="item"><b>'+e.date+'</b><span>'+e.text+'</span></div>').join(''):'';
 const change=data&&!r;
 popup(name,'<p>'+(r?S.shipDate(d)+' · Equipe '+r.teamNumber+' · '+S.current(d)[0]+' · '+r.completed+' ordens · '+r.passed+'/'+r.encounters+' encontros sem penalidade · '+r.repairs+' reparos.':'08h00 no F11 · troca dos 15, rancho, material e retirada de lixo. Acompanhe as chamadas entre Açu, Imbetiba e 12 unidades offshore.')+'</p>'+
 '<div class="list"><button id="join" class="primary">'+(change?'Continuar viagem anterior':r?'Retomar embarque':'Começar às 08h')+'</button>'+
 (change?'<button id="newRotation">Iniciar 28 dias</button>':'')+
 (r?'<button id="rotationBill">Manifesto e saldos</button><button id="rotationRepair">Avarias e reparo no ATLAS</button>':'')+
 '<button id="tryRaft">Treino de abandono</button><button id="mac">Treinar em Imbetiba</button><button id="old">Viagem clássica · diesel</button></div>'+
 (r?'<h3>Diário de bordo</h3>'+log:'<p>O treino conserva a viagem salva neste navegador.</p>'),'campaign');
 function resume(){close();if(campaign)togglePractice();if(!s.voyage)enterCampaign()}
 $('join').onclick=resume;
 if(change)$('newRotation').onclick=()=>{if(confirm('Substituir a viagem antiga pelo embarque de 28 dias?')){close();enterCampaign(true)}};
 if(r){
  $('rotationBill').onclick=()=>{resume();voyageManifest()};
  $('rotationRepair').onclick=()=>{resume();casualtyPanel()};
 }
 $('tryRaft').onclick=()=>startTrial('naufragio');
 $('mac').onclick=()=>{close();macaePractice()};
 $('old').onclick=()=>{close();returnClassic()};
}
function campaignMenu(){rotationMenu((campaign||s).voyage?(campaign||s):readCampaign())}
function parcelText(b){
 return b?'<h3>'+b.name+' · '+b.total+' '+b.measure+'</h3><p>'+S.berthById(b.origin).name+' → '+S.missionIds[b.unit]+'</p>'+
 ['Recebido','A bordo','Entregue'].map((n,i)=>'<div class="item"><span>'+n+'</span><b>'+[b.loaded,b.stock,b.sent][i].toFixed(1)+' '+b.measure+'</b></div>').join(''):'';
}
function jumpMenu(){
 const target=S.jumpTarget(s);
 if(!target)return;
 const returning=target.id==='port';
 const options=[10,5].map(n=>{
  const j=S.seaJump(s,n);
  if(!j.ok)return '<p>'+n+' MN · '+j.msg+'</p>';
  const minutes=Math.floor((j.arrival+23400)/60),days=Math.floor(minutes/1440)-Math.floor((s.seconds+23400)/86400);
  const hm=m=>Math.floor(m/60)+'h'+String(m%60).padStart(2,'0');
  return '<button data-jump="'+n+'">Parar a '+n+' MN · '+hm(minutes%1440)+(days?' · '+S.shipDate(s,j.arrival):'')+'<small>'+formatDistance(j.metres)+' a 12 nós · '+hm(Math.floor(j.seconds/60))+' de viagem</small></button>';
 }).join('');
 popup('Navegação · '+(returning?target.name:target.id),'<p>Distância até '+(returning?'o berço':'a plataforma')+'. Salto pela derrota sugerida. O relógio avança e a manobra volta ao manual com a manete em neutro. Contatos no trecho pulado não são simulados.</p><div class="list">'+options+'</div>','jump');
 document.querySelectorAll('[data-jump]').forEach(button=>button.onclick=()=>{
  const j=S.seaJump(s,+button.dataset.jump,true);
  if(!j.ok){toast(j.msg);return}
  close();held={};releaseTouches();mapMode=2;manualScale=false;refreshRoute();save();update();
  toast('A '+j.remaining+(j.returning?' MN do cais':' MN da unidade')+' · neutro · ×1');
 });
}
function rotationHUD(){
 const r=s.rotation,st=S.current(s),k=st[3],line=$('watchLine');
 let label='',handler=campaignMenu;
 if(r){
  txt('number','D'+S.seaDay(s)+'/28');
  $('progress').style.width=Math.min(100,S.rotationTime(s)/S.rotationLength*100)+'%';
  const t=S.transitContact(s),jump=S.jumpTarget(s);
  label=S.shipDate(s).slice(0,5)+' · OS '+r.number+' · '+st[0];
  if(s.dp&&s.dpHandover&&k!=='recall'){label='DP mantendo posição · Sair DP para manobrar';handler=dp}
  else if(t)label=t.id+' · '+formatDistance(S.dist(s,t))+' · '+degrees(S.bearing(s,t));
  else if(k==='recall')label='Afastar · '+Math.round(S.approachDistance(s))+' m · '+seaWeather(s).knots+' nós';
  else if(jump&&S.dist(s,jump)>5*S.NM+100){
   const dest=jump.id==='port'?(S.berthById(s.berthId).kind==='imbetiba'?'Imbetiba':'Açu'):jump.id;
   label=dest+' · '+formatDistance(S.dist(s,jump))+' · Saltar viagem ›';handler=jumpMenu;
  }else if(S.supportDue(s)&&k!=='provisions')label='Imediato · lixo e rancho no próximo cais';
  if(k==='recall'){txt('msg',st[1]);$('radioBtn').hidden=true}
  if(['dispatch','provisions','standby','repair','done'].includes(k))txt('msg','');
 }
 if(s.berthId&&!s.moored&&S.dist(s,S.target(s))<160&&!s.mooringOp){
  const q=S.berthReading(s);
  label=(q.side?'Cais a '+q.side:'Alinhar')+' · '+(q.facing?q.facing+' · ':'')+metres(Math.max(0,q.gap),1);
  handler=()=>{missionExpanded=true;update()};
  txt('msg',S.berthCheck(s)||'Bordo e posição conferidos.');
 }
 if(s.serviceOrder?.phase==='sail'&&!s.mooringOp){
  txt('action','Desamarrar');txt('desc',st[1]);txt('title',st[0]);txt('msg','');
 }
 if(['supplyIn','supplyOut'].includes(k)){
  const b=s.bulk,val=k==='supplyIn'?b.loaded:b.sent;
  label=b.name+' · '+val.toFixed(1)+' / '+b.total+' '+b.measure+(s.pump?' · ×'+S.serviceFactor(s):'');
  handler=()=>{missionExpanded=true;update()};
  txt('title',st[0]);txt('desc',st[1]);txt('action',st[2]);txt('msg',s.pump?'Relógio · acelere a operação se desejar.':'');
  $('progress').style.width=val/b.total*100+'%';
 }
 const port=S.portCall(s);
 const offshore=S.missionOffshore(s);
 if(S.hourRange(s,offshore)){
  label=S.missionIds[offshore]+' · '+(s.hourOut?.id===offshore?'Uma hora fora informada':'VHF · Informar uma hora fora ›');
  handler=()=>radio(offshore);
 }
 if(s.review){
  label=reviewText(s.review);handler=()=>radio(s.review.id);
 }
 if(port?.wait){
  const zone=S.anchorage[port.wait];
  if(!port.hold&&port.inRange){label='Sua vez · checklist VHF '+port.channel+' ›';handler=portRadio}
  else if(S.inZone(s,zone.id)){
   label=zone.name+' · '+(s.anchor==='fundeado'?portDelay(port):s.anchor==='pronto'?'Largar ferro ›':'Preparar ferro ›');
   handler=s.anchor==='fundeado'?portRadio:anchor;
  }else{
   label=(port.hold?port.hold+' · ':'Retome o VHF em · ')+zone.name+' · '+formatDistance(S.dist(s,zone))+' ›';
   handler=()=>plotTo(zone.id);
  }
 }else if(port?.inRange&&!port.cleared){
  label='VHF '+port.channel+' · '+port.station+' · '+(port.arrived?'Checklist':'Informar chegada')+' ›';handler=portRadio;
 }
 line.hidden=!label||!!anim||!!s.mooringOp||!!s.rescue;
 if(!line.hidden){txt('watchLine',label);line.onclick=handler}
}
function rescueHud(){
 const e=s.rescue;
 $('rescuePanel').hidden=!e;
 document.body.classList.toggle('evacuate',!!e);
 if(!e)return;
 const count=e.safe.reduce((a,b)=>a+b,0);
 const float=e.launch.some((v,i)=>i&&v!==null&&e.age>=v+3&&e.safe[i]<8);
 const label={order:'Reunir tripulação',muster:'Reunindo na baia 1…',boat:'Arriar bote',raft:'Lançar balsa '+(e.launch[1]===null?'1':'2'),boarding:'Embarcando…',swim:e.guiding?'Nadando…':float?'Nadar até a balsa':'Inflando balsas…',count:'Conferir os 15',done:campaign?'Voltar à viagem':'Novo embarque'};
 txt('rescueTitle',e.stage==='done'?'Resgate concluído · +75 XP':e.water?'Homens ao mar · abandono':'Comandante · abandonar o navio');
 txt('rescueRead',e.aboard+' a bordo · '+e.water+' na água · '+count+'/15 a salvo');
 txt('rescueAct',label[e.stage]);
 $('rescueAct').disabled=['boarding','muster'].includes(e.stage)||e.stage==='swim'&&(!float||e.guiding);
 $('rescueExit').hidden=!campaign;
}
function rescueInput(){
 if(!s.rescue)return;
 if(s.rescue.stage==='done'){
  if(campaign)togglePractice();
  else if(confirm('Encerrar a viagem do navio perdido e iniciar novo embarque no F11?'))enterCampaign(true);
 }else S.rescueAction(s);
 update();save();
}
$('rescueAct').onclick=rescueInput;
$('rescueExit').onclick=()=>{if(campaign)togglePractice()};
function macaePractice(){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 if(campaign)togglePractice();
 togglePractice();practiceMode='macae';const p={x:-77470,z:-57370};
 s.x=p.x;s.z=p.z;s.h=3.69;s.anchor='pronto';s.plot=null;
 mapMode=4;cam=0;pitch=.46;zoom=152;orbit=-s.h;
 $('map').hidden=false;active('mapToggle',true);update();toast('Imbetiba · toque nas áreas verdes da carta para traçar.');
}
function voyageManifest(){
 const v=s.voyage,unit=S.missionIds[v.unit];
 const list=(title,items)=>'<h3>'+title+'</h3>'+items.map(c=>'<div class="item"><span>'+c.id+' · '+c.name+'<small>Baia '+c.bay+' · '+(c.x<0?'BB':'BE')+' · '+c.weight+' t</small></span><b>'+(s.stowage.some(q=>q.id===c.id)?'A bordo':(c.direction==='ida'?v.index>11:c.direction==='volta'?v.index>15:v.index>5)?'Entregue':'Pendente')+'</b></div>').join('');
 const route=s.rotation?S.berthById(s.rotation.from).name+' → '+unit+' → '+S.berthById(s.rotation.to).name:'Açu T2 → '+unit+' → Açu T2';
 popup(s.rotation?'Manifesto · OS '+s.rotation.number:'Manifesto · viagem '+v.trip,'<p>'+route+' · '+s.stowage.length+' volumes a bordo</p>'+parcelText(s.bulk)+list('Offload · '+unit,v.out)+list('Backload · '+unit,v.back)+list('Viagem anterior',v.initial),'manifest');
}
function chooseArea(){
 popup('Ordem de fundeio','<p>O apoio liberou três opções de espera para o PSV.</p><div class="list">'+['externo','alfa','delta'].map(id=>'<button data-zone="'+id+'">'+S.anchorage[id].name+' · '+formatDistance(S.dist(s,S.anchorage[id]))+'</button>').join('')+'</div>','zones');
 document.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>{close();const a=S.action(s,b.dataset.zone);if(a.ok)plotTo(b.dataset.zone);else toast(a.msg);save();update()});
}
function exchangeStatus(p){
 const {embarked,disembarked,inbound}=S.crewExchange(p);
 if(p<.22)return 'Lancha chegando por BE';
 if(p>=.78)return 'Troca completa · '+S.crewSize+' a bordo';
 return (inbound?'Embarque '+embarked:'Desembarque '+disembarked)+' / '+S.crewSize;
}
function voyageUI(){
 const v=s.voyage,st=S.current(s),k=st[3],e=v.encounter;
 txt('number',st[5]+' / 6');
 if(practiceMode==='bags'){
  txt('number','TREINO');txt('title',k==='weigh'?'Bags concluídos':st[0]);txt('desc',k==='weigh'?'Treino encerrado. A viagem foi preservada.':st[1]);txt('action',k==='weigh'?'Voltar à viagem':st[2]);
 }
 if((cam===0||cam===1||cam===6)&&!missionExpanded)txt('missionMore',k==='meet'?(e.failed?'Repetir ▾':e.passed+'/3 ▾'):'Missão ▾');$('progress').style.width=v.index/21*100+'%';
 if(anim){if(anim.k==='crew')txt('distance',exchangeStatus(anim.elapsed/LIFT_DURATION));txt('msg','');txt('opStatus',anim.k==='crew'?'F11 · Troca de tripulação':anim.item.name+' · '+Math.round(anim.elapsed/LIFT_DURATION*100)+'%');$('opStatus').hidden=false;txt('action','Cancelar');return}
 if(s.mooringOp)return;
 if(k==='vts'||k==='depart'||k==='weigh'||k==='choose'||k==='brief')txt('msg','');
 if(k==='meet'){
  const msg=e.failed||('Passagens '+e.passed+'/3 · '+(e.starboard?'guinada registrada':'avalie a aproximação'));
  txt('title',e.failed?'Rever manobra':e.passed===3?'Tráfego livre':st[0]);
  txt('action',e.failed?'Repetir':e.passed===3?'Concluir':'Avaliação');txt('distance',e.passed+' / 3');txt('msg',msg);
  txt('opStatus',msg);$('opStatus').hidden=false;txt('msg','');
 }else if(['crew','stores','waste','landOld','take','give','collect','land'].includes(k)){
  const p=S.pendingLift(s)?.anim;
  if(p){txt('distance',k==='crew'?'F11 · Troca dos '+S.crewSize:(v.handled+1)+' / '+p.total);txt('opStatus',k==='crew'?'Lancha por BE · '+S.crewSize+' a bordo':p.item.name);$('opStatus').hidden=false;txt('msg','')}
 }else if(k==='drop'){
  txt('distance',S.inZone(s,v.zone)?'Na área':formatDistance(S.dist(s,S.target(s))));
 }
}
function campaignAction(){
 const k=S.current(s)[3];
 if(k==='choose'){chooseArea();return true}
 if(k==='drop'){anchor();return true}
 if(k==='meet'&&!s.voyage.encounter.failed&&s.voyage.encounter.passed!==3){
  const e=s.voyage.encounter;
  popup('Encontro roda a roda','<p>Três embarcações a motor à vista. No exercício, guine a boreste com antecedência e passe bombordo com bombordo.</p><p>Menor distância entre centros no jogo</p>'+e.min.map((m,i)=>'<div class="item">Contato '+(i+1)+'<b>'+formatDistance(m)+'</b></div>').join('')+'<p>O limite de 160 m é um critério fictício de pontuação. A simulação continua em andamento.</p>','assessment');return true;
 }
 if(k==='done'){
  if(s.rotation){const a=S.action(s);save();update();toast(a.msg)}
  else enterCampaign(true);
  return true;
 }
 if(s.rotation&&k==='standby'){
  const a=S.action(s);
  if(a.ok&&S.current(s)[3]==='drop')plotTo(s.voyage.zone);
  playCue('radio');save();update();toast(a.msg);return true;
 }
 if(['brief','meet','return','weigh'].includes(k)){
  const a=S.action(s);
  if(a.ok&&(k==='weigh'||k==='return')){
   plotTo('port');cam=0;orbit=-s.h-.4;pitch=.46;zoom=106;deckFollow=false;
  }
  if(a.ok&&k==='return')transmit(['back']);
  if(a.ok&&k==='return'&&s.dp)a.msg='Retorno aceito · DP mantido. Toque em Sair DP para manobrar.';
  if(a.ok&&S.current(s)[3]==='meet'){missionExpanded=false;held={};releaseJoy();switchCamera(1);mapMode=1;bridgeLook=0;bridgePitch=-.1}
  save();update();toast(a.msg);return true;
 }
 return false;
}

function reset(){if(campaign){togglePractice();return;}if(s.voyage){if(confirm('Reiniciar a campanha desde o F11 com outro manifesto?'))enterCampaign(true);return}let keep={sky:s.sky,windKnots:s.windKnots,windFrom:s.windFrom,xp:s.xp,tasks:s.tasks,sea:s.sea,role:s.role,plan:s.plan,voyages:s.voyages};s={...S.fresh(),...S.portEntry,...keep};mapMode=4;anim=null;deckFollow=false;save();update();toast('Nova ordem de serviço.')}
// The mariner acts on the vessel. The receiving/sending crew on the other
// deck operate independently. A hold stops the hoist clock only.
const rigSteps=[
 [{p:.14,label:'Pegar argola'},{p:.198,label:'Engatar gato'}],
 [{p:.858,label:'Desengatar gato'},{p:.907,label:'Guardar eslinga'}]
];
function rigging(a){return !!a&&a.k!=='crew'}
// One set of readings for the remote panel, the CCM and the local valve station.
function listAngle(a){
 const deg=a*180/Math.PI;
 return Math.abs(deg)<.05?'0,0°':Math.abs(deg).toFixed(1).replace('.',',')+'° '+(deg>0?'BE':'BB');
}
const decimal=(n,d=1)=>n.toFixed(d).replace('.',',');
function tankDiagram(){
 const v=S.ballastState(s).levels,svg=[];
 // Longitudinal and transverse coordinates are the same metres as the physics.
 const project=z=>16+(34-z)*4.55;
 const row=(x,z,l,w,value,max,color,label)=>{
  const X=project(z+l/2),Y=67+4.55*(x-w/2),W=l*4.55,H=w*4.55;
  svg.push('<rect x="'+X+'" y="'+Y+'" width="'+W+'" height="'+H+'" rx="2" fill="#0c2131" stroke="'+color+'"/>'+
   '<rect x="'+X+'" y="'+Y+'" width="'+W*value/max+'" height="'+H+'" fill="'+color+'" opacity=".52"/>'+
   '<text x="'+(X+W/2)+'" y="'+(Y+H/2+3.2)+'" font-weight="700">'+label+'</text>');
 };
 for(const side of [-1,1]){
  const index=side===1?1:0,a=S.tankPlan.ballast;
  for(const pair of [0,1])row(a.x*side,pair===0?9:-25,a.length,a.width,v[2*pair+index],120,'#42c5e2','L'+(pair+1)+' · '+decimal(v[2*pair+index],0));
  for(const k of ['diesel','water']){
   const t=S.tankPlan[k],amount=s.bulk?.type===k?S.tankPair(s.bulk)[index]:0;
   row(t.x*side,t.z,t.length,t.width,amount,t.capacity,k==='diesel'?'#e9a343':'#67d4a3',k==='diesel'?'DIESEL':'ÁGUA');
  }
  for(const z of [-29.3,-24.05])svg.push('<circle cx="'+project(z)+'" cy="'+(67+side*3.84*4.55)+'" r="7" fill="'+(s.bulk?.type==='cement'&&s.bulk.stock?'#bbc3cf':'#566b77')+'"/>');
 }
 return '<svg viewBox="0 0 420 128" aria-label="Planta dos tanques, proa à esquerda e bombordo em cima" role="img" style="width:100%;background:#0b202d;border-radius:8px">'+
 '<path d="M16 67 Q43 22 130 25 L387 25 Q402 25 402 42 L402 92 Q402 109 387 109 L130 109 Q43 112 16 67Z" fill="#213d4c" stroke="#87aab6"/>'+
 '<path d="M16 67H402" stroke="#799bad" stroke-dasharray="5 3"/><g fill="#def5f7" text-anchor="middle" font-size="10">'+
 '<text x="210" y="15">BOMBORDO</text><text x="210" y="123">BORESTE</text><text x="49" y="63">PROA</text><text x="370" y="63">POPA</text>'+svg.join('')+'</g></svg>';
}
function ccmPanel(){
 const b=S.ballastState(s);
 const options=(values)=>values.map(([value,title])=>'<option value="'+value+'">'+title+'</option>').join('');
 const meters=['Banda','GM corrigida','Deslocamento','Calado AV','Calado médio','Calado AR'];
 const metric=meters.map((l,i)=>'<div>'+l+'<strong id="reading'+i+'"></strong></div>').join('');
 const tanks=['AV · BB','AV · BE','AR · BB','AR · BE'].map((l,i)=>
  '<div class="tank">'+l+'<span><i id="fill'+i+'"></i></span><b id="volume'+i+'"></b></div>').join('');
 popup('CCM · Estabilidade e lastro',
  '<section class="ccm"><div class="meterGrid">'+metric+'</div>'+
  '<div class="tankTitle">Lastro · 4 × 120 m³ <b id="pumpRPM"></b></div><div class="tankBank">'+tanks+'</div>'+
  '<div id="ballastMsg" role="status"></div>'+
  '<div id="orderForm"><div class="orders"><select id="pair" aria-label="Par de tanques">'+options([[0,'Vante'],[1,'Ré']])+'</select>'+
  '<select id="ballastDir" aria-label="Sentido">'+options([[1,'BB → BE'],[-1,'BE → BB']])+'</select>'+
  '<label><input aria-label="Volume em metros cúbicos" type="number" min="0.1" max="120" step="0.1" value="20" id="amount"> m³</label></div>'+
  '<p id="forecast"></p></div><div class="orders"><button id="ccmGo" class="primary"></button><button id="ccmStop">Parar</button></div>'+
  '<div class="orders" id="ccmClock">'+[1,20,120,600].map(f=>'<button data-rate="'+f+'">×'+f+'</button>').join('')+'</div>'+
  '<div id="cargoCells"></div><details id="tankView"><summary>Planta de tanques e silos</summary><div id="tankGraphic"></div><p>Volumes em m³. L1 e L2 são pares de lastro. Os círculos representam os silos de cimento acima do fundo duplo.</p></details><p id="weights"></p>'+
  '<div class="list"><button id="visitCCM">Ir ao CCM · BB</button><button id="visitPumps">Ver válvulas · Praça de bombas</button>'+
  '<button id="visitUpper">Subir ao estrado dos motores</button></div>'+
  '<p>PSV de referência · valores simulados. A previsão considera apenas o equilíbrio inicial em águas calmas. Não use para operação real.</p></section>','ccm');
 $('modalbody').scrollTop=0;
 $('ccmGo').onclick=()=>{
  let ok=false;
  if(b.phase==='idle')ok=S.ballastOrder(s,+$('pair').value,+$('ballastDir').value,+$('amount').value);
  else if(b.phase==='ordered')ok=S.ballastCommand(s,'align');
  else if(b.phase==='ready')ok=S.ballastCommand(s,'start');
  if(ok&&b.phase==='aligning'&&cam===10&&walker.level===-1&&walker.z<-14&&walker.z>=-21)close();
  if(!ok)toast('Verifique volume disponível e máquinas.');
  save();refreshCCM();
 };
 $('ccmStop').onclick=()=>{S.ballastCommand(s,'stop');S.selectTime(s,1);save();refreshCCM()};
 for(const id of ['pair','ballastDir','amount'])$(id).oninput=refreshCCM;
 document.querySelectorAll('[data-rate]').forEach(el=>el.onclick=()=>{S.selectTime(s,+el.dataset.rate);refreshCCM()});
 for(const [id,to] of [['visitCCM','controle'],['visitPumps','bombas'],['visitUpper','estrado']]){
  $(id).disabled=!!anim||!!s.rescue;
  $(id).onclick=()=>{close();visitPoint(to)};
 }
 $('tankView').ontoggle=refreshCCM;
 if(s.bulk){
  $('cargoCells').innerHTML='<div class="tankTitle" id="cargoTitle"></div><div id="cargoLevels"></div>'+
   (s.bulk.type!=='cement'?'<div class="orders">'+['BB','both','BE'].map(k=>'<button data-line="'+k+'">'+(k==='both'?'Ambos':k)+'</button>').join('')+'</div><p>Prioridade de transferência. Ao atingir o limite do tanque, a linha muda para o outro bordo.</p>':'');
  document.querySelectorAll('[data-line]').forEach(el=>el.onclick=()=>{S.setCargoLine(s,el.dataset.line);save();refreshCCM()});
 }
 refreshCCM();
}
function refreshCCM(){
 if(modalMode!=='ccm'||!$('ccmGo'))return;
 const L=S.loadReport(s),b=S.ballastState(s),q=b.phase,idle=q==='idle',w=s.balance;
 const values=[listAngle(w?.heel||0),decimal(w?.gm??L.gm,2)+' m',decimal(L.mass,0)+' t',...[L.bow,L.mean,L.stern].map(v=>decimal(v,2)+' m')];
 values.forEach((value,i)=>txt('reading'+i,value));
 b.levels.forEach((v,i)=>{$('fill'+i).style.width=(100*v/120)+'%';txt('volume'+i,decimal(v)+' m³')});
 txt('pumpRPM',q==='running'?'180 m³/h':'Bomba parada');
 $('orderForm').hidden=!idle;
 const src=idle?2*Number($('pair').value)+($('ballastDir').value==='1'?0:1):b.src;
 const max=Math.min(b.levels[src],120-b.levels[src^1]);
 const volume=+$('amount').value,delta=volume*2*S.tankPlan.ballast.x*S.tankPlan.ballast.rho*Number($('ballastDir').value);
 const feasible=volume>0&&volume<=max+1e-6;
 const pre=listAngle(Math.atan2((w?.moment??L.moment)+delta,L.mass*(w?.gm??L.gm)));
 txt('forecast','Disponível '+decimal(max)+' m³ · '+(feasible?'banda prevista '+pre:'ajuste o volume'));
 const team=S.dutyWatch(s)==='A'?'MNM 1':'MNM 2';
 const action={idle:'Solicitar ao CCM',ordered:'MNM · Alinhar válvulas',aligning:'Alinhando…',ready:'CCM · Ligar bomba',running:'Transferindo…'};
 const status={idle:b.done?'CCM · transferência concluída':'Imediato · ordem de lastro',ordered:'CCM · ordem recebida',aligning:team+' · abrindo válvulas',ready:team+' · linha alinhada',running:'CCM · válvulas abertas'};
 txt('ballastMsg',status[q]+(idle&&!b.done?'':(b.pair?' · AR ':' · AV ')+(b.dir===1?'BB → BE':'BE → BB')+' · '+decimal(b.moved)+' / '+decimal(b.amount)+' m³'));
 txt('ccmGo',action[q]);$('ccmStop').hidden=idle;
 $('ccmGo').disabled=!!s.rescue||!!w?.loss||idle&&!feasible||q==='running'||q==='aligning'||q==='ready'&&!s.engines.some(Boolean);
 $('ccmClock').hidden=q!=='running'&&!s.pump;
 document.querySelectorAll('[data-rate]').forEach(el=>{el.classList.toggle('picked',Number(el.dataset.rate)===s.factor);el.disabled=+el.dataset.rate>S.clockMaximum(s)});
 if(s.bulk){
  const p=s.bulk,units=p.measure;
  txt('cargoTitle',(p.type==='cement'?'Silos':'Tanques')+' · '+p.name+' · 2 × '+S.tankPlan[p.type].capacity+' '+units);
  txt('cargoLevels',S.tankPair(p).map((v,i)=>(i?'BE ':'BB ')+decimal(v)+' '+units).join('     |     ')+' · '+(s.pump?'em operação':'parado'));
  document.querySelectorAll('[data-line]').forEach(el=>{el.classList.toggle('picked',el.dataset.line===(p.line||'both'));el.disabled=!!s.pump||!!p.delivered});
 }
 if($('tankView').open){
  const graphic=tankDiagram();if($('tankGraphic').innerHTML!==graphic)$('tankGraphic').innerHTML=graphic;
 }
 txt('weights','Convés '+decimal(L.dry)+' t · Granel '+decimal(L.bulk)+' t · KG '+decimal(L.kg,2)+' m · Correção por superfície livre '+decimal(L.free,3)+' m');
}
$('walkCCM').onclick=ccmPanel;
function deckCall(a){
 if(!a?.load||a.k==='references'||a.k==='hose'||a.unit==='interno')return null;
 const classic=!a.item&&S.cargo[a.i];
 const item=classic?{name:classic[0],type:['container','container','pipes','tree','container'][a.i],
   x:r.pos[a.i][0],z:r.pos[a.i][1],weight:classic[2]}:a.item;
 if(!item||!item.weight)return null;
 const loc=a.landing||item;
 const number=a.service?s.serviceOrder.collected+1:a.i+1;
 const port=a.unit==='port'||classic;
 return {bay:loc.bay||S.clamp(Math.round((S.vesselSpec.bayFirst-loc.z)/S.vesselSpec.bayPitch)+1,1,10),
  side:loc.x<0?'BB':'BE',name:item.name,weight:item.weight,who:port?'Guindaste do cais':'Guindaste · '+S.missionIds[a.unit],
  number,clip:(port?'dock_':'back_')+item.type,numClip:(port?'item':'return')+number};
}
function announceLanding(a,change=false){
 const c=deckCall(a);if(!c)return;
 const seq=change?[]:[c.clip,c.numClip];
 if(!change)seq.push('bridgeDeck');
 seq.push('bay'+c.side+c.bay);
 transmit(seq.filter(k=>typeof VhfAudio!=='undefined'&&VhfAudio[k]));
}
function chooseLanding(){
 if(!anim?.item||anim.elapsed>=.215*LIFT_DURATION)return;
 const a=anim,opts=S.landingOptions(s,a),c=deckCall(a);
 const list=opts.map((o,i)=>({o,i})).sort((a,b)=>a.o.bay-b.o.bay||a.o.x-b.o.x);
 popup('Convés · item '+c.number,'<p>'+c.who+' · '+c.name+' · '+c.weight+' t</p><p>Escolha a baia. A lista reserva o corredor e as demais cargas. O içamento aguarda sua resposta.</p>'+
  '<div class="slotGrid">'+list.map(({o,i})=>'<button data-slot="'+i+'" class="'+(o.x===(a.landing||a.item).x&&o.z===(a.landing||a.item).z?'picked':'')+'">Baia '+o.bay+' · '+(o.x<0?'BB':'BE')+'<small>'+(Math.abs(o.x)>4.6?'Junto ao espalha-cabo':'Fileira interna')+'</small></button>').join('')+'</div>','landing');
 document.querySelectorAll('[data-slot]').forEach(el=>el.onclick=()=>{
  if(anim!==a||a.elapsed>=.215*LIFT_DURATION){close();return}
  a.landing=opts[+el.dataset.slot];planRiggers(s,a,r.pos);close();announceLanding(a,true);update();
 });
}
$('landing').onclick=chooseLanding;
function cargoExercise(full){
 if(s.mooringOp||anim)return;
 togglePractice('route');practiceMode='freight';
 s=S.newRotation({role:11,sky:'calmo'},()=>.4);
 const v=s.voyage,items=S.generateService('full',()=>.14).stowage;
 for(const c of items)c.unit=v.unit;
 Object.assign(v,{out:items,index:6,handled:full?27:0});
 s.stowage=full?items.slice(0,27):[];
 s.rotation.from='bport';s.bulk=S.parcel('diesel','bport',v.unit);
 Object.assign(s,S.berthTarget('bport','BB'),{berthId:'bport',berthSide:'BB',moored:true,mooringLines:Array(4).fill(true),anchor:'pronto',sky:'calmo'});
 S.installBoom(s,false,true);cam=0;orbit=.15;pitch=.9;zoom=76;
 $('map').hidden=true;active('mapToggle',false);update();
 const a=S.pendingLift(s);if(a?.ok)startHoist(a.anim);
}

function startHoist(job){
 anim={...job,start:performance.now()/1000,elapsed:0,step:0,manual:s.role<=1};
 s.liftActive=true;
 planRiggers(s,anim,r.pos);
 const selected=cargoViews.get(s);
 const explicit=selected?.role===s.role&&selected.cam===cam;
 const watch=S.roles[s.role]?.[1];
 if(!explicit&&cam!==10){
  if(job.k==='crew'||watch==='Convés'){cam=2;wing=0}
  else if(watch==='Passadiço'&&cam!==6){
   cam=6;wing=0;bridgeLook=0;bridgePitch=-.43;
  }
 }
 deckFollow=cam===2;
 anim.eyes=!!(deckFollow&&anim.routes&&(explicit?selected.eyes:watch==='Convés'&&practiceMode!=='rig'));
 walkHud();
 const [x,z]=anim.item?[anim.item.x,anim.item.z]:r.pos[anim.i];
 deckYaw=Math.atan2(x+.8,z-6.2);deckPitch=-.12;releaseTouches();
 announceLanding(anim);
 if(!rigging(anim))toast('Lancha se aproximando a boreste.');
 else if(anim.k==='references'){
  if(anim.load){transmit(['gearBack']);toast('Devolução do bag · RadaScan e prisma')}
  else{transmit(['bag','pickup']);toast('Primeira içada · '+anim.item.name)}
 }else if(anim.k==='hose'&&anim.unit!=='port')transmit([anim.load?'hose':'returnHose']);
 else $('toast').classList.remove('on');
 save();update();
}
function advanceHoist(a,dt){
 if(a.waiting||modalMode==='landing'&&$('modal').open)return;
 const zone=liftAreas.get(a);
 a.blocked=zone&&!zone.clear?'Sem área livre · cancele a lingada':
  cam===10&&inLiftZone(a,walker)?'Saia da área de carga para liberar o içamento':'';
 if(a.blocked)return;
 // Finish crossing the deck while the load is still resting at origin.
 if(a.walkTime<a.walkDelay&&a.elapsed<=Math.max(a.walkStart,.036*LIFT_DURATION)+1e-6){
  const hold=Math.max(a.walkStart,.036*LIFT_DURATION);
  const wait=Math.min(a.walkDelay-a.walkTime,Math.max(0,a.elapsed+dt-hold));
  a.walkTime+=wait;dt-=wait;
 }
 a.elapsed+=transitTime(a,dt);
 if(!rigging(a)||!a.manual)return;
 const step=(a.k==='hose'?(a.load?
  [{p:.42,label:'Receber ponta'},{p:.51,label:'Amarrar mangote'},{p:.69,label:'Conectar flange'}]:
  [{p:.23,label:'Desconectar flange'},{p:.42,label:'Soltar amarração'},{p:.54,label:'Devolver ao guindaste'}]):
  rigSteps[+a.load])[a.step];
 if(a.unit==='interno'&&a.load&&step){
  const hold=(a.step===0?.925:.954)*LIFT_DURATION;
  if(a.elapsed>=hold){a.elapsed=hold;a.waiting=step.label}
  return;
 }
 if(step&&a.elapsed>=step.p*LIFT_DURATION){
  a.elapsed=step.p*LIFT_DURATION;a.waiting=step.label;
 }
}
function rigCommand(){
 if(!anim?.waiting||S.roughWeather(s))return;
 anim.step++;anim.waiting=null;update();
}
function inLiftWindow(a,p){
 return a.unit==='interno'?p>=.265&&p<=.895:liftAreas.has(a)&&p>=.255&&p<=.824;
}
function rigHUD(){
 const show=rigging(anim),c=deckCall(anim);
 $('rigRadio').hidden=!c;
 if(c){
  txt('cargoCall',c.who+' · Item '+c.number+' · '+c.name+' · '+c.weight+' t');
  txt('cargoReply','Convés · Baia '+c.bay+' · '+c.side+(anim.item?(Math.abs((anim.landing||anim.item).x)>4.6?' · Externa':' · Interna'):''));
  $('landing').hidden=!anim.item||anim.elapsed>=.215*LIFT_DURATION;
 }
 if(!show&&modalMode==='landing')close();
 $('rigPanel').hidden=!show;
 document.body.classList.toggle('rigging',show&&cam!==10);
 document.body.classList.toggle('walkLift',show&&cam===10);
 txt('rigCam',cam===2&&deckFollow?'Ré':'Gato');
 $('rigEyes').hidden=!anim?.routes;
 txt('rigEyes',anim?.eyes?'Gato':'MNC');
 $('rigEyes').title=anim?.eyes?'Acompanhar gato':'Visão do marinheiro de convés';
 $('rigCam').title=cam===2&&deckFollow?'Ver do passadiço de ré':'Acompanhar gato';
 if(!show)return;
 const p=anim.elapsed/LIFT_DURATION;
 const local=anim.load?p>.5:p<.5;
 txt('rigStation',(local?'CONVÉS':anim.unit==='port'?'CAIS':anim.unit==='interno'?'LANCHA':'PLATAFORMA')+' · '+Math.round(p*100)+'%');
 txt('rigPhase',anim.waiting?'Sua vez no convés':anim.k==='references'&&p<.075?(anim.load?'Recolhendo RadaScan e prisma':'Guindaste da plataforma buscando o bag'):liftPhase(p));
 if(anim.walkTime<anim.walkDelay&&anim.walkTime>0)txt('rigPhase','Marinheiros a caminho da baia');
 if(anim.blocked)txt('rigPhase',anim.blocked);
 else if(inLiftWindow(anim,p))txt('rigPhase','Área isolada · carga em movimento');
 if(anim.k==='references')txt('rigStation','BAG DP · '+Math.round(p*100)+'%');
 if(anim.k==='hose'){
  txt('rigStation','MANIFOLD · '+Math.round(p*100)+'%');
  txt('rigPhase',anim.waiting?'Sua vez no convés':hosePhase(p,anim.load));
 }
 $('rigProgress').style.width=(p*100)+'%';
 $('rigAct').hidden=!anim.waiting;
 if(anim.waiting)txt('rigAct',anim.waiting);
}
$('rigAct').onclick=rigCommand;
$('rigCancel').onclick=()=>{if(rigging(anim))cancelLift()};
$('rigEyes').onclick=()=>switchCamera(2,!anim?.eyes);
$('rigCam').onclick=()=>switchCamera(cam===2&&deckFollow?6:2);
function serviceLift(item,load,unit,i){
 if(S.roughWeather(s)){toast('Operação suspensa pelo tempo.');return}
 const plan=s.approachPlans[unit];
 startHoist({voyage:true,service:true,item,load,unit,i,side:plan?.unitSide,crane:plan?.crane});
}
function commitService(a){
 const o=s.serviceOrder,list=a.load?o.pickups:s.stowage;
 const idx=list.findIndex(c=>c.id===a.item.id);
 if(idx<0)return {ok:false,msg:'Manifesto alterado.'};
 if(a.load&&!S.landItem(s,a))return {ok:false,msg:'Baia ocupada.'};
 list.splice(idx,1);
 if(a.load){o.collected++}
 else{
  if(a.unit!=='port')o.delivered++;
  (o.landed??=[]).push({item:a.item,i:a.i,unit:a.unit});
 }
 return {ok:true,msg:a.load?'Backload recebido na baia '+a.item.bay:'Carga entregue.'};
}
function finishHoist(){
 const a=anim,done=a.service?commitService(a):S.completeLift(s,a);
 if(done.ok&&a.k==='references'){
  if(!a.load)transmit(['received']);
  else if(s.serviceOrder?.phase==='return')plotTo('port');
 }
 if(done.ok&&a.k==='hose'){
  if(a.load)transmit(['connected']);
  if(s.serviceOrder?.phase==='return')plotTo('port');
 }
 if(done.ok&&rigging(a)&&a.manual&&a.step===2&&!a.load&&s.task?.name===S.roles[1][2]){
  s.task.progress=1;s.task.ready=true;
 }
 anim=null;s.liftActive=false;deckFollow=false;
 if(done.ok&&a.routes)standDown(s);

 if(a.k==='references')missionExpanded=false;
 toast(done.msg);save();update();
}
function rigPractice(load=false,unit='a',night=false){
 if(s.mooringOp||anim)return;
 togglePractice('route');practiceMode='rig';
 s=S.newVoyage({role:1},()=>.01);
 const v=s.voyage;v.unit=unit;v.index=load?12:11;
 for(const c of [...v.out,...v.back])c.unit=unit;
 s.stowage=load?[]:v.out.slice();
 Object.assign(s,{anchor:'pronto',seconds:(night?21:3)*3600,sky:'calmo',windKnots:8});
 s.x=S.unitCenter(unit).x-750;s.z=S.unitCenter(unit).z;
 s.driftReports[unit]={x:-.13,z:.22,elapsed:60,speed:.48,heading:40};
 S.reportDrift(s,unit);S.authorize(s,unit,S.entryChecks.offshore.map(()=>true));
 const p=s.approachPlans[unit];
 Object.assign(s,{x:p.x,z:p.z,h:p.h});S.stop(s);S.dp(s);
 for(let i=0;i<38;i++)S.step(s,.1);
 $('map').hidden=true;active('mapToggle',false);
 cam=0;orbit=-1.7;pitch=.33;zoom=99;update();
 const pending=S.pendingLift(s);
 if(pending?.ok)startHoist(pending.anim);
 else toast(pending?.msg||'Aguarde a posição DP.');
}
function cancelLift(msg=anim?.k==='hose'?(s.hose?'Retirada cancelada · mangote ainda conectado.':'Recebimento cancelado · mangote desconectado.'):anim?.k==='crew'?'Troca cancelada. Receba a lancha novamente.':'Içamento cancelado. Carga permanece na origem.'){if(['references','hose'].includes(anim?.k))stopVoices();anim=null;s.liftActive=false;deckFollow=false;toast(msg);save();update()}
function beginMooring(a){if(a.ok&&s.mooringOp){held={};releaseJoy();thrOpen=!s.mooringOp.manual&&s.mooringOp.mode==='tie'&&s.thrusters.some(Boolean);azOpen=false;cam=2;deckFollow=true;orbit=Math.PI/2-s.h+.20;pitch=.52;zoom=88;}toast(a.msg);save();update()}
function startService(kind='mixed',near=false){if(s.mooringOp||anim){toast('Aguarde concluir a operação.');return}let previous=s.serviceOrder?.kind,careerBefore=previous?{xp:s.xp,tasks:s.tasks,sea:s.sea,role:s.role,voyages:s.voyages}:null;if(kind==='mixed'&&previous){let keys=Object.keys(S.serviceKinds).filter(k=>k!==previous);kind=keys[Math.floor(Math.random()*keys.length)]}togglePractice('route');if(careerBefore)Object.assign(s,careerBefore);practiceMode='service';let generated=S.generateService(kind);s.serviceOrder=generated.order;s.stowage=generated.stowage;s.cargo=s.cargo.map(()=>0);s.stage=5;s.berthSide=null;let o=s.serviceOrder;if(o.kind==='cement'){
  Object.assign(s,S.berthTarget('bport'),{berthId:'bport',berthSide:'BB',moored:true,mooringLines:Array(4).fill(true),anchor:'pronto'});
  S.installBoom(s,false,true);s.bulk=S.parcel('cement','bport',o.units[0]);o.phase='load';s.stage=2;
 }else if(near||o.kind==='wait'){let u=S.unitCenter(o.units[0]);s.x=u.x-1450;s.z=u.z;s.h=Math.PI/2;mapMode=0;if(o.kind==='wait')s.anchor='pronto';}cam=0;orbit=-Math.PI/2;pitch=.38;zoom=115;S.stop(s);if(o.kind!=='wait'&&o.kind!=='cement')plotTo(o.units[0]);close();update();toast('Nova ordem · '+o.title)}
function dischargePractice(){
 if(s.mooringOp||anim){toast('Aguarde o fim da operação.');return}
 togglePractice('route');practiceMode='service';
 const {order}=S.generateService('backload',()=>0);
 const stowage=[];
 for(const type of ['container','reefer','pipes','basket','tree','container','skid','basket','container','pipes']){
  stowage.push(S.packStowage(stowage,type,'g','retorno','B'+(stowage.length+1)));
 }
 Object.assign(order,{title:'B-Port · Cais Norte 1',phase:'return',units:['g'],pickups:[],collected:10,total:10,discharge:true});
 Object.assign(s,S.berthTarget('norte1'),{berthId:'norte1',berthSide:'BB',stage:2,moored:true,mooringLines:Array(4).fill(true),
  anchor:'pronto',sky:'calmo',seconds:16300,role:11,stowage,serviceOrder:order});
 S.installBoom(s,false,true);S.stop(s);missionExpanded=false;switchCamera(0);orbit=Math.PI/2-s.h;pitch=.98;zoom=globalThis.innerWidth<globalThis.innerHeight?117:97;mapMode=4;
 $('map').hidden=true;active('mapToggle',false);update();
 toast('Cais Norte 1 · dez lingadas a bordo');
}
function serviceMenu(){popup('Ordens de serviço','<p>Missões independentes da campanha. Cada ordem tem destino, quantidade e manifesto diferentes. O convés respeita dimensões e corredor central; não é cálculo de estabilidade.</p><div class="list"><button data-service="descarga">Açu · descarregar 10 lingadas</button><button data-service="mixed">Receber chamada aleatória</button>'+Object.entries(S.serviceKinds).map(([k,v])=>'<button data-service="'+k+'">'+v+'</button>').join('')+'</div>','service');document.querySelectorAll('[data-service]').forEach(b=>b.onclick=()=>{if(b.dataset.service==='descarga'){close();dischargePractice()}else startService(b.dataset.service)})}
function serviceManifest(){let o=s.serviceOrder,area=s.stowage.reduce((n,c)=>n+c.w*c.l,0),weight=s.stowage.reduce((n,c)=>n+c.weight,0);popup('Manifesto · ordem variável','<p>'+o.title+' · '+o.units.map(u=>S.ports[u].name).join(' → ')+'</p><div class="item"><div>Volumes a bordo<small>'+area.toFixed(1)+' m² de ocupação geométrica · '+weight+' t ilustrativas</small></div><strong>'+s.stowage.length+'</strong></div>'+s.stowage.map(c=>'<div class="item"><div>'+c.id+' · '+c.name+'<small>Baia '+c.bay+' · '+(c.x<0?'BB':'BE')+' · '+c.w.toFixed(1)+' × '+c.l.toFixed(1)+' m · '+c.weight+' t · '+(c.direction==='ida'?S.ports[c.unit].name:'Açu · backload')+'</small></div><strong>'+ (c.direction==='ida'?'Ida':'Retorno')+'</strong></div>').join('')+(o.pickups.length?'<h3>Backload a receber</h3>'+o.pickups.map(c=>'<div class="item">'+S.stowTypes[c.type][0]+'<small>'+S.ports[c.unit].name+'</small></div>').join(''):'')+parcelText(s.bulk)+'<p>Dimensões e massas fictícias. Não serve para plano de carga real.</p>','manifest')}
function endService(){let o=s.serviceOrder;o.phase='complete';s.xp+=50;o.bulkRunning=false;s.pump=false;toast('Ordem concluída · nova chamada disponível.');update()}
function serviceAction(){if(anim)return;
 if(S.portTask(s)){portService();return}
 if(s.mooringOp)return;
 if(s.serviceOrder.discharge&&s.serviceOrder.phase==='complete'){togglePractice();return}
 if(s.bulk&&['supplyIn','supplyOut'].includes(S.current(s)[3])){handleSupply();return}
 if(S.recoverReferences(s)){const a=S.pendingLift(s);if(a?.ok)startHoist(a.anim);else toast(a?.msg);return}
 let o=s.serviceOrder,u=o.units[o.index];if(o.phase==='complete'){startService('mixed');return}if(o.phase==='wait'){if(s.anchor!=='fundeado'){anchor();return}if(o.waitStart===null||s.seconds-o.waitStart<o.waitDuration){toast('Aguardando chamada do apoio. Acelere o tempo se desejar.');return}endService();return}
 if(o.phase==='return'){if(!s.moored){if(s.anchor!=='pronto'){s.anchor='pronto';toast('Ferro pronto.');update();return}beginMooring(S.startMooring(s,'tie'));return}if(s.stowage.length)serviceLift(s.stowage[0],false,'port',(o.landed||[]).filter(q=>q.unit==='port').length);return}
 let why=S.reason(s);if(why){toast(why);return}if(o.phase==='approach'){
  const first=S.pendingLift(s);
  if(first?.ok)startHoist(first.anim);else toast(first?.msg||'Aguarde em DP.');
  return;
 }
 let i=s.stowage.reduce((idx,c,j)=>c.direction==='ida'&&c.unit===u&&(idx<0||Math.abs(c.x)<Math.abs(s.stowage[idx].x))?j:idx,-1);if(i>=0){serviceLift(s.stowage[i],false,u,(o.landed||[]).filter(q=>q.unit===u).length%10);return}
 i=o.pickups.findIndex(c=>c.unit===u);if(i>=0){let c=o.pickups[i],p=S.packStowage(s.stowage,c.type,c.unit,'retorno',c.id);if(!p){toast('Sem espaço para esse volume. Replaneje a ordem.');return}serviceLift(p,true,u,9-o.collected%10);return}
 
 S.handoverDP(s);s.plot=null;if(o.index+1<o.units.length){o.index++;o.phase='approach';plotTo(o.units[o.index]);toast('Próxima unidade · '+S.ports[o.units[o.index]].name)}else{o.phase='return';s.stage=2;plotTo('port');toast(s.dp?'Retorno ao Açu · DP mantido. Toque em Sair DP para manobrar.':'Retorno ao Açu · manobra manual.')}update()}
function serviceTick(before){let o=s.serviceOrder;if(!o)return;if(o.phase==='wait'){if(s.anchor==='fundeado'){if(o.waitStart===null)o.waitStart=s.seconds}else o.waitStart=null} }
function serviceHUD(){let o=s.serviceOrder;if(!o)return;
 if(s.mooringOp)return;
 if(o.discharge&&!anim){
  const n=o.total-s.stowage.length;
  txt('title',o.title);txt('number','TREINO');
  txt('desc','Descarregue as dez lingadas no cais e confira a área de giro do guindaste.');
  txt('distance',n+' / '+o.total+' em terra');txt('extra','');txt('msg','');
  txt('action',s.stowage.length?'Descarregar volume':'Retomar viagem');
  $('progress').style.width=n/o.total*100+'%';return;
 }
txt('number','OS · '+(o.index+1)+'/'+o.units.length);txt('title',o.phase==='complete'?'Ordem concluída':o.phase==='return'?'Retorno ao Açu':o.title);txt('desc',o.phase==='wait'?'Fundeio de espera · permaneça fundeado pelo tempo da ordem.':o.phase==='complete'?'O apoio pode emitir uma nova ordem diferente.':o.phase==='return'?'Atracar e descarregar o backload no terminal.':S.ports[o.units[o.index]].name+' · '+s.stowage.length+' volumes a bordo · destino e proa sob seu comando.');txt('extra',o.kind==='cement'?'Cimento: '+o.bulkSent.toFixed(1)+' / '+o.bulkTotal+' t · vazão de jogo '+o.bulkRate+' t/h':o.kind==='wait'?'Espera: '+formatDuration(o.waitStart===null?o.waitDuration:Math.max(0,o.waitDuration-(s.seconds-o.waitStart)))+' restantes':o.delivered+' entregues · '+o.collected+' backloads recebidos');let fraction=o.phase==='complete'?1:o.kind==='cement'?o.bulkSent/o.bulkTotal:o.kind==='wait'?Math.min(1,o.waitStart===null?0:(s.seconds-o.waitStart)/o.waitDuration):o.total?(o.delivered+o.collected)/o.total:0;$('progress').style.width=(fraction*100)+'%';if(s.mooringOp)return;let label=o.phase==='complete'?'Próxima ordem':o.phase==='wait'?(s.anchor!=='fundeado'?'Ferro / fundeio':'Confirmar chamada'):o.phase==='return'?(s.moored?(s.stowage.length?'Descarregar volume':'Encerrar ordem'):s.anchor!=='pronto'?'Preparar ferro':'Amarrar'):o.phase==='approach'?(s.clearance[o.units[o.index]]?'Confirmar posição':'VHF · deriva'):s.stowage.some(c=>c.direction==='ida'&&c.unit===o.units[o.index])?'Entregar volume':o.pickups.some(c=>c.unit===o.units[o.index])?'Receber backload':o.bulkTotal&&o.bulkSent<o.bulkTotal?(o.bulkRunning?'Pausar cimento':'Transferir cimento'):'Liberar posição';txt('action',label);if(o.phase==='wait'||o.phase==='complete'||s.moored&&o.phase==='return')txt('msg','');if(o.phase==='wait'||o.phase==='complete')txt('distance','');}
function handleSupply(){
 const a=S.action(s);
 if(a.anim){startHoist(a.anim);return}
 toast(a.msg);save();update();
}
let seenPortShip=null,seenPortPhase='',followBoat=false;
$('boatAngle').onclick=()=>{followBoat=!followBoat;update()};
function workingLaunch(s){return cam===0&&s.moored&&['deploy','recover'].includes(s.boom?.phase)&&!s.rescue&&!s.balance?.loss}

function boomView(){
 followBoat=true;
 const d=(S.slipById(s.slipId)?.side||s.berthSide)==='BE'?-1:1;
 const tall=globalThis.innerHeight>globalThis.innerWidth;
 cam=0;wing=0;deckFollow=false;missionExpanded=false;walkHud();
 orbit=(tall?0:d*Math.PI/2)-s.h+d*.17;pitch=tall?1.11:.78;zoom=tall?81:96;
 $('map').hidden=true;active('mapToggle',false);
}
function portService(){
 if(anim||s.rescue||s.mooringOp)return;
 const task=S.portTask(s);
 if(!task||!task.enabled)return;
 if(task.phase==='stopped'&&!s.engines.every(Boolean)){engine();return}
 const a=S.action(s);
 if(s.mooringOp){beginMooring(a);return}
 if(a.ok){
  if(task.phase==='stopped')transmit(['startMain']);
  else if(task.phase!=='secured')transmit([task.station==='Imbetiba'?'requestMac':'requestAcu']);
 }
 toast(a.msg);save();update();
}
function portHUD(){
 const launch=workingLaunch(s);
 $('boatAngle').hidden=!launch;
 document.body.classList.toggle('launch-view',!!(launch&&followBoat));
 if(launch)txt('boatAngle',followBoat?'Vista geral':'Ver bote');
 if(practiceMode==='dockyard')return;
 const task=S.portTask(s);
 const phase=s.moored&&!s.mooringOp&&!S.dockCycle(s)?task?.phase||s.boom?.phase||'':'';
 const state=phase==='secured'&&task?'finished':phase;
 if(seenPortShip!==s){seenPortShip=s;seenPortPhase=''}
 if(seenPortPhase!==state){
  const prev=seenPortPhase;seenPortPhase=state;
  if(state&&!s.rescue&&!s.balance?.loss){
   const calls={deploy:['deploy'],secured:['secured'],finished:['finished'],recover:['boatCall','boatReply'],
    stopped:['boatDone'],running:['mainReady'],blocked:['departHold'],cleared:['departClear'],yard:['yardReady']};
   if(state==='deploy'||state==='recover')boomView();
   if(calls[state]&&(prev||state==='deploy'||state==='finished')&&
      !(state==='stopped'&&prev!=='recover'))transmit(calls[state]);
   if(state==='cleared'&&s.voyage&&!s.rotation&&s.voyage.index===8)plotTo(s.voyage.unit);
   if(prev||state==='deploy')save();
  }
 }
 if(!task||anim)return;
 $('mission').classList.toggle('has-task',!missionExpanded);
 const pct=task.progress===null?'':' · '+Math.floor(task.progress*100)+'%';
 txt('title',task.title);txt('desc',task.desc);txt('msg','');
 txt('distance',task.title+pct);txt('action',task.button);
 $('action').hidden=false;$('action').disabled=!task.enabled;
 $('progress').style.width=(task.progress??1)*100+'%';
 const radio=['secured','running','blocked'].includes(phase);
 $('radioBtn').hidden=!radio;$('radioBtn').disabled=!radio;
 if(radio)txt('radioBtn','VHF ●');
 const line=$('watchLine');
 line.hidden=!missionExpanded;
 txt('watchLine',task.station+' · '+(phase==='deploy'||phase==='recover'?
  'Barreira '+Math.round(100*S.boomFraction(s))+'%':phase==='secured'?'Barreira instalada':'Barreira recolhida'));
 line.onclick=()=>{missionExpanded=false;update()};
}
function action(){
 if(practiceMode!=='dockyard'&&!anim&&S.portTask(s)){portService();return}
 if(s.rescue){rescueInput();return}
 const phase=S.current(s)[3];
 if(!anim&&!s.rescue&&!s.grounded&&(phase==='recoverBag'||phase==='dp'&&s.rotation?.resume&&s.referenceDelivery)){
  const a=S.action(s);
  if(a?.anim)startHoist(a.anim);else{toast(a?.msg||'Verifique a posição.');save();update()}
  return;
 }
 if(phase==='dock'&&!s.grounded&&!s.trial&&!s.balance?.loss&&S.portCall(s)?.cleared===false){portRadio();return}
 if(!anim&&['supplyIn','supplyOut'].includes(phase)){
  handleSupply();return;
 }
 if(anim?.waiting){rigCommand();return}if(campaign&&practiceMode==='rig'&&!anim){togglePractice();return}if(s.balance?.loss||s.trial){casualtyPanel();return}if(s.bankExercise||s.grounded){sounder();return}if(campaign&&['pier','slip'].includes(practiceMode)&&!s.mooringOp){beginMooring(S.startMooring(s,s.moored?'release':'tie',true));return}let active=S.missionOffshore(s);if(!anim&&active&&S.current(s)[3]==='dp'&&!s.clearance[active]){radio(active);return}if(campaign&&(practiceMode==='offshore'||practiceMode==='route')&&active&&S.current(s)[3]==='dp'&&s.clearance[active]){let why=S.reason(s);toast(why||'Posição de treino confirmada · DP estável.');return}if(s.mooringOp){let a=S.mooringCommand(s);if(a.ok&&cam===2)deckFollow=true;toast(a.msg);update();return}if(anim){cancelLift();return;}if(campaign&&practiceMode==='service'&&s.serviceOrder){serviceAction();return}if(campaign&&practiceMode!=='bags'&&!(practiceMode==='freight'&&phase==='take')){if(practiceMode!=='port'){togglePractice();return}if(s.moored){beginMooring(S.startMooring(s,'release',true));return}else if(s.anchor!=='pronto'){s.anchor='pronto';toast('Ferro pronto no exercício.')}else{s.stage=2;beginMooring(S.startMooring(s,'tie',true));return}update();return;}if(practiceMode==='bags'&&S.current(s)[3]==='weigh'){togglePractice();return}if(s.voyage&&campaignAction())return;let pending=S.pendingLift(s);if(pending){if(!pending.ok){toast(pending.msg);return}startHoist(pending.anim);return}
 let a=S.action(s);if(s.mooringOp){beginMooring(a);return}if(a.restart){reset();return}toast(a.msg);save();update()}

function stop(){if(s.dp&&s.dpHandover){toast('Toque em Sair DP para assumir a manobra.');return}S.stop(s);releaseTouches();update();toast(s.dp?'DP mantém a posição com o mangote conectado.':'Propulsores em neutro. A embarcação desacelera por inércia.');}
function setManete(v){if(!S.setThrottle(s,v)){toast(S.propulsionBlock(s)||'Propulsão indisponível.');update();return false}update();return true}
const degrees=h=>String((Math.round(h)+360)%360).padStart(3,'0')+'°';
function togglePractice(mode=false){inspectDepth=false;depthProbe=null;if(s.mooringOp){toast('Aguarde os cabos.');return}if(anim){toast('Aguarde o fim da operação.');return}if(clearView)$('viewToggle').onclick();held={};releaseJoy();thrOpen=false;S.zeroThrusters(s);plannedHeading=null;addingPoint=false;
 if(campaign&&mode!==true&&mode!=='port'&&mode!=='berth'&&mode!=='mooring'&&mode!=='route'){s=campaign;campaign=null;practiceMode='';cam=5;azOpen=false;mapMode=S.localMap(s.x,s.z)?4:0;toast('Viagem retomada. Nenhum progresso perdido.')}
 else{if(!campaign){save();campaign=s;}practiceMode=mode==='port'||mode==='berth'||mode==='mooring'?'port':mode===true?'offshore':mode==='route'?'route':'free';s={...S.fresh(),sky:s.sky,windKnots:s.windKnots,windFrom:s.windFrom,stage:mode===true||mode==='route'?5:practiceMode==='port'?2:13,...(mode==='mooring'?{...S.ports.port,h:S.dockHeading,anchor:'pronto'}:mode==='berth'?{...S.dockLocal(68,8),h:S.dockHeading,anchor:'pronto'}:mode==='port'||mode==='route'?S.portEntry:mode===true?{x:S.unitCenter('a').x-1000,z:S.unitCenter('a').z,h:Math.PI/2}:{x:10400,z:-3000,h:0}),role:campaign.role,plan:campaign.plan};cam=mode==='route'?1:0;azOpen=false;mapMode=mode==='berth'||mode==='mooring'?3:mode==='port'?4:0;if(mode==='berth'||mode==='mooring'){orbit=Math.PI/2-S.dockHeading+.20;pitch=.48;zoom=mode==='mooring'?90:130;}toast(mode==='mooring'?'Treino de cabos no berço.':mode==='berth'?'Treino no cais · manobras e inspeção 3D.':mode==='port'?'Treino Açu T2 · cenário geográfico · abra Carta.':mode===true?'Treino de aproximação · unidade a cerca de 1.000 m. Use VHF.':'Treino livre: use os propulsores na água aberta.');}
 save();update()}
function startSlip(id,inside=false){
 let q=S.slipById(id),start=S.slipStart(id);if(!start){toast('Slip ocupado ou indisponível.');return false}
 if(s.mooringOp||anim){toast('Aguarde concluir a operação.');return false}
 togglePractice('berth');s.stage=13;s.slipId=q.id;s.slipComplete=false;s.anchor='pronto';practiceMode='slip';Object.assign(s,inside?{x:q.x,z:q.z,h:q.h}:start);s.cargo=s.cargo.map(()=>1);
 cam=inside?6:0;orbit=Math.PI/2-S.dockHeading+.35;pitch=.42;zoom=135;mapMode=3;S.stop(s);if(inside)S.dp(s);
 $('map').hidden=true;active('mapToggle',false);save();update();toast(inside?'Inspeção dentro da gaveta · DP de treino, sem cabos.':'Cais autoriza Slip '+q.id+' · atracar por '+(q.side==='BB'?'bombordo':'boreste')+'. Entre de ré.');return true
}
function conventionalBE(){togglePractice('berth');s.berthSide='BE';s.h=S.berthHeading(s);orbit=Math.PI/2-S.dockHeading+.20;update();toast('Ordem do cais · berço convencional por boreste.')}
function portOverview(){if(s.mooringOp||anim){toast('Aguarde concluir a operação.');return}togglePractice('berth');practiceMode='overview';Object.assign(s,S.dockLocal(104,-322),{h:S.dockHeading,stage:13,seconds:3*3600});S.dp(s);cam=0;orbit=Math.PI/2-S.dockHeading+.18;pitch=.36;zoom=globalThis.innerWidth<globalThis.innerHeight?300:177;mapMode=4;$('map').hidden=true;active('mapToggle',false);update();toast('Inspeção aérea do terminal · nove slips e berço convencional.')}
// The yard controls the hull for this sequence. The clock, damage and
// suspended order remain in the same save, including after a page reload.
function yardCamera(s,aspect){
 const F=localFrame([s.x,0,s.z],S.atlas.h),t=s.rotation.repair.elapsed;
 const width=S.clamp(1.12/aspect,1,2.45);
 const close=ramp(t,12,19)-ramp(t,25,32);
 const high=F(46*width,52*width,76*width);
 const detail=F(-4,15,-58-14*width);
 return {eye:interpolate(high,detail,close),look:interpolate(F(0,4,-9),F(0,11,-38),close)};
}
function yardHud(){
 const a=S.dockCycle(s);
 document.body.classList.toggle('in-yard',!!a);
 $('yardPanel').hidden=!a;
 if(!a)return;
 const d=s.rotation.repair;
 txt('yardTitle','ATLAS · '+a.label);
 txt('yardDetail',(d.by||'Avaria')+' · '+d.hours+' h simuladas · '+a.percent+'%');
 $('yardProgress').style.width=a.percent+'%';
}
$('yardSkip').onclick=()=>{
 if(!S.dockCycle(s))return;
 S.action(s);save();update();toast('ATLAS · serviço concluído');
};
function sceneCamera(s,orbit,pitch,zoom,aspect){
 if(followBoat&&workingLaunch(s))return launchCamera(s,aspect);
 if(houseTour===s&&campaign){
  const center={x:s.x+14*Math.sin(s.h),z:s.z+14*Math.cos(s.h)};
  const v=externalCamera(center,orbit,pitch,zoom,Math.max(.8,aspect));
  v.look[1]=10.4;
  return v;
 }
 if(s.moored&&s.boom&&practiceMode!=='dockyard'){
  const center={x:s.x-8.36*Math.sin(s.h),z:s.z-8.36*Math.cos(s.h)};
  return externalCamera(center,orbit,pitch,zoom,aspect);
 }
 if(practiceMode==='visual'&&s.stowage){
  const center={x:s.x-8.36*Math.sin(s.h),z:s.z-8.36*Math.cos(s.h)};
  return externalCamera(center,orbit,pitch,zoom*S.clamp(1.18/aspect,1,1.24),aspect);
 }
 return externalCamera(s,orbit,pitch,zoom,aspect);
}
function inspectPSV(sky='variavel'){
 if(s.mooringOp||anim){toast('Aguarde concluir a operação.');return}
 togglePractice('route');practiceMode='visual';
 Object.assign(s,{stage:13,x:S.unitCenter('a').x-1800,z:S.unitCenter('a').z,h:0,u:4.9,groundVZ:4.9,seconds:11.1*3600,sky});
 let seed=37;
 s.stowage=S.generateService('full',()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)).stowage;
 s.cargo.fill(0);S.setThrottle(s,65);
 cam=0;orbit=-1.02;pitch=.145;zoom=79;
 $('map').hidden=true;active('mapToggle',false);
 if(!clearView)$('viewToggle').onclick();
 update();toast('Treino · 65% avante · toque em Controles para manobrar.');
}
function inspectDeck(night=false,view=2){
 if(s.mooringOp||anim){toast('Aguarde concluir a operação.');return}
 togglePractice(true);practiceMode='visual';s.x=S.unitCenter('a').x-750;s.z=S.unitCenter('a').z;
 s.driftReports.a={x:.15,z:.12,speed:.37,heading:51,elapsed:60};S.reportDrift(s,'a');S.authorize(s,'a',S.entryChecks.offshore.map(()=>true));let p=S.workPoint(s,'a');s.x=p.x;s.z=p.z;s.h=s.approachPlans.a.h;
 s.cargo=s.cargo.map(()=>1);s.seconds=(night?13.5:5.5)*3600;S.dp(s);cam=view;sideYaw=view===9?.67:Math.PI;sidePitch=view===9?-.08:-.12;deckYaw=Math.PI;deckPitch=-.15;deckFollow=false;
 $('map').hidden=true;active('mapToggle',false);update();toast('Inspeção · '+names[view]+' · '+(night?'turno noturno':'luz do dia')+' · campanha intacta.');
}
function portCatalogue(group=S.mapAt(s.x,s.z)===S.macae?'Macaé':'T2'){
 const tabs=['T2','Slips','T1','Macaé'];
 const labels={base:'Cais convencional',supply:'Cais convencional',repair:'Área de reparos',anchors:'Amarração offshore',reels:'Tubos flexíveis',yard:'Apoio e estruturas',fuel:'Combustíveis e líquidos',launch:'Embarcações de apoio',bulk:'Multicargas',oil:'Petróleo',ore:'Minério',imbetiba:'Apoio offshore'};
 let items=group==='Slips'?S.slips.map(q=>'<button data-slip="'+q.id+'" '+(q.occupied?'disabled':'')+'>Slip '+q.id+'<small>'+(q.occupied?'Ocupado':'Entrada de ré · '+q.side)+'</small></button>').join(''):
 S.berths.filter(b=>b.group===group).sort((a,b)=>group==='Macaé'?a.id.localeCompare(b.id):0)
  .map(b=>'<button data-berth="'+b.id+'">'+b.name+'<small>'+labels[b.kind]+'</small></button>').join('');
 popup('Portos e berços','<div class="harbour-tabs">'+tabs.map(t=>'<button data-port="'+t+'" class="'+(t===group?'active':'')+'">'+(t==='Slips'?'9 slips':t)+'</button>').join('')+'</div>'+
  '<p class="harbour-note">'+(group==='T1'?'Píeres de grandes navios · visita e exercício com o PSV.':group==='Slips'?'B-Port · duas pontes rolantes por gaveta.':'Escolha o cais e o bordo da manobra.')+' Posições aproximadas para o jogo.</p>'+
  '<div class="harbour-grid">'+items+'</div>'+
  (group==='T2'||group==='Slips'?'<div class="list"><button id="atlasView">Navship · Dique ATLAS</button><button id="allSlips">Vista geral · B-Port</button><button id="boatsF11">F11 · lanchas de apoio</button></div>':''),'berths');
 $('modalbody').scrollTop=0;
 document.querySelectorAll('[data-port]').forEach(e=>e.onclick=()=>portCatalogue(e.dataset.port));
 document.querySelectorAll('[data-berth]').forEach(e=>e.onclick=()=>pierChoice(e.dataset.berth));
 document.querySelectorAll('[data-slip]').forEach(e=>e.onclick=()=>{close();startSlip(+e.dataset.slip)});
 if($('atlasView'))$('atlasView').onclick=()=>{
  popup('Navship · ATLAS','<p>Treinos de docagem assistida. A viagem em andamento fica salva.</p><div class="list"><button data-yard="avaria">Reparo de avaria</button><button data-yard="empresa">Manutenção · empresa</button><button data-yard="contratante">Manutenção · contratante</button><button data-yard="vista">Ver o dique emerso</button></div>','yard');
  document.querySelectorAll('[data-yard]').forEach(b=>b.onclick=()=>{close();atlasView(b.dataset.yard)});
 };
 if($('allSlips'))$('allSlips').onclick=()=>{close();portOverview()};
 if($('boatsF11'))$('boatsF11').onclick=()=>{close();boatView()};
}
function pierChoice(id){
 const b=S.berthById(id),active=!campaign&&S.current(s)[3]==='dock'&&!s.moored&&!s.mooringOp;
 const assign=active&&(s.rotation?s.berthId===id:b.kind==='supply'||b.legacy);
 const afloat=campaign&&['macae','pier','port','free','overview','atlas'].includes(practiceMode)&&S.dist(s,S.berthTarget(id))<3700&&!s.moored&&!s.mooringOp&&!anim;
 popup(b.name,'<p>Escolha o bordo que ficará junto às defensas. O treino preserva a viagem salva.</p>'+
  (assign||afloat?'<h3>'+(assign?'Usar na viagem atual':'Manobrar da posição atual')+'</h3><div class="harbour-grid"><button data-stay="BB">Bombordo</button><button data-stay="BE">Boreste</button></div>':'')+
  '<h3>Iniciar treino de aproximação</h3><div class="harbour-grid">'+['BB','BE'].map(side=>'<button data-begin="'+side+'">'+(side==='BB'?'Bombordo':'Boreste')+'<small>Proa '+degrees(S.berthTarget(id,side).h*180/Math.PI)+'</small></button>').join('')+'</div>'+
  (id==='bport'?'<button id="betweenShips">Treino entre dois PSVs</button>':'')+
  '<div class="list"><button id="pierVisit">Treino de saída · barreira e VHF</button><button id="pierList">Outros berços</button></div>','berths');
 document.querySelectorAll('[data-begin]').forEach(e=>e.onclick=()=>{close();pierPractice(id,e.dataset.begin)});
 document.querySelectorAll('[data-stay]').forEach(e=>e.onclick=()=>{
  close();s.berthId=id;s.berthSide=e.dataset.stay;delete s.slipId;s.plot=null;
  if(!assign){practiceMode='pier';s.stage=13}
  save();update();toast(b.name+' · '+s.berthSide);
 });
 if($('betweenShips'))$('betweenShips').onclick=()=>{close();pierPractice(id,'BB',false,true)};
 $('pierVisit').onclick=()=>{close();pierPractice(id,'BB',true)};
 $('pierList').onclick=()=>portCatalogue(b.group);
}
function pierPractice(id,side='BB',visit=false,neighbours=false){
 const b=S.berthById(id);
 if(!b||s.mooringOp||anim){toast('Berço indisponível durante a operação.');return}
 togglePractice('berth');practiceMode='pier';
 const {x,z,h}=visit?S.berthTarget(id,side):S.berthStart(id,side);
 Object.assign(s,{x,z,h},
  {stage:13,berthId:id,berthSide:side,anchor:'pronto',moored:visit,mooringLines:Array(4).fill(visit),seconds:3*3600});
 if(neighbours&&id==='bport'&&!visit){
  const t=S.berthTarget(id,side);
  Object.assign(s,S.pierPoint(b,b.pad+16,S.pierFrame(b,t).z),{practiceNeighbours:true});
 }
 if(visit)S.installBoom(s,true);
 S.stop(s);
 if(s.practiceNeighbours){
  S.dp(s);s.u=-s.dpDrive.along;s.w=-s.dpDrive.cross;
  toast('Entre dois PSVs · saia do DP para assumir a manobra.');
 }
 cam=0;orbit=Math.PI/2-b.h+.47;pitch=visit?.33:.51;
 zoom=visit?106:b.kind==='imbetiba'?222:b.kind==='repair'?241:165;
 mapMode=3;missionExpanded=false;$('map').hidden=true;active('mapToggle',false);
 switchCamera(0);save();update();
}
function atlasView(mode){
 if(s.mooringOp||anim)return;
 togglePractice('berth');practiceMode='atlas';
 if(['empresa','contratante','avaria'].includes(mode)){
  practiceMode='dockyard';
  s=S.newRotation({role:11,sky:'calmo'},()=>.35);
  const by=mode==='avaria'?'Avaria':mode==='empresa'?'Empresa':'Contratante';
  s.voyage.index=4;s.stowage=[];
  Object.assign(s,{seconds:3600,anchor:'pronto',damage:mode==='avaria'?36:0,berthId:'bport',berthSide:'BB'});
  if(by!=='Avaria')Object.assign(s.rotation.maintenance,{by,hours:by==='Empresa'?8:12});
  S.requestRepair(s,by);
  Object.assign(s,S.berthTarget('navship','BB'),{moored:true,mooringLines:Array(4).fill(true)});
  s.rotation.repair.phase='work';s.boom={phase:'yard'};S.action(s);cam=0;zoom=100;pitch=.41;update();return;
 }
 Object.assign(s,S.dockLocal(92,464),{h:S.dockHeading,stage:13,seconds:3*3600});
 S.dp(s);cam=0;orbit=Math.PI/2-S.dockHeading-.34;pitch=.46;zoom=globalThis.innerWidth<globalThis.innerHeight?140:109;mapMode=3;
 $('map').hidden=true;active('mapToggle',false);switchCamera(0);update();
 toast('Navship · ATLAS emerso · 127 × 49 m');
}
function boatView(){
 if(s.mooringOp||anim)return;
 togglePractice('route');practiceMode='boats';
 Object.assign(s,{...S.anchorage.interno,h:S.dockHeading,stage:13,anchor:'fundeado',seconds:2*3600});
 S.stop(s);cam=0;orbit=.97;pitch=.38;zoom=175;mapMode=3;
 $('map').hidden=true;active('mapToggle',false);switchCamera(0);update();toast('F11 · lanchas verdes de apoio e transporte junto às margens');
}
function slipMenu(){popup('Gavetas B-Port','<p>Exercício independente. Escolha uma gaveta livre para aproximar e entrar manualmente de ré. A geometria e a ocupação são fictícias.</p><div class="list">'+S.slips.map(q=>'<button data-slot="'+q.id+'" '+(q.occupied?'disabled':'')+'>Slip '+q.id+'<small>'+(q.occupied?'Ocupado · PSV atracado':'Livre · ordem do cais: '+(q.side==='BB'?'bombordo':'boreste'))+'</small></button>').join('')+'</div>','slips');document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{close();startSlip(+b.dataset.slot)})}
function guide(preferRoute=false){let next=refreshRoute(),suggested=next?.lateral?null:plannedHeading;let currentHeading=degrees(s.h*180/Math.PI),courseInput=s.guide&&preferRoute!==true?s.setHeading:suggested??((Math.round(s.h*180/Math.PI)+360)%360);popup('Piloto automático · proa','<div class="item"><div>Proa atual (HDG)<small>COG: '+(S.course(s)===null?'—':degrees(S.course(s)))+'</small></div><strong>'+currentHeading+'</strong></div><p>O piloto mantém apenas a proa informada. A potência permanece manual. A corrente altera a trajetória sobre o fundo; o piloto não retorna à rota nem procura a plataforma.</p><div class="item"><label for="setcourse">Proa desejada (°)</label><input id="setcourse" type="number" min="0" max="359" step="1" inputmode="numeric" value="'+(Math.round(courseInput)%360)+'"></div>'+(suggested!==null?'<p>Rumo traçado na carta: '+degrees(suggested)+'. Confirme ou ajuste manualmente.</p>':'')+'<div class="list"><button id="holdcourse">Engajar piloto de proa</button><button id="autoff">Desengajar / assumir manual</button></div>','pilot');$('holdcourse').onclick=()=>{let v=$('setcourse').value,h=Number(v);if(v===''||!Number.isFinite(h)||h<0||h>=360){toast('Informe uma proa entre 000° e 359°.');return}if(!S.headingHold(s,h)){toast(S.propulsionBlock(s)||'Piloto indisponível.');return}azOpen=false;close();update();toast('Piloto: '+degrees(h)+'. Regule a manete manualmente.')};$('autoff').onclick=()=>{S.cancelAuto(s);close();update();toast('Piloto desligado. Manobra manual.')}}
function visitBridge(aft=false){
 if(s.mooringOp||anim||s.rescue)return;
 switchCamera(aft?6:1);beginWalk(3);
 Object.assign(walker,{x:-2.78,z:(aft?16.82:13.94)+bridgeOffset,yaw:aft?Math.PI-.54:.54,pitch:-.13});
 walkHud();update();
}
function cameraMenu(){popup('Câmeras','<p>Selecione A pé para caminhar. Arraste para olhar, use o controle circular ou WASD para andar. Use Planta para localizar as escadas do casario e as duas saídas da praça de máquinas. No passadiço, contorne pela frente para ir à outra asa. A câmera externa acompanha a posição. Arraste a cena para mudar o ângulo. No passadiço, arraste para olhar ao redor. Use A pé para explorar corredores e convés. Toque no monitor ou em Telas para ampliar uma leitura. Use Janela para ver a manobra sem a bancada. As estações de vante e ré comandam a mesma embarcação.</p><div class="list">'+[1,6,0,11,10].map(i=>'<button data-camera="'+i+'" class="'+(cam===i?'active':'')+'">'+names[i]+'</button>').join('')+'<button data-tour="vante">Passadiço · visão de vante</button><button data-tour="re">Passadiço · visão de ré</button></div>','camera');
 document.querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>{close();visitBridge(b.dataset.tour==='re')});
 document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>{switchCamera(+b.dataset.camera);close()})}
function crewList(){
 const section=(key,title)=>{
  const members=S.roster.filter(m=>m.watch===key);
  return '<section class="watch-group" id="watch'+(key||'Other')+'"><h3>'+title+'</h3>'+
   members.map(m=>'<div>'+m.name+'<small id="duty'+S.roster.indexOf(m)+'"></small></div>').join('')+'</section>';
 };
 popup((s.rotation?'Equipe '+s.rotation.teamNumber:'Tripulação')+' · '+S.crewSize+' a bordo','<div id="watchSummary"></div><div class="watch-list">'+
  section('A','Turma A · 00h–12h')+section('B','Turma B · 12h–00h')+
  section(undefined,'Demais funções a bordo')+'</div><p>Rendição diária a cada 12 horas. A troca de toda a tripulação é feita pela lancha no F11.</p>'+
  (s.voyage?.crewChange?'<div class="item">Última troca · '+s.voyage.crewChange.embarked+' embarcaram e '+s.voyage.crewChange.disembarked+' desembarcaram.</div>':''),'crew');
 updateWatch();
}
function updateWatch(){
 for(const m of S.crewRoutine(s))if($('duty'+m.id)){
  const person=s.rotation?.team[m.id];
  txt('duty'+m.id,(person?person.full+' · ':'')+(m.station==='pilot'?'Você · ':'')+m.task+' · '+m.place);
 }
 const key=S.dutyWatch(s);
 txt('watchSummary',(S.roughWeather(s)&&!s.mooringOp?'Rondas externas suspensas · ':'')+'Turma '+key+' de serviço · rendição às '+(key==='A'?'12h':'00h'));
 for(const t of ['A','B'])$('watch'+t)?.classList.toggle('on-watch',key===t);
}
function startTrial(kind){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 if($('modal').open)close();
 togglePractice('route');
 const p=S.unitCenter('a'),hit=kind==='colisao'||kind==='naufragio';
 practiceMode='stability';
 Object.assign(s,{trial:kind,x:p.x-(hit?121:1600),z:p.z,h:hit?Math.PI/2:0,
  seconds:4*3600,sky:kind==='temporal'?'temporal':'calmo',windFrom:90,stage:13,anchor:'peado'});
 if(hit){
  s.u=7.4;S.setThrottle(s,100);
  if(kind==='naufragio'){
   for(let j=0;j<650&&(s.balance?.tons||0)<1030;j++)S.step(s,.2);
   lastCollision=s.collisionCount;
  }
 }
 else S.arrangeTrial(s,'BB');
 cam=0;orbit=hit?-.48:.21;pitch=hit?.38:.31;zoom=hit?108:82;
 $('map').hidden=true;active('mapToggle',false);update();
 toast(kind==='naufragio'?'Treino avançado · alagamento na proa':hit?'Treino de colisão · P-25':'Treino de estiva · seis contêineres de 30 t');
}
function angleLabel(b){
 const n=(b?.heel||0)*180/Math.PI;
 return Math.abs(n)<.5?'0°':Math.round(Math.abs(n))+'° '+(n>0?'BE':'BB');
}
function stabilityHUD(){
 const b=s.balance,loss=b?.loss,hit=b?.breaches.at(-1),leak=b?.breaches.some(q=>q.area&&!q.patched);
 const training=!!s.trial&&cam!==10||!!loss;
 const show=training||leak||b?.tons>1||cam!==10&&Math.abs(b?.heel)>.36;
 document.body.classList.toggle('balance-view',training);
 document.body.classList.toggle('vessel-lost',!!loss);
 $('heelPanel').hidden=!show;
 if(!show)return;
 $('heelPanel').classList.toggle('training',training);
 txt('heelAngle',angleLabel(b));
 $('heelAngle').classList.toggle('warn',!!loss||!!leak||Math.abs(b?.heel)>.32);
 $('heelNeedle').style.left=(50+S.clamp((b?.heel||0)*55,-49,49))+'%';
 txt('heelStatus',loss?loss==='emborcamento'?'Emborcou':'Naufrágio':hit?Math.round(b.tons)+' t de água':s.trial==='colisao'?'Aproximação':s.arrangement==='centro'?'Carga distribuída':s.arrangement?'180 t a '+s.arrangement:'Banda');
 txt('heelMore',loss?'Resumo':'Avarias');
 const w=seaWeather(s);
 txt('heelText',hit?S.holds[hit.room][2]+' · '+(loss?'Perda da embarcação':leak?'Alagando':b.bilge?'Esgotando':'Sem entrada de água'):w.knots+' nós · ondas '+metres(w.height)+' · '+(s.trial==='colisao'?'P-25':'estiva simulada'));
 for(const id of ['loadBB','loadEven','loadBE'])$(id).hidden=!!loss||!s.arrangement;
 for(const [id,side] of [['loadBB','BB'],['loadEven','centro'],['loadBE','BE']])active(id,s.arrangement===side);
 $('floodStop').hidden=!leak||!!loss;
 $('trialAgain').hidden=!s.trial||!loss;
 $('trialExit').hidden=!s.trial;
}
function casualtyPanel(){
 const b=s.balance,h=b?.breaches.at(-1);
 const row=(label,val)=>'<div class="item"><span>'+label+'</span><b>'+val+'</b></div>';
 let html='<button id="heelCCM" class="primary">CCM · Tanques e lastro</button><p>Modelo experimental do jogo. Sem validade para manobras ou cálculos de estabilidade a bordo.</p>';
 if(b){
  html+=row('Banda calculada',angleLabel(b))+row('Água embarcada',Math.round(b.tons)+' t')+row('Momento transversal',Math.round(b.moment)+' t·m');
  if(h)html+=row('Último impacto',S.holds[h.room][2]+' · '+(h.side<0?'BB':h.side>0?'BE':h.z>0?'Proa':'Popa'))+row('Velocidade de impacto',(h.speed*1.94384).toFixed(1)+' nós');
  for(let i=0;i<S.holds.length;i++)if(b.water[i]>.1||b.breaches.some(h=>h.room===i)){
   const open=b.breaches.some(h=>h.room===i&&!h.patched&&h.area);
   html+=row(S.holds[i][2],Math.round(b.water[i])+' t'+(open?' · aberta':''));
  }
  if(!b.loss&&b.breaches.some(q=>q.area&&!q.patched))html+='<button class="primary" id="controlFlood">Conter a avaria e esgotar</button>';

  if(!s.rescue&&(b.tons>=450||Math.abs(b.heel)>.65))html+='<button id="evacNow">Comandante · ordenar abandono</button>';
  if(b.loss&&!s.trial&&!s.rescue)html+='<button class="primary" id="restoreShip">Repor navio e manter missão</button>';
 }
 if(s.rotation&&!s.rescue&&!s.rotation.repair){
  const m=s.rotation.maintenance;
  html+='<h3>Navship · ATLAS</h3><p>Solicite o desvio em trânsito ou ao encerrar a ordem no cais. Contenha qualquer entrada de água e esgote os porões antes da docagem.</p>';
  if(s.damage||b?.breaches.length)html+='<button class="primary" id="atlasRepair">Pedir reparo de avaria</button>';
  if(m?.intro||S.maintenanceDue(s)){
   html+='<p>Manutenção · '+m.by+' · '+S.shipDate(s,m.at)+' · '+m.hours+' h simuladas. Chamada ao encerrar a ordem no cais.</p>';
   if(m.intro&&!S.maintenanceDue(s))html+='<button id="atlasPrevent">Antecipar manutenção</button>';
  }else html+='<p>Sem chamada de manutenção. Em caso de avaria, o reparo pode ser solicitado fora da programação.</p>';
 }
 html+='<h3>Treinos independentes</h3><p>Compare as mesmas seis cargas entre os bordos. A troca de posição é instantânea no treino. No cenário de colisão, observe a entrada de água ou interrompa a avaria simulada.</p><div class="list"><button id="trialCarga">Estiva · mar calmo</button><button id="trialStorm">Estiva · temporal de través</button><button id="trialHit">Colisão e alagamento · P-25</button></div>';
 popup('Estabilidade e avarias',html,'stability');$('heelCCM').onclick=ccmPanel;
 for(const [id,k] of [['trialCarga','carga'],['trialStorm','temporal'],['trialHit','colisao']])if($(id))$(id).onclick=()=>startTrial(k);
 if($('atlasPrevent'))$('atlasPrevent').onclick=()=>{
  close();
  if(S.requestRepair(s,s.rotation.maintenance.by)){
   if(!s.moored)plotTo('port');save();update();toast('Manutenção autorizada · Navship');
  }else toast('Solicite em trânsito ou ao encerrar a ordem com a avaria contida.');
 };
 if($('atlasRepair'))$('atlasRepair').onclick=()=>{close();if(S.requestRepair(s)){if(!s.moored)plotTo('port');toast('Apoio · reparo autorizado na Navship.');save();update()}else toast('Contenha a avaria e solicite em trânsito ou ao encerrar a ordem.')};
 if($('evacNow'))$('evacNow').onclick=()=>{close();S.abandon(s);update();save()};
 if($('controlFlood'))$('controlFlood').onclick=()=>{close();contain()};
 if($('restoreShip'))$('restoreShip').onclick=()=>{
  close();s.engines=b.previousEngines||[true,true];delete s.balance;s.damage=0;s.contact=false;
  S.stop(s);save();update();toast('Reinício simulado · missão mantida.');
 };
}
function contain(){
 if(S.damageControl(s)){playCue('door');toast('Avaria contida · esgotamento simulado.');save();update()}
}
$('floodStop').onclick=contain;$('heelMore').onclick=casualtyPanel;
$('trialExit').onclick=()=>{togglePractice();update()};
$('trialAgain').onclick=()=>startTrial(s.trial);
for(const [id,side] of [['loadBB','BB'],['loadEven','centro'],['loadBE','BE']])$(id).onclick=()=>{
 if(S.arrangeTrial(s,side)){playCue('latch');update()}
};
function onboard(){popup('A bordo','<div class="list"><button class="primary" id="menuCampaign">Embarque · 28 dias</button><button id="menuRig">Treino · gato e eslinga</button><button id="menuPorts">Portos e berços · Açu e Macaé</button><button id="menuSound">Som a bordo · volumes</button><button id="menuCCM">CCM · Tanques e lastro</button><button id="menuStability">Estabilidade e avarias</button><button id="menuCrew">Tripulação · '+S.crewSize+' a bordo<small id="watchMenu">Turma '+S.dutyWatch(s)+' de serviço</small></button><button id="menuSonar">Sonda, calado e maré</button><button id="menuManifest">Manifesto de cargas</button><button id="menuService">Ordens de serviço variadas</button><button id="menuRole">Posto: '+S.roles[s.role][0]+'</button><button id="menuCareer">Carreira · '+s.xp+' XP</button><button id="menuAnchor">Ferro: '+s.anchor+'</button><button id="menuEngine">Máquinas '+s.engines.filter(Boolean).length+'/2</button><button id="menuTime">Tempo ×'+s.factor+'</button><button id="menuSettings">Configurações</button></div>','onboard');$('menuCampaign').onclick=campaignMenu;$('menuRig').onclick=()=>{
 popup('Marinheiro de convés','<p>Acompanhe o gato. Toque no comando quando a argola estiver ao alcance. A equipe da plataforma cuida da outra ponta.</p><div class="list"><button id="rigOut">Engatar · P-25</button><button id="rigIn">Desengatar · P-54</button></div>');
 $('rigOut').onclick=()=>{close();rigPractice(false)};
 $('rigIn').onclick=()=>{close();rigPractice(true,'d')};
 };$('menuCCM').onclick=ccmPanel;$('menuPorts').onclick=()=>portCatalogue();$('menuSound').onclick=soundMenu;if($('menuStability'))$('menuStability').onclick=casualtyPanel;$('menuCrew').onclick=crewList;$('menuSonar').onclick=sounder;$('menuManifest').onclick=manifest;$('menuService').onclick=serviceMenu;$('menuRole').onclick=roles;$('menuCareer').onclick=career;$('menuAnchor').onclick=anchor;$('menuEngine').onclick=engine;$('menuTime').onclick=timeMenu;$('menuSettings').onclick=settings}
function formatDuration(sec){let secs=Math.max(1,Math.round(sec));if(secs<60)return secs+' s';let min=Math.floor(secs/60),rest=secs%60;if(min<60)return min+' min'+(rest?' '+rest+' s':'');let h=Math.floor(min/60);return h+' h'+(min%60?' '+min%60+' min':'')}
function setTime(f){
 if(!S.timeScales.includes(f))return;
 S.selectTime(s,f);save();update();
 const actual=S.timeFactor(s,held),service=S.serviceFactor(s,held);
 toast(service>actual?(s.dp?'Relógio ×':'Serviço ×')+service+' · manobra ×1':actual<f?'Limite de manobra · ×'+actual:actual===1?'Tempo real':'Tempo ×'+actual);
}
function timeMenu(){
 const limit=S.clockMaximum(s);
 const waiting=s.dp||s.moored||s.anchor==='fundeado';
 const options=S.timeScales.map(f=>'<button data-time="'+f+'" '+(f>limit?'disabled ':'')+'class="'+(s.factor===f?'active':'')+'"><strong>'+(f===1?'×1 · Real':'×'+f)+'</strong><small>'+(waiting?'1 h em '+formatDuration(3600/f):'10 MN a 16 nós · '+formatDuration(2250/f))+'</small></button>').join('');
 popup('Velocidade do tempo','<div class="item"><span id="timeStatus"></span><strong id="timeReading"></strong></div><div class="time-grid">'+options+'</div><p>Na aproximação o relógio reduz para ×20 a 3 MN, ×5 a 2 MN e ×3 a 1 MN ou nos canais. A 1.000 m da plataforma ou 200 m do berço ou fundeio, volta a ×1. Você pode acelerar de novo aqui. Uma nova faixa de aproximação volta a reduzir o tempo.</p><p>Em DP, amarrado ou fundeado, o relógio pode avançar até ×1800. A manobra continua em tempo real. O tempo variável acompanha o relógio. Vento fixo e temporal selecionado permanecem até mudar o modo.</p>','time');
 for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>{setTime(+b.dataset.time);close()};
 refreshTimeMenu();
}
function refreshTimeMenu(){
 if(modalMode!=='time'||!$('timeStatus'))return;
 const limit=S.clockMaximum(s),nav=S.timeFactor(s,held),service=S.serviceFactor(s,held);
 txt('timeStatus',s.dp?'DP · relógio ×'+service+' · '+seaWeather(s).knots+' nós':'Navegação ×'+nav+(service>nav?' · serviço ×'+service:s.timeOverride?' · manual':limit<1800?' · limite ×'+limit:''));
 txt('timeReading',$('clock').textContent);
 for(const b of document.querySelectorAll('[data-time]')){
  b.disabled=+b.dataset.time>limit;
  b.classList.toggle('active',+b.dataset.time===s.factor);
 }
}

function dp(){releaseTouches();let ok=S.dp(s);if(ok)save();toast(!ok?'DP indisponível: confira máquinas, ferro e amarração.':s.dp?'DP de jogo ativado.':'DP desligado.');update()}
function roles(){popup('Escolher função a bordo','<p>Troque de posto e execute ordens específicas. A carreira virtual é compartilhada nesta alpha.</p><div class="list">'+S.roles.map((a,i)=>'<button data-role="'+i+'" class="'+(i===s.role?'active':'')+'">'+a[0]+'<small>'+a[1]+' · '+a[2]+'</small></button>').join('')+'</div>','roles');document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{if(s.mooringOp){toast('Aguarde concluir os cabos antes de trocar de posto.');return}if(s.task){toast('Conclua a tarefa antes de trocar de função.');return}s.role=+b.dataset.role;cargoViews.delete(s);cam=S.roles[s.role][1]==='Convés'?2:S.roles[s.role][1]==='Máquinas'?4:1;deckFollow=!!anim&&cam===2;if(anim)anim.eyes=!!(deckFollow&&anim.routes);walkHud();close();save();update();toast('Posto: '+S.roles[s.role][0])})}
function manifest(){if(s.voyage){voyageManifest();return}if(s.serviceOrder){serviceManifest();return}popup('Manifesto · OS 001','<p>Origem: Porto do Açu · 60 t de carga seca. Destinos em sequência: P-25 e P-31 (manifesto fictício).</p>'+S.cargo.map((c,i)=>'<div class="item"><div>'+c[0]+'<small>'+S.ports[c[1]].name+' · '+c[2]+' t</small></div><strong>'+['No porto','A bordo','Entregue'][s.cargo[i]]+'</strong></div>').join('')+parcelText(s.bulk||S.parcel('diesel','bport','b'))+'<p style="margin-top:12px">Manifesto fictício de jogo.</p>','manifest')}
function engine(){popup('Disponibilidade de máquinas','<button id="openCCM" class="primary">CCM · Tanques e lastro</button><p>Uma falha simulada reduz a propulsão, desativa DP e interrompe a transferência.</p>'+s.engines.map((a,i)=>'<div class="item"><div>Propulsor '+(i?'boreste':'bombordo')+'<small>'+(a?(S.mainRunning(s,i)?'Em funcionamento':'Parado no cais'):'Avaria simulada')+'</small></div><button data-engine="'+i+'">'+(a?'Simular falha':'Restabelecer')+'</button></div>').join('')+s.thrusterAvailable.map((a,i)=>'<div class="item"><div>'+(i?'Stern Thruster · popa':'Bow Thruster · proa')+'<small>'+(a?'Disponível':'Avaria simulada')+'</small></div><button data-thr-failure="'+i+'">'+(a?'Simular falha':'Restabelecer')+'</button></div>').join('')+'<p class="warning" style="margin-top:12px">Modelo de jogo, não lógica de instalação real.</p>','engine');$('openCCM').onclick=ccmPanel;document.querySelectorAll('[data-engine]').forEach(b=>b.onclick=()=>{S.failure(s,+b.dataset.engine);save();engine();update()});document.querySelectorAll('[data-thr-failure]').forEach(b=>b.onclick=()=>{S.thrusterFailure(s,+b.dataset.thrFailure);save();engine();update()})}
function anchor(){
 const here=Object.values(S.anchorage).find(a=>S.inZone(s,a.id));
 popup('Ferro e fundeio','<p>'+s.anchor.toUpperCase()+' · '+(here?here.name:S.localMap(s.x,s.z)?'Fora de área marcada':'Águas abertas')+'</p><div class="list">'+(s.anchor==='fundeado'?'<button class="primary" id="replayDrop">Rever cena do fundeio</button>':'')+'<button data-anchor="pronto">'+(s.anchor==='fundeado'?'Suspender ferro e deixar pronto':'Deixar ferro pronto a largar')+'</button><button data-anchor="fundeado">Largar ferro</button><button data-anchor="peado">Recolher e pear o ferro</button></div><p id="anchorWhy">No cenário local, use as áreas verdes da carta. Velocidade máxima de jogo de 0,5 m/s.</p>','anchor');
 if($('replayDrop'))$('replayDrop').onclick=()=>{close();watchDrop();playCue('drop')};
 document.querySelectorAll('[data-anchor]').forEach(b=>b.onclick=()=>{const was=s.anchor;const a=S.setAnchor(s,b.dataset.anchor);if(!a.ok){txt('anchorWhy',a.msg);return}close();toast(a.msg);save();if(s.anchor==='fundeado'&&was!==s.anchor)watchDrop();update()})
}
function career(){let role=S.roles[s.role],task=s.task,level=s.xp>=600?'Veterano':s.xp>=300?'Avançado':s.xp>=100?'Operacional':'Em formação';popup('Carreira marítima virtual','<div class="item"><div>'+role[0]+'<small>'+level+' · '+s.tasks+' ordens · '+(s.sea/86400).toFixed(2)+' dias simulados</small></div><strong>'+s.xp+' XP</strong></div><p style="margin-top:12px">Experiência virtual, sem valor de certificação ou tempo de embarque real.</p>'+(task?'<h3>'+task.name+'</h3><p>'+ (task.ready?'Serviço concluído, registre os pontos.':S.jobSuspended(s)?'Serviço suspenso enquanto o convés estiver fechado.':task.name===S.roles[1][4]?'Receba a ponta do guindaste, amarre e conecte o mangote ao manifold.':task.name===S.roles[1][2]?'Em uma entrega, pegue a argola, engate o gato e conclua o içamento no convés.':'Serviço em andamento. O relógio simulado avança a tarefa.')+'</p><div class="bar" id="taskprogress"><i style="width:'+task.progress*100+'%"></i></div><button id="taskFinish" class="primary" '+(task.ready?'':'disabled')+'>Registrar serviço +25 XP</button>':'<div class="list">'+role.slice(2).map((t,i)=>'<button data-task="'+i+'">'+t+'<small>'+(t===S.roles[1][4]?'Conexão no manifold':t===S.roles[1][2]?'Içamento manual':'90 segundos simulados')+' · +25 XP</small></button>').join('')+'</div>'),'career');document.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>{if(!S.task(s,+b.dataset.task)){toast('Serviço suspenso pelo tempo · escolha uma tarefa interna.');return}save();career();toast(s.task.name===S.roles[1][4]?'Aguarde uma operação com mangote.':s.task.name===S.roles[1][2]?'Ordem iniciada · complete o engate numa entrega.':'Ordem iniciada. Acelere o tempo se desejar.')});if($('taskFinish'))$('taskFinish').onclick=()=>{if(S.finishTask(s)){save();career();update();toast('Serviço registrado · +25 XP')}}}
function streamInfo(){
 const flow=S.currentVector(s),stream=S.tidalStream(s),speed=Math.hypot(flow.x,flow.z)*1.94384;
 const phase=!stream?'Corrente':s.tideFixed!=null?'Maré fixa':Math.abs(stream.phase)<.05?'Estofa':stream.phase>0?'Enchente':'Vazante';
 const along=flow.x*Math.sin(s.h)+flow.z*Math.cos(s.h);
 const side=flow.x*Math.cos(s.h)-flow.z*Math.sin(s.h);
 return phase+' · corrente '+speed.toFixed(1)+' nós'+(speed<.05?'':' para '+degrees(Math.atan2(flow.x,flow.z)*180/Math.PI))+
  ' · '+(Math.abs(along)*1.94384).toFixed(1)+' nós '+(along<0?'contra':'a favor')+
  ' · '+(Math.abs(side)*1.94384).toFixed(1)+' nós para '+(side<0?'BB':'BE')+
  ' · fluxo longitudinal no leme '+(S.hullFlow(s).inflow*1.94384).toFixed(1)+' nós, sem o jato do hélice.';
}
function tideTrial(ebb){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 togglePractice('port');practiceMode='tide';
 const [a,b]=S.fairways[3].path,h=Math.atan2(b.x-a.x,b.z-a.z);
 Object.assign(s,{stage:13,x:(a.x+b.x)/2,z:(a.z+b.z)/2,h,seconds:11178*(ebb?3:1),
  sky:'manual',windKnots:0,windFrom:0,tideFixed:null,rough:false});
 // Compare at equal initial speed over ground. The required shaft power differs.
 const v=S.currentVector(s);
 s.u=6/1.94384-v.x*Math.sin(h)-v.z*Math.cos(h);
 s.groundVX=s.u*Math.sin(h)+v.x;s.groundVZ=s.u*Math.cos(h)+v.z;
 S.setThrottle(s,100*s.u/8.3);
 cam=0;orbit=-h-.32;pitch=.26;zoom=103;
 $('map').hidden=true;active('mapToggle',false);
 update();toast('Açu · '+(ebb?'vazante':'enchente')+' · 6 nós no fundo · '+(s.u*1.94384).toFixed(1)+' nós na água');
}
function seaInfo(){
 const w=seaWeather(s);
 return 'Vento de '+degrees(w.from)+' · '+w.knots+' nós · ondas de '+metres(w.height)+
  (w.exposure<.55?' em águas abrigadas.':'.')+' Altura estimada para o jogo. ' +streamInfo();
}
function seaSettings(){
 const w=seaWeather(s);
 const options=(values,v,unit)=>values.map(n=>'<option value="'+n+'" '+(n===v?'selected':'')+'>'+unit(n)+'</option>').join('');
 const bearings=[0,45,60,90,135,180,225,270,315];
 return '<div class="item"><label for="windFrom">Vento e ondas de</label><select id="windFrom">'+options(bearings,w.from,degrees)+'</select></div>'+
  '<div class="item"><label for="windKnots">Fixar vento</label><select id="windKnots"><option value="" '+(s.sky!=='manual'?'selected':'')+'>Conforme o tempo</option>'+
  options(Array.from({length:11},(_,i)=>5*i),s.sky==='manual'?w.knots:-1,n=>n+' nós')+'</select></div>'+
  '<p id="skyInfo">'+seaInfo()+'</p><button id="dpWeather">Treino de DP · vento e corrente</button><button id="nightMacae">Macaé à noite</button><button id="nightAcu">Açu à noite</button><button id="anchorDemo">Cena de fundeio · F11</button><button id="groundDemo">Inspecionar encalhe</button><button id="seaTrial">Treino · mar de proa a 30 nós</button>'+
  '<h3>Treino de leme · Açu</h3><p>Entre no canal a 6 nós sobre o fundo, sem vento. Compare a mesma ordem de leme com a corrente a favor e contra. Maré simulada.</p>'+
  '<div class="list"><button id="floodTrial">Enchente · a favor</button><button id="ebbTrial">Vazante · contra</button></div>';
}
function bindSeaSettings(){
 const apply=()=>{
  $('sky').value=s.sky||'variavel';
  $('windKnots').value=s.sky==='manual'?String(seaWeather(s).knots):'';
  txt('skyInfo',seaInfo());save();update();
 };
 $('sky').onchange=e=>{s.sky=e.target.value;apply()};
 $('windFrom').onchange=e=>{s.windFrom=Number(e.target.value);apply()};
 $('windKnots').onchange=e=>{
  if(e.target.value==='')s.sky='variavel';
  else{s.sky='manual';s.windKnots=Number(e.target.value)}
  apply();
 };
 $('floodTrial').onclick=()=>{close();tideTrial(false)};
 $('ebbTrial').onclick=()=>{close();tideTrial(true)};
 $('dpWeather').onclick=dpTestMenu;
 $('nightMacae').onclick=()=>{close();afterDark('macae')};
 $('nightAcu').onclick=()=>{close();afterDark('acu')};
 $('anchorDemo').onclick=()=>{close();divePractice('anchor')};
 $('groundDemo').onclick=()=>{close();divePractice('bank')};
 $('seaTrial').onclick=()=>{close();seaTrial(30,0)};
}
function seaTrial(knots,from){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 inspectPSV('manual');
 Object.assign(s,{windKnots:knots,windFrom:from,seconds:4*3600});
 orbit=-.96;pitch=.18;zoom=89;
 if(clearView)$('viewToggle').onclick();
 update();toast('Treino · '+knots+' nós de '+degrees(from)+' · ondas de '+metres(seaWeather(s).height));
}
function settings(){popup('Configurações · Alpha 0.9.36','<p>Simulador 3D original e local. Sem pagamentos reais ou cadastro.</p><button id="audioSettings">Som a bordo · volumes</button><div class="item"><label for="gfx">Qualidade gráfica</label><select id="gfx">'+[["auto","Automática"],["economy","Econômica"],["balanced","Equilibrada"],["high","Alta"]].map(([mode,label])=>'<option value="'+mode+'" '+(quality===mode?'selected':'')+'>'+label+'</option>').join('')+'</select></div><div class="item"><label for="sky">Tempo e mar</label><select id="sky">'+Object.entries(skyModes).map(([mode,label])=>'<option value="'+mode+'" '+((s.sky||'variavel')===mode?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+seaSettings()+'<div class="item"><label for="factor">Tempo</label><select id="factor">'+S.timeScales.map(x=>'<option value="'+x+'" '+(x>S.clockLimit(s)?'disabled ':'')+(x===s.factor?'selected':'')+'>×'+x+'</option>').join('')+'</select></div><div class="item"><label for="plan">Plano de demonstração</label><select id="plan"><option value="free" '+(s.plan==='free'?'selected':'')+'>Gratuito</option><option value="pro" '+(s.plan==='pro'?'selected':'')+'>Pro teste</option></select></div><div class="item"><label for="weather">Corrente</label><select id="weather" '+(s.plan==='free'?'disabled':'')+'><option value="normal" '+(!s.rough?'selected':'')+'>Normal</option><option value="rough" '+(s.rough?'selected':'')+'>Corrente forte</option></select></div><p>Gratuito: campanha completa. Pro teste: corrente forte e exercício independente de avaria.</p><div class="list"><button id="free">'+(campaign?'Voltar à viagem':'Treino de manobra (sem afetar a viagem)')+'</button><button id="portPractice">Treinar entrada do Porto do Açu T2</button><button id="berthPractice">Treinar atracação no Açu (junto ao cais)</button><button id="berthBoreste">Treinar berço convencional · boreste</button><button id="pierPractice">Portos e berços · Açu e Macaé</button><button id="slipPractice">Treinar entrada em gaveta (Slip)</button><button id="portOverview">Vista aérea do terminal B-Port</button><button id="inspectPSV">PSV em navegação · entardecer</button><button id="deckDay">Inspecionar convés · dia</button><button id="deckNight">Inspecionar convés · noite</button><button id="plantPractice">Conhecer a praça de máquinas</button><button id="walkPractice">Explorar a embarcação a pé</button><button id="sideNight">Inspecionar corredor BE · noite</button><button id="rescueNight">Inspecionar salvatagem · noite</button><button id="approachPractice">Treinar aproximação offshore</button><button id="failure" '+(s.plan==='free'?'disabled':'')+'>Exercício Pro: perda de propulsor</button><button id="restart">Nova viagem (mantém XP)</button><button id="save">Salvar e continuar</button><button id="anchorMenu">Ferro e fundeio</button><button id="engineMenu">Praça de máquinas</button><button id="onboardMenu">A bordo / manifesto</button></div><p style="margin-top:12px">Teclado: W/S propulsão, A/D guinada, Q/E lateral, espaço neutro, C câmera. Arraste o cenário para orbitar. Não é treinamento homologado ou carta náutica.</p>','settings');$('audioSettings').onclick=soundMenu;$('gfx').onchange=e=>{setGraphics(e.target.value);toast('Qualidade gráfica ajustada.')};$('inspectPSV').onclick=()=>{close();inspectPSV(s.sky)};$('deckDay').onclick=()=>{close();inspectDeck(false)};$('deckNight').onclick=()=>{close();inspectDeck(true)};$('plantPractice').onclick=()=>{close();inspectDeck(false);beginWalk(-1)};$('walkPractice').onclick=()=>{close();inspectDeck(false);beginWalk(0)};$('sideNight').onclick=()=>{close();inspectDeck(true,8)};$('rescueNight').onclick=()=>{close();inspectDeck(true,9)};$('factor').onchange=e=>setTime(+e.target.value);$('plan').onchange=e=>{s.plan=e.target.value;if(s.plan==='free')s.rough=false;save();settings()};$('weather').onchange=e=>{s.rough=e.target.value==='rough';save()};bindSeaSettings();$('restart').onclick=()=>{close();reset()};$('free').onclick=()=>{close();togglePractice()};$('berthBoreste').onclick=()=>{close();conventionalBE()};$('pierPractice').onclick=()=>portCatalogue();$('slipPractice').onclick=slipMenu;$('portOverview').onclick=()=>{close();portOverview()};$('approachPractice').onclick=()=>{close();togglePractice(true)};$('portPractice').onclick=()=>{close();togglePractice('port')};$('berthPractice').onclick=()=>{close();togglePractice('berth')};$('failure').onclick=()=>{if(s.hose||anim||s.mooringOp){toast('Finalize a operação primeiro.');return}togglePractice(true);s.stage=5;s.x=S.ports.a.x-130;s.z=S.ports.a.z-200;s.h=0;s.u=s.w=s.throttle=0;s.moored=s.dp=s.guide=false;s.anchor='peado';s.engines=[true,true];S.failure(s,1);close();save();update();toast('Avaria de boreste simulada.')};$('save').onclick=()=>{save();close();toast('Progresso salvo neste aparelho.')};$('anchorMenu').onclick=anchor;$('engineMenu').onclick=engine;$('onboardMenu').onclick=onboard}
$('action').onclick=()=>{
 if(!campaign&&!s.mooringOp&&!s.moored&&!s.grounded&&S.portCall(s)?.cleared!==false&&S.current(s)[3]==='dock'&&s.anchor!=='pronto'&&!missionExpanded){anchor();return}
 action();
};
// Keep long touches on the helm with the game. Text fields retain native editing.
for(const type of ['contextmenu','selectstart'])document.addEventListener(type,e=>{
 if(e.target.closest?.('input:not([type=range]),textarea,[contenteditable=true]'))return;
 if(e.target.closest?.('button,#controls,#mission,#hud,#walkPanel,#rigPanel,#scene,header,#stationKeys,#azpanel,#rolebar,#map'))e.preventDefault();
});
$('manifest').onclick=manifest;$('role').onclick=roles;$('career').onclick=career;$('engine').onclick=engine;$('anchor').onclick=anchor;$('menu').onclick=onboard;$('stop').onclick=stop;$('dp').onclick=dp;$('guide').onclick=guide;$('camera').onclick=cameraMenu;$('time').onclick=timeMenu;$('timeTop').onclick=timeMenu;$('viewCrew').onclick=onboard;
const manete=$('throttle');let manetePointer=null;
function throttleInput(e){if(!setManete(Number(e.target.value)))e.target.value=s.throttle}
manete.oninput=throttleInput;manete.onchange=throttleInput;
function dragManete(e){let b=manete.getBoundingClientRect();if(!b.height)return;let inset=Math.min(8,b.height/8),p=S.clamp((e.clientY-b.top-inset)/(b.height-2*inset),0,1),v=Math.round((100-200*p)/5)*5;manete.value=v;setManete(v)}
manete.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;if(S.propulsionBlock(s)){toast(S.propulsionBlock(s));return;}e.preventDefault();manetePointer=e.pointerId;try{manete.setPointerCapture(e.pointerId)}catch{}dragManete(e)});
manete.addEventListener('pointermove',e=>{if(manetePointer===e.pointerId){e.preventDefault();dragManete(e)}});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])manete.addEventListener(ev,e=>{if(manetePointer===e.pointerId){manetePointer=null;manete.value=s.throttle}});
$('rev').onclick=()=>setManete(s.throttle>=0?-25:Math.max(-100,s.throttle-15));$('fwd').onclick=()=>setManete(s.throttle<=0?25:Math.min(100,s.throttle+15));
$('mapToggle').onclick=()=>{inspectDepth=false;depthProbe=null;if(clearView)$('viewToggle').onclick();$('map').hidden=!$('map').hidden;active('mapToggle',!$('map').hidden);if(!$('map').hidden)chart();};$('missionMore').onclick=()=>{missionExpanded=!missionExpanded;update()};$('practiceBtn').onclick=togglePractice;let clearView=false;$('viewToggle').onclick=()=>{clearView=!clearView;document.body.classList.toggle('clear-view',clearView);if(clearView){held={};releaseJoy();$('map').hidden=true;active('mapToggle',false)}txt('viewToggle',clearView?'Controles':'Ver');$('viewToggle').setAttribute('aria-pressed',String(clearView));};$('viewNeutral').onclick=stop;
let joyPointer=null;const joy=$('joystick');function moveJoy(e){let b=joy.getBoundingClientRect(),radius=Math.min(b.width,b.height)*.34,dx=(e.clientX-b.left-b.width/2)/radius;held.jx=S.clamp(dx,-1,1);displayJoy();if(Math.abs(held.jx)>.025){S.zeroAz(s);S.cancelAuto(s);if(s.dp)S.dp(s);}}
function displayJoy(){let x=S.clamp((held.jx||0)+(held.right?1:0)-(held.left?1:0),-1,1),scale=(joy.clientWidth||75)*.34;$('joyknob').style.transform='translate(calc(-50% + '+x*scale+'px),-50%)';joy.setAttribute('aria-valuenow',Math.round(x*100));}
function releaseJoy(){joyPointer=null;held.jx=0;displayJoy();}joy.addEventListener('pointerdown',e=>{e.preventDefault();if(S.propulsionBlock(s)){toast(S.propulsionBlock(s));return;}joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);moveJoy(e)});joy.addEventListener('pointermove',e=>{if(joyPointer===e.pointerId)moveJoy(e)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(ev,e=>{if(joyPointer===e.pointerId)releaseJoy()});
for(let b of document.querySelectorAll('[data-hold]')){let k=b.dataset.hold;b.addEventListener('pointerdown',e=>{e.preventDefault();if(s.thrusterAvailable.every((_,i)=>S.thrusterBlock(s,i))){toast('Thrusters indisponíveis.');return;}b.setPointerCapture(e.pointerId);held[k]=true;b.classList.add('active')});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{held[k]=false;b.classList.remove('active')})}
function releaseTouches(){resetWalk();held={};manetePointer=null;pointer=null;releaseJoy();showKeys()}
window.addEventListener('blur',releaseTouches);
window.matchMedia?.('(orientation: landscape)')?.addEventListener?.('change',releaseTouches);
const keys={a:'left',d:'right',q:'bb',e:'be',arrowleft:'left',arrowright:'right'};
const walkKeys={w:'up',s:'down',a:'left',d:'right',arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'};
function showKeys(){
 displayJoy();
 active('portShift',!!held.bb);active('starboardShift',!!held.be);
}
function helmKeyDown(e){
 if(S.dockCycle(s)||$('modal').open||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
 const k=e.key.toLowerCase(),focus=document.activeElement;
 if(k==='f'&&anim?.waiting&&!e.repeat){e.preventDefault();rigCommand();return}
 if(focus?.isContentEditable||focus?.tagName==='SELECT'||focus?.tagName==='TEXTAREA'||(focus?.tagName==='INPUT'&&focus.type!=='range'))return;
 if(cam===10){
  if(k==='e'&&!e.repeat){useDoor();return}
  if(k==='p'&&!e.repeat){shipPlan();return}
  const dir=walkKeys[k];
  if(dir){walkHeld[dir]=true;e.preventDefault()}
  else if(k==='escape'||k==='c'&&!e.repeat)switchCamera(walkReturn);
  return;
 }
 // Native arrow keys still operate a focused range control.
 if(focus?.type==='range'&&k.startsWith('arrow'))return;
 if(keys[k]){
  e.preventDefault();
  if((keys[k]==='bb'||keys[k]==='be')?s.thrusterAvailable.every((_,i)=>S.thrusterBlock(s,i)):S.propulsionBlock(s))return;
  held[keys[k]]=true;showKeys();return;
 }
 if(['w','s','arrowup','arrowdown'].includes(k)){
  e.preventDefault();
  const delta=(k==='w'||k==='arrowup'?1:-1)*(e.shiftKey?1:5);
  setManete(S.clamp(s.throttle+delta,-100,100));
  return;
 }
 if(k===' '){e.preventDefault();if(!e.repeat)stop();return}
 if(e.repeat)return;
 const shortcuts={b:horn,p:dp,t:toggleThrusters,z:()=>$('azToggle').onclick(),m:()=>$('mapToggle').onclick(),v:()=>$('viewToggle').onclick(),
  c:()=>switchCamera([1,6,0,10][([1,6,0,10].indexOf(cam)+1)%4]),'?':keyboardHelp};
 if(Object.hasOwn(shortcuts,k)){e.preventDefault();shortcuts[k]()}
}
function helmKeyUp(e){
 const k=e.key.toLowerCase(),d=walkKeys[k];
 if(d)walkHeld[d]=false;
 if(keys[k]){held[keys[k]]=false;showKeys()}
}
window.addEventListener('keydown',helmKeyDown);
window.addEventListener('keyup',helmKeyUp);
function keyboardHelp(){
 const rows=[['B','Apito do navio'],['W / S ou ↑ / ↓','Manete ±5%'],['Shift + W / S','Ajuste fino ±1%'],['Espaço','Neutro'],['A / D ou ← / →','Guinar para BB / BE'],['Q / E','Deslocar de lado enquanto segura'],['T / Z','Painel de thrusters / azimutais'],['P','Ligar ou desligar DP'],['C / V','Câmera / vista livre'],['M','Abrir ou recolher a carta']];
 popup('Teclado e mouse',rows.map(([key,what])=>'<div class="item"><b>'+key+'</b><span>'+what+'</span></div>').join('')+
 '<p>Arraste a manete na vertical e o joystick na horizontal. Os comandos manuais de propulsão assumem a manobra e desligam o DP.</p>','shortcuts');
}
$('keyboardHelp').onclick=keyboardHelp;
function useSoftwareRenderer(){if(r instanceof SoftRender)return;let old=$('scene'),fresh=old.cloneNode();old.replaceWith(fresh);r=new SoftRender(fresh);r.quality=quality;bindScene(fresh);toast('Renderização 3D por software ativada.')}
function bindScene(scene){
 let initialTap;
 scene.addEventListener('pointerup',e=>{
  if(!initialTap||!pointer||wing||!consoleView||!(cam===1||cam===6)||screenPage>=0)return;
  const distance=Math.hypot(e.clientX-initialTap[0],e.clientY-initialTap[1]);
  if(distance>7)return;
  const box=scene.getBoundingClientRect();
  const i=panelAt(e.clientX-box.left,e.clientY-box.top,box.width,box.height,cam===6,bridgeLook,bridgePitch);
  if(i>=0)scopePage(i);
 });
 scene.addEventListener('webglcontextlost',e=>{e.preventDefault();useSoftwareRenderer()});
 scene.addEventListener('pointerdown',e=>{pointer=[e.clientX,e.clientY];initialTap=pointer.slice();scene.setPointerCapture(e.pointerId);if(cam===2){deckFollow=false;if(anim)anim.eyes=false}});
 scene.addEventListener('pointermove',e=>{if(!pointer)return;let dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];if(cam===11){
 sternYaw=S.clamp(sternYaw+dx*.008,sternFocus>0?-.35:-1.6,sternFocus<0?.35:1.6);
 sternDepth=S.clamp(sternDepth+dy*.007,.02,1.19);
}else if(cam===10){walker.yaw=S.angle(walker.yaw+dx*.009);walker.pitch=S.clamp(walker.pitch-dy*.008,-1.19,1.19)}else if(cam===1||cam===6){bridgeLook=S.angle(bridgeLook+dx*.008);bridgePitch=S.clamp(bridgePitch-dy*.008,-1.15,1.15)}else if(cam===5){bowLook=S.clamp(bowLook+dx*.006,-1.9,1.9);bowTilt=S.clamp(bowTilt+dy*.1,-22,30)}else if(cam===2){deckYaw=S.angle(deckYaw+dx*.009);deckPitch=S.clamp(deckPitch-dy*.008,-1.25,1.25);deckFollow=false}else if(cam>=7){sideYaw=S.angle(sideYaw+dx*.009);sidePitch=S.clamp(sidePitch-dy*.008,-1.25,1.25)}else{orbit+=dx*.009;pitch=S.clamp(pitch+dy*.006,.12,1.28)}pointer=[e.clientX,e.clientY]});
 for(let e of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(e,()=>pointer=null);
 scene.addEventListener('wheel',e=>{if(cam===11)sternScale=S.clamp(sternScale+e.deltaY*.001,.80,1.55);else zoom=S.clamp(zoom+e.deltaY*.08,70,practiceMode==='overview'?1450:300);e.preventDefault()},{passive:false})
}bindScene($('scene'));
const walkPad=$('walkPad');
function steerWalk(e){
 if(walkingTouch?.id!==e.pointerId)return;
 const rect=walkPad.getBoundingClientRect(),radius=rect.width*.36;
 const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
 const length=Math.hypot(x,y),amount=S.clamp((length/radius-.095)/.905,0,1);
 const dx=amount*x/(length||1),dy=amount*y/(length||1);
 walkingTouch.x=dx;walkingTouch.f=-dy;
 $('walkThumb').style.transform='translate('+dx*radius*.89+'px,'+dy*radius*.89+'px)';
}
walkPad.addEventListener('pointerdown',e=>{
 if(walkingTouch||cam!==10)return;
 e.preventDefault();walkPad.setPointerCapture(e.pointerId);
 walkingTouch={id:e.pointerId};steerWalk(e);
});
walkPad.addEventListener('pointermove',steerWalk);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])walkPad.addEventListener(ev,e=>{
 if(e.pointerId===walkingTouch?.id){walkingTouch=null;$('walkThumb').style.transform=''}
});
for(const b of document.querySelectorAll('[data-walk]'))b.onclick=e=>{
 if(e.detail===0&&cam===10)walkAdvance({[b.dataset.walk]:true},.15);
};
$('standUp').onclick=()=>{scopePage(-1);switchCamera(10)};
$('walkExit').onclick=()=>switchCamera(walkReturn);


// Relative offsets are in the vessel frame, even when looking aft or from outside.
function dpDistance(d){
 if(d>=100)return formatDistance(d);
 // Do not round a position outside the acceptance circle down to its radius.
 return metres(d>S.dpRadius?Math.ceil(d*10)/10:d);
}
// Keep the main action in one place so a shortcut cannot bypass mission checks.
function compactOrder(st){
 const k=st[3],o=s.serviceOrder,pierTraining=!!campaign&&['pier','slip','port'].includes(practiceMode);
 const atPier=(k==='dock'||pierTraining)&&!s.moored;
 const exercise=campaign&&!['bags','port','pier','slip','service','freight'].includes(practiceMode);
 const active=!missionExpanded&&!anim&&!s.rescue&&!s.grounded&&!s.trial&&!s.balance?.loss&&!exercise;
 const nearby=atPier&&S.dist(s,S.target(s))<=S.mooringRange;
 const work=o?.phase==='work';
 const show=active&&(s.mooringOp?!!s.mooringOp.manual:
  atPier?nearby:pierTraining||work||['give','collect','landOld','take','land','supplyIn','supplyOut','return','depart','vts','dispatch','provisions','repair','exit','weigh','standby','choose','load','unload','hose','finish'].includes(k)||o?.phase==='return'&&s.moored||k==='drop'&&S.inZone(s,s.voyage.zone));
 $('mission').classList.toggle('has-task',!!show);
 if(!show)return;
 if(pierTraining&&s.moored){txt('distance','4 cabos passados');return}
 if(k==='repair'){txt('distance',(s.rotation.repair.by||'Avaria')+' · '+s.rotation.repair.hours+' h');return}
 if(s.mooringOp){txt('distance','Cabo '+(s.mooringOp.index+1)+' / 4');return}
 if(atPier){
  if(s.anchor!=='pronto'&&!campaign)txt('action','Preparar ferro');
  if(s.berthId){
   const q=S.berthReading(s);
   txt('distance',s.berthSide+' · '+(S.berthCheck(s)?'Ajustar':'Alinhado'));
  }
  return;
 }
 if(k==='supplyOut'||k==='supplyIn'){
  const b=s.bulk;
  txt('distance',b.name+' · '+(k==='supplyIn'?b.loaded:b.sent).toFixed(1)+'/'+b.total+' '+b.measure);
  return;
 }
 if(o?.discharge)return;
 if(work){txt('distance',S.missionIds[o.units[o.index]]+' · '+o.delivered+'/'+o.initial+' entregues');return}
 const lift=['give','collect','landOld','take','land','load','unload'].includes(k);
 if(lift){
  const job=S.pendingLift(s);
  if(job?.ok){
   const a=job.anim;
   if(a.item)txt('distance',(S.missionIds[st[4]]?S.missionIds[st[4]]+' · ':'')+(a.i+1)+'/'+a.total+' · '+a.item.name);
   if(k==='give')txt('action','Entregar carga');
   if(k==='collect')txt('action','Receber carga');
  }else if(job?.msg)txt('distance',job.msg);
 }else if(k!=='exit'&&k!=='drop')txt('distance',st[0]);
}
function stationHUD(){
 const st=S.current(s),id=st[4],approach=st[3]==='dp'&&(!s.serviceOrder||s.serviceOrder.phase==='approach');
 const working=['give','collect','supplyOut','unload','hose','recoverBag'].includes(st[3])||s.serviceOrder?.phase==='work';
 const point=(approach||working)&&S.station(s,id);
 const p=point&&!anim&&(approach||!point.ready)&&point;
 compactOrder(st);
 if(p)$('mission').classList.remove('has-task');
 $('dpStrip').hidden=!p;
 $('mission').classList.toggle('has-station',!!p);
 if(!p)return;
 const delta=(v,a,b)=>Math.abs(v)<.05?'':(v>0?a:b)+' '+Math.abs(v).toFixed(1).replace('.',',');
 const relative=[delta(p.fore,'AV','RÉ'),delta(p.starboard,'BE','BB')].filter(Boolean).join(' · ');
 const ready=p.ready&&!S.reason(s),canEngage=!s.dp&&p.inside&&p.aligned&&!S.propulsionBlock(s)&&s.engines.every(Boolean)&&s.thrusterAvailable.every(Boolean);
 let hint=p.distance>=100?'Marcação '+degrees(S.bearing(s,S.workPoint(s,id))):relative||'No ponto';
 let label='Fora do raio';
 if(!p.inside&&s.dp)label='Fora · DP fixo';
 if(p.inside){
  if(!p.aligned)label='Proa '+degrees(p.heading*180/Math.PI);
  else if(!s.dp)label=canEngage?'Ativar DP':'DP indisponível';
  else label=ready?'Confirmar DP':'Estabilizando';
 }
 txt('dpRange','DP '+dpDistance(p.distance)+' / '+S.dpRadius+' m');
 txt('dpOffset',ready?s.referenceDelivery?'Retomar operação':'1ª içada · bag DP':hint);
 txt('dpConfirm',label);
 $('dpConfirm').disabled=!(ready||canEngage);
 $('dpConfirm').classList.toggle('primary',ready||canEngage);
 $('dpStrip').classList.toggle('in-zone',p.inside);
 $('dpStrip').classList.toggle('ready',ready);
}
$('dpConfirm').onclick=()=>{
 const ctx=S.current(s),p=S.station(s,ctx[4]);
 if(!p?.inside||!p.aligned||anim||s.rescue)return;
 if(ctx[3]!=='dp'||s.serviceOrder?.phase==='work'){
  if(!s.dp&&(['give','collect','supplyOut','unload','hose','recoverBag'].includes(ctx[3])||s.serviceOrder?.phase==='work'))dp();
  return;
 }
 if(!s.dp){dp();return}
 if(p.ready&&!S.reason(s))action();
};
// Isolated final approach for testing without changing the saved voyage.
function dpPractice(hose=false,manual=false){
 togglePractice('route');practiceMode='service';
 const {order,stowage}=S.generateService(hose?'cement':'partial',()=>.55);
 const id=order.units[0],unit=S.unitCenter(id);
 Object.assign(s,{serviceOrder:order,stowage,stage:5,x:unit.x-800,z:unit.z,seconds:4*3600});
 if(hose){
  const b=S.parcel('cement','bport',id);
  s.bulk={...b,loaded:b.total,stock:b.total,received:true};
  s.role=manual?1:11;s.sky='calmo';
 }
 s.driftReports[id]={x:-.21,z:.12,speed:.47,heading:300,elapsed:60};
 S.reportDrift(s,id);S.authorize(s,id,S.entryChecks.offshore.map(()=>true));
 const target=S.workPoint(s,id);
 s.x=target.x;s.z=target.z+8.3;s.h=s.approachPlans[id].h-3*Math.PI/180;
 S.dp(s);switchCamera(6);missionExpanded=false;mapMode=3;
 $('map').hidden=true;active('mapToggle',false);update();
}
function dpTelemetry(){
 const d=S.driveOutput(s);
 $('manualPower').hidden=!!s.dp;$('autoPower').hidden=!s.dp;
 if(!s.dp){txt('thrToggleNormal','↔ THRUSTERS');return}
 for(let i=0;i<2;i++){
  txt('autoAz'+i,(i?'BE ':'BB ')+d.power[i].toFixed(1).replace('.',',')+'%');
  $('vector'+i).style.transform='rotate('+d.azimuth[i]+'deg)';
 }
 const line=(i,name)=>{
  const v=s.thrusterActual[i]*100;
  return name+' '+(Math.abs(v)<.05?'·':v<0?'←':'→')+Math.abs(v).toFixed(1).replace('.',',')+'%';
 };
 txt('thrToggleNormal',line(0,'Proa')+'\n'+line(1,'Popa'));
}

function azUI(){
 $('azpanel').hidden=!azOpen;$('controls').classList.toggle('az-open',azOpen);document.body.classList.toggle('az-ui',azOpen);active('azToggle',azOpen);let drive=S.driveOutput(s),block=S.propulsionBlock(s),total=drive.power[0]+drive.power[1];
 txt('azHint',s.dp?'DP · empuxo automático':block||(!total?'Ajuste direção + potência, ou use os quatro botões.':'000° avante · 090° BE · 180° ré · 270° BB'));
 txt('azMotion',(S.groundSpeed(s)*1.94384).toFixed(1)+' nós');
 for(let i=0;i<2;i++){let a=drive.azimuth[i],p=drive.power[i],locked=S.propulsionBlock(s,i);txt('azread'+i,degrees(a));txt('azout'+i,degrees(a));txt('azpout'+i,(s.dp?p.toFixed(1).replace('.',','):p)+'%');txt('azstatus'+i,s.dp?'DP automático':locked?(s.engines[i]?'Bloqueado':'AVARIA'):p?'Empuxo ativo':'Neutro');$('azunit'+i).classList.toggle('failed',!s.engines[i]);$('azneedle'+i).style.transform='rotate('+a+'deg)';for(let [k,v] of [['azangle',(a+360)%360],['azpower',p]]){let el=$(k+i);el.disabled=!!locked||s.dp;el.step=s.dp?'any':'5';if(s.dp||document.activeElement!==el)el.value=v;}}
 txt('azModeLabel',s.dp?'DP ATIVO':s.guide?'PA '+degrees(s.setHeading):s.azMode&&total?'EMPuxo ATIVO'.toUpperCase():'NEUTRO');active('azDp',s.dp);active('azGuide',s.guide);
 for(let id of ['azForward','azReverse','azLeft','azRight','rev','fwd','throttle'])$(id).disabled=!!block;
}
$('azToggle').onclick=()=>{if(clearView)$('viewToggle').onclick();azOpen=!azOpen;if(!azOpen&&s.azMode){S.zeroAz(s);toast('Propulsores em neutro.')}else if(azOpen){if(!s.guide&&!s.dp&&!S.propulsionBlock(s)&&s.throttle){let p=Math.abs(s.throttle);S.bothAz(s,s.throttle<0?180:0,p);}toast(s.dp?'DP · azimutais automáticos':S.propulsionBlock(s)||'Azimute: direção e potência são independentes.');}update()};
$('azStop').onclick=stop;$('azDp').onclick=dp;$('azGuide').onclick=guide;
for(let i=0;i<2;i++){let handle=()=>{if(!S.setAz(s,i,+$('azangle'+i).value,+$('azpower'+i).value)){toast(S.propulsionBlock(s,i)||'Comando indisponível.');return}save();update()};$('azangle'+i).oninput=handle;$('azpower'+i).oninput=handle;}
for(const [id,a] of [['azForward',0],['azReverse',180],['azLeft',270],['azRight',90]])$(id).onclick=()=>{let p=Math.max(35,Math.round((s.power[0]+s.power[1])/2));if(!S.bothAz(s,a,p)){toast(S.propulsionBlock(s));return}save();update()};
function toggleThrusters(){thrOpen=!thrOpen;if(!thrOpen){S.zeroThrusters(s);held.bb=held.be=false;}update();}
$('thrToggleNormal').onclick=$('thrToggleAz').onclick=toggleThrusters;
$('thrClose').onclick=()=>{thrOpen=false;S.zeroThrusters(s);held.bb=held.be=false;update()};
$('thrZero').onclick=()=>{S.zeroThrusters(s);held.bb=held.be=false;update()};
for(let i=0;i<2;i++){let el=$('thr'+i);el.oninput=()=>{if(!S.setThruster(s,i,+el.value)){toast(S.thrusterBlock(s,i));el.value=s.thrusters[i]}update()};$('thrZero'+i).onclick=()=>{S.setThruster(s,i,0);el.value=0;update()}}
function thrusterUI(){
 $('thrusterPanel').hidden=!thrOpen;
 for(let id of ['thrToggleNormal','thrToggleAz']){active(id,thrOpen);$(id).classList.toggle('active-power',s.dp?s.thrusterActual.some(v=>Math.abs(v)>.001):s.thrusters.some(Boolean));$(id).setAttribute('aria-expanded',String(thrOpen))}
 for(let i=0;i<2;i++){let el=$('thr'+i),v=s.dp?Number((100*s.thrusterActual[i]).toFixed(1)):s.thrusters[i],shortcut=(held.be?1:0)-(held.bb?1:0),display=shortcut&&!S.thrusterBlock(s,i)?100*shortcut:v;el.step=s.dp?'any':'5';el.disabled=s.dp||!!S.thrusterBlock(s,i);if(+el.value!==v)el.value=v;txt('thrRead'+i,el.disabled&&!s.dp?(s.thrusterAvailable[i]?'Bloq.':'AVARIA'):display===0?'0%':Math.abs(display)+'% '+(display<0?'BB':'BE'));el.setAttribute('aria-valuetext',display===0?'Neutro':Math.abs(display)+' por cento '+(display<0?'bombordo':'boreste'));}
 for(const id of ['thrZero','thrZero0','thrZero1'])$(id).disabled=s.dp;
 let actual=s.thrusterActual||[0,0],lateral=actual[0]+actual[1],yaw=actual[0]-actual[1],moving=Math.abs(lateral)>.04||Math.abs(yaw)>.04;
 txt('thrStatus',s.dp?'DP · empuxo transversal automático.':s.guide?'Piloto de proa ativo.':moving?[(Math.abs(lateral)>.04?'Empuxo lateral '+(lateral<0?'BB':'BE'):''),(Math.abs(yaw)>.04?'guinada '+(yaw<0?'BB':'BE'):'')].filter(Boolean).join(' · '):s.thrusters.some(Boolean)?'Empuxo reduzido em velocidade.':'Mesmo bordo: lateral · bordos opostos: giro.');
}
function refreshRoute(){let end=s.plot?.points?.at(-1),id=Object.keys(S.missionIds).find(k=>S.missionIds[k]===end?.id);if(end?.wait&&id&&s.clearance[id]&&s.approachPlans[id]){let p=s.approachPlans[id];s.plot={routeVersion:1,origin:{x:s.x,z:s.z},points:[{x:p.x,z:p.z,name:S.ports[id].name+' · posição DP',id:end.id,work:true}]}}if(s.plot?.points?.length>1&&S.dist(s,s.plot.points[0])<38){s.plot.origin=s.plot.points.shift();}let p=s.plot?.points?.[0];plannedHeading=p?Math.round(S.bearing(s,p))%360:null;return p||null}
function plotPoint(p,append=false){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return;
 let q={x:p.x,z:p.z,name:p.name||'Ponto manual',id:p.id||null,wait:!!p.wait,work:!!p.work};
 if(append&&s.plot?.points?.length){s.plot.points.splice(s.plot.points.length-1,0,q)}else{s.plot={origin:{x:s.x,z:s.z},points:[q]}}
 addingPoint=false;refreshRoute();save();if(!$('map').hidden)chart();
}
function plotTo(id){manualScale=false;let p=S.navDestination(s,id);if(!p){toast('Destino indisponível.');return}let points=S.plotPassage(s,id,p);if(!points.length){toast('Sem derrota sugerida livre de terra neste cenário. Ajuste a posição ou trace pontos na carta.');return}plotPoint(p);s.plot.points=points;s.plot.routeVersion=1;refreshRoute();save();if(S.localMap(s.x,s.z)&&s.plot.points.length>1)mapMode=4;else if(S.dist(s,p)>8000)mapMode=2;else if(!S.localMap(s.x,s.z))mapMode=0;chart();toast('Derrota traçada · proa continua manual.')}
function routeDistance(){let pts=s.plot?.points||[],prev=s,total=0;for(let p of pts){total+=S.dist(prev,p);prev=p}return total}
function destinations(){
 let choices=[{id:'port',name:S.ports.port.name,x:S.ports.port.x,z:S.ports.port.z,basin:'Porto'},...Object.values(S.anchorage).filter(a=>a.selectable),...S.allUnits].sort((a,b)=>S.dist(s,a)-S.dist(s,b));
 popup('Selecionar destino','<p>Escolha o porto, um fundeadouro do Açu ou de Macaé ou uma unidade ANP. A derrota indica um ponto de espera sugerido (opcional, não a posição da plataforma) e, ao sair do Açu, pontos sugeridos da carta do jogo. Não conduz a embarcação automaticamente. Confira a rota e os obstáculos.</p><input id="destinationSearch" type="search" placeholder="Buscar Macaé, Açu, P-25…" autocomplete="off" aria-label="Pesquisar destino"><div id="destinationList" class="list destination-list"></div>','destinations');
 function fill(){let query=$('destinationSearch').value.trim().toLowerCase();$('destinationList').innerHTML=choices.filter(u=>!query||(u.name+' '+u.id+' '+u.basin).toLowerCase().includes(query)).map(u=>'<button data-dest="'+u.id+'"><strong>'+u.name+'</strong><small>'+u.id+' · '+u.basin+' · '+formatDistance(S.dist(s,u))+' · '+degrees(S.bearing(s,u))+'</small></button>').join('');document.querySelectorAll('[data-dest]').forEach(b=>b.onclick=()=>{close();plotTo(b.dataset.dest)})}
 $('destinationSearch').oninput=fill;fill()
}
$('fovToggle').onclick=()=>{helmFov=helmFov===80?95:helmFov===95?65:80;update()};
let lastAIS=-Infinity;
function refreshAIS(){
 const list=S.aisTargets(s),risk=list.filter(q=>q.risk).length;
 const course=a=>a==null?'—':degrees(a);
 txt('aisCount',list.length+' alvos em 12 MN · '+risk+' alertas');
 $('aisList').innerHTML=list.map(q=>{
  const type=({merchant:'Mercante',support:'Apoio',tug:'Rebocador'})[q.kind]||'Embarcação';
  return '<div class="aisCard'+(q.risk?' risk':'')+'"><strong>'+(q.risk?'⚠ ':'')+q.id+' · '+formatDistance(q.range)+'</strong>'+
   '<br>'+type+' · MMSI '+q.mmsi+'<br>'+q.situation+' · marcação '+degrees(q.bearing)+
   '<br>COG '+course(q.cog)+' · SOG '+q.sog.toFixed(1)+' kn · HDG '+degrees(q.hdg)+
   '<br>CPA '+formatDistance(q.cpa)+' · TCPA '+(q.tcpa==null?'—':q.tcpa.toFixed(1)+' min')+
   '<br>'+(-q.lat).toFixed(4)+'° S · '+(-q.lon).toFixed(4)+'° W</div>';
 }).join('')||'<p>Nenhum alvo móvel nesta área.</p>';
 lastAIS=s.navSeconds;
}
$('scopeAIS').onclick=()=>{
 popup('AIS · tráfego simulado','<strong id="aisCount"></strong><div id="aisList"></div>'+
  '<p>MMSI fictícios. COG e SOG indicam rumo e velocidade sobre o fundo. HDG indica a proa.</p>'+
  '<p>CPA é a distância prevista na maior aproximação. TCPA indica o tempo até esse ponto, mantidos os movimentos atuais. O jogo alerta para CPA abaixo de 0,5 MN nos próximos 15 min.</p>','ais');
 refreshAIS();
};
function scopePage(page){
 screenPage=page;
 $('scopePanel').hidden=page<0;
 if(page<0)return;
 txt('scopeNext',['Carta','Manobra','Propulsão','Radar'][page]+' ›');
 $('scopeLess').hidden=$('scopeMore').hidden=page>1;
 $('scopeLess').disabled=displayRange===0;
 $('scopeMore').disabled=displayRange===rangesNM.length-1;
 displayAtlas.time=-1;
}
$('scopeNext').onclick=()=>scopePage((screenPage+1)%4);
$('scopeClose').onclick=()=>scopePage(-1);
for(const [id,v] of [['scopeLess',-1],['scopeMore',1]])$(id).onclick=()=>{
 displayRange=S.clamp(displayRange+v,0,rangesNM.length-1);
 scopePage(screenPage);
};
$('zoomScreen').onclick=()=>scopePage(screenPage<0?0:-1);
$('stationToggle').onclick=()=>{
 consoleView=!consoleView;bridgeLook=0;
 bridgePitch=consoleView?(cam===6?-.35:-.185):cam===6?-.42:-.24;
 scopePage(-1);update();
};
$('bridgeSwitch').onclick=()=>{if(wing){wing=0;bridgeLook=0;bridgePitch=consoleView?(cam===6?-.35:-.185):cam===6?-.42:-.24;update()}else switchCamera(cam===6?1:6)};
for(const side of [-1,1]){const b=$(side<0?'wingBB':'wingBE');b.onclick=()=>{wing=wing===side?0:side;bridgeLook=0;bridgePitch=wing?-.65:consoleView?(cam===6?-.35:-.185):(cam===6?-.42:-.24);update()}}
$('destinations').onclick=destinations;
$('plotMission').onclick=()=>plotTo(S.portCall(s)?.wait||S.current(s)[4]);
$('plotGo').onclick=()=>{let next=refreshRoute();if(next&&!next.lateral)guide(true);else if(next)toast('Trecho lateral · manobre manualmente.')};
$('plotAdd').onclick=()=>{inspectDepth=false;depthProbe=null;addingPoint=!addingPoint;chart()};
$('plotNext').onclick=()=>{if(s.plot?.points?.length>1){s.plot.origin=s.plot.points.shift();refreshRoute();save();chart();toast('Próxima perna selecionada.')}};
// The display and chart share the same seabed and tide as the hull solver.
const metres=(x,n=1)=>x.toFixed(n).replace('.',',')+' m';
let bottomAlarm='',inspectDepth=false,depthProbe=null;
function shoalPractice(draft=5){
 if(anim||s.mooringOp){toast('Aguarde o fim da operação.');return}
 if(campaign)togglePractice();
 togglePractice();practiceMode='shoal';
 Object.assign(s,S.practiceStart,{anchor:'pronto',bankExercise:true,draft,tideFixed:0,seconds:4*3600});
 cam=0;pitch=.56;orbit=0;zoom=108;mapMode=3;missionExpanded=false;
 $('map').hidden=true;active('mapToggle',false);update();
 toast('Banco a 215 m · dê avante a 000°. Toque em Folga para comparar calados.');
}
function sonarHUD(){
 const k=S.keel(s),state=s.grounded?'bottom':!k?'none':k.ukc<1?'low':k.partial?'partial':'normal';
 const depth=!k&&S.oceanDepth(s);
 const value=s.grounded?'Recuperar ▸':!k?(depth?'≈ '+depth+' m':'Sonda —'):k.partial&&k.ukc>=1?'Parcial ▸':'Folga '+metres(k.ukc,k.ukc<1?2:1);
 if(s.grounded)txt('mode','ENCALHE');
 txt('echo',value);
 $('sonar').classList.toggle('bottom',s.grounded);
 $('sonar').classList.toggle('shallow',state==='low');
 $('sonar').setAttribute('aria-label','Abrir sonda e calado · '+value);
 if(state!==bottomAlarm){
  bottomAlarm=state;
  if(s.grounded){if(cam===11)focusGear(2);releaseTouches();toast('Encalhe na '+(k?.part||'quilha')+' · toque em Recuperar.');save()}
  else if(state==='low')toast('Água rasa · folga abaixo de 1 m na '+k.part+'.');
 }
 if(s.bankExercise){
  txt('title','Banco de areia · treino');
  txt('number','T '+metres(s.draft));
  txt('desc','Banco fictício de 4,7 m. Mantenha 000° e dê avante. Compare os calados de 5,0 m e 4,5 m na mesma maré.');
  txt('distance','Centro a '+Math.round(S.dist(s,S.trainingBank))+' m');
  txt('action','Abrir sonda');
  if(!missionExpanded)txt('missionMore','Banco ▾');
 }
 if(modalMode==='sounder'&&$('echoDetail')){
  txt('echoDetail',!k?(depth?'NOAA ETOPO · média regional de 30″. Sem cálculo de folga.':'Sem cobertura neste trecho'):(s.grounded?'Encalhe':k.partial?'Cobertura parcial':'Ponto mais raso')+' · '+k.part);
  txt('echoWater',k?metres(k.water,2):'—');
  txt('echoClear',k?metres(k.ukc,2):'—');
  txt('echoTide',metres(S.tideAt(s),2));txt('streamRead','Calado com carga '+metres(S.actualDraft(s),2)+' · '+streamInfo());
  txt('echoBed',k?metres(k.bed,2):depth?'≈ '+depth+' m':'—');
  $('floatAgain').hidden=!s.grounded;
 }
}
function sounder(){
 const option=(value,label,active)=>'<option value="'+value+'"'+(active?' selected':'')+'>'+label+'</option>';
 const drafts=[4.5,5,5.87].map(v=>option(v,metres(v,v===5.87?2:1),v===s.draft)).join('');
 const tides=[null,0,.6,1.2].map(v=>option(v??'auto',v==null?'Ciclo simulado':metres(v)+' fixa',v===s.tideFixed)).join('');
 popup('Sonda e calado','<div class="echoGrid">'+
  [['Fundo estimado','echoBed'],['Maré simulada','echoTide'],['Profundidade','echoWater'],['Folga mínima','echoClear']].map(([l,id])=>'<div>'+l+'<b id="'+id+'"></b></div>').join('')+
  '</div><p id="echoDetail"></p><p id="streamRead"></p><button class="primary" id="floatAgain" hidden>Repor o PSV em água livre</button>'+
  '<div class="item"><label for="draftSelect">Calado base</label><select id="draftSelect">'+drafts+'</select></div>'+
  '<div class="item"><label for="tideSelect">Maré</label><select id="tideSelect">'+tides+'</select></div>'+
  '<div class="list"><button id="applyDepth" class="primary">Aplicar ao simulador</button>'+
  '<button id="inspectBottom">'+(s.grounded?'Ver o ponto de encalhe em 3D':'Ver fundo e quilha em 3D')+'</button>'+
  '<button id="showBottom">Ver profundidades na carta</button>'+
  '<button id="startBank">'+(s.bankExercise?'Repetir com o calado selecionado':'Treinar em banco de areia')+' · 4,7 m</button></div>'+
  '<p>Abaixo de 2 m de folga, o tempo volta a ×1. Abaixo de 1 m, a sonda alerta. Com folga zero ou negativa, o PSV encalha. Repor em água livre mantém as avarias.</p>'+
  '<p>Fundo estimado para o jogo. Canais simplificados e maré fictícia. O treino começa com maré zero e preserva a viagem. Sem uso para navegação.</p>','sounder');
 $('applyDepth').onclick=()=>{
  const fixed=$('tideSelect').value;
  if(!S.depthSettings(s,+$('draftSelect').value,fixed==='auto'?null:+fixed))return;
  close();save();update();
 };
 $('inspectBottom').onclick=()=>{close();switchCamera(11);focusGear(2);update()};
 $('floatAgain').onclick=()=>{
  if(!S.recoverGrounding(s)){close();toast('Sem posição livre próxima. Ajuste a maré simulada ou reinicie o treino.');return}
  releaseTouches();close();if(cam===11)switchCamera(0);save();update();toast('PSV em água livre · manete em neutro.');
 };
 $('startBank').onclick=()=>{const draft=+$('draftSelect').value;close();shoalPractice(draft)};
 $('showBottom').onclick=()=>{
  close();if(clearView)$('viewToggle').onclick();mapMode=S.localMap(s.x,s.z)?3:0;manualScale=true;inspectDepth=true;addingPoint=false;depthProbe=null;
  $('map').hidden=false;active('mapToggle',true);chart();
 };
 sonarHUD();
}
$('sonar').onclick=sounder;
$('probe').onclick=()=>{inspectDepth=!inspectDepth;addingPoint=false;depthProbe=null;chart()};
let bottomCache=null;
// Preserve fine harbour soundings at local scales. Ocean colours are derived
// from an independent NOAA relief grid and never authorize a shallow passage.
let reliefCache=null;
function oceanLayer(g,coords){
 const {w,h,X,Y,from,scale}=coords,origin=from(0,0);
 const relief=p=>S.chartRelief(p.x,p.z);
 // ETOPO provides the offshore colour bands. Paint over mixed land cells
 // in the vector area, then composite the continuous coastline at full scale.
 function raster(p){
  const ll=S.toGeo(p.x,p.z),z=OceanChart.relief(ll.lon,ll.lat);
  return z!=null&&z>=0&&S.coastCoverage(p.x,p.z)?-1:z;
 }
 let cache=reliefCache;
 if(!cache||cache.scale!==scale||Math.abs(X(cache.x))>2||Math.abs(Y(cache.z))>2){
  const canvas=document.createElement('canvas');canvas.width=w+8;canvas.height=h+8;
  const ctx=canvas.getContext('2d'),bands=[0,20,50,100,200,500,1000,2000,3000,4000];
  const palette=['#8e885e','#327f86','#296f80','#245e75','#205369','#1c4862','#173e57','#13354f','#112d47','#0d2640','#0a2035'];
  const last=[];
  for(let j=0;j<canvas.height;j+=2){
   let left=null;
   for(let i=0;i<canvas.width;i+=2){
    const z=raster(from(i-3,j-3));
    let k=0;
    if(z==null){last[i]=left=null;continue}
    while(k<bands.length&&-z>bands[k])k++;
    const outline=(left!=null&&left!==k)||(last[i]!=null&&last[i]!==k);
    ctx.fillStyle=outline?(k?'#538794':'#c2b580'):palette[k];
    ctx.fillRect(i,j,2,2);last[i]=left=k;
   }
  }

  reliefCache=cache={canvas,scale,...origin};
 }
 g.drawImage(cache.canvas,Math.round(X(cache.x))-4,Math.round(Y(cache.z))-4);
  g.save();
  for(const poly of S.coastShapes){
   const mainland=poly===S.coast;
   g.beginPath();
   poly.p.forEach(([x,z],i)=>{
    if(mainland&&i>poly.p.length-3)return;
    if(i)g.lineTo(X(x),Y(z));else g.moveTo(X(x),Y(z));
   });
   if(!mainland)g.closePath();
   g.lineWidth=1;g.strokeStyle='#e0d196';g.stroke();
   if(mainland){
    g.lineTo(X(poly.p[0][0]),Y(poly.p.at(-3)[1]));
    g.closePath();
   }
   g.fillStyle=poly.type==='pier'?'#aaa89a':'#8e885e';g.fill();
  }
  g.restore();
 g.save();g.font='10px system-ui';g.textAlign='center';g.fillStyle='#b3d4e1';
 for(let x=30;x<w;x+=78)for(let y=30;y<h-25;y+=56){
  if([2,5].includes(mapMode)&&S.allUnits.some(q=>Math.abs(x-X(q.x))<33&&Math.abs(y-Y(q.z))<12))continue;
  const z=relief(from(x,y));if(z<0)g.fillText(Math.round(-z*10)/10,x,y);
 }
 if(mapMode===5||mapMode===2){
  const top=from(0,0),bottom=from(w,h),a=S.toGeo(top.x,top.z),b=S.toGeo(bottom.x,bottom.z);
  const interval=(b.lon-a.lon)>5?2:(b.lon-a.lon)>1?.5:.1;
  g.font='10px system-ui';g.fillStyle='#e1eae4';g.strokeStyle='#ccefff28';g.lineWidth=1;
  for(let lon=Math.ceil(a.lon/interval)*interval;lon<b.lon;lon+=interval){
   const x=X(S.toLocal(lon,a.lat).x);
   g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();
   if(x>22&&x<w-22)g.fillText(+Math.abs(lon).toFixed(1)+'°W',x,11);
  }
  g.textAlign='left';
  for(let lat=Math.ceil(b.lat/interval)*interval;lat<a.lat;lat+=interval){
   const y=Y(S.toLocal(a.lon,lat).z);
   g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();
   if(y>24&&y<h-24)g.fillText(+Math.abs(lat).toFixed(1)+'°S',4,y-3);
  }
  const m=S.berthTarget('im3b','BB'),x=X(m.x),y=Y(m.z);
  g.fillStyle='#ffeaac';g.fillRect(x-2,y-2,4,4);g.textAlign='right';g.fillText('Macaé',x-4,y+9);
 }
 g.restore();
 $('bottomLegend').hidden=$('probe').hidden=false;
 active('probe',inspectDepth);txt('probe',inspectDepth?'Sair da sonda':'Sondar');
 const probe=inspectDepth&&depthProbe,p=probe||s,z=relief(p);
 const localBed=z<0&&S.bedAt(p.x,p.z)!=null;
 let label=z==null?(S.coastCoverage(p.x,p.z)?'Sem sondagem':'Fora da grade'):z>=0?'Terra ou costa':('≈ '+Math.round(-z*10)/10+' m');
 const source=localBed?'fundo simulado':z===0?'contorno da costa':z==null?'':'grade de 30″';
 txt('bottomLegend',inspectDepth&&!probe?'Toque na carta para estimar a profundidade.':(probe?'Ponto':'PSV')+' · '+label+(source?' · '+source:''));
}
function chartBottom(g,coords){
 const {w,h,X,Y,from,scale}=coords,origin=from(0,0),tide=S.tideAt(s),cut=S.actualDraft(s)-tide;
 const use=[1,3,4].includes(mapMode)&&S.localMap(s.x,s.z);
 const ocean=typeof OceanChart!=='undefined'&&!use&&(!S.localMap(s.x,s.z)||[2,5].includes(mapMode));
 $('oceanSource').hidden=!ocean;
 if(ocean){oceanLayer(g,coords);return}
 $('bottomLegend').hidden=!use;$('probe').hidden=!use;
 if(!use){inspectDepth=false;depthProbe=null;return}
 active('probe',inspectDepth);
 txt('probe',inspectDepth?'Sair da sonda':'Sondar');
 const legend='Fundo simulado · vermelho indica encalhe, amarelo indica folga menor que 1 m. Grade sem cor indica falta de dados.';
 let msg=inspectDepth?'Toque na carta para sondar sem mudar a rota.':legend;
 if(inspectDepth&&depthProbe){
  const p=depthProbe,d=S.bedAt(p.x,p.z,s.bankExercise);
  const land=S.chartLand(p.x,p.z);
  msg=land?'Terra ou estrutura':d==null?'Sem cobertura neste ponto.':'Sonda simulada · '+metres(d+tide,2)+' · folga '+metres(d-cut,2);
 }
 txt('bottomLegend',msg);
 // Reuse depth colour runs during small movements. The readout and physics
 // always query exact world coordinates, independently of the pixel grid.
 let cache=bottomCache;
 if(!cache||cache.scale!==scale||cache.cut!==Math.round(cut*100)||cache.exercise!==!!s.bankExercise||
  Math.abs(X(cache.x))>2||Math.abs(Y(cache.z))>2){
  const runs=[],step=mapMode===3?2:4;
  for(let j=-4;j<h+4;j+=step){
   let last=null,start=-4;
   for(let i=-4;i<=w+4;i+=step){
    const p=from(i+step/2,j+step/2),d=i>=w+4?null:S.bedAt(p.x,p.z,s.bankExercise);
    const ink=d==null?null:d<=cut?'#aa4744':d<cut+1?'#bd8a38':d<8?'#317d81':d<10?'#255e70':d<13?'#1c4c64':'#173d55';
    if(ink!==last){
     if(last)runs.push([start,j,i-start,last]);
     last=ink;start=i;
    }
   }
  }
  cache=bottomCache={...origin,scale,step,cut:Math.round(cut*100),exercise:!!s.bankExercise,runs};
 }
 const dx=Math.round(X(cache.x)),dy=Math.round(Y(cache.z));
 for(const [x,y,w,ink] of cache.runs){g.fillStyle=ink;g.fillRect(x+dx,y+dy,w,cache.step)}
 g.save();g.setLineDash([3,4]);g.strokeStyle='#8de8d680';g.lineWidth=1;
 for(const f of S.fairways){
  g.beginPath();for(const [i,p] of f.path.entries())i?g.lineTo(X(p.x),Y(p.z)):g.moveTo(X(p.x),Y(p.z));g.stroke();
 }
 g.restore();
}
function depthMarks(g,X,Y,w,h){
 if(![1,3,4].includes(mapMode)||!S.localMap(s.x,s.z))return;
 g.save();g.font='bold 10px system-ui';g.textAlign='center';
 const boxes=[];
 function label(p,label,color){
  const x=X(p.x),y=Y(p.z),width=label.length*6+8;
  if(x<0||x>w||y<0||y>h)return;
  let left=Math.min(w-width-2,Math.max(2,x-width/2)),top=Math.max(1,y-21);
  if(Math.abs(x-X(s.x))<width/2+12){
   left=x+12+width<w?x+12:x-width-12;
   top=Math.max(1,y-8);
  }
  if(boxes.some(q=>left<q.right&&left+width>q.left&&Math.abs(top-q.top)<15))return;
  boxes.push({left,top,right:left+width});
  g.fillStyle='#081e2ae6';g.fillRect(left,top,width,14);g.fillStyle=color;g.fillText(label,left+width/2,top+11);
  g.beginPath();g.arc(x,y,2,0,2*Math.PI);g.fill();
 }
 if(s.bankExercise)label(S.trainingBank,'TREINO · 4,7 m','#ffe3a9');
 if(mapMode!==4){
  for(const p of S.shoals)label(p,p.name+' '+metres(p.depth),'#ffd4aa');
  if(mapMode===3)for(const p of S.soundings)label(p,metres(p.depth),'#b9def5');
  for(const f of S.fairways)label(f.path[f.name==='T2 · acesso'?2:1],f.name+' '+metres(f.depth),'#9cebd7');
 }

 if(inspectDepth&&depthProbe){
  const x=X(depthProbe.x),y=Y(depthProbe.z);
  g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.stroke();
 }
 g.restore();
}

function chartCoords(c){let w=c.width,h=c.height,cx=s.x,cz=s.z,span=mapMode===0?12*S.NM:mapMode===1?2*S.NM:mapMode===3?1000:mapMode===4?8500:0;if(mapMode===4){
  const data=S.mapAt(s.x,s.z),b=data===S.geo?[data.bounds[0],[data.bounds[1][0],Math.max(data.bounds[1][1],...S.berths.filter(q=>q.group==='T1').map(q=>q.wallZ+q.radius))]]:data.bounds;
  cx=(b[0][0]+b[1][0])/2;cz=(b[0][1]+b[1][1])/2;
  span=Math.max((b[1][0]-b[0][0])*(h-22)/(w-24),b[1][1]-b[0][1])*1.04;
 }if(mapMode===2||mapMode===5){let points=mapMode===5?[...S.allUnits,S.ports.port,s]:[S.ports.port,s,...(s.plot?.points?.length?s.plot.points:Object.values(S.ports))];let xs=points.map(t=>t.x),zs=points.map(t=>t.z),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);cx=(minX+maxX)/2;cz=(minZ+maxZ)/2;span=Math.max(2000,(maxX-minX)*h/w,maxZ-minZ)*1.20;}let scale=Math.min(w-24,h-22)/span;return {w,h,scale,X:x=>w/2+(x-cx)*scale,Y:z=>h/2-(z-cz)*scale,from:(px,py)=>({x:cx+(px-w/2)/scale,z:cz-(py-h/2)/scale})}}
// Follow the vessel even when the chart is closed. A scale deliberately
// selected inside a port takes precedence until this vessel leaves the tile.
let chartVessel=null,chartPort=null,manualScale=false;
function followPortChart(){
 const port=S.localMap(s.x,s.z)?S.mapAt(s.x,s.z):null;
 const switched=chartVessel!==s,entered=chartPort!==port;
 if(switched||entered){
  chartVessel=s;chartPort=port;manualScale=false;
  if(entered){depthProbe=null;inspectDepth=false}
  if(!port){if(mapMode===4||(!switched&&[1,3].includes(mapMode)))mapMode=0;return}
  if(!switched||![1,3].includes(mapMode))mapMode=4;
  else manualScale=true;
 }
 if(!port||manualScale||inspectDepth||addingPoint)return;
 const approaching=S.current(s)[3]==='dock'&&!s.moored;
 if(approaching){
  const d=S.dist(s,S.target(s));
  if(d<=350||(mapMode===3&&d<450))mapMode=3;
  else if(d<=2*S.NM||(mapMode===1&&d<2.2*S.NM))mapMode=1;
  else mapMode=4;
 }
}
function chart(){followPortChart();if(mapMode===4&&!S.localMap(s.x,s.z))mapMode=0;let c=$('chart'),g=c.getContext('2d'),{w,h,X,Y,scale}=chartCoords(c);g.fillStyle='#102d3c';g.fillRect(0,0,w,h);g.strokeStyle='#4e788040';for(let x=8;x<w;x+=22){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=8;y<h;y+=22){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
 chartBottom(g,chartCoords(c));
 if(mapMode!==2&&mapMode!==5&&(S.localMap(s.x,s.z)||S.dist(s,S.anchorage.externo)<4000)){
  const data=S.mapAt(s.x,s.z),labels=[];function putLabel(t,x,y,ink){let width=t.length*5.4;if(x<1||x+width>w||y<10||y>h-3||labels.some(r=>x<r.x+r.w+2&&x+width+2>r.x&&Math.abs(y-r.y)<10))return;labels.push({x,y,w:width});g.fillStyle=ink;g.fillText(t,x,y)}function shape(f,fill,stroke){if(!f.p.length)return;g.beginPath();f.p.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
  shape(S.coast,'#d3c8a6','#9d997d');for(let f of data.features){const color={island:'#84a281',port:'#afb6a5',pier:'#9e9f98',sand:'#e4d0a0',wood:'#a0b091',wetland:'#a9bdac',water:'#335c6a',tank:'#c6c8bf'}[f.type];if(color)shape(f,color)}
  if(mapMode===3||mapMode===4||mapMode===1){for(let r of data.roads){g.beginPath();r.p.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));g.strokeStyle='#8c948588';g.lineWidth=Math.max(.45,r.w*scale);g.stroke()}for(let b of data.buildings)shape(b,'#7f8f8b')}
  if(mapMode!==0){
   g.font='bold 10px system-ui';g.textAlign='left';
   if(data===S.geo){
    const a=S.atlas;
    g.beginPath();a.corners.forEach(([x,z],i)=>i?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z)));
    g.closePath();g.fillStyle='#b65040';g.fill();
    if(mapMode===3)putLabel('ATLAS',X(a.x)-13,Y(a.z)+3,'#fff8cc');
   }
   for(const b of [...S.berths].sort((a,b)=>Number(b.id===s.berthId)-Number(a.id===s.berthId))){
    if((b.group==='Macaé')!==(data===S.macae))continue;
    const active=s.berthId===b.id,p=S.pierPoint(b,0,-b.length/2),q=S.pierPoint(b,0,b.length/2);
    g.beginPath();g.moveTo(X(p.x),Y(p.z));g.lineTo(X(q.x),Y(q.z));g.strokeStyle=active?'#ffbc3b':'#285b67';g.lineWidth=active?4:2;g.stroke();
    if(active||mapMode===3)putLabel(b.name.replace('Imbetiba · Píer ','P'),X(b.wallX)+4,Y(b.wallZ)-3,active?'#fff1a0':'#24494e');
   }
   if(mapMode===3)for(const t of S.launches){g.fillStyle=t.kind==='B-Port'?'#21a466':'#dce9e7';g.fillRect(X(t.x)-2,Y(t.z)-2,4,4)}
  }
  if(mapMode===3){g.font='bold 10px system-ui';for(let q of S.slips){let x=X(q.x),y=Y(q.z);if(x<0||x>w||y<0||y>h)continue;g.fillStyle=q.occupied?'#a95d49':q.id===s.slipId?'#f5c671':'#43836f';g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill();g.fillStyle='#e7e5d7';g.fillText('S'+q.id,x+5,y+3);}}
  if(mapMode!==0){g.font='9px system-ui';g.textAlign='left';for(let f of data.features){if(!f.name||!['port','island','pier'].includes(f.type))continue;
   if(f.type==='pier'&&mapMode!==3)continue;
   if(data===S.macae&&mapMode===4&&f.type!=='island')continue;let p=f.p.reduce((a,b)=>[a[0]+b[0]/f.p.length,a[1]+b[1]/f.p.length],[0,0]);let x=X(p[0]),y=Y(p[1]);if(x<0||x>w||y<0||y>h)continue;g.fillStyle='#243c3e';if(f.type==='island'&&mapMode===4){
    const name=f.name.replace('Ilha da ','').replace('Ilha de ','').replace('Ilha do ','');
    const shift=name==='Francês'?-34:name==='Sul'?-26:0;
    putLabel(name,x+shift,y+(name==='Santana'?16:name==='Sul'?14:name==='Francês'?-5:-9),'#feefc9');continue;
   }
   putLabel(f.name.replace('Terminal ','').replace('Termoelétrica ','').slice(0,23),x+2,y,f.type==='island'?'#fbf3d6':'#243c3e')}}
  for(let b of data.marks){let x=X(b.x),y=Y(b.z);if(x<0||x>w||y<0||y>h)continue;let col=b.colour.includes('red')?'#f45b51':b.colour.includes('green')?'#66ddab':'#e9d17b';g.fillStyle=col;g.strokeStyle='#122e3b';g.lineWidth=.7;g.beginPath();if(b.colour.includes('red')){g.moveTo(x,y-4);g.lineTo(x+3.4,y+3);g.lineTo(x-3.4,y+3);g.closePath()}else{g.rect(x-3,y-3,6,6)}g.fill();g.stroke();if(mapMode===3||mapMode===1||mapMode===4){g.fillStyle='#f3f6f1';g.font='9px system-ui';putLabel(b.name.replace('No ','').slice(0,9),x+4,y-4,'#f3f6f1')}}
  if(data===S.macae&&mapMode===4){const p=S.toLocal(-41.773,-22.38);g.font='bold 10px system-ui';putLabel('Imbetiba',X(p.x)-45,Y(p.z)-8,'#1c3d42')}
 }
 if(mapMode!==2&&mapMode!==5){
  for(const a of Object.values(S.anchorage)){
   const x=X(a.x),y=Y(a.z),ink=a.selectable?'#7fe8c8':'#cfacdc';
   if(Math.abs(x-w/2)>w/2+2200*scale||Math.abs(y-h/2)>h/2+2200*scale)continue;
   g.save();g.setLineDash([4,3]);g.lineWidth=1.4;g.strokeStyle=ink;g.fillStyle=ink+'20';g.beginPath();
   if(a.p.length===1)g.arc(x,y,Math.max(4,80*scale),0,2*Math.PI);
   else a.p.forEach(([u,v],i)=>i?g.lineTo(X(u),Y(v)):g.moveTo(X(u),Y(v)));
   g.closePath();g.fill();g.stroke();g.setLineDash([]);
   const title=a.name.split(' · ').at(-1),size=title.length*6.4+22;
   const left=Math.max(2,Math.min(w-size-2,x-size/2)),top=y-24;
   if(x>=0&&x<w&&top>0&&y<h){g.fillStyle='#0e2635db';g.fillRect(left,top,size,14);g.fillStyle=ink;g.font='bold 10px system-ui';g.textAlign='center';g.fillText(title,left+size/2+6,top+11);
    const ax=left+9,ay=top+7;g.lineWidth=1;g.beginPath();g.arc(ax,ay-3.5,1.25,0,Math.PI*2);g.moveTo(ax,ay-2.2);g.lineTo(ax,ay+4);g.moveTo(ax-3,ay-1);g.lineTo(ax+3,ay-1);g.moveTo(ax-4,ay+1);g.lineTo(ax,ay+4);g.lineTo(ax+4,ay+1);g.stroke()}
   g.restore();
  }
 }
 depthMarks(g,X,Y,w,h);
 function ray(angle,color,dash,len){let a=angle*Math.PI/180;g.strokeStyle=color;g.lineWidth=1.5;g.setLineDash(dash);g.beginPath();g.moveTo(X(s.x),Y(s.z));g.lineTo(X(s.x+Math.sin(a)*len),Y(s.z+Math.cos(a)*len));g.stroke();g.setLineDash([])}
 if(s.plot?.points?.length){
  let {origin,points}=s.plot;g.strokeStyle='#f9c668';g.lineWidth=2.5;g.beginPath();g.moveTo(X(origin.x),Y(origin.z));for(let p of points)g.lineTo(X(p.x),Y(p.z));g.stroke();
  let next=points[0];g.strokeStyle='#f9c668';g.lineWidth=1.4;g.setLineDash([4,4]);g.beginPath();g.moveTo(X(s.x),Y(s.z));g.lineTo(X(next.x),Y(next.z));g.stroke();g.setLineDash([]);
  points.forEach((p,i)=>{let x=X(p.x),y=Y(p.z);if(x<0||x>w||y<0||y>h)return;g.fillStyle='#ffce78';g.strokeStyle='#172e38';g.lineWidth=1.1;g.beginPath();g.moveTo(x,y-5);g.lineTo(x+5,y);g.lineTo(x,y+5);g.lineTo(x-5,y);g.closePath();g.fill();g.stroke();g.fillStyle='#fbe6b5';g.font='10px system-ui';g.fillText(i+1,x+7,y-6)});
 }
 ray(s.h*180/Math.PI,'#80e5c4',[],h/scale*.31);
 if(s.anchor==='fundeado'&&s.anchorWatch&&mapMode===3){
  const x=X(s.anchorWatch.x),y=Y(s.anchorWatch.z);
  g.beginPath();g.moveTo(X(s.x),Y(s.z));g.lineTo(x,y);g.strokeStyle='#ffe9b5';g.stroke();
  g.fillStyle='#ffe9b5';g.fillRect(x-2,y-2,4,4);g.font='bold 10px system-ui';g.fillText('Ferro',x+6,y-5);
 }
 let labels=[],activeId=S.missionIds[S.current(s)[4]]||'port',selectedId=s.plot?.points?.at(-1)?.id,places=[{id:'port',name:'AÇU',...S.ports.port},...S.allUnits];
 places.sort((a,b)=>(Number(b.id===activeId||b.id===selectedId)-Number(a.id===activeId||a.id===selectedId)));
 for(let p of places){let x=X(p.x),y=Y(p.z);if(x<-4||x>w+4||y<-4||y>h+4)continue;let highlighted=p.id===activeId||p.id===selectedId;g.fillStyle=highlighted?'#74edc2':p.type==='fpso'?'#c0a8db':'#a9c5cd';g.beginPath();if(p.type==='fpso'){g.moveTo(x,y-4);g.lineTo(x+4,y);g.lineTo(x,y+4);g.lineTo(x-4,y);g.closePath()}else g.rect(x-3,y-3,6,6);g.fill();
  let label=p.id==='port'?'AÇU':p.id,tw=label.length*5+5,lx=Math.min(w-tw,x+6),ly=Math.max(10,y-4);if(highlighted||!labels.some(q=>Math.abs(q.y-ly)<12&&lx<q.x+q.w+4&&lx+tw>q.x)){g.fillStyle=highlighted?'#b6ffdb':'#c6d8de';g.font=highlighted?'bold 10px system-ui':'9px system-ui';g.textAlign='left';if(lx+tw>w)lx=x-tw-6;g.fillText(label,lx,ly);labels.push({x:lx,y:ly,w:tw})}
  if((mapMode===1||mapMode===3)&&p.id!=='port'){for(let radius of [250,500]){g.beginPath();g.strokeStyle=radius===500?'#e2c382':'#75c8a8';g.lineWidth=.9;g.arc(x,y,radius*scale,0,Math.PI*2);g.stroke()}}
 }
 if(mapMode!==2)for(let [id,p] of Object.entries(s.approachPlans)){if(!s.clearance[id])continue;let x=X(p.x),y=Y(p.z);if(x<-10||x>w+10||y<-10||y>h+10)continue;g.strokeStyle='#83efd0';g.lineWidth=2;g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.stroke();if(mapMode===3){g.fillStyle='#83efd0';g.font='9px system-ui';g.fillText(p.side+' · '+p.crane+' · '+degrees(p.h*180/Math.PI),x+8,y+3)}}
 if(mapMode!==2&&mapMode!==5)for(let t of S.nearbyTraffic(s,mapMode===1?5*S.NM:20*S.NM)){let x=X(t.x),y=Y(t.z);if(x<0||x>w||y<0||y>h)continue;g.save();g.translate(x,y);g.rotate(t.h);g.fillStyle='#c4d4df';g.beginPath();g.moveTo(0,-4);g.lineTo(3,4);g.lineTo(-3,4);g.closePath();g.fill();g.restore()}
 g.save();g.translate(X(s.x),Y(s.z));g.rotate(s.h);g.fillStyle='#ffca7e';g.beginPath();g.moveTo(0,-8);g.lineTo(5,6);g.lineTo(0,3);g.lineTo(-5,6);g.fill();g.restore();
 if(inspectDepth&&depthProbe&&!$('oceanSource').hidden){
  g.beginPath();g.arc(X(depthProbe.x),Y(depthProbe.z),6,0,Math.PI*2);g.lineWidth=2;g.strokeStyle='white';g.stroke();
 }
 txt('mapScale',['Local 12 MN','Aproximação 2 MN','Derrota inteira','Manobra 1 km',S.mapAt(s.x,s.z)===S.macae?'Macaé · Imbetiba':'Açu T2 · área local','Oceânica · ANP'][mapMode]);
 let next=refreshRoute(),pts=s.plot?.points||[],last=pts.at(-1),remain=routeDistance(),selectedUnit=last?.id&&last.id!=='port'?S.unitCenter(last.id):null;
 txt('plotInfo',addingPoint?'Toque na carta para inserir um ponto antes do destino.':next?selectedUnit?'Unidade: '+selectedUnit.id+' · '+formatDistance(S.approachDistance(s,selectedUnit.id))+' | '+(next.wait?'Espera sugerida':next.work?'Posição DP':'Próximo: '+next.name):'Destino: '+last.name+(pts.length>1?' · próximo: '+next.name:''):'Toque em uma plataforma ou escolha o destino.');
 txt('routeLeg',next?(next.lateral?'MANOBRA LATERAL · ':'RUMO '+degrees(plannedHeading)+' · ')+formatDistance(S.dist(s,next))+(pts.length>1?' · total '+formatDistance(remain):''):'');$('routeLeg').hidden=!next;
 $('plotGo').hidden=!next||!!next.lateral;$('clearPlot').hidden=!next;$('plotNext').hidden=pts.length<2;txt('plotAdd',addingPoint?'Cancelar ponto':'+ Ponto');active('plotAdd',addingPoint);
 let near=S.localMap(s.x,s.z),ll=S.toGeo(s.x,s.z);$('geoLabel').hidden=false;txt('geoLabel',Math.abs(ll.lat).toFixed(5)+'° '+(ll.lat<0?'S':'N')+' · '+Math.abs(ll.lon).toFixed(5)+'° '+(ll.lon<0?'W':'E'));$('geoAttribution').hidden=!near;
 // Scale bar everywhere, with values chosen from the visible map scale.
 let unit=[100,500,1000,1852,9260,18520,92600,185200].filter(v=>v*scale<=82).at(-1)||100;
 g.strokeStyle='#bcd7da';g.lineWidth=1.6;g.beginPath();g.moveTo(9,h-11);g.lineTo(9+unit*scale,h-11);g.stroke();g.fillStyle='#d4e6e5';g.font='9px system-ui';g.fillText(unit>=1852?(unit/S.NM)+' MN':unit+' m',9,h-15);
}
$('mapScale').onclick=()=>{manualScale=true;depthProbe=null;mapMode=(mapMode+1)%6;if(mapMode===4&&!S.localMap(s.x,s.z))mapMode=5;chart()};
$('chart').addEventListener('pointerdown',e=>{let c=$('chart'),r=c.getBoundingClientRect(),coords=chartCoords(c),px=(e.clientX-r.left)*c.width/r.width,py=(e.clientY-r.top)*c.height/r.height,p=coords.from(px,py);
 if(inspectDepth){depthProbe=p;chart();return}
 if(addingPoint){plotPoint({...p,name:'Ponto manual'},true);toast('Ponto intermediário adicionado.');return}
 if(mapMode!==2&&mapMode!==5){
  const a=Object.values(S.anchorage).find(a=>S.inZone(p,a.id)||Math.hypot(coords.X(a.x)-px,coords.Y(a.z)-17-py)<16);
  if(a){if(a.selectable)plotTo(a.id);else toast(a.name+' · área especial, indisponível para esta missão.');return}
 }
 let candidates=[{id:'port',...S.ports.port},...S.allUnits].map(u=>({u,d:Math.hypot(coords.X(u.x)-px,coords.Y(u.z)-py)})).sort((a,b)=>a.d-b.d);
 if(candidates[0]?.d<=15){plotTo(candidates[0].u.id);return}if(S.localMap(p.x,p.z)&&S.terrainDepth(p.x,p.z,0)>0){toast('Ponto em terra no cenário. Escolha a água.');return}plotPoint({...p,name:'Ponto manual'});toast('Ponto traçado · rumo '+degrees(plannedHeading)+'.');
});
$('clearPlot').onclick=()=>{s.plot=null;addingPoint=false;refreshRoute();save();chart()};
function formatDistance(m){return m>=1852?(m/S.NM).toFixed(m>100*S.NM?0:2)+' MN':m.toFixed(0)+' m'}
function checkForm(kind){
 const items=S.entryChecks[kind];
 return '<div class="vhfTitle">Checklist de entrada · <span id="checkCount">0 / '+items.length+'</span></div>'+
  items.map((line,i)=>'<button class="vhfCheck" id="check'+i+'" aria-pressed="false">'+line+'</button>').join('')+
  '<p id="checkWhy"></p><button class="primary" id="authorize" disabled>Tudo em ordem · solicitar entrada</button>'+
  '<button id="delayEntry">Há pendências · aguardar fora</button>';
}
let radioAnswers=[];
function refreshChecks(id){
 const block=S.entryBlock(s,id),ready=radioAnswers.every(Boolean);
 txt('checkCount',radioAnswers.filter(Boolean).length+' / '+radioAnswers.length);
 txt('checkWhy',block||(ready?(id==='port'?'Conferência concluída. Responda pelo VHF.':'Conferência concluída. Envie por e-mail.'):'Confirme cada item para solicitar a entrada.'));
 $('authorize').disabled=!!block||!ready;
}
function bindChecks(id){
 const port=id==='port',p=port?S.portCall(s):null;
 if(!port)txt('authorize','Enviar checklist por e-mail');
 radioAnswers=S.entryChecks[port?'port':'offshore'].map(()=>false);
 radioAnswers.forEach((_,i)=>{
  const b=$('check'+i);
  b.onclick=()=>{radioAnswers[i]=!radioAnswers[i];b.setAttribute('aria-pressed',String(radioAnswers[i]));refreshChecks(id)};
 });
 $('delayEntry').onclick=()=>{if(!S.entryBlock(s,id))transmit(['delay',port?'portWait':'unitWait']);close();toast('Entrada pendente · retome o checklist pelo VHF.')};
 $('authorize').onclick=()=>{
  if(!port){
   if(!S.submitCheck(s,id,radioAnswers)){refreshChecks(id);return}
   transmit(['email','review']);missionExpanded=false;close();save();update();
   toast('Checklist enviado por e-mail · aguarde fora dos 500 m.');return;
  }
  if(!S.authorize(s,id,radioAnswers)){refreshChecks(id);return}
  transmit(['entry',clearanceVoice(p,s.approachPlans[id])]);
  missionExpanded=false;close();save();update();
  toast(port?p.station+' · entrada liberada para '+p.berth:'Entrada nos 500 m autorizada · '+planText(s.approachPlans[id]));
 };
 refreshChecks(id);
}
function portDelay(p){
 if(p.closed||!(p.ready>s.seconds))return p.hold;
 const min=Math.ceil((p.ready-s.seconds)/60);
 return p.hold+' · '+(min>=60?Math.floor(min/60)+'h ':'')+min%60+' min';
}
function portRadio(){
 const p=S.portCall(s);
 if(!p?.inRange){toast('VHF de entrada a até 6 MN do berço.');return}
 const ll=S.toGeo(s.x,s.z),cog=S.course(s),min=S.shipMinutes(s);
 const info='PSV · '+String(Math.floor(min/60)).padStart(2,'0')+'h'+String(min%60).padStart(2,'0')+
  ' · '+(-ll.lat).toFixed(4)+'° S · '+(-ll.lon).toFixed(4)+'° W<br>COG '+(cog==null?'—':degrees(cog))+
  ' · SOG '+(S.groundSpeed(s)*1.94384).toFixed(1)+' kn · calado '+metres(S.actualDraft(s),1)+
  '<br>Destino · '+p.berth+' · '+formatDistance(p.d)+'<br>Avarias · '+(s.damage||0)+'%';
 radioOpenId=null;
 if(modalMode!=='portRadio'&&!radioSpeaking)callStation(p.cleared?clearanceVoice(p):p.arrived?p.hold?'queue':'portCheck':vhfPort(p));
 popup(p.station+' · VHF '+p.channel,'<p>'+info+'</p>'+
  (p.cleared?'<p class="vhfTitle">Entrada liberada · '+p.berth+'</p>':p.arrived?
   (p.hold?'<p class="vhfTitle">'+portDelay(p)+'</p><p>Siga para o fundeio '+S.anchorage[p.zone].name+'. Aguarde a chamada do porto para solicitar entrada.</p><button id="goWait" class="primary">Traçar para o fundeio</button>':
   '<p>'+(p.wait?'É a sua vez.':'Chegada recebida.')+' Confirme a prontidão para entrar.</p>'+checkForm('port')):
   '<button id="portHail" class="primary">Informar chegada e intenção de atracar</button>')+
  '<p>Procedimento adaptado para a missão. Sem uso operacional.</p>','portRadio');
 if(!p.arrived)$('portHail').onclick=()=>{if(S.hailPort(s)){transmit([vhfPort(p)==='acu'?'callAcu':'callMacae',S.portCall(s)?.hold?'queue':'portCheck']);save();portRadio();update()}else toast('Fora do alcance de chamada.')};
 else if(p.hold)$('goWait').onclick=()=>{close();plotTo(p.zone);update()};
 else if(!p.cleared)bindChecks('port');
}
function radioUnit(){return s.slipId||S.portCall(s)?null:S.operationalUnit(s)}
function reviewText(q){
 if(q.status==='busy')return 'Bordo '+q.side+' ocupado · '+Math.ceil((q.available-s.seconds)/60)+' min';
 if(q.status==='pending')return S.entryBlock(s,q.id)||'Conferindo a entrada';
 return 'Checklist em conferência · aguarde fora dos 500 m';
}
function planText(p){return 'Proa '+degrees(p.h*180/Math.PI)+' · Plataforma a '+(p.side==='BB'?'bombordo':'boreste')+' · guindaste de '+p.crane}
function radio(id=radioUnit()){if(S.portCall(s)){portRadio();return}if(!id||typeof id!=='string'){id=radioUnit()}if(!id){toast('Nenhuma unidade offshore operacional selecionada.');return}if(S.hourRange(s,id)){
  const sent=s.hourOut?.id===id;
  radioOpenId=id;
  popup('VHF · '+S.missionIds[id],'<p>'+S.missionIds[id]+', aqui PSV Offshore. Informo uma hora fora.</p>'+
   (sent?'<p>Compreendido. Quando estiver próximo, faça o teste de deriva e informe o resultado.</p>':
    '<button id="hourHail" class="primary">Informar uma hora fora</button>'),'radio');
  if(!sent)$('hourHail').onclick=()=>{
   if(S.hourCall(s,id)){transmit([id==='f'?'hour65':'hourOut','hourAck']);save();radio(id);update()}
   else{close();toast('Confira a distância da plataforma.')}
  };
  return;
 }
 if(!S.radioInRange(s,id)){toast('VHF de deriva disponível a até 2 MN.');return}const opening=modalMode!=='radio';radioOpenId=id;
 let t=s.driftTest?.id===id?s.driftTest:null,rp=s.driftReports[id],p=s.approachPlans[id],authorized=s.clearance[id],body='<div class="item"><span>Distância à referência da unidade<small>Mesma distância da missão e da carta</small></span><b id="radioDistance">'+formatDistance(S.approachDistance(s,id))+'</b></div>';
 if(opening&&authorized&&p&&!radioSpeaking)callStation(clearanceVoice(null,p));
 if(s.review?.id===id){
  body+='<p>Checklist enviado por e-mail.</p><p id="reviewText">'+reviewText(s.review)+'</p><p>Aguarde a autorização fora dos 500 m.</p><button id="vhfDone">Acompanhar no passadiço</button>';
 }else if(p){
  body+='<p><b>'+S.ports[id].name+'</b> · '+(authorized?'Entrada autorizada. Posição DP na carta.':'Deriva recebida. Aguarde fora dos 500 m.')+'</p>'+
   (rp&&Number.isFinite(p.set)?'<p>Deriva para '+degrees(p.set*180/Math.PI)+' · '+(Math.hypot(rp.x,rp.z)*1.94384).toFixed(2)+' nós · face '+p.unitSide+' da unidade</p>':'')+
   '<div class="item">'+planText(p)+'</div>'+
   (authorized?'<button id="vhfDone" class="primary">Entendido</button>':checkForm('offshore'));
 }else if(rp){body+='<p><b>Teste concluído.</b> Informe o resultado medido à unidade para receber a ordem de operação.</p><div class="item"><span>Deriva medida</span><strong>'+rp.speed.toFixed(2)+' nós</strong></div><div class="item"><span>Direção da deriva (para)</span><strong>'+degrees(rp.heading)+'</strong></div><div class="list"><button id="reportDrift" class="primary" '+(!S.outsideZone(s,id)?'disabled':'')+'>Informar deriva à plataforma</button><button id="redoDrift">Refazer teste</button></div>';
 }else if(t?.status==='running'){body+='<p>Teste em andamento. O jogo mede a mudança real de posição por 60 segundos de navegação simulada.</p><div class="item"><span>Tempo de teste</span><strong id="driftClock">'+Math.floor(t.elapsed)+' / 60 s</strong></div><div class="bar"><i id="driftBar" style="width:'+t.elapsed/60*100+'%"></i></div><div class="list"><button id="vhfDone">Acompanhar no passadiço</button><button id="cancelDrift">Cancelar teste</button></div>';
 }else{let why=S.driftConditions(s,id,true);body+='<p><b>'+S.ports[id].name+':</b> embarcação de apoio, realize o teste entre 2 MN e o limite externo dos 500 m. Informe a deriva para que possamos definir o bordo e o guindaste.</p>'+(t?.status==='cancelled'?'<p class="warning">'+t.msg+'</p>':'')+'<p id="driftWhy">'+(why||'Condições de jogo atendidas. O teste mede 60 segundos simulados.')+'</p><button id="startDrift" class="primary" '+(why?'disabled':'')+'>Informar chegada e iniciar teste de deriva</button><p>A até 1.000 m da unidade, a manobra ocorre em tempo real.</p>';}
 body+='<p style="margin-top:12px">Procedimento e critérios fictícios do jogo, não instrução de operação real.</p>';popup('VHF · '+S.ports[id].name,body,'radio');
 if($('startDrift'))$('startDrift').onclick=()=>{let a=S.startDrift(s,id);toast(a.msg);if(a.ok){transmit(['drift','standby']);save();radio(id);update()}};
 if($('redoDrift'))$('redoDrift').onclick=()=>{let a=S.startDrift(s,id);toast(a.msg);if(a.ok){transmit(['drift','standby']);save();radio(id);update()}};
 if($('cancelDrift'))$('cancelDrift').onclick=()=>{S.cancelDrift(s);transmit(['cancel']);radio(id);update()};
 if($('reportDrift'))$('reportDrift').onclick=()=>{if(S.reportDrift(s,id)){transmit(['report','unitCheck']);save();radio(id);update()}else toast('Informe a deriva entre 500 m e 2 MN da unidade.')};
 if(p&&!authorized&&!s.review)bindChecks(id);
 if($('vhfDone'))$('vhfDone').onclick=close;
}
$('radioBtn').onclick=()=>S.portTask(s)?portService():radio();
function update(){
 if(radioShip!==s||radioSpeaking&&!radioPreview&&(s.rescue||s.balance?.loss)){
  stopVoices();radioShip=s;radioNotified='';
 }
 if(modalMode==='ais'&&Math.abs(s.navSeconds-lastAIS)>=.7)refreshAIS();
 yardHud();stabilityHUD();const bridge=cam===1||cam===6;document.body.classList.toggle('bridge-helm',bridge||cam===0||cam===11||thrOpen&&cam!==10);instrumentPanels();viewHalfTan=Math.tan((bridge?helmFov:60)*Math.PI/360);$('fovToggle').hidden=!bridge;txt('fovToggle',helmFov+'°');walkHud();refreshRoute();let st=S.current(s),type=st[3],t=S.target(s);txt('title',campaign?(practiceMode==='atlas'?'Navship · Dique ATLAS':practiceMode==='boats'?'F11 · Lanchas de apoio':practiceMode==='pier'?S.berthById(s.berthId).name:practiceMode==='macae'?'Macaé · Imbetiba':practiceMode==='port'?'Treino no Porto do Açu':practiceMode==='offshore'?'Treino de aproximação':practiceMode==='route'?'Treino de navegação · P-25':practiceMode==='tide'?'Açu · '+(S.tidalStream(s)?.phase>0?'Enchente':'Vazante'):practiceMode==='visual'?(s.dp?'Inspeção visual · treino DP':'Inspeção visual · PSV'):practiceMode==='slip'?'Treino · Slip '+s.slipId:practiceMode==='overview'?'Porto do Açu · visão aérea':'Treino de manobra'):st[0]);txt('desc',campaign?(practiceMode==='tide'?'Compare 20° de leme por 15 segundos. A potência inicial varia para começar a 6 nós sobre o fundo. Veja a corrente na sonda.':practiceMode==='port'?'Treino independente de manobras e cabos, sem carregamento. Na viagem principal, o embarque das cargas ocorre antes de desamarrar.':practiceMode==='pier'?'Manobre por '+s.berthSide+' e alinhe a proa em '+degrees(t.h*180/Math.PI)+'. Reduza a velocidade junto às defensas.':practiceMode==='slip'?'Ordem do terminal: atracar por '+(S.slipById(s.slipId).side==='BB'?'bombordo':'boreste')+'. Alinhe a proa para o canal, entre de ré e aproxime a defensa.':'Treino independente. As alterações não afetam sua viagem.'):st[1]);txt('number',campaign?'LIVRE':Math.min(s.stage+1,13)+' / 13');txt('practiceBtn',campaign?'Retomar':'Treino');let unit=S.displayUnit(s),work=S.workMarker(s),next=s.plot?.points?.[0],summary='';
 if(unit){txt('distance',unit.id+' · '+formatDistance(S.approachDistance(s,unit.id))+' · '+degrees(S.bearing(s,unit)));
 if(work&&!s.berthId&&work.id!=='port')summary='Posição DP · '+dpDistance(S.dist(s,work))+' / '+S.dpRadius+' m'+' · '+degrees(S.bearing(s,work));
 else if(next)summary=(next.wait?'Espera sugerida':next.lateral?'Manobra lateral':'Próx. ponto')+' · '+formatDistance(S.dist(s,next))+' · '+degrees(plannedHeading);
 }else{txt('distance',campaign&&practiceMode==='free'?'Treino livre':campaign&&practiceMode==='atlas'?'ATLAS · dique emerso':campaign&&practiceMode==='boats'?'F11 · apoio':campaign&&practiceMode==='overview'?'B-Port · 9 gavetas':formatDistance(S.dist(s,t))+' · '+degrees(S.bearing(s,t)));if(next)summary=(next.lateral?'Manobra lateral':'Próx. ponto')+' · '+formatDistance(S.dist(s,next))+' · '+degrees(plannedHeading);}
 if(s.berthId){
  const b=S.berthById(s.berthId),d=S.pierFrame(b,s),g=S.pierGap(b,s);
  if(!campaign&&type==='dock'){txt('title',b.name);txt('desc','Deixe o ferro pronto e aproxime por '+s.berthSide+' para passar os cabos.')}
  summary=s.berthSide+' · Proa '+degrees(t.h*180/Math.PI)+(Math.abs(d.z)<b.length/2&&g<30?' · Defensas '+metres(Math.max(0,g),1):' · '+formatDistance(S.dist(s,t)));
 }
 const gap=S.quayGap(s.x,s.z,s.h);
 if(!s.berthId&&!s.slipId&&gap>=-1e-5&&gap<15&&Math.abs(S.dockFrame(s.x,s.z).z)<65){
  summary=gap<.04?'Nas defensas · T2':'Defensas · '+metres(gap,2);
 }
 txt('routeSummary',summary);$('routeSummary').hidden=!summary;txt('target','Alvo: '+t.name);txt('heading',String((Math.round(s.h*180/Math.PI)+360)%360).padStart(3,'0')+'°');let cog=S.course(s);txt('courseLabel','COG '+(cog===null?'—':degrees(cog)));txt('speed',(S.groundSpeed(s)*1.94384).toFixed(1));let motion=S.bodyMotion(s),actualSpeed=S.groundSpeed(s),actualDirection=actualSpeed<.08?'parado':Math.abs(motion.long)>Math.abs(motion.side)&&Math.abs(motion.long)>.16?(motion.long>0?'avante':'ré'):Math.abs(motion.side)>.16?(motion.side>0?'BE':'BB'):'deriva';txt('motionLabel','nós · '+((s.contact||s.trafficContact)&&actualSpeed<.08?'bloqueado':actualDirection));txt('runLabel',practiceMode==='tide'?'Na água '+(s.u*1.94384).toFixed(1)+' kn':'Percorrido '+formatDistance(s.runMetres||0));txt('mode',s.mooringOp?(s.mooringOp.mode==='tie'?'AMARRANDO':'SOLTANDO'):s.moored?'AMARRADO':s.anchor==='fundeado'?'FUNDEADO':s.dp?'DP '+(s.dpDrive?.load||0)+'%':s.guide?'PA '+degrees(s.setHeading):s.azMode?'AZIMUTAL':'MANUAL');let cur=S.currentVector(s),wx=seaWeather(s);txt('weatherlabel','Cor. '+(Math.hypot(cur.x,cur.z)*1.94384).toFixed(1)+' · Vento '+wx.knots+' kn');$('weatherlabel').title=seaInfo();txt('waveRead',practiceMode==='tide'?'Cor. para '+degrees(Math.atan2(cur.x,cur.z)*180/Math.PI):'Mar '+metres(wx.height)+' · '+degrees(wx.from));if(modalMode==='settings'&&$('skyInfo'))txt('skyInfo',seaInfo());let m=S.shipMinutes(s);if(modalMode==='crew')updateWatch();if(modalMode==='onboard'&&$('watchMenu'))txt('watchMenu','Turma '+S.dutyWatch(s)+' de serviço');txt('clock',String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0'));let tf=S.timeFactor(s,held),sf=S.serviceFactor(s,held);txt('factorlabel',sf>tf?'Serviço ×'+sf+' · mar ×'+tf:'×'+tf);txt('clockMobile',$('clock').textContent+' · ×'+sf+(sf>tf?' (mar ×'+tf+')':''));txt('timeTop','⏱ ×'+sf+(sf<s.factor||sf>tf?'*':''));$('timeTop').setAttribute('aria-label','Tempo ×'+sf+(sf>tf?' de serviço; navegação ×'+tf:sf<s.factor?' (selecionado ×'+s.factor+')':'')+' · escolher aceleração');txt('time','⏱ Tempo ×'+sf);let command=s.throttle;txt('viewMotion',s.dp?'DP':s.guide?'PA '+degrees(s.setHeading):s.azMode?'AZ '+Math.round((s.power[0]+s.power[1])/2)+'%':(command>0?command+'% AV':command<0?-command+'% RÉ':'NEUTRO'));txt('thrust',command===0?'NEUTRO':Math.abs(command)+'% '+(command<0?'RÉ':'AVANTE'));$('thrustbar').style.left=(command<0?50+command/2:50)+'%';$('thrustbar').style.width=Math.abs(command)/2+'%';$('thrustbar').style.background=command<0?'#ff9d86':'#77e0bc';const order=Math.round(s.rudderOrder||0),actual=Math.round(s.rudder);txt('rudder',order===actual?actual+'°':order+'°→'+actual+'°');$('rudder').title='Ordem '+order+'° · leme efetivo '+actual+'°';$('dial').style.transform='rotate('+(s.rudder*2-90)+'deg)';if(manetePointer===null)manete.value=s.throttle;active('guide',s.guide);active('dp',s.dp);txt('dp',s.dp?'Sair DP':'DP');txt('azDp',s.dp?'Sair DP':'DP');txt('anchor','⚓ '+s.anchor);txt('engine','▥ Máquinas '+s.engines.filter(Boolean).length+'/2');txt('camera','◉ '+(cam===1?'Vante':cam===6?'Ré':cam===11?(sternFocus===3?'Ferro':sternFocus===2?'Fundo':'Popa'):names[cam]));$('bridgeSwitch').hidden=cam!==1&&cam!==6;
 $('stationKeys').hidden=(cam!==1&&cam!==6)||!!wing;
 txt('stationToggle',consoleView?'Janela':'Sentar');
 txt('standUp',consoleView?'Levantar':'A pé');
 if(cam===10&&walker.level===3)txt('walkLevel',walkNames[3]+' · '+watchPilot().name);
 if($('stationKeys').hidden&&screenPage>=0)scopePage(-1);
 txt('bridgeSwitch',wing?'Centro':cam===6?'↺ Vante':'↺ Ré');for(const side of [-1,1]){let b=$(side<0?'wingBB':'wingBE');b.hidden=cam!==1&&cam!==6;b.classList.toggle('active',wing===side)}txt('role',S.roles[s.role][0]+' ▾');txt('career','Carreira · '+s.xp+' XP');$('progress').style.width=s.stage/13*100+'%';txt('msg',s.trafficContact?'CONTATO · '+s.trafficContact+' · avaria '+s.damage+'% · afaste o casco':s.contact?'CONTATO COM ESTRUTURA · recue ou afaste o casco':(s.mooringOp?'':s.berthId&&practiceMode==='pier'?(s.moored?'Amarrado · '+S.berthById(s.berthId).name:S.berthCheck(s)):s.slipId?(s.moored?'Amarrado no slip':S.slipAssessment(s)):S.propulsionBlock(s)||S.reason(s))||(s.pump?'Transferência em andamento.':s.incidents?'Ocorrências: '+s.incidents:''));let ru=radioUnit(),dt=s.driftTest,op=ru?s.approachPlans[ru]:null;$('radioBtn').hidden=!ru;
 const call=S.portCall(s),inRange=call?call.inRange:ru&&S.radioInRange(s,ru);
 if(call)$('radioBtn').hidden=false;
 const early=!call&&S.hourRange(s,ru);
 $('radioBtn').disabled=!inRange&&!early;
 txt('radioBtn',early?'VHF 1h':inRange&&!(call?call.cleared:s.clearance[ru])?'VHF ●':'VHF');
 if(call?.wait&&call.inRange&&radioNotified!==call.key+(call.hold||'-open')){
  radioNotified=call.key+(call.hold||'-open');
  if(modalMode==='portRadio')portRadio();
  if(!radioSpeaking)callStation(call.hold?'queue':'turn');
  toast(call.station+(call.hold?' · '+call.hold+' · fundeio '+S.anchorage[call.wait].name:' · sua vez · solicite entrada por VHF'));
 }else if(call?.inRange&&!call.cleared&&!call.wait&&radioNotified!==call.key){
  radioNotified=call.key;callStation(call.arrived?'portCheck':vhfPort(call));toast(call.station+' · informe a chegada pelo VHF '+call.channel);
 }
 if(modalMode==='portRadio'&&!call?.hold&&$('authorize'))refreshChecks('port');
 if(modalMode==='radio'&&s.review&&$('reviewText'))txt('reviewText',reviewText(s.review));
 if(modalMode==='radio'&&radioOpenId&&$('authorize'))refreshChecks(radioOpenId);
 if(!call&&inRange&&!s.rotation?.recall&&!s.clearance[ru]&&radioNotified!==ru){radioNotified=ru;toast('VHF · informe chegada a '+S.missionIds[ru]+' e início da deriva.')}
 let opText=s.mooringOp?S.mooringLabel(s):anim?liftPhase(anim.elapsed/LIFT_DURATION)+' · '+Math.floor(anim.elapsed)+'/'+LIFT_DURATION+' s':s.moored?'● '+s.mooringLines.filter(Boolean).length+'/4 cabos fixados':dt?.status==='running'?'Teste de deriva · '+Math.floor(dt.elapsed)+' / 60 s':ru&&s.driftReports[ru]&&!op?'Deriva medida · informe pelo VHF':op?(s.clearance[ru]?'Entrada autorizada · ':'Ordem pendente · ')+planText(op):s.slipId?'Ordem do cais · Slip '+s.slipId+' · '+(S.slipById(s.slipId).side==='BB'?'bombordo':'boreste'):s.berthSide?'Ordem do cais · '+(s.berthSide==='BE'?'boreste':'bombordo'):'';txt('opStatus',opText);$('opStatus').hidden=!opText;
 if(modalMode==='radio'&&dt){if($('driftClock')&&dt.status==='running'){txt('driftClock',Math.floor(dt.elapsed)+' / 60 s');$('driftBar').style.width=dt.elapsed/60*100+'%'}else if($('driftClock')&&dt.status!=='running')radio(dt.id)}
 if(modalMode==='radio'&&radioOpenId){let rid=radioOpenId,rd=$('radioDistance');if(rd)txt('radioDistance',formatDistance(S.approachDistance(s,rid)));for(let button of ['reportDrift','redoDrift'])if($(button))$(button).disabled=!S.outsideZone(s,rid)||!S.radioInRange(s,rid)}
 if(modalMode==='radio'&&$('startDrift')&&radioOpenId){let why=S.driftConditions(s,radioOpenId,true);$('startDrift').disabled=!!why;txt('driftWhy',why||'Condições de jogo atendidas. O teste mede 60 segundos simulados.')}
if(!inRange)radioNotified='';if(s.collisionCount!==lastCollision){if(s.collisionCount>lastCollision)toast(s.balance?.breaches.at(-1)?.area?'Casco aberto · entrada de água':'Colisão simulada · avaria '+s.damage+'%');lastCollision=s.collisionCount;}txt('action',s.mooringOp?(s.mooringOp.manual&&s.mooringOp.waiting?(s.mooringOp.mode==='tie'?'Passar cabo':'Soltar cabo'):'Aguarde…'):anim?'Cancelar içamento':(type==='dp'&&ru&&!s.clearance[ru])?'VHF · deriva':campaign?(['pier','slip'].includes(practiceMode)?(s.moored?'Desamarrar':'Amarrar'):practiceMode==='port'?(s.moored?'Desamarrar':s.anchor!=='pronto'?'Preparar ferro':'Amarrar'):type==='dp'?'Confirmar posição':'Voltar à missão'):type==='transfer'?(s.volume>=600?'Confirmar volume':s.pump?'Pausar':'Iniciar transferência'):st[2]);$('action').disabled=!!s.mooringOp&&(!s.mooringOp.manual||!s.mooringOp.waiting);document.body.classList.toggle('line-work',!!s.mooringOp);document.body.classList.toggle('lift-work',!!anim);document.body.classList.toggle('bag-work',!!s.voyage&&(['crew','stores','waste'].includes(type)||practiceMode==='bags'));document.body.classList.toggle('crew-work',!!s.mooringOp?.manual);let expanded=missionExpanded||type==='transfer';$('mission').classList.toggle('compact',!expanded);txt('missionMore',expanded?'Recolher ▴':'Detalhes ▾');
let extra=type==='load'?s.cargo.filter(x=>x===1).length+'/5 volumes a bordo':type==='unload'?s.cargo.filter(x=>x===2).length+'/5 volumes entregues':type==='dp'||type==='hose'?((ru?'Zona '+(S.approachDistance(s,ru)<=250?'250 m':S.approachDistance(s,ru)<=500?'500 m':'externa')+' · '+(s.clearance[ru]?'entrada autorizada':'autorização pendente')+' · ':'')+(S.stable(s)?'● DP estável':'○ DP não estabilizado')):'';
if(type==='transfer'){if(!$('flow')){$('extra').innerHTML='<label id="flowlabel" for="flow"></label><input id="flow" type="range" min="25" max="100" step="25" value="'+s.rate+'"><div class="bar"><i id="volbar"></i></div><span id="voltext"></span>';$('flow').oninput=e=>s.rate=+e.target.value}txt('flowlabel','Vazão de jogo: '+s.rate+' m³/h · máx. 100');$('volbar').style.width=s.volume/6+'%';txt('voltext',s.volume.toFixed(1)+' / 600 m³ · faltam '+((600-s.volume)/s.rate).toFixed(2)+' h sim.')}else txt('extra',extra);
if(modalMode==='career'&&s.task&&$('taskprogress')){$('taskprogress').firstElementChild.style.width=s.task.progress*100+'%';$('taskFinish').disabled=!s.task.ready}azUI();thrusterUI();if(s.serviceOrder)serviceHUD();if(s.voyage)voyageUI();rotationHUD();rescueHud();

 if(practiceMode==='freight'&&!anim&&['take','supplyIn'].includes(type))txt('action',st[2]);
 if(practiceMode==='rig'&&!anim){txt('action','Voltar à missão');txt('title','Treino de eslinga · '+S.ports[s.voyage.unit].name);txt('desc','Confira a carga ou volte à viagem salva.')}
 rigHUD();refreshCCM();sonarHUD();dpTelemetry();stationHUD();refreshTimeMenu();
 $('action').hidden=false;
 if(!anim&&!s.mooringOp&&!s.rescue&&!s.grounded&&!s.trial&&!s.balance?.loss){
  const tie=!s.moored&&(type==='dock'||campaign&&['pier','slip','port'].includes(practiceMode));
  if(tie&&S.dist(s,t)>S.mooringRange&&$('action').textContent!=='Preparar ferro'){
   $('action').hidden=true;$('action').disabled=true;
   txt('msg','Aproxime-se a até 50 m do ponto de amarração.');
  }else if(type==='dp'&&ru&&!inRange&&!s.clearance[ru]){
   $('action').disabled=true;
   txt('msg','VHF de deriva disponível a até 2 MN da plataforma.');
  }
 }
 if(type==='dock'&&call?.inRange&&!call.cleared&&!$('action').hidden&&!s.grounded&&!s.rescue&&!s.trial&&!s.balance?.loss){
  txt('action',call.arrived?'Checklist VHF':'VHF · chegada');
 }
 if(type==='dp'&&ru&&op&&!s.clearance[ru])txt('action',s.review?'Consultar VHF':'Checklist VHF');
 if(early){
  txt('action',s.hourOut?.id===ru?'VHF · ciente':'Uma hora fora');
  $('action').disabled=false;txt('msg','Teste de deriva a até 2 MN, fora dos 500 m.');
 }
 if(practiceMode==='dockyard'&&!S.dockCycle(s)){
  txt('action','Retomar');txt('distance','ATLAS · serviço concluído');
  $('mission').classList.toggle('has-task',!missionExpanded);
 }
 if(call?.cleared&&s.anchor==='fundeado'){
  txt('watchLine','Entrada liberada · suspender ferro ›');$('watchLine').hidden=false;$('watchLine').onclick=anchor;
 }
 if(call?.wait&&!s.rescue&&!s.grounded&&!s.balance?.loss){
  const zone=S.anchorage[call.wait];
  txt('title',call.hold?portDelay(call):'Sua vez · '+call.station);
  txt('desc',call.hold?'Aguarde no fundeio. Destino mantido · '+call.berth:'Solicite a entrada pelo VHF '+call.channel+'.');
  txt('distance',zone.name+' · '+formatDistance(S.dist(s,zone)));
  txt('routeSummary',zone.name+' · '+degrees(S.bearing(s,zone))+' · '+formatDistance(S.dist(s,zone)));
  txt('target','Alvo · '+zone.name);txt('msg',call.hold?'Aguarde a chamada do porto.':'Refaça o checklist de entrada.');
  $('action').hidden=true;
 }
 if(type==='recoverBag'&&!s.rescue&&!anim&&!s.grounded){
  txt('title',st[0]);txt('desc',st[1]);txt('action',st[2]);txt('msg','RadaScan e prisma · aguarde o guindaste em DP.');
  $('action').hidden=false;$('action').disabled=!S.station(s,st[4])?.ready;
  $('mission').classList.toggle('has-task',!missionExpanded&&!$('action').disabled);
 }
 portHUD();approachHUD();
 if(!$('map').hidden)chart();else followPortChart()}
function frame(now){let dt=Math.max(0,Math.min(.5,(now-last)/1000));last=now;if(!document.hidden){advanceShot(dt);let before=s.mooringOp,timeBefore=s.seconds;const lost=s.balance?.loss,previous=s.rescue,call=s.rotation?.recall,contact=s.rotation?.contact;
 const wasDocked=s.rotation?.repair?.phase==='cycle';
 const review=s.review?.id,status=s.review?.status;
 const oldFactor=s.factor,standby=s.rotation&&s.voyage?.index===19;
 const oldBallast=s.ballast?.phase;
 S.step(s,dt,held);
 if(oldBallast==='aligning'&&s.ballast.phase==='ready'){transmit(['valves']);if(modalMode!=='ccm')toast('MNM · linha alinhada. Abra o CCM para ligar a bomba.');save()}
 if(oldBallast==='running'&&s.ballast.phase==='idle'&&s.ballast.done){transmit(['ballastDone']);if(modalMode!=='ccm')toast('CCM · transferência concluída · bomba parada');save()}
 if(review&&s.clearance[review]){
  const plan=s.approachPlans[review];
  if(modalMode==='radio')close();
  transmit([clearanceVoice(null,plan)]);toast('Entrada autorizada · '+planText(plan));save();
 }else if(review&&status!=='busy'&&s.review?.status==='busy'){transmit(['busy']);toast(reviewText(s.review));save()}
 if(standby&&s.voyage.index!==19){playCue('radio');toast('Apoio · '+S.current(s)[1]);save()}
 if(s.factor<oldFactor&&S.clockMaximum(s)>1&&S.clockLimit(s)===s.factor&&!s.dp&&!s.moored&&!s.portLog?.wait)
  toast('Aproximação · ×'+s.factor+' · toque no relógio para acelerar');
 if(wasDocked&&!S.dockCycle(s)){save();update();toast('ATLAS · serviço concluído no cais da Navship')}
 if(S.dockCycle(s)){cam=0;wing=0;held={};thrOpen=azOpen=false}
 if(s.rescue&&!previous){
  if(anim)cancelLift();if($('modal').open)close();$('map').hidden=true;releaseTouches();playCue('alarm');save();
 }
 if(s.rescue){cam=0;wing=0;held={}}
 if(s.rotation&&call!==s.rotation.recall){
  if(anim&&s.rotation.recall)cancelLift();
  if(modalMode==='radio')close();transmit([s.rotation.recall?'recall':'resume']);radioNotified='';
  toast(s.rotation.recall?'Afastar · saia dos 500 m.':'Unidade chama · repita a deriva e solicite entrada.');save();update();
 }
 if(!contact&&s.rotation?.contact){callStation('traffic');toast(s.rotation.contact.id+' · verifique o tráfego.')}
 if(before&&!s.mooringOp&&!s.rescue&&(s.rotation||s.bulk&&s.serviceOrder)&&!s.moored)plotTo(S.current(s)[4]);
 if(anim&&S.roughWeather(s))cancelLift('Operação interrompida pelo tempo.');
 if(s.balance?.loss){
  if(!lost||cam!==0){
   if(anim)cancelLift('Operação interrompida.');
   if(!lost){playCue('alarm');if(['stability','ccm','landing'].includes(modalMode))close()}
   cam=0;wing=0;walkHud();releaseTouches();zoom=94;pitch=.19;
   $('map').hidden=true;active('mapToggle',false);save();update();
  }
 }else serviceTick(timeBefore);if(cam===10)walkAdvance($('modal').open?{}:walkHeld,dt);if(before&&!s.mooringOp&&!s.balance?.loss){releaseTouches();toast(s.moored?'Amarrado · quatro cabos fixados.':s.dp?'Cabos recolhidos · DP mantendo posição. Toque em Sair DP para assumir.':'Cabos recolhidos · DP indisponível. Assuma a manobra manual.');save();update()}}let a=s.h,x=s.x,z=s.z,local=(lx,ly,lz)=>[x+Math.cos(a)*lx+Math.sin(a)*lz,ly,z-Math.sin(a)*lx+Math.cos(a)*lz],eye,look;if(cam===11){({eye,look}=sternView(local,$('scene').clientWidth/Math.max(1,$('scene').clientHeight)))}else if(cam===10){({eye,look}=walkCamera(s,walker,now/1000))}else if(cam===0){({eye,look}=sceneCamera(s,orbit,pitch,zoom,$('scene').clientWidth/Math.max(1,$('scene').clientHeight)))}else if(cam===1||cam===6){({eye,look}=bridgeCamera(s,cam===6,bridgeLook,bridgePitch,wing,consoleView))}else if(cam===2){if(s.mooringOp&&deckFollow){let [lx,ly,lz]=S.mooringStations(s)[s.mooringOp.index],sign=Math.sign(lx);const bow=lz>0;eye=local(lx+sign*(bow?1.24:.45),ly+3.75,lz+(bow?3.4:4.12));look=local(lx-sign*.21,ly+.18,lz+(bow?0:.56))}else{if(anim?.unit==='interno'&&deckFollow&&!pointer){
 const progress=Math.min(1,anim.elapsed/LIFT_DURATION);
 if(anim.k==='crew'){
  const {approach,advance}=tenderMotion('crew',progress,now/1000);
  const wide=Math.max(approach,advance);
  eye=local(17+17*wide,8+8*wide,-13-36*approach+16*advance);
  look=local(9.6+6.4*approach,3.1+1.7*advance,-7-23*approach+18*advance)
 }else{
  const aspect=$('scene').clientWidth/Math.max(1,$('scene').clientHeight);
  const d=S.clamp(.64/aspect,1,1.65);
  const close=anim.load?ramp(progress,.76,.878)-ramp(progress,.95,1):ramp(progress,.01,.115)-ramp(progress,.235,.33);
  eye=interpolate(local(10.2+8.3*d,5.5+4.6*d,8.3-7.9*d),local(6.67,walkLevels[1]+1.97,7-2.51*d),close);
  look=interpolate(local(10.2,5.5,8.3),local(7.92,walkLevels[1]+1.02,7),close);
 }
 }else if(anim&&deckFollow&&!pointer){({eye,look}=rigCamera(s,anim,anim.start+anim.elapsed,shipMotion(s).point,r.pos,$('scene').clientWidth/Math.max(1,$('scene').clientHeight)))}else{({eye,look}=deckCamera(s,deckYaw,deckPitch))}}}else if(cam===7||cam===8){({eye,look}=sideCamera(s,cam===7?-1:1,sideYaw,sidePitch))}else if(cam===9){({eye,look}=davitCamera(s,sideYaw,sidePitch))}else if(cam===3){eye=[x+7,130,z-20];look=[x,3,z]}else if(cam===4){eye=local(5.2,5,8);look=local(6.4,3.7,1.5)}else{eye=local(0,walkLevels[1]+1.65,22.6);look=local(Math.sin(bowLook)*70,walkLevels[1]+1.65-17+bowTilt,22.6+Math.cos(bowLook)*70)}let t=now/1000;if(anim){if(!document.hidden)advanceHoist(anim,dt);anim.start=t-anim.elapsed;let why=anim.k==='hose'?(S.hoseJob(s)?.anim?.load===anim.load?'':'Confira posição e conexão.'):anim.service&&anim.unit==='port'&&s.moored?'':S.reason(s);if(why)cancelLift((anim.k==='crew'?'Troca interrompida':'Içamento interrompido')+' · '+why);else if(anim.elapsed>=LIFT_DURATION){finishHoist()}}
 if(S.dockCycle(s))({eye,look}=yardCamera(s,$('scene').clientWidth/Math.max(1,$('scene').clientHeight)));
 if(s.rescue)({eye,look}=rescueView(s,$('scene').clientWidth/$('scene').clientHeight));
 mixAudio(eye,look);
 const motion=shipMotion(s);
 if(!(cam===2&&rigging(anim)&&anim.unit!=='interno'&&deckFollow&&!pointer)&&cam!==0&&cam!==3&&!(cam===11&&sternFocus===3&&dropAge()>=2.35)){
  eye=motion.fromWorld(eye);look=motion.fromWorld(look);
 }
 const surfaceShot=cam===11&&sternFocus===3&&dropAge()<2.35;
 if(cam===11&&!surfaceShot)seabedCamera(s,eye);
 let marker=targetMarker(s),scene=$('scene'),mp=cam===10||cam===11?null:projectTarget(marker,eye,look,scene.clientWidth,scene.clientHeight,onboardUp(cam,motion)),el=$('unitMarker');el.hidden=!mp;if(mp){el.style.left=mp.x+'px';el.style.top=mp.y+'px';txt('unitMarkerLabel',marker.label)}
 const draw=()=>r.frame(s,eye,look,t,anim,surfaceShot?0:cam,s.plot?.points?.[0]||null,dropAge());
 try{
  if(screenPage>=0)updateDisplays(s,t);
  draw();
 }catch(e){
  if(!(r instanceof SoftRender)){
   console.warn('Falha de renderização, alternando modo.',e);
   // Repaint the same instant. Never step the voyage or commit the lift twice.
   try{useSoftwareRenderer();draw()}catch(failure){console.error(failure)}
  }else console.error(e);
 }
 if(now-ui>150){update();ui=now}if(now-stored>3000){save();stored=now}requestAnimationFrame(frame)}
window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden){resetWalk();held={};manetePointer=null;releaseJoy();save();}last=performance.now()});
try{
 const choice=new URLSearchParams(location.search||'').get('campanha');
 if(choice==='1'||choice!=='0'&&localStorage.getItem('offshore-active')==='campaign'||!location.search&&!localStorage.getItem(key)&&!localStorage.getItem(voyageKey))enterCampaign()
}catch{}
update();if(typeof URLSearchParams!=='undefined'&&['1','2','3'].includes(new URLSearchParams(location.search||'').get('porto'))){let q=new URLSearchParams(location.search||''),p=q.get('porto');togglePractice(p==='3'?'mooring':p==='2'?'berth':'port');if(p==='3'&&q.has('posto')){let role=Number(q.get('posto'));if(Number.isInteger(role)&&role>=0&&role<S.roles.length)s.role=role;update()}if(p!=='3'&&!q.has('vista')){$('map').hidden=false;active('mapToggle',true);chart()}}if(typeof URLSearchParams!=='undefined'){let q=new URLSearchParams(location.search||''),view=q.get('vista');if(q.get('bags')==='1'||q.get('troca')==='1'){
 togglePractice();practiceMode='bags';s=S.newVoyage(campaign);s.voyage.index=q.get('troca')==='1'?0:1;
 cam=0;orbit=Math.PI/2-s.h-.35;pitch=.4;zoom=64;mapMode=4;update();
 toast(s.voyage.index===0?'Troca completa dos '+S.crewSize+' · treino no F11.':'Treino de bags · guindaste de boreste do Deck 01.');
}if(q.get('macae')==='1')macaePractice();if(q.get('rota')==='1'||q.get('aproximacao')==='1'){togglePractice(q.get('rota')==='1'?'route':true);if(q.get('aproximacao')==='1'){let d=q.has('dist')?Number(q.get('dist')):1000;if(Number.isFinite(d)&&d>=500&&d<=50000){s.x=S.unitCenter('a').x-d;s.z=S.unitCenter('a').z;}cam=0;orbit=-Math.PI/2;pitch=.22;zoom=105;}$('map').hidden=q.get('rota')!=='1';active('mapToggle',!$('map').hidden);plotTo('a');mapMode=q.get('rota')==='1'?2:1;chart();update()}if(q.get('visual')==='1'){togglePractice(true);if(campaign){practiceMode='visual';s.x=S.unitCenter('a').x-750;s.z=S.unitCenter('a').z;s.driftReports.a={x:.15,z:.12,speed:.37,heading:51,elapsed:60};S.reportDrift(s,'a');S.authorize(s,'a',S.entryChecks.offshore.map(()=>true));let p=S.workPoint(s,'a');s.x=p.x;s.z=p.z;s.h=s.approachPlans.a.h;s.cargo=s.cargo.map(()=>1);S.dp(s);cam=0;orbit=Math.PI*.37;pitch=.34;zoom=105;$('map').hidden=true;active('mapToggle',false);update();toast('Inspeção visual: cenário de treino pré-autorizado, em DP. Campanha intacta.')}}if(q.get('porto')==='2'&&q.get('bordo')==='BE')conventionalBE();if(q.get('porto')==='4')portOverview();if(q.has('slip'))startSlip(Number(q.get('slip')),q.get('dentro')==='1');if(q.get('conves')==='1')inspectDeck(q.get('noite')==='1');if(q.get('casco')==='1'){togglePractice('route');practiceMode='visual';s.stage=13;s.x=S.unitCenter('a').x-1600;s.z=S.unitCenter('a').z;s.h=0;s.cargo=s.cargo.map(()=>1);s.seconds=(q.get('noite')==='1'?13.5:5.5)*3600;S.dp(s);cam=0;orbit=Math.PI/2;pitch=.34;zoom=102;if(q.get('cheio')==='1'){s.stowage=S.generateService('full',()=>.14).stowage;s.cargo=s.cargo.map(()=>0)}$('map').hidden=true;active('mapToggle',false);update();toast('Inspeção do PSV · 84,73 m × 18,29 m · campanha preservada.')}if(q.has('servico'))startService(q.get('servico'),q.get('perto')==='1');if(q.get('andar')==='1'){inspectDeck(q.get('noite')==='1');beginWalk(Math.max(-1,Math.min(3,Number(q.get('deck'))||0)));if(q.has('local'))visitPoint(q.get('local'));if(q.get('planta')==='1')shipPlan();if(q.get('proa')==='1'){walker=newWalker(1);walker.z=23.4;walker.place='Proa · Deck 01';walker.yaw=0;walkHud()}}if(['1','2','3'].includes(q.get('lateral')))inspectDeck(q.get('noite')==='1',6+Number(q.get('lateral')));if(q.get('paisagem')==='1')inspectPSV();if(Object.prototype.hasOwnProperty.call(skyModes,q.get('clima'))){s.sky=q.get('clima');update()}if(['auto','economy','balanced','high'].includes(q.get('grafico'))){quality=q.get('grafico');r.quality=quality}if(q.get('noite')==='1'&&campaign){s.seconds=13.5*3600;update()}if(q.get('mangote')==='1')dpPractice(true,q.get('manual')==='1');else if(q.get('dp')==='1')dpPractice();if(q.get('raso')==='1'){const draft=Number(q.get('calado')?.replace(',','.'));shoalPractice([4.5,5.87].includes(draft)?draft:5)}if(['enchente','vazante'].includes(q.get('mare')))tideTrial(q.get('mare')==='vazante');else if(q.has('mar')){
 const wind=Number(q.get('mar')),from=Number(q.get('de'));
 if(Number.isFinite(wind)&&wind>=0&&wind<=50)seaTrial(wind,[0,45,60,90,135,180,225,270,315].includes(from)?from:0);
}
if(['carga','temporal','colisao','naufragio'].includes(q.get('avaria')))startTrial(q.get('avaria'));
if(['macae','acu'].includes(q.get('barra'))&&!s.mooringOp&&!anim){
 togglePractice('port');
 const mac=q.get('barra')==='macae',wait=S.anchorage[mac?'alfa':'externo'];
 Object.assign(s,{x:wait.x,z:wait.z,stage:2,classicArrival:true,berthId:mac?'im1a':'norte1',
  berthSide:'BB',anchor:'pronto',sky:'variavel',seconds:53.5*3600});
 S.hailPort(s);
 switchCamera(0);mapMode=4;orbit=-.68;pitch=.38;zoom=110;
 toast('Treino · barra fechada · largue o ferro e avance o relógio');update();
}
if(q.get('litoral')==='macae'){
 togglePractice('free');
 Object.assign(s,S.toLocal(-41.735,-22.343),{h:56*Math.PI/180,sky:'calmo',seconds:4*3600});
 switchCamera(0);orbit=1.02;pitch=.15;zoom=100;mapMode=0;manualScale=true;
 toast('Treino livre · costa entre Macaé e Açu');update();
}
if(q.has('passadico')){
 togglePractice('free');
 Object.assign(s,{x:23000,z:-25000,h:0,sky:'manual',windKnots:14,windFrom:56,seconds:9.6*3600});
 const view=q.get('passadico');
 if(view==='proa'||view==='console'||view==='piloto-re'){
  consoleView=view!=='proa';switchCamera(view==='piloto-re'?6:1);if(!consoleView)bridgePitch=-.56;
 }else if(view==='casario'){
  switchCamera(0);houseTour=s;orbit=2.52;pitch=.009;zoom=36;
 }else if(view==='asa'){
  visitPoint('asaBE');
 }else visitBridge(view==='re');
 $('map').hidden=true;active('mapToggle',false);update();
}
if(q.has('cais')||q.has('aves')||q.get('vhf')==='1'||q.has('barreira')){
 togglePractice('mooring');
 s.berthSide=q.get('cais')==='be'?'BE':'BB';s.h=S.berthHeading(s);
 Object.assign(s,{sky:'calmo',seconds:2*3600,stage:3,moored:true,mooringLines:Array(4).fill(true),
  ...S.dockLocal(S.quay.face+S.vesselSpec.beam/2+S.quay.strake+.01,0)});
 if(q.has('barreira')){
  const id=q.get('barreira')==='macae'?'im1a':'norte1';
  Object.assign(s,S.berthTarget(id,s.berthSide),{berthId:id,role:11,seconds:4*3600});
 }
 S.installBoom(s,true,!q.has('barreira'));
 cam=0;orbit=-S.dockHeading-.23;pitch=.64;zoom=77;
 $('map').hidden=true;active('mapToggle',false);update();
 toast('Quatro cabos passados · '+s.berthSide);
 if(q.has('aves')||q.get('vhf')==='1')soundMenu();
}
if(q.get('abandono')==='1')startTrial('naufragio');
if(['1','28'].includes(q.get('carga')))cargoExercise(q.get('carga')==='28');
if(q.get('ccm')==='valvulas'){
 inspectPSV('calmo');S.stop(s);s.u=s.w=0;s.anchor='fundeado';
 S.ballastOrder(s,0,1,20);visitPoint('bombas');ccmPanel();
}
if(q.get('ccm')==='lastro'){
 startTrial('carga');
 s.trial='carga';S.stop(s);s.anchor='fundeado';
 for(let i=0;i<150;i++)S.step(s,.2);
 ccmPanel();
}
if(q.has('icamento'))rigPractice(q.get('icamento')==='receber',q.get('unidade')==='p54'?'d':q.get('unidade')==='p08'?'g':'a',q.get('noite')==='1');
if(q.has('atlas'))atlasView(q.get('atlas'));
if(q.get('descarga')==='10')dischargePractice();
if(q.has('berco'))pierPractice(q.get('berco'),q.get('bordo')==='be'?'BE':'BB',q.get('junto')==='1',q.get('vizinhos')==='1');
if(q.get('lanchas')==='1')boatView();
if(q.has('portos'))portCatalogue(q.get('portos')==='macae'?'Macaé':q.get('portos')==='t1'?'T1':'T2');
if(q.has('ponte')&&!s.mooringOp){
 const aft=q.get('ponte')==='re';
 if(aft)inspectDeck(false,6);
 else{
  togglePractice('route');
  Object.assign(s,{...S.portEntry,h:S.dockHeading,seconds:4.5*3600,u:2.1});
  S.setThrottle(s,35);
 }
 displayRange=aft?1:3;s.sky=aft?'vento':'calmo';missionExpanded=false;
 $('map').hidden=true;active('mapToggle',false);
 switchCamera(aft?6:1);
 if(!clearView)$('viewToggle').onclick();
 $('toast').classList.remove('on');
 if(q.get('ponte')==='radar'){displayRange=3;scopePage(0)}
 if(q.get('ponte')==='ais'){
  s=S.newVoyage({role:11,sky:'calmo'});s.voyage.index=19;S.action(s);
  if(clearView)$('viewToggle').onclick();
  displayRange=4;scopePage(0);update();
 }
}
if(q.has('bordo')&&!q.has('berco')&&!s.mooringOp){
 const id=q.get('bordo'),storm=id==='temporal';
 inspectPSV(storm?'temporal':'calmo');$('toast').classList.remove('on');
 s.seconds=60*(id==='cafe'?0:id==='jantar'?675:id==='rendicao'?340:315);
 visitPoint(['almoco','jantar','cafe','rendicao'].includes(id)?'refeitorio':storm?'ponte':id);
}
if(q.get('encalhe')==='1')divePractice('bank');
if(q.get('ferro')==='1')divePractice('anchor');
if(['macae','acu'].includes(q.get('luzes')))afterDark(q.get('luzes'));
if(q.has('dpvento'))dpTrial(+q.get('dpvento'),+(q.get('corrente')??1),+(q.get('de')??90),+(q.get('deCorrente')??q.get('de')??90));
if(q.get('popa')==='1')inspectStern(q.get('lado')==='be'?1:q.get('lado')==='bb'?-1:0);
else if(view==='popa')switchCamera(11);
else if(view==='re'||view==='vante')switchCamera(view==='re'?6:1);else if(view==='bb'||view==='be'){switchCamera(6);$(view==='bb'?'wingBB':'wingBE').onclick()}else if(view==='externa'){switchCamera(0);$('map').hidden=true;active('mapToggle',false)}else if(view==='conves'){deckYaw=Math.PI;deckPitch=-.15;switchCamera(2)}}requestAnimationFrame(frame);if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>txt('offline','● OFFLINE PRONTO')).catch(()=>{});

