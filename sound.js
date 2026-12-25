/* Original onboard soundscape. Local +Z is forward, +X is starboard.
   Web Audio runs on real time even when the navigation clock is accelerated. */
'use strict';
const ShipSound=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI;
 const defaults={master:62,machines:80,sea:78,effects:76,voices:88,birds:57,muted:false};
 function preferences(saved){
  const p={...defaults};
  for(const k in p)if(k==='muted')p.muted=saved?.muted===true;
  else if(Number.isFinite(saved?.[k]))p[k]=Math.round(100*clamp(saved[k]/100));
  return p;
 }
 function listener(s,cam,eye,look,walker,wing){
  const a=Math.sin(s.h),b=Math.cos(s.h),dx=eye[0]-s.x,dz=eye[2]-s.z;
  const x=dx*b-dz*a,z=dx*a+dz*b,y=eye[1];
  const yaw=Math.atan2(look[0]-eye[0],look[2]-eye[2])-s.h;
  let room='deck';
  if(cam===11)room='dive';
  else if((cam===1||cam===6)&&!wing)room='bridge';
  else if(cam===10){
   if(walker.level===-1)room=z>7.6&&z<16.8&&Math.abs(x)>2.6?'control':'plant';
   else if(Math.abs(x)<7.45&&z>=7.52&&z<=(walker.level===3?20:21.48))
    room=walker.level===3?'bridge':Math.abs(x)>1.2?'cabin':'hall';
  }else if(cam===0||cam===3)room='outside';
  return {room,x,y,z,yaw};
 }
 // [machinery transmission, machinery cutoff, open air transmission, air cutoff]
 const insulation={
  plant:[1,3100,.012,340],control:[.38,760,.045,540],hall:[.42,920,.23,1300],
  cabin:[.29,590,.15,840],bridge:[.33,850,.34,1650],deck:[.53,1800,1,4900],
  outside:[.95,1700,1,4300],dive:[.5,490,.65,460]
 };
 function mix(s,ear,weather,coastal,minutes,t,events={}){
  const {x,y,z,yaw,room}=ear,dive=room==='dive',outside=room==='outside';
  const [metal,cut,air,airCut]=insulation[room],plant=room==='plant'||room==='control';
  const sources={};
  function point(name,X,Y,Z,gain,rate,radius,cutoff=cut,trans=metal){
   const dx=X-x,dz=Z-z,d=Math.hypot(dx,Y-y,dz);
   const pan=.85*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(2,d);
   let through=1;
   if(plant)for(const key in s.shutDoors)if(s.shutDoors[key]&&(z-key)*(Z-key)<0)through*=.43;
   sources[name]={gain:gain*trans*through/Math.sqrt(1+(d/radius)**2),
    rate,pan,cut:Math.max(210,cutoff*Math.sqrt(through)/(1+d*.012))};
  }
  const drive=Offshore.driveOutput(s);
  const demand=s.engines.map((on,i)=>on?clamp(Math.abs(s.dp||s.azMode?drive.power[i]:s.throttle)/100):0);
  const load=Math.max(...demand,...s.thrusterActual.map(Math.abs));
  for(let i=0;i<2;i++){
   const side=i?1:-1,power=demand[i],rpm=clamp((s.shafts?.[i]?.rpm||0)/134);
   const rev=.7*rpm+.3*Math.sqrt(power);
   point('diesel'+i,side*3.63,.06,-6.38,Offshore.mainRunning(s,i) ? .42+.44*rev+.21*power:0,
    (.69+.56*rev)*(i?1.008:.996),outside?24:8);
   const effort=Math.abs(s.thrusterActual[i]);
   point('tunnel'+i,0,-1.8,i?-36:20.72,.83*Math.sqrt(effort),.54+.69*Math.sqrt(effort),
    outside?22:7,dive?1200:cut,dive?1:metal);
   point('screw'+i,side*Offshore.sternGear.x,Offshore.sternGear.y,Offshore.sternGear.z,
    (.54*rpm+.58*power)*(i?1.01:1),(.34+rpm)*(i?1.014:1),outside?23:10,
    dive?1800:plant?1150:Math.min(2900,cut),dive?1:plant ? .4:metal);
  }
  point('generator',-.47,.18,4.02,.46+.25*load,1+.012*load,6);
  point('pump',2.6,.2,-17.5,s.pump||s.serviceOrder?.bulkRunning ? .72:0,1,6);
  const wind=clamp(weather.knots/50),sea=clamp(weather.height/6);
  const way=clamp(Math.hypot(s.u,s.w)/8.3),height=1/Math.sqrt(1+(y/110)**2);
  const breeze=air*height;
  const wave=(phase)=>.45+.55*(.5+.5*Math.sin(t*.91+phase+1.15*Math.sin(.22*t+phase)))**2;
  for(let i=0;i<2;i++){
   const crest=wave(i*2.5);
   sources['surf'+i]={gain:breeze*(.31+.75*sea+.28*way)*crest,cut:airCut*(.37+.6*crest),rate:.83+.26*crest,pan:i ? .79:-.79};
  }
  sources.swell={gain:breeze*(.41+.68*sea+.17*way)*(.8+.2*Math.sin(.68*t)),rate:.8+.27*sea,cut:airCut,pan:0};
  sources.wind={gain:breeze*(.04+.88*wind**1.7+.13*way)*(.82+.18*Math.sin(t*.51+.45*Math.sin(t))),
   rate:.72+.64*wind,cut:airCut,pan:.55*Math.sin(weather.heading-s.h-yaw)};
  sources.rain={gain:breeze*weather.rain*.83,rate:1,cut:airCut,pan:0};
  sources.birds={gain:!dive&&!plant&&minutes>=330&&minutes<1130?breeze*(coastal?1:.12)*(1-clamp((wind-.35)*2.3)):0,
   rate:1,cut:airCut,pan:0};
  // Physical sources follow the working station and the boat coming alongside.
  const {lift,progress=0,tender,hit,traffic}=events;
  const hauling=s.mooringOp&&!s.mooringOp.waiting;
  const [mx,my,mz]=hauling?Offshore.mooringStations(s)[s.mooringOp.index]:[0,3,0];
  const crane=lift&&lift.k!=='crew',moving=!lift?.waiting&&(progress<.16||progress>.31&&progress<.86||progress>.92);
  const boom=lift?.unit==='interno'?[6.2,6,7]:[lift?.item?.x??0,6,lift?.item?.z??-17];
  point('winch',...(hauling?[mx,my,mz]:boom),hauling ? .83:crane?(moving ? .85:.21):0,
    hauling ? .69:progress>.48&&progress<.72 ? .75:1.23,17,cut,plant ? .12:dive ? .09:air);
  point('tender',tender?.x??13,1,tender?.z??0,tender ? .66+.57*(tender.advance+tender.approach):0,
    1.15+.38*((tender?.advance||0)+(tender?.approach||0)),19,cut,plant ? .07:dive ? .6:air);
  const dx=(traffic?.x??s.x)-s.x,dz=(traffic?.z??s.z)-s.z;
  point('traffic',dx*Math.cos(s.h)-dz*Math.sin(s.h),2,dx*Math.sin(s.h)+dz*Math.cos(s.h),
    traffic ? .81*clamp((520-Math.hypot(dx,dz))/240):0,.62,44,790,dive ? .82:air);
  const blast=.53+.47*Math.sin(.72*t+.41*Math.cos(t*.73));
  sources.gust={gain:breeze*wind**3*blast,rate:.75+blast*.6,cut:airCut,pan:sources.wind.pan};
  const pane=room==='bridge'?1.45:room==='cabin' ? .4:breeze;
  sources.drops={gain:dive?0:pane*weather.rain,rate:1,cut:room==='bridge'?4500:airCut,pan:0};
  // Use the very same wave encounters as the spray renderer, on both sides.
  for(let i=0;i<2;i++){
   const side=i?1:-1,bow=hit?.(side,true,0)||0,beam=hit?.(side,false,0)||0;
   point('splash'+i,side*6,2,bow>beam?29:-19,1.45*Math.max(bow,beam),1,36,airCut,air);
  }
  return sources;
 }
 // Bake short mono loops once. Individual firing impulses include valve noise,
 // unequal cylinder strengths, two damped resonances and a flywheel fundamental.
 function samples(ctx,kind){
  const sr=22050,noise=kind==='noise',motor=kind==='motor',rotor=kind==='rotor';
  const seconds=noise?6.7:2,buf=ctx.createBuffer(1,Math.round(sr*seconds),sr);
  const data=buf.getChannelData(0);
  let seed=1729;
  const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1};
  for(let i=0;i<data.length;i++){
   const t=i/sr,n=rand();
   if(noise){data[i]=n;continue}
   if(kind==='drops'){
    if(rand()>.996){
     const f=600+rand()*320;
     for(let j=0;j<Math.min(380,data.length-i);j++)data[i+j]+=Math.exp(-j/62)*(.14*rand()+.31*Math.sin(tau*j*f/sr));
    }
    continue;
   }
   if(rotor){
    const beat=1+.37*Math.cos(tau*7*t)+.14*Math.cos(tau*14*t);
    data[i]=beat*(.135*n+.12*Math.sin(tau*105*t)+.07*Math.sin(tau*210*t));
   }else{
    const hz=motor?40:60,p=t*hz,k=Math.floor(p),u=(p-k)/hz;
    const strength=[.93,.74,.86,1,.81,.95,.69,.83][k%8];
    const thump=Math.exp(-u*144)*(.41*Math.sin(tau*123*u)+.27*Math.sin(tau*256*u));
    const clack=Math.exp(-u*460)*(.102*n+.094*Math.sin(tau*1450*u));
    data[i]=strength*(thump+clack)+.14*Math.sin(tau*p)+.085*Math.sin(tau*2*p);
   }
  }
  // Blend the edges of aperiodic loops to avoid clicks at the seam.
  if(noise||rotor||kind==='drops'){
   const length=Math.floor(sr*.012);
   for(let i=0;i<length;i++){
    const w=.5-.5*Math.cos(Math.PI*i/length);
    data[i]*=w;data[data.length-1-i]*=w;
   }
  }
  return buf;
 }
 // Compare successive physical states so a stationary alarm or a paused
 // animation cannot re-trigger on every frame. Replacing the voyage resets it.
 function watch(){
  let previous,steps=0,lastWarning=-100;
  return (s,extra,t,play)=>{
   const {lift,progress=0,feet}=extra;
   const now={ship:s,feet,lift,progress,anchor:s.anchor,lines:s.mooringLines.join(),hose:s.hose,
    power:s.engines.concat(s.thrusterAvailable).filter(Boolean).length,hit:s.collisionCount,
    grounded:!!s.grounded,dp:s.dp,mode:s.azMode,guide:s.guide,order:Math.sign(s.throttle),
    drift:s.driftTest?.status,task:s.task?.ready,duty:Offshore.dutyWatch(s),
    work:s.task?.name,stage:Offshore.current(s)[3],loss:s.dp&&Math.hypot(s.x-s.dpX,s.z-s.dpZ)>Offshore.dpRadius,
    low:!!s.lowWater,door:JSON.stringify(s.shutDoors||{}),pump:!!(s.pump||s.serviceOrder?.bulkRunning)};
   const p=previous;previous=now;
   if(!p||p.ship!==s){steps=0;lastWarning=-100;return}
   if(now.hit>p.hit||now.grounded&&!p.grounded)play('impact');
   if(now.power<p.power||now.low&&!p.low||now.loss&&!p.loss){
    if(t-lastWarning>6){play('alarm');lastWarning=t}
   }else if(now.dp!==p.dp||now.guide!==p.guide||now.mode!==p.mode||now.power>p.power)play('panel');
   if(now.order!==p.order)play('lever');
   if(now.anchor!==p.anchor)play(now.anchor==='fundeado'?'drop':p.anchor==='fundeado'?'weigh':'latch');
   if(now.lines!==p.lines)play('line');
   if(now.pump!==p.pump||now.hose!==p.hose)play('latch');
   if(now.door!==p.door)play('door');
   if(now.work&&now.work!==p.work){
    const name=now.work;
    play(/Limpar|pintura/.test(name)?'brush':/gato|mangote|lingadas|filtro|manutenção/.test(name)?'tool':/comunica|VHF/.test(name)?'radio':'panel');
   }
   if(now.task&&!p.task||now.drift==='ready'&&p.drift!==now.drift||now.duty!==p.duty)play('bell');
   if(now.stage!==p.stage){
    if(['call','vts','return','choose'].includes(now.stage)||['call','vts'].includes(p.stage))play('radio');
    else play('bell');
   }
   if(feet&&p.feet){
    const delta=Math.hypot(feet.x-p.feet.x,feet.z-p.feet.z,feet.y-p.feet.y);
    steps=delta>1.6?0:steps+delta;
    if(steps>.83){steps%=.83;play('step')}
   }else steps=0;
   if(lift&&lift===p.lift){
    if(lift.k==='crew'){
     if(p.progress<.22&&progress>=.22||p.progress<.78&&progress>=.78)play('line');
     if(progress>.22&&progress<.78&&Math.floor(progress*54)!==Math.floor(p.progress*54))play('step',.32);
    }else if(lift.k==='hose'){
     for(const [f,cue] of [[.43,'line'],[.55,'line'],[.75,'tool'],[.81,'latch']]){
      const at=lift.load?f:1-f;
      if(p.progress<at&&progress>=at)play(cue);
     }
    }else{
     if(lift.unit!=='interno'&&p.progress<.868&&progress>=.868)play('latch');
     if(p.progress<.21&&progress>=.21)play('latch');
     const touchdown=lift.unit==='interno'?.86:.749;
     if(p.progress<touchdown&&progress>=touchdown)play(lift.item?.type==='bag'?'line':'land');
    }
   }
  };
 }
 // The whole exchange uses the Web Audio clock. A superseding message also
 // invalidates previous decodes and any replies scheduled for the future.
 function radioPlayer(ctx,out,ambient){
  const level=ctx.createGain(),decoded=new Map(),active=new Set();
  let generation=0;
  level.gain.value=0;level.connect(out);
  function stop(){
   generation++;
   for(const src of active){
    src.onended=null;
    try{src.stop()}catch{}
    src.disconnect();
   }
   active.clear();
   ambient.gain.setTargetAtTime(1,ctx.currentTime,.09);
  }
  function clip(id){
   if(!decoded.has(id)){
    const bytes=Uint8Array.from(atob(VhfAudio[id].audio),ch=>ch.charCodeAt(0));
    decoded.set(id,ctx.decodeAudioData(bytes.buffer));
    // Keep just a few decoded transmissions on mobile.
    if(decoded.size>6)decoded.delete(decoded.keys().next().value);
   }
   return decoded.get(id);
  }
  async function speak(ids,volume,notify){
   stop();
   const token=generation;
   if(!volume||!ids.length||typeof VhfAudio==='undefined')return false;
   try{
    const buffers=await Promise.all(ids.map(clip));
    if(token!==generation)return false;
    let at=ctx.currentTime+.075;
    level.gain.setTargetAtTime(volume/100,ctx.currentTime,.022);
    ambient.gain.setTargetAtTime(.43,ctx.currentTime,.05);
    for(const [i,buffer] of buffers.entries()){
     const src=ctx.createBufferSource();
     src.buffer=buffer;src.connect(level);active.add(src);
     src.onended=()=>{
      src.disconnect();active.delete(src);
      if(token!==generation)return;
      if(!active.size)ambient.gain.setTargetAtTime(1,ctx.currentTime,.18);
      notify?.(ids[i+1]||null);
     };
     src.start(at);at+=buffer.duration+.28;
    }
    notify?.(ids[0]);return true;
   }catch{
    if(token===generation){stop();for(const id of ids)decoded.delete(id)}
    return false;
   }
  }
  function setVolume(volume,t){
   level.gain.setTargetAtTime(volume/100,t,.035);
  }
  return {speak,stop,setVolume};
 }
 function graph(ctx){
  const out=ctx.createGain(),lim=ctx.createDynamicsCompressor();
  out.gain.value=0;lim.threshold.value=-14;lim.knee.value=10;lim.ratio.value=6;
  lim.attack.value=.005;lim.release.value=.24;out.connect(lim);lim.connect(ctx.destination);
  const ambient=ctx.createGain();
  ambient.connect(out);
  const radio=radioPlayer(ctx,out,ambient);
  const cache={},channels={},now=ctx.currentTime;
  function channel(id,group,level,kind,band,freq,q){
   const gain=ctx.createGain(),low=ctx.createBiquadFilter();
   low.type='lowpass';low.Q.value=-3;gain.gain.value=0;
   low.connect(gain);
   const stereo=ctx.createStereoPanner?.();
   if(stereo){gain.connect(stereo);stereo.connect(ambient)}else gain.connect(ambient);
   let source;
   if(kind){
    source=ctx.createBufferSource();source.buffer=cache[kind]||(cache[kind]=samples(ctx,kind));
    source.loop=true;
    if(band){
     const filter=ctx.createBiquadFilter();filter.type=band;filter.frequency.value=freq;filter.Q.value=q;
     source.connect(filter);filter.connect(low);
    }else source.connect(low);
    source.start(now,Math.random()*source.buffer.duration);
   }
   channels[id]={low,gain,stereo,source,group,level};
  }
  for(let i=0;i<2;i++){
   channel('diesel'+i,'machines',.59,'motor');
   channel('tunnel'+i,'machines',.66,'rotor','lowpass',900,-1);
   channel('screw'+i,'machines',.68,'rotor','lowpass',1250,-2);
   channel('surf'+i,'sea',.17,'noise','bandpass',720,.9);
  }
  channel('generator','machines',.45,'aux');
  channel('pump','machines',.41,'rotor','bandpass',480,1.5);
  channel('swell','sea', .76,'noise','lowpass',205,-2);
  channel('wind','sea',.37,'noise','bandpass',260,1.06);
  channel('rain','sea',.079,'noise','bandpass',1450,.95);
  channel('birds','birds',.46);
  channel('gust','sea',.23,'noise','bandpass',495,2.6);
  channel('drops','sea',.33,'drops');
  channel('splash0','sea',.25,'noise','bandpass',540,.81);
  channel('splash1','sea',.25,'noise','bandpass',620,.89);
  channel('winch','effects',.55,'rotor','bandpass',750,1.75);
  channel('tender','machines',.56,'motor');
  channel('traffic','machines',.65,'motor');
  // Two field recordings made by Tony Phillips, CC BY 3.0. See credits
  // below and in the audio panel. Decode once, never fetch while sailing.
  const calls=[];
  const ready=Promise.all(gullAudio.map(async encoded=>{
   try{
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    calls.push(await ctx.decodeAudioData(bytes.buffer));
   }catch{} // A codec error must not silence the engines or alarms.
  }));
  let nextCall=now+2.7,lastCall=-1,playing=null;
  function gull(t,preview=null){
   if(!calls.length||playing)return false;
   const lane=channels.birds,pan=Math.random()*1.22-.61;
   if(lane.stereo)lane.stereo.pan.setTargetAtTime(pan,t,.12);
   lastCall=(lastCall+1)%calls.length;
   const src=ctx.createBufferSource();
   src.buffer=calls[lastCall];src.playbackRate.value=.985+.03*Math.random();
   const monitor=preview===null?null:ctx.createGain();
   if(monitor){
    monitor.gain.value=lane.level*preview/100;
    src.connect(monitor);monitor.connect(out);
   }else src.connect(lane.low);
   playing=src;
   src.onended=()=>{src.disconnect();monitor?.disconnect();if(playing===src)playing=null};
   src.start(t);
   nextCall=t+src.buffer.duration+17+Math.random()*28;
   return true;
  }
  async function previewBird(volume){
   await ready;
   if(playing)return true;
   return volume>0&&gull(ctx.currentTime+.045,volume);
  }
  let listenerPosition;
  const buses={};
  for(const group of ['sea','effects']){
   const bus=buses[group]=ctx.createGain();
   bus.gain.value=0;bus.connect(out);
  }
  let stormAt=0,storm=false,lastRadio=-100,lastHorn=-100;
  // Short lived nodes stop and disconnect. No wall timers or queued alerts on resume.
  function cue(name,scale=1,t=ctx.currentTime){
   const bus=buses[name==='thunder'?'sea':'effects'];
   if(listenerPosition){
    const {x,y,z,room}=listenerPosition;
    const windlass=['drop','weigh'].includes(name);
    if(windlass||['line','land','latch'].includes(name)){
     const d=Math.hypot(x,y-4,z-(windlass?25:-10));
     scale*=(.20+.80*insulation[room][2])/Math.sqrt(1+(d/36)**2);
    }
    if(name==='step'&&['cabin','bridge'].includes(room))scale*=.55;
    if(name==='horn')scale*=.48+.52*insulation[room][2];
   }
   function pulse(delay,duration,frequency,end,volume,kind='sine',attack=.009){
    const start=t+delay,env=ctx.createGain(),noise=kind==='noise';
    const src=noise?ctx.createBufferSource():ctx.createOscillator();
    const filter=noise?ctx.createBiquadFilter():null;
    if(noise){
     src.buffer=cache.noise;src.loop=true;
     filter.type='lowpass';filter.Q.value=-1;src.connect(filter);filter.connect(env);
    }else{src.type=kind;src.connect(env)}
    const freq=(filter||src).frequency;
    freq.setValueAtTime(frequency,start);freq.exponentialRampToValueAtTime(end,start+duration);
    env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(volume*scale,start+attack);
    env.gain.exponentialRampToValueAtTime(.00001,start+duration);
    env.connect(bus);src.onended=()=>{src.disconnect();filter?.disconnect();env.disconnect()};
    if(noise)src.start(start,Math.random()*5);else src.start(start);
    src.stop(start+duration+.012);
   }
   function clang(delay,f,v){
    pulse(delay,.14,3200,420,v*.64,'noise',.003);
    for(const r of [1,2.61,4.16])pulse(delay,.46/r,f*r,f*r*.985,v*.43/r,'sine',.002);
   }
   switch(name){
    case 'horn':
     if(t-lastHorn<1.6)return;
     lastHorn=t;
     for(const [hz,g] of [[147,.23],[150,.1],[294,.115],[441,.061],[588,.033]]){
      const voice=ctx.createOscillator(),amp=ctx.createGain();
      voice.frequency.setValueAtTime(hz*.97,t);voice.frequency.linearRampToValueAtTime(hz,t+.08);
      voice.frequency.linearRampToValueAtTime(hz*.99,t+1.1);
      amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(g,t+.076);
      amp.gain.linearRampToValueAtTime(.91*g,t+.94);amp.gain.exponentialRampToValueAtTime(.0001,t+1.49);
      voice.connect(amp);amp.connect(bus);voice.start(t);voice.stop(t+1.5);
      voice.onended=()=>{voice.disconnect();amp.disconnect()};
     }
     break;
    case 'thunder':
     pulse(0,1.3,1750,96,.45,'noise',.035);
     for(let i=0;i<7;i++)pulse(.08+i*.34,3+Math.random(),150+Math.random()*130,51,1.55-.14*i,'noise',.08+Math.random()*.29);
     break;
    case 'drop':case 'weigh':
     for(let i=0;i<17;i++)clang(i*(name==='drop' ? .17-.004*i:.19),290+Math.random()*180,.29);
     pulse(0,3.5,340,120,.54,'noise',.34);break;
    case 'door':clang(0,470,.32);clang(.24,133,.59);pulse(.24,.42,145,55,.24);break;
    case 'latch':clang(0,520,.34);clang(.12,310,.28);break;
    case 'line':pulse(0,.46,1750,140,.47,'noise');pulse(.02,.31,147,62,.19);break;
    case 'land':case 'impact':
     pulse(0,1.4,138,42,.48);pulse(0,1.45,1900,95,.63,'noise');clang(.06,184,.48);
     if(name==='impact')pulse(.14,1.85,440,51,.32,'triangle',.23);
     break;
    case 'step':pulse(0,.18,154,53,.18);pulse(.016,.15,1320,180,.28,'noise');break;
    case 'tool':clang(0,760,.24);clang(.23,630,.18);break;
    case 'brush':pulse(0,.44,860,2200,.23,'noise',.085);pulse(.25,.4,2300,650,.19,'noise',.065);break;
    case 'lever':clang(0,230,.15);break;
    case 'radio':
     if(t-lastRadio<.8)return;
     lastRadio=t;pulse(0,.22,5200,1200,.17,'noise');pulse(.06,.20,980,980,.15);
     pulse(.18,.24,1310,1310,.14);pulse(.37,.27,3900,1800,.12,'noise');break;
    case 'alarm':for(const d of [0,.25,.5])pulse(d,.23,750,650,.23,'triangle');break;
    case 'panel':pulse(0,.16,810,840,.13);break;
    case 'bell':pulse(0,.44,660,660,.12);pulse(.13,.58,990,990,.09);break;
   }
  }
  function apply(scene,prefs,t=ctx.currentTime,weather,ear){
   listenerPosition=ear;
   radio.setVolume(prefs.voices??defaults.voices,t);
   for(const k in buses)buses[k].gain.setTargetAtTime(prefs[k]/100,t,.055);
   const gale=weather&&weather.rain>.55&&weather.knots>=30;
   if(gale&&!storm)stormAt=t+3+Math.random()*3;
   storm=gale;
   if(gale&&t>=stormAt){
    cue('thunder',Math.min(1,.23+scene.rain.gain*1.5),t);
    stormAt=t+15+Math.random()*23;
   }
   out.gain.setTargetAtTime(prefs.muted?0:prefs.master/100,t,.045);
   for(const [id,m] of Object.entries(scene)){
    const {low,gain,stereo,source,group,level}=channels[id];
    gain.gain.setTargetAtTime(level*m.gain*prefs[group]/100,t,.18);
    low.frequency.setTargetAtTime(m.cut,t,.14);
    if(source){
     source.playbackRate.setTargetAtTime(m.rate,t,.24);
     if(stereo)stereo.pan.setTargetAtTime(m.pan,t,.11);
    }
   }
   if(t>=nextCall&&scene.birds.gain>.075&&prefs.birds&&!prefs.muted){
    gull(t+.06);
   }
  }
  return {apply,out,cue,ready,previewBird,radio};
 }
 // Tony Phillips, Larus atricilla.ogg and Chroicocephalus philadelphia.ogg
 // https://commons.wikimedia.org/wiki/File:Larus_atricilla.ogg
 // https://commons.wikimedia.org/wiki/File:Chroicocephalus_philadelphia.ogg
 // https://creativecommons.org/licenses/by/3.0/ — filtered, faded, adjusted and encoded in MP3.
 const gullAudio=[
  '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'+
  't84ZqsKdYo66VJbzCQs+TlMVBm4fZ0nU0ucRXvJXiPMEmjElKtYTcf3jkfmJslPUo9DshOetvCsXmqabR2XJdNTgpkk1YPjI6bfZHID/83LE/yvixpVGexK8'+
  '0Ti0lgPrmJgvN9fJzaptEffSjSFySrLKBEhVq6RotV8yZX4lxVNcWfT7tXuTgqQn5fORLUhRVCmn7XSll7kujWfgwiSEqCTwEeSejgdJBkTHSuRcpjfh4laO'+
  'vQoX+ES44urXqeVYR1AG6bpWD+y3kyLkhzOwFSlCUgSSDsQSYOwJWQzJ84PkZyasoqJSyueq1AWoT1mpi5Cetk4vEZErKT6R51q7p0OQ7Lj/83LE+Sqauoim'+
  'exMUpoKgtJD4ul47C5gJSYVw6E0wMzAvGxEqTMwNGTh1CMiUhDMShKQs9kiTSEQljaiIiPvMGWiJpJ7DUpoYERpXES2asKtVzrRSRNR/u2kp0hpJlgKoSeOk'+
  'RKAYiiIGo3qqt2Jye4fRtKVQq1MGMJKbh9qkno4UwhTailGS0cxeS/GVuEeo4V5alZV0hQchTy1NFqZUtOT06KqdxsSYlzQlRklCbgE8KToyBs7/83LE+CtS'+
  'unACexL6Hx0qMYq5UknjawSl5JBEfSqOodEcGqxsmsVKpoDYpqFR6ORcHa5JUnSM5gYfMXdpGYlZIWluehKwalIvFs9zzlYFAoGNOS1tIsz41PmmlqSmKrSJ'+
  'aCUooosklYGjcWPNN/91TEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/83DE'+
  '9CsavjQAew05VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'+
  'VVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/z'+
  'csRVAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'+
  'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'+
  'VQ==',
  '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'+
  'MSg47JOSOM1DAnNDGkXI10izR2JCTHR6QdR6oWuVIO13eF2gd6Krb+l7e1vnHWvZNIusN17XLY3ABtYP0ljWMyXFWzAlSqTlZZ4erDe/D7c+Wkm0Uoj+pexN'+
  'SFKpglV0roSwd0TkSI+aq9C6p3I2DdFmmkhJUwLIlSlB//NyxPgtK3aAAHsM/SLInbm0RtAkehbESpNszf7KSpWpwxSLyocY+2Wlnmq/qP2NlI6DfNEXxpai'+
  '3w2aLzdwiarDQGVlWqfOnGDSrGbARIFQKoLQ/3Esuh+x1LmCe+oyOMpwgYiUpMDL8/YO2hPWBCLQ4iLGII6sCEOwcgNGoKSkAMPwSgZFQVIZKViCWeKysSUA'+
  'JQpLw7NmKEISr2kMRUh8lBqcGIIoCocQalk6jtK5KiJRk+CK//NwxO0oO86EpGGHk/JrAlGxJREotWt6aFxFMhJirtQwmyKigBg03BFKS4qXJREJiEUskTvj'+
  'QhHRUjCryFyJFNDlRSJrxE+QYoc7HEi0ZnDkgVHuR7aaok89yJQU85T1QkJgkSLRNRBkv2OS7z+cAlm7/vbWpq//fPzcr/5RSTUaiFm4+x2D9uxIsFRNntXq'+
  'qpyMVs40kQnKOIkVkQJGoAkaITJFAmmQoc/LM/0i30RISElFLNj/83LE9TFDwlACYk2rVAyZ6rNWqKWUwsGkxSziwqneTQs01KX9IpWhhJCcBImWCwmkigRI'+
  'ioZJaWFSgqRImus17p5CKSXDQCSLRat7kd5xKq7VP2f+xzb/jbJ0VXb41fXzy1Pv3tsoiGJRFiJ4NZYOwVdVFDHWfO8yx1ret63rerm9d1+u6/G7em4wQBRY'+
  'wa+UZQ0dWMMQzgATIjmvtKjcksXcDRkZEZP///5kf/+9bxtTsKXSYE3/83LE2iVLOeigMk0eGdFEpM2TkAgxILQwmes41rLsw8YAyYoEa1UBQo8Jd+EYswMy'+
  'WBjEesGvVCEeNFYblcBSud7jljrXdU2bck30HDOoCqkN+mJDIYlhbq35bvLuu/3////////f4/SwEo+XpaEYU0YMycR2DDgGfQc06xPYgs2lTEFNRTMuMTAw'+
  'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/83LE7i4i+TQK0HVJVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'+
  'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'+
  'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
 ];
 return {preferences,listener,mix,graph,watch};
})();
