/* Original onboard soundscape. Local +Z is forward, +X is starboard.
   Web Audio runs on real time even when the navigation clock is accelerated. */
'use strict';
const ShipSound=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI;
 const defaults={master:62,machines:80,sea:78,effects:76,birds:57,muted:false};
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
  plant:[1,6200,.028,400],control:[.38,760,.045,540],hall:[.42,920,.23,1300],
  cabin:[.29,590,.15,840],bridge:[.33,850,.34,1650],deck:[.53,1800,1,10400],
  outside:[.95,1700,1,9800],dive:[.5,490,.65,460]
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
   point('diesel'+i,side*3.63,.06,-6.38,s.engines[i] ? .42+.44*rev+.21*power:0,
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
  sources.birds={gain:!dive&&minutes>=330&&minutes<1130?breeze*(coastal?1:.34)*(1-clamp((wind-.35)*2.3)):0,
   rate:1,cut:airCut,pan:0};
  // Physical sources follow the working station and the boat coming alongside.
  const {lift,progress=0,tender,hit,traffic}=events;
  const hauling=s.mooringOp&&!s.mooringOp.waiting;
  const [mx,my,mz]=hauling?Offshore.mooringStations(s)[s.mooringOp.index]:[0,3,0];
  const crane=lift&&lift.k!=='crew',moving=progress<.16||progress>.31&&progress<.86||progress>.92;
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
     for(let j=0;j<Math.min(380,data.length-i);j++)data[i+j]+=Math.exp(-j/62)*(.46*rand()+.33*Math.sin(tau*j*f/sr));
    }
    continue;
   }
   if(rotor){
    const beat=1+.37*Math.cos(tau*7*t)+.14*Math.cos(tau*14*t);
    data[i]=beat*(.42*n+.12*Math.sin(tau*105*t)+.07*Math.sin(tau*210*t));
   }else{
    const hz=motor?40:60,p=t*hz,k=Math.floor(p),u=(p-k)/hz;
    const strength=[.93,.74,.86,1,.81,.95,.69,.83][k%8];
    const thump=Math.exp(-u*144)*(.41*Math.sin(tau*123*u)+.27*Math.sin(tau*256*u));
    const clack=Math.exp(-u*460)*(.38*n+.13*Math.sin(tau*1450*u));
    data[i]=strength*(thump+clack)+.14*Math.sin(tau*p)+.085*Math.sin(tau*2*p)+.12*n;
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
    }else{
     if(p.progress<.23&&progress>=.23)play('latch');
     if(p.progress<.86&&progress>=.86)play(lift.item?.type==='bag'?'line':'land');
    }
   }
  };
 }
 function graph(ctx){
  const out=ctx.createGain(),lim=ctx.createDynamicsCompressor();
  out.gain.value=0;lim.threshold.value=-14;lim.knee.value=10;lim.ratio.value=6;
  lim.attack.value=.005;lim.release.value=.24;out.connect(lim);lim.connect(ctx.destination);
  const cache={},channels={},now=ctx.currentTime;
  function channel(id,group,level,kind,band,freq,q){
   const gain=ctx.createGain(),low=ctx.createBiquadFilter();
   low.type='lowpass';low.Q.value=-3;gain.gain.value=0;
   low.connect(gain);
   const stereo=ctx.createStereoPanner?.();
   if(stereo){gain.connect(stereo);stereo.connect(out)}else gain.connect(out);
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
   channel('surf'+i,'sea',.32,'noise','bandpass',1250,.67);
  }
  channel('generator','machines',.45,'aux');
  channel('pump','machines',.41,'rotor','bandpass',480,1.5);
  channel('swell','sea',1.05,'noise','lowpass',245,-2);
  channel('wind','sea',.61,'noise','bandpass',370,.81);
  channel('rain','sea',.18,'noise','highpass',1700,-1);
  channel('birds','birds',.37);
  channel('gust','sea',.37,'noise','bandpass',630,3.1);
  channel('drops','sea',.53,'drops');
  channel('splash0','sea',.43,'noise','bandpass',730,.53);
  channel('splash1','sea',.43,'noise','bandpass',790,.57);
  channel('winch','effects',.55,'rotor','bandpass',750,1.75);
  channel('tender','machines',.56,'motor');
  channel('traffic','machines',.65,'motor');
  let nextCall=now+2.7;
  function gull(t){
   const lane=channels.birds,pan=Math.random()*1.5-.75;
   if(lane.stereo)lane.stereo.pan.setTargetAtTime(pan,t,.09);
   const base=670+Math.random()*240,n=Math.random()>.5?2:1;
   for(let i=0;i<n;i++){
    const start=t+i*.63,duration=.34+.22*Math.random(),f=base*(1-.14*i);
    const o=ctx.createOscillator(),env=ctx.createGain();
    o.type='triangle';
    o.frequency.setValueAtTime(f*.74,start);
    o.frequency.exponentialRampToValueAtTime(f*1.24,start+.08);
    for(let j=1;j<=9;j++){
     const flutter=(1.24-.37*j/9)+.027*Math.sin(j*2.7);
     o.frequency.exponentialRampToValueAtTime(f*flutter,start+.08+j*(duration-.08)*.077);
    }
    o.frequency.exponentialRampToValueAtTime(f*.62,start+duration);
    env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(.23,start+.055);
    env.gain.exponentialRampToValueAtTime(.001,start+duration);
    o.connect(env);env.connect(lane.low);o.start(start);o.stop(start+duration+.02);
    o.onended=()=>{o.disconnect();env.disconnect()};
   }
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
     pulse(0,1.3,2900,96,.8,'noise',.035);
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
    gull(t+.06);nextCall=t+13+Math.random()*28;
   }
  }
  return {apply,out,cue};
 }
 return {preferences,listener,mix,graph,watch};
})();
