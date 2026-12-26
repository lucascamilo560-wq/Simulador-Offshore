/* Original game state; all navigation and operating limits are fictional game parameters. */
'use strict';
const Offshore=(()=>{
const oceanGrid=typeof OceanChart!=='undefined'?OceanChart:typeof require==='function'?require('./ocean.js'):null;
const anp=typeof AnpUnits!=='undefined'?AnpUnits:require('./anp-units.js');
const geo=typeof AcuMap!=='undefined'?AcuMap:require('./acu-map.js');
// Dimensions from the supplied vessel particulars. Local origin intentionally preserved.
// Distances from centreline. The outboard face leaves 1.10 m to the inner plating.
const cargoRail=Object.freeze({inner:7.46,outer:7.60,side:8.70,passage:1.10,containerHalf:1.395});
const vesselSpec=Object.freeze({cargoRail,loa:84.73,beam:18.29,depth:7.32,designDraft:5.87,designFreeboard:1.45,bow:34,stern:-50.73,deckAft:-49.2,deckForward:.4,bays:10,bayPitch:5.35,bayFirst:2.9});
const NM=1852,rad=d=>d*Math.PI/180,port={x:-70,z:100,name:'Porto do Açu · T2'};
const dockHeading=geo.dockHeading,dockDegrees=(Math.round(dockHeading*180/Math.PI)+360)%360;
const dockLocal=(x,z)=>({x:port.x+x*Math.cos(dockHeading)+z*Math.sin(dockHeading),z:port.z-x*Math.sin(dockHeading)+z*Math.cos(dockHeading)});
// T2 sits forward of the geographical shoreline. Coordinates are metres in
// the berth frame. The outer faces of the pads form one continuous limit.
const quay=Object.freeze({back:-119.5,wall:-14.5,face:-11.4,start:-112.5,end:132.5,
 padStart:-105,padSpacing:13,padLength:3,strake:.15});
function dockFrame(x,z){
 const c=Math.cos(dockHeading),b=Math.sin(dockHeading);
 return {x:(x-port.x)*c-(z-port.z)*b,z:(x-port.x)*b+(z-port.z)*c};
}
const quayBox=[[quay.back,quay.start],[quay.face,quay.start],[quay.face,quay.end],[quay.back,quay.end]];
function quayGap(x,z,h){
 if(Math.abs(x-port.x)>245||Math.abs(z-port.z)>245)return Infinity;
 const p=dockFrame(x,z);
 if(p.z<quay.start-53||p.z>quay.end+53||p.x>55||p.x<quay.back-53)return Infinity;
 const a=Math.sin(h-dockHeading),c=Math.cos(h-dockHeading);
 let min=Infinity;
 for(const [u,v] of playerHull)min=Math.min(min,p.x+u*c+v*a);
 return min-quay.face-quay.strake;
}
function quayDepth(x,z,h){
 const gap=quayGap(x,z,h);
 if(gap>=0)return 0;
 const p=dockFrame(x,z);
 if(p.z>quay.start+53&&p.z<quay.end-53&&p.x>-47)return -gap;
 return polygonOverlap(footprint(playerHull,p.x,p.z,h-dockHeading),quayBox,quay.strake);
}
function clearOldBerth(s){
 if(!quayDepth(s.x,s.z,s.h))return;
 const p=dockFrame(s.x,s.z);
 if(p.x<quay.wall-1||p.z<quay.start-50||p.z>quay.end+50)return;
 const shift=.02-quayGap(s.x,s.z,s.h),next=dockLocal(p.x+shift,p.z);
 if(obstacle(next.x,next.z,s.h)||nearbyTraffic(s,180).some(t=>hullDepth({...s,...next},t)>0))return;
 Object.assign(s,next,{contact:false});
 if(s.dp){s.dpX=s.x;s.dpZ=s.z}
}
// Schematic B-Port slips: the authored water cutouts are shared with the map.
const slips=geo.slips.map(q=>{let side=q.id===8?'BE':'BB';return {...q,along:q.z,side,h:dockHeading+Math.PI/2,...dockLocal(q.edge-15.5,q.z+(side==='BB'?2.52:-2.52)),name:'Slip '+q.id+' · B-Port'}});
const berthHeading=s=>s.berthId?berthTarget(s.berthId,s.berthSide).h:s.berthSide==='BE'?angle(dockHeading+Math.PI):dockHeading;
const slipById=id=>slips.find(q=>q.id===Number(id));
const parkedVessels=slips.filter(q=>q.occupied).map(q=>({...dockLocal(q.edge-21,q.along),h:q.h,id:'PSV atracado · slip '+q.id,slip:q.id,kind:'support',speed:0}));
function slipStart(id){let q=slipById(id);return q&&!q.occupied?{...dockLocal(q.edge+85,q.along),h:q.h}:null}
function slipAssessment(s,id=s.slipId){let q=slipById(id);if(!q||q.occupied)return 'Gaveta indisponível.';
 if(s.contact||s.trafficContact||terrainDepth(s.x,s.z,s.h)>1e-6)return 'Afaste o casco da estrutura.';
 let dx=s.x-q.x,dz=s.z-q.z,c=Math.cos(dockHeading),b=Math.sin(dockHeading);
 if(Math.abs(dx*c-dz*b)>3||Math.abs(dx*b+dz*c)>.87)return 'Aproxime o '+(q.side==='BB'?'bombordo':'boreste')+' da marca junto à defensa.';
 if(Math.abs(angle(s.h-q.h))>.05)return 'Alinhe com a proa para o canal.';
 if(groundSpeed(s)>.23||Math.abs(s.yaw)>.025)return 'Reduza o movimento antes de confirmar.';
 return '';}
const toLocal=(lon,lat)=>({x:(lon-geo.origin[0])*geo.metresPerDegree[0],z:(lat-geo.origin[1])*geo.metresPerDegree[1]});
const toGeo=(x,z)=>({lon:geo.origin[0]+x/geo.metresPerDegree[0],lat:geo.origin[1]+z/geo.metresPerDegree[1]});
const portEntry={...toLocal(-40.975,-21.837),h:rad(250)};
const macae=typeof MacaeMap!=='undefined'?MacaeMap:require('./macae-map.js');
function inMap(m,x,z,r=0){return x>=m.bounds[0][0]-r&&x<=m.bounds[1][0]+r&&z>=m.bounds[0][1]-r&&z<=m.bounds[1][1]+r}
// The approach to the T1 piers extends past the northern coastline tile.
const atT1=(x,z)=>x>2900&&x<4650&&z>5800&&z<7650;
const localMap=(x,z)=>inMap(geo,x,z)||inMap(macae,x,z)||atT1(x,z);
// One continuous mainland for manoeuvres, passage, bridge displays and world.
// The port rectangles select local detail only. Their edges are not beaches.
const coast=macae.coast;
const coastRows=new Map(),coastSegments=[];
const coastTop=coast.p.at(-3)[1],coastBottom=coast.p[0][1];
const coastCoverage=(x,z)=>x>=coast.p[0][0]&&x<=12000&&z>=coastBottom&&z<=coastTop;
const coastShapes=[coast,...[geo,macae].flatMap(m=>m.features.filter(p=>p.type==='island'||p.type==='pier'))];
for(let i=1;i<coast.p.length-2;i++){
 const [x,z]=coast.p[i-1],[X,Z]=coast.p[i];
 const e=segment({x,z},{x:X,z:Z});
 coastSegments.push(e);
 for(let j=Math.floor(Math.min(z,Z)/256);j<=Math.floor(Math.max(z,Z)/256);j++){
  if(!coastRows.has(j))coastRows.set(j,[]);
  coastRows.get(j).push(e);
 }
}
function mainland(x,z){
 if(!coastCoverage(x,z))return false;
 let inside=false;
 for(const e of coastRows.get(Math.floor(z/256))||[]){
  if((e.z>z)!==(e.z+e.dz>z)&&x<e.x+e.dx*(z-e.z)/e.dz)inside=!inside;
 }
 return inside;
}
function chartLand(x,z){
 if(mainland(x,z))return true;
 for(const q of solidTerrain){
  if(q.p===coast.p||x<q.minX||x>q.maxX||z<q.minZ||z>q.maxZ)continue;
  if(signedPolygon(x,z,q.p)>=0)return true;
 }
 return false;
}
function chartRelief(x,z){
 if(chartLand(x,z))return 0;
 const bed=bedAt(x,z);
 if(bed!=null)return -bed;
 const p=toGeo(x,z),level=oceanGrid?.relief(p.lon,p.lat);
 // A mixed ETOPO pixel is not a depth sounding. Never invent one.
 return level>=0&&coastCoverage(x,z)?null:level;
}
function alongCoast(x,z,range){
 if(x<coast.p[0][0]-range||x>5000+range||z<coastBottom-range||z>coastTop+range)return Infinity;
 let d=Infinity;
 for(const e of coastSegments){
  if((e.z-z>range&&e.z+e.dz-z>range)||(z-e.z>range&&z-e.z-e.dz>range))continue;
  d=Math.min(d,lineDistance2(x,z,e));
 }
 return Math.sqrt(d);
}
// Old versions rendered water beyond the edge of the local map. Reposition
// only invalid, unattached saves in the newly modelled strip, once.
function restoreCoast(s){
 if(s.moored||s.mooringOp||s.rescue||s.balance?.loss||s.hose||s.liftActive||s.anchor==='fundeado'||localMap(s.x,s.z))return;
 if(!coastCoverage(s.x,s.z)||(!mainland(s.x,s.z)&&!obstacle(s.x,s.z,s.h)))return;
 let nearest=Infinity,landing=null;
 for(const e of coastSegments){
  const t=clamp(((s.x-e.x)*e.dx+(s.z-e.z)*e.dz)*e.inv,0,1);
  const x=e.x+t*e.dx,z=e.z+t*e.dz,n=Math.sqrt(e.inv);
  const q={x:x+e.dz*n*560,z:z-e.dx*n*560};
  const d=dist(q,s);
  if(d>=nearest||mainland(q.x,q.z)||alongCoast(q.x,q.z,410)<410||obstacle(q.x,q.z,s.h))continue;
  if(nearbyTraffic({...s,...q},280).length)continue;
  const k=keel(s,q.x,q.z,s.h);
  if(k&&k.ukc<1.5)continue;
  nearest=d;landing=q;
 }
 if(!landing)return;
 stop(s);
 Object.assign(s,landing,{contact:false,grounded:false,lowWater:false,trafficContact:null,factor:1,dp:false,dpHandover:false,lastDeep:null,u:0,w:0,yaw:0,groundVX:0,groundVZ:0});
 logEvent(s,'Costa atualizada · posição antiga em terra corrigida para água livre');
}

// A berth has one working face. Its local +X is always the water side.
// Concrete, fender contact, cable ends, chart and target use this same frame.
// These are game positions based on shoreline sections, not pilotage data.
const berths=[];
function pierPoint(b,x,z){
 return {x:b.wallX+x*b.c+z*b.a,z:b.wallZ-x*b.a+z*b.c};
}
function pierFrame(b,p){
 const x=p.x-b.wallX,z=p.z-b.wallZ;
 return {x:x*b.c-z*b.a,z:x*b.a+z*b.c};
}
function addFace(id,name,kind,A,B,options={}){
 const h=Math.atan2(B.x-A.x,B.z-A.z),length=Math.hypot(B.x-A.x,B.z-A.z);
 const b={id,name,kind,length,h,c:Math.cos(h),a:Math.sin(h),wallX:(A.x+B.x)/2,wallZ:(A.z+B.z)/2,
  height:3.72,pad:1.45,side:'BB',group:'T2',...options};
 b.radius=length*.5+65;
 const back=b.group==='T1'?-12:-.6;
 b.corners=[[back,-length/2],[b.pad,-length/2],[b.pad,length/2],[back,length/2]].map(([x,z])=>{
  const p=pierPoint(b,x,z);return [p.x,p.z];
 });
 berths.push(b);
}
function reach(prefix,name,kind,A,B,n=1,options={}){
 const point=u=>dockLocal(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u);
 for(let i=0;i<n;i++)addFace(prefix+(n===1?'':i+1),name+(n===1?'':' '+(i+1)),kind,point(i/n),point((i+1)/n),options);
}
reach('bport','B-Port · Cais Sul','base',[-14.5,-112.5],[-14.5,132.5],1,{pad:3.1,height:3.78,legacy:true});
reach('norte','B-Port · Cais Norte','supply',[1,170],[14,410],2);
reach('navship','Navship · Cais 1','repair',[19,553],[28,666]);
reach('navship2','Navship · Cais 2','repair',[28,666],[37,779]);
// ATLAS is solid during free navigation. Yard control handles authorized dockings.
const atlas={...dockLocal(-55,464),h:dockHeading+Math.PI/2,length:127,beam:49,height:17};
atlas.corners=[[-24.5,-63.5],[24.5,-63.5],[24.5,63.5],[-24.5,63.5]].map(([x,z])=>{
 const p=dockLocal(-55+z,464-x);return [p.x,p.z];
});
reach('intermoor','InterMoor','anchors',[-30,-566],[-26,-479]);
reach('nov','NOV','reels',[-38,-774],[-30,-570]);
reach('technip','TechnipFMC · Flexibrás','reels',[-61,-1274],[-38,-780],2);
reach('tmult','T-MULT','bulk',[90,1204],[521,1093],2);
reach('tecma','TECMA','fuel',[555,1060],[1100,919],2);
reach('dome','DOME','yard',[1190,309],[557,337],5);
reach('tla','TLA','fuel',[1890,467],[1530,479],2);
reach('nautico','Centro Náutico','launch',[1440,854],[1576,869]);
reach('molhe','Molhe Sul','yard',[3020,93],[2710,170]);
// T1 is represented separately offshore. The positions here are exercises
// alongside the bulk and oil piers, not permission to berth a PSV there.
reach('ore-leste','T-ORE · Leste','ore',[6257,3140],[6373,3525],1,{group:'T1'});
reach('ore-oeste','T-ORE · Oeste','ore',[6331,3529],[6211,3148],1,{group:'T1'});
reach('oil-sul','T-OIL · Sul','oil',[6625,2860],[6737,3216],1,{group:'T1'});
reach('oil-central','T-OIL · Central','oil',[6750,3255],[6863,3614],1,{group:'T1'});
reach('oil-norte','T-OIL · Norte','oil',[6880,3665],[6994,4027],1,{group:'T1'});
for(const f of macae.features.filter(f=>/^Pier [123]$/.test(f.name))){
 const i=Number(f.name.slice(-1));
 const p=f.p.map(([x,z])=>({x,z}));
 // One longitudinal edge per side. Reverse the direction on the opposite face.
 for(const [u,v,letter] of [[2,1,'a'],[0,3,'b']]){
  const a=p[u],b=p[v],c=p[(u+2)%4];
  const flip=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>0;
  addFace('im'+i+letter,'Imbetiba · Píer '+i+letter.toUpperCase(),'imbetiba',flip?b:a,flip?a:b,
   {group:'Macaé',height:3.4,pad:1.18,tip:u<2?1:-1});
 }
}
const berthById=id=>berths.find(b=>b.id===id);
function berthTarget(id,side='BB'){
 const b=berthById(id);if(!b)return null;
 const reverse=side==='BE',d=reverse?-1:1;
 return {...pierPoint(b,b.pad+vesselSpec.beam/2+quay.strake+.08,8.36*d),h:b.h+(reverse?Math.PI:0),side,id,name:b.name};
}
function berthStart(id,side='BB'){
 const b=berthById(id),p=berthTarget(id,side);if(!b)return null;
 const mac=b.kind==='imbetiba';
 return {...pierPoint(b,b.pad+(mac?21:56),mac?b.tip*94:0),h:p.h};
}
function pierGap(b,s){
 const p=pierFrame(b,s),a=Math.sin(s.h-b.h),c=Math.cos(s.h-b.h);
 let min=Infinity;
 for(const [x,z] of playerHull)min=Math.min(min,x*c+z*a);
 return p.x+min-b.pad-quay.strake;
}
function berthReading(s){
 const b=berthById(s.berthId);if(!b)return null;
 const target=berthTarget(b.id,s.berthSide),p=pierFrame(b,s);
 // Project the perpendicular from the hull midpoint to this face into
 // the vessel frame. The camera orientation never enters this calculation.
 const yaw=angle(s.h-b.h),cos=Math.cos(yaw),z=p.z-8.36*cos;
 const lateral=p.x-8.36*Math.sin(yaw),along=-z*cos;
 const side=Math.abs(cos)<.7||lateral<0?null:cos>0?'BB':'BE';
 const facing=b.tip&&side?(cos*b.tip>0?'proa para fora':'proa para dentro'):'';
 return {side,facing,along,heading:target.h,error:angle(s.h-target.h),gap:pierGap(b,s),
  longitudinal:z,lateral,limit:b.length<100?Math.max(4,(b.length-vesselSpec.loa)/2+2):8};
}
function berthCheck(s){
 const b=berthById(s.berthId);if(!b)return 'Selecione um berço.';
 const q=berthReading(s);
 if(s.grounded||s.trafficContact)return 'Verifique o fundo e o tráfego.';
 if(q.lateral<0)return 'Fora da face selecionada · '+b.name;
 if(q.side&&q.side!==(s.berthSide||'BB'))return 'Cais a '+q.side+' · ordem por '+(s.berthSide||'BB')+'. Confira a proa.';
 if(Math.abs(q.error)>.065)return 'Alinhe a proa em '+String((360+Math.round(q.heading*180/Math.PI))%360).padStart(3,'0')+'°.';
 if(Math.abs(q.longitudinal)>q.limit)return 'Cais a '+q.side+' · marca '+Math.abs(q.along).toFixed(1)+' m a '+(q.along>0?'vante':'ré')+'.';
 if(q.gap>4)return 'Cais a '+q.side+' · defensas a '+q.gap.toFixed(1)+' m.';
 if(q.gap<-.001)return 'Afaste o casco da defensa.';
 if(groundSpeed(s)>.30||Math.abs(s.yaw)>.015)return 'Reduza o movimento antes dos cabos.';
 return '';
}
const launches=[];
for(const [x,z,n,h,step,k] of [[-235,-2480,4,-.63,23,'B-Port'],[112,-2660,5,.06,25,'Transporte'],[-224,-2323,3,.73,24,'Transporte']]){
 for(let j=0;j<n;j++){
  const p=dockLocal(x+j*step*Math.sin(h),z+j*step*Math.cos(h));
  launches.push({...p,h:dockHeading+h,kind:k,id:k+' '+(launches.length+1),speed:0});
 }
}
const launchHull=[[-2.4,-7.4],[2.4,-7.4],[2.4,4.5],[0,8.1],[-2.4,4.5]];
const slipPads=slips.flatMap(q=>[-1,1].map(d=>{
 const edge=q.along+d*q.width/2;
 return [[q.back,edge+d*.12],[q.edge,edge+d*.12],[q.edge,edge-d*.34],[q.back,edge-d*.34]].map(([u,v])=>{
  const p=dockLocal(u,v);return [p.x,p.z];
 });
}));
// The same simulated cushion as the original T2 quay, in metres/second.
// Only the seaward faces are compliant. Ends of piers and the back of a slip
// are solid. These values are gameplay parameters, not berthing limits.
const fenderLimit=.32;
const fenderFaces=berths.concat(slips.flatMap(q=>[-1,1].map(d=>{
 const mid=dockLocal((q.back+q.edge)/2,q.along+d*q.width/2);
 const h=dockHeading+d*Math.PI/2,length=q.edge-q.back;
 return {wallX:mid.x,wallZ:mid.z,h,a:Math.sin(h),c:Math.cos(h),pad:.34,length,radius:length/2+55};
})));
function fenderTouch(x,z,h,depth){
 if(depth<=0)return null;
 for(const b of fenderFaces){
  if(Math.abs(x-b.wallX)>b.radius||Math.abs(z-b.wallZ)>b.radius)continue;
  const p=pierFrame(b,{x,z}),a=Math.sin(h-b.h),c=Math.cos(h-b.h);
  if(p.x<b.pad||p.x>55||Math.abs(p.z)>b.length/2+53)continue;
  // The hull support line must actually intersect the finite face.
  let min=Infinity,lo=Infinity,hi=-Infinity,corner;
  for(const [u,v] of playerHull){
   const across=u*c+v*a,along=v*c-u*a;
   if(across<min-1e-7){min=across;lo=hi=along;corner=[u,v]}
   else if(Math.abs(across-min)<1e-7){lo=Math.min(lo,along);hi=Math.max(hi,along)}
  }
  if(p.z+lo>b.length/2||p.z+hi< -b.length/2)continue;
  if(Math.abs(p.x+min-b.pad-quay.strake+depth)>1e-5)continue;
  return {b,corner,lo,hi};
 }
 return null;
}
function landingSpeed(f,v,omega){
 const {b,lo,hi}=f;
 return Math.max(0,-v.x*b.c+v.z*b.a-Math.min(omega*lo,omega*hi));
}
function harbourDepth(x,z,h){
 let hull,depth=0;
 if(Math.abs(x-atlas.x)<130&&Math.abs(z-atlas.z)<130){
  hull=footprint(playerHull,x,z,h);
  depth=polygonOverlap(hull,atlas.corners,quay.strake);
 }
 if(Math.abs(x)<550&&Math.abs(z)<610){
  const d=dockFrame(x,z);
  if(d.x<40&&d.x>-160&&d.z<-110&&d.z>-540){
   hull=footprint(playerHull,x,z,h);
   for(const pad of slipPads)depth=Math.max(depth,polygonOverlap(hull,pad,quay.strake));
  }
 }
 for(const b of berths){
  if(b.legacy||Math.abs(x-b.wallX)>b.radius||Math.abs(z-b.wallZ)>b.radius)continue;
  const p=pierFrame(b,{x,z});
  if(Math.abs(p.x)>55||Math.abs(p.z)>b.length/2+53)continue;
  hull=hull||footprint(playerHull,x,z,h);
  depth=Math.max(depth,polygonOverlap(hull,b.corners,quay.strake));
 }
 for(const t of launches)if(Math.abs(x-t.x)<64&&Math.abs(z-t.z)<64){
  hull=hull||footprint(playerHull,x,z,h);
  depth=Math.max(depth,polygonOverlap(hull,footprint(launchHull,t.x,t.z,t.h),0));
 }
 return depth;
}
const mapAt=(x,z)=>inMap(macae,x,z)?macae:geo;
// Coordinate transcriptions and dates in data/ANCHORAGES.md. Not for navigation.
function zone(id,name,p,selectable=true){
 const x=p.reduce((a,b)=>a+b.x,0)/p.length,z=p.reduce((a,b)=>a+b.z,0)/p.length;
 return {id,name,x,z,p:p.map(q=>[q.x,q.z]),selectable,basin:'Fundeio'};
}
const macZone=(id,name,list,enabled)=>zone(id,'Macaé · '+name,list.map(([a,b])=>toLocal(-41-b/60,-22-a/60)),enabled);
const anchorage={
 interno:zone('interno','Açu · F11',[toLocal(-41-.322/60,-21-52.96/60)]),
 externo:zone('externo','Açu · F2',[[52.25,57.81],[52.25,55.7],[53.75,55.7],[53.75,57.81]].map(([a,b])=>toLocal(-40-b/60,-21-a/60))),
 alfa:macZone('alfa','Alfa',[[21.5,45],[21.5,43.9],[22.5,43.9],[22.5,45]]),
 bravo:macZone('bravo','Bravo',[[23.2,43],[23.8,42.2],[24.5,43.25],[24.2,44]],false),
 charlie:macZone('charlie','Charlie',[[24.5,41],[24.5,39],[25.5,39],[25.5,41]],false),
 delta:macZone('delta','Delta',[[23.9,45.7],[24.8,45.2],[25.2,46.2],[24.4,46.7]])
};
function inZone(s,id){
 const z=anchorage[id];
 if(s.anchor==='fundeado'&&s.anchorWatch?.origin)s=s.anchorWatch.origin;
 return !!z&&(z.p.length===1?dist(s,z)<=80:signedPolygon(s.x,s.z,z.p)>=-1e-6);
}
const point=(p,nm,deg,name)=>({x:p.x+Math.sin(rad(deg))*nm*NM,z:p.z+Math.cos(rad(deg))*nm*NM,name});
// Official public ANP coordinates, frozen for offline gameplay. Work positions are fictional.
const oldA=point(port,670,120,'Unidade Atlântico'),oldB=point(oldA,5,65,'FPSO Mar Azul'),oldC=point(oldA,2,350,'Unidade Coral'),oldD=point(oldA,10,190,'Unidade Horizonte'),oldPorts={a:oldA,b:oldB,c:oldC,d:oldD};
const missionIds={a:'P-25',b:'P-31',c:'FORTE',d:'P-54'};
const allUnits=anp.map(u=>({...u,...toLocal(u.lon,u.lat)}));
const missionUnit=id=>allUnits.find(u=>u.id===missionIds[id]);
const unitCenter=id=>id==='port'?port:missionUnit(id)||allUnits.find(u=>u.id===id);
const portFor=id=>{let u=missionUnit(id);return {x:u.x-52,z:u.z,name:u.name,id:u.id}};
const a=portFor('a'),b=portFor('b'),c=portFor('c'),d=portFor('d'),ports={port,a,b,c,d},shortPorts={port:{x:-70,z:100},a:{x:160,z:430},b:{x:395,z:690}};
for(const [key,id] of Object.entries({e:'P-43',f:'P-65',g:'P-08',j:'POLVO A',k:'PEREGRINO A',l:'PPM-1',m:'WHPC',n:'Bravo'})){
 missionIds[key]=id;ports[key]=portFor(key);
}
const isFPSO=id=>unitCenter(id)?.type==='fpso';
const worldOffset=id=>({x:ports[id].x-(shortPorts[id]?.x||0)+(id==='a'?10:id==='b'?14:0),z:ports[id].z-(shortPorts[id]?.z||0)});
const bounds={minX:Math.min(-25000,...allUnits.map(u=>u.x))-65000,maxX:Math.max(25000,...allUnits.map(u=>u.x))+65000,minZ:Math.min(-25000,...allUnits.map(u=>u.z))-65000,maxZ:Math.max(25000,...allUnits.map(u=>u.z))+65000};
// Geographic plotting never changes the helm or pilot. Points of offshore arrival are virtual.
function navDestination(s,id){
 if(id==='exercise')return {...voyageTarget(s,id),id};
 if(anchorage[id]?.selectable){const {name,x,z}=anchorage[id];return {id,name,x,z}}
 if(id==='port')return {...(s.berthId?berthTarget(s.berthId,s.berthSide):port),id:'port'};let alias=Object.keys(missionIds).find(k=>missionIds[k]===id)||id,u=unitCenter(alias);if(!u)return null;let plan=s.approachPlans?.[alias];if(plan&&s.clearance[alias])return {x:plan.x,z:plan.z,name:u.name,id:u.id,work:true};let dx=s.x-u.x,dz=s.z-u.z,d=Math.hypot(dx,dz);if(d<1){dx=-1;dz=0;d=1}return {x:u.x+dx/d*650,z:u.z+dz/d*650,name:u.name+' · espera sugerida',id:u.id,wait:true}}
// Virtual waypoints tested against the game's frozen OSM collision polygons.
const portPassage=[{...dockLocal(65,0),name:'Área de manobra'},{x:-150,z:650,name:'Canal interno'},{x:3450,z:3100,name:'Saída dos molhes'},{x:portEntry.x,z:portEntry.z,name:'Águas abertas'}];
// Check the line against the game coastline, with the hull's approximate footprint.
// Restricted to the frozen local geometry; this is not a navigational safety check.
function clearLeg(a,b,heading){
 let d=dist(a,b),h=heading??Math.atan2(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(d/25));
 for(let j=0;j<=n;j++){let f=j/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;if(terrainDepth(x,z,h)>1e-6)return false}
 return true;
}
const offshoreGates=[6000,7500,9000,11000,13000,16000].map(x=>({x,z:portEntry.z,name:'Afastamento da costa'}));
function offshoreDetour(a,b){
 if(clearLeg(a,b))return [];
 // Cross the latitude of São Tomé on its seaward side before turning
 // south-west. Prefer the short diversion if each connecting leg is open.
 for(let g of [...offshoreGates,{...toLocal(-40.92,-22.19),name:'Leste de São Tomé'},{...toLocal(-40.84,-22.47),name:'Ao largo de São Tomé'}]){if(clearLeg(a,g)&&clearLeg(g,b))return [{...g}]}
 return null;
}
// Use the approach corridor of the actual working face in both directions.
// Validate each leg with the same land polygons as the helm.
function rotationRoute(s,id,destination){
 const end=id==='port'&&berthById(s.berthId),macGate={x:-77050,z:-57300,name:'Imbetiba · acesso'};
 const start=berths.find(b=>['base','supply','repair','imbetiba'].includes(b.kind)&&
  ['BB','BE'].some(side=>dist(s,berthTarget(b.id,side))<12));
 const nearMac={x:-77470,z:-57370,name:'Imbetiba · manobra'};
 const turn={x:-77510,z:-57560,name:'Píer 3 · manobra'};
 const mid={x:990,z:-1600,name:'Canal sul'};
 function approach(b){
  const gate=b.id==='im3b'?pierPoint(b,14,94):berthStart(b.id);
  gate.name='Aproximação · '+b.name;
  return b.kind==='imbetiba'?[macGate,nearMac,...(b.id==='im3b'?[turn]:[]),gate]:[portPassage[0],gate];
 }
 const path=start?approach(start).reverse():[],tail=end?approach(end):[];
 if(start)path[0]={...path[0],lateral:true,h:s.h};
 if(end)destination={...destination,lateral:true};
 const origin=path.at(-1)||s,dest=tail[0]||destination;
 const region=p=>inMap(macae,p.x,p.z)?'mac':inMap(geo,p.x,p.z)&&dist(p,port)<4000?'acu':'sea';
 const a=region(origin),b=region(dest);
 if(a==='acu'&&dist(origin,anchorage.interno)<450)path.push(mid,portPassage[0]);
 if(a!==b){
  const mac=[{...toLocal(-41.64,-22.37),name:'Leste de Santana'}];
  const acu=portPassage.slice(1);
  if(a==='acu')path.push(...acu);
  if(a==='mac')path.push(...mac);
  if(a!=='sea'&&b!=='sea')path.push({...toLocal(-40.84,-22.47),name:'Ao largo de São Tomé'});
  if(b==='acu')path.push(...acu.reverse());
  if(b==='mac')path.push(...mac);
 }
 if(id==='interno')path.push(portPassage[0],mid);
 path.push(...tail,destination);
 const out=[];
 for(const point of path){
  const prev=out.at(-1)||s;
  if(dist(prev,point)<1&&point!==destination)continue;
  if(!clearLeg(prev,point,point.lateral?point.h:undefined)){
   const detour=offshoreDetour(prev,point);
   if(!detour)return [];
   out.push(...detour);
  }
  out.push({...point});
 }
 return out;
}
function plotPassage(s,id,destination){
 if((s.rotation||s.classicArrival||s.serviceOrder)&&destination){
  const path=rotationRoute(s,id,destination);
  if(path.length)return path;
 }
 if(!destination)return [];let out=[];
 const berth=berthById(s.berthId);
 if(id==='port'&&berth?.kind==='supply'){
  const t=pierFrame(berth,destination);
  const gate={...pierPoint(berth,74,t.z),name:'Manobra · '+berth.name};
  const legs=plotPassage({...s,berthId:null},id,port);
  if(!legs.length)return [];
  legs.pop();
  while(legs.length&&clearLeg(legs.at(-2)||s,gate))legs.pop();
  if(!clearLeg(legs.at(-1)||s,gate)||!clearLeg(gate,destination,destination.h))return [];
  return [...legs,gate,{...destination,lateral:true}];
 }
 // Inland turning basin south of the terminal. Avoid routing via the sea entrance.
 const inner=anchorage.interno,mid={x:990,z:-1600,name:'Canal sul'};
 if(id==='port'&&dist(s,inner)<550){
  const gate=portPassage[0];
  const legs=dist(s,mid)>120&&clearLeg(s,mid)?[mid,gate]:[gate];
  if(!clearLeg(legs.length===2?mid:s,gate))return [];
  return [...legs,{...destination,lateral:true}];
 }
 if(id==='interno'&&dist(s,port)<300)return [{...portPassage[0],lateral:true},mid,destination];
 const fromMac=inMap(macae,s.x,s.z),toMac=inMap(macae,destination.x,destination.z);
 if(fromMac&&toMac){
  if(clearLeg(s,destination))return [destination];
  const gate={x:-77050,z:-57300,name:'Ao largo de Imbetiba'};
  return clearLeg(s,gate)&&clearLeg(gate,destination)?[gate,destination]:[];
 }
 if(fromMac||toMac){
  // Open-water game legs bypass Cabo de São Tomé and approach from beyond Santana.
  const sea={...toLocal(-40.84,-22.47),name:'Ao largo de São Tomé'};
  const south={...toLocal(-41.74,-22.47),name:'Sul do arquipélago'};
  const north={...toLocal(-41.64,-22.37),name:'Leste de Santana'};
  const route=[sea,(toMac?destination:s).z<toLocal(-41.75,-22.39).z?south:north];
  if(fromMac)route.reverse();
  const head=toMac&&inMap(geo,s.x,s.z)&&dist(s,port)<4500?plotPassage(s,'externo',navDestination(s,'externo')):[];
  const tail=fromMac&&id==='port'?plotPassage(sea,'port',destination):[destination];
  if(!tail.length)return [];
  const path=[...head,...route,...tail];
  return path.every((b,i)=>clearLeg(i?path[i-1]:s,b,b.lateral?dockHeading:undefined))?path:[];
 }
 
 if(id!=='port'&&localMap(s.x,s.z)&&dist(s,port)<4500){
  let nearest=portPassage.reduce((n,p,i)=>dist(s,p)<dist(s,portPassage[n])?i:n,0);
  if(dist(s,port)<100)nearest=0;else if(dist(s,portPassage[nearest])<100)nearest++;
  // Choose a reachable next point, not merely a nearest point across a breakwater.
  if(nearest<portPassage.length&&!clearLeg(s,portPassage[nearest],dist(s,port)<100?dockHeading:undefined)){
   let choices=portPassage.map((p,i)=>({p,i})).filter(({p,i})=>clearLeg(s,p,i===0&&dist(s,port)<100?dockHeading:undefined)).sort((a,b)=>dist(s,a.p)-dist(s,b.p));
   if(!choices.length)return [];nearest=choices[0].i;
  }
  for(let p of portPassage.slice(nearest))out.push({...p,lateral:p===portPassage[0]&&dist(s,port)<100});
 }else if(id==='port'){
  let rev=portPassage.slice().reverse(),i=localMap(s.x,s.z)?rev.reduce((n,p,j)=>dist(s,p)<dist(s,rev[n])?j:n,0):0;
  if(dist(s,rev[i])<100&&i<rev.length-1)i++;
  if(dist(s,port)>100){
   let detour=offshoreDetour(s,rev[i]);
   if(!detour){i=0;detour=offshoreDetour(s,rev[0]);}
   if(!detour)return [];
   out.push(...detour,...rev.slice(i).map(p=>({...p})));
  }
 }
 if(id!=='port'){let from=out.at(-1)||s,detour=offshoreDetour(from,destination);if(!detour)return [];out.push(...detour)}
 out.push({...destination,lateral:id==='port'});return out;
}
// NPC transit corridors are always outside the offshore operating zones.
const lanes=[],trafficReserve=850;
function laneDistance(l,u){let sx=Math.sin(l.h),sz=Math.cos(l.h),dx=u.x-l.x,dz=u.z-l.z,along=Math.max(-l.length/2,Math.min(l.length/2,dx*sx+dz*sz));return Math.hypot(dx-sx*along,dz-sz*along)}
function lane(id,x,z,h,length,speed,phase=0){
 h=rad(h);length*=NM;let candidate=null,kind=id.startsWith('Mercante')||id==='Carga Litoral'?'merchant':id==='Rebocador Sul'?'tug':'support';
 // Find the nearest parallel sea corridor that clears ALL installations,
 // including neighboring facilities, not just the lane's named platform.
 for(let n=0;n<101;n++){let offset=n===0?0:Math.ceil(n/2)*300*(n%2?1:-1);
  let l={id,x:x+Math.cos(h)*offset,z:z-Math.sin(h)*offset,h,length,speed,phase,kind};
  if(allUnits.every(u=>laneDistance(l,u)>=trafficReserve)){candidate=l;break}
 }
 if(candidate)lanes.push(candidate); // never create an unsafe NPC passage
}
function transitCorridors(){return lanes.map(l=>({...l,minClearance:Math.min(...allUnits.map(u=>laneDistance(l,u)))}))}
lane('PSV Guará',5600,3300,70,1.4,4.3,.11);lane('Carga Litoral',9000,500,0,5,5,.52);lane('Rebocador Sul',4550,1750,90,1.3,3,.27);
for(let i=1;i<=17;i++){let f=i/18,x=port.x+(a.x-port.x)*f,z=port.z+(a.z-port.z)*f;lane('Mercante '+String(i).padStart(2,'0'),x,z,20+(i%4)*45,28,5+(i%4)*.5,(i*.37)%1)}
for(let [i,u] of [a,b,c,d].entries()){lane('Apoio '+(i+1),u.x-800,u.z+1400,150+i*12,4,3.6,(i*.31+.1)%1);lane('Abastecedor '+(i+1),u.x+1700,u.z-850,260-i*7,6,5,(i*.23+.4)%1)}
function lanePose(l,seconds,delays={}){let phase=(((seconds-(delays[l.id]||0))*l.speed/l.length+l.phase)%2+2)%2,forward=phase<1,along=(forward?phase:2-phase)-.5;return{id:l.id,x:l.x+Math.sin(l.h)*l.length*along,z:l.z+Math.cos(l.h)*l.length*along,h:l.h+(forward?0:Math.PI),speed:l.speed,kind:l.kind}}
function trafficAt(seconds,delays={}){return lanes.map(l=>lanePose(l,seconds,delays))}
// AIS-like reports from simulated traffic. Relative motion assumes constant
// velocity and does not predict upcoming course changes or give helm orders.
function oceanDepth(s){
 if(!oceanGrid||localMap(s.x,s.z))return null;
 const z=chartRelief(s.x,s.z);
 return z<0?Math.round(-z*10)/10:null;
}
function aisReport(s,t){
 const v=groundVelocity(s),x=t.x-s.x,z=t.z-s.z,range=Math.hypot(x,z);
 const held=s.heldShips?.includes(t.id);
 const vx=held?0:t.vx??Math.sin(t.h)*t.speed,vz=held?0:t.vz??Math.cos(t.h)*t.speed;
 const dx=vx-v.x,dz=vz-v.z,den=dx*dx+dz*dz;
 const time=den<1e-6?null:-(x*dx+z*dz)/den;
 const closing=time>0,eta=closing?time:0,cpa=Math.hypot(x+dx*eta,z+dz*eta);
 const targetSpeed=Math.hypot(vx,vz),own=course(s),cog=Math.atan2(vx,vz);
 const rel=angle(Math.atan2(x,z)-(own==null?s.h:rad(own)));
 const diff=Math.abs(angle(cog-(own==null?s.h:rad(own))));
 const risk=closing&&time<=900&&cpa<.5*NM;
 const situation=!closing?'Sem aproximação':own==null||targetSpeed<.08?'Aproximação':
   diff>rad(160)&&Math.abs(rel)<rad(15)?'Roda a roda':
   diff<rad(32)?(Math.abs(rel)>rad(112.5)?'Sendo alcançado':'Alcançamento'):
   'Cruzamento por '+(rel<0?'BB':'BE');
 let code=0;
 for(const ch of t.id)code=(code*31+ch.charCodeAt(0))%1000000;
 return {id:t.id,mmsi:999000000+code,kind:t.kind,range,bearing:bearing(s,t),cpa,tcpa:closing?time/60:null,
   risk,situation,hdg:(t.h*180/Math.PI+360)%360,cog:targetSpeed<.08?null:(cog*180/Math.PI+360)%360,
   sog:targetSpeed*1.94384,...toGeo(t.x,t.z)};
}
function aisTargets(s,range=12*NM){
 return nearbyTraffic(s,range).map(t=>aisReport(s,t)).sort((a,b)=>b.risk-a.risk||(a.risk?a.tcpa-b.tcpa:a.range-b.range));
}
function nearbyTraffic(s,range=12000){const extra=transitContact(s);return (s.voyage?.encounter&&s.voyage.index===20?[0,1,2].map(i=>encounterPose(s,i)):trafficAt(s.navSeconds??s.seconds,s.trafficDelay).concat(extra?[extra]:[],s.practiceNeighbours?practiceNeighbours():[])).filter(t=>Math.hypot(t.x-s.x,t.z-s.z)<=range)}
const cargo=[['Contêiner 20 pés','a',12],['Contêiner de ferramentas','a',8],['Cesta de tubos de perfuração','a',16],['Árvore de Natal','b',14],['Contêiner de suprimentos','b',10]];
// Two 12 h watches. The seven remaining posts have no assumed watch hours.
const roster=[
 ['Comandante','Comando','B'],['Imediato','Comando','A'],
 ['Piloto 1','Náutica','A'],['Piloto 2','Náutica','B'],
 ['MNC 1','Convés','A'],['MNC 2','Convés','A'],
 ['MNC 3','Convés','B'],['MNC 4','Convés','B'],
 ['Chefe de máquinas','Máquinas'],['Subchefe de máquinas','Máquinas'],['Condutor de máquinas (CDM)','Máquinas'],
 ['MNM 1','Máquinas','A'],['MNM 2','Máquinas','B'],
 ['Cozinheiro','Câmara'],['Taifeiro','Câmara']
].map(([name,department,watch])=>({name,department,watch}));
const crewSize=roster.length;
// Normalized cinematic time. Only one direction can use the gangway at once.
// Counting completed crossings and posing the walkers use the same clock.
function crewExchange(p){
 const inbound=p<.5,progress=clamp((p-(inbound ? .22 : .50))/.28,0,1);
 const spacing=3,head=progress*(crewSize-1+spacing);
 const count=clamp(Math.floor(head-spacing+1+1e-8),0,crewSize),walkers=[];
 for(let i=0;i<crewSize;i++){
  const t=(head-i)/spacing;
  if(t>=0&&t<1)walkers.push({id:i,t,u:inbound?t:1-t});
 }
 return {inbound,walkers,embarked:inbound?count:crewSize,disembarked:inbound?0:count};
}
function shipMinutes(s){return Math.floor(390+s.seconds/60)%1440}
function dutyWatch(s){return shipMinutes(s)<720?'A':'B'}
// The game clock drives shifts, individual jobs and two meal sittings.
// The weather cut-off is a scenario setting, not operating guidance.
function roughWeather(s,w=seaWeather(s)){
 return s.sky==='temporal'||w.knots>=35||w.height>=5.5||w.rain>.82;
}
// Shipboard observations in metres. Only the selected berth can call the
// watch away from normal duties. These are fictional game distances.
function approachWatch(s){
 if(s.moored||s.mooringOp||s.liftActive||s.rescue||s.balance?.loss||s.grounded||
    s.anchor==='fundeado'||dockCycle(s)||roughWeather(s))return null;
 const slip=slipById(s.slipId);
 if(slip&&!slip.occupied&&dist(s,slip)<210)return {kind:'slip',slip,side:slip.side};
 const b=berthById(s.berthId)||(!slip&&current(s)?.[3]==='dock'?berthById('bport'):null);
 if(b&&Math.hypot(s.x-b.wallX,s.z-b.wallZ)<210){
  const orientation=Math.cos(s.h-b.h);
  return {kind:'pier',b,side:Math.abs(orientation)<.5?s.berthSide||'BB':orientation>0?'BB':'BE'};
 }
 // Alongside preparations and a stopped ship awaiting its first order
 // do not constitute passage through the breakwaters.
 if(current(s)?.[3]==='call'&&speed(s)<.1)return null;
 // Both directions through the charted approaches, excluding the inner basin.
 if((dist(s,portEntry)<1150||channelMargin(s.x,s.z,fairways[3])<100&&s.x>950&&s.x<4700)||
   (s.x< -76000&&s.x> -77450&&[0,1].some(i=>channelMargin(s.x,s.z,fairways[i])<65)))
  return {kind:'bar'};
 return null;
}
function watchPosts(w){
 const slip=w.kind==='slip',bar=w.kind==='bar';
 return [0,1].map(i=>{
  const bow=bar||!slip&&i===0,side=slip||bar?(i?'BE':'BB'):w.side;
  return {bow,side,place:(bow?'Proa':'Popa')+' '+side};
 });
}
// Minimum across the part of an edge projected onto a finite face.
// Interpolating both clipping points also handles a corner entering a slip.
function edgeMinimum(a,b,low,high){
 if(a[1]>b[1])return edgeMinimum(b,a,low,high);
 if(b[1]<low||a[1]>high)return Infinity;
 if(b[1]===a[1])return Math.min(a[0],b[0]);
 const z=b[0]<a[0]?Math.min(high,b[1]):Math.max(low,a[1]);
 return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);
}
function lateralGap(hull,side,bow,start,end,face){
 const sign=side==='BB'?-1:1;
 let gap=Infinity;
 for(let i=0;i<hull.length;i++){
  const j=(i+1)%hull.length;
  const [x,z]=playerHull[i],[X,Z]=playerHull[j];
  if(sign*(x+X)<=0)continue;
  const split=bow?13.5:-45.5;
  if(bow?Math.min(z,Z)<split:Math.max(z,Z)>split)continue;
  gap=Math.min(gap,edgeMinimum(hull[i],hull[j],start,end)-face-quay.strake);
 }
 return Number.isFinite(gap)?Math.max(0,gap):null;
}
// Project each nearby contact onto the beam corridor. Report the nearest
// hull beyond each end, never an AIS centre or a ship abeam.
function endContacts(s,contacts){
 const c=Math.cos(s.h),a=Math.sin(s.h),half=vesselSpec.beam/2;
 const ends=[null,null];
 for(const t of contacts){
  const dx=t.x-s.x,dz=t.z-s.z;
  if(Math.hypot(dx,dz)>250)continue;
  const hull=footprint(t.launch?launchHull:trafficHull,dx*c-dz*a,dx*a+dz*c,t.h-s.h);
  for(let i=0;i<2;i++){
   const dir=i?-1:1,edge=i?vesselSpec.stern:vesselSpec.bow;
   const points=hull.map(([x,z])=>[dir*(z-edge),x]);
   let gap=Infinity;
   for(let k=0;k<points.length;k++)gap=Math.min(gap,edgeMinimum(points[k],points[(k+1)%points.length],-half,half));
   if(gap>=-1e-6&&gap<=150&&gap<(ends[i]?.gap??Infinity))ends[i]={id:t.id,gap:Math.max(0,gap)};
  }
 }
 return ends;
}
function approachReports(s,w=approachWatch(s),contacts){
 if(!w||w.kind==='bar')return [];
 const posts=watchPosts(w);
 if(w.kind==='slip'){
  const q=w.slip,p=dockFrame(s.x,s.z);
  const hull=footprint(playerHull,p.x,p.z-q.along,s.h-dockHeading);
  return posts.map((post,i)=>{
   const d=i?-1:1,[x,z]=hull[i];
   const side=hull.map(([along,across])=>[-d*across,along]);
   return {...post,gap:lateralGap(side,post.side,false,q.back,q.edge,-q.width/2+.34),
    end:Math.abs(z)<=q.width/2?Math.max(0,x-q.back):null};
  });
 }
 const b=w.b,p=pierFrame(b,s),hull=footprint(playerHull,p.x,p.z,s.h-b.h);
 const ends=endContacts(s,contacts??nearbyTraffic(s,250).concat(parkedVessels,launches.map(t=>({...t,launch:true}))));
 return posts.map((post,i)=>({...post,contact:ends[i],gap:p.x<b.pad||Math.abs(Math.cos(s.h-b.h))<.5?
  null:lateralGap(hull,post.side,post.bow,-b.length/2,b.length/2,b.pad)}));
}
// Optional B-Port exercise. Stationary contacts share the normal traffic
// geometry, renderer, AIS and collision checks, independent of the player.
function practiceNeighbours(){
 const b=berthById('bport');
 return [1,-1].map(d=>({...pierPoint(b,b.pad+10.3,84*d-3),h:b.h,
  id:d>0?'PSV Norte':'PSV Sul',kind:'support',speed:0,secured:true}));
}
function crewRoutine(s){
 const watchPlan=approachWatch(s),posts=watchPlan&&watchPosts(watchPlan);
 const m=shipMinutes(s),duty=dutyWatch(s),closed=roughWeather(s);
 const slot=[360,690,1050,1410].map(a=>(m-a+1440)%1440).find(v=>v<60);
 const menu=m<60||m>=1410?'Ceia':m<600?'Café da manhã':m<900?'Almoço':'Jantar';
 // Incoming watch eats first at the noon and midnight turnovers.
 const first=[0,3,4,6,9,12],second=[1,2,5,7,8,10,11];
 const reverse=m>=1410||m<30||m>=1050&&m<1110;
 const eating=slot===undefined?[]:(slot<30)!==reverse?first:second;
 // During paperwork a watch rating takes forward lookout. The other
 // officer keeps the watch, including when the player walks away.
 const passage=!s.moored&&!s.dp&&!s.mooringOp&&!s.liftActive&&s.anchor!=='fundeado'&&
  !s.grounded&&!localMap(s.x,s.z)&&speed(s)>2;
 const papers=passage&&slot===undefined&&m%120<20;
 let seat=0;
 return roster.map((person,i)=>{
  const watch=person.watch||(i===8?'A':i===9?'B':null);
  const on=watch===duty,day=m>=330&&m<1170;
  const meal=eating.includes(i);
  const row=(station,task,place,position=0)=>({id:i,...person,station,task,place,position});
  if(s.balance?.loss)return row('shelter','Emergência','Posto de reunião');
  if((s.mooringOp||s.liftActive&&!closed)&&on&&i>=4&&i<=7)
   return row('operation',s.mooringOp?'Cabos':'Operação de carga','Convés',i%2);
  if(posts&&on&&i>=4&&i<=7){
   const post=posts[i%2];
   return {...row('approach',watchPlan.kind==='bar'?'Vigia de barra':watchPlan.kind==='slip'?'Informar lateral e fim do slip':'Informar lateral e embarcações',post.place,i%2),...post,watchKind:watchPlan.kind};
  }
  const aligning=s.ballast?.phase==='aligning',running=s.ballast?.phase==='running';
  if((aligning||running||s.pump)&&on&&i>=11&&i<=12)
   return row('engine',aligning?'Alinhar válvulas de lastro':running?'Vigiar bomba de lastro':'Conferir linha de carga','Praça de bombas',3);
  if((aligning||running||s.pump)&&i===10&&day)return row('engine','Conferir níveis','Centro de controle',4);
  if(meal)return row('meal',menu,'Refeitório',seat++);
  if(i>=13){
   if(slot!==undefined)return row(i===13?'cook':'serve',i===13?'Finalizar pratos':'Servir refeições',i===13?'Cozinha':'Refeitório');
   if((m>=30&&m<60)||(m>=420&&m<450)||(m>=750&&m<780)||(m>=1110&&m<1140))return row('meal',menu,'Refeitório',seat++);
   if(day)return row(i===13?'cook':'wash',i===13?'Preparo e organização':'Higienização','Cozinha');
   return row('sleep','Descanso','Camarote');
  }
  if(i===10)return day?row('engine','Inspeção dos geradores','Geradores',2):row('sleep','Descanso','Camarote');
  if(i<4&&i>=2&&eating.includes(i===2?3:2))return row('pilot','Rendição para refeição','Passadiço');
  if(i>=8&&i<=9&&eating.includes(i===8?9:8))return row('engine','Rendição para refeição','Centro de controle',0);
  if(i>=11&&i<=12&&eating.includes(i===11?12:11))return row('engine','Rendição para refeição','Praça de máquinas',1);
  if(i<2&&eating.includes(1-i))return row('command','Supervisão da navegação','Passadiço');
  if(!on){
   if(day&&i<8&&Math.floor(m/30)%8===i)return row('rest','Leitura e descanso','Sala de convivência',i);
   return row('sleep','Descanso','Camarote');
  }
  if(papers&&i>=4&&i<=7&&i%2===Math.floor(m/120)%2)return row('lookout','Vigia de proa','Passadiço');
  if(i<2)return row('command',papers?'Diário de navegação e supervisão':s.dp?'Supervisão do DP':'Supervisão da navegação','Passadiço');
  if(i<4)return row('pilot',papers?'Documentação de viagem':s.dp?'Controle de posição':'Quarto de navegação','Passadiço');
  if(i<8){
   if(closed)return i%2?row('rest','Revisão do serviço','Sala de convivência',i):row('shelter','Conferência de materiais','Paiol de serviço');
   if(s.moored||s.dp||s.anchor==='fundeado'||(m+i%2*4)%60>=12)
    return i%2?row('rest','Aguardar chamada','Sala de convivência',i):row('shelter','Organizar material de convés','Paiol de serviço');
   return row('deck',i%2?'Ronda de segurança':'Inspeção das peações','Convés',i%2);
  }
  if(i<10)return row('engine','Controle de máquinas','Centro de controle',0);
  return row('engine','Ronda dos motores','Praça de máquinas',1);
 });
}
const roles=[['Moço de Convés','Convés','Limpar convés 2','Limpar banheiro e corredores','Preparar pintura do manifold'],['Marinheiro de Convés','Convés','Engatar gato de carga','Inspecionar lingadas','Receber mangote'],['Contramestre','Convés','Distribuir tarefas','Conferir amarrações','Inspecionar convés'],['Moço de Máquinas','Máquinas','Limpar dalas','Limpar praça de máquinas','Preparar pintura'],['Marinheiro de Máquinas','Máquinas','Trocar filtro','Inspecionar gerador','Inspecionar motor principal'],['Condutor de Máquinas','Máquinas','Conferir quadro elétrico','Simular partida de gerador','Registrar leitura de motor'],['Oficial de Máquinas','Máquinas','Avaliar redundância','Registrar manutenção','Revisar propulsão'],['Chefe de Máquinas','Máquinas','Coordenar manutenção','Verificar energia','Avaliar avaria'],['2º Oficial de Náutica','Passadiço','Conferir derrota','Registrar comunicação VHF','Conferir carta esquemática'],['1º Oficial de Náutica','Passadiço','Revisar manifesto','Conferir documentação','Conduzir exercício DP'],['Imediato','Passadiço','Conferir CDM','Coordenar convés','Conferir distribuição de cargas'],['Comandante','Passadiço','Aceitar ordem de serviço','Autorizar manobra','Registrar comunicação']];
const stages=[
['Chamada do porto','Receba a ordem e o manifesto da base.','Aceitar chamada','call','port'],
['Entrada no canal','Deixe o ferro pronto a largar antes de seguir ao berço.','Confirmar ferro pronto','anchor','port'],
['Atracação no Açu','Manobre manualmente até o berço, alinhe a proa '+dockDegrees+'° e pare.','Amarrar','dock','port'],
['Receber cargas','Confira o manifesto e engate o gato de cada carga.','Engatar e carregar','load','port'],
['Desatracação','Libere o berço e siga para a primeira unidade.','Desamarrar','depart','a'],
['Aproximação offshore','Solicite VHF, meça a deriva e confirme bordo e guindaste. Navegue até a posição designada e estabilize em DP.','Confirmar posição','dp','a'],
['Descarga na P-25','Içar os três volumes destinados à unidade.','Engatar e descarregar','unload','a'],
['Próxima unidade','Libere a posição e dirija-se ao FPSO.','Próxima unidade','depart','b'],
['Posicionamento no FPSO P-31','Faça o teste de deriva, confirme a ordem do FPSO e estabilize na posição designada.','Confirmar posição','dp','b'],
['Entregar equipamentos','Içar a árvore de Natal e o último contêiner.','Engatar e descarregar','unload','b'],
['Receber mangote','Confirme a conexão simulada no manifold.','Conectar mangote','hose','b'],
['Transferência de diesel','Transfira 600 m³ e acompanhe volume e tempo.','Iniciar transferência','transfer','b'],
['Finalização','Registre o término, desconecte e libere a posição.','Encerrar operação','finish','b'],
['Viagem concluída','Manifesto finalizado. Navegue livre ou inicie nova viagem.','Nova viagem','complete','b']];
const fresh=()=>({v:3,draft:5,tideFixed:null,groundings:0,grounded:false,lastDeep:null,coastVersion:1,geoVersion:1,harbourVersion:3,worldVersion:2,x:portEntry.x,z:portEntry.z,h:0,u:0,w:0,yaw:0,throttle:0,rudder:0,rudderOrder:0,azMode:false,azimuth:[0,0],power:[0,0],thrusters:[0,0],thrusterAvailable:[true,true],thrusterActual:[0,0],dp:false,dpX:0,dpZ:0,dpH:0,guide:false,autoMode:'manual',setHeading:0,anchor:'peado',moored:false,mooringLines:[false,false,false,false],mooringOp:null,engines:[true,true],stage:0,cargo:cargo.map(()=>0),hose:false,pump:false,volume:0,rate:100,seconds:0,navSeconds:0,sea:0,factor:1,role:11,xp:0,task:null,tasks:0,incidents:0,plan:'free',rough:false,voyages:0,clearance:{a:false,b:false,c:false,d:false},zoneBreach:{},approachPlans:{},driftReports:{},driftTest:null,liftActive:false,trafficContact:null,trafficDelay:{},wakeTrail:[],collisionCount:0,damage:0,groundVX:0,groundVZ:0,runMetres:0});
// Mission slots use actual cargo footprints. Only landed weights enter the load report.
const stowTypes={container:['Contêiner',2.79,6.5,8],reefer:['Reefer',2.79,6.5,9],basket:['Cesta offshore',2.0,4.2,3],pipes:['Tubos',3.4,7.7,12],tree:['Árvore de Natal',3.9,4.5,18],skid:['Equipamento / skid',2.1,3.2,5]};
const serviceKinds={full:'Suprimento · convés cheio',partial:'Suprimento · carga parcial',emergency:'Entrega urgente',backload:'Backload · coleta de cargas',cement:'Transferência de cimento',wait:'Fundeio · aguardar nova chamada'};
function packStowage(list,type,unit,direction,id){
 const [name,w,l,weight]=stowTypes[type];
 // A second row fits inside each rail, leaving the numbered centre aisle.
 const rows=[cargoRail.inner-w/2];
 if(w*2+.24<=cargoRail.inner-1.64+1e-6)rows.push(1.64+w/2);
 for(const row of rows)for(let z=vesselSpec.deckForward-l/2;z-l/2>=vesselSpec.deckAft;z-=.25){
  for(const side of [-1,1]){
   const x=row*side;
   if(list.every(c=>Math.abs(c.x-x)>=(c.w+w)/2+.24-1e-7||Math.abs(c.z-z)>=(c.l+l)/2+.24-1e-7)){
    return {id,type,name,w,l,weight,x,z,bay:clamp(Math.round((vesselSpec.bayFirst-z)/vesselSpec.bayPitch)+1,1,vesselSpec.bays),unit,direction};
   }
  }
 }
 return null;
}
// Reserve all remaining footprints. A change can swap equal-size reservations
// or use free deck space, but never move a landed unit or strand later items.
function landingOptions(s,a){
 const c=a?.item;
 if(!a?.load||!c||!stowTypes[c.type])return [];
 const list=a.k==='take'?s.voyage.out:a.k==='collect'?s.voyage.back:null;
 const pending=list?list.slice(a.i+1):[],used=s.stowage||[];
 const options=[],keys=new Set();
 function offer(x,z,bay,swap){
  const key=[x.toFixed(2),bay].join('/');
  if(keys.has(key)||Math.abs(x)-c.w/2<1.64-1e-6||Math.abs(x)+c.w/2>cargoRail.inner+1e-6||
     z+c.l/2>vesselSpec.deckForward+1e-6||z-c.l/2<vesselSpec.deckAft-1e-6)return;
  const clash=q=>Math.abs(q.z-z)<(q.l+c.l)/2+.24-1e-6&&Math.abs(q.x-x)<(q.w+c.w)/2+.24-1e-6;
  if(used.some(clash)||pending.some(q=>q!==swap&&clash(q)))return;
  // Leave access for the next sling on the rail side.
  if(used.some(q=>q.x*x>0&&Math.abs(q.x)<Math.abs(x)&&Math.abs(q.z-z)<(q.l+c.l)/2+.24-1e-6))return;
  if(pending.some(q=>q!==swap&&q.x*x>0&&Math.abs(q.x)>Math.abs(x)&&Math.abs(q.z-z)<(q.l+c.l)/2+.24-1e-6))return;
  keys.add(key);options.push({x,z,bay,swap:swap?.id});
 }
 offer(c.x,c.z,c.bay);
 for(const q of pending)if(q.w===c.w&&q.l===c.l)offer(q.x,q.z,q.bay,q);
 for(let bay=2;bay<=10;bay++){
  const z=clamp(vesselSpec.bayFirst-(bay-1)*vesselSpec.bayPitch,vesselSpec.deckAft+c.l/2,vesselSpec.deckForward-c.l/2);
  for(const side of [-1,1]){
   offer(side*(cargoRail.inner-c.w/2),z,bay);
   if(c.w*2+.24<=cargoRail.inner-1.64+1e-6)offer(side*(1.64+c.w/2),z,bay);
  }
 }
 return options;
}
function landItem(s,a){
 const c=a.item;
 if(a.landing){
  const choice=landingOptions(s,a).find(q=>q.x===a.landing.x&&q.z===a.landing.z&&q.swap===a.landing.swap);
  if(!choice)return false;
  if(choice.swap){
   const list=a.k==='take'?s.voyage.out:s.voyage.back;
   Object.assign(list.find(q=>q.id===choice.swap),{x:c.x,z:c.z,bay:c.bay,placed:true});
  }
  Object.assign(c,{x:choice.x,z:choice.z,bay:choice.bay,placed:true});
 }
 s.stowage.push(c);
 logEvent(s,'Convés · '+c.id+' · '+c.name+' · baia '+c.bay+' '+(c.x<0?'BB':'BE'));
 return true;
}

function alignOldCargo(batch){
 if(!Array.isArray(batch))return;
 for(const c of batch){
  if(!c||!['container','reefer'].includes(c.type))continue;
  if(c.placed||Math.abs(c.x)<4.65)continue;
  const x=Math.sign(c.x)*(cargoRail.inner-cargoRail.containerHalf);
  // Preserve an old tightly packed manifest if shifting would crush another load.
  if(batch.every(b=>b===c||!b||Math.abs(b.x-x)>=b.w/2+cargoRail.containerHalf+.24||Math.abs(b.z-c.z)>=(b.l+c.l)/2+.24-1e-7)){
   c.x=x;c.w=2*cargoRail.containerHalf;
  }
 }
}
function generateService(kind,random=Math.random){let keys=Object.keys(serviceKinds),types=Object.keys(stowTypes);if(!keys.includes(kind))kind=keys[Math.floor(random()*keys.length)];let units=['a','b','c','d'],u=units.splice(Math.floor(random()*units.length),1)[0],v=units[Math.floor(random()*units.length)],order={kind,title:serviceKinds[kind],units:[u],index:0,phase:kind==='wait'?'wait':'approach',pickups:[],delivered:0,collected:0,bulkTotal:kind==='cement'?120:0,bulkSent:0,bulkRate:40,waitDuration:1800,waitStart:null},stowage=[];let count=kind==='full'?28:kind==='partial'?3+Math.floor(random()*4):kind==='emergency'?1+Math.floor(random()*2):kind==='backload'?Math.floor(random()*3):0;if(kind==='full'||kind==='partial'&&count>=4)order.units.push(v);
 for(let i=0;i<count;i++){let type=kind==='full'?(random()<.8?'container':'reefer'):types[Math.floor(random()*types.length)],p=packStowage(stowage,type,order.units[i%order.units.length],'ida','I'+(i+1));if(p)stowage.push(p);else if(kind==='full'){p=packStowage(stowage,'skid',order.units[i%order.units.length],'ida','I'+(i+1));if(p)stowage.push(p);else break}}
 if(kind==='backload'||kind==='full'||kind==='partial'){let n=kind==='backload'?6+Math.floor(random()*5):kind==='full'?2+Math.floor(random()*3):Math.floor(random()*3);for(let i=0;i<n;i++)order.pickups.push({id:'B'+(i+1),type:types[Math.floor(random()*types.length)],unit:order.units.at(-1)})}
 order.initial=stowage.length;order.total=order.initial+order.pickups.length;return {order,stowage}}
// Six connected missions. Only commit cargo transfers at the end of an animation.
const chapters=['Troca de tripulação','Porto do Açu','Operação offshore','Retorno à base','Fundeio externo','Roda a roda'];
function newVoyage(previous={},rng=Math.random){
 const old=previous.voyage, pick=a=>a[Math.floor(rng()*a.length)];
 const unit=pick(['a','b','c','d'].filter(k=>k!==old?.unit));
 const types=Object.keys(stowTypes);
 function batch(prefix,n,direction,prior=[]){
  const items=[];
  for(let i=0;i<n;i++){
   const type=pick(i?types:types.filter(t=>t!==prior[0]?.type));
   items.push(packStowage(items,type,unit,direction,prefix+(i+1)));
  }
  return items;
 }
 const out=batch('I',3+Math.floor(rng()*4),'ida',old?.out);
 const back=batch('B',2+Math.floor(rng()*3),'volta',old?.back);
 const initial=batch('R',2,'anterior');
 // Reserve the forward transfer station for the crew launch.
 for(const c of initial){c.z-=21;c.bay=Math.round((vesselSpec.bayFirst-c.z)/vesselSpec.bayPitch)+1}
 const s=fresh(),{x,z}=anchorage.interno;
 for(const k of ['role','plan','sky','windKnots','windFrom','rough','xp','tasks','sea','voyages','draft','tideFixed','groundings'])if(previous[k]!=null)s[k]=previous[k];
 return {...s,x,z,h:dockHeading,anchor:'fundeado',stowage:initial.slice(),
  voyage:{revision:1,index:0,unit,out,back,initial,handled:0,zone:'externo',trip:(old?.trip||0)+1}};
}
const itineraryCache=new Map();
function itinerary(v){
 const key=v.unit+'-'+v.zone;
 if(itineraryCache.has(key))return itineraryCache.get(key)[v.index];
 const u=v.unit,id=missionIds[u],area=anchorage[v.zone].name;
 const steps=[
 [1,'Troca de tripulação','No F11 do Açu, receba a lancha por boreste. Embarcam os '+crewSize+' substitutos e desembarcam os '+crewSize+' da tripulação anterior.','Receber lancha','crew','interno'],
 [1,'Rancho e manutenção','Use o guindaste de boreste do Deck 01 para receber os dois bags da lancha.','Içar bag','stores','interno'],
 [1,'Retirada de lixo','Use o mesmo guindaste a boreste para baixar o bag de resíduos à lancha.','Descer bag','waste','interno'],
 [2,'Suspender do F11','Recolha o ferro. Siga pela carta para o T2.','Suspender','weigh','interno'],
 [2,'Atracação no Açu','Manobre até o berço, proa '+dockDegrees+'°.','Amarrar','dock','port'],
 [2,'Backload anterior','Retire os volumes da viagem anterior.','Descarregar','landOld','port'],
 [2,'Offload para '+id,'Receba a carga conforme o manifesto.','Embarcar','take','port'],
 [2,'Autorização de saída','Informe o fim da operação ao Açu VTS.','Chamar Açu VTS','vts','port'],
 [2,'Desatracação','Saída autorizada no jogo. Recolha os cabos.','Desamarrar','depart','port'],
 [2,'Saída do canal','Passe pelos molhes e alcance águas abertas. Use Carta → Missão.','Confirmar saída','exit',u],
 [3,'Aproximação · '+id,'Use o VHF a até 2 MN, teste a deriva fora dos 500 m e alcance a posição em DP.','Confirmar DP','dp',u],
 [3,'Offload · '+id,'Entregue todos os volumes com DP estável.','Entregar','give',u],
 [3,'Backload · '+id,'Receba a carga de retorno da unidade.','Receber','collect',u],
 [4,'Chamada do apoio','O apoio solicita retorno ao Açu. Confirme e libere o DP.','Confirmar retorno','return',u],
 [4,'Retorno ao T2','Navegue ao Açu. Deixe o ferro pronto e alinhe a proa em '+dockDegrees+'°.','Amarrar','dock','port'],
 [4,'Entrega na base','Descarregue o backload no cais.','Descarregar','land','port'],
 [5,'Ordem de fundeio','Escolha o Açu ou uma área de espera de Macaé.','Escolher área','choose','port'],
 [5,'Saída para '+area,'Ordem recebida. Solte os cabos e siga a derrota.','Desamarrar','depart',v.zone],
 [5,'Fundeio · '+area,'Entre na área marcada e reduza a velocidade. Prepare o ferro e largue.','Ferro e fundeio','drop',v.zone],
 [6,'Três navios pela proa','Exercício em mar aberto. Três encontros sucessivos de roda a roda.','Iniciar exercício','brief',v.zone],
 [6,'RIPEAM · Regra 14','Avalie os contatos e manobre a boreste. Passe por bombordo sem contato.','Ver avaliação','meet','exercise'],
 [6,'Campanha concluída','Viagem registrada. A próxima ordem terá outra unidade e novas cargas.','Nova campanha','done','exercise']
 ];
 itineraryCache.set(key,steps);return steps[v.index];
}
function voyageStage(s){
 if(s.rotation)return rotationStage(s);
 const [n,title,desc,button,k,id]=itinerary(s.voyage);
 return [title,desc,button,k,id,n];
}
function voyageTarget(s,id){
 if(id==='exercise')return {x:23500,z:10500,name:'Fim do exercício'};
 if(anchorage[id])return anchorage[id];
 if(current(s)[3]==='exit')return {...portEntry,name:'Águas abertas'};
}
function moveOn(s){
 if(s.rotation)return rotationMove(s);
 const v=s.voyage,prev=current(s);v.index++;v.handled=0;s.xp+=15;
 const next=current(s);
 if(prev[4]!==next[4]&&next[3]!=='dp')s.plot=null;
 if(next[3]==='done'){s.voyages++;s.xp+=100;stop(s)}
 return {ok:true,msg:prev[5]!==next[5]?'Missão '+prev[5]+' concluída · '+chapters[next[5]-1]:'Etapa concluída · +15 XP'};
}
function voyageReason(s,k){
 if(s.rotation){
  if(k==='standby')return s.anchor==='fundeado'?'':'Aguarde fundeado.';
  if(k==='recall')return 'Saia dos 500 m e aguarde a chamada.';
  if(k==='provisions'||k==='dispatch'||k==='repair')return s.moored?'':'Aguarde a amarração.';
 }
 if(['crew','stores','waste'].includes(k))return s.anchor==='fundeado'&&inZone(s,'interno')?'':'Mantenha o PSV fundeado no F11.';
 if(['landOld','take','land','vts','choose','depart'].includes(k))return s.moored?'':'Aguarde a amarração.';
 if(k==='exit')return s.x>=portEntry.x-90&&s.z>2000||s.x>5500?'':'Passe pelos molhes do T2.';
 if(k==='drop')return !inZone(s,s.voyage.zone)?'Fora da área de fundeio designada.':s.anchor!=='fundeado'?'Prepare e largue o ferro.':'';
 return '';
}
function anchorBlock(s,a){
 if(s.balance?.loss)return propulsionBlock(s);
 if(s.grounded&&a==='fundeado')return propulsionBlock(s);
 const k=current(s)[3];
 if(s.liftActive||s.mooringOp)return 'Aguarde o fim da manobra.';
 if(s.voyage&&(['crew','stores','waste','brief','standby'].includes(k)||s.rotation&&k==='done')&&a!=='fundeado')return 'Conclua a etapa fundeado.';
 if(a!=='fundeado')return '';
 const wait=portCall(s)?.wait;
 if(wait&&!inZone(s,wait))return 'Siga ao fundeio '+anchorage[wait].name+'.';
 if(!wait&&s.voyage&&k!=='drop')return 'Fundeio indisponível nesta etapa.';
 if(!wait&&s.voyage&&!inZone(s,s.voyage.zone))return 'Entre na área designada.';
 if(!s.voyage&&localMap(s.x,s.z)&&!Object.values(anchorage).some(z=>z.selectable&&inZone(s,z.id)))return 'Escolha uma área verde da carta.';
 if(s.anchor!=='pronto'||speed(s)>.5||groundSpeed(s)>.5||s.moored||s.hose||s.contact||s.trafficContact||dist(s,port)<35||allUnits.some(u=>dist(s,u)<500))return 'Confira ferro pronto, velocidade, contato e distância às instalações.';
 return '';
}
function setAnchor(s,a){
 const msg=anchorBlock(s,a);if(msg)return {ok:false,msg};
 s.anchor=a;
 s.anchorWatch=a==='fundeado'?dropPoint(s):null;
 if(a==='fundeado'){stop(s);s.u=s.w=s.yaw=s.groundVX=s.groundVZ=0;if(portCall(s)?.wait)return {ok:true,msg:'Fundeado · aguarde o porto no VHF.'};if(s.voyage)return moveOn(s)}
 return {ok:true,msg:'Ferro '+a};
}
// Local coordinates of the existing starboard crane. Keep both pickup
// stations and the Deck 01 landing within the original boom's swept arc.
const deckCrane=Object.freeze({x:9.12,z:9.35,radius:Math.hypot(1.98,1.40),
 landing:-1.84,pickups:Object.freeze([-.36,.36])});
const bagLanding={x:deckCrane.x+deckCrane.radius*Math.cos(deckCrane.landing),
 z:deckCrane.z+deckCrane.radius*Math.sin(deckCrane.landing)};
function voyageLift(s){
 if(s.rescue)return null;
 const v=s.voyage,k=current(s)[3],n=v.handled;
 const list=({landOld:v.initial,take:v.out,give:v.out,collect:v.back,land:v.back})[k];
 const supply=k==='stores'||k==='waste';
 if(!list&&!supply&&k!=='crew')return null;
 const why=reason(s);if(why)return {ok:false,msg:why};
 const load=['take','collect','stores'].includes(k),unit=current(s)[4],plan=s.approachPlans[unit];
 const item=k==='crew'?{id:'crew',type:'personnel',x:8.5,z:-7,name:'Troca de tripulação'}:list?list[n]:{id:k+n,type:'bag',...bagLanding,w:1.35,l:1.35,name:k==='waste'?'Resíduos':n?'Material de manutenção':'Rancho'};
 return {ok:true,anim:{voyage:true,k,item,i:n,unit,load,side:plan?.unitSide,crane:plan?.crane,total:list?.length||(k==='stores'?2:1)}};
}
function commitVoyageLift(s,a){
 const p=voyageLift(s),b=p?.anim;
 if(!p?.ok||b.k!==a.k||b.i!==a.i||b.item.id!==a.item.id||b.unit!==a.unit)return {ok:false,msg:p?.msg||'Operação alterada.'};
 if(b.k==='crew'){
  s.voyage.crewChange={embarked:crewSize,disembarked:crewSize,at:s.seconds};
  s.xp+=10;
  const done=moveOn(s);
  return {...done,msg:'Troca completa · '+crewSize+' embarcaram e '+crewSize+' desembarcaram.'};
 }
 if(b.item.type!=='bag'){
  if(b.load){
   if(!landItem(s,{...b,landing:a.landing}))return {ok:false,msg:'Posição indisponível. Confirme a baia.'};
   if(b.i+1===b.total){
    const list=b.k==='take'?s.voyage.out:s.voyage.back;
    list.sort((x,y)=>Math.abs(x.x)-Math.abs(y.x));
   }
  }
  else s.stowage=s.stowage.filter(c=>c.id!==b.item.id);
 }
 s.xp+=10;if(++s.voyage.handled===b.total)return moveOn(s);
 return {ok:true,msg:b.item.name+' · '+s.voyage.handled+' de '+b.total};
}
// Scripted head-on traffic occupies a separate open-water exercise. Its clock
// and all closest approaches are persisted with the campaign.
function startEncounter(s){
 stop(s);s.x=23500;s.z=7000;s.h=s.yaw=s.w=0;s.u=4;s.throttle=50;s.factor=1;
 s.dp=false;s.anchor='peado';s.plot=null;s.wakeTrail=[];s.rudder=0;s.groundVX=0;s.groundVZ=4;s.contact=false;s.trafficContact=null;
 s.voyage.encounter={start:s.navSeconds,passed:0,starboard:false,min:[9999,9999,9999],failed:''};
 for(let i=0;i<3;i++)delete s.trafficDelay['Roda '+(i+1)];
}
function encounterPose(s,i){
 const id='Roda '+(i+1),elapsed=s.navSeconds-s.voyage.encounter.start-(s.trafficDelay[id]||0);
 const offset=clamp((elapsed-40)/90,0,1),x=23500-135*offset;
 return {id,exercise:i,x,vx:offset>0&&offset<1?-1.5:0,vz:-5,z:8500+i*700-5*elapsed,h:Math.PI+(offset>0&&offset<1?.29:0),speed:5,kind:i===1?'support':'merchant'};
}
function scoreEncounter(s){
 const e=s.voyage.encounter;if(e.failed||e.passed===3)return;
 const elapsed=s.navSeconds-e.start;
 if(s.trafficContact||s.contact)e.failed='Contato durante o encontro.';
 if(elapsed>660)e.failed='Tempo de exercício esgotado.';
 if(!e.passed&&s.z<8300&&angle(s.h)>.12&&angle(s.h)<1.4&&s.x>23525)e.starboard=true;
 for(let i=e.passed;i<3&&!e.failed;i++){
  const t=encounterPose(s,i);e.min[i]=Math.min(e.min[i],dist(s,t));
  if(t.z<s.z-110){
   if(!e.starboard||s.x<t.x||e.min[i]<160||Math.cos(s.h)<.4)e.failed='Passagem sem guinada clara a BE ou com distância insuficiente no exercício.';
   else e.passed++;
  }
 }
 if(e.failed||e.passed===3){stop(s);s.factor=1}
}
function voyageAction(s,choice){
 const k=current(s)[3],v=s.voyage,why=reason(s);
 if(why)return {ok:false,msg:why};
 if(k==='dock'||k==='depart')return startMooring(s,k==='dock'?'tie':'release');
 if(k==='weigh')s.anchor='pronto';
 if(k==='return'){handoverDP(s);s.anchor='pronto'}
 if(k==='choose'){
  if(!['externo','alfa','delta'].includes(choice))return {ok:false,msg:'Escolha o fundeadouro.'};
  v.zone=choice;
 }
 if(k==='brief')startEncounter(s);
 if(k==='meet'){
  const e=v.encounter;
  if(e.failed){startEncounter(s);return {ok:true,msg:'Novo encontro iniciado.'}}
  if(e.passed!==3)return {ok:false,msg:'Passagens concluídas · '+e.passed+'/3'};
 }
 if(k==='done')return s.rotation?continueRotation(s):{ok:true,restart:true};
 if(voyageLift(s))return {ok:false,msg:'Conclua a movimentação.'};
 return moveOn(s);
}

// A rotation reuses the lift, DP and mooring operations of the original voyage.
// Its dispatch state lives in the save, including the random stream and clock.
// Each order owns one parcel. The figures are fictional game quantities.
const products={diesel:['Óleo diesel','m³',600,100],cement:['Cimento','t',120,40],water:['Água','m³',300,100]};
function parcel(type,origin,unit){
 const [name,measure,total,rate]=products[type];
 return {type,name,measure,total,rate,origin,unit,loaded:0,sent:0,stock:0};
}
function bulkStage(s,loading){
 const b=s.bulk,value=loading?b.loaded:b.sent;
 const place=loading?berthById(b.origin).name:missionIds[b.unit];
 const title=(loading?'Receber ':'Entregar ')+b.name.toLowerCase();
 const button=!s.hose?'Receber mangote':value>=b.total?'Devolver mangote':s.pump?'Pausar':'Iniciar transferência';
 return [title,place+' · '+value.toFixed(1)+' / '+b.total+' '+b.measure+' · '+b.rate+' '+b.measure+'/h',button,loading?'supplyIn':'supplyOut',loading?'port':b.unit,s.rotation?seaDay(s):0];
}
function bulkReady(s,loading){
 const b=s.bulk;
 if(!b||s.rescue||s.balance?.loss)return false;
 if(loading)return s.moored&&(!s.boom||s.boom.phase==='secured')&&!s.mooringOp&&(s.berthId||'bport')===b.origin;
 return !!station(s,b.unit)?.ready&&!s.rotation?.recall&&b.loaded===b.total;
}
// The crane and deck party handle the hose before/after pumping.
// No connection or inventory change is committed by requesting the lift.
function hoseFitting(s){
 const product=s.bulk?.type||'diesel',unit=s.bulk?.unit||'b';
 const side=s.moored?s.berthSide:s.approachPlans[unit]?.side;
 return {id:'hose-'+product,type:'hose',name:'Mangote · '+products[product][0],product,
  x:(side==='BE'?1:-1)*6.15,z:1+({diesel:0,water:1,cement:2})[product]*1.18};
}
function hoseJob(s){
 const [, , ,k,unit]=current(s),loading=k==='supplyIn',b=s.bulk;
 const parcelStage=loading||k==='supplyOut';
 if(!parcelStage&&k!=='hose'&&k!=='finish')return null;
 if(parcelStage&&s.hose&&(loading?b.loaded:b.sent)<b.total)return null;
 if(!parcelStage&&s.hose!==(k==='finish'))return null;
 if(roughWeather(s))return {ok:false,msg:'Operação suspensa pelo tempo.'};
 if(parcelStage&&!bulkReady(s,loading))return {ok:false,msg:loading?'Aguarde a amarração na origem.':'Confira o saldo e estabilize em DP.'};
 const why=reason(s);
 if(why)return {ok:false,msg:why};
 const plan=s.approachPlans[unit],port=loading?(s.berthId||'bport'):null,item=hoseFitting(s);
 return {ok:true,anim:{voyage:true,k:'hose',unit,port,load:!s.hose,side:plan?.unitSide,
  crane:plan?.crane,item,i:-3,total:1}};
}
function finishHose(s,a){
 const req=hoseJob(s),job=req?.anim;
 if(!job||['unit','port','load','side','crane'].some(k=>job[k]!==a[k])||
    a.item?.id!==job.item.id||a.item.x!==job.item.x)return {ok:false,msg:req?.msg||'Operação de mangote interrompida.'};
 const phase=current(s)[3];
 if(job.load){
  s.hose=true;s.pump=false;
  if(s.task?.name===roles[1][4]){s.task.progress=1;s.task.ready=true}
  if(phase==='hose')advance(s);
  return {ok:true,msg:'Mangote amarrado e conectado ao manifold.'};
 }
 if(phase==='finish'){
  s.hose=false;
  if(recoverReferences(s))return {ok:true,msg:'Mangote devolvido · receba o bag DP.'};
  handoverDP(s);s.voyages++;s.xp+=100;return advance(s);
 }
 return finishParcel(s,phase==='supplyIn');
}
function bulkCommand(s){
 const k=current(s)[3],loading=k==='supplyIn',b=s.bulk;
 if(!['supplyIn','supplyOut'].includes(k)||!bulkReady(s,loading))return {ok:false,msg:loading?'Aguarde a amarração na origem.':'Confira o saldo e estabilize em DP.'};
 const lift=hoseJob(s);if(lift)return lift;
  s.pump=!s.pump;return {ok:true,msg:s.pump?'Transferência iniciada. Use o relógio para acelerar.':'Bomba parada.'};
}
function finishParcel(s,loading){
 const b=s.bulk;
 s.pump=s.hose=false;logEvent(s,(loading?'Recebido no cais':'Entregue na unidade')+' · '+b.name+' · '+b.total+' '+b.measure);
 if(s.serviceOrder&&(loading||!s.referenceDelivery)){
  s.serviceOrder.phase=loading?'sail':'return';
  if(!loading){handoverDP(s);s.anchor='pronto';s.stage=2}
 }
 b[loading?'received':'delivered']=true;
 return {ok:true,msg:'Mangote desconectado · '+current(s)[0]};
}
// Reduced PSV model. The reference displacement and draft already include
// four half-filled 120 m³ ballast tanks. Pumps move water, never create it.
const tankPlan={
 diesel:{capacity:300,rho:.85,x:2.8,z:-10,kg:1.81,length:27,width:3.8},
 water:{capacity:150,rho:1,x:2.8,z:10.75,kg:1.81,length:13.5,width:3.8},
 cement:{capacity:60,rho:1,x:3.84,z:-26.7,kg:4.9,length:0,width:0},
 ballast:{capacity:120,rho:1.025,x:6.2,kg:1.3,length:20,width:2.5}
};
function tankPair(b){
 const n=b?.stock||0,cap=tankPlan[b?.type]?.capacity||0;
 const bb=clamp(Number.isFinite(b?.bb)?b.bb:n/2,Math.max(0,n-cap),Math.min(cap,n));
 return [bb,n-bb];
}
function setCargoLine(s,line){
 if(!s.bulk||s.pump||s.bulk.delivered||!['BB','BE','both'].includes(line))return false;
 s.bulk.line=line;return true;
}
function ballastState(s){
 return s.ballast||(s.ballast={levels:[60,60,60,60],phase:'idle',pair:0,dir:1,amount:20,moved:0});
}
function ballastOrder(s,pair,dir,amount){
 const b=ballastState(s);
 if(b.phase!=='idle'||![0,1].includes(pair)||![1,-1].includes(dir)||!Number.isFinite(amount)||amount<=0||s.balance?.loss||s.rescue)return false;
 const src=pair*2+(dir===1?0:1),dst=src^1;
 if(amount>Math.min(b.levels[src],120-b.levels[dst])+1e-6)return false;
 Object.assign(b,{pair,dir,src,dst,amount,moved:0,phase:'ordered',elapsed:0,done:false});
 logEvent(s,'Imediato · pedido ao CCM · '+amount+' m³ · '+(pair?'ré':'vante')+' · '+(dir===1?'BB → BE':'BE → BB'));
 return true;
}
function ballastCommand(s,cmd){
 const b=ballastState(s);
 if(cmd==='stop'&&b.phase!=='idle'){
  b.phase='idle';b.done=false;logEvent(s,'CCM · bomba parada · válvulas fechadas');return true;
 }
 if(s.balance?.loss||s.rescue)return false;
 if(cmd==='align'&&b.phase==='ordered'){b.phase='aligning';return true}
 if(cmd==='start'&&b.phase==='ready'&&s.engines.some(Boolean)){
  b.phase='running';logEvent(s,'CCM · bomba de lastro ligada');return true;
 }
 return false;
}
function tickBallast(s,seconds){
 const b=s.ballast;if(!b||b.phase==='idle')return;
 if(s.rescue||s.balance?.loss||b.phase==='running'&&!s.engines.some(Boolean)){ballastCommand(s,'stop');return}
 if(b.phase==='aligning'){
  b.elapsed+=seconds;
  if(b.elapsed>=8){b.phase='ready';s.factor=1;logEvent(s,'MNM · válvulas alinhadas')}
 }else if(b.phase==='running'){
  const v=b.levels,q=Math.max(0,Math.min(180*seconds/3600,b.amount-b.moved,v[b.src],120-v[b.dst]));
  v[b.src]-=q;v[b.dst]+=q;b.moved+=q;
  if(b.moved>=b.amount-1e-6||v[b.src]<1e-6||v[b.dst]>=120-1e-6){
   b.phase='idle';b.done=true;s.factor=1;
   logEvent(s,'CCM · '+b.moved.toFixed(1)+' m³ transferidos · bomba parada e válvulas fechadas');
  }
 }
}
const classicCenters=[[6.065,-3.1],[6.065,-17],[-5.6,-23],[5.4,-40],[-6.065,-3.1]];
function loadReport(s){
 let dry=0,moment=0,vertical=0,longitudinal=0,fsm=0;
 function add(m,x,z,kg){
  moment+=m*x;vertical+=m*(kg-5);longitudinal+=m*(z+8);
 }
 if(s.stowage){
  for(const c of s.stowage){
   const m=c.weight||0;dry+=m;add(m,c.x,c.z,c.type==='container'||c.type==='reefer'?9.75:8.75);
  }
 }else for(let i=0;i<cargo.length;i++)if(s.cargo[i]===1){
  dry+=cargo[i][2];add(cargo[i][2],...classicCenters[i],9.75);
 }
 const dryMoment=moment,t=tankPlan[s.bulk?.type],pair=tankPair(s.bulk);
 function surface(t,v){
  if(v>.001&&v<t.capacity-.001)fsm+=t.rho*t.length*t.width**3/12;
 }
 if(t)for(let i=0;i<2;i++){
  const kg=t.length?t.kg-(t.capacity-pair[i])/(2*t.width*t.length):t.kg;
  add(pair[i]*t.rho,(i?1:-1)*t.x,t.z,kg);
  surface(t,pair[i]);
 }
 const bulk=t?(pair[0]+pair[1])*t.rho:0;
 const levels=s.ballast?.levels||[60,60,60,60],a=tankPlan.ballast;
 for(let i=0;i<4;i++){
  const v=levels[i];
  add((v-60)*a.rho,(i%2?1:-1)*a.x,i<2?9:-25,a.kg);
  vertical+=a.rho*v*(v-60)/(2*a.length*a.width);
  surface(a,v);
 }
 const mass=4150+dry+bulk+(s.balance?.tons||0);
 const free=fsm/mass,kg=5+vertical/mass;
 const mean=(s.draft||5)+(mass-4150)/1110;
 const pitch=clamp(-longitudinal/430000,-.09,.09);
 return {dry,dryMoment,bulk,mass,vertical,moment,longitudinal,free,kg,mean,pitch,
  bow:mean-42*pitch,stern:mean+42*pitch,gm:6.3-kg-free};
}
function actualDraft(s){return (s.draft||5)+(s.balance?.sink||0)}

function pumpParcel(s,seconds,loading,rate=s.bulk.rate){
 const b=s.bulk;
 if(!s.hose||!bulkReady(s,loading)){
  s.pump=false;
  if(!loading&&(s.rotation||s.serviceOrder))s.hose=false;
  return;
 }
 const key=loading?'loaded':'sent',max=loading?b.total:b.loaded;
 const pair=tankPair(b),cap=tankPlan[b.type].capacity;
 const avail=pair.map(v=>loading?cap-v:v);
 const q=Math.min(max-b[key],rate*seconds/3600);
 // Priority line changes over to the other tank at its physical limit.
 const wanted=b.line==='BB'?q:b.line==='BE'?0:q/2;
 const bb=clamp(wanted,Math.max(0,q-avail[1]),avail[0]);
 b.bb=clamp(pair[0]+(loading?bb:-bb),0,cap);
 b[key]+=q;
 if(max-b[key]<1e-7){b[key]=max;s.pump=false}
 b.stock=b.loaded-b.sent;
 if(!loading){s.volume=b.sent;if(s.serviceOrder)s.serviceOrder.bulkSent=b.sent}
}
function windWatch(s){
 const r=s.rotation,v=s.voyage;
 if(!r||r.repair||s.rescue||v.index<10||v.index>13||v.index===13&&(!s.bulk||s.bulk.delivered)&&!s.referenceDelivery)return;
 const id=v.unit,d=approachDistance(s,id),kn=seaWeather(s).knots;
 if(r.recall){
  if(d>=500)r.recall.out=true;
  if(d>=500&&kn<=23){
   r.recall=null;s.factor=1;logEvent(s,'Nova chamada · repetir deriva e VHF');
  }
 }else if(kn>25&&(d<1500||s.clearance[id]||s.driftTest?.status==='running')){
  delete s.review;
  if(v.index!==10)r.resume={index:v.index,handled:v.handled};
  v.index=10;v.handled=0;r.recall={out:d>=500};s.factor=1;
  s.hose=s.pump=false;handoverDP(s);s.driftTest=null;s.plot=null;
  s.clearance[id]=false;delete s.approachPlans[id];delete s.driftReports[id];
  logEvent(s,missionIds[id]+' · afastamento solicitado · '+kn+' nós');
 }
}
function supportDue(s){
 return !!s.rotation&&!s.rotation.relief&&s.seconds>=s.rotation.due;
}
// Both legs use the same reference as the mission range, including the
// assigned side of the berth. Never offer a skip on the initial trip from F11.
function jumpTarget(s){
 const r=s.rotation,v=s.voyage;
 if(!r||!v||r.repair||r.recall||r.resume||portCall(s)?.wait)return null;
 if(v.index===14&&berthById(s.berthId))return navDestination(s,'port');
 if(v.index===10&&!s.clearance[v.unit])return unitCenter(v.unit);
 return null;
}
function seaJump(s,miles,apply=false){
 const r=s.rotation,v=s.voyage,u=jumpTarget(s);
 const deny=msg=>({ok:false,msg});
 if(![5,10].includes(miles)||!u||s.driftTest?.status==='running')return deny('Disponível em trânsito entre o porto e a plataforma.');
 const returning=u.id==='port',id=returning?'port':v.unit,remain=miles*NM;
 if(s.ballast?.phase==='running')return deny('Conclua a transferência de lastro antes de saltar.');
 if(s.moored||s.mooringOp||s.anchor==='fundeado'||s.dp||s.liftActive||s.hose||s.rescue||s.grounded||s.contact||s.trafficContact||s.balance?.loss||s.balance?.tons>1||s.balance?.breaches.some(h=>h.area&&!h.patched)||!s.engines.every(Boolean))return deny('Resolva a manobra ou avaria antes do salto.');
 if(dist(s,u)<=remain+100)return deny('Já está próximo do destino.');
 if(localMap(s.x,s.z)&&(!returning||obstacleClearance(s,NM)<NM))return deny('Salto indisponível dentro da área de manobra do porto.');
 if(r.contact||nearbyTraffic(s,1200).length)return deny('Conclua o encontro com o tráfego.');
 const route=plotPassage(s,id,navDestination(s,id));
 if(!route.length)return deny('Sem derrota disponível.');
 // Find the inbound crossing on the polyline. Imbetiba's outer waypoint
 // sits between 5 and 10 NM, so subtracting miles from the final leg fails.
 const pts=[s,...route.slice(0,-1),u];
 let i=1,metres=0;
 while(dist(pts[i],u)>remain){metres+=dist(pts[i-1],pts[i]);i++}
 const a=pts[i-1],b=pts[i],len=dist(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
 const along=(u.x-a.x)*dx+(u.z-a.z)*dz,cross=(u.x-a.x)*dz-(u.z-a.z)*dx;
 const leg=along-Math.sqrt(Math.max(0,remain*remain-cross*cross));
 const x=a.x+dx*leg,z=a.z+dz*leg,h=Math.atan2(dx,dz);
 metres+=leg;
 const seconds=metres/NM*300,landing={...s,x,z,h,navSeconds:s.navSeconds+seconds};
 // The Macaé tile contains several miles of open sea. Check the actual
 // coastline, installations and traffic at arrival, not just the map bounds.
 if(obstacle(x,z,h)||obstacleClearance(landing,1000)<1000||nearbyTraffic(landing,900).length||allUnits.some(p=>dist(p,landing)<1200))return deny('Ponto ocupado ou perto de uma instalação.');
 const result={ok:true,seconds,metres,h,x,z,remaining:miles,arrival:s.seconds+seconds,returning};
 if(apply){
  const points=route.slice(i-1);
  if(!returning)points[points.length-1]=navDestination(landing,id);
  stop(s);Object.assign(s,{x,z,h,u:0,w:0,yaw:0,groundVX:0,groundVZ:0,seconds:result.arrival,navSeconds:landing.navSeconds,sea:s.sea+seconds,runMetres:s.runMetres+metres,wakeTrail:[],factor:1,plot:{routeVersion:1,origin:{x,z},points}});
  logEvent(s,'Navegação a 12 nós · '+(metres/NM).toFixed(1)+' MN até '+miles+(returning?' MN do cais':' MN da unidade'));
 }
 return result;
}

const daySeconds=86400,rotationLength=28*daySeconds;
const acuBerths=['bport','norte1','norte2'],macBerths=berths.filter(b=>b.kind==='imbetiba').map(b=>b.id);
const baseName=id=>macBerths.includes(id)?'Imbetiba':'Açu';
const rotationTime=s=>Math.max(0,s.seconds-s.rotation.start);
const seaDay=s=>Math.min(28,1+Math.floor(rotationTime(s)/daySeconds));
// The first day uses the date in Brazil. Subsequent dates depend only on
// simulated time, even across reloads, midnight, year changes and rotations.
function shipDate(s,seconds=s.seconds){
 const date=new Date((s.rotation.epoch+Math.floor((seconds+23400)/daySeconds))*86400000);
 return date.toISOString().slice(0,10).split('-').reverse().join('/');
}
function changeTeam(s){
 const r=s.rotation,old=r.team||[];
 const first='André Bento Bruno Caio César Davi Diego Elias Felipe Gabriel Hélder Hugo Igor João Jonas Júlio Leonardo Luís Manoel Marcos Mateus Mauro Paulo Pedro Rafael Raul Renato Rodrigo Samuel Vicente Wellington Yuri'.split(' ');
 const last='Alves Barros Campos Carvalho Cunha Costa Dias Duarte Faria Ferreira França Garcia Gonçalves Lima Lopes Machado Marques Martins Melo Mendes Moraes Nunes Oliveira Pereira Ramos Ribeiro Rocha Santos Silva Souza Teixeira Vieira'.split(' ');
 const pool=first.filter(name=>!old.some(m=>m.first===name));
 r.teamNumber++;
 r.team=roster.map((_,i)=>{
  const name=drawOrder(r,pool);pool.splice(pool.indexOf(name),1);
  return {id:r.teamNumber+'-'+i,first:name,full:name+' '+drawOrder(r,last),look:drawOrder(r,[0,1,2,3,4,5])};
 });
}
function continueRotation(s){
 const r=s.rotation,v=s.voyage;
 if(!r?.relief||v.index!==21||s.rescue)return {ok:false,msg:'Aguarde a troca completa.'};
 Object.assign(r,{tour:r.tour+1,start:v.crewChange.at,relief:false,completed:0,repairs:0,encounters:0,passed:0,
  due:v.crewChange.at+drawOrder(r,[13,14,15])*daySeconds,until:null});
 v.index=1;v.trip++;v.zone='interno';
 // A crew change never redraws the ship's next maintenance date.
 if(!r.maintenance||r.maintenance.intro)scheduleMaintenance(s);
 logEvent(s,'Início do embarque '+r.tour+' · equipe '+r.teamNumber);
 assignOrder(s,drawOrder(r,acuBerths));
 return {ok:true,msg:'Nova equipe · rancho e manutenção'};
}

function logEvent(s,text){
 const r=s.rotation;if(!r)return;
 r.log.unshift({day:seaDay(s),date:shipDate(s),tour:r.tour,text});r.log.length=Math.min(40,r.log.length);
}
function drawOrder(r,items){
 r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0;
 return items[Math.floor(r.seed/4294967296*items.length)];
}
function newRotation(prev={},rng=Math.random){
 const s=newVoyage(prev,rng);
 s.seconds=5400;
 if(!prev.sky)s.sky='variavel';
 s.rotation={epoch:Math.floor((Date.now()-10800000)/86400000),tour:1,teamNumber:-1,due:s.seconds+(13+Math.floor(rng()*3))*daySeconds,start:s.seconds,seed:Math.floor(rng()*4294967296)>>>0,number:0,completed:0,
  log:[],visits:[],kinds:[],encounters:0,passed:0,repairs:0,from:'bport'};
 scheduleMaintenance(s);
 assignOrder(s,drawOrder(s.rotation,acuBerths),true);
 changeTeam(s);
 return s;
}
function assignOrder(s,from,first=false,loadDue=false){
 const r=s.rotation,v=s.voyage,mac=macBerths.includes(from),home=berthTarget(from);
 const pool=Object.keys(missionIds).sort((a,b)=>dist(home,unitCenter(a))-dist(home,unitCenter(b)));
 const options=(mac?pool.slice(0,6):pool).filter(id=>!r.visits.slice(-3).includes(id));
 const unit=drawOrder(r,options);
 if(!r.kinds.length)r.kinds=['partial','full','backload','emergency'];
 // Give the first turnaround in Imbetiba an outbound load. After a
 // ballast departure, prioritise the next supply order from this base.
 const supply=loadDue||mac&&r.macEmpty!==false;
 let choices=r.kinds.filter(k=>!supply||k!=='backload');
 if(!choices.length)choices=r.kinds;
 const kind=first?'partial':drawOrder(r,choices.length===1?choices:choices.filter(k=>k!==r.kind));
 r.kinds.splice(r.kinds.indexOf(kind),1);
 const toMac=first||(!mac&&r.number%3===0)||drawOrder(r,[false,true]);
 const to=drawOrder(r,(toMac?macBerths:acuBerths).filter(id=>id!==from));
 Object.assign(r,{from,to,kind,number:r.number+1,contact:null,leg:null});
 r.visits.push(unit);
 if(kind==='backload')s.bulk=null;
 else{
  if(!r.products?.length)r.products=Object.keys(products);
  const product=first?'diesel':drawOrder(r,r.products.length===1?r.products:r.products.filter(t=>t!==s.bulk?.type));
  r.products.splice(r.products.indexOf(product),1);s.bulk=parcel(product,from,unit);
 }
 s.pump=s.hose=false;s.volume=0;
 const make=(n,dir)=>{
  const list=[];
  for(let i=0;i<n;i++){
   const type=n===28?drawOrder(r,['container','reefer']):drawOrder(r,Object.keys(stowTypes));
   const item=packStowage(list,type,unit,dir,r.number+'-'+(dir==='ida'?'I':'B')+(i+1));
   if(item)list.push(item);
  }
  return list;
 };
 const out=make(({full:28,partial:drawOrder(r,[3,4,5,6]),emergency:1,backload:supply?2:0})[kind],'ida');
 const back=make(kind==='backload'?drawOrder(r,[7,8,10]):kind==='emergency'?0:drawOrder(r,[0,2,3,4]),'volta');
 if(mac)r.macEmpty=!out.length;
 Object.assign(v,{unit,out,back,handled:0});
 if(!first)v.initial=[];
 s.clearance[unit]=false;delete s.approachPlans[unit];delete s.driftReports[unit];
 s.driftTest=null;s.plot=null;delete s.hourOut;delete s.review;
 logEvent(s,'OS '+r.number+' · '+baseName(from)+' → '+missionIds[unit]+' → '+baseName(to)+' · '+out.length+' ida / '+back.length+' volta');
}
function setBerth(s,id,side='BB'){
 s.berthId=id;s.berthSide=side;s.plot=null;s.anchor='pronto';
}
function rotationStage(s){
 const r=s.rotation,v=s.voyage,b=berthById(s.berthId||r.from);
 const step=(title,desc,button,k,id='port')=>[title,desc,button,k,id,seaDay(s)];
 if(r.repair){
  switch(r.repair.phase){
   case 'release':return step('Desvio para reparos','Recolha os cabos para seguir ao Açu.','Desamarrar','depart');
   case 'dock':return step('Navship · ATLAS','Atraque no cais 1 da Navship para o serviço de dique.','Amarrar','dock');
   case 'work':return step('ATLAS · '+(r.repair.by||'Avaria'),r.repair.hours+' h simuladas. A Navship assume a movimentação até o retorno ao cais.','Iniciar docagem','repair');
   case 'cycle':return step('ATLAS · '+dockCycle(s).label,'Docagem assistida · '+(r.repair.by||'Avaria')+' · '+r.repair.hours+' h simuladas.','Pular cena','repair');
   case 'leave':return step('Retomar OS '+r.number,'Recolha os cabos da Navship.','Desamarrar','depart');
  }
 }
 if(r.recall)return step('Afastamento · '+missionIds[v.unit],'Vento '+seaWeather(s).knots+' nós · saia dos 500 m. Nova chamada com até 23 nós no jogo.','Consultar apoio','recall',v.unit);
 if(s.bulk&&v.index===7&&!s.bulk.received)return bulkStage(s,true);
 if(s.bulk&&v.index===13&&!s.bulk.delivered)return bulkStage(s,false);
 if(v.index===16&&supportDue(s))return step('Imediato · apoio no cais',r.waste?'Receba rancho e material de manutenção · 30 min de jogo.':'Retirada dos resíduos acumulados · 30 min de jogo.',r.waste?'Receber rancho':'Retirar lixo','provisions');
 if(r.relief&&v.index===0)return step('Rendição no F11','Entregue o navio aos 15 substitutos pela lancha.','Receber lancha','crew','interno');
 if(v.index===21)return step('Embarque concluído',r.completed+' ordens cumpridas · 15 desembarcaram e 15 embarcaram.','Assumir nova turma','done','interno');
 if(v.index===3)return step('Chamada do apoio','Suspenda e siga para '+berthById(r.from).name+'.','Suspender','weigh',v.zone);
 if([4,14].includes(v.index))return step(b.name,'Ferro pronto · '+s.berthSide+' · proa '+((Math.round(berthHeading(s)*180/Math.PI)+360)%360)+'°.','Amarrar','dock');
 if(v.index===6)return step('Embarque · '+baseName(r.from)+' → '+missionIds[v.unit],
  'Receba '+v.out.length+' volumes no '+berthById(r.from).name+' antes da saída.','Embarcar','take');
 if(v.index===7)return step('Autorização de saída',baseName(r.from)+' · '+(v.out.length?v.out.length+' volumes':'Convés vazio para coleta')+' · '+missionIds[v.unit]+'.','Chamar '+baseName(r.from),'vts');
 if(v.index===13)return step('Apoio · '+baseName(r.to),'Aceite o retorno. Quando estiver pronto, desligue o DP e siga para '+berthById(r.to).name+'.','Aceitar retorno','return',v.unit);
 if(v.index===16&&maintenanceDue(s))return step('ATLAS · '+r.maintenance.by,'Manutenção programada de '+r.maintenance.hours+' h. Siga para a Navship após liberar os cabos.','Aceitar docagem','dispatch');
 if(v.index===16)return step('OS '+r.number+' concluída',rotationTime(s)>=rotationLength?'Siga para a troca no F11.':'Consulte a programação da próxima carga.','Chamar apoio','dispatch');
 if(v.index===17&&r.rebook)return step('Offload atrasado','Libere o cais e aguarde a carga no fundeio '+anchorage[v.zone].name+'.','Desamarrar','depart',v.zone);
 if(v.index===19)return step('Fundeado · '+anchorage[v.zone].name,'Offload · '+(r.rebook?berthById(r.rebook.berth).name+' · ':'')+Math.ceil(Math.max(0,r.until-s.seconds)/60)+' min até a chamada.','Aguardar chamada','standby',v.zone);
 const [n,title,desc,button,k,id]=itinerary(v);
 return step(title,desc,button,k,id);
}
function rotationMove(s){
 const r=s.rotation,v=s.voyage,i=v.index;
 const go=(j,msg)=>{
  v.index=j;v.handled=0;s.xp+=15;s.plot=null;
  return {ok:true,msg:msg||current(s)[0]};
 };
 if(r.repair){
  const d=r.repair;
  if(d.phase==='release'){setBerth(s,'navship');d.phase='dock'}
  else if(d.phase==='dock')d.phase='work';
  else if(d.phase==='work'){
   if(!s.moored||s.berthId!=='navship'||!fitForDock(s))return {ok:false,msg:'Contenha a avaria e esgote os porões antes da docagem.'};
   delete s.boom;stop(s);s.factor=1;s.mooringLines.fill(false);
   Object.assign(d,{phase:'cycle',elapsed:0,origin:{x:s.x,z:s.z,h:s.h}});
  }else if(d.phase==='cycle'){
   advanceDock(s,dockDuration);
  }else{
   r.repair=null;s.anchor='pronto';
   if(i===16){
    if(rotationTime(s)>=rotationLength){v.zone='interno';return go(18)}
    assignOrder(s,drawOrder(r,acuBerths));setBerth(s,r.from);return go(4);
   }
   if(d.berth)setBerth(s,d.berth,d.side);
   else if(i===10){s.clearance[v.unit]=false;delete s.approachPlans[v.unit];delete s.driftReports[v.unit]}
  }
  s.plot=null;return {ok:true,msg:current(s)[0]};
 }
 if(i===0){
  if(r.relief){changeTeam(s);s.voyages++;s.xp+=100;logEvent(s,'Troca integral dos 15 no F11');return go(21)}
  changeTeam(s);r.start=s.seconds;logEvent(s,'Troca de turma · 15 a bordo');return go(1);
 }
 if(i===3){setBerth(s,r.from,drawOrder(r,['BB','BE']));return go(4)}
 if(i===4||i===5)return go(i===4&&v.initial.length?5:v.out.length?6:7);
 if(i===8||i===13){
  if(i===13){
   setBerth(s,r.to,drawOrder(r,['BB','BE']));
   // Schedule the berth before the return passage. Time spent sailing,
   // jumping or waiting counts towards the same appointment.
   const cause=drawOrder(r,['','','','','Berço ocupado','Janela de atracação','Carga em trânsito']);
   const eta=s.seconds+dist(s,berthTarget(r.to))/NM*300;
   r.booking=cause?{berth:r.to,cause,ready:eta+3600*drawOrder(r,[0,1,2,4,6])}:null;
  }
  r.leg={index:i,offered:false};return go(i===8?10:14);
 }
 if(i===10){r.leg=null;
  if(r.resume){const p=r.resume;r.resume=null;const q=go(p.index);v.handled=p.handled;return q}return go(v.out.length?11:12)}
 if(i===11)return go(v.back.length?12:13);
 if(i===14||i===15){
  r.leg=null;
  if(i===14&&v.back.length)return go(15);
  r.completed++;logEvent(s,'OS '+r.number+' encerrada · '+berthById(r.to).name);
  return go(16);
 }
 if(i===16){
  if(supportDue(s)){
   s.seconds+=1800;s.sea+=1800;
   if(!r.waste){r.waste=true;logEvent(s,'Resíduos retirados no cais');return go(16,'Resíduos retirados · aguarde o rancho.')}
   r.waste=false;r.due=s.seconds+drawOrder(r,[13,14,15])*daySeconds;
   logEvent(s,'Lixo retirado · rancho e materiais recebidos');return go(16,'Apoio concluído no cais.');
  }
  if(maintenanceDue(s)){
   if(!requestRepair(s,r.maintenance.by))return {ok:false,msg:'Contenha as avarias e esgote os porões.'};
   return {ok:true,msg:'Manutenção autorizada · Navship'};
  }
  const cargoDue=r.booking?.berth===s.berthId&&r.booking.cause==='Carga em trânsito';
  r.booking=null;
  if(rotationTime(s)>=rotationLength){v.zone='interno';return go(17,'Troca de turma · siga ao F11')}
  // Occasionally a delayed offload frees the berth after unloading.
  // Remember this base and appointment instead of drawing another port.
  if(v.back.length&&!cargoDue&&drawOrder(r,Array.from({length:20},(_,i)=>i))===0){
   v.zone=macBerths.includes(s.berthId)?'alfa':'externo';
   r.rebook={berth:s.berthId,ready:s.seconds+drawOrder(r,[24,48])*3600};
   logEvent(s,'Offload atrasado · liberar o berço e aguardar em '+anchorage[v.zone].name);
   return go(17,'Offload atrasado · aguarde no fundeio '+anchorage[v.zone].name);
  }
  assignOrder(s,s.berthId,false,cargoDue);return go(v.out.length?6:7,serviceKinds[r.kind]+' · '+missionIds[v.unit]);
 }
 if(i===17){s.anchor='pronto';return go(18)}
 if(i===18){
  if(v.zone==='interno'){r.relief=true;return go(0)}
  r.until=Math.min(r.start+rotationLength,r.rebook?.ready??s.seconds+24*3600);
  logEvent(s,'Espera · '+anchorage[v.zone].name);return go(19);
 }
 if(i===19){
  const wait=Math.max(0,r.until-s.seconds);s.seconds+=wait;s.sea+=wait;
  const berth=r.rebook?.berth||drawOrder(r,v.zone==='externo'?acuBerths:macBerths);
  delete r.rebook;
  if(rotationTime(s)>=rotationLength){s.anchor='pronto';v.zone='interno';return go(18)}
  assignOrder(s,berth,false,true);
  return go(3,'Apoio · '+berthById(r.from).name+' · '+serviceKinds[r.kind]);
 }
 return go(i+1);
}
// Absolute simulation time survives crew changes and jumps at sea. Only the
// introductory visit belongs to a particular tour. Repairs use a separate path.
function scheduleMaintenance(s,intro=s.rotation.tour===1){
 const r=s.rotation;
 const by=intro?'Empresa':drawOrder(r,['Empresa','Contratante']);
 const days=intro?9+r.seed%9:365+r.seed%1096;
 r.maintenance={intro,by,hours:by==='Empresa'?8:12,at:(intro?r.start:s.seconds)+days*daySeconds};
}
function maintenanceDue(s){
 const m=s.rotation?.maintenance;
 return !!m&&s.seconds>=m.at&&rotationTime(s)<rotationLength;
}
function fitForDock(s){
 return !s.rescue&&!s.balance?.loss&&!s.grounded&&!s.hose&&!s.pump&&
  !s.balance?.breaches.some(h=>h.area&&!h.patched)&&!(s.balance?.tons>1);
}
function requestRepair(s,by='Avaria'){
 const r=s.rotation,i=s.voyage?.index,planned=by!=='Avaria';
 if(!r||r.repair||r.recall||r.resume||r.waste||s.liftActive||s.mooringOp||!fitForDock(s))return false;
 if(planned?(r.maintenance?.by!==by||(!r.maintenance.intro&&!maintenanceDue(s))):!(s.damage||s.balance?.breaches.length))return false;
 if(![4,10,14,16].includes(i)||i===16&&!s.moored)return false;
 const hours=Math.max(planned?(by==='Empresa'?8:12):0,4+Math.ceil(s.damage/6));
 r.repair={phase:s.moored?'release':'dock',berth:i===16?null:s.berthId,side:s.berthSide,hours,by,planned};
 handoverDP(s);s.plot=null;s.driftTest=null;
 if(!s.moored)setBerth(s,'navship');
 logEvent(s,'Navship / ATLAS · '+by+' · '+hours+' h');return true;
}
const dockDuration=44;
function dockCycle(s){
 const d=s.rotation?.repair;
 if(d?.phase!=='cycle')return null;
 const t=d.elapsed;
 const ease=(a,b)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
 const submerge=ease(0,6)-ease(14,20)+ease(24,30)-ease(38,44);
 const offset=-9.6*submerge;
 const lift=t>=14&&t<=30?Math.max(0,7.81+offset):0;
 const label=t<6?'Lastro do dique':t<14?'Entrada de ré':t<20?'Elevação':t<24?(d.planned?'Manutenção':'Reparo do casco'):t<30?'Reflutuação':t<38?'Saída do dique':'Retorno ao cais';
 return {offset,lift,label,percent:Math.floor(100*t/dockDuration)};
}
function advanceDock(s,dt){
 const r=s.rotation,d=r.repair;
 const delta=Math.min(dockDuration-d.elapsed,dt);
 d.elapsed+=delta;
 const clock=delta/dockDuration*d.hours*3600;
 s.seconds+=clock;s.sea+=clock;s.navSeconds+=delta;
 // Yard-controlled movement from Navship 1 into the open end of the dock.
 const a=dockFrame(d.origin.x,d.origin.z),h=angle(d.origin.h-dockHeading);
 const keys=[[0,a.x,a.z,h],[2.6,104,a.z,h],[6,112,464,Math.PI/2],[14,-46.64,464,Math.PI/2]];
 const t=Math.min(14,d.elapsed,dockDuration-d.elapsed);
 let i=1;while(keys[i][0]<t)i++;
 const A=keys[i-1],B=keys[i],q=(t-A[0])/(B[0]-A[0]),f=q*q*(3-2*q);
 const at=k=>A[k]+f*(B[k]-A[k]);
 Object.assign(s,dockLocal(at(1),at(2)),{h:angle(dockHeading+at(3))});
 if(d.elapsed<dockDuration)return;
 Object.assign(s,d.origin);s.mooringLines.fill(true);
 const damaged=s.damage||s.balance?.breaches.length;
 s.damage=0;delete s.balance;s.engines=[true,true];s.thrusterAvailable=[true,true];
 if(d.planned)scheduleMaintenance(s,false);
 if(damaged||!d.planned)r.repairs++;
 d.phase='leave';installBoom(s);logEvent(s,'ATLAS · '+(d.by||'Avaria')+' · serviço concluído em '+d.hours+' h');
}
// Extra contacts are in the same coordinate system and collision path as regular traffic.
function transitContact(s){
 const t=s.rotation?.contact;if(!t)return null;
 const d=(s.navSeconds-t.start-(s.trafficDelay[t.id]||0))*t.speed;
 return {...t,x:t.x+Math.sin(t.h)*d,z:t.z+Math.cos(t.h)*d,transit:true};
}
function trafficWatch(s){
 const r=s.rotation;if(!r||s.rescue)return;
 const leg=r.leg;
 if(r.contact){
  const t=transitContact(s),range=dist(s,t);
  r.contact.min=Math.min(r.contact.min,range);
  if(s.trafficContact===t.id)r.contact.hit=true;
  if(s.navSeconds-t.start>850||range>1800&&t.min<1300){
   const clear=!r.contact.hit&&r.contact.min>140;
   if(clear){r.passed++;s.xp+=20}
   logEvent(s,t.id+' · menor distância '+Math.round(r.contact.min)+' m'+(clear?' · +20 XP':' · revisar manobra'));
   delete s.trafficDelay[t.id];r.contact=null;
  }
  return;
 }
 if(!leg||leg.offered||r.repair||s.grounded||s.moored||s.dp||s.u<2.4||localMap(s.x,s.z)||dist(s,target(s))<4800)return;
 if(allUnits.some(u=>dist(u,s)<4800)||nearbyTraffic(s,2200).length)return;
 const crossing=r.encounters===0?false:drawOrder(r,[true,true,false]);
 const h=s.h-(crossing?Math.PI/2:Math.PI),time=drawOrder(r,[160,180,210,240]);
 const x=s.x+Math.sin(s.h)*s.u*time-Math.sin(h)*5*time,z=s.z+Math.cos(s.h)*s.u*time-Math.cos(h)*5*time;
 if(localMap(x,z)||localMap(x+4100*Math.sin(h),z+4100*Math.cos(h)))return;
 leg.offered=true;s.factor=1;r.encounters++;
 r.contact={x,z,h,speed:5,start:s.navSeconds,min:1e5,kind:crossing?'support':'merchant',id:(crossing?'Cruzamento':'Roda a roda')+' '+r.encounters};
 logEvent(s,r.contact.id+' · contato à vista');
}
// The evacuation is a game event. No equipment ratings or real release limits are modelled.
function abandon(s){
 if(s.rescue||!(s.balance?.loss||s.balance?.tons>=450||Math.abs(s.balance?.heel||0)>.65))return false;
 s.hose=false;stop(s);s.factor=1;s.mooringOp=null;s.liftActive=false;
 s.u=s.w=s.yaw=s.groundVX=s.groundVZ=0;
 s.rescue={age:0,launch:[null,null,null],aboard:crewSize,water:0,safe:[0,0,0],stage:'order',elapsed:0};
 logEvent(s,'Comandante · ordem de abandono');return true;
}
// Identities stay with their original positions and assigned raft even as
// the counts change. The same absolute clock drives swimming and boarding.
function survivors(e){
 if(!e.seats)e.seats=e.safe.map((n,i)=>Array.from({length:n},(_,j)=>j+e.safe.slice(0,i).reduce((a,b)=>a+b,0)));
 if(e.water&&!e.swimmers){
  const first=crewSize-e.water;
  e.swimmers=Array.from({length:e.water},(_,j)=>({id:first+j,lane:j}));
 }
 return e;
}
function guideRaft(e,i){
 survivors(e);
 const free=8-e.safe[i];
 const group=e.swimmers.filter(q=>!q.raft).sort((a,b)=>i===1?b.lane-a.lane:a.lane-b.lane).slice(0,free);
 group.forEach((q,j)=>{
  q.raft=i;q.seat=e.safe[i]+j;q.start=e.age;
  q.finish=e.age+7.5+j*1.09;
 });
 e.next=i;e.guiding=true;
}
function rescueStep(s,dt){
 const b=s.balance;
 if(!s.rescue&&(b?.loss||(s.rotation||s.trial)&&(b?.tons>1000||Math.abs(b?.heel||0)>1.18)))abandon(s);
 const e=s.rescue;if(!e||e.stage==='done')return;
 survivors(e);
 e.age+=dt;e.elapsed+=dt;
 if(b.loss&&e.aboard){
  e.water+=e.aboard;e.aboard=0;e.fall=e.age;e.stage='swim';e.elapsed=0;survivors(e);
  // Float-free rafts rise after the casualty, even if the boat could not launch.
  for(let i=1;i<=2;i++)if(e.launch[i]===null)e.launch[i]=e.age+1+2*i;
 }
 if(e.stage==='muster'&&e.elapsed>=3){e.stage='boat';e.elapsed=0}
 if(e.stage==='boarding'&&e.elapsed>=4){
  const n=Math.min(e.aboard,e.next===0?3:6);
  for(let j=0;j<n;j++)e.seats[e.next].push(crewSize-e.aboard+j);
  e.safe[e.next]+=n;e.aboard-=n;
  e.stage=e.aboard?'raft':'count';e.elapsed=0;
 }
 if(e.stage==='swim'&&e.guiding){
  const i=e.next;
  // Also resume saves made before individual swimmer tracks existed.
  if(!e.swimmers.some(q=>q.raft===i))guideRaft(e,i);
  for(const q of e.swimmers)if(q.raft===i&&e.age>=q.finish){
   e.seats[i].push(q.id);e.safe[i]++;e.water--;
  }
  e.swimmers=e.swimmers.filter(q=>!q.raft||e.age<q.finish);
  if(!e.water){e.stage='count';e.guiding=false}
  else if(e.safe[i]>=8)e.guiding=false;
 }
}
function rescueAction(s){
 const e=s.rescue;if(!e)return false;
 const launch=i=>{e.next=i;e.launch[i]=e.age;e.stage='boarding'};
 if(e.stage==='order')e.stage='muster';
 else if(e.stage==='boat')launch(0);
 else if(e.stage==='raft')launch(e.launch[1]===null?1:2);
 else if(e.stage==='swim'&&!e.guiding){
  const i=e.launch.findIndex((t,i)=>i>0&&t!==null&&e.age>=t+3&&e.safe[i]<8);
  if(i<0)return false;
  guideRaft(e,i);
 }else if(e.stage==='count'&&e.safe.reduce((a,b)=>a+b,0)===crewSize){
  e.stage='done';s.xp+=75;logEvent(s,'Abandono concluído · 15 resgatados');
 }else return false;
 e.elapsed=0;return true;
}

function recoverReferences(s){
 const ref=s.referenceDelivery;
 if(!ref||s.hose||s.pump||s.rotation?.recall||s.rotation?.repair)return false;
 if(s.voyage)return ref.unit===s.voyage.unit&&s.voyage.index===13&&(!s.rotation||!s.bulk||s.bulk.delivered);
 const o=s.serviceOrder;
 if(o)return o.phase==='work'&&o.units[o.index]===ref.unit&&(!s.bulk||s.bulk.delivered)&&
  !s.stowage.some(c=>c.direction==='ida'&&c.unit===ref.unit)&&!o.pickups.some(c=>c.unit===ref.unit);
 return s.stage===7&&ref.unit==='a'||s.stage===12&&ref.unit==='b';
}
function serviceStage(s){
 if(recoverReferences(s))return ['Devolução · '+missionIds[s.referenceDelivery.unit],
  'Mantenha o DP. O guindaste devolve o RadaScan e o prisma.','Receber bag DP','recoverBag',s.referenceDelivery.unit,s.rotation?seaDay(s):3];
 if(s.bulk&&!s.voyage){
  if(!s.bulk.received&&(s.serviceOrder||s.stage===4))return bulkStage(s,true);
  if(s.serviceOrder?.phase==='sail')return ['Cimento recebido','Recolha os cabos para seguir à unidade.','Desamarrar','depart','port'];
  if(s.serviceOrder?.phase==='work'&&!s.bulk.delivered)return bulkStage(s,false);
 }
 if(s.voyage)return voyageStage(s);let o=s.serviceOrder;if(!o)return stages[s.stage];let u=o.units[o.index]||o.units[0];if(o.phase==='complete')return ['Ordem encerrada','Aguarde nova chamada','Próxima ordem','complete','port'];if(o.phase==='return')return ['Retorno ao Açu','Atracar e entregar o backload','Amarrar','dock','port'];if(o.phase==='wait')return ['Aguardar nova chamada','Fundeio de espera','Aguardar','standby','port'];return [o.title,'Aproximação e operação','Confirmar posição','dp',u]}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=x=>Math.atan2(Math.sin(x),Math.cos(x)),current=s=>serviceStage(s),target=s=>{if(s.berthId)return berthTarget(s.berthId,s.berthSide);if(s.slipId&&slipById(s.slipId))return slipById(s.slipId);let id=current(s)[4];if(s.voyage){const t=voyageTarget(s,id);if(t)return t}return id==='port'||s.clearance[id]&&s.approachPlans[id]?workPoint(s,id):unitCenter(id)},dist=(s,t)=>Math.hypot(s.x-t.x,s.z-t.z),speed=s=>Math.hypot(s.u,s.w),stable=s=>s.dp&&s.engines.every(Boolean)&&s.thrusterAvailable.every(Boolean)&&groundSpeed(s)<.8&&Math.abs(angle(s.h-s.dpH))<rad(6)&&Math.hypot(s.x-s.dpX,s.z-s.dpZ)<5;
const approachRadius=500,dpRadius=9;
function station(s,id=current(s)[4]){
 const plan=s.approachPlans?.[id];
 if(!plan||!s.clearance[id])return null;
 const dx=plan.x-s.x,dz=plan.z-s.z,c=Math.cos(s.h),a=Math.sin(s.h),distance=Math.hypot(dx,dz);
 const inside=distance<=dpRadius,aligned=Math.abs(angle(s.h-plan.h))<=.35;
 return {distance,inside,aligned,heading:plan.h,fore:dx*a+dz*c,starboard:dx*c-dz*a,
  ready:inside&&aligned&&stable(s)&&!s.grounded};
}
function approachDistance(s,id=current(s)[4]){let p=unitCenter(id);return p?dist(s,p):Infinity}
const mooringRange=50,radioRange=2*NM;
function radioInRange(s,id){return approachDistance(s,id)<=radioRange+1e-7}
function outsideZone(s,id){return approachDistance(s,id)>=approachRadius}
function missionOffshore(s){if(s.voyage&&current(s)[3]==='exit')return null;let id=current(s)[4];return id!=='port'&&s.stage<13&&ports[id]?id:null}
function operationalUnit(s){let id=missionOffshore(s);if(id)return id;let plotted=s.plot?.points?.at(-1)?.id,alias=Object.keys(missionIds).find(k=>missionIds[k]===plotted);if(alias)return alias;return null}
function displayUnit(s){let id=missionOffshore(s);if(id)return unitCenter(id);let chosen=s.plot?.points?.at(-1)?.id;return chosen&&chosen!=='port'?unitCenter(chosen):null}
function workMarker(s){if(s.portLog?.wait&&portCall(s)?.wait)return anchorage[s.portLog.wait];if(s.berthId)return berthTarget(s.berthId,s.berthSide);if(s.slipId){let q=slipById(s.slipId);if(q)return {...q,id:'slip-'+q.id}}let id=missionOffshore(s)||operationalUnit(s);if(id&&s.clearance[id]&&s.approachPlans[id])return {...s.approachPlans[id],id};if(!displayUnit(s)&&(current(s)[4]==='port'||s.plot?.points?.at(-1)?.id==='port'))return {...ports.port,id:'port'};return null}
// Fictional game logic: measure actual free drift, report, then acknowledge
// an assigned work side and crane. These are not real offshore operating criteria.
const driftDuration=60;
function workPoint(s,id=current(s)[4]){let p=s.approachPlans?.[id];return p?{x:p.x,z:p.z,name:ports[id].name}:ports[id]}
function driftConditions(s,id,starting=false){if(s.rotation?.recall)return 'Aguarde a nova chamada.';if(id==='port'||!ports[id])return 'Nenhuma unidade offshore.';let d=approachDistance(s,id);
 if(!radioInRange(s,id))return 'VHF de deriva disponível a até 2 MN da unidade.';
 if(d<approachRadius)return 'Teste de deriva somente fora da zona de 500 m. Retorne à área externa.';
 if(localMap(s.x,s.z)&&dist(s,port)<4500)return 'Teste offshore: aguarde águas abertas.';
 if(s.grounded||s.contact||s.trafficContact||s.moored||s.anchor==='fundeado'||s.hose||s.dp||s.guide||s.azMode||s.throttle!==0||s.thrusters.some(Boolean)||speed(s)>.25||Math.abs(s.yaw)>.04||!s.engines.every(Boolean))return 'No jogo, deixe a manete neutra, desligue DP/piloto e aguarde a inércia baixar.';
 if(nearbyTraffic(s,125).length)return 'Tráfego muito próximo para o teste.';
 return '';
}
function startDrift(s,id){if(s.review)return {ok:false,msg:'Aguarde a conferência.'};let why=driftConditions(s,id,true);if(why)return{ok:false,msg:why};if(s.clearance[id])return{ok:false,msg:'Ordem de operação já confirmada.'};delete s.driftReports[id];delete s.approachPlans[id];s.driftTest={id,x:s.x,z:s.z,elapsed:0,status:'running'};return{ok:true,msg:'Chegada informada · teste de deriva iniciado por 60 s.'}}
function cancelDrift(s,msg='Teste cancelado.'){if(s.driftTest?.status==='running'){s.driftTest.status='cancelled';s.driftTest.msg=msg;}}
function tickDrift(s,sim,hold){let t=s.driftTest;if(t?.status!=='running')return;
 let why=driftConditions(s,t.id);if(why||hold.left||hold.right||hold.bb||hold.be||Math.abs(hold.jx||0)>.025){cancelDrift(s,why||'Comando manual durante o teste.');return;}
 t.elapsed=Math.min(driftDuration,t.elapsed+sim);
 if(t.elapsed>=driftDuration){let x=(s.x-t.x)/t.elapsed,z=(s.z-t.z)/t.elapsed;let speed=Math.hypot(x,z)*1.94384,heading=(Math.atan2(x,z)*180/Math.PI+360)%360;s.driftReports[t.id]={x,z,speed,heading,elapsed:driftDuration};t.status='ready';}
}
// A drift vector points TO the set. Select the down-drift face and
// place the full hull clear of it, including the 9 m DP tolerance.
// Compare both ends to the current, keeping all bays within the game boom.
function driftPlan(s,id,d){
 const u=unitCenter(id),vx=d.x,vz=d.z;
 if(!Number.isFinite(vx+vz))return null;
 const set=Math.hypot(vx,vz)>.001?Math.atan2(vx,vz):s.h;
 const sign=vx===0?(s.x<u.x?-1:1):Math.sign(vx),fore=vz>=0?1:-1;
 const craneZ=fore*(isFPSO(id)?40:25);
 let best=null;
 for(const turn of [0,5,-5,10,-10,15,-15,20,-20,25,-25,30,-30]){
  for(const reverse of [0,Math.PI])for(const shift of [0,4,-4,8,-8,12,16,20,24]){
   const h=angle(set+reverse+rad(turn)),a=Math.sin(h),c=Math.cos(h);
   const beam=Math.max(...playerHull.map(([x,z])=>-sign*(x*c+z*a)));
   const x=sign*(22+12+beam),z=craneZ+fore*(10+9*Math.abs(c)+shift);
   const dx=sign*18-x,dz=craneZ-z;
   const across=dx*c-dz*a;
   // Both the crane and the installation must bear on the assigned side.
   if(Math.abs(across)<6||Math.sign(across)*(z*a-x*c)<6)continue;
   let radius=0;
   for(const X of [-7.5,7.5])for(const Z of [-47,-1])
    radius=Math.max(radius,Math.hypot(dx-X*c-Z*a,dz+X*a-Z*c));
   if(radius>70||obstacle(u.x+x,u.z+z,h))continue;
   const score=Math.abs(turn)+Math.abs(angle(s.h-h))*.5+radius*.01+Math.abs(shift)*.08;
   if(!best||best.score>score)best={x:u.x+x,z:u.z+z,h,score,radius,
    side:across>0?'BE':'BB',unitSide:sign>0?'leste':'oeste',crane:fore>0?'vante':'ré',
    set,legacy:false};
  }
  if(best&&turn<=0)break;
 }
 return best;
}
function reportDrift(s,id){
 const d=s.driftReports[id];
 if(!d||!ports[id]||id==='port'||!radioInRange(s,id)||!outsideZone(s,id)||s.clearance[id])return false;
 const plan=driftPlan(s,id,d);
 if(!plan)return false;
 s.approachPlans[id]=plan;
 return true;
}
function hourRange(s,id){
 if(!missionIds[id]||current(s)[3]!=='dp'||s.serviceOrder&&s.serviceOrder.phase!=='approach'||s.clearance[id]||s.rotation?.recall)return false;
 const nm=approachDistance(s,id)/NM;
 return nm>=6-1e-8&&nm<=13+1e-8;
}
function hourCall(s,id){
 if(!hourRange(s,id)||s.hourOut?.id===id||current(s)[4]!==id)return false;
 s.hourOut={id,at:s.seconds};
 logEvent(s,missionIds[id]+' · PSV informou uma hora fora');
 return true;
}
// The checklist is a simulated message. The reply uses the mission clock.
function submitCheck(s,id,answers){
 if(!missionIds[id]||s.clearance[id]||s.review||entryBlock(s,id)||
    !entryChecks.offshore.every((_,i)=>answers[i]===true))return false;
 const p=s.approachPlans[id],r=s.rotation;
 const delay=r?drawOrder(r,[0,0,0,0,15,30,60]):0;
 s.review={id,side:p.unitSide,sent:s.seconds,checked:s.seconds+24,available:s.seconds+24+delay*60,
  answers:answers.slice(),status:'checking'};
 logEvent(s,missionIds[id]+' · checklist enviado por e-mail');
 return true;
}
function reviewWatch(s){
 const q=s.review;
 if(!q)return;
 if(!s.approachPlans[q.id]||s.clearance[q.id]||s.rotation?.recall||s.rescue){delete s.review;return}
 if(s.seconds<q.checked)return;
 if(s.seconds<q.available){
  if(q.status!=='busy'){s.factor=1;q.status='busy';logEvent(s,missionIds[q.id]+' · outra embarcação operando a '+q.side)}
  return;
 }
 if(entryBlock(s,q.id)){
  if(q.status!=='pending')s.factor=1;
  q.status='pending';return;
 }
 delete s.review;
 if(authorize(s,q.id,q.answers)){
  s.factor=1;
  logEvent(s,missionIds[q.id]+' · checklist conferido · entrada autorizada');
 }
}
// Game checklists adapted from GOMO Appendix 8-A and public port information.
// The radio range, response and clearance logic are fictional mission rules.
const entryChecks={
 offshore:[
  'Vento, mar, visibilidade e deriva avaliados',
  'Aproximação, espera e rota de escape livres',
  'Passadiço e máquinas guarnecidos, comunicação testada',
  'Piloto desligado, leme, propulsão e comandos de emergência testados',
  'Potência, thrusters e capacidade de posicionamento conferidos',
  'Bordo, guindaste, operações simultâneas e áreas restritas combinados',
  'Cargas, mangotes, sequência e espaço para retorno conferidos'
 ],
 port:[
  'Identificação, hora, posição, rumo e velocidade informados',
  'Origem, destino, berço e intenção de manobra confirmados',
  'Calado máximo, carga e restrições comunicados',
  'Avarias e limitações de manobra informadas ao controle',
  'Canal, tráfego e condições para aproximação conferidos',
  'VHF em escuta, equipe e equipamentos de manobra prontos'
 ]
};
// Scenario thresholds at the approaches, independent of shelter at the berth.
function barClosed(s){
 const w=seaWeather(s);
 return w.mean>=40||w.height/w.exposure>=6;
}
function portCall(s){
 if(!(s.voyage||s.serviceOrder||s.classicArrival)||s.moored||s.mooringOp)return null;
 const phase=current(s)[3];
 if(phase!=='dock'&&!(s.classicArrival&&phase==='anchor'))return null;
 const berth=s.berthId&&berthById(s.berthId),mac=berth?.kind==='imbetiba';
 const key=[s.rotation?.tour,s.rotation?.number,s.voyage?.index,s.rotation?.repair?.phase,s.berthId,s.serviceOrder?.index].join('/');
 const d=dist(s,target(s)),log=s.portLog?.key===key?s.portLog:null;
 const inside=mac?Math.hypot(s.x+77620,s.z+57435)<560:Math.hypot(s.x-700,s.z+320)<3180;
 const closed=barClosed(s)&&(!inside&&d>200||!!log?.wait);
 const booking=s.rotation?.booking;
 const ready=booking&&booking.berth===s.berthId&&s.voyage?.index===14&&!s.rotation.repair?booking.ready:0;
 const hold=closed?'Barra fechada pelo tempo':ready>s.seconds?booking.cause:'';
 return {key,d,closed,hold,ready,wait:log?.wait||null,zone:mac?'alfa':'externo',berth:berth?.name||'Açu · T2',station:mac?'Macaé · Imbetiba':'Açu VTS',channel:mac?'14':'10',
  inRange:d<=6*NM||!!log?.wait&&inZone(s,log.wait),arrived:!!log,cleared:!!log?.cleared&&!hold};
}
function portCourse(s,id){
 const dest=navDestination(s,id);
 const points=id!=='port'&&clearLeg(s,dest)?[dest]:plotPassage(s,id,dest);
 s.plot=points.length?{routeVersion:1,origin:{x:s.x,z:s.z},points}:null;
}
function barWatch(s){
 if(!s.portLog||s.moored||s.mooringOp)return;
 const p=portCall(s);
 if(!p?.arrived)return;
 const log=s.portLog;
 if(p.hold&&!log.wait&&p.inRange){
  log.cleared=false;log.wait=p.zone;
  portCourse(s,p.zone);
  cancelAuto(s);s.factor=1;
  logEvent(s,p.station+' · '+p.hold+' · aguarde em '+anchorage[p.zone].name);
 }
 if(log.wait&&log.reopen!==!p.hold){
  log.reopen=!p.hold;
  if(log.reopen){
   s.factor=1;
   logEvent(s,p.station+' · sua vez · solicite entrada pelo VHF');
  }
 }
}
function hailPort(s){
 const p=portCall(s);
 if(!p?.inRange||p.cleared)return false;
 if(!p.arrived)s.portLog={key:p.key,seconds:s.seconds};
 barWatch(s);
 return true;
}
function entryBlock(s,id){
 if(s.grounded||s.rescue||s.balance?.loss)return 'Manobra indisponível.';
 if(id==='port'){
  const p=portCall(s);
  if(!p?.inRange)return 'Chame a até 6 MN do berço.';
  if(!p.arrived)return 'Informe a chegada primeiro.';
  if(p.hold)return p.hold+' · aguarde no fundeio '+anchorage[p.zone].name+'.';
  return '';
 }
 if(!ports[id]||!s.driftReports[id]||!s.approachPlans[id]||s.rotation?.recall)return 'Aguarde a unidade e informe a deriva.';
 if(!radioInRange(s,id)||!outsideZone(s,id))return 'Mantenha-se entre 500 m e 2 MN.';
 if(s.guide)return 'Desligue o piloto automático.';
 if(!s.engines.every(Boolean)||!s.thrusterAvailable.every(Boolean))return 'Restabeleça motores e thrusters.';
 if(s.rotation&&seaWeather(s).knots>25)return 'Aguarde a melhora do vento.';
 return '';
}
function authorize(s,id=current(s)[4],answers=[]){
 const checks=id==='port'?entryChecks.port:entryChecks.offshore;
 if(s.review?.id===id||!checks.every((_,i)=>answers[i]===true)||entryBlock(s,id))return false;
 if(id==='port'){
  if(s.portLog.wait){
   delete s.portLog.wait;delete s.portLog.reopen;
   portCourse(s,'port');
  }
  s.portLog.cleared=true;return true;
 }
 s.clearance[id]=true;
 let last=s.plot?.points?.at(-1);if(last?.id===missionIds[id]){let p=s.approachPlans[id];s.plot={routeVersion:1,origin:{x:s.x,z:s.z},points:[{x:p.x,z:p.z,name:ports[id].name+' · posição DP',id:missionIds[id],work:true}]}}return true}
function legacyPlan(s,id){let u=unitCenter(id),p=ports[id],h=Math.abs(angle(s.h-Math.PI))<Math.abs(angle(s.h))?Math.PI:0;return{side:h===0?'BE':'BB',unitSide:'oeste',crane:'vante',h,x:p.x,z:p.z,legacy:true}}
function reason(s){if(s.rescue)return "Abandono em andamento.";if(s.balance?.loss)return "Embarcação perdida.";if(s.grounded)return propulsionBlock(s);let k=current(s)[3],d=dist(s,target(s)),unit=current(s)[4];if(s.voyage){if(['give','collect'].includes(k))k='unload';else if(!['dp','dock'].includes(k))return voyageReason(s,k)}if(k==='anchor')return s.anchor==='pronto'?'':'Deixe o ferro pronto.';if(k==='dock'&&s.berthId)return s.anchor!=='pronto'?'Prepare o ferro.':berthCheck(s);if(k==='dock')return s.contact||s.trafficContact?'Afaste o casco do contato.':s.anchor!=='pronto'?'Prepare o ferro.':d>9?'Aproxime-se até 9 m da marca.':speed(s)>.7?'Reduza a velocidade.':Math.abs(angle(s.h-berthHeading(s)))>.2?'Alinhe proa '+((Math.round(berthHeading(s)*180/Math.PI)+360)%360)+'°.':'';if(k==='load')return s.moored?'':'Embarcação não amarrada.';if(['dp','unload','hose','transfer','finish'].includes(k))return !s.clearance[unit]&&!outsideZone(s,unit)?'VHF: zona de 500 m sem autorização. Retorne à área externa.':!s.driftReports[unit]&&!s.approachPlans[unit]?'VHF: teste de deriva pendente (fora dos 500 m).':(!s.clearance[unit]||!s.approachPlans[unit])?'VHF: confirme a ordem da plataforma fora dos 500 m.':!station(s,unit).inside?'Aproxime-se até '+dpRadius+' m do ponto de DP.':!station(s,unit).aligned?'Alinhe à proa designada '+String((Math.round(s.approachPlans[unit].h*180/Math.PI)+360)%360).padStart(3,'0')+'°'+'.':!stable(s)?'Ative DP e aguarde estabilidade.':k==='transfer'&&!s.hose?'Mangote desconectado.':'';return ''}
function migrate(saved){let s={...fresh(),...saved,guide:false,autoMode:'manual',pump:false,throttle:0,azMode:false,power:[0,0],thrusters:[0,0],thrusterActual:[0,0],u:0,w:0,yaw:0,groundVX:0,groundVZ:0,wakeTrail:[],navSeconds:saved.navSeconds??saved.seconds??0,liftActive:false,driftTest:null};if(saved.v===1){let unit=Object.entries(shortPorts).sort((a,b)=>Math.hypot(saved.x-a[1].x,saved.z-a[1].z)-Math.hypot(saved.x-b[1].x,saved.z-b[1].z))[0][0];if(saved.stage>=5&&unit!=='port'&&dist(saved,shortPorts[unit])<230){let dx=ports[unit].x-shortPorts[unit].x,dz=ports[unit].z-shortPorts[unit].z;s.x+=dx;s.z+=dz;s.dpX+=dx;s.dpZ+=dz;}s.clearance={a:saved.stage>=6,b:saved.stage>=9,c:false,d:false};s.zoneBreach={};s.v=2;}if(saved.v!==3){s.approachPlans={};s.driftReports={};for(let id of ['a','b','c','d']){let completed=id==='a'&&s.stage>=6||id==='b'&&s.stage>=9,inside=s.clearance[id]&&approachDistance(s,id)<500;if(completed||inside){s.approachPlans[id]=legacyPlan(s,id);s.clearance[id]=true;}else s.clearance[id]=false;}}s.v=3;
 if(!saved.geoVersion&&saved.stage<=4){
  if(saved.moored||saved.stage===3||saved.stage===4){s.x=port.x;s.z=port.z;s.h=dockHeading;s.moored=!!saved.moored;}
  else if(Math.hypot(saved.x-port.x,saved.z-port.z)<500){let p=dockLocal(65,80);s.x=p.x;s.z=p.z;s.h=dockHeading;}
  s.dp=false;s.contact=false;s.trafficContact=null;
 }if(!saved.worldVersion&&saved.v!==1&&saved.stage>=5){
  let nearest=Object.keys(oldPorts).sort((i,j)=>dist(saved,oldPorts[i])-dist(saved,oldPorts[j]))[0];
  let old=oldPorts[nearest],dest=ports[nearest],dx=0,dz=0;
  if(dist(saved,old)<30000){dx=dest.x-old.x;dz=dest.z-old.z;}
  else if(dist(saved,port)>30000){let ox=oldA.x-port.x,oz=oldA.z-port.z,f=clamp(((saved.x-port.x)*ox+(saved.z-port.z)*oz)/(ox*ox+oz*oz),0,1);dx=port.x+(a.x-port.x)*f-saved.x;dz=port.z+(a.z-port.z)*f-saved.z;s.dp=false;}
  s.x+=dx;s.z+=dz;s.dpX+=dx;s.dpZ+=dz;s.contact=false;s.trafficContact=null;s.trafficDelay={};
  for(let id of Object.keys(oldPorts)){let p=s.approachPlans[id];if(p){p.x+=ports[id].x-oldPorts[id].x;p.z+=ports[id].z-oldPorts[id].z}}
 }if(!saved.worldVersion||(!saved.plot?.routeVersion&&saved.plot?.points?.some(p=>p.id)))s.plot=null;s.worldVersion=2;
 s.geoVersion=1;
 if(!berthById(s.berthId))delete s.berthId;
 // Pre-inventory classic saves already underway retain their original manifest.
 if(!s.voyage&&!s.serviceOrder&&!s.bulk&&s.stage===4&&s.moored)s.bulk=parcel('diesel',s.berthId||'bport','b');
 // Reopen a save made in a former slip on the water side after the new cutouts.
 const old=dockFrame(s.x,s.z);
 if(!saved.harbourVersion&&old.x>-165&&old.x<26&&Math.abs(old.z)>152&&Math.abs(old.z)<497&&terrainDepth(s.x,s.z,s.h)>0){
  Object.assign(s,dockLocal(85,old.z),{h:dockHeading,dp:false,moored:false,grounded:false,contact:false});
 }
 s.harbourVersion=3;clearOldBerth(s);
 if(s.ballast&&s.ballast.phase!=='idle'){s.ballast.phase='idle';s.ballast.done=false}
 if(s.bulk&&s.bulk.stock>0&&!Number.isFinite(s.bulk.bb))s.bulk.bb=s.bulk.stock/2;
 for(const b of [s.stowage,s.voyage?.initial,s.voyage?.out,s.voyage?.back])alignOldCargo(b);
 if(![4.5,5,5.87].includes(s.draft))s.draft=5;
 if(![null,0,.6,1.2].includes(s.tideFixed))s.tideFixed=null;
 s.mooringOp=null;s.mooringLines=Array(4).fill(!!s.moored&&!dockCycle(s));
 if(!s.moored||dockCycle(s))delete s.boom;
 else if(!s.boom)installBoom(s,false,true);
 else {
  // In 0.9.30 the boom took 32 s. Preserve the deployed fraction on resume.
  const b=s.boom;
  if(['deploy','recover'].includes(b.phase))b.elapsed=clamp((b.elapsed||0)/(b.duration||32),0,1)*boomDuration;
  b.duration=boomDuration;
 }
 if(s.rotation&&!Number.isFinite(s.rotation.maintenance?.at))scheduleMaintenance(s);
 if(!s.thrusterAvailable.every(Boolean))s.dp=false;
 if(s.rotation?.contact||s.voyage?.index===20&&s.voyage.encounter){
  for(const k of ['u','w','yaw','throttle','rudder','groundVX','groundVZ'])if(Number.isFinite(saved[k]))s[k]=saved[k];
 }else repairLegacyTraffic(s);
 if(!saved.coastVersion){
  restoreCoast(s);
  // Older releases retained the previous platform's bag after departure.
  if(s.referenceDelivery&&(s.moored||s.voyage&&![10,11,12,13].includes(s.voyage.index)||
   s.serviceOrder&&s.serviceOrder.phase!=='work'||!s.serviceOrder&&!s.voyage&&![6,7,9,10,11,12].includes(s.stage)))s.referenceDelivery=null;
 }
 s.coastVersion=1;
 if(s.grounded&&keel(s)?.ukc>0){s.grounded=false;s.lowWater=false}
 s.dpDrive=null;
 if(s.dp){
  if(s.dpHandover){s.u=saved.u||0;s.w=saved.w||0;s.yaw=saved.yaw||0}
  dpForces(s,environmentalFlow(s));
 }
 return s}
function advance(s){if(s.stage===3&&!s.serviceOrder)s.bulk=parcel('diesel',s.berthId||'bport','b');let prev=current(s)[4];s.stage=Math.min(13,s.stage+1);let next=current(s)[4],end=s.plot?.points?.at(-1);if(prev!==next&&end?.id===(missionIds[prev]||prev))s.plot=null;s.xp+=15;return {ok:true,msg:'Etapa concluída · +15 XP'}}
// First lift on a confirmed approach. The reference bag is separate from
// the cargo manifest, so a cancelled lift simply leaves DP confirmation open.
function referenceBag(s){
 const st=current(s),unit=st[4];
 if(st[3]==='recoverBag'){
  const r=s.referenceDelivery;
  if(!station(s,unit)?.ready||s.grounded||s.rescue)return {ok:false,msg:'Estabilize em DP para receber o bag.'};
  return {ok:true,msg:'Receber referências',anim:{voyage:true,k:'references',item:r.item,i:-2,unit,load:true,side:r.side,crane:r.crane,total:1}};
 }
 if(s.referenceDelivery?.unit===unit)return null;
 if(st[3]!=='dp'||s.serviceOrder&&s.serviceOrder.phase!=='approach')return null;
 const why=reason(s);
 if(why)return {ok:false,msg:why};
 const plan=s.approachPlans[unit];
 const item={id:'ref-'+unit,type:'bag',reference:true,name:'RADius, RadaScan e prisma',unit,side:plan.unitSide,crane:plan.crane,
  x:plan.side==='BB'?-.4:.4,z:-8.5,w:1.35,l:1.35};
 return {ok:true,msg:'Guindaste da plataforma · buscar bag DP',anim:{
   voyage:true,k:'references',item,i:-2,unit,load:false,side:plan.unitSide,crane:plan.crane,total:1
 }};
}
function receiveReferences(s,anim){
 const request=referenceBag(s),job=request?.anim;
 if(!job||job.load!==anim.load||job.unit!==anim.unit||job.item.id!==anim.item?.id||job.crane!==anim.crane||job.side!==anim.side)
  return {ok:false,msg:request?.msg||'Confirme a posição antes de enviar o bag.'};
 if(job.load){
  s.referenceDelivery=null;
  s.referencesAboard={unit:job.unit,seconds:s.seconds};
  if(s.rotation)logEvent(s,missionIds[job.unit]+' · RadaScan e prisma a bordo');
  if(!s.voyage&&!s.serviceOrder&&s.stage===12){s.voyages++;s.xp+=100;advance(s)}
  if(s.serviceOrder&&s.bulk?.delivered){s.serviceOrder.phase='return';s.anchor='pronto';s.stage=2}
  handoverDP(s);
  return {ok:true,msg:'RadaScan e prisma a bordo · DP mantido.'};
 }
 delete s.referencesAboard;
 s.referenceDelivery={item:job.item,unit:job.unit,side:job.side,crane:job.crane,seconds:s.seconds};
 if(s.serviceOrder)s.serviceOrder.phase='work';
 else if(s.voyage)moveOn(s);
 else advance(s);
 if(s.rotation)logEvent(s,missionIds[job.unit]+' · bag de referências DP recebido');
 return {ok:true,msg:'Plataforma recebeu o bag DP · operação liberada.'};
}
function pendingLift(s){
 if(s.moored&&s.boom?.phase==='deploy')return {ok:false,msg:'Aguarde a instalação da barreira.'};
 if(s.rescue)return null;
 const order=referenceBag(s)||hoseJob(s)||liftOrder(s);
 if(order&&roughWeather(s))return {ok:false,msg:'Manobra suspensa · aguarde a melhora do tempo.'};
 return order;
}
function liftOrder(s){if(s.voyage)return voyageLift(s);let k=current(s)[3],unit=current(s)[4];if(!['load','unload'].includes(k))return null;let why=reason(s);if(why)return{ok:false,msg:why};let i=s.cargo.findIndex((v,j)=>k==='load'?v===0:v===1&&cargo[j][1]===unit);if(i<0)return null;return{ok:true,anim:{i,load:k==='load',unit,crane:s.approachPlans[unit]?.crane||'vante',side:s.approachPlans[unit]?.unitSide||'oeste'}}}
function completeLift(s,anim){if(s.moored&&s.boom?.phase==='deploy')return {ok:false,msg:'Barreira em instalação.'};if(roughWeather(s))return {ok:false,msg:'Operação suspensa pelo tempo.'};if(anim.k==='references')return receiveReferences(s,anim);if(anim.k==='hose')return finishHose(s,anim);if(s.voyage)return commitVoyageLift(s,anim);let p=pendingLift(s);if(!p?.ok||p.anim.i!==anim.i||p.anim.load!==anim.load||p.anim.unit!==anim.unit)return{ok:false,msg:p?.msg||'Ordem alterada.'};return action(s)}
// Four illustrative lines. The lines draw the vessel alongside the T2 fenders.
const lineNames=['Lançante de proa','Espringue de proa','Espringue de popa','Lançante de popa'];
// Shared by the steelwork, deck crew, lines and camera. Height is the turn on the bitt.
const lineStations=[[-4.68,6.35,27.7,-17,43],[-8.34,3.92,-10.5,-17,-19],[-8.34,3.92,-29,-17,-6],[-8.34,3.92,-45.1,-17,-59]];
function mooringStations(s){
 const b=berthById(s.berthId);
 if(b&&!b.legacy){
  const side=s.berthSide==='BE'?1:-1;
  return lineStations.map(([x,y,z],i)=>{
   const len=Math.min(51,b.length/2-2);
   const bollard=pierPoint(b,-1.55,-side*[len,-10,10,-len][i]);
   const p=dockFrame(bollard.x,bollard.z);
   return [side*Math.abs(x),y,z,p.x,p.z];
  });
 }
 let q=s.slipId&&slipById(s.slipId);
 if(q){let sign=q.side==='BB'?-1:1;return lineStations.map(([x,y,z,bx,bz],i)=>{let shoreX=q.back+5+[5,2,4,0][i]*12;return [Math.abs(x)*sign,y,z,shoreX,q.along+(q.side==='BB'?1:-1)*(q.width/2+3.2)]})}
 if(s.berthSide==='BE')return lineStations.map(([x,y,z,bx,bz])=>[-x,y,z,bx,-bz]);
 return lineStations;
}
function mooringLabel(s){let o=s.mooringOp;if(!o)return '';return (o.mode==='tie'?'Amarração':'Desamarração')+' · '+(o.index+1)+'/4 · '+lineNames[o.index]+(o.manual&&o.waiting?' · sua vez':' · tripulação em ação')}
// Harbour services share a single state with the boom, the launch and the
// departure interlock. Engine availability is independent of an ordered stop.
const boomDuration=48;
const portTimes={deploy:boomDuration,recover:boomDuration,starting:7,checking:10};
function installBoom(s,practice=false,already=false){
 s.boom={duration:boomDuration,phase:already?'secured':'deploy',elapsed:0,practice,traffic:null};
 if(!already){s.factor=1;logEvent(s,'Quatro cabos passados · bote lançando a barreira')}
}
function mainRunning(s,i){
 if(!s.engines[i])return false;
 if(!s.moored)return true;
 const b=s.boom;
 return !!b&&(['checking','blocked','cleared','running'].includes(b.phase)||
  b.phase==='starting'&&b.elapsed>=2+i*3);
}
function portFinished(s){
 if(!s.moored||s.mooringOp||s.hose||s.pump||s.liftActive||dockCycle(s))return false;
 if(s.rotation?.repair?.phase==='work')return true;
 if(s.serviceOrder)return s.serviceOrder.phase==='sail'||s.serviceOrder.phase==='return'&&!s.stowage.length;
 return s.boom?.practice||['vts','depart'].includes(current(s)[3]);
}
function boomFraction(s){
 if(!s.moored||dockCycle(s))return 0;
 const b=s.boom;
 if(!b||b.phase==='secured')return 1;
 const p=clamp((b.elapsed/portTimes.deploy-.07)/.86,0,1);
 return b.phase==='deploy'?p:b.phase==='recover'?1-p:0;
}
function portTask(s){
 if(!s.moored||s.mooringOp||s.rescue||s.balance?.loss||dockCycle(s))return null;
 const b=s.boom,phase=b?.phase||'secured',mac=berthById(s.berthId)?.kind==='imbetiba';
 const station=mac?'Imbetiba':'Açu VTS';
 const result=(title,button,desc,enabled=true)=>({phase,title,button,desc,enabled,station,
  progress:portTimes[phase]?clamp(b.elapsed/portTimes[phase],0,1):null});
 switch(phase){
  case 'deploy':return result('Bote passando a barreira','Aguarde','O porto está cercando o PSV para conter possíveis vazamentos.',false);
  case 'secured':return portFinished(s)?result('Operação encerrada','Chamar bote','O porto confirmou o fim do serviço. Solicite a retirada da barreira.'):null;
  case 'recover':return result('Recolhendo a barreira','Aguarde','Mantenha os motores parados até o bote ficar safo.',false);
  case 'stopped':return s.engines.every(Boolean)?result('Bote safo','Ligar motores','Chame a praça de máquinas e solicite a partida dos dois motores.'):
    result('Falha de motor','Máquinas','Verifique os motores principais antes da partida.');
  case 'starting':return result('Partida dos motores','Aguarde','A praça de máquinas está preparando a propulsão.',false);
  case 'running':return result('Motores prontos','Chamar porto','Consulte o tráfego com '+station+' e solicite a saída.');
  case 'checking':return result(station+' · tráfego','Aguarde','Aguardando autorização de saída. Mantenha os cabos passados.',false);
  case 'blocked':return result('Aguarde · '+b.traffic,'Consultar de novo','Aguarde amarrado e chame o porto novamente.');
  case 'cleared':return result('Saída autorizada','Desamarrar',station+' confirmou tráfego livre. Recolha os quatro cabos.');
  default:return null;
 }
}
function portConflict(s,contacts=nearbyTraffic(s,1600)){
 for(const t of contacts){
  if(t.secured)continue;
  const a=aisReport(s,t);
  if(a.range<180||a.tcpa!==null&&a.tcpa<=3&&a.cpa<220)return a.id;
 }
 return null;
}
function portCommand(s){
 const task=portTask(s);
 if(!task||!portFinished(s))return {ok:false,msg:'Aguarde o fim da operação no cais.'};
 if(!task.enabled)return {ok:false,msg:task.desc};
 if(!s.boom)installBoom(s,false,true);
 const b=s.boom;
 switch(b.phase){
  case 'secured':b.phase='recover';break;
  case 'stopped':
   if(!s.engines.every(Boolean))return {ok:false,msg:'Restabeleça os motores em Máquinas.'};
   b.phase='starting';break;
  case 'running':case 'blocked':
   if(!s.engines.every(Boolean))return {ok:false,msg:'Verifique os motores.'};
   b.phase='checking';b.traffic=null;break;
  default:return {ok:false,msg:task.desc};
 }
 b.elapsed=0;s.factor=1;logEvent(s,portTask(s).title);
 return {ok:true,msg:portTask(s).title};
}
function tickPort(s,dt){
 const b=s.boom;
 if(!s.moored||!b||s.mooringOp||dockCycle(s))return;
 if(!s.engines.every(Boolean)&&['starting','running','checking','blocked','cleared'].includes(b.phase)){
  b.phase='stopped';b.elapsed=0;return;
 }
 const duration=portTimes[b.phase];
 if(!duration)return;
 b.elapsed+=dt;
 if(b.elapsed<duration-1e-7)return;
 b.elapsed=0;s.factor=1;
 if(b.phase==='deploy'){b.phase='secured';logEvent(s,'Barreira de contenção instalada')}
 else if(b.phase==='recover'){
  b.phase=s.rotation?.repair?.phase==='work'?'yard':'stopped';logEvent(s,'Barreira recolhida · bote safo');
 }else if(b.phase==='starting'){b.phase='running';logEvent(s,'Motores principais em funcionamento')}
 else if(b.phase==='checking'){
  b.traffic=barClosed(s)?'Barra fechada pelo tempo':portConflict(s);
  b.phase=b.traffic?'blocked':'cleared';
  logEvent(s,b.traffic?'Saída pendente · '+b.traffic:'Porto · tráfego livre e saída autorizada');
  // Consume the original VTS step once, without moving a single line.
  if(!b.traffic&&s.voyage&&current(s)[3]==='vts')moveOn(s);
 }
}
function startMooring(s,mode,practice=false){
 if(mode==='release'&&s.moored){
  if(s.boom?.phase!=='cleared'||!portFinished(s))return {ok:false,msg:portTask(s)?.desc||'Aguarde o fim da operação e a autorização de saída.'};
  if(!s.engines.every(Boolean))return {ok:false,msg:'Verifique os motores antes de desamarrar.'};
  const traffic=barClosed(s)?'Barra fechada pelo tempo':portConflict(s);
  if(traffic){s.boom.phase='blocked';s.boom.traffic=traffic;return {ok:false,msg:'Saída suspensa · '+traffic}}
 }
 if(s.hose||s.liftActive)return {ok:false,msg:'Aguarde o guindaste e devolva o mangote antes de manobrar.'};
 if(s.grounded)return {ok:false,msg:propulsionBlock(s)};
 if(s.mooringOp)return {ok:false,msg:'Manobra de cabos em andamento.'};
 if(mode==='tie'&&dist(s,target(s))>mooringRange)return {ok:false,msg:'Aproxime-se a até 50 m do ponto de amarração.'};
 if(mode==='tie'&&!practice&&portCall(s)?.cleared===false)return {ok:false,msg:'Solicite a liberação de entrada por VHF.'};
 if(mode==='tie'){let why=s.berthId?berthCheck(s):s.slipId?slipAssessment(s):reason(s);if((!s.berthId&&!s.slipId&&current(s)[3]!=='dock')||why||s.moored)return {ok:false,msg:why||'Aproxime-se do cais.'}}
 else if(!s.moored)return {ok:false,msg:'Embarcação não amarrada.'};
 let lateral=s.thrusters.slice();stop(s);s.u=s.w=s.yaw=0;s.dp=false;s.groundVX=s.groundVZ=0;
 s.mooringLines=Array(4).fill(mode==='release');
 if(mode==='tie')delete s.portLog;
 s.mooringOp={mode,index:0,elapsed:0,waiting:s.role<=1,manual:s.role<=1,practice,x:s.x,z:s.z};if(mode==='tie'&&s.role>1)s.thrusters=lateral;
 return {ok:true,msg:s.role<=1?'Assuma o posto de amarração e execute cada cabo.':'Tripulação iniciou a manobra de cabos.'}
}
function mooringCommand(s){let o=s.mooringOp;if(!o?.manual||!o.waiting)return {ok:false,msg:'Aguarde a tripulação.'};o.waiting=false;o.elapsed=0;return {ok:true,msg:lineNames[o.index]+' · em movimento.'}}
function tickMooring(s,dt){let o=s.mooringOp;if(!o||o.waiting)return;o.elapsed+=dt;if(o.elapsed<3.5)return;
 s.mooringLines[o.index]=o.mode==='tie';o.index++;o.elapsed=0;
 if(o.index<4){o.waiting=o.manual;return;}
 s.moored=o.mode==='tie';s.mooringOp=null;zeroThrusters(s);
 if(s.moored)installBoom(s,o.practice);else delete s.boom;
 if(!s.moored){
  s.anchor=o.practice?'pronto':'peado';
  s.factor=1;
  if(dp(s)){
   // A hull held by the mooring lines starts stationary over the ground.
   s.u=-s.dpDrive.along;s.w=-s.dpDrive.cross;
   handoverDP(s);
  }
 }
 if(!s.moored&&s.serviceOrder?.phase==='return'){
  s.serviceOrder.phase='complete';s.xp+=50;delete s.berthId;delete s.berthSide;return;
 }
 if(!s.moored&&s.serviceOrder?.phase==='sail'){s.serviceOrder.phase='approach';s.stage=5;s.anchor='peado';delete s.berthId;delete s.berthSide;return}
 if(!o.practice&&!s.moored){delete s.berthId;delete s.berthSide}if(s.voyage){moveOn(s);return}if(o.practice){if(s.slipId||s.berthId){s.stage=13;s.slipComplete=s.moored}else s.stage=s.moored?3:2}else advance(s);
}
function action(s,choice){
 if(s.rescue)return {ok:rescueAction(s),msg:'Abandono'};
 const service=portTask(s);
 if(service){
  if(service.phase==='cleared')return startMooring(s,'release',!!s.boom.practice||!!s.serviceOrder);
  return portCommand(s);
 }
 if(['supplyIn','supplyOut'].includes(current(s)[3]))return bulkCommand(s);
 if(s.mooringOp)return mooringCommand(s);
 if(recoverReferences(s))return pendingLift(s);
 if(current(s)[3]==='dp'&&s.rotation?.resume&&s.referenceDelivery?.unit===s.voyage.unit){
  const why=reason(s);if(why)return {ok:false,msg:why};
  // The instruments stayed with the unit during the weather stand-off.
  const ref=s.referenceDelivery,plan=s.approachPlans[ref.unit];
  ref.side=ref.item.side=plan.unitSide;ref.crane=ref.item.crane=plan.crane;
  return moveOn(s);
 }
 if(current(s)[3]==='dp'&&(!s.serviceOrder||s.serviceOrder.phase==='approach'))return pendingLift(s);
 if(s.voyage)return voyageAction(s,choice);let why=reason(s),k=current(s)[3],unit=current(s)[4];if(why)return{ok:false,msg:why};if(k==='complete')return{ok:true,restart:true};if(k==='call')s.classicArrival=true;if(k==='dock')return startMooring(s,'tie');if(k==='depart'&&s.moored)return startMooring(s,'release');if(k==='depart'){handoverDP(s);s.anchor='peado'}if(k==='load'||k==='unload'){let i=s.cargo.findIndex((v,j)=>k==='load'?v===0:v===1&&cargo[j][1]===unit);if(i<0)return advance(s);s.cargo[i]=k==='load'?1:2;s.xp+=10;if(!s.cargo.some((v,j)=>k==='load'?v===0:v===1&&cargo[j][1]===unit))advance(s);return{ok:true,msg:cargo[i][0]+(k==='load'?' embarcado':' entregue')+' · +10 XP',anim:{i,load:k==='load',unit}}}if(k==='hose'||k==='finish'&&s.hose)return hoseJob(s)||{ok:false,msg:'Verifique o mangote.'};if(k==='transfer'&&s.volume<600){s.pump=!s.pump;return{ok:true,msg:s.pump?'Transferência iniciada.':'Transferência pausada.'}}if(k==='finish'){s.hose=false;handoverDP(s);s.voyages++;s.xp+=100}return advance(s)}
function zeroAz(s){s.azMode=false;s.power=[0,0];}
function cancelAuto(s){s.guide=false;s.autoMode='manual'}
function propulsionBlock(s,i=null){if(s.dp&&s.dpHandover)return 'DP mantendo posição · toque em Sair DP para assumir.';if(s.rescue)return "Abandono em andamento.";if(s.balance?.loss)return "Embarcação perdida.";if(s.grounded)return 'Encalhado · abra a sonda para recuperar o PSV.';if(s.mooringOp)return 'CABOS EM MANOBRA — aguarde a conclusão.';if(s.liftActive)return 'IÇAMENTO EM ANDAMENTO — aguarde ou cancele.';if(s.moored)return 'AMARRADO — conclua as cargas e desamarre.';if(s.anchor==='fundeado')return 'FUNDEADO — recolha o ferro.';if(s.hose)return 'MANGOTE CONECTADO — finalize a operação.';if(i!==null?!s.engines[i]:!s.engines.some(Boolean))return 'PROPULSOR INDISPONÍVEL — confira Máquinas.';return ''}
function thrusterBlock(s,i){if(s.dp&&s.dpHandover)return propulsionBlock(s);if(s.rescue)return "Abandono em andamento.";if(s.grounded||s.balance?.loss)return propulsionBlock(s);if(s.mooringOp?.mode==='tie'&&!s.mooringOp.manual)return s.thrusterAvailable[i]?'':'THRUSTER INDISPONÍVEL — confira Máquinas.';if(s.mooringOp||s.liftActive||s.moored||s.anchor==='fundeado'||s.hose)return propulsionBlock(s);return s.thrusterAvailable[i]?'':'THRUSTER INDISPONÍVEL — confira Máquinas.'}
function zeroThrusters(s){s.thrusters=[0,0];if(!s.dp)s.thrusterActual=[0,0];}
function setThruster(s,i,value){if(![0,1].includes(i))return false;let v=clamp(Number(value)||0,-100,100);if(v&&thrusterBlock(s,i))return false;s.thrusters[i]=v;if(v){cancelAuto(s);dropDP(s);cancelDrift(s,'Thruster acionado durante o teste.');}return true}
function thrusterFailure(s,i){if(![0,1].includes(i))return false;s.thrusterAvailable[i]=!s.thrusterAvailable[i];if(!s.thrusterAvailable[i]){s.thrusters[i]=s.thrusterActual[i]=0;dropDP(s);s.incidents++;}return true}
function stop(s){zeroAz(s);zeroThrusters(s);cancelAuto(s);s.throttle=0;s.pump=false;if(!s.hose)dropDP(s);}
function setThrottle(s,value){if(propulsionBlock(s))return false;zeroAz(s);s.throttle=clamp(Number(value)||0,-100,100);dropDP(s);return true;}
function bearing(s,t=target(s)){return (Math.atan2(t.x-s.x,t.z-s.z)*180/Math.PI+360)%360}
function headingHold(s,value){if(propulsionBlock(s)||!Number.isFinite(Number(value)))return false;if(s.azMode){const forward=s.power.reduce((sum,p,i)=>sum+(s.engines[i]?p*Math.cos(s.azimuth[i]*Math.PI/180):0),0)/2;s.throttle=Math.round(clamp(forward,-100,100));}zeroAz(s);zeroThrusters(s);dropDP(s);s.setHeading=((Number(value)%360)+360)%360;s.autoMode='heading';s.guide=true;return true;}
function setAz(s,i,angleValue,powerValue){if(![0,1].includes(i)||propulsionBlock(s,i))return false;let a=Number(angleValue)||0;s.azimuth[i]=((a+180)%360+360)%360-180;s.power[i]=clamp(Number(powerValue)||0,0,100);s.azMode=true;cancelAuto(s);dropDP(s);s.throttle=0;return true}
function bothAz(s,a,p=35){if(propulsionBlock(s))return false;let any=false;for(let i=0;i<2;i++)if(s.engines[i])any=setAz(s,i,a,p)||any;return any}
// Open sea reference points in knots and metres, interpolated for the game.
// A brief gust changes leeway before it has time to build up a sea.
const windHeights=[[0,.03],[4,.15],[9,.6],[13,1],[19,2],[24,3],[30,4],[37,5.5],[44,7],[50,9]];
function waveHeight(speed){
 for(let i=1;i<windHeights.length;i++){
  const [a,y]=windHeights[i-1],[b,z]=windHeights[i];
  if(speed<=b)return y+(z-y)*clamp((speed-a)/(b-a),0,1);
 }
 return 9;
}
function seaExposure(s){
 if(!localMap(s.x,s.z))return 1;
 // Fade past the moles instead of damping the whole coastal chart.
 const ramp=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const open=s.x< -10000?ramp((Math.hypot(s.x+77620,s.z+57435)-320)/1050):
  ramp((Math.hypot(s.x-700,s.z+320)-3180)/1850);
 return .085+.915*open;
}
// Synoptic changes follow the ship's calendar, including time spent waiting
// in DP. Short gusts and individual wave cycles stay on the motion clock.
function variableWind(hours){
 const cycle=(period,offset=0)=>Math.cos((hours-offset)*2*Math.PI/period);
 const front=Math.max(0,cycle(119,53))**4;
 return 13-6*cycle(83)-3*cycle(31)+2*cycle(21,5)+22*front;
}
function seaWeather(s){
 const t=s.navSeconds??s.seconds??0,hours=(s.seconds??t)/3600;
 const gust=.52*Math.sin(t/6.3)+.31*Math.sin(t/2.7)+.17*Math.sin(t/13.4);
 let mean=variableWind(hours),previous=variableWind(hours-2.5);
 const wet=clamp((mean-19+2*Math.sin(hours*.72))/17,0,1);
 let rain=wet*wet*(3-2*wet);
 switch(s.sky){
  case 'calmo':mean=previous=4;rain=0;break;
  case 'vento':mean=previous=30;rain=0;break;
  case 'chuva':mean=previous=22;rain=.65+.13*Math.sin(t/21);break;
  case 'temporal':mean=previous=43;rain=.94+.055*Math.sin(t/12);break;
  case 'manual':mean=previous=clamp(Number.isFinite(s.windKnots)?s.windKnots:30,0,50);rain=0;break;
 }
 const variable=!s.sky||s.sky==='variavel';
 const speed=clamp(mean*(1+(s.sky==='manual'?0:(variable?.045:.17)*gust)),0,50);
 const exposure=seaExposure(s),height=(.62*waveHeight(mean)+.38*waveHeight(previous))*exposure;
 const from=Number.isFinite(s.windFrom)?((s.windFrom%360)+360)%360:60;
 const heading=rad(from),cloud=clamp(.035+.58*mean/45+.54*rain,0,1);
 return {knots:Math.round(speed),wind:speed/50,mean,from,heading,exposure,height,
  sea:clamp(height/6,0,1),rain,cloud};
}
function environmentalFlow(s,weather=seaWeather(s)){
 const c=currentVector(s),cross=Math.sin(weather.heading-s.h);
 const drift=.00042*weather.knots**2*(.5+.5*cross*cross)*(.52+.48*weather.exposure);
 return {x:c.x-drift*Math.sin(weather.heading),z:c.z-drift*Math.cos(weather.heading)};
}
function waveResistance(s,weather,drive){
 const head=Math.cos(weather.heading-s.h)*(drive<0?-1:1);
 return clamp(weather.height*(.008+.020*Math.max(0,head)),0,.32);
}
// The same virtual tide drives water level and a reversing channel stream.
// Synthetic flood follows fairway points from sea towards the basin. This is
// an idealised standing tide, not a local tide table or a prediction.
const tideAngle=s=>2*Math.PI*((s.seconds||0)%44712)/44712;
function tidalStream(s,x=s.x,z=s.z){
 if(!localMap(x,z))return null;
 const mac=x< -10000;
 let dx=0,dz=0,sum=0,nearest=Infinity;
 for(let i=mac?0:3;i<(mac?3:5);i++){
  const f=fairways[i],width=f.width*.5+90;
  for(const e of f.edges){
   const d=lineDistance2(x,z,e)/(width*width);
   if(d>=9)continue;
   const k=(1-d/9)**2/(1+d)**2;
   const m=k*Math.sqrt(e.inv)*(i===2||i===4?.52:1);
   dx+=e.dx*m;dz+=e.dz*m;sum+=k;nearest=Math.min(d,nearest);
  }
 }
 if(!sum)return null;
 const u=clamp((Math.sqrt(nearest)-.8)/2.2,0,1),blend=1-u*u*(3-2*u);
 const phase=s.tideFixed==null?Math.sin(tideAngle(s)):0;
 const speed=phase*(s.rough?1.22:.58)*blend/sum;
 return {x:dx*speed,z:dz*speed,blend,phase};
}
function currentVector(s,x=s.x,z=s.z){
 if(s.dpExercise&&Number.isFinite(s.exerciseCurrent)){
  const h=rad(s.exerciseFrom||0),v=clamp(s.exerciseCurrent,0,3)/1.94384;
  return {x:-v*Math.sin(h),z:-v*Math.cos(h)};
 }
 const stream=tidalStream(s,x,z),a=(s.rough?1.1:.28)*(1-(stream?.blend||0));
 const phase=(s.navSeconds??s.seconds??0)/180;
 const sign=Math.abs(x)>50000?Math.cos(phase*.11+(x-b.x)/5000+Math.PI):1;
 return {x:(stream?.x||0)+a*sign*(.8+.25*Math.sin(phase)+.07*Math.sin(phase*43)),
  z:(stream?.z||0)+a*(.25+.40*Math.sin(phase*.73+1)+.06*Math.cos(phase*59))};
}
// u is already relative to water at the centre. Only the change in current
// across the hull belongs in the local rudder inflow. A uniform stream does
// not give a freely drifting ship steerage simply because SOG is nonzero.
function dropPoint(s){
 const a=Math.sin(s.h),c=Math.cos(s.h);
 return {x:s.x+6.65*c+30.1*a,z:s.z-6.65*a+30.1*c,origin:{x:s.x,z:s.z},age:0,rate:0};
}
// A fixed fluke and a moving hawse. Approximate horizontal scope for the game.
// First let the chain run out, then damp swing toward the resultant stream.
function swingAtAnchor(s,p,drift,poseAllowed){
 const w=s.anchorWatch||(s.anchorWatch=dropPoint(s));
 w.age+=p;
 const flow=Math.hypot(drift.x,drift.z);
 if(w.age<6||flow<.002)return;
 const load=Math.min(1,flow/.65);
 const error=angle(Math.atan2(-drift.x,-drift.z)-s.h);
 const rate=clamp(error*.025,-.017,.017)*Math.sqrt(load);
 w.rate+=(rate-w.rate)*(1-Math.exp(-p/9));
 const h=angle(s.h+w.rate*p),a=Math.sin(h),c=Math.cos(h);
 const reach=(localMap(w.x,w.z)?15:32)*Math.sqrt(load);
 const advance=1-Math.exp(-p/44);
 const x=w.x-6.65*c-30.1*a+(s.x+6.65*Math.cos(s.h)+30.1*Math.sin(s.h)-w.x)*(1-advance)+drift.x/flow*reach*advance;
 const z=w.z+6.65*a-30.1*c+(s.z-6.65*Math.sin(s.h)+30.1*Math.cos(s.h)-w.z)*(1-advance)+drift.z/flow*reach*advance;
 if(poseAllowed(x,z,h))Object.assign(s,{x,z,h,yaw:w.rate});
 else w.rate=0;
}
// Forward superstructure catches crosswind. A uniform current advects
// a free hull, shear acts separately, via hullFlow.
function windYaw(s,w){
 const beta=w.heading-s.h;
 return -.0065*Math.sin(beta)*Math.min(2,(w.knots/22)**2)*(.45+.55*w.exposure)/(1+(speed(s)/.7)**2);
}
function hullFlow(s){
 if(!localMap(s.x,s.z))return {inflow:s.u,swing:0};
 const a=Math.sin(s.h),c=Math.cos(s.h),mid=currentVector(s);
 const stern=currentVector(s,s.x-46*a,s.z-46*c),bow=currentVector(s,s.x+30*a,s.z+30*c);
 const along=(mid.x-stern.x)*a+(mid.z-stern.z)*c;
 const across=(bow.x-stern.x)*c-(bow.z-stern.z)*a;
 return {inflow:s.u+along,swing:clamp(.55*across/76,-.008,.008)};
}
function velocity(s,c=environmentalFlow(s)){if(s.grounded||s.mooringOp||s.moored)return{x:0,z:0};
 if(s.anchor==='fundeado')return{x:s.groundVX||0,z:s.groundVZ||0};
 return{x:Math.sin(s.h)*s.u+Math.cos(s.h)*s.w+c.x,z:Math.cos(s.h)*s.u-Math.sin(s.h)*s.w+c.z}}
// SOG/COG are measured from actual displacement, including a stopped or obstructed hull.
function groundVelocity(s){return Number.isFinite(s.groundVX)&&Number.isFinite(s.groundVZ)?{x:s.groundVX,z:s.groundVZ}:velocity(s)}
function groundSpeed(s){let v=groundVelocity(s);return Math.hypot(v.x,v.z)}
function course(s){let v=groundVelocity(s);return Math.hypot(v.x,v.z)<.08?null:(Math.atan2(v.x,v.z)*180/Math.PI+360)%360}
function bodyMotion(s){let v=groundVelocity(s);return {long:v.x*Math.sin(s.h)+v.z*Math.cos(s.h),side:v.x*Math.cos(s.h)-v.z*Math.sin(s.h)}}

// Signed overlap depth; zero means clear. A legacy save or a prior contact can
// be inside the approximate hull envelope. Motion that reduces that overlap
// must remain possible, while movement farther into the structure is rejected.
// The same published geographic polygons draw land and reject hull penetration.
const solidTerrain=coastShapes.map(shape=>{
 let p=shape.p,minX=Math.min(...p.map(q=>q[0])),maxX=Math.max(...p.map(q=>q[0])),minZ=Math.min(...p.map(q=>q[1])),maxZ=Math.max(...p.map(q=>q[1]));return{p,minX,maxX,minZ,maxZ}
});
function signedPolygon(x,z,p){let inside=false,d=Infinity;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[j],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;let t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);d=Math.min(d,(x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2);}return (inside?1:-1)*Math.sqrt(d);}
function terrainDepth(x,z,h=0){
 const local=atT1(x,z)||inMap(geo,x,z,53)||inMap(macae,x,z,53);
 if(!local&&!coastCoverage(x,z))return 0;
 if(!local&&!mainland(x,z)&&shoreDistance(x,z)>54)return 0;
 let depth=Math.max(quayDepth(x,z,h),harbourDepth(x,z,h));for(let q of solidTerrain){if(x<q.minX-53||x>q.maxX+53||z<q.minZ-53||z>q.maxZ+53)continue;
 if(q.p===coast.p&&!mainland(x,z)&&shoreDistance(x,z)>54)continue;
 let d=signedPolygon(x,z,q.p);if(d<-53)continue;if(d>53){depth=Math.max(depth,d);continue;}
 depth=Math.max(depth,d);let c=Math.cos(h),s=Math.sin(h);
 for(let i=0;i<playerHull.length;i++){let a=playerHull[i],b=playerHull[(i+1)%playerHull.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(let k=0;k<n;k++){let f=k/n,u=a[0]+(b[0]-a[0])*f,v=a[1]+(b[1]-a[1])*f;depth=Math.max(depth,signedPolygon(x+u*c+v*s,z-u*s+v*c,q.p));}}
 }return Math.max(0,depth)
}
function obstacleDepth(x,z,h=0){
 let depth=terrainDepth(x,z,h);
 if(localMap(x,z))for(let t of parkedVessels)depth=Math.max(depth,hullDepth({x,z,h},t));
 for(let t of allUnits){if(Math.abs(x-t.x)>135||Math.abs(z-t.z)>145)continue;let l=t.type==='fpso'?87:30;
  depth=Math.max(depth,polygonOverlap(footprint(playerHull,0,0,h),[[-22,-l],[22,-l],[22,l],[-22,l]].map(([a,b])=>[a+t.x-x,b+t.z-z])));
 }
 return Math.max(0,depth)
}
function obstacle(x,z,h=0){return obstacleDepth(x,z,h)>0}
// Reduced-order damage and roll model. All coefficients belong to the game,
// not to any particular vessel. Positive heel means starboard down.
// Position of each dividing door agrees with the walkable lower deck.
const holds=[
 [-45,-39,'Praça de leme',190],[-39,-32,'Stern thruster',230],
 [-32,-21,'Silos',345],[-21,-14,'Bombas',240],[-14,0,'MCP',505],
 [0,7.6,'Geradores',290],[7.6,16.8,'Acesso ao casario',280],[16.8,23.6,'Bow thruster',210]
];
function balanceState(s){
 return s.balance||(s.balance={water:holds.map(()=>0),breaches:[],heel:0,rate:0,trim:0,
  tons:0,free:0,sink:0,gm:1.3,moment:0,loss:'',elapsed:0,bilge:false});
}
function strike(s,speed,side,z,source){
 const b=balanceState(s),i=holds.findIndex(h=>z<h[1]),room=i<0?7:i;
 // Speed normal to the contact surface dominates the severity. Retain a
 // dent below the breach threshold. Areas and time scale are illustrative.
 const e=speed*speed,area=clamp((e-6.25)*.051,0,2.95);
 const hit={room,side,z,source,speed,area,patched:false};
 const prev=b.breaches.find(h=>h.room===room&&h.side===side);
 if(prev){hit.speed=Math.max(prev.speed,speed);hit.area=Math.min(3,area+(prev.patched?0:prev.area));b.breaches.splice(b.breaches.indexOf(prev),1)}
 b.breaches.push(hit);
 if(area){s.factor=1;stop(s)}
 return hit;
}
function damageControl(s){
 const b=s.balance;if(!b||b.loss||!b.breaches.length)return false;
 s.shutDoors=s.shutDoors||{};
 for(const h of b.breaches){
  for(const i of [h.room,h.room+1])if(i>0&&i<holds.length)s.shutDoors[holds[i][0]]=true;
  h.patched=true;
 }
 b.bilge=true;return true;
}
function stability(s,dt,w){
 if(!s.balance&&!s.stowage?.length&&!s.bulk?.stock&&!s.ballast?.levels.some(v=>v!==60)&&(s.stowage||!s.cargo.includes(1)))return;
 const b=balanceState(s);
 if(b.loss){
  b.elapsed+=dt;
  if(b.loss==='emborcamento'){
   const a=Math.min(Math.PI,Math.abs(b.heel)+dt*(.22+.45*Math.sin(Math.abs(b.heel))));
   b.heel=(Math.sign(b.heel)||1)*a;
  }
  const depth=bedAt(s.x,s.z,s.bankExercise);
  const floor=depth==null?30:Math.max(0,depth+tideAt(s)-s.draft);
  const sub=b.loss==='naufrágio'?.38+.056*b.elapsed:Math.max(0,b.elapsed-7)*.055;
  b.sink=Math.min(floor,b.sink+dt*sub);
  return;
 }
 const load=loadReport(s),cargo=load.dry,high=load.vertical;
 let moment=load.moment;
 for(const hit of b.breaches)if(!hit.patched&&hit.area){
  const i=hit.room,capacity=holds[i][3];
  const head=Math.max(0,3.5+b.sink+hit.side*3*Math.sin(b.heel)-3.1*b.water[i]/capacity);
  b.water[i]=Math.min(capacity,b.water[i]+dt*1.025*.64*hit.area*Math.sqrt(19.62*head));
 }
 // Exchange conserves mass, stops at a shut door and reverses with level.
 for(let i=1;i<holds.length;i++){
  if(s.shutDoors?.[holds[i][0]])continue;
  const l=b.water[i-1],r=b.water[i],a=holds[i-1][3],d=holds[i][3];
  const q=clamp((l/a-r/d)*dt*69,-Math.min(r,a-l),Math.min(l,d-r));
  b.water[i-1]-=q;b.water[i]+=q;
 }
 if(b.bilge){
  const total=b.water.reduce((a,v)=>a+v,0);
  if(total>0)for(let i=0;i<b.water.length;i++)b.water[i]*=Math.max(0,1-dt*5/total);
  else b.bilge=false;
 }
 let free=0,tons=0,trim=0;
 for(let i=0;i<holds.length;i++){
  const mass=b.water[i],f=mass/holds[i][3];
  tons+=mass;free+=.119*4*f*(1-f);trim+=mass*((holds[i][0]+holds[i][1])/2+8);
 }
 for(const h of b.breaches)moment+=h.side*Math.min(100,b.water[h.room])*1.35;
 free+=load.free;
 const mass=4150+cargo+load.bulk+tons,gm=Math.max(.08,1.30-high/mass-free-.00026*tons);
 const rel=w.heading-s.h,cross=Math.sin(rel),t=s.navSeconds;
 const gust=-cross*.067*(w.knots/43)**2*w.exposure;
 const sea=cross*w.height*(.51+.49*clamp(Math.abs(moment)/1050,0,1))*(.032*Math.sin(t*.69)+.017*Math.sin(t*.88+.8)+.01*Math.sin(t*1.25));
 const a=b.heel,limit=Math.max(.68,1.18-high/mass-.3*free-.00017*tons);
 const arm=gm*Math.sin(a)*(1-(a/limit)**2);
 const restoring=arm-moment/mass*Math.cos(a);
 const sheltered=s.moored||s.mooringOp||s.grounded;
 const accel=.44*((sheltered?0:gust+sea)-restoring)-.32*b.rate;
 b.rate+=accel*dt;b.heel+=b.rate*dt;
 if(sheltered){b.heel=clamp(b.heel,-.07,.07);b.rate*=Math.exp(-2*dt)}
 b.trim=clamp(load.pitch-trim/124000,-.205,.205);
 b.sink=(cargo+load.bulk+tons)/1110;
 Object.assign(b,{gm,free,tons,moment,cargo,bulk:load.bulk,mass,kg:load.kg});
 if(tons>1160||Math.abs(b.heel)>1.45){
  b.loss=tons>1160?'naufrágio':'emborcamento';b.elapsed=0;
  s.hose=false;stop(s);s.u=s.w=s.yaw=s.groundVX=s.groundVZ=0;s.factor=1;
  s.mooringOp=null;b.previousEngines=s.engines.slice();s.engines=[false,false];s.damage=100;s.incidents++;
 }
}
function arrangeTrial(s,side){
 if(!['carga','temporal'].includes(s.trial)||s.balance?.loss||!['BB','BE','centro'].includes(side))return false;
 s.arrangement=side;
 s.stowage=Array.from({length:6},(_,i)=>{
  const row=side==='centro'?(i%2?1:-1):side==='BE'?1:-1;
  return {id:'C'+(i+1),name:'Contêiner',type:'container',weight:30,w:2.79,l:6.5,
   x:row*(cargoRail.inner-1.395),z:-4-i*7.48,bay:2+i};
 });
 return true;
}

function recordStructureContact(s,vn,side,z){
 if(!s.contact){
 strike(s,vn,side,z,'estrutura');
 s.incidents++;s.collisionCount++;s.damage=Math.min(100,s.damage+clamp(Math.round(2+vn*vn*1.2),2,85));s.factor=1;}s.contact=true;dropDP(s);cancelAuto(s);}
// Hull footprints exactly match the upper hull silhouettes in both renderers.
// Separating-axis depth (positive = overlap); the broad phase avoids SAT at sea.
const playerHull=[[-7.85,vesselSpec.stern],[7.85,vesselSpec.stern],[8.75,-49.2],[9.145,-45.5],[9.145,13.5],[8.94,18],[7.1,25],[4.2,30.8],[1.4,33.4],[0,vesselSpec.bow],[-1.4,33.4],[-4.2,30.8],[-7.1,25],[-8.94,18],[-9.145,13.5],[-9.145,-45.5],[-8.75,-49.2]];
const trafficHull=[[-9,-35],[9,-35],[10,-20],[10,25],[5,37],[0,41],[-5,37],[-10,25],[-10,-20]];
function footprint(poly,x,z,h){let c=Math.cos(h),b=Math.sin(h);return poly.map(([u,v])=>[x+u*c+v*b,z-u*b+v*c])}
// Gameplay bathymetry. Only the nominal channel dimensions and isolated
// references in data/BATHYMETRY.md are sourced. Slopes and extents are synthetic.
const macPoint=(lat,lon)=>toLocal(-41-lon/60,-22-lat/60);
const papagaios=macPoint(22.99,45.53);
const shoals=[
 {...point(papagaios,.78,121,'Mula'),depth:1.3,r:165},
 {...point(papagaios,.57,97,'Moleques'),depth:0,r:136},
 {...point(papagaios,1.9,150,'Pescador'),depth:6.8,r:190}
];
const soundings=[
 {...macPoint(24.422,45.008),depth:10.3},
 {...macPoint(24.472,45.200),depth:11.6},
 {...macPoint(24.603,44.967),depth:13.3}
];
const trainingBank={x:-76530,z:-58480,depth:4.7,name:'Banco de treino'};
const practiceStart={x:trainingBank.x,z:trainingBank.z-215,h:0};
const fairways=[
 {name:'Canal Norte',depth:9,width:190,path:[macPoint(22.795,45.175),macPoint(22.85,45.60),{x:-77370,z:-57310}]},
 {name:'Canal Sul',depth:8,width:190,path:[macPoint(23.335,45.555),macPoint(23.15,45.75),{x:-77380,z:-57420}]},
 {name:'Imbetiba',depth:9,width:280,path:[{x:-77365,z:-57340},{x:-77620,z:-57435},{x:-77640,z:-57545}]},
 {name:'T2 · acesso',depth:14.5,width:300,path:[toLocal(-40-59.768/60,-21-50.672/60),toLocal(-41-1.059/60,-21-51.295/60)]},
 {name:'T2 · interno',depth:10,width:120,path:[{x:-105,z:1023},{x:-150,z:650},portPassage[0],{x:990,z:-1600},anchorage.interno]}
];
// The direct nominal line intersects one of the game breakwaters.
fairways[3].path.unshift(point(fairways[3].path[0],2.5,60,'Acesso'),portPassage[2]);
function segment(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 return {x:a.x,z:a.z,dx,dz,inv:1/(dx*dx+dz*dz||1)};
}
function lineDistance2(x,z,e){
 x-=e.x;z-=e.z;
 const t=clamp((x*e.dx+z*e.dz)*e.inv,0,1);
 return (x-t*e.dx)**2+(z-t*e.dz)**2;
}
for(const f of fairways)f.edges=f.path.slice(1).map((b,i)=>segment(f.path[i],b));
// Nearby shoreline segments only. The bins avoid scanning entire coastline
// polygons for every keel sample at each physics tick.
const shoreBins=new Map();
for(const shape of [coast,...macae.features.filter(f=>f.type==='island')]){
 const p=shape.p;
 for(let i=0;i<p.length;i++){
  const [x,z]=p[i],[X,Z]=p[(i+1)%p.length];
  if(shape===coast&&i>=p.length-3)continue;
  const e=segment({x,z},{x:X,z:Z});
  for(let a=Math.floor((Math.min(x,X)-430)/256);a<=Math.floor((Math.max(x,X)+430)/256);a++)
   for(let b=Math.floor((Math.min(z,Z)-430)/256);b<=Math.floor((Math.max(z,Z)+430)/256);b++){
    const id=a*10000+b;
    if(!shoreBins.has(id))shoreBins.set(id,[]);
    shoreBins.get(id).push(e);
   }
 }
}
function shoreDistance(x,z){
 const edges=shoreBins.get(Math.floor(x/256)*10000+Math.floor(z/256));
 let d=430**2;
 if(edges)for(const e of edges)d=Math.min(d,lineDistance2(x,z,e));
 return Math.sqrt(d);
}
function channelMargin(x,z,f){
 let d=Infinity;
 for(const e of f.edges)d=Math.min(d,lineDistance2(x,z,e));
 return Math.sqrt(d)-f.width/2;
}
// Inner faces of the breakwater, dredged basin and berth pockets. The
// natural shelf must not rise behind the ship when backing between piers.
// The solid coast, piers and breakwater still use independent collision tests.
const imbetibaBasin=[
 [-77960,-57560],[-77845,-57125],[-77645,-57055],[-77380,-57185],
 [-77285,-57370],[-77440,-57620],[-77543,-57824],[-77770,-57730]
];
// A synthetic nearshore slope tied to the actual shoreline, never to the
// cropped map boundary. Dredged channels and berth pockets retain priority.
function beachDepth(x,z){
 const d=shoreDistance(x,z);
 return d>=420?null:Math.min(13.6,1.05+.029*d);
}
function bedAt(x,z,exercise=false){
 // Local simulation of the dredged strips at the modelled working faces.
 for(const b of berths){
  if(b.legacy||Math.abs(x-b.wallX)>b.radius+110||Math.abs(z-b.wallZ)>b.radius+110)continue;
  const p=pierFrame(b,{x,z});
  if(p.x>=0&&p.x<85&&Math.abs(p.z)<b.length/2+120)return b.group==='T1'?17:b.group==='Macaé'?9:10;
 }
 if(x>-10000){
  if(!inMap(geo,x,z))return beachDepth(x,z);
  const outer=channelMargin(x,z,fairways[3]),inner=channelMargin(x,z,fairways[4]);
  // Model the dredged harbour separately from the exposed beach south of T2.
  if(outer<=0)return 14.5;
  if(inner<=0)return 10;
  if(x>2370&&z<1470){
   const beach=shoreDistance(x,z);
   return beach>=420?null:Math.min(14.5,1.2+.033*beach);
  }
  if(inner>640&&outer>1150)return beachDepth(x,z);
  const base=8.1+3.3*clamp((inner-outer+100)/200,0,1);
  return Math.max(base,14.5-outer*.029,10-inner*.02);
 }
 if(!inMap(macae,x,z)||(x+76600)**2+(z+57900)**2>4050**2)return beachDepth(x,z);
 if(x>=-77960&&x<=-77285&&z>=-57824&&z<=-57055&&signedPolygon(x,z,imbetibaBasin)>=0)return 9;
 const north=Math.min(channelMargin(x,z,fairways[0]),channelMargin(x,z,fairways[2]));
 const south=channelMargin(x,z,fairways[1]);
 let d;
 if(north<=0)d=9;
 else if(south<=0)d=8;
 else{
  const shelf=Math.min(13.6,1.05+shoreDistance(x,z)*.029);
  const f=Math.min(1,Math.min(north,south)/110);
  d=(north<south?9:8)*(1-f)+shelf*f;
 }
 for(const p of soundings){
  const d2=(x-p.x)**2+(z-p.z)**2;
  if(d2<150**2)d=p.depth+(d-p.depth)*d2/(150**2);
 }
 for(const p of shoals){
  const d2=(x-p.x)**2+(z-p.z)**2;
  if(d2<p.r*p.r)d=Math.min(d,p.depth+13*d2/(p.r*p.r));
 }
 if(exercise){
  const q=((x-trainingBank.x)/155)**2+((z-trainingBank.z)/128)**2;
  d=Math.min(d,trainingBank.depth+Math.max(0,q-.085)*9);
 }
 return d;
}
function tideAt(s){
 // Game tide, not a forecast. A fixed value is also available for comparisons.
 return s.tideFixed==null ? .6*(1-Math.cos(tideAngle(s))):s.tideFixed;
}
// Same longitudinal rise, bilge and propeller recesses for drawing and contact.
// Calculate offsets once so the physics only samples the seabed at run time.
function shellY(x,z,width){
 const curve=v=>{const a=clamp(v,0,1);return a*a*(3-2*a)};
 const a=Math.abs(x),f=clamp(a/width,0,1);
 const run=curve((-z-33.5)/12.45),tip=curve((-z-47.65)/3.08);
 const arch=Math.exp(-(((a-3.67)/2.22)**2)),skeg=1-curve((a-.28)/.88);
 const fore=curve((z-12)/20.3),mid=-5+3.8*fore**2;
 const aft=-2.38+1.36*arch-2.60*skeg;
 const base=(mid+(aft-mid)*run)*(1-.94*tip);
 const bilge=1-Math.sqrt(Math.max(0,1-Math.pow(f,5.5-fore*3)));
 return base+(.2-base)*bilge;
}
const keelPoints=[];
for(const z of [0,-47,-44,-39,-32,-24,-16,-8,8,14,16,18,20,23,26,29]){
 const half=z< -45?8.3:z<=13?8.23:z<17?8.1:z<24?8.1-(z-17)*.25:6.35-(z-24)*.48;
 for(const x of [0,-half*.7,half*.7])keelPoints.push([x,z,Math.max(0,5+shellY(x,z,half))]);
}
for(const x of [-3.67,3.67])keelPoints.push([x,-46.52,.14],[x,-48.52,.21]);
function keel(s,x=s.x,z=s.z,h=s.h){
 if(!atT1(x,z)&&!inMap(geo,x,z,54)&&!inMap(macae,x,z,54)&&!shoreBins.has(Math.floor(x/256)*10000+Math.floor(z/256)))return null;
 const c=Math.cos(h),a=Math.sin(h),tide=tideAt(s);
 let best=Infinity,bed=0,end=0,side=0,partial=false;
 for(const [port,forward,rise] of keelPoints){
  const d=bedAt(x+c*port+a*forward,z-a*port+c*forward,s.bankExercise);
  if(d==null){partial=true;continue}
  const clearance=d+rise+(forward+8)*(s.balance?.trim||0)-port*(s.balance?.heel||0);
  if(clearance<best){best=clearance;bed=d;end=forward;side=port}
 }
 if(best===Infinity)return null;
 const water=bed+tide,ukc=best+tide-actualDraft(s);
 return {bed,tide,water,ukc,partial,side,end,part:end>13?'proa':end<-28?'popa':'meia-nau'};
}
function bottomCheck(s){
 const k=keel(s);
 s.lowWater=!!k&&k.ukc<2;
 if(!k||k.ukc>(s.grounded&&s.tideFixed==null ? .1 : 0)){
  s.grounded=false;
  if(k&&!k.partial&&k.ukc>=1&&!s.contact&&!s.trafficContact&&!s.moored&&!s.mooringOp&&s.anchor!=='fundeado')
   s.lastDeep={x:s.x,z:s.z,h:s.h};
  return;
 }
 if(!s.grounded){
  s.groundings++;s.incidents++;s.damage=Math.min(100,s.damage+10);
  s.factor=1;s.grounded=true;
 }
 stop(s);s.dp=false;s.u=s.w=s.yaw=s.rudder=s.groundVX=s.groundVZ=0;
}
function depthSettings(s,draft,fixed){
 if(![4.5,5,5.87].includes(draft)||![null,0,.6,1.2].includes(fixed))return false;
 s.draft=draft;s.tideFixed=fixed;bottomCheck(s);return true;
}
// Explicit game reset to known clear water. Never relocate an attached vessel.
function recoverGrounding(s){
 if(!s.grounded||s.moored||s.hose||s.liftActive||s.mooringOp||s.anchor==='fundeado')return false;
 const traffic=nearbyTraffic(s,800);
 function valid(p){
  if(!p||!Number.isFinite(p.h)||!(dist(p,s)<=500))return false;
  const k=keel(s,p.x,p.z,p.h);
  if(!k||k.partial||k.ukc<.85||obstacle(p.x,p.z,p.h)||traffic.some(t=>hullDepth(p,t,12)>0))return false;
  return clearLeg(s,p,p.h);
 }
 let p=s.lastDeep;
 if(!valid(p)){
  p=null;
  for(let r=25;!p&&r<=500;r+=25)for(let i=0;i<16;i++){
   const h=s.h+Math.PI+i*Math.PI/8,q={x:s.x+r*Math.sin(h),z:s.z+r*Math.cos(h),h:s.h};
   if(valid(q)){p=q;break}
  }
 }
 if(!p)return false;
 stop(s);s.x=p.x;s.z=p.z;s.h=p.h;s.wakeTrail=[];s.grounded=s.contact=false;s.trafficContact=null;s.lastDeep=null;bottomCheck(s);
 return true;
}

function hullDepth(s,t,margin=0){
 if(Math.abs(t.x-s.x)>96+margin||Math.abs(t.z-s.z)>96+margin)return 0;
 // Use relative coordinates to keep projections numerically stable far offshore.
 return polygonOverlap(footprint(playerHull,0,0,s.h),footprint(trafficHull,t.x-s.x,t.z-s.z,t.h),margin);
}
function polygonOverlap(A,B,margin=0){let depth=Infinity;
 for(let P of [A,B])for(let i=0;i<P.length;i++){let a=P[i],b=P[(i+1)%P.length],nx=b[1]-a[1],nz=a[0]-b[0],n=Math.hypot(nx,nz);let amin=Infinity,amax=-Infinity,bmin=Infinity,bmax=-Infinity;
 for(let [x,z] of A){let d=(x*nx+z*nz)/n;amin=Math.min(amin,d);amax=Math.max(amax,d)}
 for(let [x,z] of B){let d=(x*nx+z*nz)/n;bmin=Math.min(bmin,d);bmax=Math.max(bmax,d)}
 let overlap=Math.min(amax-bmin,bmax-amin)+margin;if(overlap<=0)return 0;depth=Math.min(depth,overlap);}
 return depth;
}
function repairLegacyTraffic(s){let delays=s.trafficDelay||(s.trafficDelay={});for(let l of lanes){let t=lanePose(l,s.navSeconds??s.seconds,delays);if(hullDepth(s,t)<=1e-7)continue;let prior=delays[l.id]||0;for(let back=.5;back<=90;back+=.5){delays[l.id]=prior+back;if(hullDepth(s,lanePose(l,s.navSeconds??s.seconds,delays))<=1e-7)break}}}
function recordTrafficContact(s,hit){if(!s.trafficContact||s.trafficContact!==hit){s.incidents++;s.collisionCount++;s.damage=Math.min(100,s.damage+25);stop(s);s.factor=1;s.u=s.w=s.yaw=0;}s.trafficContact=hit;dropDP(s);cancelAuto(s);}
// DP holds the position and heading captured at engagement. The two stern
// azimuths share surge. Sway and yaw are split with both transverse tunnels.
// Keep automatic demand separate so taking manual control never inherits it.
// Conventional stern in hull coordinates. The two shafts have opposite hands.
// Dimensions are for this game model. RPM is an illustrative shaft indication.
const sternGear=Object.freeze({x:3.67,y:-3.17,z:-46.52,stock:-48.52,radius:1.475,clearance:.055,duct:1.69});
function updateShafts(s,dt){
 const vectored=s.dp||s.azMode,d=driveOutput(s);
 if(!s.shafts)s.shafts=[0,1].map(i=>({rpm:0,phase:i*.48,pitch:0}));
 for(let i=0;i<2;i++){
  const a=s.shafts[i];
  const engaged=s.engines[i]&&!s.moored&&!s.mooringOp&&s.anchor!=='fundeado'&&!s.grounded&&(!s.hose||s.dp);
  const demand=engaged?clamp((vectored?d.power[i]:s.throttle)/100,-1,1):0;
  const rpm=Math.abs(demand)>.0005?36+98*Math.sqrt(Math.abs(demand)):0;
  const old=a.rpm;
  a.rpm+=(rpm-old)*(1-Math.exp(-dt/(rpm>old?1.4:1.05)));
  if(!rpm&&a.rpm<.1)a.rpm=0;
  // On a controllable-pitch wheel an astern order changes blade angle,
  // not shaft direction. Integrate angle on the simulation clock, never on draw.
  a.pitch+=clamp(demand-a.pitch,-dt*.72,dt*.72);
  a.phase=(a.phase+(i?-1:1)*(old+a.rpm)*Math.PI*dt/60)%(Math.PI*2);
 }
}
// Low-speed station keeping. Forces are in kN and moments in kN m. These
// illustrative effective areas and bollard pulls are NOT vessel trial data.
const dpPlant=Object.freeze({main:255,bow:192,stern:138,armBow:29,armStern:28,armAz:38});
function dpLoads(s,w=seaWeather(s)){
 const c=Math.cos(s.h),a=Math.sin(s.h),v=currentVector(s),t=s.navSeconds||0;
 const wind=w.heading-s.h,sin=Math.sin(wind),cos=Math.cos(wind);
 const q=.5*1.225*(w.wind*50/1.94384)**2/1000;
 const aftArea=s.stowage?.length||s.cargo?.some(n=>n===1)?85:0;
 const wx=q*(685+aftArea)*sin,wz=q*(cos<0?295:232)*cos;
 const cl=v.x*a+v.z*c,ct=v.x*c-v.z*a;
 const wet=actualDraft(s)/5;
 const cx=-.5125*345*wet*ct*Math.abs(ct),cz=-.5125*60*wet*cl*Math.abs(cl);
 // Only low frequency drift loads enter the DP loop, not each passing crest.
 const sea=w.height*w.height;
 const swell=sea*(1+.16*Math.sin(t*.28)+.10*Math.sin(t*.157));
 const sx=1.23*swell*sin,sz=.83*swell*cos;
 const lateral=wx+cx+sx,surge=wz+cz+sz;
 const moment=(aftArea?3.5:5.1)*wx-1.25*cx+2.7*sx+sea*1.7*Math.sin(t*.21)*sin;
 return {surge,lateral,moment,wind:Math.hypot(wx,wz),current:Math.hypot(cx,cz),waves:Math.hypot(sx,sz)};
}
function allocateDP(s,flow){
 const P=dpPlant,L=dpLoads(s);
 const c=Math.cos(s.h),a=Math.sin(s.h),dx=s.dpX-s.x,dz=s.dpZ-s.z;
 const cross=flow.x*c-flow.z*a,along=flow.x*a+flow.z*c;
 const surge=L.surge+clamp(90*(dx*a+dz*c)-116*(s.u+along),-410,410);
 const lateral=L.lateral+clamp(96*(dx*c-dz*a)-95*(s.w+cross),-365,365);
 const feedback=clamp(42000*angle(s.dpH-s.h)-17500*s.yaw,-9000,9000);
 const moment=L.moment+feedback;
 // Balance force and moment at the bow, aft tunnel and azimuths. A pair
 // of opposing surge components can relieve a saturated forward tunnel.
 const aftArm=P.armStern*.36+P.armAz*.64;
 const split=clamp(.24*feedback/(2*sternGear.x),-P.main*.60,P.main*.60);
 const bowRequest=(moment-2*sternGear.x*split+aftArm*lateral)/(P.armBow+aftArm);
 const bow=clamp(bowRequest,-P.bow,P.bow);
 // Once the bow tunnel saturates, preserve heading with differential
 // main thrust. Extra unbalanced lateral demand must result in leeway.
 const requestedAft=lateral-bow;
 const yawReserve=2*sternGear.x*Math.min(P.main*.82,Math.max(0,P.main-Math.abs(surge)/2));
 const balanced=(P.armBow*bow-moment)/aftArm;
 const aft=clamp(requestedAft,balanced-yawReserve/aftArm,balanced+yawReserve/aftArm);
 const stern=clamp(.36*aft,-P.stern,P.stern);
 const side=(aft-stern)/2;
 const diff=clamp((moment-P.armBow*bow+P.armStern*stern+2*P.armAz*side)/(2*sternGear.x),-P.main*.82,P.main*.82);
 const power=[],azimuth=[];
 let peak=Math.max(Math.abs(bow)/P.bow,Math.abs(stern)/P.stern);
 for(let i=0;i<2;i++){
  const f=surge/2+(i?-diff:diff),request=Math.hypot(side,f)/P.main;
  peak=Math.max(peak,request);
  power.push(Math.min(100,request*100));
  azimuth.push(Math.atan2(side,f)*180/Math.PI);
 }
 const thrusters=[bow/P.bow,stern/P.stern];
 return {power,azimuth,thrusters,loads:L,along,cross,peak,limit:peak>=.999,
  load:Math.round(100*Math.min(1,peak))};
}
function dpForces(s,flow){
 const d=s.dpDrive=allocateDP(s,flow),P=dpPlant,L=d.loads;
 // A drift estimate does not predict the next wave group exactly.
 const sea=seaWeather(s),t=s.navSeconds||0,rel=sea.heading-s.h;
 const unsteady=sea.height**2*(.47*Math.sin(.44*t)+.36*Math.sin(.23*t+1.3));
 const extra=unsteady*Math.sin(rel);
 const x=[],z=[];
 for(let i=0;i<2;i++){
  const thrust=s.engines[i]?P.main*d.power[i]/100:0;
  x.push(thrust*Math.sin(rad(d.azimuth[i])));z.push(thrust*Math.cos(rad(d.azimuth[i])));
 }
 s.thrusterActual=d.thrusters.map((v,i)=>s.thrusterAvailable[i]?v:0);
 const bow=s.thrusterActual[0]*P.bow,stern=s.thrusterActual[1]*P.stern;
 const side=x[0]+x[1],surge=z[0]+z[1];
 const moment=(z[0]-z[1])*sternGear.x-P.armAz*side+P.armBow*bow-P.armStern*stern;
 // Convert residual load to velocity after saturation. Never clamp position.
 return {u:-d.along+(surge-L.surge-unsteady*Math.cos(rel))/178,w:-d.cross+(side+bow+stern-L.lateral-extra)/132,
  yaw:clamp((moment-L.moment-extra*2.2)/72000,-.12,.12)};
}
function driveOutput(s){return s.dp&&s.dpDrive?s.dpDrive:s}
// A change of task must not silently release a working station keeper.
// Keep the original setpoint until the operator switches out of DP.
function handoverDP(s){
 if(!s.dp){stop(s);return}
 s.factor=1;s.dpHandover=true;s.pump=false;
}
function dropDP(s){
 if(s.dp)s.factor=1;
 s.dpHandover=false;
 if(s.dp||s.dpDrive)s.thrusterActual=[0,0];
 s.dpDrive=null;s.dp=false;s.pump=false;
}
function propellerWash(s,i){
 if(!s.engines[i]||s.moored||s.anchor==='fundeado'||(s.hose&&!s.dp))return null;
 if(s.dp){
  if(!s.dpDrive)return null;
  const a=rad(s.dpDrive.azimuth[i]),p=s.dpDrive.power[i]/100;
  return p>.001?{x:-Math.sin(a),z:-Math.cos(a),p,dp:true}:null;
 }
 if(s.azMode){let a=s.azimuth[i]*Math.PI/180,p=s.power[i]/100;return p>.03?{x:-Math.sin(a),z:-Math.cos(a),p}:null}
 let p=Math.abs(s.throttle)/100;if(p<.03)return null;
 // Manual joystick is a bow-turn command, not a direct azimuth angle.
 // The stern wash heads toward the commanded turn; actual stern swings away.
 let r=s.rudder*Math.PI/180,sign=Math.sign(s.throttle);return {x:Math.sin(r),z:-Math.cos(r)*sign,p};
}
function recordWake(s){
 const trail=s.wakeTrail||(s.wakeTrail=[]),last=trail.at(-1);
 const sec=s.navSeconds;
 while(trail.length&&sec-trail[0].sec>=48)trail.shift();
 if(!last||sec-last.sec>=.42||Math.hypot(s.x-last.x,s.z-last.z)>1.9||Math.abs(angle(s.h-last.h))>.036){
  trail.push({x:s.x,z:s.z,h:s.h,u:s.u,sec,jets:[propellerWash(s,0),propellerWash(s,1)]});
  if(trail.length>192)trail.shift();
 }
}
function dp(s){if(s.grounded||s.mooringOp||s.moored||s.anchor==='fundeado'||!s.engines.every(Boolean)||!s.thrusterAvailable.every(Boolean))return false;if(s.dp){dropDP(s);zeroThrusters(s);return true}zeroAz(s);zeroThrusters(s);cancelAuto(s);s.factor=1;s.dpHandover=false;s.dp=true;s.dpX=s.x;s.dpZ=s.z;s.dpH=s.h;s.throttle=0;dpForces(s,environmentalFlow(s));return true}
function failure(s,i){s.engines[i]=!s.engines[i];if(!s.engines.every(Boolean)){dropDP(s);cancelAuto(s);s.power[i]=0;s.incidents++}}
const timeScales=[1,3,5,20,60,120,600,1200,1800];
function obstacleClearance({x,z},range){
 let nearest=Infinity;
 for(const q of solidTerrain){
  if(x<q.minX-range||x>q.maxX+range||z<q.minZ-range||z>q.maxZ+range)continue;
  nearest=Math.min(nearest,-signedPolygon(x,z,q.p));
 }
 return nearest;
}
// A waypoint, a breakwater and a final manoeuvre have different limits.
// In a port cluster the designated berth takes precedence over adjacent faces.
function proximityLimit(s){
 const eps=1e-7;
 let d=Infinity;
 for(const u of allUnits)d=Math.min(d,dist(s,u));
 if(d<=1000+eps)return 1;
 if(s.plot?.points)for(const point of s.plot.points)d=Math.min(d,dist(s,point));
 if(inMap(geo,s.x,s.z,4*NM)||inMap(macae,s.x,s.z,4*NM)){
  const assigned=berthById(s.berthId)||slipById(s.slipId);
  if(assigned&&dist(s,target(s))<=200+eps)return 1;
  if(!assigned&&dist(s,port)<=200+eps)return 1;
  for(const b of berths){
   const range=Math.hypot(s.x-b.wallX,s.z-b.wallZ);
   if(!assigned&&range<=200+eps)return 1;
   d=Math.min(d,range);
  }
  for(const z of Object.values(anchorage)){
   const range=z.p.length===1?dist(s,z):-signedPolygon(s.x,s.z,z.p);
   if(!assigned&&range<=200+eps)return 1;
   d=Math.min(d,range);
  }
  if(localMap(s.x,s.z))return 3;
  d=Math.min(d,dist(s,portEntry),obstacleClearance(s,3*NM));
 }else d=Math.min(d,alongCoast(s.x,s.z,3*NM));
 for(const t of nearbyTraffic(s,3*NM))d=Math.min(d,dist(s,t));
 if(d<=NM+eps)return 3;
 if(d<=2*NM+eps)return 5;
 return d<=3*NM+eps?20:1800;
}
function serviceClock(s){
 return !s.rescue&&!s.grounded&&!s.mooringOp&&!s.liftActive&&!(s.moored&&portTimes[s.boom?.phase])&&!s.contact&&!s.trafficContact&&
  (s.moored||s.anchor==='fundeado'||s.dp&&!s.balance?.loss);
}
function clockMaximum(s){
 if(s.moored&&portTimes[s.boom?.phase])return 1;
 if(serviceClock(s))return 1800;
 if(s.rescue||s.moored||s.mooringOp||s.liftActive||s.dp||s.grounded||s.trafficContact||s.contact)return 1;
 return 1800;
}
function clockLimit(s){
 if(clockMaximum(s)===1)return 1;
 return serviceClock(s)?1800:proximityLimit(s);
}
// A manual selection acknowledges the current distance band only. A closer
// approach or a new approach after leaving the band triggers another slowdown.
function selectTime(s,f){
 if(!timeScales.includes(f))return;
 s.factor=Math.min(f,clockMaximum(s));
 const band=clockLimit(s);
 if(s.factor>band)s.timeOverride=band;
 else delete s.timeOverride;
}
function approachFactor(s){
 const band=clockLimit(s);
 return s.timeOverride===band?clockMaximum(s):band;
}
function timeFactor(s,hold={},limit){
 let f=timeScales.includes(s.factor)?s.factor:1;
 if(f===1||s.rescue||s.lowWater||s.grounded||s.trafficContact||s.contact||s.mooringOp||s.liftActive||s.moored||s.dp||s.anchor==='fundeado')return 1;
 if(s.balance&&(s.balance.loss||s.balance.tons>1||Math.abs(s.balance.heel)>.14))return 1;
 if(s.rotation?.contact||s.voyage?.index===20||s.driftTest?.status==='running'||hold.left||hold.right||hold.bb||hold.be||s.thrusters.some(Boolean)||Math.abs(hold.jx||0)>.025)f=Math.min(f,5);
 return Math.min(f,limit??approachFactor(s));
}
function serviceFactor(s,hold={}){return serviceClock(s)&&timeScales.includes(s.factor)?s.factor:timeFactor(s,hold)}
function step(s,dt,hold={}){
 if(s.rotation?.repair?.phase==='cycle'){advanceDock(s,clamp(dt,0,.6));return}
 let remain=Math.max(0,Math.min(.6,dt));
 while(remain>1e-7){
  if(s.rotation)windWatch(s);
  // Latch reductions so passing a waypoint never restores the old speed.
  if(s.factor<=1)delete s.timeOverride;
  else{
   const band=clockLimit(s);
   if(s.timeOverride!==band||clockMaximum(s)===1||serviceClock(s)){
    delete s.timeOverride;s.factor=Math.min(s.factor,band);
   }
  }
  const f=timeFactor(s,hold,s.factor),p=Math.min(.5,remain*f);
  const service=serviceClock(s)&&timeScales.includes(s.factor)?s.factor*p/f:p;
  simulate(s,p,hold,service);
  if(s.portLog)barWatch(s);
  if(s.review)reviewWatch(s);
  if(s.rotation&&s.voyage?.index===19&&s.anchor==='fundeado'&&s.seconds>=s.rotation.until&&!s.rescue){
   s.factor=1;rotationMove(s);
   logEvent(s,'Apoio · carga pronta · confira a próxima ordem');
  }
  if(s.rotation)trafficWatch(s);
  if(s.balance)rescueStep(s,p);
  remain-=p/f;
 }
}
// Simplified conventional steering. Use longitudinal speed through the water,
// not SOG from current or sideways motion. The joystick commands bow direction.
// Propeller wash can give steerage before the hull starts making way.
function rudderAuthority(u,thrust){
 const way=clamp((Math.abs(u)-.08)/4,0,1);
 return way+(1-way)*Math.abs(thrust);
}
// Rate-limited steering gear followed by first-order Nomoto yaw response.
// Calibration for the game, not a measured steering trial of a specific PSV.
const steeringRate=4;
function steer(s,order,p){
 s.rudderOrder=clamp(order,-30,30);
 const maxStep=steeringRate*p;
 s.rudder+=clamp(s.rudderOrder-s.rudder,-maxStep,maxStep);
}
function simulate(s,sim,hold={},service=sim){
 if((s.balance?.loss||s.rescue)&&s.ballast?.phase&&s.ballast.phase!=='idle')ballastCommand(s,'stop');
 if(s.balance?.loss){s.navSeconds+=sim;s.seconds+=sim;stability(s,sim);return}
 if(s.rescue){s.navSeconds+=sim;s.seconds+=sim;stability(s,sim,seaWeather(s));return}
 const initialVelocity=velocity(s);
let startX=s.x,startZ=s.z,p=sim,weather=seaWeather(s),drift=environmentalFlow(s,weather),eng=s.engines.filter(Boolean).length/2;
const delays=s.trafficDelay||(s.trafficDelay={}),closeTraffic=nearbyTraffic(s,170);let trafficHit=null;
s.navSeconds+=sim;s.seconds+=service;s.sea+=service;
// Compare each attempted pose with the previous accepted one, so even an
// overlapping old save can escape, but neither hull can deepen contact.
function trafficBlocked(x,z,h){let candidate={x,z,h};for(let t of closeTraffic){let old=hullDepth(s,t),next=hullDepth(candidate,t);if(next>old+1e-7){trafficHit=t.id;return true}}return false}
function poseAllowed(x,z,h){return obstacleDepth(x,z,h)<=obstacleDepth(s.x,s.z,s.h)+1e-7&&!trafficBlocked(x,z,h)}
if(s.anchor!=='fundeado')s.anchorWatch=null;
if(s.grounded){stop(s);steer(s,0,p);s.u=s.w=s.yaw=0;}else if(s.mooringOp||s.moored||s.anchor==='fundeado'){steer(s,0,p);s.u=s.w=s.yaw=s.throttle=0;cancelAuto(s);s.dp=false;zeroAz(s);
 if(s.anchor==='fundeado'&&!s.moored&&!s.mooringOp)swingAtAnchor(s,p,drift,poseAllowed);
 if(s.mooringOp?.mode==='tie'&&s.berthId){
  const o=s.mooringOp,b=berthById(s.berthId),target=berthTarget(b.id,s.berthSide);
  const f=o.waiting?0:Math.min(1,p/Math.max(p,(4-o.index)*3.5-o.elapsed));
  const h=s.h+angle(target.h-s.h)*f;
  const q={x:s.x+(target.x-s.x)*f,z:s.z+(target.z-s.z)*f,h};
  const fix=Math.max(0,.03-pierGap(b,q));q.x+=fix*b.c;q.z-=fix*b.a;
  if(poseAllowed(q.x,q.z,h))Object.assign(s,q);
 }else if(s.mooringOp?.mode==='tie'&&!s.slipId){
  const o=s.mooringOp,pos=dockFrame(s.x,s.z),initial=dockFrame(o.x,o.z);
  const shortcut=(hold.be?1:0)-(hold.bb?1:0);
  s.thrusterActual=s.thrusters.map((v,i)=>!o.manual&&s.thrusterAvailable[i]?(shortcut||v/100):0);
  const push=(s.thrusterActual[0]+s.thrusterActual[1])*.23*(s.berthSide==='BE'?-1:1);
  // Haul in as lines are made fast. Waiting for a manual command freezes
  // the line animation. Never pull a corner through a fender while turning.
  const target=berthHeading(s),remaining=Math.max(p,(4-o.index)*3.5-o.elapsed);
  const fraction=o.waiting?0:Math.min(1,p/remaining);
  const h=angle(s.h+angle(target-s.h)*fraction);
  const final=quay.face+vesselSpec.beam/2+quay.strake+.01;
  const desired=Math.min(initial.x+.8,pos.x+(final-pos.x)*fraction+push*p*(1-fraction));
  const limit=pos.x-quayGap(s.x,s.z,h);
  const next=dockLocal(Math.max(limit+.0001,desired),pos.z);
  if(poseAllowed(next.x,next.z,h)){s.x=next.x;s.z=next.z;s.h=h}
 }else zeroThrusters(s);
}else{if(s.hose||s.liftActive||s.dp&&s.dpHandover){hold={};zeroThrusters(s);}let jx=clamp(Number(hold.jx)||0,-1,1),f=s.throttle/100,turn=clamp((hold.right?1:0)-(hold.left?1:0)+jx,-1,1),side=(hold.be?1:0)-(hold.bb?1:0);
if(Math.abs(turn)>.025){zeroAz(s);cancelAuto(s);dropDP(s);}if(side&&s.thrusterAvailable.some(Boolean)){cancelAuto(s);dropDP(s);}let lateralShortcut=side;
const flow=hullFlow(s),authority=rudderAuthority(flow.inflow,f*eng);
const response=1.1+authority*(4.4-1.45*clamp(Math.abs(s.u)/8.3,0,1));
if(s.guide&&eng){
 if(s.autoMode==='heading'){
  const err=angle(rad(s.setHeading)-s.h);
  // Start checking the swing before reaching the selected heading.
  turn=clamp((err-s.yaw*(response+3.2))/.32,-1,1);
 }else cancelAuto(s);
}
steer(s,s.dp||s.azMode?0:turn*30,p);
let desiredU=f*(f>=0?8.3:3.5)*eng,desiredW=0;
let desiredYaw=rad(3.6)*(s.rudder/30)*authority;
if(s.dp){
 const forces=dpForces(s,drift);
 desiredU=forces.u;desiredW=forces.w;desiredYaw=forces.yaw;
}else{
 if(s.azMode&&!s.guide){let thrust=s.power.map((v,i)=>s.engines[i]?v/100:0),z=thrust.map((v,i)=>v*Math.cos(s.azimuth[i]*Math.PI/180)),x=thrust.map((v,i)=>v*Math.sin(s.azimuth[i]*Math.PI/180));desiredU=(z[0]+z[1])*4.15;desiredW=(x[0]+x[1])*1.35;desiredYaw=(z[0]-z[1])*.19+(x[0]-x[1])*.10;}
 if(desiredU)desiredU*=1-waveResistance(s,weather,desiredU);
 // Game approximation: lateral force and opposite moments at bow/stern.
 // Both commands in the same direction add sway; opposite signs add yaw.
 // Tunnel thruster efficiency fades at longitudinal speed. Main propulsors remain independent.
 const eff=1/(1+(Math.abs(s.u)/2.8)**2);
 s.thrusterActual=s.thrusters.map((v,i)=>!s.guide&&!thrusterBlock(s,i)?(lateralShortcut?lateralShortcut:v/100)*eff:0);
 const [bow,stern]=s.thrusterActual;
 desiredW+=(bow+stern)*1.35;desiredYaw+=(bow-stern)*.14;
 }
desiredYaw+=flow.swing;
if(!s.dp&&!s.azMode&&!s.thrusterActual.some(Boolean)&&!f)desiredYaw+=windYaw(s,weather);
const direct=s.dp||s.azMode||s.thrusterActual.some(Boolean);
if(s.balance){

 const responseLoss=clamp(Math.max(0,Math.abs(s.balance.heel)-.28)*.68+Math.max(0,s.balance.water[4]/holds[4][3]-.55),0,.82);
 desiredYaw*=1-responseLoss;desiredU*=1-responseLoss;desiredW*=1-responseLoss;
}
s.yaw+=(desiredYaw-s.yaw)*(direct?Math.min(1,p*1.7):1-Math.exp(-p/response));
let priorDepth=obstacleDepth(s.x,s.z,s.h),nextHeading=angle(s.h+s.yaw*p),rotDepth=obstacleDepth(s.x,s.z,nextHeading),blocked=false;
// Don't rotate the hull deeper into solid geometry, but permit a freeing turn.
const turnRate=s.yaw;
let rotationHit=null;
if(rotDepth>priorDepth+1e-6){
 rotationHit=fenderTouch(s.x,s.z,nextHeading,rotDepth);
 blocked=!rotationHit;
 s.yaw=0;
}else if(trafficBlocked(s.x,s.z,nextHeading)){s.yaw=0;}else s.h=nextHeading;
const inertia=4150/(s.balance?.mass||4150);
s.u+=(desiredU-s.u)*Math.min(1,p*.36*inertia);s.w+=(desiredW-s.w)*Math.min(1,p*.8*inertia);
let v=velocity(s,drift),x=clamp(s.x+v.x*p,bounds.minX,bounds.maxX),z=clamp(s.z+v.z*p,bounds.minZ,bounds.maxZ);
let oldDepth=obstacleDepth(s.x,s.z,s.h),nextDepth=obstacleDepth(x,z,s.h),moveBlocked=false;
let landing=rotationHit;
if(poseAllowed(x,z,s.h)){s.x=x;s.z=z;}else{
 const f=nextDepth>oldDepth+1e-7&&fenderTouch(x,z,s.h,nextDepth);
 if(f&&poseAllowed(x+(nextDepth+.00001)*f.b.c,z-(nextDepth+.00001)*f.b.a,s.h)){
  // Retain the parallel motion and remove only the penetration.
  s.x=x+(nextDepth+.00001)*f.b.c;s.z=z-(nextDepth+.00001)*f.b.a;
  if(!landing||landingSpeed(f,v,turnRate)>landingSpeed(landing,v,turnRate))landing=f;
  moveBlocked=true;
 }else{
  landing=null;
  if(nextDepth>oldDepth+1e-7)blocked=true;
  if(poseAllowed(x,s.z,s.h)){s.x=x;}else moveBlocked=true;
  if(poseAllowed(s.x,z,s.h)){s.z=z;}else moveBlocked=true;
 }
 if(moveBlocked){let actualX=(s.x-startX)/p-drift.x,actualZ=(s.z-startZ)/p-drift.z;s.u=actualX*Math.sin(s.h)+actualZ*Math.cos(s.h);s.w=actualX*Math.cos(s.h)-actualZ*Math.sin(s.h);}
}
if(landing&&!blocked&&!obstacle(s.x,s.z,s.h)){
 const speed=landingSpeed(landing,v,turnRate);
 if(speed>fenderLimit){
  const [u,z]=landing.corner;
  recordStructureContact(s,speed,Math.sign(u),landing===rotationHit||Math.abs(Math.sin(nextHeading-landing.b.h))>.025?z:-8);
 }else s.contact=false;
}else if(blocked||obstacle(s.x,s.z,s.h)){
 const vx=v.x,vz=v.z,forward=vx*Math.sin(s.h)+vz*Math.cos(s.h),side=vx*Math.cos(s.h)-vz*Math.sin(s.h);
 const approach=Math.min(Math.hypot(vx,vz),Math.max(0,obstacleDepth(x+vx*.05,z+vz*.05,s.h)-nextDepth)/.05);
 const end=Math.abs(forward)>Math.abs(side)*1.6;
 recordStructureContact(s,Math.max(approach,(rotDepth-priorDepth)/p),end?0:Math.sign(side),end?(forward>0?29:-46):-8);
}
else if(s.contact){
 const gap=quayGap(s.x,s.z,s.h);
 if(gap<.08&&Math.abs(dockFrame(s.x,s.z).z)<80){if(speed(s)<.35)s.contact=false}
 else if(!obstacleDepth(s.x+v.x*.5,s.z+v.z*.5,s.h))s.contact=false;
}
}
s.groundVX=(s.x-startX)/p;s.groundVZ=(s.z-startZ)/p;bottomCheck(s);s.runMetres=(Number(s.runMetres)||0)+Math.hypot(s.x-startX,s.z-startZ);
s.heldShips=null;
for(let t of closeTraffic){let l=lanes.find(l=>l.id===t.id),next=t.secured?t:l?lanePose(l,s.navSeconds??s.seconds,delays):t.transit?transitContact(s):encounterPose(s,t.exercise),before=hullDepth(s,t),after=hullDepth(s,next);
 // Hold the other vessel after impact until there is a gap; otherwise
 // an approaching NPC could keep chasing a reversing player or trigger
 // repeated damage for the same continuous contact.
 let holding=s.trafficContact===t.id&&hullDepth(s,t,48)>0;
 // Secondary reservation for an authorized operating PSV. An NPC waits
 // before contact instead of triggering an artificial collision/penalty.
 let reserved=Object.keys(s.clearance).some(id=>s.clearance[id]&&s.approachPlans[id]&&approachDistance(s,id)<approachRadius);
 if(reserved&&hullDepth(s,next,100)>0&&dist(s,next)<=dist(s,t)+.01&&before<1e-7){(s.heldShips??=[]).push(t.id);delays[t.id]=(delays[t.id]||0)+sim;continue;}

 if(holding||after>before+1e-7){(s.heldShips??=[]).push(t.id);delays[t.id]=(delays[t.id]||0)+sim;trafficHit=t.id;}
 else if(after>1e-7)trafficHit=t.id;
 if(before>1e-7&&!trafficHit)trafficHit=t.id;
}
if(trafficHit){
 if(s.trafficContact!==trafficHit){
  const t=closeTraffic.find(v=>v.id===trafficHit);
  if(t){
   const dx=t.x-s.x,dz=t.z-s.z,lat=dx*Math.cos(s.h)-dz*Math.sin(s.h),lon=dx*Math.sin(s.h)+dz*Math.cos(s.h);
   const closure=((initialVelocity.x-Math.sin(t.h)*t.speed)*dx+(initialVelocity.z-Math.cos(t.h)*t.speed)*dz)/Math.max(1,Math.hypot(dx,dz));
   strike(s,Math.max(0,closure||0),Math.abs(lat)<10?0:Math.sign(lat),clamp(lon,-46,29),'tráfego');
  }
 }
 recordTrafficContact(s,trafficHit);
}else s.trafficContact=null;
tickBallast(s,service);
if(s.pump&&s.bulk)pumpParcel(s,service,!s.bulk.received,s.voyage||s.serviceOrder?s.bulk.rate:s.rate);
stability(s,p,weather);
if(s.balance?.loss&&s.ballast)ballastCommand(s,'stop');
if(s.balance?.loss)return;
if(s.voyage?.encounter&&s.voyage.index===20)scoreEncounter(s);
tickPort(s,sim);tickMooring(s,sim);updateShafts(s,sim);recordWake(s);tickDrift(s,sim,hold);
for(let id of Object.keys(missionIds)){let inside=!outsideZone(s,id);if(inside&&!s.clearance[id]&&!s.zoneBreach[id]){s.zoneBreach[id]=true;s.incidents++;}if(!inside)s.zoneBreach[id]=false;}
if(s.bulk?.received&&s.hose&&(s.rotation||s.serviceOrder)&&!bulkReady(s,false)){s.hose=s.pump=false}
if(s.pump&&!s.bulk){if(!stable(s)||dist(s,workPoint(s,'b'))>13||!s.hose)s.pump=false;else{s.volume=Math.min(600,s.volume+s.rate*service/3600);if(s.volume>=600)s.pump=false}}
if(s.task&&s.task.name!==roles[1][2]&&s.task.name!==roles[1][4]&&!s.task.ready&&!jobSuspended(s)){s.task.progress=Math.min(1,s.task.progress+service/90);s.task.ready=s.task.progress>=1}}
const exteriorJobs=new Set([roles[0][2],...roles[1].slice(2),roles[2][3],roles[2][4]]);
function jobSuspended(s,name=s.task?.name){return exteriorJobs.has(name)&&roughWeather(s)}
function task(s,i){
 const name=roles[s.role][i+2];
 if(s.task||!name||jobSuspended(s,name))return false;
 s.task={name,progress:0,ready:false};return true;
}
function finishTask(s){if(!s.task?.ready)return false;s.xp+=25;s.tasks++;s.task=null;return true}
return{logEvent,landingOptions,landItem,loadReport,actualDraft,ballastState,ballastOrder,ballastCommand,tankPlan,tankPair,setCargoLine,hourRange,hourCall,submitCheck,driftPlan,recoverReferences,selectTime,clockMaximum,barClosed,coast,coastCoverage,coastShapes,mainland,chartLand,chartRelief,alongCoast,boomDuration,installBoom,boomFraction,portTask,portCommand,portConflict,mainRunning,hoseFitting,hoseJob,referenceBag,handoverDP,oceanDepth,entryChecks,portCall,hailPort,entryBlock,aisReport,aisTargets,clockLimit,jumpTarget,radioRange,radioInRange,mooringRange,dockCycle,maintenanceDue,shipDate,berthReading,parcel,seaJump,supportDue,newRotation,rotationTime,rotationLength,seaDay,requestRepair,transitContact,abandon,rescueAction,atlas,berths,berthById,berthTarget,berthStart,pierPoint,pierFrame,pierGap,berthCheck,launches,harbourDepth,jobSuspended,roughWeather,approachWatch,approachReports,crewRoutine,holds,arrangeTrial,damageControl,quay,quayGap,quayDepth,dockFrame,shellY,sternGear,dpLoads,dpPlant,seaWeather,environmentalFlow,tidalStream,hullFlow,crewSize,crewExchange,roster,dutyWatch,shipMinutes,station,dpRadius,driveOutput,bedAt,tideAt,keel,depthSettings,recoverGrounding,trainingBank,practiceStart,shoals,soundings,fairways,signedPolygon,propellerWash,deckCrane,bagLanding,chapters,newVoyage,setAnchor,anchorBlock,macae,mapAt,anchorage,inZone,vesselSpec,stowTypes,serviceKinds,packStowage,generateService,slips,slipById,slipStart,slipAssessment,parkedVessels,berthHeading,mooringStations,allUnits,missionIds,transitCorridors,trafficReserve,navDestination,plotPassage,clearLeg,approachRadius,outsideZone,missionOffshore,operationalUnit,displayUnit,workMarker,isFPSO,lineNames,lineStations,mooringLabel,startMooring,mooringCommand,NM,geo,localMap,toGeo,toLocal,dockHeading,dockDegrees,dockLocal,portEntry,terrainDepth,ports,bounds,unitCenter,worldOffset,trafficAt,nearbyTraffic,hullDepth,playerHull,trafficHull,timeScales,approachDistance,authorize,workPoint,driftConditions,startDrift,cancelDrift,reportDrift,serviceFactor,timeFactor,pendingLift,completeLift,migrate,cargo,roles,stages,fresh,current,target,dist,speed,stable,reason,action,dp,failure,step,task,finishTask,clamp,angle,setAz,zeroAz,setThrottle,stop,thrusterBlock,setThruster,zeroThrusters,thrusterFailure,bearing,headingHold,bothAz,propulsionBlock,currentVector,groundSpeed,groundVelocity,bodyMotion,course,cancelAuto};})();if(typeof module!=='undefined')module.exports=Offshore;

