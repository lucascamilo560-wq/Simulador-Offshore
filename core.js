/* Original game state; all navigation and operating limits are fictional game parameters. */
'use strict';
const Offshore=(()=>{
const ports={port:{x:-70,z:100,name:'Porto do Açu'},a:{x:160,z:430,name:'Unidade Atlântico'},b:{x:395,z:690,name:'FPSO Mar Azul'}};
const cargo=[['Contêiner 20 pés','a',12],['Contêiner de ferramentas','a',8],['Cesta de tubos de perfuração','a',16],['Árvore de Natal','b',14],['Contêiner de suprimentos','b',10]];
const roles=[['Moço de Convés','Convés','Limpar convés 2','Limpar banheiro e corredores','Preparar pintura do manifold'],['Marinheiro de Convés','Convés','Engatar gato de carga','Inspecionar lingadas','Receber mangote'],['Contramestre','Convés','Distribuir tarefas','Conferir amarrações','Inspecionar convés'],['Moço de Máquinas','Máquinas','Limpar dalas','Limpar praça de máquinas','Preparar pintura'],['Marinheiro de Máquinas','Máquinas','Trocar filtro','Inspecionar gerador','Inspecionar motor principal'],['Condutor de Máquinas','Máquinas','Conferir quadro elétrico','Simular partida de gerador','Registrar leitura de motor'],['Oficial de Máquinas','Máquinas','Avaliar redundância','Registrar manutenção','Revisar propulsão'],['Chefe de Máquinas','Máquinas','Coordenar manutenção','Verificar energia','Avaliar avaria'],['2º Oficial de Náutica','Passadiço','Conferir derrota','Registrar comunicação VHF','Conferir carta esquemática'],['1º Oficial de Náutica','Passadiço','Revisar manifesto','Conferir documentação','Conduzir exercício DP'],['Imediato','Passadiço','Conferir CDM','Coordenar convés','Conferir distribuição de cargas'],['Comandante','Passadiço','Aceitar ordem de serviço','Autorizar manobra','Registrar comunicação']];
const stages=[
['Chamada do porto','Receba a ordem e o manifesto da base.','Aceitar chamada','call','port'],
['Entrada no canal','Deixe o ferro pronto a largar antes de seguir ao berço.','Confirmar ferro pronto','anchor','port'],
['Atracação no Açu','Manobre manualmente até o berço, alinhe a proa 000° e pare.','Amarrar','dock','port'],
['Receber cargas','Confira o manifesto e engate o gato de cada carga.','Engatar e carregar','load','port'],
['Desatracação','Libere o berço e siga para a primeira unidade.','Desamarrar','depart','a'],
['Aproximação offshore','Navegue até a zona verde. O piloto de rota encerra antes da aproximação final; manobre e ative DP.','Confirmar posição','dp','a'],
['Descarga na Unidade Atlântico','Içar os três volumes destinados à unidade.','Engatar e descarregar','unload','a'],
['Próxima unidade','Libere a posição e dirija-se ao FPSO.','Liberar DP','depart','b'],
['Posicionamento no FPSO','Aproxime-se manualmente após o piloto de rota e estabilize na área demarcada.','Confirmar posição','dp','b'],
['Entregar equipamentos','Içar a árvore de Natal e o último contêiner.','Engatar e descarregar','unload','b'],
['Receber mangote','Confirme a conexão simulada no manifold.','Conectar mangote','hose','b'],
['Transferência de diesel','Transfira 600 m³ e acompanhe volume e tempo.','Iniciar transferência','transfer','b'],
['Finalização','Registre o término, desconecte e libere a posição.','Encerrar operação','finish','b'],
['Viagem concluída','Manifesto finalizado. Navegue livre ou inicie nova viagem.','Nova viagem','complete','b']];
const fresh=()=>({v:1,x:-12,z:0,h:0,u:0,w:0,yaw:0,throttle:0,rudder:0,azMode:false,azimuth:[0,0],power:[0,0],dp:false,dpX:0,dpZ:0,dpH:0,guide:false,autoMode:'manual',setHeading:0,anchor:'peado',moored:false,engines:[true,true],stage:0,cargo:cargo.map(()=>0),hose:false,pump:false,volume:0,rate:100,seconds:0,sea:0,factor:1,role:11,xp:0,task:null,tasks:0,incidents:0,plan:'free',rough:false,voyages:0});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=x=>Math.atan2(Math.sin(x),Math.cos(x)),current=s=>stages[s.stage],target=s=>ports[current(s)[4]],dist=(s,t)=>Math.hypot(s.x-t.x,s.z-t.z),speed=s=>Math.hypot(s.u,s.w),stable=s=>s.dp&&s.engines.every(Boolean)&&speed(s)<.8&&Math.hypot(s.x-s.dpX,s.z-s.dpZ)<5;
function reason(s){let k=current(s)[3],d=dist(s,target(s));if(k==='anchor')return s.anchor==='pronto'?'':'Deixe o ferro pronto.';if(k==='dock')return s.anchor!=='pronto'?'Prepare o ferro.':d>9?'Aproxime-se até 9 m da marca.':speed(s)>.7?'Reduza a velocidade.':Math.abs(angle(s.h))>.2?'Alinhe proa 000°.':'';if(k==='load')return s.moored?'':'Embarcação não amarrada.';if(['dp','unload','hose','transfer','finish'].includes(k))return d>13?'Alcance a zona de trabalho.':!stable(s)?'Ative DP e aguarde estabilidade.':k==='transfer'&&!s.hose?'Mangote desconectado.':'';return ''}
function advance(s){s.stage=Math.min(13,s.stage+1);s.xp+=15;cancelAuto(s);return {ok:true,msg:'Etapa concluída · +15 XP'}}
function action(s){let why=reason(s),k=current(s)[3],unit=current(s)[4];if(why)return{ok:false,msg:why};if(k==='complete')return{ok:true,restart:true};if(k==='dock'){s.moored=true;s.throttle=s.u=s.w=0;s.dp=false}if(k==='depart'){s.moored=s.dp=s.guide=false;s.anchor='peado'}if(k==='load'||k==='unload'){let i=s.cargo.findIndex((v,j)=>k==='load'?v===0:v===1&&cargo[j][1]===unit);if(i<0)return advance(s);s.cargo[i]=k==='load'?1:2;s.xp+=10;if(!s.cargo.some((v,j)=>k==='load'?v===0:v===1&&cargo[j][1]===unit))advance(s);return{ok:true,msg:cargo[i][0]+(k==='load'?' embarcado':' entregue')+' · +10 XP',anim:{i,load:k==='load',unit}}}if(k==='hose')s.hose=true;if(k==='transfer'&&s.volume<600){s.pump=!s.pump;return{ok:true,msg:s.pump?'Transferência iniciada.':'Transferência pausada.'}}if(k==='finish'){s.hose=s.pump=s.dp=false;s.voyages++;s.xp+=100}return advance(s)}
function zeroAz(s){s.azMode=false;s.power=[0,0];}
function cancelAuto(s){s.guide=false;s.autoMode='manual'}
function stop(s){zeroAz(s);cancelAuto(s);s.throttle=0;s.dp=s.pump=false;}
function setThrottle(s,value){if(s.moored||s.anchor==='fundeado'||!s.engines.some(Boolean)||s.hose)return false;zeroAz(s);s.throttle=clamp(Number(value)||0,-100,100);s.dp=s.pump=false;return true;}
function bearing(s,t=target(s)){return (Math.atan2(t.x-s.x,t.z-s.z)*180/Math.PI+360)%360}
function headingHold(s,value){if(s.moored||s.anchor==='fundeado'||!s.engines.some(Boolean)||s.hose||!Number.isFinite(Number(value)))return false;zeroAz(s);s.dp=s.pump=false;s.setHeading=((Number(value)%360)+360)%360;s.autoMode='heading';s.guide=true;return true;}
function route(s){if(current(s)[3]!=='dp'||dist(s,target(s))<85||s.moored||s.anchor==='fundeado'||s.hose||!s.engines.some(Boolean))return false;zeroAz(s);s.dp=s.pump=false;s.setHeading=bearing(s);s.autoMode='route';s.guide=true;if(s.throttle<=0)s.throttle=50;return true;}

function setAz(s,i,angleValue,powerValue){if(s.moored||s.anchor==='fundeado'||!s.engines[i]||s.hose||![0,1].includes(i))return false;s.azimuth[i]=clamp(Number(angleValue)||0,-180,180);s.power[i]=clamp(Number(powerValue)||0,0,100);s.azMode=true;cancelAuto(s);s.dp=s.pump=false;s.throttle=0;return true}
function dp(s){if(s.moored||s.anchor==='fundeado'||!s.engines.every(Boolean))return false;if(s.dp){s.dp=s.pump=false;return true}zeroAz(s);cancelAuto(s);s.dp=true;s.dpX=s.x;s.dpZ=s.z;s.dpH=s.h;s.throttle=0;return true}
function failure(s,i){s.engines[i]=!s.engines[i];if(!s.engines.every(Boolean)){s.dp=s.pump=false;cancelAuto(s);s.power[i]=0;s.incidents++}}
function step(s,dt,hold={}){dt=Math.max(0,dt);let sim=dt*s.factor,p=dt*Math.min(s.factor,6),wind=s.rough?1.4:.35,eng=s.engines.filter(Boolean).length/2;s.seconds+=sim;s.sea+=sim;
if(s.moored||s.anchor==='fundeado'){s.u=s.w=s.yaw=s.throttle=0;cancelAuto(s);s.dp=false;zeroAz(s)}else{if(s.hose)hold={};let jx=clamp(Number(hold.jx)||0,-1,1),jy=clamp(Number(hold.jy)||0,-1,1),f=s.throttle/100,turn=clamp((hold.right?1:0)-(hold.left?1:0)+jx,-1,1),side=(hold.be?1:0)-(hold.bb?1:0),yr=turn*.22;
if(Math.abs(turn)>.025||side||Math.abs(jy)>.08){zeroAz(s);cancelAuto(s);s.dp=s.pump=false;}
if(Math.abs(jy)>.08)f=jy;
if(s.guide&&eng){if(s.autoMode==='route'){let final=target(s),t=final;
if(current(s)[3]!=='dp'||dist(s,final)<=65){cancelAuto(s);s.throttle=0;f=0;yr=0;}else{
if(final===ports.b&&s.z<497&&s.x<225)t={x:160,z:510};let desired=Math.atan2(t.x-s.x,t.z-s.z),err=angle(desired-s.h);s.setHeading=bearing(s,t);yr=clamp(err*1.5,-.30,.30);f=Math.max(0,f)*Math.max(.08,Math.cos(err));}}
else if(s.autoMode==='heading'){let err=angle(s.setHeading*Math.PI/180-s.h);yr=clamp(err*1.4,-.25,.25);}else cancelAuto(s);}
if(s.dp){let dx=s.dpX-s.x,dz=s.dpZ-s.z;side=clamp((dx*Math.cos(s.h)-dz*Math.sin(s.h))*.5-wind*.35,-1,1);f=clamp((dx*Math.sin(s.h)+dz*Math.cos(s.h))*.25,-.35,.35);yr=clamp(angle(s.dpH-s.h)*1.5,-.22,.22)}
let desiredU=f*(f>=0?8.3:3.5)*eng,desiredW=side*2.7*eng,desiredYaw=yr*eng;
if(s.azMode&&!s.guide&&!s.dp){let thrust=s.power.map((v,i)=>s.engines[i]?v/100:0),z=thrust.map((v,i)=>v*Math.cos(s.azimuth[i]*Math.PI/180)),x=thrust.map((v,i)=>v*Math.sin(s.azimuth[i]*Math.PI/180));desiredU=(z[0]+z[1])*4.15;desiredW=(x[0]+x[1])*1.35;desiredYaw=(z[0]-z[1])*.19-(x[0]+x[1])*.08;}
s.rudder+=(turn*30-s.rudder)*Math.min(1,p*4);s.yaw+=(desiredYaw-s.yaw)*Math.min(1,p*1.7);s.h=angle(s.h+s.yaw*p);s.u+=(desiredU-s.u)*Math.min(1,p*.36);s.w+=(desiredW-s.w)*Math.min(1,p*.8);
let x=s.x+(Math.sin(s.h)*s.u+Math.cos(s.h)*s.w+wind)*p,z=s.z+(Math.cos(s.h)*s.u-Math.sin(s.h)*s.w+wind*.2)*p;
if((x<-77&&z>-15&&z<235)||(Math.abs(x-202)<25&&Math.abs(z-430)<41)||(Math.abs(x-434)<28&&Math.abs(z-690)<95)){s.u=s.w=s.throttle=0;zeroAz(s);cancelAuto(s);s.incidents++}else{s.x=clamp(x,-400,800);s.z=clamp(z,-250,1050)}}
if(s.pump){if(!stable(s)||dist(s,ports.b)>13||!s.hose)s.pump=false;else{s.volume=Math.min(600,s.volume+s.rate*sim/3600);if(s.volume>=600)s.pump=false}}
if(s.task&&!s.task.ready){s.task.progress=Math.min(1,s.task.progress+sim/90);s.task.ready=s.task.progress>=1}}
function task(s,i){if(s.task||!roles[s.role][i+2])return false;s.task={name:roles[s.role][i+2],progress:0,ready:false};return true}
function finishTask(s){if(!s.task?.ready)return false;s.xp+=25;s.tasks++;s.task=null;return true}
return{ports,cargo,roles,stages,fresh,current,target,dist,speed,stable,reason,action,dp,failure,step,task,finishTask,clamp,angle,setAz,zeroAz,setThrottle,stop,bearing,headingHold,route,cancelAuto};})();if(typeof module!=='undefined')module.exports=Offshore;

