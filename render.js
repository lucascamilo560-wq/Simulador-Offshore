/* Original WebGL models and rendering. No external dependencies. */
'use strict';
const V={sub:(a,b)=>a.map((v,i)=>v-b[i]),add:(a,b)=>a.map((v,i)=>v+b[i]),mul:(a,s)=>a.map(v=>v*s),dot:(a,b)=>a.reduce((t,v,i)=>t+v*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>a.map(v=>v/(Math.hypot(...a)||1))};
let viewHalfTan=Math.tan(40*Math.PI/180);
const M={pose:(x=0,y=0,z=0,a=0)=>[Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,x,y,z,1],mul:(a,b)=>{let o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];return o},look:(e,t,vertical=[0,1,0])=>{let z=V.norm(V.sub(e,t)),x=V.norm(V.cross(vertical,z)),y=V.cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1]},persp:(a,n=.25,f=16000)=>{let q=1/viewHalfTan;return[-q/a,0,0,0,0,q,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}};
const col=c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];
class Geo{constructor(){this.d=[]}tri(a,b,c,k){let n=V.norm(V.cross(V.sub(b,a),V.sub(c,a))),co=col(k);for(let p of[a,b,c])this.d.push(...p,...n,...co);return this}quad(a,b,c,d,k){return this.tri(a,b,c,k).tri(a,c,d,k)}box(x,y,z,w,h,d,k){let p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(a=>[x+a[0]*w/2,y+a[1]*h/2,z+a[2]*d/2]);for(let f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])this.quad(...f.map(i=>p[i]),k);return this}beam(a,b,r,k,n=7){let v=V.norm(V.sub(b,a)),u=V.norm(V.cross(v,Math.abs(v[1])>.9?[1,0,0]:[0,1,0])),w=V.cross(v,u),ring=(p,i)=>V.add(p,V.add(V.mul(u,Math.cos(i*Math.PI*2/n)*r),V.mul(w,Math.sin(i*Math.PI*2/n)*r)));for(let i=0;i<n;i++){let p=ring(a,i),q=ring(a,i+1),s=ring(b,i),t=ring(b,i+1);this.quad(p,s,t,q,k).tri(a,p,q,k).tri(b,t,s,k)}return this}cyl(x,y,z,r,h,k,n=12){return this.beam([x,y-h/2,z],[x,y+h/2,z],r,k,n)}ring(x,y,z,r,t,k){for(let i=0;i<20;i++){let a=i*Math.PI/10,b=(i+1)*Math.PI/10;this.beam([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],t,k,4)}return this}poly(p,y,k){for(let i=1;i<p.length-1;i++)this.tri([p[0][0],y,p[0][1]],[p[i+1][0],y,p[i+1][1]],[p[i][0],y,p[i][1]],k);return this}append(b,x=0,y=0,z=0){for(let i=0;i<b.d.length;i+=9)this.d.push(b.d[i]+x,b.d[i+1]+y,b.d[i+2]+z,...b.d.slice(i+3,i+9));return this}}
function oval(g,x,y,z,rx,ry,rz,k,steps=10,rows=6,transform=null){
 let P=(a,b)=>{let p=[x+rx*Math.cos(a)*Math.cos(b),y+ry*Math.sin(a),z+rz*Math.cos(a)*Math.sin(b)];return transform?transform(...p):p};
 for(let j=0;j<rows;j++){let a=-Math.PI/2+j*Math.PI/rows,b=a+Math.PI/rows;for(let i=0;i<steps;i++){let u=i*2*Math.PI/steps,v=(i+1)*2*Math.PI/steps;g.quad(P(a,u),P(b,u),P(b,v),P(a,v),k)}}return g;
}
function tint(k,f){let c=col(k).map(x=>Math.round(Math.max(0,Math.min(1,x*f))*255).toString(16).padStart(2,'0'));return '#'+c.join('')}
function seed(n){return ((Math.sin(n*127.1+78.233)*43758.5453)%1+1)%1}
const C={orange:'#cf5029',rust:'#8d4330',white:'#e6e6dc',dark:'#22343c',yellow:'#ddbb43',steel:'#71868a',deck:'#89795f',green:'#34745e',black:'#192328'};
function rail(g,x,y,z,l,axis='z',c=C.yellow,r=.06){let a=axis==='z'?[x,y,z-l/2]:[x-l/2,y,z],b=axis==='z'?[x,y,z+l/2]:[x+l/2,y,z];let n=Math.ceil(l/2.7);for(let h of [0,.55])for(let j=0;j<n;j++)g.beam(V.add(interpolate(a,b,j/n),[0,h,0]),V.add(interpolate(a,b,(j+1)/n),[0,h,0]),r,c,5);for(let i=0;i<=n;i++){let p=V.add(a,V.mul(V.sub(b,a),i/n));g.beam(V.add(p,[0,-.55,0]),V.add(p,[0,.55,0]),r,c,5)}}
// Loft the submerged shell from the existing waterline. The afterbody rises
// over each screw, with a narrow centre skeg between the two slipstreams.
const gear=Offshore.sternGear;
function waterEdge(p){
 const [x,z]=p;
 return [x*(z< -45?.975:.90),.20,z< -45?z:z*.95];
}
const shellY=Offshore.shellY;
// The terrain stays fixed in world coordinates. Sample the same chart and tide
// as the grounding solver. An uncharted backdrop never supplies a sounder value.
function bedLevel(s,x,z){
 const bed=Offshore.bedAt(x,z,s.bankExercise);
 return -(bed??23)-Offshore.tideAt(s);
}
function bottomPatch(r,s,eye){
 const x=Math.round(eye[0]/24)*24,z=Math.round(eye[2]/24)*24;
 const key=[x,z,!!s.bankExercise].join('/');
 const old=r.seabed;
 if(old?.key===key)return old;
 const g=new Geo(),row=[],n=32,h=2.25;
 g.floor=true;
 for(let j=-n;j<=n;j++){
  let prev;
  for(let i=-n;i<=n;i++){
   const a=i*h,b=j*h,X=a+x,Z=b+z;
   const d=Offshore.bedAt(X,Z,s.bankExercise);
   const p=[a,-(d??23),b],last=row[i+n];
   if(i>-n&&j>-n){
    const f=.94+.045*Math.sin(.51*X+.39*Z)+.04*Math.cos(.74*Z)+.04*seed(X+Z*13);
    const k=tint(d==null?'#507777':d<6?'#dac394':'#b2a77e',f);
    g.quad(prev,row[i+n-1],p,last,k);
    if(seed(X*7+Z*177)>.945){
     const l=.045+seed(Z-X*31)*.21;
     g.box(a,p[1]+.012,b,l,l*.52,l*.75,seed(X*Z)>.5?'#918465':'#dfd7ae');
    }
   }
   prev=last;row[i+n]=p;
  }
 }
 if(old?.gpu)r.g.deleteBuffer(old.gpu.buf);
 return r.seabed={key,x,z,geo:g};
}
function seabedCamera(s,eye){
 const floor=bedLevel(s,eye[0],eye[2]);
 eye[1]=Math.min(-.35,Math.max(floor+.64,eye[1]));
}
const hawse=[5.54,2.02,29.1],anchorSpan=8.6;
function anchorPose(s,age,motion){
 const source=motion.point(...hawse);
 const a=Math.sin(s.h),c=Math.cos(s.h),w=s.anchor==='fundeado'?s.anchorWatch:null;
 const x=w?.x??(s.x+6.65*c+30.1*a),z=w?.z??(s.z-6.65*a+30.1*c);
 const bed=bedLevel(s,x,z),fall=Offshore.clamp((age-1.45)/4.45,0,1);
 const phase=fall**1.52,settle=smooth((age-5.9)/1.65);
 const crown=[source[0]+(x-source[0])*phase,source[1]-1.09+(bed+.21-source[1]+1.09)*phase,source[2]+(z-source[2])*phase];
 const theta=1.09*settle;
 const head=[crown[0]+a*Math.sin(theta)*1.26,crown[1]+Math.cos(theta)*1.26,crown[2]+c*Math.sin(theta)*1.26];
 return {source,crown,head,fall,settle,bed};
}
function anchorAssembly(s,age,motion,submerged){
 const g=new Geo(),{source,crown,head,fall,settle,bed}=anchorPose(s,s.anchor==='fundeado'?age:0,motion);
 const a=Math.sin(s.h),c=Math.cos(s.h);
 const point=(x,y,z)=>[crown[0]+x*c+z*a,crown[1]+y,crown[2]-a*x+z*c];
 const steel='#424641',edge='#989482',rust='#79503c';
 g.beam(crown,head,.108,steel,8);
 g.beam(point(-.59,0,0),point(.59,0,0),.14,edge,8);
 for(const k of [-1,1]){
  const end=point(k*.52,.31,.18);
  g.beam(point(k*.34,0,0),end,.131,steel,8);
  const A=point(k*.24,.2,.07),B=point(k*.74,.2,.08),tip=point(k*.57,.86,.39);
  for(const v of [-1,1]){
   const mid=point(k*.53,.33,.2+.115*v);
   g.tri(A,B,mid,steel);g.tri(A,mid,tip,edge);g.tri(B,mid,tip,steel);
  }
 }
 // Alternate the orientation of successive links along the sagging cable.
 if(fall>.01){
  const N=Math.ceil(Math.hypot(...V.sub(head,source))/.212);
  let last=source;
  for(let j=1;j<=N;j++){
   const f=j/N,p=interpolate(source,head,f);
   p[0]+=c*.56*settle*Math.sin(Math.PI*f);
   p[1]-=.28*settle*Math.sin(Math.PI*f);
   if(submerged||p[1]>-1.5){
    const mid=interpolate(last,p,.5),k=j%2?rust:steel;
    const vec=j%2?[.021*c+.072*a,0,.072*c-.021*a]:[.072*c,0,-.072*a];
    for(const sign of [-1,1]){
     const q=V.add(mid,V.mul(vec,sign));
     g.beam(last,q,.033,k,4);g.beam(q,p,.033,k,4);
    }
   }
   last=p;
  }
 }
 // Foam at entry, then a short suspended-sand plume on contact.
 const dust=age-5.9,foam=age-2.05;
 const phase=submerged?dust:foam;
 if(phase>=0&&phase<2.55){
  for(let j=0;j<98;j++){
   const u=phase/2.55,r=(.15+1.85*u)*seed(j*37),h=(1-u)*seed(j*414);
   const x=crown[0]+Math.cos(j*5)*r,z=crown[2]+Math.sin(j*5)*r;
   const y=submerged?bed+.12+1.35*h*Math.sqrt(u):.1+1.58*h;
   const l=(submerged?.11:.076)*(1-u);
   g.tri([x-l,y,z],[x+l,y+l*.4,z+l],[x,y+l*1.55,z-l],submerged?'#dbc08e':'#d9fcfb');
  }
 }
 return shiftGeo(g,s.x,s.z);
}
function underwaterHull(g){
 const edge=Offshore.playerHull.filter(p=>p[0]>=0).map(waterEdge);
 const stations=[];
 for(let i=1;i<edge.length;i++){
  const [x,,z]=edge[i-1],[X,,Z]=edge[i],n=Math.ceil((Z-z)/(z< -45?.24:1.15));
  for(let k=0;k<n;k++)stations.push([z+(Z-z)*k/n,x+(X-x)*k/n]);
 }
 stations.push([edge.at(-1)[2],0]);
 const sections=[];
 for(const [z,b] of stations){
  const row=[];
  for(let j=-32;j<=32;j++){
   const x=b*Math.sin(j*Math.PI/64);
   row.push([x,b?shellY(x,z,b):.2,z]);
  }
  sections.push(row);
 }
 for(let i=1;i<sections.length;i++){
  const A=sections[i-1],B=sections[i];
  for(let j=0;j<A.length-1;j++){
   const k=tint('#9a3629',.96+.08*seed(Math.floor((A[j][2]+52)/3.5)*37+Math.floor(j/6)));
   if(i===sections.length-1)g.tri(A[j],A[j+1],B[j],k);
   else g.quad(A[j],A[j+1],B[j+1],B[j],k);
   if(i%5===1&&A[j][2]<-32)g.beam(A[j],A[j+1],.011,'#742c26',4);
  }
 }
 const stern=sections[0];
 for(let j=0;j<stern.length-1;j++){
  const a=stern[j],b=stern[j+1];
  g.quad(a,[a[0],.2,a[2]],[b[0],.2,b[2]],b,'#963528');
 }
 // Replaceable anodes and bilge keels above the turn of the bilge.
 for(const side of [-1,1]){
  for(let n=0;n<2;n++)for(let i=3;i<19;i+=4){
   const a=sections[i][32+side*(n?23:12)];
   g.box(a[0],a[1]-.026,a[2],.13,.075,.37,'#a6afa7');
  }
  for(let i=1;i<sections.length;i++){
   const j=32+side*25,a=sections[i-1][j],b=sections[i][j];
   if(a[2]<-33||b[2]>8)continue;
   const d=side*.34;
   g.quad(a,b,[b[0]+d,b[1]-.27,b[2]],[a[0]+d,a[1]-.27,a[2]],'#833329');
  }
 }
}
function transom(g){
 const z=PSV.stern;
 // Rounded rubber rubbing strake, segmented fenders, bolts and scuppers.
 for(const h of [1.13,2.91]){
  g.box(0,h,z-.045,15.64,.29,.18,'#17272b');
  g.beam([-7.74,h,z-.15],[7.74,h,z-.15],.105,'#354449',10);
 }
 for(let i=-5;i<=5;i++){
  const x=1.39*i;
  g.box(x,2.04,z-.13,.75,1.54,.22,'#1e3034');
  for(const u of [-.22,.22])g.box(x+u,2.04,z-.285,.20,1.57,.14,'#34484b');
  for(const y of [1.45,2.62])g.beam([x,y,z-.24],[x,y,z-.275],.068,'#9aa39a',6);
 }
 for(const side of [-1,1]){
  for(const x of [1.8,4.3,6.2]){
   g.box(side*x,3.54,z+.09,.94,.32,.08,'#642e23');
   g.box(side*x,3.54,z+.038,.79,.21,.04,'#182c30');
  }
  for(let i=0;i<6;i++)g.box(side*7.53,.39+i*.10,z-.024,i%2?.13:.24,.039,.045,'#f3edca');
  for(let j=0;j<4;j++)g.box(side*(5.18+j*.48),4.15,z+.024,.26,.16,.035,'#f2d363');
 }
}
// Inspection uses the very same moving assemblies as the exterior view.
function spinZ(a){
 const c=Math.cos(a),s=Math.sin(a);
 return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];
}
function spinX(a){
 const c=Math.cos(a),s=Math.sin(a);
 return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];
}
// A lathed meridian, including the rounded intake, throat and thin trailing lip.
function turned(g,profile,n=40){
 for(let i=1;i<profile.length;i++){
  const [r,z]=profile[i-1],[R,Z,k]=profile[i];
  const pt=(r,z,j)=>[r*Math.cos(j*Math.PI*2/n),r*Math.sin(j*Math.PI*2/n),z];
  for(let j=0;j<n;j++){
   const a=pt(r,z,j),b=pt(r,z,j+1),c=pt(R,Z,j+1),d=pt(R,Z,j);
   const paint=tint(k,.958+.045*Math.cos(j*2*Math.PI/n)+.012*seed(j));
   if(r)g.tri(a,b,d,paint);
   if(R)g.tri(b,c,d,paint);
  }
 }
 return g;
}
function cppBlade(hand){
 // Swept, skewed sections with a thick root, camber and changing helical angle.
 const g=new Geo(),N=15,M=18,rows=[];
 for(let j=0;j<=N;j++){
  const f=j/N,r=.29+f*(gear.radius-.29);
  const chord=.40+.66*Math.sin(Math.PI*(f**1.35))**.64-.28*f**7;
  const sweep=hand*(.31*f**2-.08*f);
  const twist=hand*(.43*(1-f)**2-.055);
  const row=[];
  for(let k=0;k<M;k++){
   const t=k*2*Math.PI/M,u=Math.cos(t),v=Math.sin(t);
   const h=u*chord*.5,thick=(.09-.075*f)*v*(1+.28*u)+.046*(1-u*u);
   const y=sweep+h*Math.cos(twist)-thick*Math.sin(twist);
   const z=h*Math.sin(twist)+thick*Math.cos(twist)-.11*f*f;
   row.push([Math.sqrt(Math.max(.02,r*r-y*y)),y,z]);
  }
  rows.push(row);
  if(j>0)for(let k=0;k<M;k++){
   const a=rows[j-1],b=(k+1)%M;
   g.quad(a[k],row[k],row[b],a[b],tint(k<9?'#f5bb5b':'#f8c974',.82+.17*f+.065*Math.cos(k*.86)));
  }
 }
 for(const row of [rows[0],rows[N]])for(let i=1;i<M-1;i++)g.tri(row[0],row[i],row[i+1],'#ffdd95');
 g.beam([.22,0,0],[.395,0,0],.215,'#b97b36',18);
 return g;
}
function rudderFoil(){
 const g=new Geo(),rows=[];
 for(const [y,scale] of [[-1.62,.79],[-1.53,.9],[-1.14,.99],[-.51,1],[.35,1],[1.1,.96],[1.40,.90]]){
  const row=[];
  for(let k=0;k<28;k++){
   const a=k*Math.PI/14,u=(1-Math.cos(a))/2,z=(.606-2.19*u)*scale;
   const x=.195*Math.sin(a)*(1.36-.8*u);
   row.push([x,y,z]);
  }
  const last=rows.at(-1);
  if(last)for(let k=0;k<28;k++){
   const b=(k+1)%28;
   g.quad(last[k],last[b],row[b],row[k],tint(y< -1.5?'#692d29':'#b04132',1+.12*Math.sin(.44*k)));
  }
  rows.push(row);
 }
 for(const row of [rows[0],rows.at(-1)])for(let i=1;i<27;i++)g.tri(row[0],row[i],row[i+1],'#742e25');
 g.cyl(0,1.9,0,.185,1.18,'#9bada8',20);
 for(const y of [1.43,1.58])g.cyl(0,y,0,.275,.10,'#354546',20);
 for(const sign of [-1,1]){
  for(const y of [.89,-1.05])g.box(sign*.216,y,-.24,.077,.12,.44,'#b8b7a6');
  g.box(sign*.218,.66,-.24,.033,.038,.56,'#732c28');
 }
 return g;
}
function gearMeshes(make){
 const rim='#ac4232',iron='#35494c',brass='#dda04c';
 const duct=turned(new Geo(),[[1.61,.83],[1.67,.79,rim],[gear.duct,.62,'#c4513d'],[1.685,.28,rim],[1.64,-.46,'#913329'],[1.59,-.78,'#7a3128'],[1.555,-.80,'#d46245'],[1.536,-.59,'#829293'],[1.53,.18,'#536566'],[1.55,.64,'#879c99'],[1.58,.79,'#b6b7a8'],[1.61,.83,rim]],56);
 const hub=turned(new Geo(),[[0,-.76],[.13,-.74,'#ffe0a1'],[.26,-.64,'#c58638'],[.37,-.4,'#ce9040'],[.395,-.32,brass],[.398,.31,'#b47535'],[.34,.46,brass],[0,.46,'#8a6132']],32);
 for(let k=0;k<8;k++){
  const a=k*Math.PI*.25,x=.29*Math.cos(a),y=.29*Math.sin(a);
  hub.beam([x,y,-.55],[x,y,-.63],.039,'#f9d58a',6);
 }
 const gearCase=turned(new Geo(),[[.29,.37],[.33,.45,iron],[.39,.6,'#738b8b'],[.38,.9,iron],[.25,1.08,'#9ca59e'],[.22,6.85,'#939e9d']],24);
 for(const z of [1.18,1.45,3.45])gearCase.beam([0,0,z],[0,0,z+.16],.34,iron,20);
 for(const side of [-1,1]){
  gearCase.beam([0,0,1.61],[side*.97,2.16,2.14],.126,'#8c392e',9);
  const x=.46*side;
  duct.beam([x,1.58,-.38],[x,2.44,-.38],.115,'#9c3a2e',9);
  for(const i of [-1,1])duct.box(1.66*side,i*.26,.16,.09,.12,.5,'#baa98e');
 }
 gearCase.box(0,1.99,-.11,.64,.86,1.16,'#9c372c');
 const pod=turned(new Geo(),[[.28,.39],[.39,.52,iron],[.44,.85,'#883228'],[.32,1.24,'#a53c31'],[.14,1.53,'#932e28'],[0,1.59,iron]],28);
 pod.box(0,1.16,.98,.57,1.94,.62,'#973f31');pod.cyl(0,2.18,0,.64,.78,iron,22);
 pod.box(0,1.94,.48,.65,.51,1.20,'#91382c');
 return {duct:make(duct),hub:make(hub),shaft:make(gearCase),pod:make(pod),foil:make(rudderFoil()),blades:[make(cppBlade(1)),make(cppBlade(-1))]};
}
function placeGear(s,parts,draw){
 for(let i=0;i<2;i++){
  const side=i?1:-1,x=side*gear.x,shaft=s.shafts?.[i],az=s.dp||s.azMode;
  const yaw=az?Offshore.driveOutput(s).azimuth[i]*Math.PI/180:0;
  const base=M.pose(x,gear.y,gear.z,yaw);
  draw(az?parts.pod:parts.shaft,base);draw(parts.duct,base);
  if(!az)draw(parts.foil,M.pose(x,gear.y,gear.stock,-s.rudder*Math.PI/180));
  const a=shaft?.phase??i*.48,pitch=-side*(shaft?.pitch||0)*.51;
  draw(parts.hub,M.mul(base,spinZ(a)));
  for(let k=0;k<4;k++)draw(parts.blades[i],M.mul(base,M.mul(spinZ(a+k*Math.PI/2),spinX(pitch))));
 }
}
function propBubbles(s,t){
 const g=new Geo();
 for(let i=0;i<2;i++){
  const jet=propellerWash(s,i);if(!jet)continue;
  const x=(i?1:-1)*gear.x;
  for(let j=0;j<124;j++){
   const age=(seed(j*17+37*i)+t*(.36+.50*jet.p))%1;
   const a=seed(j*79)*6.283+age*4,r=.62+seed(j+177)*.8+age*.60;
   const u=r*Math.sin(a),run=.9+age*(3+4*jet.p);
   const xx=x+jet.x*run-jet.z*u,yy=gear.y+r*Math.cos(a)+age*age,zz=gear.z+jet.z*run+jet.x*u;
   const size=(.008+.022*seed(j+73))*Math.sqrt(jet.p)*(1-age);
   g.tri([xx-size,yy,zz],[xx+size,yy+size,zz],[xx+jet.x*.12,yy+size*.6,zz+jet.z*.12],j%3?'#87c6c9':'#c7f8eb');
  }
 }
 return g;
}

function hull(g,p,y,k){
 for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length],u=[a[0],y,a[1]],v=[b[0],y,b[1]],w=p===Offshore.playerHull?waterEdge(b):[b[0]*.9,.2,b[1]*.95],q=p===Offshore.playerHull?waterEdge(a):[a[0]*.9,.2,a[1]*.95];
  const split=(t,delta=0)=>{let A=interpolate(q,u,t),B=interpolate(w,v,t),n=V.norm([A[0]+B[0],0,A[2]+B[2]]);return [V.add(A,V.mul(n,delta)),V.add(B,V.mul(n,delta))]};
  let [a1,b1]=split(.12),[a2,b2]=split(.21),[a3,b3]=split(.89);g.quad(q,w,b1,a1,'#673e35').quad(a1,b1,b2,a2,'#344249').quad(a2,b2,b3,a3,tint(k,.95+.08*seed(i+3))).quad(a3,b3,v,u,tint(k,1.09));
  if(p!==Offshore.playerHull)g.quad(q,[a[0]*.76,-5,a[1]*.92],[b[0]*.76,-5,b[1]*.92],w,C.rust);
  let [pa,pb]=split(.57,.014);g.beam(pa,pb,.026,tint(k,.74),4);
  // Discrete paint seams and waterline streaks along each hull panel.
  let length=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.min(12,Math.floor(length/3.8));
  for(let j=1;j<=count;j++){let f=j/(count+1),A=interpolate(...split(.23,.027),f),B=interpolate(...split(.30+.34*seed(i*20+j),.027),f);g.beam(A,B,.018,tint(k,.65+.18*seed(j+i)),4)}
 }
 if(p===Offshore.playerHull){
  underwaterHull(g);transom(g);
  for(const side of [-1,1]){
   const outer=PSV.beam/2+Offshore.quay.strake;
   g.box(side*(outer-.24),2.79,-16,.48,.41,58.6,'#273339');
   g.box(side*(outer-.02),2.86,-16,.04,.055,58.5,'#566066');
  }
  const zvals=[...new Set(p.map(q=>q[1]))].sort((a,b)=>a-b);
  const edge=z=>{let xs=[];for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length];if(a[1]===b[1]){if(Math.abs(a[1]-z)<1e-7)xs.push(a[0],b[0]);continue}if(z>=Math.min(a[1],b[1])-1e-7&&z<=Math.max(a[1],b[1])+1e-7)xs.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))}return [Math.min(...xs),Math.max(...xs)]};
  for(let j=1;j<zvals.length;j++){let start=zvals[j-1],L=zvals[j]-start,n=Math.ceil(L/1.5);for(let i=0;i<n;i++){let a=start+L*i/n,b=start+L*(i+1)/n,[x,X]=edge(a),[u,U]=edge(b);for(let f=0;f<8;f++){let f0=f/8,f1=(f+1)/8;g.quad([x+(X-x)*f0,y,a],[u+(U-u)*f0,y,b],[u+(U-u)*f1,y,b],[x+(X-x)*f1,y,a],C.deck)}}}
 }else g.poly(p,y,C.deck);
}
function bowDetails(g){
 let outline=[[-8.45,17],[8.45,17],[6.7,24.8],[2.85,31.8],[0,33.35],[-2.85,31.8],[-6.7,24.8]];
 g.poly(outline,3.32,'#416c61');
 // Tapered raised bulwark, top rail and gussets follow the real bow contour.
 let edge=[[-8.45,16],[-6.9,25],[-3.1,31.8],[0,33.55],[3.1,31.8],[6.9,25],[8.45,16]];
 for(let i=0;i<edge.length-1;i++){let a=edge[i],b=edge[i+1];g.quad([a[0],3,a[1]],[b[0],3,b[1]],[b[0],4.15,b[1]],[a[0],4.15,a[1]],C.orange);g.beam([a[0],4.19,a[1]],[b[0],4.19,b[1]],.09,'#e3d7c2',6);let mid=[(a[0]+b[0])/2,0,(a[1]+b[1])/2];g.beam([mid[0]*.85,3.35,mid[2]],[mid[0],4.05,mid[2]],.09,C.steel,4);}
 for(let side of [-1,1]){let x=side*2.7;
  g.box(x,3.52,25.6,3.5,.38,2.55,'#2a4045');g.beam([x-1.25,4.02,25.6],[x+1.25,4.02,25.6],.48,C.steel,12);
  for(let q of [-1,1])g.beam([x+q*1.19,4.02,25.6],[x+q*1.35,4.02,25.6],.68,'#26383c',12);
  for(let j=0;j<6;j++)g.ring(x+j*.01,3.47,26.5+j*.5,.18,.045,'#65594b');
  g.beam([x,3.73,26.2],[side*1.1,3.48,31.8],.13,'#756c58',5);
  for(let z of [21,28]){let bx=side*(z<23?6.1:3.6);g.box(bx,3.48,z,1.95,.24,1.0,C.steel);for(let j of [-.48,.48]){g.cyl(bx+j,3.84,z,.22,.65,C.dark);g.cyl(bx+j,4.17,z,.31,.12,C.dark)}}
  g.box(side*4.6,3.43,22.1,2.0,.2,2.8,'#5d7b6b');g.box(side*4.6,3.57,22.1,1.75,.15,2.4,'#8b9b87');
  g.beam([side*5,3.37,18.1],[side*5,3.37,24.4],.045,'#d5bf68',4);
  g.box(side*7.1,4.18,18.2,.28,.34,.35,side<0?'#c94335':'#48a16e');
 }
 g.box(0,3.54,22,2.2,.36,2.1,'#335b55');g.box(0,3.78,22,1.9,.14,1.8,'#557973');g.cyl(0,3.95,22,.22,.22,C.dark);
 g.beam([-1.8,3.36,30.6],[1.8,3.36,30.6],.055,'#d8cb86',4);
 for(let i=0;i<32;i++){let z=18+(i%13)*.95,x=Math.sin(i*2.73)*Math.max(.2,8-(z-18)*.58);g.box(x,3.335,z,.12+(i%4)*.1,.01,.48,'#59786b')}
}
// Deck coordinates are metric. These original details are inspired by working-deck photographs.
// Build the paint and timber as shallow surface geometry as well as WebGL materials:
// the software renderer retains the numbered lanes even with no GPU.
const spread=Offshore.vesselSpec.cargoRail,outerRow=spread.inner-spread.containerHalf;
const cargoPositions=[[outerRow,-3.1],[outerRow,-17],[-5.6,-23],[5.4,-40],[-outerRow,-3.1]];
const PSV=Offshore.vesselSpec;
const deckPaint='#e8ba32',timber='#4d4840';
function flatRect(g,x,y,z,w,l,k){
 return g.quad([x-w/2,y,z-l/2],[x-w/2,y,z+l/2],[x+w/2,y,z+l/2],[x+w/2,y,z-l/2],k)
}
function deckNumber(g,n,x,y,z){
 const radius=1.12;
 for(let j=0;j<40;j++){let a=j*Math.PI/20,b=(j+1)*Math.PI/20,r1=radius*(.97+.045*seed(n*91+j)),r2=radius*(.97+.045*seed(n*91+(j+1)%40));g.tri([x,y,z],[x+Math.cos(b)*r2,y,z+Math.sin(b)*r2],[x+Math.cos(a)*r1,y,z+Math.sin(a)*r1],deckPaint)}
 // Oriented for someone looking toward the stern from the accommodation.
 // Thick painted stencil glyphs. They face the accommodation like the reference deck.
 const paths={1:[[[-.31,.57],[.02,.81],[.02,-.77]],[[-.32,-.77],[.37,-.77]]],2:[[[-.42,.52],[-.24,.78],[.25,.78],[.42,.52],[.30,.23],[-.37,-.44],[-.42,-.75],[.44,-.75]]],3:[[[-.42,.70],[-.19,.79],[.22,.79],[.41,.60],[.31,.28],[.06,.04],[.31,-.08],[.43,-.38],[.22,-.73],[-.20,-.78],[-.42,-.64]]],4:[[[-.39,.77],[-.44,-.11],[.48,-.11]],[[.23,.77],[.23,-.78]]],5:[[[.40,.77],[-.36,.77],[-.40,.10],[.12,.13],[.37,-.05],[.42,-.43],[.24,-.73],[-.24,-.77],[-.43,-.59]]],6:[[[.30,.69],[.04,.79],[-.26,.66],[-.43,.23],[-.41,-.43],[-.23,-.72],[.24,-.75],[.43,-.52],[.42,-.17],[.20,.07],[-.21,.11],[-.40,-.04]]]};
 paths[7]=[[[-.43,.76],[.43,.76],[-.14,-.77]]];paths[8]=[[[0,.02],[-.38,.27],[-.40,.58],[-.20,.77],[.20,.77],[.41,.58],[.38,.27],[0,.02],[-.39,-.21],[-.41,-.53],[-.20,-.76],[.20,-.76],[.41,-.53],[.40,-.21],[0,.02]]];paths[9]=paths[6].map(path=>path.map(([a,b])=>[-a,-b]));paths[0]=[[[-.23,.77],[.23,.77],[.42,.52],[.42,-.52],[.23,-.77],[-.23,-.77],[-.42,-.52],[-.42,.52],[-.23,.77]]];
 const glyphs=String(n).split('').flatMap((digit,j)=>paths[digit].map(path=>path.map(([a,b])=>[(a+(String(n).length===2?(j-.5)*1.1:0))*(n===10?.8:1),b])));
 for(let path of glyphs)for(let i=1;i<path.length;i++){let a=path[i-1],b=path[i],A=[x-a[0]*.85,y+.012,z-a[1]*.85],B=[x-b[0]*.85,y+.012,z-b[1]*.85],dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz),w=.115,nx=dz/len*w,nz=-dx/len*w;g.quad([A[0]+nx,A[1],A[2]+nz],[B[0]+nx,B[1],B[2]+nz],[B[0]-nx,B[1],B[2]-nz],[A[0]-nx,A[1],A[2]-nz],'#272b28');flatRect(g,B[0],B[1]+.001,B[2],.18,.18,'#272b28')}
 // Chips and faded paint, outside the central stencil.
 for(let j=0;j<35;j++){let a=seed(j+70*n)*Math.PI*2,r=.88+.22*seed(j*2+n);flatRect(g,x+Math.sin(a)*r,y+.009,z+Math.cos(a)*r,.014+seed(j+10)*.045,.025+seed(j+20)*.085,tint(timber,.85+.28*seed(j+n)))}
}
function cargoDeck(g){
 // Timber boards, separate shorter faces to avoid sorting a single giant deck polygon.
 const cols=24,dx=15.6/cols;
 for(let side of [-1,1])for(let z=PSV.stern+1.9;z<8.5;z+=1.5)flatRect(g,side*8.05,3.249,z,.53,1.5,'#55554e');
 for(let x=-7.5;x<=7.5;x+=.5)flatRect(g,x,3.25,PSV.stern+.52,.49,.8,'#5d5348');
 for(let i=0;i<cols;i++){let x=-7.8+(i+.5)*dx,z=PSV.stern+.94;let n=0;
 while(z<8.75){let L=Math.min(8.75-z,2.8+2.4*seed(i*92+n*11+25));let tone=tint(timber,.79+.46*seed(i*23+n*3+4));flatRect(g,x,3.258,z+L/2,dx-.022,L-.025,tone);flatRect(g,x-dx*.44,3.262,z+L/2,.022,L-.06,'#292c2b');if((i+n)%3===0)flatRect(g,x+.13,3.263,z+L*.55,.025,L*.68,tint(tone,1.32));z+=L;n++}
 }
 // Short sections of patched steel, safety zones, continuous centre working lane.
 for(let x=-7.6;x<7.65;x+=.6)flatRect(g,x,3.265,7.0,.57,3.35,'#505c60');
 for(let i=0;i<14;i++)flatRect(g,-6.8+i*1.04,3.281,5.23,1.03,.32,i%2?'#292d2a':deckPaint);
 for(let n=1;n<=PSV.bays;n++){let z=PSV.bayFirst-(n-1)*PSV.bayPitch;deckNumber(g,n,0,3.284,z);for(let side of [-1,1]){flatRect(g,side*4.68,3.277,z-2.75,6.15,.102,'#ac4e2c');for(let k=0;k<3;k++)flatRect(g,side*(1.7+k*.22),3.28,z-1.95,.14,.55,'#bc952c')}}
 for(let side of [-1,1]){for(let z=PSV.stern+2.1;z<5;z+=2.8){let x=side*7.15;g.box(x,3.286,z,.58,.045,.48,'#384341');g.beam([x,3.32,z-.17],[x,3.47,z],.042,'#9da39a',6);g.beam([x,3.47,z],[x,3.32,z+.17],.042,'#9da39a',6); // welded padeyes
 }
 // Continuous cargo stops. Leave a gate for the crew transfer and a step-through at each end.
 const railX=side*(spread.inner+spread.outer)/2;
 for(const [start,end] of (side<0?[[-48.1,.8]]:[[-48.1,-7.74],[-6.26,.8]])){
  for(const h of [3.57,4.14,4.71])g.box(railX,h,(start+end)/2,.14,.14,end-start,'#b64d28');
  const n=Math.ceil((end-start)/2.4);
  for(let j=0;j<=n;j++){
   const z=start+.07+(end-start-.14)*j/n;
   g.box(railX,4,z,.14,1.48,.14,'#963d26');g.box(railX,4.77,z,.14,.12,.14,'#efbf4b');
  }
  if(!builtWalkPlan)obstacleWalk(0,railX-.07,railX+.07,start,end);
 }
 flatRect(g,side*(spread.outer+spread.passage/2),3.292,-23.6,spread.passage,48.6,'#32695a');
 for(const [a,b] of (side<0?[[-46,.8]]:[[-46,-7.74],[-6.26,.8]])){
  g.box(side*(spread.side+.065),3.77,(a+b)/2,.13,1.03,b-a,'#af492c');
 }
 flatRect(g,side*7.74,3.297,-23.6,.06,48.6,'#efc650');
 // Steel tubular passage protection, reflective life ring, coiled blue line.
 for(let z of [4.7,7.15]){let x=side*7.13;g.beam([x,3.29,z],[x,4.73,z],.112,C.orange,12);g.beam([x,3.32,z],[x,3.79,z],.119,deckPaint,12);g.beam([x,4.73,z],[side*8.14,4.73,z],.112,C.orange,12);g.beam([side*8.14,4.73,z],[side*8.14,4.19,z],.11,C.orange,12)}
 let x=side*8.04,z=5.8,y=4.28;
 for(let k=0;k<32;k++){let a=k*Math.PI/16,b=(k+1)*Math.PI/16,P=t=>[x,y+Math.sin(t)*.36,z+Math.cos(t)*.36];g.beam(P(a),P(b),.085,k%8<=1?'#e3e3db':'#d15d29',8)}
 if(side<0){for(let j=0;j<4;j++)g.ring(-6.96,3.34+j*.08,4.15,.40+j*.025,.047,'#235b87')}
 // Flush floodlights illuminate the working area in the renderer.
 g.box(side*6.1,7.65,7.54,.63,.38,.40,'#31383a');g.box(side*6.1,7.65,7.31,.54,.29,.055,'#fff2d0');
 }
}
function riggingLine(g,pts,r,k,n=7){for(let i=1;i<pts.length;i++)g.beam(pts[i-1],pts[i],r,k,n)}
function cargoContainer(k,reefer=false){
 let g=new Geo(),frame=tint(k,.78),rib=tint(k,1.16);
 // Steel corrugations with inset panels, cast posts and realistic door locking rods.
 g.box(0,1.29,0,2.38,2.53,5.97,k);
 for(let side of [-1,1]){for(let j=0;j<18;j++){let z=-2.79+j*.328;g.box(side*1.224,1.31,z,.13,2.31,.135,tint(rib,.88+.18*seed(j+side*24)))}
  for(let y of [.09,2.55])g.box(side*1.257,y,0,.17,.16,6.07,frame);
  for(let end of [-1,1]){let z=end*3.03;g.box(side*1.24,1.3,z,.21,2.66,.22,frame);for(let y of [.13,2.53]){g.box(side*1.25,y,z,.26,.23,.29,'#c6c96b');g.box(side*1.386,y,z,.018,.10,.12,'#333e35')}}
 }
 g.box(0,2.62,0,2.55,.115,6.20,frame);for(let j=0;j<15;j++)g.box(0,2.69,-2.80+j*.40,2.34,.035,.10,tint(k,.86));
 for(let side of [-1,1]){g.box(side*.61,1.30,-3.045,1.14,2.32,.105,tint(k,1.07));for(let j=0;j<4;j++)g.box(side*.61,1.30,-3.12,1.10,.035,.065,tint(k,.77));
 for(let x of [side*.2,side*.98]){g.beam([x,.18,-3.15],[x,2.45,-3.15],.028,'#6c6f68',8);g.box(x,.91,-3.19,.20,.08,.11,'#92988d');for(let y of [.28,2.36])g.box(x,y,-3.16,.13,.16,.075,'#636d65')}
 for(let y of [.44,1.17,2.22])g.box(side*1.14,y,-3.14,.17,.13,.13,'#777b71')}
 if(reefer){
  g.box(0,1.31,3.035,2.22,2.38,.20,'#cbc9bd');g.box(0,1.8,3.17,1.94,1.24,.095,'#23454e');
  for(let j=0;j<14;j++)g.box(0,1.23+j*.085,3.22,1.85,.041,.038,'#778f90');
  g.box(-.70,.65,3.19,.42,.32,.08,'#3c657d');g.box(.62,.67,3.19,.46,.38,.08,'#e1dfcf');g.box(.62,.69,3.245,.27,.13,.035,'#44574b');
 }else{for(let j=0;j<8;j++)g.box(-.88+j*.25,1.3,3.028,.10,2.28,.10,tint(k,.89));}
 // Original IDs are fictional. Small inspection labels, not actual company marks.
 for(let side of [-1,1]){g.box(side*1.295,2.18,2.10,.012,.28,.65,'#d8d5c4');for(let j=0;j<4;j++)g.box(side*1.303,2.08+j*.05,2.10,.012,.015,.50,'#61655c');}
 // Chipped coating concentrated at the foot of posts and corrugations.
 for(let j=0;j<72;j++){let side=j%2?1:-1,z=-2.77+seed(j*2+8)*5.54,y=.13+seed(j+438)*2.15,w=.025+.075*seed(j+14),l=.015+.09*seed(j+26);g.box(side*1.31,y,z,.008,w,l,seed(j+1)>.65?'#8f583e':tint(k,.79))}
 return g
}
function cargoLashings(s,skip=-1){
 let g=new Geo();for(let i=0;i<s.cargo.length;i++){if(s.cargo[i]!==1||i===skip)continue;let [x,z]=cargoPositions[i],side=Math.sign(x)||1,top=i===2?1.15:i===3?1.65:1.55;
 parkedSling(g,null,i,[x,3.28,z],0,-side);
 for(let end of [-1,1]){let zz=z+end*(i===3?1.65:2.45),a=[x+side*1.30,3.28+top,zz],b=[side*7.5,3.33,zz+end*.48],mid=interpolate(a,b,.52);
 // Tensioned fabric webbing has an actual flat ribbon profile.
 let w=.075;g.quad([a[0],a[1],a[2]-w],[b[0],b[1],b[2]-w],[b[0],b[1],b[2]+w],[a[0],a[1],a[2]+w],'#b9a371');g.box(mid[0],mid[1],mid[2],.22,.075,.22,'#817e6c');
 }}
 return g;
}
// Classic trips use I1/R2, rotation manifests use 1-I1/12-B2.
// Only the final serial selects paint. Preserve the full ID for the lift and save.
const containerPaint=['#b84a32','#526d71','#587849'];
function containerColor(id){
 const serial=Number(String(id).match(/\d+$/)?.[0]);
 return containerPaint[serial%containerPaint.length]??containerPaint[0];
}
function stowageGeo(s,anim,bare=false){let g=new Geo();for(let c of s.stowage){if(c.id===anim?.item?.id)continue;let p;if(c.type==='container'||c.type==='reefer')p=cargoContainer(c.type==='reefer'?'#c2c0ac':containerColor(c.id),c.type==='reefer');else if(c.type==='pipes')p=pipes();else if(c.type==='tree')p=tree();else{p=new Geo();p.box(0,.15,0,c.w-.18,.3,c.l-.18,'#566568');for(let x of [-1,1])for(let z of [-1,1])p.beam([x*(c.w/2-.15),.28,z*(c.l/2-.15)],[x*(c.w/2-.15),1.45,z*(c.l/2-.15)],.065,C.yellow);for(let y of [.48,1.4]){for(let x of [-1,1])p.beam([x*(c.w/2-.15),y,-c.l/2+.15],[x*(c.w/2-.15),y,c.l/2-.15],.055,C.yellow);for(let z of [-1,1])p.beam([-c.w/2+.15,y,z*(c.l/2-.15)],[c.w/2-.15,y,z*(c.l/2-.15)],.055,C.yellow)}p.box(0,.68,0,c.w*.68,.72,c.l*.7,c.type==='basket'?'#986449':'#536c70')}
 g.append(p,c.x,3.30,c.z);if(bare)continue;let side=Math.sign(c.x);parkedSling(g,c,0,[c.x,3.30,c.z],0,-side);for(let end of [-1,1])g.beam([c.x+side*c.w*.35,4.25,c.z+end*c.l*.35],[c.x+side*c.w*.49,3.33,c.z+end*c.l*.48],.027,'#b9a371',5)}
 return g}
function stowKey(s){return s.stowage?'S:'+s.stowage.map(c=>[c.id,c.type,c.x,c.z].join(',')).join(';'):s.cargo.join('')}
function classicCargo(i){return i===2?pipes():i===3?tree():cargoContainer(i===0?'#b84a32':i===1?'#526d71':'#c2c0ac',i===4)}
function offshoreCargo(){return [0,1,2,3,4].map(classicCargo)}
// One original, connected deck layout. The same geometry defines where the player can stand.
// Four deck levels; Deck 01 includes crew cabins, rescue equipment and forecastle.
const walkLevels=[3.30,5.73,8.16,10.59];
const walkNames=['Convés principal','Deck 01 · Tripulação','Deck 02 · Oficiais','Deck 03 · Passadiço'];
const walkSurfaces=[],walkBlocks=[],walkRooms=[];
const BOX=(x0,x1,z0,z1)=>({x0,x1,z0,z1});
const within=(r,x,z,m=0)=>x>=r.x0+m&&x<=r.x1-m&&z>=r.z0+m&&z<=r.z1-m;
function area(level,x0,x1,z0,z1,name){walkSurfaces.push({...BOX(x0,x1,z0,z1),level,y:walkLevels[level],name});}
function obstacleWalk(level,x0,x1,z0,z1){walkBlocks.push({...BOX(x0,x1,z0,z1),level});}
// Common ship coordinates: +Z forward, +X starboard, Y measured from the static waterline.
// Steel divisions, walking areas, wayfinding and openings use this same arrangement.
walkLevels[-1]=-1.30;
walkNames[-1]='Praça de máquinas';
const lowerRooms=Offshore.holds.map(([a,b],i)=>[a,b,
 ['Praça de leme','Compartimento do stern thruster','Silos de granéis','Praça de bombas','Motores principais · MCP','Geradores · MCA','Acesso ao casario','Compartimento do bow thruster'][i],
 ['steering','stern','silos','pumps','mcp','gens','access','bow'][i]]);
const innerFlight={x:1.78,x0:1.16,x1:2.40,z0:11.4,z1:14.8};
const escapeFlight={x:-2.15,x0:-2.77,x1:-1.53,z0:3.05,z1:6.45};
const stairways=[];
for(const [z0,z1,name] of lowerRooms)area(-1,-6.2,6.2,z0,z1,name);
for(const [box,level] of [[escapeFlight,-1],...[ -1,0,1,2 ].map(i=>[innerFlight,i])]){
 const from=box.z0-(level===-1?(box===escapeFlight?1.80:2.6):0),to=box.z1;
 const flight={...box,z0:from,level,from,to,stair:true,inside:true,
  name:box===escapeFlight?'Saída BB · convés de cargas':(level<0?'Máquinas':walkNames[level])+' ↔ '+walkNames[level+1]};
 stairways.push(flight);walkSurfaces.push(flight);
}
function riserAt(x,z,oldY){
 for(const q of stairways){
  if(!within(q,x,z))continue;
  const y=walkLevels[q.level]+(walkLevels[q.level+1]-walkLevels[q.level])*(z-q.from)/(q.to-q.from);
  if(Math.abs(y-oldY)<.32)return {...q,y};
 }
 return null;
}
function inOpening(level,x,z){
 return level>=0&&within(innerFlight,x,z)||level===0&&within(escapeFlight,x,z);
}
// Cut a rectangular stair aperture through the existing plate, including its finish.
// Clipped triangles retain their normal and material. No hidden solid floor under a flight.
function aperture(g,r,low,high){
 const a=g.d,out=[];
 for(let i=0;i<a.length;i+=27){
  const axis=(k,op)=>op(a[i+k],a[i+9+k],a[i+18+k]);
  if(axis(0,Math.max)<=r.x0||axis(0,Math.min)>=r.x1||axis(2,Math.max)<=r.z0||axis(2,Math.min)>=r.z1||axis(1,Math.max)>high||axis(1,Math.min)<low){
   for(let j=i;j<i+27;j++)out.push(a[j]);continue;
  }
  let poly=[a.slice(i,i+9),a.slice(i+9,i+18),a.slice(i+18,i+27)];
  for(const [k,b,d] of [[0,r.x0,1],[0,r.x1,-1],[2,r.z0,1],[2,r.z1,-1]]){
   const inside=[],outside=[];
   for(let j=0;j<poly.length;j++){
    const p=poly[j],q=poly[(j+1)%poly.length],u=(p[k]-b)*d,v=(q[k]-b)*d;
    (u>=0?inside:outside).push(p);
    if((u>=0)!==(v>=0)){const f=u/(u-v),t=p.map((n,k)=>n+f*(q[k]-n));inside.push(t);outside.push(t)}
   }
   for(let j=2;j<outside.length;j++)out.push(...outside[0],...outside[j-1],...outside[j]);
   poly=inside;if(!poly.length)break;
  }
 }
 g.d=out;
}
function fitStairs(g,below=false){
 for(const q of stairways){
  // Separate the lower flights from the exterior sea-clipped mesh.
  if((q.level<0)!==below)continue;
  const base=walkLevels[q.level],top=walkLevels[q.level+1],n=q.level<0?24:13;
  const dz=(q.to-q.from)/n,dy=(top-base)/n;
  for(let j=0;j<n;j++){
   const z=q.from+(j+.5)*dz,y=base+dy*(j+1);
   g.box(q.x,y-.05,z,1.16,.10,dz+.01,'#3e6363');
   g.box(q.x,y+.005,z-dz*.39,1.15,.017,.052,'#ffd352');
  }
  for(const x of [q.x0,q.x1]){
   for(const [h,r,k] of [[-.03,.064,'#385054'],[.92,.036,'#ebb73f']])g.beam([x,base+h,q.from],[x,top+h,q.to],r,k,6);
   for(let j=0;j<=4;j++)g.cyl(x,base+.45+(top-base)*j/4,q.from+(q.to-q.from)*j/4,.028,.93,'#dcb247',6);
   if(below||!builtWalkPlan){
    obstacleWalk(q.level,x-.02,x+.02,q.from+.12,q.to-.12);
    obstacleWalk(q.level+1,x-.02,x+.02,q.to-3.35,q.to-.12);
   }
   // Guard the open well at the landing.
   g.beam([x,top+.97,q.to-3.38],[x,top+.97,q.to],.03,'#fac446',6);
   for(let k=0;k<=3;k++)g.cyl(x,top+.48,q.to-k*1.12,.026,.96,'#eabd50',6);
  }
  if(q.level===2||q.x<0){
   g.box(q.x,top+.95,q.to-3.4,1.27,.065,.065,'#efb847');
   if(below||!builtWalkPlan)obstacleWalk(q.level+1,q.x0,q.x1,q.to-3.45,q.to-3.35);
  }
 }
}
function gym(g,y){
 for(const z of [15.6,17.4]){
  const x=-5.58;
  g.box(x,y+.17,z,2.34,.32,1.0,'#415359');g.box(x,y+.34,z,1.97,.04,.78,'#1f323a');
  for(const d of [-.43,.43]){
   g.beam([x-.83,y+.15,z+d],[x-.67,y+1.35,z+d],.05,'#cad3cc',6);
   g.beam([x-.67,y+1.10,z+d],[x-.08,y+1.10,z+d],.035,C.dark,6);
  }
  g.box(x-.68,y+1.3,z,.14,.35,.88,'#203742');g.box(x-.60,y+1.34,z,.026,.16,.37,'#4dc5bc');
 }
 g.box(-3.05,y+.43,16.54,.68,.13,1.74,'#3d5560');
 for(const z of [15.85,17.12])g.box(-3.05,y+.20,z,.54,.39,.14,'#889894');
 for(const x of [-3.98,-2.12])g.beam([x-.10,y+1.08,17.17],[x+.10,y+1.08,17.17],.28,'#23333a',12);
 g.beam([-4.3,y+1.08,17.17],[-1.8,y+1.08,17.17],.034,'#c4cece',8);
 for(const x of [-3.69,-2.41])g.cyl(x,y+.54,17.17,.046,1.08,C.steel);
 obstacleWalk(0,-6.8,-4.35,15.05,17.97);obstacleWalk(0,-4.18,-1.94,15.61,17.56);
}
// Lower hull modules. Build once, retain collision data across graphics resets,
// and send their geometry to the GPU only when inspecting the ship on foot.
const doorFrames=lowerRooms.slice(1).map(r=>r[0]);
function nearestDoor(p){
 if(p.level>=0){
  const dist=d=>Math.hypot(p.x-d.x,p.z-d.z);
  return roomDoors.filter(d=>d.level===p.level&&Math.abs(p.x-d.x)<1.55&&Math.abs(p.z-d.z)<1.04)
   .sort((a,b)=>dist(a)-dist(b))[0]?.id??null;
 }
 if(p.level!==-1||Math.abs(p.x)>1.76)return null;
 return doorFrames.find(z=>Math.abs(z-p.z)<1.92)??null;
}
function changeDoor(s,p){
 const z=nearestDoor(p);
 if(z===null)return false;
 if(typeof z==='string'){
  const d=roomDoors.find(v=>v.id===z);
  if(Math.abs(p.x-d.x)<.29&&Math.abs(p.z-d.z)<.84)return false;
 }else if(Math.abs(p.z-z)<.51)return false;
 if(!s.shutDoors)s.shutDoors={};
 s.shutDoors[z]=!s.shutDoors[z];return true;
}
let doorLeaf;
function pressureDoor(){
 if(doorLeaf)return doorLeaf;
 const g=doorLeaf=new Geo();
 g.box(0,1.11,0,1.72,2.19,.14,'#55736f');
 for(const sign of [-1,1]){
  g.box(0,1.11,sign*.08,1.49,1.97,.05,'#90b2a9');
  for(const x of [-.69,.69])for(const y of [.36,1.1,1.9])g.box(x,y,sign*.145,.26,.05,.10,'#53686d');
  ringPlane(g,[0,1.1,sign*.235],.27,.27,.035,'#ce4f31','z',16);
  for(let j=0;j<3;j++)g.beam([0,1.10,sign*.235],[.265*Math.cos(j*2.094),1.10+.265*Math.sin(j*2.094),sign*.235],.024,'#ce4f31',6);
  g.box(0,1.71,sign*.115,.39,.18,.026,'#36595d');
 }
 return g;
}
function leafPose(s,z){
 return s.shutDoors?.[z]?M.pose(0,walkLevels[-1],z):M.pose(-1.85,walkLevels[-1],z-.21,Math.PI);
}

let machineryModel;
function machinery(){
 if(machineryModel)return machineryModel;
 const g=new Geo(),Y=walkLevels[-1],H=walkLevels[0]-Y;
 const steel='#52686e',ivory='#d8e1d7',mint='#43877a',dark='#23363b',yellow='#f6bd37',red='#cc4b35',blue='#4e92af';
 const box=(x,y,z,w,h,d,k)=>g.box(x,Y+y,z,w,h,d,k);
 const tube=(p,q,r,k,n=8)=>g.beam([p[0],Y+p[1],p[2]],[q[0],Y+q[1],q[2]],r,k,n);
 const cyl=(x,y,z,r,h,k,n=10)=>g.cyl(x,Y+y,z,r,h,k,n);
 const block=(x,z,w,d)=>obstacleWalk(-1,x-w/2,x+w/2,z-d/2,z+d/2);
 const plinth=(x,z,w,d)=>{box(x,.12,z,w,.24,d,steel);block(x,z,w,d)};
 function valve(x,y,z,r=.20){
  tube([x,y-.3,z],[x,y,z],.035,steel);
  g.ring(x,Y+y,z,r,.026,red);
  for(const a of [0,Math.PI/2])tube([x-r*Math.cos(a),y,z-r*Math.sin(a)],[x+r*Math.cos(a),y,z+r*Math.sin(a)],.018,red,5);
 }
 function switchboard(x,z,n){
  const side=Math.sign(x);
  block(x,z,.74,n*.84);
  for(let j=0;j<n;j++){
   const m=z+(j-(n-1)*.5)*.84,X=x-side*.38;
   box(x,1.12,m,.73,2.24,.828,'#79999a');box(X,1.18,m,.04,2.02,.76,'#a6b9b7');
   box(X-side*.028,1.59,m,.035,.39,.52,dark);
   box(X-side*.05,1.62,m,.035,.19,.38,'#397889');
   for(let i=0;i<4;i++)box(X-side*.05,1.20,m-.22+i*.14,.04,.065,.066,[red,'#54f0b5',yellow,'#54f0b5'][i]);
   for(let i=0;i<5;i++)box(X-side*.03,.36+i*.045,m,.025,.018,.43,steel);
   box(X-side*.06,.91,m+.23,.06,.23,.035,dark);
  }
 }
 function watertight(z){
  const mid=.86;
  for(const side of [-1,1]){
   const w=6.42-mid,x=side*(mid+w/2);
   box(x,2.22,z,w,4.44,.14,ivory);block(x,z,w,.14);
   box(side*mid,1.12,z,.12,2.24,.31,steel);
   for(let j=0;j<6;j++)box(side*(mid+.26+j*.20),.19,z,.16,.36,.18,j%2?steel:yellow);
  }
  box(0,3.34,z,1.72,2.24,.16,ivory);box(0,2.26,z,1.92,.12,.32,steel);
  box(0,.034,z,1.68,.068,.24,yellow);
  for(const d of [-1,1])box(0,2.55,z+d*.10,.67,.19,.055,'#208866');
  block(-1.85,z-.2,1.72,.4);
 }
 // Keel girder, double-bottom plating, frames, deck beams, drainage channels and gratings.
 box(0,-3.34,-10,.40,.46,65,steel);box(0,-.63,-10.7,12.84,.18,69.4,'#21383b');
 for(const x of [-5.2,-2.2,0,2.2,5.2])box(x,-.34,-10.7,.15,.68,69.4,steel);
 for(const x of [-6.34,6.34])for(let i=0;i<23;i++)box(x,1.98,-43.675+i*3,.16,5.15,3.024,ivory);
 // Underside of the main deck, independent of sea clipping on the outer shell.
 for(let j=0;j<23;j++)box(0,4.47,-43.675+j*3,12.65,.05,3.002,'#96a9a3');
 aperture(g,escapeFlight,3.12,3.24);aperture(g,innerFlight,3.12,3.24);
 for(const z of [-45.14,23.82])box(0,1.96,z,12.8,5.2,.19,ivory);
 for(let j=0;j<23;j++){
  const z=-43.675+j*3;
  box(0,-.30,z,12.6,.36,.16,steel);
  box(0,-.055,z,2.6,.11,3.001,j%2?'#466661':'#496b62');
  for(const side of [-1,1]){
   box(side*4.06,-.055,z,4.35,.11,3.001,'#53786e');
   box(side*6.15,2.22,z,.22,4.44,.14,'#94aaa2');
   box(side*1.19,.012,z,.065,.021,2.96,yellow);
   box(side*1.60,-.18,z,.59,.06,2.98,dark);
   for(let r=0;r<15;r++)box(side*1.60,-.02,z-1.4+.20*r,.59,.04,.078,'#9aafab');
   if(z<.1||z>15.5)box(side*3.16,4.25,z,6.30,.22,.14,'#92a7a2');
  }
  box(0,4.05,z,1.15,.12,.33,steel);
  for(const x of [-.46,.46])box(x,4.26,z,.046,.35,.046,dark);
  for(const d of [-1,1]){
   tube([-.5,3.976,z+d*.083],[.5,3.976,z+d*.083],.042,'#fff9dd',8);
   box(d*1.17,.02,z+.78,.064,.035,.18,'#f8efbc');
  }
 }
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const x=side*(5.08+i*.39);
   tube([x,3.72,-45],[x,3.72,23.65],.12,[blue,ivory,red][i]);
   for(let z=-44;z<23;z+=5)tube([x,3.72,z],[x,3.72,z+.11],.165,steel);
  }
  for(let j=0;j<5;j++)box(side*5.96,.56+j*.112,-10.5,.12,.075,68,[blue,ivory,yellow,steel,red][j]);
 }
 for(const r of lowerRooms.slice(1))watertight(r[0]);
 function diesel(x,z,main){
  const side=Math.sign(x),L=main?7.5:4.3,N=main?8:5,k=main?mint:'#357d8c';
  plinth(x,z,2.78,L+.4);
  box(x,.64,z,2.48,.87,L,dark);box(x,1.31,z,2.26,1.05,L,k);
  for(let j=0;j<N;j++){
   const Z=z+((j+.5)/N-.5)*L;
   box(x,1.98,Z,2.03,.38,L/N-.056,'#69a697');
   box(x,2.21,Z,1.46,.13,L/N-.13,'#94bbb0');
   for(const d of [-1,1]){
    tube([x+d*1.11,1.36,Z],[x+d*1.16,1.36,Z],.29,steel,10);
    tube([x+d*1.17,1.36,Z],[x+d*1.20,1.36,Z],.24,k,10);
    tube([x+d*1.10,1.7,Z],[x+d*.8,2.31,Z],.048,ivory,6);
   }
   // Cylinder covers, injector lines and rocker access bolts.
   for(const h of [-.13,.13])box(x-side*1.202,1.36+h,Z,.034,.047,.055,ivory);
   tube([x-side*1.12,1.93,Z-.17],[x-side*1.12,1.93,Z+.17],.045,'#b8c7b8',6);
   box(x-side*1.06,2.06,Z,.05,.105,.27,'#254d4b');
   tube([x,2.18,Z],[x,2.72,Z],.15,steel);
  }
  tube([x,2.7,z-L/2],[x,2.7,z+L/2],.24,'#b0b6aa');
  tube([x,2.7,z+L*.42],[x,4.35,z+L*.42],.24,steel);
  for(let j=0;j<3;j++)tube([x-side*1.25,.43+j*.20,z-L/2],[x-side*1.25,.43+j*.20,z+L/2],.058,[blue,ivory,yellow][j]);
  box(x-side*1.23,1.63,z,.22,.69,1.08,steel);box(x-side*1.36,1.74,z,.04,.32,.62,dark);
  for(let i=0;i<4;i++)box(x-side*1.36,1.42,z-.30+i*.2,.065,.06,.10,i===2?red:'#68e9ac');
  if(main){
   tube([x,.96,z-L/2],[x,.96,z-L/2-1.1],.81,steel,16);
   tube([x,.96,z-L/2-1.08],[x,-.58,z-L/2-2.35],.26,'#849698');
   block(x,z-L/2-1.14,1.74,2.26);
  }else{
   tube([x,1.18,z-L/2],[x,1.18,z-L/2-.93],.91,steel,14);
   block(x,z-L/2-.53,1.84,1.04);
  }
 }
 for(const side of [-1,1]){
  diesel(side*3.63,-6.38,true);
  diesel(side<0?-4.54:3.60,4.02,false);
  for(const z of [-29.3,-24.05]){
   const x=side*3.84;
   plinth(x,z,3.36,3.36);cyl(x,2.29,z,1.49,3.02,'#b9c8c3',20);
   for(const y of [.91,2.12,3.74])cyl(x,y,z,1.53,.095,steel,20);
   for(const u of [-1,1])for(const v of [-1,1])cyl(x+u, .56,z+v,.11,.94,steel);
   tube([x,1.23,z],[x-side*1.67,1.23,z],.14,blue);
   valve(x-side*1.62,1.64,z);
  }
  for(let i=0;i<3;i++){
   const z=-19.7+i*2.14,x=side*3.67,k=[blue,mint,'#b95840'][i];
   plinth(x,z,2.86,1.24);tube([x,1.02,z],[x+side*1.21,1.02,z],.53,k,12);
   for(let j=0;j<6;j++)tube([x+side*j*.17,1.02,z],[x+side*(j*.17+.05),1.02,z],.565,steel);
   cyl(x-side*.68,.94,z,.54,1.25,k,12);
   tube([x-side*.68,1.48,z],[x-side*.68,3.72,z],.15,k);
   tube([x-side*.68,3.72,z],[side*5.46,3.72,z],.15,k);
   tube([x-side*.68,1.14,z],[x-side*1.50,1.14,z],.10,ivory);valve(x-side*1.40,1.52,z);
  }
  // Steering gear, rudder stocks and opposing hydraulic cylinders.
  const x=side*3.67;
  plinth(x,-42,3.4,3.28);cyl(x,.88,-42,.51,1.57,steel);cyl(x,1.53,-42,.78,.23,mint);
  for(const z of [-43,-41]){
   tube([x-1.54,1.04,z],[x+1.54,1.04,z],.21,'#97a5aa');
   for(const u of [-1,1])tube([x+u*.74,1.04,z],[x+u*1.54,1.04,z],.34,yellow);
   tube([x,1.04,z],[x,1.53,-42],.17,mint);
  }
 }
 for(const z of [-36,20.72]){
  // The drive rises above the grating. Tunnel, hub and blades are below it.
  tube([-6.32,-1.42,z],[6.32,-1.42,z],1.05,steel,18);
  tube([-1,-1.42,z],[1,-1.42,z],.32,dark);
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2;tube([0,-1.42,z],[0,-1.42+.87*Math.cos(a),z+.87*Math.sin(a)],.14,'#b09057');
  }
  plinth(0,z,2.55,2.55);cyl(0,.42,z,1.19,.38,steel,18);cyl(0,1.61,z,.87,2.18,blue,18);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;box(.88*Math.cos(a),1.67,z+.88*Math.sin(a),.11,1.75,.11,'#72aeb6')}
  cyl(0,2.72,z,1.0,.18,steel,18);cyl(0,2.92,z,.75,.27,dark,18);
  tube([0,3.05,z],[0,3.82,z],.21,steel);tube([0,3.82,z],[4.92,3.82,z],.21,steel);
  switchboard(5.15,z,4);
 }
 for(const side of [-1,1]){
  const x=side<0?-2.12:3.25,door=12.15;
  walkRooms.push({...BOX(side<0?-6.24:x,side<0?x:6.24,7.6,16.8),level:-1,name:side<0?'Centro de controle · chefe de máquinas':'Compartimento elétrico · QEP'});
  for(const [a,b] of [[7.6,door-.81],[door+.81,16.8]]){
   box(x,2.18,(a+b)/2,.14,4.36,b-a,ivory);block(x,(a+b)/2,.14,b-a);
   if(side<0)box(x+.08,1.73,(a+b)/2,.05,1.12,b-a-.38,'#345867');
  }
  box(x,3.32,door,.18,2.21,1.62,ivory);
  for(const z of [door-.81,door+.81])box(x,1.15,z,.22,2.3,.1,yellow);
 }
 switchboard(5.52,12.1,9);
 for(const z of [8.51,15.95]){box(4.22,1.0,z,1.20,2,.65,steel);block(4.22,z,1.2,.65)}
 box(-5.48,.49,12.13,1.20,.98,7.44,steel);block(-5.48,12.13,1.2,7.44);
 for(let j=0;j<5;j++){
  const z=9.43+j*1.35;
  box(-5.47,1.53,z,.17,.78,1.28,dark);box(-5.37,1.55,z,.05,.63,1.10,'#205063');
  for(let k=0;k<7;k++)box(-5.33,1.31+.38*seed(k*5+j),z-.44+k*.14,.02,.046,.122,k===4?yellow:'#68e9b7');
  box(-5.13,1.01,z,.36,.06,.77,dark);
 }
 for(const z of [10.12,14.15]){
  cyl(-4,.32,z,.08,.64,steel);box(-4,.63,z,.68,.14,.66,dark);box(-3.68,1.03,z,.12,.85,.66,dark);block(-4,z,.75,.74);
 }
 // Raised inspection gallery beside the starboard main engine.
 for(let i=0;i<11;i++){
  const y=(i+1)*.17,z=-1.15-(i+.5)*.26;
  box(1.50,y-.05,z,1.12,.10,.275,steel);
  box(1.50,y+.004,z+.104,1.10,.012,.046,yellow);
  for(const x of [1.01,1.99])box(x,y+.005,z,.048,.012,.048,ivory);
 }
 for(const x of [.955,2.045])tube([x,.025,-1.15],[x,1.83,-4.01],.07,steel);
 box(1.50,1.80,-7.405,1.12,.14,6.79,dark);
 for(let i=0;i<49;i++)box(1.50,1.872,-4.07-i*.139,1.11,.014,.062,'#a8b6b8');
 for(const x of [.94,2.06]){
  for(let i=0;i<=6;i++){
   const z=-1.15-i*1.43,y=Math.min(1.87,i*.935);
   tube([x,y,z],[x,y+1.02,z],.036,yellow);
  }
  for(const y of [.53,1.02]){
   tube([x,y,-1.15],[x,y+1.87,-4.01],.034,yellow);
   tube([x,y+1.87,-4.01],[x,y+1.87,-10.80],.034,yellow);
   tube([.94,y+1.87,-10.80],[2.06,y+1.87,-10.80],.036,yellow);
  }
  for(const z of [-4.1,-7.5,-10.74])box(x,.93,z,.078,1.9,.08,steel);
 }
 // Operator desk and annunciator above the tank mimic.
 box(-5.48,2.30,12.12,.14,.60,7.4,dark);
 for(let i=0;i<22;i++){
  const z=8.7+i*.323;
  box(-5.39,2.36,z,.04,.19,.27,i%6?'#288e82':'#d49842');
  box(-5.38,2.16,z,.05,.034,.21,ivory);
 }
 for(let j=0;j<5;j++){
  const z=9.43+j*1.35;
  box(-5.14,1.05,z,.38,.035,.86,'#1a2732');
  for(let n=0;n<8;n++)box(-5.11,1.08,z-.34+n*.097,.095,.03,.061,n===7?red:'#aad6cd');
 }
 fitStairs(g,true);
 machineryModel=g;
 return g;
}

const passages=[
 {name:'Refeitório',side:-1,z0:7.52,z1:14.1,door:10.1,kind:'mess'},
 {name:'Cozinha',side:1,z0:7.52,z1:14.1,door:10.1,kind:'galley'},
 {name:'Academia',side:-1,z0:14.1,z1:18.56,door:14.94,kind:'gym'},
 {name:'Banheiro',side:-1,z0:18.56,z1:21.48,door:19.92,kind:'bath'},
 {name:'Sala de convivência',side:1,z0:14.1,z1:18.55,door:16.33,kind:'lounge'},
 {name:'Paiol de serviço',side:1,z0:18.55,z1:21.48,door:19.93,kind:'store'}
];
function roomsFor(level){
 if(level===0)return passages;
 if(level===2)return [
 {side:-1,z0:7.52,z1:14.5,door:10.3,name:'Camarote do comandante',kind:'commander'},
 {side:-1,z0:14.5,z1:21.48,door:17.6,name:'Camarote oficial BB',kind:'cabin'},
 {side:1,z0:7.52,z1:13.5,door:10.1,name:'Camarote oficial BE',kind:'cabin'},
 {side:1,z0:13.5,z1:16.15,door:14.8,name:'Enfermaria',kind:'medical'},
 {side:1,z0:16.15,z1:18.8,door:17.45,name:'Banheiro do corredor',kind:'bath'},
 {side:1,z0:18.8,z1:21.48,door:20.1,name:'Paiol de materiais',kind:'store'}];
 return [-1,1].flatMap(side=>[0,1,2].map((n,i)=>({side,z0:7.52+i*4.653,z1:7.52+(i+1)*4.653,door:9.6+i*4.653,name:'Camarote da tripulação '+(side<0?'BB':'BE')+' '+(i+1),kind:'cabin'})));
}
// Local Z increases towards the bow. The aft flights turn on the BE quarter.
// These rectangles define both the physical steelwork and the walking surface.
const bridgeOffset=-1.65;
const aftFlights=[3.85,5.17,6.49];
function walkStair(i){
 const x=aftFlights[i],from=i===1?6:2.7,to=i===1?2.7:6;
 return {...BOX(x-.55,x+.55,2.7,6),x,level:i,from,to,stair:true,
  name:'Escada '+String(i).padStart(2,'0')+' → '+String(i+1).padStart(2,'0')};
}
const wingPlan={inner:7.54,outer:9.06,aft:11.52,fore:14.2,start:9.58,end:16.38,edge:10.52,eye:10.29,z:12.86};
const platforms=[
 [[-3.25,3.25,2.7,7.52,'Entrada da casaria']],
 [[-1.25,9.4,6,7.52,'Patamar da tripulação']],
 [[-1.25,4.48,6.64,7.52,'Patamar dos oficiais'],[3.22,4.48,2.7,6.64,'Acesso aos oficiais'],[3.22,7.12,1.28,2.7,'Retorno da escada']],
 [[5.86,9.1,6,7.5,'Chegada da escada BE'],[6.26,9.1,7.5,20.3,'Asa BE'],[-9.1,-6.26,7.5,20.3,'Asa BB'],[-9.1,9.1,20.3,21.94,'Passarela de vante'],
  [9.1,wingPlan.edge,wingPlan.start,wingPlan.end,'Asa BE'],
  [-wingPlan.edge,-9.1,wingPlan.start,wingPlan.end,'Asa BB']]
];
for(let i=0;i<walkLevels.length;i++){
 if(i===0){
  area(i,-7.6,7.6,PSV.deckAft,2.7,'Convés de cargas');
  for(const side of [-1,1]){
   area(i,side<0?-8.49:7.42,side<0?-7.42:8.49,-48.1,7.42,side<0?'Passagem BB':'Passagem BE');
   area(i,side<0?-8.36:7.52,side<0?-7.52:8.36,7.42,20.72,'Corredor externo '+(side<0?'BB':'BE'));
  }
  area(i,-8.45,8.45,5.26,7.43,'Acesso lateral');
 }
 for(const rect of platforms[i])area(i,...rect);
 if(i<3)area(i,-7.25,7.25,7.52,21.48,'Corredor interno');
 if(i<3){let door=1.0;for(let sign of [-1,1]){
   // Exterior and corridor walls; aft central doorway stays open.
   obstacleWalk(i,sign<0?-7.50:door,sign<0?-door:7.50,7.46,7.58);
   obstacleWalk(i,sign<0?-7.50:7.38,sign<0?-7.38:7.50,7.52,21.48);
   if(i!==1)obstacleWalk(i,sign<0?-7.5:0,sign<0?0:7.5,21.42,21.54);
   else obstacleWalk(i,sign<0?-7.5:door,sign<0?-door:7.5,21.42,21.54);
 }}
 if(i===1){area(1,-9.2,-1.24,6,7.52,'Patamar BB');for(let sign of [-1,1]){area(i,sign<0?-9.21:7.50,sign<0?-7.50:9.21,7.52,21.76,'Corredor '+(sign<0?'BB':'BE'));obstacleWalk(i,sign<0?-9.2:8.88,sign<0?-8.88:9.2,12.3,14.4);}
 area(i,-8.5,8.5,21.48,22.3,'Acesso à proa');area(i,-6.5,6.5,22.3,24.8,'Proa · Deck 01');area(i,-5.3,5.3,24.8,27.1,'Proa · Deck 01');area(i,-3.2,3.2,27.1,30.3,'Proa · Deck 01');area(i,-1.35,1.35,30.3,32.2,'Proa · Deck 01');
 }
 if(i===3){
  area(i,-6.23,6.23,9.16+bridgeOffset,21.72+bridgeOffset,'Passadiço');
  const block=(x0,x1,z0,z1)=>obstacleWalk(i,x0,x1,z0+bridgeOffset,z1+bridgeOffset);
  block(-6.34,6.34,9.09,9.26);block(-6.34,6.34,21.63,21.81);
  block(-6.34,-6.18,9.2,21.6);block(6.18,6.34,9.2,11.37);block(6.18,6.34,13.03,21.6);
  const w=wingPlan;
  for(const side of [-1,1])obstacleWalk(i,side<0?-w.outer:w.inner,side<0?-w.inner:w.outer,w.aft,w.fore);
  area(i,6.2,6.36,11.37+bridgeOffset,13.03+bridgeOffset,'Porta BE');
  block(-5.52,5.52,18.9,20.27);
  block(-6.22,-5.28,13.73,17.17);block(5.28,6.22,13.73,17.17);
  block(-.42,.42,17.55,19.02);block(-.42,.42,9.54,11.22);
  for(const x of [-1.178,1.178]){
   block(x-.52,x+.52,17.55,19.04);
   block(x-.52,x+.52,9.54,11.34);
  }
 }
 if(i<3)walkSurfaces.push(walkStair(i));
}
function walkDeckAt(x,z,oldY){
 if(oldY<1.1&&x>=.88&&x<=2.12&&z<-1.15&&z>=-10.8){
  const y=walkLevels[-1]+Math.min(1.87,(-1.15-z)*1.87/2.86);
  if(x<1.05||x>1.95||Math.abs(y-oldY)>.28)return null;
  return {level:-1,y,name:z<-4.01?'Estrado superior · MCP BE':'Escada do estrado · MCP'};
 }
 const flight=riserAt(x,z,oldY);
 if(flight)return flight;
 const possible=walkSurfaces.filter(r=>!r.inside&&within(r,x,z)&&!inOpening(r.level,x,z)).map(r=>({...r,y:r.stair?walkLevels[r.level]+(walkLevels[r.level+1]-walkLevels[r.level])*Math.max(0,Math.min(1,(z-r.from)/(r.to-r.from))):r.y})).filter(r=>Math.abs(r.y-oldY)<.32);possible.sort((a,b)=>Math.abs(a.y-oldY)-Math.abs(b.y-oldY));return possible[0]||null;}
function walkCollision(surface,x,z,s){
 if(surface&&surface.level>=0&&roomDoors.some(d=>{
  if(d.level!==surface.level)return false;
  if(s.shutDoors?.[d.id])return Math.abs(x-d.x)<.26&&Math.abs(z-d.z)<.79;
  const u=d.side*(x-d.x);
  return u>.04&&u<1.31&&Math.abs(z-d.z-.6)<.14;
 }))return true;
 if(!surface)return true;
 if(surface.level===-1){
  machinery();
  if(Math.abs(x)<1.06&&doorFrames.some(d=>s.shutDoors?.[d]&&Math.abs(d-z)<.33))return true;
 }
 if(walkBlocks.some(r=>r.level===surface.level&&within(r,x,z,-.19)))return true;
 if(surface.level===0&&surface.y<walkLevels[0]+.5){
  if(s.stowage){if(s.stowage.some(c=>Math.abs(x-c.x)<c.w/2+.22&&Math.abs(z-c.z)<c.l/2+.22))return true;}
  else if(s.cargo.some((v,i)=>v===1&&Math.abs(x-cargoPositions[i][0])<(i===3?1.9:i===2?1.65:1.38)+.23&&Math.abs(z-cargoPositions[i][1])<(i===3?2.2:i===2?3.75:3.10)+.23))return true;
  if(Math.abs(x)>5.12&&Math.abs(x)<7.68&&z>.45&&z<5.2)return true; // loading/manifold fittings
 }
 return false;
}
function newWalker(level=0){
 if(level===-1){machinery();return {x:0,z:-1.55,y:walkLevels[-1],yaw:Math.PI,pitch:-.09,level,place:'Motores principais · MCP'}}
 level=Math.max(0,Math.min(3,level|0));return{x:0,z:level===3?15.2+bridgeOffset:level===1?8.35:level===0?2.65:8.85,y:walkLevels[level],yaw:level===0?Math.PI:0,pitch:-.04,level,place:walkNames[level]};}
function walkStep(p,forward,side,dt,s){
 let f=Math.hypot(forward,side);if(!f)return p;let dx=(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*side)/Math.max(1,f),dz=(Math.cos(p.yaw)*forward-Math.sin(p.yaw)*side)/Math.max(1,f),total=Math.min(.15,dt)*2.05,n=Math.ceil(total/.065);
 for(let i=0;i<n;i++){let vx=dx*total/n,vz=dz*total/n;for(let [a,b] of [[vx,vz],[vx,0],[0,vz]]){
 if(!a&&!b)continue;let X=p.x+a,Z=p.z+b,q=walkDeckAt(X,Z,p.y);if(!walkCollision(q,X,Z,s)){p.x=X;p.z=Z;p.y=q.y;p.level=q.stair&&q.y>walkLevels[q.level+1]-.18?q.level+1:q.level;p.place=q.stair?q.name:walkRooms.find(r=>r.level===q.level&&within(r,X,Z))?.name||q.name;break}
 }}return p;
}
function walkCamera(s,p,time=0){let a=s.h,heave=0,local=(x,y,z)=>[s.x+Math.cos(a)*x+Math.sin(a)*z,y+heave,s.z-Math.sin(a)*x+Math.cos(a)*z],lean=.016*(p.sway||0)*Math.sin(p.stride||0),x=p.x+lean*Math.cos(p.yaw),z=p.z-lean*Math.sin(p.yaw),y=p.y+1.63+.012*(p.sway||0)*Math.cos(2*(p.stride||0));return{eye:local(x,y,z),look:local(x+Math.sin(p.yaw)*Math.cos(p.pitch)*25,y+Math.sin(p.pitch)*25,z+Math.cos(p.yaw)*Math.cos(p.pitch)*25)}}
function walkBox(g,level,x0,x1,z0,z1,h,k,base=0,collide=true){let y=walkLevels[level]+base;g.box((x0+x1)/2,y+h/2,(z0+z1)/2,x1-x0,h,z1-z0,k);if(collide)obstacleWalk(level,x0,x1,z0,z1);}
// Each opening is cut into both skins of the wall. The sea behind the
// glass comes from the live camera. No flat landscape behind the rim.
function glassCenter(r){
 return ['cabin','commander'].includes(r.kind)?r.z0+(r.z0>16?3.51:3.12):r.kind==='galley'?12.45:(r.z0+r.z1)/2;
}
function cabinPanes(level){
 const g=new Geo();
 for(const r of roomsFor(level)){
  const x=7.45*r.side,y=walkLevels[level]+1.48,z=glassCenter(r);
  const edge=i=>[x,y+.346*Math.cos(i*Math.PI/12),z+.346*Math.sin(i*Math.PI/12)];
  for(let i=0;i<24;i++)g.tri([x,y,z],edge(i),edge(i+1),'#97c9d9');
 }
 return g;
}
function portholeWall(g,level,sg,y){
 const wall='#e4d9bd',x=sg*7.45,h=y+1.48,span=.49;
 const piece=(a,b,base=0,H=2.36)=>g.box(x,y+base+H/2,(a+b)/2,.17,H,b-a,wall);
 let last=7.5;
 for(const r of roomsFor(level).filter(v=>v.side===sg)){
  const cabin=['cabin','commander'].includes(r.kind);
  const z=glassCenter(r);
  piece(last,z-span);piece(z-span,z+span,0,1.48-span);piece(z-span,z+span,1.48+span,.88-span);
  last=z+span;
  for(let i=0;i<24;i++){
   const p=(j,d,R)=>{const a=Math.PI*j/12,c=Math.cos(a),s=Math.sin(a),k=R||span/Math.max(Math.abs(c),Math.abs(s));return [x+sg*d,h+k*c,z+k*s]};
   for(const side of [-1,1]){
    const ring=(R,r,d,e,k)=>g.quad(p(i,d*side,R),p(i+1,d*side,R),p(i+1,e*side,r),p(i,e*side,r),k);
    ring(0,.463,.085,.086,wall);ring(.463,.423,.086,.132,'#56666b');
    ring(.423,.371,.132,.132,'#ced4ce');ring(.371,.345,.132,.10,'#27383d');
    if(i%3===0)g.box(...p(i,side*.14,.4),.026,.032,.032,'#68757b');
   }
   g.quad(p(i,-.105,.345),p(i+1,-.105,.345),p(i+1,.105,.345),p(i,.105,.345),'#4f727a');
  }
  for(const j of [0,.06])g.beam([x,h+.078+j,z-.287+j],[x,h+.27+j*.6,z-.097+j],.007,'#c6f0ee',4);
  if(cabin){
   g.beam([sg*7.19,h+.568,z-.8],[sg*7.19,h+.568,z+.8],.021,'#947651',8);
   for(let j=0;j<6;j++)for(let k of [-1,1])g.box(sg*(7.18+j%2*.04),h-.06,z+k*(.448+j*.061),.064,1.21,.074,j%2?'#366579':'#5e8b99');
  }
 }
 piece(last,21.50);
 g.box(sg*7.56,y+2.31,14.50,.12,.13,14.1,'#aa9b7b');
}
function sleepingBerth(g,y,r,level){
 const b=r.z0+.37,f=r.side;
 for(let k=0;k<(level===1?2:1);k++){
  const Y=y+.54+k*1.1;
  g.box(f*6.39,Y-.21,b+1,1.32,.09,2.08,'#906140');
  g.box(f*6.39,Y+.068,b+1.42,1.185,.09,1.07,'#305869');
  for(const a of [1.02,1.78])g.box(f*6.39,Y+.116,b+a,1.194,.01,.042,'#cfb991');
  g.box(f*5.77,Y+.174,b+1.16,.044,.135,1.16,'#c69662');
  oval(g,f*6.39,Y+.095,b+.28,.49,.101,.217,'#f6efde',10,4);
  g.beam([f*5.67,Y+.63,b],[f*5.67,Y+.63,b+2],.017,'#a2abad',6);
  for(let j=0;j<6;j++)g.box(f*(5.67+j%2*.039),Y+.26,b+.033+j*.051,.053,.727,.061,j%2?'#236875':'#438797');
  g.box(f*7.08,Y+.43,b+.41,.09,.081,.29,'#fff1b9');
 }
 g.box(f*6.43,y+.27,r.z1-1.21,.69,.45,.61,'#244857');
 g.box(f*6.43,y+.51,r.z1-1.21,.71,.12,.63,'#597f8a');
 g.box(f*6.75,y+.81,r.z1-1.21,.12,.66,.65,'#4c717d');
}
function rangeCooker(g,y){
 const z=9.83,steel='#a6b3b5',iron='#263539';
 g.box(6.38,y+.49,z,1.33,.94,2.0,steel);
 g.box(5.70,y+.41,z,.06,.5,1.71,iron);
 g.box(5.665,y+.41,z,.03,.4,1.6,'#40535a');
 g.box(5.61,y+.657,z,.08,.06,1.65,'#d8ded8');
 for(let i=0;i<6;i++){
  const a=z-.65+i*.26;
  g.beam([5.61,y+.8,a],[5.73,y+.8,a],.065,iron,9);g.box(5.60,y+.842,a,.015,.035,.013,'#fff4dd');
 }
 for(const a of [z-.62,z,z+.62])for(const x of [6.09,6.73]){
  g.cyl(x,y+.978,a,.249,.044,iron,14);
  g.cyl(x,y+1.007,a,.177,.018,a===z?'#b96136':'#586265',14);
  if(x<6.2&&a!==z+.62){
   g.cyl(x,y+1.16,a,.223,.272,steel,16);g.cyl(x,y+1.303,a,.202,.017,a===z?'#b66736':'#f7ebc9',16);
   for(const f of [-1,1])g.box(x,y+1.25,a+f*.25,.195,.046,.107,iron);
  }
 }
 g.box(6.44,y+2.08,z,1.45,.34,2.14,steel);g.box(6.47,y+1.9,z,1.22,.054,1.89,iron);
 for(let j=-6;j<=6;j++)g.box(6.47,y+1.863,z+j*.13,1.15,.04,.045,'#788e93');
 g.box(5.79,y+1.874,z,.097,.053,1.89,'#fff7d2');
}
const roomDoors=[0,1,2].flatMap(level=>roomsFor(level).map((r,i)=>({level,id:'room'+level+'-'+i,side:r.side,x:r.side<0?-1.20:3.62,z:r.door})));
roomDoors.push({level:2,id:'private',side:-1,x:-4.2,z:13.30});
const leaves=[];
function cabinLeaf(level){
 if(leaves[level])return leaves[level];
 const g=new Geo(),k=['#336773','#916044','#40667a'][level];
 g.box(0,1.043,-.60,.067,2.075,1.186,k);
 for(const i of [-1,1]){
  g.box(i*.036,1.093,-.60,.012,1.78,.98,tint(k,1.15));
  g.box(i*.051,.998,-1.04,.026,.215,.10,'#324449');
  g.beam([i*.066,1.052,-1.04],[i*.142,1.052,-1.04],.023,'#adbab8',6);
  g.beam([i*.142,1.052,-1.04],[i*.142,1.052,-.82],.023,'#edeee4',7);
  for(let j=0;j<5;j++)g.box(i*.048,.26+j*.036,-.60,.013,.019,.57,'#283a3d');
  g.box(i*.05,1.66,-.60,.018,.102,.23,'#c1aa73');
 }
 return leaves[level]=g;
}
function walkPartition(g,level,x,z0,z1,door){
 let y=walkLevels[level],h=2.30,c='#e0ddd1';
 for(let [a,b] of [[z0,door-.62],[door+.62,z1]])if(b>a)walkBox(g,level,x-.065,x+.065,a,b,h,c);
 g.box(x,y+2.21,door,.16,.18,1.24,'#8c9b95');for(let z of [door-.64,door+.64])g.box(x,y+1.07,z,.19,2.14,.075,'#73867d');
}
function cabinFurniture(g,level,r){
 let y=walkLevels[level],sg=r.side,xx=v=>sg*v,box=(a,b,c,d,h,k,base=0,collide=true)=>walkBox(g,level,Math.min(xx(a),xx(b)),Math.max(xx(a),xx(b)),c,d,h,k,base,collide),m=(r.z0+r.z1)/2,z=r.z0+.25,Z=r.z1-.25;
 if(r.kind==='gym')gym(g,y);
 else if(r.kind==='mess'){
  for(let t of [z+1.5,Z-1.5]){box(2.7,4.7,t-.8,t+.8,.08,'#b1aa95',.78);for(let u of [2.85,4.55])for(let v of [t-.65,t+.65])box(u-.08,u+.08,v-.08,v+.08,.78,'#586c6c',0,false);for(let u of [2.35,5.05])for(let v of [t-.5,t+.5]){box(u-.21,u+.21,v-.23,v+.23,.46,'#54777b');let back=u+(u<3?-.227:.227);box(back-.046,back+.046,v-.205,v+.205,.51,'#29485a',.46,false)}}
 }else if(r.kind==='galley'){
  box(5.8,7.06,z,Z,.88,'#919f9f');box(5.8,7.06,z,Z,.065,'#c2c9c3',.88,false);rangeCooker(g,y);
  box(2.15,3.55,Z-1.0,Z,.90,'#c4c9bc');g.box(xx(2.85),y+.96,Z-.48,1,.045,.57,'#73858b');box(5.85,7.05,Z-1.0,Z,1.05,'#b5c3bf',.9);
 }else if(r.kind==='lounge'){box(5.65,7.03,z+.5,Z-.5,.48,'#5e807c');box(6.78,7.05,z+.5,Z-.5,.70,'#496965',.48,false);box(3.15,4.6,m-.65,m+.65,.49,'#987e58');box(2.1,2.6,Z-.2,Z,.70,'#4f6265');g.box(xx(2.35),y+1.19,Z-.16,.42,.60,.07,'#172d35');}
 else if(r.kind==='store'){for(let z0 of [z+.3,Z-.55]){box(4.9,7.04,z0,z0+.44,1.94,'#84928d');for(let h of [.45,.95,1.42])box(4.85,7.06,z0,z0+.44,.065,'#a6ada2',h,false);}}
 else if(r.kind==='medical'){box(5.75,7.03,z,Z,.48,'#b8c7bd');box(5.79,6.99,z+.03,Z-.03,.16,'#e3e9df',.48,false);box(2.2,3.0,z,z+.45,1.65,'#c8d2c9');g.box(xx(2.6),y+1.3,z+.23,.40,.35,.04,'#a34742');}
 else if(r.kind==='bath'){box(6.1,6.85,z,z+.65,.43,'#e2e5dc');g.cyl(xx(6.48),y+.46,z+.32,.28,.10,'#e9ede5',16);box(4.7,5.45,Z-.48,Z,.84,'#c4d1ca');g.box(xx(5.07),y+.87,Z-.24,.65,.07,.40,'#edf0e9');}
 else if(r.kind==='commander'){box(5.5,7.03,z+.12,z+2.20,.35,'#b4bdac');box(5.54,6.99,z+.15,z+2.17,.19,'#d5ddcf',.35,false);box(2.2,3.3,z,z+.65,.78,'#b4a487');let b=r.z1-2.35;walkBox(g,level,-7.38,-4.2,b-.06,b+.06,2.30,'#e0ddd1');walkPartition(g,level,-4.2,b,r.z1,b+1.15);box(6.1,6.85,b+.22,b+.87,.43,'#e2e5dc');g.cyl(xx(6.48),y+.46,b+.55,.28,.10,'#e9ede5',16);box(5.0,5.75,Z-.48,Z,.84,'#c4d1ca');walkRooms.push({...BOX(-7.38,-4.2,b,r.z1),level,name:'Banheiro privativo do comandante'});}
 else if(r.kind==='laundry'){for(let j=0;j<3;j++){let a=z+j*.82;box(6.21,7.02,a,a+.72,.93,'#b9c3c0');g.beam([xx(6.16),y+.51,a+.36],[xx(6.23),y+.51,a+.36],.255,'#40565b',16)}box(2.3,3.65,Z-.61,Z,.82,'#adbeb7');}
 else if(r.kind==='office'){box(4.6,7.05,z,z+.70,.78,'#a29a82');g.box(xx(5.65),y+1.04,z+.32,.78,.47,.11,'#243d44');box(5.4,6.07,z+.86,z+1.48,.50,'#546974');box(6.5,7.05,Z-.80,Z,1.6,'#bcc3b6');}
 else{box(5.75,7.03,z+.12,z+2.20,.35,'#b4bdac');box(5.79,6.99,z+.15,z+2.17,.19,'#d5ddcf',.35,false);box(5.82,6.96,z+.18,z+.57,.12,'#f0efdf',.54,false);box(2.2,2.95,Z-.80,Z,1.75,'#a6b4aa');box(5.64,7.03,Z-.60,Z,.73,'#b4a487');box(6.07,6.78,Z-1.28,Z-.70,.46,'#5f7a7d',0,true);}
}
let builtWalkPlan=false;
// Geometric fittings inspired by the user's deck footage. No operating limits or real vessel procedure implied.
function hazardDisk(g,x,y,z,r){for(let j=0;j<40;j++){let a=r*(j/20-1),b=r*((j+1)/20-1),u=Math.sqrt(Math.max(0,r*r-a*a)),v=Math.sqrt(Math.max(0,r*r-b*b));g.quad([x+a,y,z-u],[x+a,y,z+u],[x+b,y,z+v],[x+b,y,z-v],Math.floor(j/5)%2?'#252e2a':'#dcc342')}}
function stripedPlate(g,x,y,z,w,l,k='#c9b641'){for(let i=0;i<Math.ceil(w/.13);i++){let dx=Math.min(.13,w-i*.13);flatRect(g,x-w/2+i*.13+dx/2,y,z,dx,l,i%2?'#252c27':k)}}
function ringPlane(g,center,rx,ry,r,k,axis='x',steps=18){
 const P=t=>axis==='x'?[center[0],center[1]+rx*Math.cos(t),center[2]+ry*Math.sin(t)]:axis==='z'?[center[0]+rx*Math.cos(t),center[1]+ry*Math.sin(t),center[2]]:[center[0]+rx*Math.cos(t),center[1],center[2]+ry*Math.sin(t)];
 for(let j=0;j<steps;j++)g.beam(P(j*2*Math.PI/steps),P((j+1)*2*Math.PI/steps),r,k,5);
}
function chainLink(g,x,y,z,size,turned=false){ringPlane(g,[x,y,z],size*.45,size*.70,size*.13,'#53625c',turned?'x':'z',12)}
function capstan(g,x,y,z,sg){
 let paint='#9f4d36',metal='#7f7970';g.box(x,y+.075,z,.85,.15,.85,paint);
 g.cyl(x,y+.38,z,.30,.65,paint,18);g.cyl(x,y+.73,z,.44,.13,metal,20);g.cyl(x,y+.82,z,.42,.045,'#cab94a',20);
 hazardDisk(g,x,y+.844,z,.408);
 for(let j=0;j<6;j++){let a=j*Math.PI/3;g.cyl(x+Math.cos(a)*.35,y+.13,z+Math.sin(a)*.35,.037,.05,'#59584e',6)}
}
function mooringWinch(g,x,y,z,sg){
 const rust='#9c513a',steel='#777971',dark='#37433e',yellow='#d9c742',baseY=y+.16;
 g.box(x,baseY,z,3.08,.32,1.91,rust);stripedPlate(g,x,y+.327,z-1.006,3.08,.10);
 // Real drum shape with flanges, shaft and a narrow chain wheel. Visual only.
 let shaft=y+.84;
 const ax=(a,b,r,k,n=20)=>g.beam([x+sg*a,shaft,z],[x+sg*b,shaft,z],r,k,n);
 ax(-1.54,1.54,.11,steel,12);
 ax(-1.24,-.99,.52,rust);ax(-.99,-.83,.43,steel);ax(-.83,-.12,.36,steel);ax(-.12,.02,.43,steel);ax(.02,.14,.52,rust);
 // Fine rope windings, distinct from the chain gypsy.
 for(let j=0;j<11;j++)ax(-.78+j*.059,-.745+j*.059,.382,tint('#a4a056',.8+.25*seed(j+25)),16);
 ax(.31,.37,.48,rust);ax(.37,.59,.39,dark);ax(.59,.67,.48,rust);
 for(let i=0;i<10;i++){let a=i*Math.PI/5,cy=shaft+Math.cos(a)*.43,cz=z+Math.sin(a)*.43;g.box(x+sg*.50,cy,cz,.23,.10,.11,'#69685b')}
 for(let u of [-1.45,1.17]){
  g.box(x+sg*u,y+.48,z,.21,.64,1.25,rust);g.quad([x+sg*u,y+.32,z-.72],[x+sg*u,shaft+.30,z],[x+sg*u,shaft+.30,z+.22],[x+sg*u,y+.32,z+.72],rust);
  g.beam([x+sg*u,shaft,z],[x+sg*(u+.17),shaft,z],.205,dark,12);
 }
 // Gear housing and brake wheel on top.
 oval(g,x+sg*1.12,shaft,z,.32,.42,.42,rust,12,7);
 let bx=x+sg*.69,bz=z-.51;g.beam([bx,y+.36,bz],[bx,y+1.55,bz],.044,steel,10);ringPlane(g,[bx,y+1.55,bz],.27,.27,.035,yellow,'y');
 for(let a=0;a<Math.PI*2;a+=Math.PI/2)g.beam([bx,y+1.55,bz],[bx+Math.cos(a)*.25,y+1.55,bz+Math.sin(a)*.25],.024,yellow,6);
 // Chain links are modeled individually, running to a deck pipe and flange.
 let xx=x+sg*.50,zz=z+.67;
 g.cyl(xx,y+.14,zz+.63,.20,.28,'#494e46',18);g.ring(xx,y+.29,zz+.63,.19,.034,steel);
 for(let i=0;i<5;i++)chainLink(g,xx,y+.32+(4-i)*.125,zz+.15+i*.12,.17,i%2===1);
 for(let i=0;i<4;i++)chainLink(g,xx,shaft+.40-i*.12,z+.12+i*.13,.17,i%2===1);
 // Toolbox and electrical box integrated into machine base.
 g.box(x+sg*1.09,y+.47,z-.67,.42,.32,.38,'#536b6c');g.box(x+sg*1.09,y+.64,z-.67,.47,.055,.42,'#779096');
 for(let j=0;j<4;j++)g.cyl(x-1.28+j*.85,y+.35,z-.76,.045,.07,'#5f5d51',7);
}
// Coordinates are vessel-local (positive Z is the bow). Both side passages
// lead to the same descending flight, not the next set of stairs going up.
const musterZ=PSV.bayFirst-1.91;
function escapeRoute(sign){
 const stair=walkStair(0),x=sign*8.22;
 return [[0,31.6,1],[0,22.03,1],[x,22.03,1],[x,6.87,1],[stair.x,6.87,1],
  [stair.x,stair.to,1],[stair.x,stair.from,0],[stair.x,1.98,0],[0,1.98,0],[0,musterZ,0]];
}
function paintArrow(g,x,y,z,dx,dz,size,paint){
 const point=(f,r)=>[x+(dx*f-dz*r)*size,y,z+(dz*f+dx*r)*size];
 g.quad(point(-.55,-.113),point(-.55,.113),point(.04,.113),point(.04,-.113),paint);
 g.tri(point(.5,0),point(0,-.36),point(0,.36),paint);
}
function paintEscape(g,y,paint){
 for(const side of [-1,1]){
  const path=escapeRoute(side);
  for(let i=0;i<path.length-1;i++){
   const [x,z,level]=path[i],[X,Z,next]=path[i+1];
   if(level!==next||i===2||i===8||side<0&&i!==1&&i!==3)continue;
   const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len;
   const count=Math.ceil(len/3.4);
   for(let n=0;n<count;n++){
    const d=len*(n+.5)/count;
    paintArrow(g,x+d*dx,level?y+.042:3.311,z+d*dz,dx,dz,Math.min(i===0?1.13:.86,len*.81),paint);
   }
  }
 }
 // Painted assembly sign just aft of the bay number, outside the cargo rows.
 const white='#f1ffef',h=3.311;
 flatRect(g,0,h,musterZ,1.52,1.52,white);
 flatRect(g,0,h+.005,musterZ,1.42,1.42,'#008451');
 for(const u of [-1,1])for(const v of [-1,1])
  paintArrow(g,.48*u,h+.011,musterZ+.48*v,-u*Math.SQRT1_2,-v*Math.SQRT1_2,.36,white);
 for(const x of [-.21,0,.21]){
  const z=musterZ-(x===0?.08:0);
  const edge=i=>[x+.073*Math.cos(i*Math.PI/6),h+.015,z-.114+.073*Math.sin(i*Math.PI/6)];
  for(let i=0;i<12;i++)g.tri([x,h+.015,z+.114],edge(i+1),edge(i),white);
  flatRect(g,x,h+.015,z+.105,.155,.23,white);
 }
}
function forecastle(g,Y){
 const edge=[[-8.7,21.45],[8.7,21.45],[6.9,25],[3.45,31],[2.33,32.32],[1.18,33.11],[0,33.4],[-1.18,33.11],[-2.33,32.32],[-3.45,31],[-6.9,25]];
 const green='#266e4e',edgePaint='#d44c2c',safety='#d7bf3f';
 g.poly(edge,Y,green);
 // Bow plating, internal stiffeners, rounded handrail. Open at the accommodation-facing edge.
 for(let i=1;i<edge.length;i++){let a=edge[i],b=edge[(i+1)%edge.length];g.quad([a[0],3.0,a[1]],[b[0],3.0,b[1]],[b[0],Y,b[1]],[a[0],Y,a[1]],'#be4325');g.quad([a[0],Y,a[1]],[b[0],Y,b[1]],[b[0],Y+1.23,b[1]],[a[0],Y+1.23,a[1]],edgePaint);g.beam([a[0],Y+1.27,a[1]],[b[0],Y+1.27,b[1]],.060,'#ba7453',8);
  let n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.95);
  for(let j=1;j<n;j++){let p=interpolate(a,b,j/n),inside=[p[0]*.93,p[1]+(p[1]>28?-.18:.04)];g.tri([p[0],Y+.05,p[1]],[p[0],Y+1.17,p[1]],[inside[0],Y+.05,inside[1]],'#80432f');g.beam([p[0],Y+.03,p[1]],[p[0],Y+1.14,p[1]],.018,'#c07352',5)}
 }
 // The green non-slip forecastle has seam lines, subtle wear and unobstructed yellow walking lane.
 for(let z=22.0;z<31.5;z+=1.2){let w=z<25?6.3:Math.max(1.1,6.3-(z-25)*.77);flatRect(g,0,Y+.008,z,w*2,.025,'#22563e');for(let j=0;j<6;j++){let x=(seed(j*31+z*99)-.5)*w*1.8;flatRect(g,x,Y+.012,z+.2,.028+seed(j+z)*.035,.18+seed(j*7+2)*.37,tint(green,.77+.46*seed(j+z)))}}
 for(let side of [-1,1]){
  flatRect(g,side*.78,Y+.018,26.5,.055,8.9,safety);
  flatRect(g,side*3.55,Y+.018,23.2,4.7,.055,safety);
  capstan(g,side*4.80,Y,23.95,side);capstan(g,side*2.24,Y,29.09,side);
  mooringWinch(g,side*2.70,Y,26.0,side);
  // Forward chain stoppers, stud links and the hawse lip.
  const x=side*3.18;
  g.box(x,Y+.115,27.95,.56,.23,.91,'#8d3524');
  for(const k of [-1,1])g.box(x+k*.22,Y+.335,27.94,.068,.38,.84,'#b53522');
  g.beam([x-.29,Y+.49,28.08],[x+.29,Y+.49,28.08],.064,'#383936',8);
  g.cyl(x,Y+.084,29.52,.31,.168,'#151f20');g.ring(x,Y+.179,29.52,.31,.045,'#c6bc90');
  for(let i=0;i<14;i++){
   const z=27.28+i*.166,y=Y+.33+.062*Math.sin(i*.287)-.13*smooth((i-10)/3);
   ringPlane(g,[x,y,z],.082,.135,.023,i<8?'#d5d2c4':'#55594f',i%2?'x':'y',10);
  }
  const start=[side*1.18,Y+.017,31.62],end=[side*2.49,Y+.017,30.55];
  for(let j=0;j<14;j++)g.beam(interpolate(start,end,j/14),interpolate(start,end,(j+1)/14),.049,j%2?safety:'#1a2622',4);
  // Local control boxes and colored pipe caps mounted outside the clear route.
  for(let j=0;j<2;j++){let x=side*(6.80-j*.31),z=22.92+j*.75;g.box(x,Y+.43,z,.43,.50,.43,j?'#3b7c9d':'#e1e5dc');g.cyl(x,Y+.17,z,.11,.34,'#657c74',9)}
  // Fairlead reinforcement in the inside of the bow side.
  ringPlane(g,[side*5.38,Y+.67,27.6],.30,.32,.062,'#debb42','x',18);
  g.beam([side*3.2,Y+.25,27.32],[side*3.19,Y+.33,27.56],.045,'#888876',6);
  // Compact fixed step/rail near bow, beyond the clearance lane.
  g.box(side*3.94,Y+.15,24.48,.86,.19,.58,'#465d50');stripedPlate(g,side*3.94,Y+.25,24.48,.86,.55);
  if(!builtWalkPlan){obstacleWalk(1,Math.min(side*1.15,side*4.25),Math.max(side*1.15,side*4.25),25.04,26.97);obstacleWalk(1,side*4.80-.46,side*4.80+.46,23.5,24.41);obstacleWalk(1,side*2.24-.44,side*2.24+.44,28.65,29.53);}
 }
 paintEscape(g,Y,safety);
 // Work-lights along the forward face of the accommodation and the bow.
 for(let side of [-1,1]){g.box(side*5.65,Y+1.85,21.57,.65,.32,.22,'#4c5650');g.box(side*5.65,Y+1.85,21.70,.55,.23,.05,'#fff1c4');g.beam([side*5.65,Y+1.55,21.49],[side*5.65,Y+1.80,21.60],.047,'#c7ba9b',6);}
 g.beam([0,Y+1.22,32.35],[0,Y+2.15,32.35],.068,'#7f6854',10);g.box(0,Y+2.21,32.35,.21,.15,.24,'#fff4d9');
}

// The wing wraps around each uptake. Coordinates are shared by the deck,
// guardrail, obstacle footprint and the two outboard manoeuvring cameras.
function bridgeWings(g,y){
 const {inner,outer,aft,fore,start,end,edge}=wingPlan;
 const cream='#f0dfb7',steel='#746f5f',dark='#26323b',ochre='#d7c08a';
 const run=(x1,z1,x2,z2)=>{
  const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/1.72);
  const P=(t,h)=>[x1+t*(x2-x1),y+h,z1+t*(z2-z1)];
  for(let i=0;i<=n;i++)g.beam(P(i/n,0),P(i/n,1.09),.042,cream,6);
  for(const h of [.22,.6,1.08])g.beam(P(0,h),P(1,h),h>1?.048:.029,cream,6);
  g.beam(P(0,-.1),P(1,-.1),.138,cream,4);
 };
 run(-9.1,21.94,9.1,21.94);run(-9.1,7.5,-6.26,7.5);
 run(7.12,6,9.1,6);run(5.86,6,5.86,7.5);
 for(const s of [-1,1]){
  const x=s*(inner+outer)/2,z=(aft+fore)/2,w=outer-inner,l=fore-aft;
  run(s*9.1,s>0?6:7.5,s*9.1,start);run(s*9.1,start,s*edge,start);
  run(s*edge,start,s*edge,end);run(s*edge,end,s*9.1,end);run(s*9.1,end,s*9.1,21.94);
  // Exposed transverse web frames beneath the overhang.
  for(let j=0;j<6;j++){
   const zz=start+.24+j*(end-start-.48)/5;
   g.tri([7.52*s,y-1.02,zz],[7.52*s,y-.23,zz],[(edge-.14)*s,y-.23,zz],ochre);
   g.beam([7.52*s,y-1.02,zz],[(edge-.14)*s,y-.23,zz],.055,cream,4);
  }
  for(const [a,b] of [[start,aft],[fore,end]])flatRect(g,s*8.4,y+.018,(a+b)*.5,2.92,.059,C.yellow);
  flatRect(g,s*(edge-.24),y+.015,z,.06,end-start,C.yellow);
  // Uptake starts on the deck below the bridge. The lower trunk runs
  // between the cabin ports, above the covered side passage.
  g.box(x,y-1.29,z,w,2.59,l,cream);
  g.box(x,y-2.54,z,w+.11,.13,l+.13,ochre);
  g.box(x,y+.12,z,w+.12,.24,l+.14,'#847c60');
  const top=y+5.68;
  const P=(i,h)=>{
   const k=(h-y)/(top-y);
   return [s*(i<2?inner:outer-.13*k),h,(i===1||i===2)?fore-.14*k:aft+.14*k];
  };
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   g.quad(P(i,y+.22),P(j,y+.22),P(j,top),P(i,top),cream);
   g.beam(P(i,top),P(j,top),.041,ochre,5);
  }
  g.quad(P(0,top),P(1,top),P(2,top),P(3,top),steel);
  for(const dx of [-.35,.35]){
   const p=[x+dx,top,z],q=[x+dx,top+1.04,z-.73];
   g.beam(p,q,.224,'#b8aaa0',12);
   g.beam(interpolate(p,q,.52),q,.231,'#423e39',12);
   g.beam(q,V.add(q,[0,.026,-.018]),.192,'#111b20',12);
  }
  // Inspection cover, vent blades, dog handles and funnel badge.
  const X=s*(outer-.01);
  g.box(X,y+1.11,z,.10,1.79,.86,'#aa966e');
  g.box(X+s*.06,y+1.11,z,.05,1.70,.77,cream);
  for(const h of [.56,1.17,1.75])g.box(X+s*.105,y+h,z+.37,.06,.085,.16,steel);
  for(let j=0;j<8;j++)g.box(x,y+.66+.1*j,aft-.012,.91,.065,.08,dark);
  const B=[s*(outer-.067),y+3.87,z];
  ringPlane(g,B,.81,.81,.069,'#354965','x',28);
  const A=(u,v)=>[B[0]+s*.028,B[1]+v,B[2]+u];
  for(let i=0;i<8;i++){
   const j=i*Math.PI/4;
   g.tri(A(0,0),A(.64*Math.sin(j),.64*Math.cos(j)),A(.23*Math.sin(j+.39),.23*Math.cos(j+.39)),'#364e6e');
  }
  for(let j=0;j<3;j++)g.box(X-s*.033,y+2.46+j*.12,z,.031,.058,1.72-j*.32,'#344b67');
  // Outboard pelorus and signalling lamp, clear of the route around the casing.
  g.cyl(s*(edge-.22),y+.52,end-.32,.099,1.04,steel,8);
  g.cyl(s*(edge-.22),y+1.11,end-.32,.18,.14,dark,10);
  g.cyl(s*(edge-.22),y+1.19,end-.32,.156,.025,'#b3d3c5',10);
 }
}
function supportMast(g,top){
 const steel='#263644',trim='#46555b',cream='#f4e4c2',white='#f5f3e9',z=15.4;
 g.box(0,top+.12,z,2.3,.28,2.34,trim);
 g.cyl(0,top+3.68,z,.24,7.36,steel,10);
 for(const side of [-1,1]){
  const x=side*.52;
  g.beam([side*.97,top,z-.7],[x,top+7.13,z],.085,steel,7);
  g.beam([side*.97,top,z+.7],[x,top+7.13,z],.085,steel,7);
  g.beam([side*.24,top,z-.83],[side*.24,top+7.52,z-.83],.031,trim,6);
  rail(g,side*6.43,top+.55,13.83,13.6,'z',cream,.034);
  for(const zz of [9.1,18.63]){
   const xx=side*(zz<10?4.84:3.76),r=zz<10?.53:.71;
   g.cyl(xx,top+.63,zz,.11,1.26,cream,8);
   g.cyl(xx,top+1.27,zz,r,.24,trim,12);
   oval(g,xx,top+1.69,zz,r,r*1.17,r,white,14,8);
   g.cyl(xx,top+1.52,zz,r,.36,white,14);
  }
  for(const [xx,zz,h] of [[5.88,19.23,3.84],[5.94,8.2,3.1],[3.5,12.16,4.31]]){
   g.cyl(side*xx,top+.42,zz,.079,.84,steel,7);g.cyl(side*xx,top+h*.5,zz,.032,h,cream,6);
  }
 }
 for(const zz of [7.04,20.62])rail(g,0,top+.55,zz,12.86,'x',cream,.034);
 for(let i=0;i<23;i++)g.beam([-.24,top+.3+i*.31,z-.83],[.24,top+.3+i*.31,z-.83],.021,steel,5);
 for(const [rise,r] of [[2.69,1.44],[5.53,1.23],[7.29,.94]]){
  const y=top+rise;
  g.cyl(0,y,z,r,.16,steel,10);
  for(let i=0;i<10;i++){
   const P=(j,h,k=1)=>[Math.sin(j*Math.PI/5)*r*k,y+h,z+Math.cos(j*Math.PI/5)*r*k];
   g.beam(P(i,-.75,.4),P(i,0),.034,steel,5);
   g.beam(P(i,0),P(i,.92),.036,steel,5);
   for(const h of [.44,.91])g.beam(P(i,h),P(i+1,h),.025,steel,4);
  }
 }
 g.cyl(0,top+8.99,z,.067,3.52,steel,7);
 for(const [h,w] of [[4.32,2.11],[8.72,3.45],[10.09,2.75]]){
  g.beam([-w,top+h,z],[w,top+h,z],.062,steel,7);
  for(const k of [-1,1]){
   g.beam([0,top+h-1,z],[k*w*.8,top+h,z],.036,steel,6);
   g.cyl(k*w,top+h+.23,z,.034,.54,steel,6);
   g.cyl(k*w,top+h+.54,z,.084,.14,white,7);
  }
 }
 for(const [h,d] of [[1.34,1.93],[4.22,-1.58]]){
  g.beam([0,top+h,z],[0,top+h,z+d],.106,steel);
  g.cyl(0,top+h+.21,z+d,.22,.46,cream,10);
  g.box(0,top+h+.53,z+d,3.41,.21,.34,white);
 }
 for(const h of [16,19.12,21.27])g.cyl(0,h,h===16?20.8:z,.138,.22,cream,10);
}

function accommodation(g){
 // Rebuild collision data only once (render geometry can be recreated after a GPU loss).
 const oldBlocks=walkBlocks.length,oldRooms=walkRooms.length,wall='#deded0',trim='#75887c',green='#347b60';
 for(let level=0;level<4;level++){
  const y=walkLevels[level];
  if(level>0)for(const [a,b,c,d] of platforms[level]){
   g.box((a+b)/2,y-.10,(c+d)/2,b-a,.20,d-c,green);
   g.box((a+b)/2,y-.21,(c+d)/2,b-a,.05,d-c,level===3?'#d8c59f':C.orange);
  }
  const across=(a,b,z)=>rail(g,(a+b)/2,y+.55,z,b-a,'x',C.yellow,.026);
  const along=(x,a,b)=>rail(g,x,y+.55,(a+b)/2,b-a,'z',C.yellow,.026);
  if(level===1){
   across(-9.36,3.22,6);across(5.8,9.4,6);along(-9.36,6,7.52);along(9.4,6,7.52);
   g.box(-5.305,y-.1,6.76,8.11,.20,1.52,green);
  }
  if(level===2){
   across(-1.25,3.22,6.64);along(-1.25,6.64,7.52);along(3.22,1.28,6.64);along(4.48,2.7,7.52);
   across(3.22,7.12,1.28);along(7.12,1.28,2.7);
   for(const x of [3.22,5.03]){
    g.beam([x,3.26,1.32],[x,y-.19,1.32],.075,'#d6c99d',7);
    if(!builtWalkPlan)obstacleWalk(0,x-.08,x+.08,1.24,1.4);
   }
  }
  if(level<3){
   const q=walkStair(level),dy=walkLevels[level+1]-y,n=13,dz=(q.to-q.from)/n;
   for(let j=0;j<n;j++){
    const z=q.from+(j+.5)*dz,h=y+(j+1)*dy/n;
    g.box(q.x,h-.055,z,1.1,.11,Math.abs(dz)+.01,'#334d43');
    for(let k=0;k<8;k++)g.box(q.x-.46+k*.131,h+.009,z,.057,.018,Math.abs(dz)-.018,'#6d8274');
    for(let k=0;k<7;k++)g.box(q.x-.465+k*.155,h+.022,z-Math.sign(dz)*.094,.155,.021,.065,k%2?'#283833':C.yellow);
   }
   for(const x of [q.x0-.07,q.x1+.07]){
    for(const [height,r,c] of [[-.06,.082,C.steel],[.55,.026,'#ccc29e'],[1.03,.043,'#f0cd5c']])
     g.beam([x,y+height,q.from],[x,y+dy+height,q.to],r,c,7);
    for(let j=0;j<=4;j++){const z=q.from+(q.to-q.from)*j/4,h=y+dy*j/4;g.beam([x,h-.06,z],[x,h+1.03,z],.035,'#d5cbb1',7)}
   }
  }
  if(level===3){
   bridgeWings(g,y);
   for(const side of [-1,1]){
    for(const [a,b] of [[7.77,wingPlan.start],[wingPlan.end,21.69]])flatRect(g,side*8.86,y+.008,(a+b)*.5,.06,b-a,C.yellow);
    for(let z=8;z<21;z+=2.6)g.beam([side*7.47,y-.89,z],[side*9,y-.2,z],.069,'#927e60',6);
   }
   flatRect(g,0,y+.008,21.72,17.76,.06,C.yellow);
   for(const side of [-1,1]){
    flatRect(g,side*6.69,y+.01,15,.058,12.69,C.yellow);
    for(let i=0;i<5;i++)g.box(side*7.3,y+.019,8.8+i*2.73,.34,.033,.22,'#30494a');
   }
   g.beam([-3.96,y+.99,21.94],[-3.96,y+1.34,21.94],.045,C.steel);
   g.beam([-3.96,y+1.27,21.94],[-3.96,y+1.25,22.34],.154,'#59626b',12);
   g.beam([-3.96,y+1.25,22.34],[-3.96,y+1.25,22.38],.142,'#ece9d8',12);
   g.append(bridgeCabin());continue;
  }
  // Real walls rather than opaque solid blocks; both camera and player can enter.
  g.box(0,y-.10,14.50,15,.20,14.0,level===0?'#738781':'#82958b');
  g.box(0,y+(level===2?2.33:2.38),14.5,15,level===2?.14:.17,14,wall);
  // Raised non-slip flooring, separated from the painted exterior deck.
  for(let n=0;n<14;n++)g.box(0,y+.028,8+n,14.72,.040,.993,n%2?'#607f81':'#678689');
  for(let sg of [-1,1]){
   portholeWall(g,level,sg,y);
   for(let z of [8.1,13.1,18.1,21.2])g.box(sg*7.56,y+.70,z,.018,1.22,.025,'#a99b78');

   g.box(sg*4.25,y+1.19,7.51,6.50,2.38,.13,'#d6c99d');
   if(level===1)g.box(sg*4.25,y+1.19,21.49,6.50,2.38,.13,'#d6c99d');else g.box(sg*3.75,y+1.19,21.49,7.50,2.38,.13,'#d6c99d');
   for(let z of [7.53,21.48])if(z<8||level===1){g.box(0,y+2.27,z,2.0,.23,.17,wall);for(let a of [-1,1])g.box(a*1.0,y+1.13,z,.11,2.26,.23,trim);}
   for(let z of [7.40])for(let x of [sg*3.1,sg*5.6]){g.box(x,y+1.55,z,1.10,.79,.09,'#88806d');g.box(x,y+1.55,z+(z<8?-.06:.06),.94,.61,.045,'#2d4650');}
   // Preserve a separate corridor outboard of the stair trunk on BE.
   const startGeo=g.d.length,startBlock=walkBlocks.length,startRoom=walkRooms.length;
   // Interior divisions and open room doorways.
   for(let room of roomsFor(level).filter(r=>r.side===sg)){let X=sg*1.20;walkPartition(g,level,X,room.z0,room.z1,room.door);if(room.z0>7.53)walkBox(g,level,Math.min(X,sg*7.38),Math.max(X,sg*7.38),room.z0-.06,room.z0+.06,2.30,wall);
    cabinFurniture(g,level,room);
    if(room.kind==='cabin'||room.kind==='commander')sleepingBerth(g,y,room,level);
    if(level===1){
     const b=room.z0+.37;
     g.box(sg*6.39,y+1.40,b+1,1.28,.15,2.05,'#b4bdac');
     g.box(sg*6.39,y+1.56,b+1,1.17,.16,1.98,'#dae0ce');
     g.box(sg*6.39,y+1.69,b+.21,1.04,.11,.37,'#efede5');
     g.box(sg*6.39,y+1.65,b+1.39,1.1,.06,1.07,'#486c79');
     for(const z of [b+.03,b+2])g.box(sg*5.81,y+.96,z,.07,1.90,.07,trim);
     for(let j=0;j<4;j++)g.box(sg*5.73,y+.3+j*.3,b+1.8,.09,.06,.44,trim);
    }
    // Interior finishing: ceiling lighting, skirting and furnished cabin details.
    {let y=walkLevels[level],sg=room.side,z=(room.z0+room.z1)/2;
    g.box(sg*4.6,y+2.26,z,1.15,.045,.32,'#eaf0e5');
    g.box(sg*7.25,y+.075,z,.055,.15,Math.max(.1,room.z1-room.z0-.2),'#52645c');
    if(room.kind==='bath'){g.box(sg*5.07,y+1.45,room.z1-.27,.63,.65,.035,'#a5c2c5');g.beam([sg*5.07,y+.9,room.z1-.37],[sg*5.07,y+1.02,room.z1-.37],.023,'#aebbb9',10);}
    if(room.kind==='commander'||!['gym','mess','galley','lounge','store','medical','bath','laundry','office'].includes(room.kind)){
      let a=room.z0+.25;g.box(sg*6.35,y+.58,a+.21,1.05,.13,.40,'#eeeae0');g.box(sg*6.35,y+.565,a+1.10,1.12,.07,1.15,'#486c79');
      g.box(sg*7.12,y+1.28,a+.45,.07,.30,.38,'#d7d9cc');
    }}
walkRooms.push({...BOX(Math.min(X,sg*7.38),Math.max(X,sg*7.38),room.z0,room.z1),level,name:room.name});
    g.box(sg*1.115,y+1.66,room.door+.83,.034,.21,.68,'#527367');
    // Graphic room-identification strip, no proprietary plan textures.
    for(let j=0;j<Math.min(room.name.length,12);j++)g.box(sg*1.09,y+1.66,room.door+.56+j*.047,.025,.045+(j%3)*.014,.028,'#d8e3d2');
   }
   if(sg===1){
    const fit=x=>3.62+(x-1.2)*(7.38-3.62)/(7.38-1.2);
    for(let j=startGeo;j<g.d.length;j+=9)g.d[j]=fit(g.d[j]);
    for(const b of [...walkRooms.slice(startRoom),...walkBlocks.slice(startBlock)]){b.x0=fit(b.x0);b.x1=fit(b.x1)}
   }
  }
  for(let z=8.35;z<21.1;z+=2.1){g.box(0,y+2.255,z,.58,.07,.30,'#fff2ce');g.box(0,y+2.31,z,.75,.06,.38,'#a1ada2');flatRect(g,0,y+.008,z,.07,1.3,'#bacbb4');}
  for(let sg of [-1,1])for(let z=9.8;z<20.8;z+=4.65)g.box(sg*4.3,y+2.255,z,1.05,.045,.24,'#fff2ce');
  // Painted deck number on aft facade beside the doorway.
  let digits=[['111','101','101','101','111'],['010','110','010','010','111'],['111','001','111','100','111'],['111','001','111','001','111'],['101','101','111','001','001']];
  g.box(1.77,y+1.64,7.42,.74,.57,.05,'#304e50');for(let i=0;i<2;i++)for(let row=0;row<5;row++)for(let c=0;c<3;c++)if(digits[i?level:0][row][c]==='1')g.box(1.54+i*.26+c*.067,y+1.80-row*.067,7.388,.052,.052,.025,'#edf2d8');
 }
 // Forward weather face. Keep the centre door and the access to the windlasses open.
 const y1=walkLevels[1],knuckle=y1+2.32,cap=walkLevels[3]-.23,paint='#efdeb9';
 for(const side of [-1,1]){
  const X=side*7.57;
  // Keep the full transverse escape lane below the angled overhang.
  g.quad([0,knuckle,21.46],[X,knuckle,21.46],[X,knuckle,22.49],[0,knuckle,22.49],paint);
  g.quad([X,knuckle,21.48],[X,knuckle,22.49],[X,cap,21.71],[X,cap,21.48],paint);
  const x=side*5.51;
  g.beam([x,y1+1.53,21.54],[x,y1+1.53,21.59],.294,'#233942',20);
  ringPlane(g,[x,y1+1.53,21.61],.33,.33,.045,'#988362','z',22);
  g.cyl(side*4.04,y1+.66,21.68,.109,1.3,'#b13a29',8);
  g.box(side*4.04,y1+1.34,21.68,.31,.11,.31,'#d3452b');
 }
 g.box(0,knuckle-.06,21.52,2.12,.13,.21,paint);
 g.quad([-7.57,knuckle,22.49],[7.57,knuckle,22.49],[7.57,cap,21.71],[-7.57,cap,21.71],paint);
 // Deck 01 aft and forecastle, with continuous deck edge and bow bulwark.
 let Y=walkLevels[1];forecastle(g,Y);
 let side=new Geo();sidePassages(side);g.append(side,0,Y-5.32,0);
 g.cyl(deckCrane.x,Y+.64,deckCrane.z,.23,1.28,C.yellow);
 g.beam([deckCrane.x,Y+1.15,deckCrane.z],cranePivot,.17,C.yellow,8);
 if(!builtWalkPlan){obstacleWalk(1,8.88,9.37,9.08,9.62);obstacleWalk(1,-9.25,-8.63,11.10,11.99);}
 for(let sg of [-1,1]){g.box(sg*8.41,Y-.10,21.34,1.94,.20,.93,green);rail(g,sg*9.34,Y+.55,21.34,.97,'z',C.yellow);}
 fitStairs(g);
 // Reuse geometry without accumulating duplicate collision entries on renderer reset.
 if(builtWalkPlan){walkBlocks.splice(oldBlocks);walkRooms.splice(oldRooms)}else builtWalkPlan=true;
}

// Deck 1: original accommodation walkways, based on maritime reference photos.
// Positive local X is boreste. All fittings are visual, independent of the collision hull.
function sidePassages(g){
 const Y=5.32,cream='#ddd4b0',safety='#e1bd39',green='#23734f',orange='#bd4f29',dark='#263435';
 for(let side of [-1,1]){
  let X=v=>side*v,box=(x,y,z,w,h,d,k)=>g.box(X(x),y,z,w,h,d,k),beam=(a,b,r,k,n=6)=>g.beam([X(a[0]),a[1],a[2]],[X(b[0]),b[1],b[2]],r,k,n);
  // Continuous non-slip deck steel, deck edge and overhead weather cover.
  box(8.44,Y-.12,14.1,2.02,.24,13.5,'#3b544d');
  for(let j=0;j<14;j++)box(8.44,Y+.009,7.57+j*.96,2.0,.024,.952,tint(green,.88+seed(j+side*19)*.20));
  box(8.44,Y-.28,14.1,2.04,.14,13.5,orange);
  box(8.02,7.73,17.05,1.11,.15,7.6,cream);
  for(let z=8;z<20.7;z+=1.9){
   if(z>=13.3)box(8.02,7.63,z,1.11,.15,.10,'#8e9990');
   beam([7.55,Y-.7,z],[9.35,Y-.15,z],.065,'#95472d',5);
  }
  // Bulwark on boreste and open guardrail on bombordo (rescue equipment).
  if(side>0){
   box(9.39,Y+.46,14.1,.12,.92,13.5,orange);
   for(let z=7.65;z<20.7;z+=1.12){
    g.tri([X(9.29),Y+.92,z],[X(8.98),Y+.035,z],[X(9.29),Y+.035,z],tint(orange,.81));
    box(9.28,Y+.42,z,.075,.84,.05,tint(orange,1.18));
   }
   beam([9.39,Y+.96,7.35],[9.39,Y+.96,20.85],.052,'#d7753e',8);
  }else{
   for(let z=7.4;z<20.9;z+=1.35)beam([9.34,Y,z],[9.34,Y+1.1,z],.042,cream);
   for(let h of [.18,.58,1.10])beam([9.34,Y+h,7.35],[9.34,Y+h,20.85],.043,cream);
   for(let z=8;z<11;z+=.25)beam([9.33,Y+.18,z],[9.33,Y+.65,z+.25],.012,'#647f88',4);
  }
  // End barriers and handrail on the bulkhead.
  
  beam([7.58,6.10,7.6],[7.58,6.10,20.5],.036,cream);
  for(let z of [8.3,11.4,14.4,17.4,20.1])beam([7.50,6.10,z],[7.61,6.10,z],.039,'#a59e82');
  // Painted safe passage and direction arrows, flush with the deck.
  for(let x of [7.80,8.98])box(x,Y+.025,14.1,.065,.012,12.65,safety);
  for(let z of [10.5,14.1,18.6]){
   box(8.40,Y+.027,z,.23,.012,.68,safety);
   let p=[X(8.40),Y+.034,z-.91];g.tri(p,[X(8.05),Y+.034,z-.27],[X(8.75),Y+.034,z-.27],safety);
  }
  // Drains, pipe clips, welded seams, irregular paint wear.
  for(let z of [8.1,12.0,16.0,20.0]){
   box(9.06,Y+.029,z,.25,.025,.48,'#34433f');for(let j=0;j<5;j++)box(9.06,Y+.045,z-.18+j*.09,.21,.018,.038,'#89928a');
  }
  for(let j=0;j<70;j++){let z=7.55+seed(j*13+side)*12.9,x=7.48+seed(j*9+side)*1.91;box(x,Y+.026,z,.027+seed(j)*.06,.009,.04+seed(j+3)*.18,tint('#386b54',.75+.46*seed(j+18)))}
  // Wall utility lighting; rear-facing deck projectors remain unchanged.
  for(let z of [9.7,13.1,17.5,20.1]){
   box(7.55,7.36,z,.26,.21,.57,'#6e7970');box(7.72,7.30,z,.09,.13,.46,'#fff2c7');
   box(7.55,7.47,z,.32,.06,.67,cream);beam([7.53,7.47,z],[7.53,7.47,z+.65],.024,'#88968b',5);
  }
  // Red fire main with branch, valve and handwheel.
  beam([7.65,5.57,8.15],[7.65,5.57,19.4],.056,'#b93d2f');
  beam([7.65,5.57,11.6],[7.65,6.64,11.6],.069,'#c74733');
  beam([7.65,6.64,11.6],[7.94,6.64,11.6],.07,'#c74733');
  g.ring(X(7.75),6.38,11.6,.13,.024,'#cbb852');box(7.81,6.64,11.6,.12,.15,.15,'#67544b');
  // Exterior louver and a gasketed, dogged watertight door.
  box(7.56,6.78,19.4,.08,.93,.87,'#76867e');for(let j=0;j<9;j++)box(7.63,6.39+j*.09,19.4,.085,.034,.78,'#34423d');
  let doorZ=15.9;
  box(7.55,6.47,doorZ,.11,2.15,1.19,'#3e4a43');box(7.63,6.47,doorZ,.11,2.03,1.07,'#a6aba0');
  for(let z of [doorZ-.50,doorZ+.50])for(let j=0;j<12;j++)box(7.70,5.55+j*.16,z,.024,.12,.086,j%2?'#212d2a':safety);
  for(let y of [5.84,6.44,7.12]){box(7.76,y,doorZ-.43,.13,.11,.18,'#63695f');beam([7.80,y,doorZ-.43],[7.80,y+.12,doorZ-.27],.028,cream);box(7.73,y,doorZ+.51,.13,.21,.10,'#44524b')}
  // Legible stencil on the battery room door (small mesh bitmap, no texture download).
  const letters={B:['110','101','110','101','110'],A:['010','101','111','101','101'],T:['111','010','010','010','010'],E:['111','100','110','100','111'],R:['110','101','110','101','101'],I:['111','010','010','010','111'],S:['111','100','111','001','111'],P:['110','101','110','100','100'],O:['111','101','101','101','111'],L:['100','100','100','100','111']};
  let label=side>0?'BATERIAS':'PAIOL';
  for(let i=0;i<label.length;i++)for(let row=0;row<5;row++)for(let c=0;c<3;c++)if(letters[label[i]][row][c]==='1')box(7.695,6.82-row*.047,doorZ+side*(label.length*.058-(i*4+c)*.029),.012,.041,.025,'#26352e');
  box(7.70,7.24,doorZ,.014,.21,.34,'#e9e6cf');
  for(let j=0;j<4;j++)box(7.713,7.18+j*.035,doorZ,.013,.012,.27,'#697b72');
  // Door swing marking + grated step.
  for(let j=0;j<12;j++){let a=-Math.PI/2+j*Math.PI/12,b=a+Math.PI/12;let q=t=>[X(7.67+.83*Math.cos(t)),Y+.037,doorZ+.83*Math.sin(t)];g.beam(q(a),q(b),.030,j%2?safety:'#24332e',4)}
  box(7.81,Y+.09,doorZ,.48,.12,.90,dark);for(let j=0;j<7;j++)box(7.81,Y+.16,doorZ-.39+j*.13,.45,.025,.043,'#738175');
  if(side>0){
   // Coiled mooring line in a recessed outboard area.
   box(9.10,Y+.065,12.8,.54,.13,.86,orange);g.cyl(X(9.10),Y+.28,12.8,.17,.44,'#5f6d4c',10);
   
   box(9.21,Y+.48,8.9,.21,.5,.59,'#bf602c');box(9.075,Y+.51,8.9,.055,.42,.50,'#d37c44');
   g.ring(X(9.05),Y+.28,8.9,.13,.032,safety);
   for(let j=0;j<4;j++){let z=16.7+j*.79;box(9.12,Y+.29,z,.31,.39,.42,j%2?'#daddd3':'#3f789b');box(9.12,Y+.08,z,.18,.15,.18,'#537066');}
   box(9.02,Y+.07,11.86,.60,.14,.70,orange);
   for(let j=0;j<7;j++){let r=.285-.009*j;g.ring(X(9.02),Y+.14+j*.06,11.86,r,.060,tint('#a1bc50',.84+.20*seed(j+37)))}
   for(let j=0;j<7;j++)g.ring(X(9.10),Y+.13+j*.067,12.8,.27-.009*j,.061,tint('#a5b94f',.83+.16*seed(j+72)));

  }else{
   // White cylindrical life raft, cradle and straps by the open rail.
   let x=X(9.03),z=13.4;
   g.beam([x,Y+.45,z-.78],[x,Y+.45,z+.78],.32,'#e0dfcd',16);
   for(let q of [-1,1]){
    oval(g,x,Y+.45,z+q*.78,.32,.32,.19,'#d3d7cb',10,6);
    box(9.03,Y+.12,z+q*.47,.63,.15,.17,'#485953');
    g.beam([x,Y+.45,z+q*.43],[x,Y+.45,z+q*.51],.337,'#9caa9f',14);
   }

  }
 }
 // Small deck-service davit, winch, hydraulic piston, wire and covered rescue craft.
 let a=[-8.97,6.65,11.55],b=[-12.10,9.30,6.85],f=[-12.10,8.76,6.85],yellow='#ceab4d';
 g.cyl(-8.97,5.98,11.55,.26,1.32,yellow,12);g.cyl(-8.97,5.42,11.55,.42,.20,'#b39a55',12);
 g.beam(a,b,.22,yellow,4);g.box(-8.70,6.93,11.50,.42,.58,.39,'#c5cfcd');g.box(-8.46,6.93,11.50,.075,.18,.23,'#53615a');g.beam([-8.97,6.04,11.55],[-10.17,7.48,9.8],.115,'#aa9048',10);g.beam([-10.17,7.48,9.8],[-10.91,8.17,8.63],.06,'#a8b6b1',10);
 g.beam([-9.28,6.78,11.35],[-8.65,6.78,11.35],.25,'#83745a',12);
 for(let j=0;j<8;j++)g.beam([-9.23+j*.075,6.78,11.35],[-9.19+j*.075,6.78,11.35],.256,'#5a5c50',12);
 g.beam([-8.97,7.07,11.4],b,.026,'#494b46');g.beam(b,f,.026,'#53554e');drawHook(g,f,.63);
 // Folded, dark protective cover over a small rescue boat. Geometry creates actual folds.
 let cx=-9.54,cz=7.0,L=1.95,W=.77,profile=(i,j)=>{let x=(i-4)/4,z=(j-7)/7,round=Math.sqrt(Math.max(0,1-z*z*.63));return[cx+x*W*round,5.43+.47*(1-Math.abs(x))+.30*(1-z*z)+.095*Math.sin(j*2.7+i*1.8)*(1-Math.abs(x)*.5),cz+z*L]};
 g.box(cx,5.36,cz,1.45,.17,3.56,'#535f57');
 for(let i=0;i<8;i++)for(let j=0;j<14;j++)g.quad(profile(i,j),profile(i+1,j),profile(i+1,j+1),profile(i,j+1),tint('#253138',.76+.38*seed(i*17+j)));
 for(let z of [cz-.86,cz+.86]){let peak=[cx,6.25,z];g.beam([cx-W,5.55,z],peak,.025,'#737761',5);g.beam(peak,[cx+W,5.55,z],.025,'#737761',5);g.beam(peak,[cx,5.52,z+.34],.026,'#7f8270',5)}
 return g;
}
// Raised rubbing strakes and painted block lettering follow the flare of the hull.
function outfitting(g,top){
 const type={O:[14,17,17,17,17,17,14],F:[31,16,16,30,16,16,16],S:[15,16,16,14,1,1,30],H:[17,17,17,31,17,17,17],R:[30,17,17,30,20,18,17],E:[31,16,16,30,16,16,31]};
 for(let side of [-1,1]){
  const point=(y,z,offset=.094)=>[side*(9.145*(.9+.1*(y-.2)/3.04)+offset),y,z];
  for(let i=0;i<8;i++)type['OFFSHORE'[i]].forEach((bits,j)=>{
   for(let a=0;a<5;a++)if(bits&(16>>a)){
    let b=a+1;while(b<5&&(bits&(16>>b)))b++;
    const start=-16+side*((i*6+a)-23.5)*.223,end=start+side*(b-a)*.223,y=2.53-j*.193;
    g.quad(point(y,start),point(y,end),point(y-.193,end),point(y-.193,start),'#f6eed9');a=b-1;
   }
  });
  for(let z of [-42,-23,12])for(let j=0;j<8;j++){
   let y=1.04+j*.195;g.beam(point(y,z),point(y,z+(j%2?.15:.36)),.032,'#eee4c9',4);
  }
  for(let i=0;i<Offshore.playerHull.length;i++){
   const a=Offshore.playerHull[i],b=Offshore.playerHull[(i+1)%Offshore.playerHull.length];
   if((a[0]+b[0])*side<=0)continue;
   const edge=(p,y)=>[p[0]*(.9+.1*(y-.2)/3.04)+side*.035,y,p[1]*(.95+.05*(y-.2)/3.04)];
   for(let [y,r,col] of [[2.88,.105,'#333738'],[3.08,.048,'#e4c69b']])g.beam(edge(a,y),edge(b,y),r,col,7);
  }
  for(let z of [-42,-15,3]){
   const p=i=>[side*8.92,4.18+.38*Math.sin(i*Math.PI/10),z+.38*Math.cos(i*Math.PI/10)];
   for(let i=0;i<20;i++)g.beam(p(i),p(i+1),.088,i%5===2?'#fff1c9':'#ef5b1f',6);
  }

 }
}
function transferGate(){
 const g=new Geo();
 g.box(8.84,3.76,-7,.10,1.04,1.48,'#b84b2a');
 rail(g,8.80,4.62,-7,1.48,'z',C.orange);
 return g;
}
function gateOpen(anim){
 return anim?.k==='crew'&&anim.elapsed>=.22*LIFT_DURATION&&anim.elapsed<=.78*LIFT_DURATION;
}
// Rebuild only after a new impact. Move nearby shell vertices together,
// including the waterline, so the plating stays joined at seams.
function applyDents(renderer,s){
 const hits=s.balance?.breaches||[];
 const key=hits.map(h=>[h.side,h.z,h.speed].join('/')).join(',');
 if((renderer.damageKey||'')===key)return;
 const model=ship(),d=model.d;
 for(const hit of hits){
  const severity=Math.min(1,hit.speed/7);
  const center=hit.side===0?(hit.z>0?33.4:-50.5):hit.z;
  for(let i=0;i<d.length;i+=9){
   const x=d[i],y=d[i+1],z=d[i+2];
   if(y>3.4||y< -3.4||Math.abs(z-center)>6)continue;
   const range=hit.side?(x-hit.side*8.75)**2/3.3:x*x/24;
   const k=severity*Math.max(0,1-range-(y-.35)**2/9-(z-center)**2/34)**2;
   if(!k)continue;
   if(hit.side)d[i]-=hit.side*k*1.28;else d[i+2]-=Math.sign(center)*k*1.52;
   d[i+1]+=.17*k*Math.sin(3*x+z);
   for(let c=6;c<9;c++)d[i+c]*=1-.86*k;
  }
 }
 if(renderer.mesh){
  renderer.g.deleteBuffer(renderer.ship.buf);
  renderer.ship=renderer.mesh(model);
 }else renderer.ship=model;
 renderer.bridge=renderer.ship;renderer.damageKey=key;
}
// Both lines can be watched locally. The MNM and spokes share a phase.
function valveTurns(b,i){
 if(!b||b.phase==='idle'||i!==b.src&&i!==b.dst)return 0;
 if(b.phase!=='aligning')return 1;
 return ramp(b.elapsed,i===b.src?0:4.6,i===b.src?3.4:8);
}
function valvePlace(i){return -16.18-.92*i}
function ccmDisplays(s){
 const g=new Geo(),y=walkLevels[-1],b=s.ballast,levels=b?.levels||[60,60,60,60];
 for(let i=0;i<4;i++){
  const z=valvePlace(i),Y=y+1.30,turn=valveTurns(b,i);
  const point=a=>[1.96,Y+.177*Math.sin(a),z-.177*Math.cos(a)];
  g.beam([1.96,Y,z],[2.97,Y,z],.052,'#628689');
  g.box(2.09,Y+.31,z,.08,.104,.26,turn===1?'#54ffbd':turn?'#efc837':'#b34233');
  for(let j=0;j<16;j++)g.beam(point(j*Math.PI/8),point((j+1)*Math.PI/8),.019,'#ee592e',6);
  for(let j=0;j<4;j++)g.beam([1.96,Y,z],point(j*Math.PI/2+turn*Math.PI*2),.016,j?'#c83b28':'#fff1a1',6);
 }
 const values=levels.map(v=>v/120).concat(Offshore.tankPair(s.bulk).map(v=>v/(Offshore.tankPlan[s.bulk?.type]?.capacity||1)),s.engines.map(Number),[Number(s.pump),Number(b?.phase==='running')]);
 for(let i=0;i<10;i++){
  const z=9.43+Math.floor(i/2)*1.35+(i%2?.24:-.24),v=values[i];
  g.box(-5.295,y+1.55,z,.025,.52,.34,'#10262e');
  if(v>0)g.box(-5.272,y+1.30+v*.25,z,.03,.50*v,.28,i<4?'#45e3e3':i<6?'#ffc35c':'#6ff5b4');
 }
 return g;
}
function floodedRooms(s){
 const g=new Geo();
 s.balance.water.forEach((mass,i)=>{
  if(mass<.1)return;
  const [z,Z,,capacity]=Offshore.holds[i],y=walkLevels[-1]+.04+mass/capacity*3.85;
  const width=i===7?4.25:6.3;
  const at=(x,d)=>[x,Math.max(walkLevels[-1],Math.min(3.04,y+x*Math.tan(s.balance.heel)-(d-(z+Z)/2)*s.balance.trim)),d];
  g.quad(at(-width,z),at(-width,Z),at(width,Z),at(width,z),'#39818c');
 });
 return g;
}
function ship(){let g=new Geo();
 g.cyl(0,14.78,20.3,.075,2.38,'#b4b6af',8);
 g.cyl(0,4.34,-50.55,.071,1.87,'#899692',8);
 for(const sign of [-1,1]){
  g.box(sign*8.91,11.85,17.85,.23,.28,.48,'#24363b');
  g.beam([sign*4.78,2.02,28.84],[sign*5.55,2.02,29.1],.4,'#4b4a42',14);
 }
hull(g,Offshore.playerHull,3.24,'#c54426');
 for(const side of [-1,1]){
  const x=side*9.39;
  g.quad([x,3.13,9.38],[x,3.13,21.5],[x,5.73,21.5],[x,5.73,11.15],'#c74327');
  g.quad([x,3.13,21.5],[side*8.7,3.13,21.45],[side*8.7,5.73,21.45],[x,5.73,21.5],'#c74327');
  for(const y of [3.64,5.13])g.beam([x,y,11.2],[x,y,21.5],.084,'#df5b35',5);
  for(let j=0;j<3;j++)g.beam([x,3.13,11.12+3.55*j],[x,5.73,12.27+3.55*j],.064,'#db5938',5);
 }cargoDeck(g);
 aperture(g,escapeFlight,3.20,3.31);aperture(g,innerFlight,3.20,3.31);
 // Visible side plate bands, bow hawse openings and welded reinforcements.
 for(let side of [-1,1]){
  for(let z of [-43,-32,-18,-4,10]){let x=side*9.03;g.box(x,2.92,z,.12,.15,2.4,'#d46b42');}
  for(let z of [23,24.5]){let x=side*(8.94-(z-18)*1.84/7);g.box(x,2.66,z,.12,.59,.72,'#6d3828');g.box(x+side*.07,2.66,z,.045,.38,.52,'#252e2a');}
 }
 // Continuous welded bulwarks follow the actual transom contour, not the old 63 m deck.
 for(let i=0;i<Offshore.playerHull.length;i++){let a=Offshore.playerHull[i],b=Offshore.playerHull[(i+1)%Offshore.playerHull.length];if(a[1]>10||b[1]>10){if(a[1]>10&&b[1]>10)continue;let f=(9.4-a[1])/(b[1]-a[1]);if(a[1]>10)a=[a[0]+(b[0]-a[0])*f,9.4];else b=[a[0]+(b[0]-a[0])*f,9.4]}
 // Split just the starboard bulwark at the personnel access gate.
 const ends=[[a[0]*.967,3.24,a[1]+.12],[b[0]*.967,3.24,b[1]+.12]];
 const [start,end]=ends;
 const panels=start[0]>0&&start[2]<-7.74&&end[2]>-6.26?
  [[start,[start[0],3.24,-7.74]],[[start[0],3.24,-6.26],end]]:[ends];
 for(const [A,B] of panels){
  const U=V.add(A,[0,1.04,0]),W=V.add(B,[0,1.04,0]);
  g.quad(A,B,W,U,'#b84b2a');g.beam(U,W,.10,'#d06739',7);
  const n=Math.ceil(Math.hypot(B[0]-A[0],B[2]-A[2])/2.65);
  for(let j=0;j<=n;j++){
   const P=interpolate(A,B,j/n);g.beam(P,V.add(P,[0,1.03,0]),.06,'#a1462d',5);
   if(Math.abs(P[0])>8.2)g.box(P[0]*.996,3.43,P[2],.10,.24,.72,'#3e4541');
  }
 }}
 for(let side of [-1,1]){
 if(side<0)rail(g,side*8.80,4.62,-19.4,55.7,'z',C.orange);
 else for(const [a,b] of [[-47.25,-7.74],[-6.26,8.45]])rail(g,8.80,4.62,(a+b)/2,b-a,'z',C.orange);
 for(const [rawX,turn,z] of Offshore.lineStations){
  const x=side*Math.abs(rawX),y=turn-.62,level=z>0?1:0;
  g.box(x,y+.055,z,.48,.11,1.12,'#34464a');
  for(const dz of [-.28,.28]){
   g.cyl(x,y+.39,z+dz,.177,.62,'#222d32',14);
   g.cyl(x,y+.71,z+dz,.224,.09,'#303d42',14);
   g.cyl(x,y+.76,z+dz,.185,.025,'#edb542',12);
  }
  if(!builtWalkPlan)obstacleWalk(level,x-.24,x+.24,z-.56,z+.56);
 }
 // Stern fairlead, roller chocks and aft working lamps.
 
 g.box(side*6.8,3.61,-49.42,1.32,.58,.48,'#485859');g.beam([side*6.3,4,-49.4],[side*7.3,4,-49.4],.21,C.steel,12);
 g.beam([side*8.15,4.18,-47.8],[side*8.15,6.75,-47.8],.095,'#b94d2e',7);g.box(side*8.1,6.78,-47.6,.55,.33,.38,C.dark);g.box(side*8.1,6.78,-47.38,.47,.25,.045,'#fff2d0');

 }
 for(let side of [-1,1])for(let i=0;i<4;i++){let z=1+i*1.18;g.beam([side*5.4,3.7,z],[side*7.2,3.7,z],.23,['#c87932','#4c8ab0','#b9bfb2','#b75435'][i],12);g.beam([side*6.15,3.7,z],[side*6.15,4.25,z],.1,C.steel);g.ring(side*6.15,4.33,z,.26,.06,C.rust)}
 const house=new Geo();accommodation(house);
 for(const y of walkLevels)aperture(house,innerFlight,y-.23,y+.09);
 g.append(house);
 for(const side of [-1,1]){
  g.box(side*8.07,3.26,14.94,1.20,.08,12.96,'#317052');
  rail(g,side*8.6,3.86,15.23,12,'z',C.yellow,.033);
 }
 // Mast and exhaust structures atop the deck 03 roof.
 const top=walkLevels[3]+3.05;
 outfitting(g,top);
 supportMast(g,top);
 return g}
function container(k){let g=new Geo();g.box(0,1.3,0,2.5,2.6,6.1,k);for(let s of [-1,1]){for(let z=-2.8;z<3;z+=.35)g.box(s*1.27,1.3,z,.12,2.35,.09,'#756157');for(let x=-1.1;x<=1.1;x+=.28)g.box(x,1.3,s*3.06,.07,2.4,.1,'#716354');for(let z of [-3,3])g.box(s*1.28,1.3,z,.15,2.65,.16,C.steel)}g.box(0,2.65,0,2.65,.13,6.25,k);for(let x of [-.58,.58])g.box(x,1.3,-3.15,.06,2.25,.07,C.steel);return g}
function pipes(){let g=new Geo();g.box(0,.25,0,3.2,.5,7.4,C.steel);for(let s of [-1,1]){for(let z=-3.6;z<3.7;z+=1.2)g.beam([s*1.55,.4,z],[s*1.55,1.6,z],.08,C.yellow);g.beam([s*1.55,1.6,-3.6],[s*1.55,1.6,3.6],.065,C.yellow)}for(let x of [-.9,0,.9])for(let y of [.7,1.15])g.beam([x,y,-3.15],[x,y,3.15],.31,C.steel,12);return g}
function tree(){let g=new Geo();g.box(0,.22,0,3.7,.44,4.2,C.steel);g.cyl(0,1.65,0,.55,2.8,C.yellow);for(let y of [.65,1.2,2.2,2.9]){g.cyl(0,y,0,1,.36,C.dark);g.beam([-1.4,y,0],[1.4,y,0],.25,C.steel,12);for(let s of [-1,1])g.cyl(s*1.3,y+.33,0,.33,.6,C.rust)}for(let x of [-1.55,1.55])for(let z of [-1.75,1.75])g.beam([x,.3,z],[x,3.7,z],.11,C.yellow);return g}
function crane(g,x,y,z,s=26,direction=-1){g.cyl(x,y+1,z,1.4,2,C.orange);g.box(x,y+2.7,z,2.8,1.5,3.4,C.yellow);let a=[x,y+3,z],b=[x+direction*s*.65,y+s*.85,z+s*.2];for(let q of [-.8,.8]){g.beam(V.add(a,[0,0,q]),V.add(b,[0,0,q]),.18,C.yellow);g.beam(V.add(a,[0,1.4,q]),V.add(b,[0,1.2,q]),.18,C.yellow)}for(let i=0;i<10;i++){let p=V.add(a,V.mul(V.sub(b,a),i/10)),q=V.add(a,V.mul(V.sub(b,a),(i+1)/10));g.beam(V.add(p,[0,1.4,-.8]),V.add(q,[0,0,-.8]),.1,C.yellow);g.beam(V.add(p,[0,0,.8]),V.add(q,[0,1.4,.8]),.1,C.yellow)}g.beam(b,[b[0],y+5,b[2]],.06,C.dark);g.cyl(b[0],y+4.8,b[2],.28,.6,C.dark)}
// Loads and crew share an unobstructed upper deck. The crane sockets extend
// through its edge beams to the supporting frames on the lower level.
const workLevel=ship=>ship?18.3:34.6;
const socketZ=ship=>ship?40:25;
const padSlot=i=>({x:i<5?17:11.5,z:((i%5)-2)*8.75});
function workDeck(g,ship){
 const y=workLevel(ship),L=ship?94:56,steel='#536973',white='#d5d7cc',gold='#f4b636';
 g.box(0,y-.42,0,43,.76,L,steel);
 for(const k of [-1,1]){
  g.box(k*14.9,y-.07,0,13,.12,L,'#536264');
  g.box(k*8.16,y,0,1.32,.04,L,'#6c997f');
  g.box(k*20.53,y,0,1.04,.04,L,'#96937b');
  rail(g,k*21.42,y+.56,0,L);
  for(const z of [-24,24]){
   g.box(k*11.55,y+.012,z,2,.028,2,white);
   g.box(k*11.55,y+.033,z,1.82,.018,1.82,'#2f7993');
  }
  for(const z of [-socketZ(ship),socketZ(ship)]){
   const x=k*18;
   g.cyl(x,y-2.41,z,2.13,5.07,steel,16);
   g.cyl(x,y+.12,z,2.54,.24,gold,16);
   for(let m=0;m<8;m++)g.cyl(x+2.28*Math.sin(m*Math.PI/4),y+.285,z+2.28*Math.cos(m*Math.PI/4),.1,.13,C.dark,6);
   g.beam([k*12,y-5.9,z],[x,y-1,z],.45,steel,6);
  }
  for(let i=0;i<10;i++){
   const {x,z}=padSlot(i);
   g.box(x*k,y+.012,z,4.76,.026,8.19,'#356659');
   for(let d of [-1,1]){
    g.box(k*x+d*2.35,y+.04,z,.082,.031,8.15,gold);
    g.box(k*x,y+.04,z+4*d,4.7,.031,.092,gold);
   }
  }
  for(let z=-20;z<=20;z+=8){
   g.cyl(k*5.6,y+2.17,z,1.22,4.34,white,10);
   g.cyl(k*5.6,y+3.63,z,1.25,.38,'#da8236',10);
   g.beam([k*5.6,y+4.3,z],[k*5.6,y+5.68,z],.25,steel);
   g.beam([k*5.6,y+5.68,z],[k*3,y+5.68,z],.25,steel);
   g.box(k*6.6,y+3.9,z,.24,7.8,.24,steel);
   g.beam([k*6.6,y+.04,z],[k*6.6,y+7.5,z+6],.11,steel,5);
  }
  for(let j=0;j<3;j++)g.beam([k*(1+j*1.18),y+5.65,-24],[k*(1+j*1.18),y+5.65,26],.34,[white,'#c19a65','#939c9a'][j],8);
  g.box(k*6.53,y+7.36,0,.45,.43,54,steel);rail(g,k*6.53,y+8.1,0,54);
  for(const z of [-22,-11,0,11,22]){
   g.box(k*6.93,y+4,z,.18,8,.18,white);
   g.box(k*7.4,y+8,z,1.45,.27,.51,'#43505c');
   g.box(k*8.1,y+7.88,z,.12,.32,.59,'#fff8db');
   g.box(k*21.16,y+2.8,z,.115,5.6,.115,steel);
   g.box(k*20.82,y+5.58,z,.86,.21,.58,steel);
   g.box(k*20.82,y+5.44,z,.58,.1,.48,'#fff8db');
  }
 }
 g.box(0,y+7.3,0,13,.4,54,steel);
 for(let z=-20;z<=20;z+=10){
  g.box(0,y+8.45,z,10.3,1.76,6.37,'#bac1bb');
  for(const k of [-1,1]){g.cyl(k*2.46,y+9.41,z,2.1,.25,steel,12);g.cyl(k*2.46,y+9.57,z,1.85,.15,'#253944',12)}
 }
}
function helipad(g,x,y,z){
 g.cyl(x,y,z,10,.68,'#386858',12);g.ring(x,y+.39,z,7.5,.2,C.yellow);
 g.box(x,y+.41,z,5,.09,.65,C.white);
 for(let k of [-1,1])g.box(x+2.55*k,y+.41,z,.78,.09,6.5,C.white);
 for(let i=0;i<12;i++)g.cyl(x+9.6*Math.sin(i*Math.PI/6),y+.47,z+9.6*Math.cos(i*Math.PI/6),.14,.3,'#7bedb7',6);
}
function trussTower(g,x,y,z,dx,h,dz){
 const point=(i,j)=>[x+i*dx/8+(2.6-.24*i)*Math.sin(j*Math.PI*2/3),y+i*h/8,z+i*dz/8+(2.6-.24*i)*Math.cos(j*Math.PI*2/3)];
 for(let i=0;i<8;i++)for(let k=0;k<3;k++){
  const c=i%4<2?'#ce532d':'#e6dfc8';
  g.beam(point(i,k),point(i+1,k),.175,c,5);g.beam(point(i,k),point(i+1,k+1),.105,c,4);
  g.beam(point(i,k),point(i,k+1),.097,c,4);
 }
 g.beam([x,y,z],[x+dx,y+h,z+dz],.38,'#484b4a',7);
}
function platform(){
 const g=new Geo(),red='#b74827',steel='#5a6b77';
 for(let x of [-16,16])for(let z of [-22,22]){
  g.cyl(x,5.8,z,4.2,22.4,red,16);g.cyl(x,12,z,4.24,2.4,'#eda125',16);
 }
 for(let k of [-1,1]){
  for(let d of [-1,1]){
   g.beam([k*16,2,d*22],[k*16,16,-d*22],.95,red);
   g.beam([16*d,2,k*22],[-16*d,16,k*22],.76,red);
  }
 }
 g.box(0,17.6,0,44,2.4,60,red);
 for(let y of [19,24,29]){
  g.box(0,y,0,43,.54,58,steel);
  for(const k of [-1,1]){
   rail(g,k*21.4,y+.8,0,58);
   for(let z=-26;z<28;z+=9){
    g.box(19*k,y+2.93,z,.56,5.87,.51,steel);
    g.beam([k*19,y,z],[k*19,y+5.55,z+8],.16,'#d9d6c4',5);
    g.box(k*12,y+2.21,z,10.6,4,7.7,z<0?'#bbc6c4':'#85989a');
    g.box(k*17.35,y+2.73,z,.07,.94,6.9,'#294757');
    for(const dz of [-2.25,0,2.25])if(seed(y+z+dz+k)>.21)
     g.box(k*17.4,y+2.73,z+dz,.055,.77,1.81,'#735321');
    g.box(k*20.32,y+4.51,z,.37,.14,1.82,'#fff8db');
   }
   for(let j=0;j<3;j++)g.beam([k*18.36,y+1.75+j*.53,-27],[k*18.36,y+1.75+j*.53,27],.175,[C.white,'#de8f30',steel][j],6);
  }
 }
 workDeck(g,false);
 for(let x of [-5,5])for(let z of [18,26])g.box(x,41,z,.57,12.8,.57,steel);
 g.box(0,45.2,21,13,5.7,12,'#d9dacf');g.box(0,46,21,13.15,1.2,12.15,'#365769');
 for(const k of [-1,1])for(let j=-5;j<=5;j+=2){
  g.box(k*6.60,46,21+j,.075,.91,1.55,'#735321');
  g.box(j,46,21+k*6.1,1.55,.91,.075,'#735321');
 }
 helipad(g,0,48.55,22);
 trussTower(g,0,42,-22,0,28,-16);
 return g;
}
function fpso(){
 const g=new Geo(),steel='#515f65',cream='#e2dfcd';
 const shell=[[-18,-80],[18,-80],[22,-70],[22,67],[13,80],[0,87],[-13,80],[-22,67],[-22,-70]];
 hull(g,shell,7.5,'#242f38');g.poly(shell,7.55,steel);
 g.box(0,7.89,0,42,.65,143,steel);
 for(let z=-64;z<47;z+=11){
  for(const d of [-1,1]){
   g.box(d*10,12.2,z,14,8,9.9,cream);
   g.box(d*16,16,z,7.3,.36,10.85,steel);
   for(let k of [-1,1]){
    g.box(d*19,13.2,z+4.8*k,.38,10.3,.42,steel);
    g.beam([d*19,9,z+4.8*k],[d*19,16,z-4.8*k],.16,steel,5);
   }
   g.cyl(d*8,16.1,z,2.6,4.2,'#a4b6ba',10);
  }
 }
 for(const d of [-1,1]){
  rail(g,d*21,8.78,0,140);for(let z=-60;z<60;z+=21)g.cyl(d*22.2,3,z,1.28,5,C.black,9);
  for(let j=0;j<4;j++)g.beam([d*18.1,10+j*1.06,-63],[d*18.1,10+j*1.06,47],.32,[C.white,'#bc743c',steel,C.yellow][j],7);
 }
 workDeck(g,true);
 g.box(0,18.1,61,37,19.8,23,cream);
 for(let y of [11,15,19,23,27]){
  g.box(0,y,61,39,.27,24.6,steel);
  for(const k of [-1,1]){
   for(let z=52;z<73;z+=3.25)g.box(k*18.54,y+2,z,.1,1,1.98,seed(y+z*k)>.26?'#735321':'#26424e');
   for(let x=-15;x<17;x+=3.25)g.box(x,y+2,61+k*11.54,2,1,.1,seed(y+x*k)>.26?'#735321':'#26424e');
  }
 }
 helipad(g,0,28.54,62);
 trussTower(g,0,10,-56,3,44,-34);
 for(let x of [-7,7]){g.cyl(x,24,-50,2.11,13,steel,12);g.cyl(x,29,-50,2.18,2.35,'#be512c',12)}
 return g;
}
function workingBoom(g,base,hook,shore=false,angle=0,open=0){
 const [x,y,z]=base,dx=hook[0]-x,dz=hook[2]-z,r=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
 const gold='#f3ae24',dark='#34424c',white='#f0e4c4',F=localFrame(base,a);
 const hinge=shore?3.6:7.05;
 if(!shore){
  g.cyl(x,y+2.68,z,1.64,5.51,'#ce5b2e',16);
  for(const h of [.39,4.46,5.34])g.cyl(x,y+h,z,1.87,.34,dark,14);
  const cab=new Geo();
  cab.box(0,6.35,-.9,4.05,2.05,6.7,gold);cab.box(0,7.63,-2.1,3.52,1.37,3.67,'#cc7f21');
  cab.box(0,6.61,-4.2,4.32,2.12,1.54,dark);
  cab.box(-1.76,7.88,1.47,1.82,2.58,2.36,white);
  cab.box(-1.76,8.17,1.47,1.87,1.4,2.42,'#244856');
  cab.box(-1.76,9.23,1.47,2.04,.22,2.65,gold);
  g.append(poseGeo(cab,x,y,z,a));
 }
 const A=F(0,hinge,1.3),lift=Math.sqrt(Math.max(0,(shore?55:71)**2-(r-1.3)**2));
 const top=[hook[0],Math.max(hook[1]+3.5,A[1]+Math.max(12,lift)),hook[2]];
 const axis=V.norm(V.sub(top,A)),right=[Math.cos(a),0,-Math.sin(a)],up=V.cross(axis,right);
 const tr=(k,j,t)=>V.add(interpolate(A,top,t),V.add(V.mul(right,k*(.95-.42*t)),V.mul(up,j*(.95-.42*t))));
 for(const k of [-1,1]){
  const peak=F(k,hinge+5,-1.8);
  g.beam(F(k,hinge,.6),peak,.18,gold);g.beam(F(k,hinge,-3.6),peak,.13,gold);
  g.beam(peak,tr(k,1,1),.06,dark,5);
  for(const j of [-1,1])g.beam(tr(k,j,0),tr(k,j,1),.135,gold,5);
  for(let i=0;i<14;i++){
   const v=i%2?1:-1;
   g.beam(tr(k,v,i/14),tr(k,-v,(i+1)/14),.081,gold,4);
   g.beam(tr(v,k,i/14),tr(-v,k,(i+1)/14),.075,gold,4);
  }
  for(const j of [0,1])g.beam(tr(k,-1,j),tr(k,1,j),.15,dark);
  g.beam(V.add(top,[k*.14,0,0]),localFrame(hook,angle)(k*.14,.26,0),.034,dark,5);
 }
 g.beam(tr(-1,0,1),tr(1,0,1),.46,gold,10);
 const block=new Geo();drawHook(block,[0,0,0],1,open);g.append(poseGeo(block,...hook,angle));
}
function platformWalkers(s,t,draw){
 if(Offshore.roughWeather(s))return;
 for(const u of Offshore.allUnits){
  if(Math.abs(s.x-u.x)>240||Math.abs(s.z-u.z)>240)continue;
  const y=workLevel(u.type==='fpso')+.04;
  for(const k of [-1,1])for(const j of [0,1]){
   const a=(t*1.22+j*23+k*7+100)%76;
   const z=19-Math.abs(a-38);
   draw(u.x+k*(j?8.16:20.53),y,u.z+z,a<38?0:Math.PI,t*5.8+j*2+k);
  }
 }
}
function port(){
 const g=new Geo(),q=Offshore.quay;
 // Convert berth coordinates to the legacy yard origin used by portXYZ.
 const X=x=>x-70,mid=(q.start+q.end)/2+100,len=q.end-q.start,w=q.wall-q.back;
 g.box(X(q.wall-w/2),1,mid,w,5,len,'#677678');
 g.box(X(q.wall-w/2),3.6,mid,w,.35,len,'#666e71');
 paving(g,X(q.wall-w/2),3.786,mid,w,len,'#949c9e',9);
 cargoApron(g,pierPlans.bport,X(q.wall),mid);
 paintFloor(g,-106.5,3.799,mid,8.6,len,'#596366');
 for(let z=mid-len/2+4;z<mid+len/2-3;z+=8)paintFloor(g,-106.5,3.815,z,.17,4,'#e8e5d3');
 for(const x of [-110.5,-102.5])paintFloor(g,x,3.816,mid,.15,len,'#efc251');
 g.box(X(q.wall-1.15),3.85,mid,2.3,.4,len,C.yellow);
 for(let along=q.padStart;along<q.end;along+=q.padSpacing){
  const z=along+100,face=X(q.face),wall=X(q.wall);
  // Bracket, rubber blocks, steel panel and bolted vertical wear strips.
  g.box(wall+.12,1.78,z,.25,3.5,3.24,'#434f52');
  for(const y of [1,2.55])g.beam([wall,y,z],[face-.38,y,z],.71,'#212c30',10);
  g.box(face-.36,1.83,z,.36,3.62,q.padLength,'#172429');
  for(const dz of [-.97,0,.97]){
   g.box(face-.09,1.83,z+dz,.18,3.51,.89,'#34454a');
   for(const y of [.52,3.12])g.box(face-.01,y,z+dz,.02,.113,.113,'#79827e');
  }
  for(const side of [-1,1])g.beam([wall,3.62,z+side*2.1],[face-.46,2.4,z+side*1.36],.058,'#414849',5);
  if(!Offshore.lineStations.some(l=>Math.abs(Math.abs(l[4])-Math.abs(along))<1.6))g.cyl(-87,4,z,.55,.65,C.dark);
 }
for(let z=20;z<200;z+=30)for(let x=-173;x<-115;x+=6){g.append(container(['#9e4c3a','#916e3d','#47777a'][Math.abs(x-z)%3]),x,3.8,z);if((x+z)%2===0)g.append(container('#899b97'),x,6.45,z)}g.box(-179,10,180,18,13,38,C.white);g.box(-179,17,180,21,1.5,40,C.steel);return g}

const moved=(id,p)=>{let o=Offshore.worldOffset(id);return [p[0]+o.x,p[1],p[2]+o.z]};
const portXYZ=(x,y,z)=>{let q=Offshore.dockLocal(x+70,z-100);return[q.x,y,q.z]};
// Both faces at Imbetiba share one apron and one crawler. Its track centre,
// painted storage bays, resting loads and moving hook use the same pier frame.
const pierPlans={},craneBases={};
for(const b of Offshore.berths){
 const mac=b.kind==='imbetiba';
 if(!(b.legacy||b.kind==='supply'||mac&&b.id.endsWith('a')))continue;
 const opposite=mac&&Offshore.berthById(b.id.slice(0,-1)+'b');
 const width=mac?-Offshore.pierFrame(b,{x:opposite.wallX,z:opposite.wallZ}).x:17.8;
 const x=-width/2,spacing=mac?2.58:3.1;
 const center=Offshore.pierPoint(b,x,0);
 const key=b.legacy?'port':b.id;
 const base=[center.x,b.height,center.z];
 // Leave the central cross aisle free for the counterweight and the crew.
 const bays=Array.from({length:16},(_,i)=>({
  x:x+(i%2?-spacing:spacing),z:(i%4<2?-1:1)*(11+9.15*Math.floor(i/4))
 }));
 pierPlans[b.id]={b,x,width,base,bays};
 craneBases[key]=base;
}
function workApron(s){return pierPlans[workingPier(s)]||pierPlans.bport}
for(let id of Object.keys(Offshore.missionIds))for(let side of ['leste','oeste'])for(let crane of ['vante','ré']){let c=Offshore.unitCenter(id),sign=side==='leste'?1:-1;craneBases[id+'-'+side+'-'+crane]=[c.x+sign*18,workLevel(Offshore.isFPSO(id)),c.z+(crane==='vante'?1:-1)*socketZ(Offshore.isFPSO(id))]}
function workingPier(s){return s.berthId?.startsWith('im')?s.berthId.slice(0,-1)+'a':s.berthId}
function craneKey(anim){if(anim.unit==='interno'||anim.unit==='port')return anim.unit;return anim.load&&!anim.voyage?'port':anim.unit+'-'+(anim.side||'oeste')+'-'+(anim.crane||'vante')}
function shoreYaw(unit,s){
 return unit==='port'?workApron(s).b.h:0;
}
function shoreCargo(i,unit,s,item){
 if(unit==='port'){
  const {b,bays}=workApron(s),bay=bays[i%bays.length];
  const p=Offshore.pierPoint(b,bay.x,bay.z);
  return [p.x,b.height+.045,p.z];
 }
 const u=Offshore.unitCenter(unit),d=s.approachPlans?.[unit]?.unitSide==='leste'?1:-1;
 if(item?.reference)return [u.x+(item.side==='leste'?1:-1)*11.55,
  workLevel(Offshore.isFPSO(unit))+.069,u.z+(item.crane==='ré'?-24:24)];
 const slot=s.voyage?((item?.direction==='volta'?5:0)+i%5):i%10;
 const {x,z}=padSlot(slot%10);
 return [u.x+d*x,workLevel(Offshore.isFPSO(unit))+.069,u.z+z];
}
// The cargo staged on a unit is derived from the same manifest and operation
// counter as the ship. Exclude the moving item so there is no second copy.
function stagedCargo(s,anim){
 const v=s.voyage;
 if(!v){
  const o=s.serviceOrder,staged=[...(o?.landed||[])];
  if(o?.phase==='work'&&o.pickups.length&&o.pickups[0].unit===o.units[o.index]){
   const c=o.pickups[0],item=Offshore.packStowage(s.stowage,c.type,c.unit,'retorno',c.id);
   if(item)staged.push({item,i:9-o.collected%10,unit:c.unit});
  }
  const seen=new Set();
  return staged.reverse().filter(e=>{
   const key=e.unit+'-'+e.i;
   if(seen.has(key)||anim?.service&&anim.unit===e.unit&&anim.i===e.i)return false;
   seen.add(key);
   const ref=e.unit==='port'&&s.berthId?Offshore.berthTarget(s.berthId,s.berthSide):Offshore.unitCenter(e.unit);
   return e.item.id!==anim?.item?.id&&Offshore.dist(s,ref)<360;
  }).map(e=>({...e,pos:shoreCargo(e.i,e.unit,s,e.item),heading:shoreYaw(e.unit,s)}));
 }
 const resume=s.rotation?.resume;
 const index=resume?.index??v.index;
 const output=[],k=resume?(index===11?'give':index===12?'collect':'supplyOut'):Offshore.current(s)[3],n=resume?.handled??v.handled;
 function batch(list,unit,visible){
  const u=unit==='port'&&s.berthId?Offshore.berthTarget(s.berthId,s.berthSide):Offshore.unitCenter(unit);
  if(!u||Offshore.dist(s,u)>360)return;
  list.forEach((item,i)=>{
   if(!visible(i)||item.id===anim?.item?.id)return;
   output.push({item,i,unit,pos:shoreCargo(i,unit,s,item),heading:shoreYaw(unit,s)});
  });
 }
 if(k==='take')batch(v.out,'port',i=>i>=n&&i<n+workApron(s).bays.length);
 if(k==='landOld')batch(v.initial,'port',i=>i<n);
 if(k==='land')batch(v.back,'port',i=>i<n);
 if(index===16&&s.moored&&!s.rotation?.repair)batch(v.back,'port',()=>true);
 if(index>=10&&index<=14){
  // Platform logistics clear earlier lifts to storage before reusing the pad.
  const landed=index>11?v.out.length:k==='give'?n:0;
  batch(v.out,v.unit,i=>i<landed&&i>=landed+Number(anim?.k==='give')-5);
  batch(v.back,v.unit,i=>index<12?i<5:k==='collect'&&i>=n&&i<n+5);
 }
 return output;
}
// The responders clamp to the outboard handrail on the working side.
// Positions are local to the staged bag, so both renderers share the mounts.
function mountedReferences(g,item){
 const d=item.side==='leste'?1:-1,fore=item.crane==='ré'?-1:1;
 const x=d*(21.42-11.55);
 for(const prism of [false,true]){
  const z=fore*((prism?18:7)-24);
  g.cyl(x,1.05,z,.049,2.14,'#aebdc1',12);
  for(const y of [.51,1.04,1.82])g.cyl(x,y,z,.091,.09,'#34464d',12);
  g.beam([x,1.92,z],[x+d*.37,1.92,z],.08,'#ecae27');
  const X=x+d*.37;
  if(prism){
   g.box(X,2.19,z,.19,.58,.64,'#ff9225');
   g.box(X+d*.115,2.19,z,.054,.44,.52,'#303c44');
   for(const k of [-1,1])for(const l of [-1,1])
    oval(g,X+d*.164,2.19+.1*k,z+.118*l,.062,.092,.096,'#eaffff',10,6);
  }else{
   g.cyl(X,2.28,z,.209,.74,'#f6d441',16);
   for(const y of [1.98,2.6])g.cyl(X,y,z,.224,.107,'#202f39',16);
   g.cyl(X,2.34,z,.215,.16,'#ecfafc',16);
   g.box(X+d*.217,2.12,z,.042,.058,.084,'#41f399');
  }
 }
}
function cargoAtRest(s,anim){
 const entries=stagedCargo(s,anim),ref=s.referenceDelivery;
 if(ref&&anim?.k!=='references'&&Offshore.dist(s,Offshore.unitCenter(ref.unit))<360)
  entries.push({i:-2,item:ref.item,unit:ref.unit,pos:shoreCargo(-2,ref.unit,s,ref.item),heading:0});
 if(!s.stowage)for(let i=0;i<s.cargo.length;i++){
  if(i===anim?.i||s.cargo[i]===1)continue;
  const unit=s.cargo[i]===0?'port':Offshore.cargo[i][1];
  if(Offshore.dist(s,Offshore.unitCenter(unit))>360)continue;
  entries.push({i,unit,pos:shoreCargo(i,unit,s),heading:shoreYaw(unit,s)});
 }
 return entries;
}
function staging(renderer,s,anim,draw){
 const entries=cargoAtRest(s,anim);
 const key=entries.map(e=>[e.item?.id,e.item?.type,e.item?.x,e.i,...e.pos,e.heading].join()).join(';');
 if(renderer.stageKey!==key){
  if(renderer.stageBatch?.buf)renderer.g.deleteBuffer(renderer.stageBatch.buf);
  renderer.stageKey=key;renderer.stageBatch=null;
  if(entries.length){
   const g=new Geo(),origin=entries[0].pos;
   for(const {item,i,pos,heading} of entries){
    const p=V.sub(pos,origin),geo=item?voyageCargo(item):classicCargo(i);
    if(item?.reference)mountedReferences(geo,item);
    g.append(poseGeo(geo,...p,heading));
    parkedSling(g,item,i,p,heading,-Math.sign(item?.x??cargoPositions[i][0])||1);
   }
   renderer.stageBatch=renderer.mesh?renderer.mesh(g):g;renderer.stageOrigin=origin;
  }
 }
 if(renderer.stageBatch)draw(renderer.stageBatch,renderer.stageOrigin);
}
function deckCamera(s,yaw,pitch){let local=(x,y,z)=>[s.x+Math.cos(s.h)*x+Math.sin(s.h)*z,y,s.z-Math.sin(s.h)*x+Math.cos(s.h)*z],eye=local(0,5.08,2.72);return{eye,look:local(Math.sin(yaw)*Math.cos(pitch)*45,5.08+Math.sin(pitch)*45,2.72+Math.cos(yaw)*Math.cos(pitch)*45)}}
const LIFT_DURATION=22;
const liftPhase=p=>p<.12?'Descendo o gato':p<.21?'Pegando a argola':p<.255?'Engate e afastamento':p<.326?'Esticando a eslinga':p<.445?'Içando a carga':p<.63?'Transferindo':p<.749?'Assentando a carga':p<.83?'Folga na eslinga':p<.88?'Desengatando':p<.947?'Guardando a argola':'Recolhendo o gato';
function smooth(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
function interpolate(a,b,k){return a.map((v,i)=>v+(b[i]-v)*k)}
function sideCamera(s,side,yaw=Math.PI,pitch=-.10){
 let x=side*8.42,y=walkLevels[1]+1.70,z=19.85,local=(a,b,c)=>[s.x+Math.cos(s.h)*a+Math.sin(s.h)*c,b,s.z-Math.sin(s.h)*a+Math.cos(s.h)*c];
 return {eye:local(x,y,z),look:local(x+Math.sin(yaw)*Math.cos(pitch)*20,y+Math.sin(pitch)*20,z+Math.cos(yaw)*Math.cos(pitch)*20)};
}
function davitCamera(s,yaw=.67,pitch=-.08){
 // Inspection viewpoint off the port quarter, clear of the stowed hook and boat.
 let x=-15.7,y=walkLevels[1]+2.75,z=1.0,local=(a,b,c)=>[s.x+Math.cos(s.h)*a+Math.sin(s.h)*c,b,s.z-Math.sin(s.h)*a+Math.cos(s.h)*c];
 return {eye:local(x,y,z),look:local(x+Math.sin(yaw)*Math.cos(pitch)*20,y+Math.sin(pitch)*20,z+Math.cos(yaw)*Math.cos(pitch)*20)};
}
function drawHook(g,hook,scale=1,open=0){
 const [x,y,z]=hook,P=(a,b,c)=>[x+a*scale,y+b*scale,z+c*scale],K='#c4a241',steel='#575b56',box=(a,b,c,w,h,d,k)=>g.box(...P(a,b,c),w*scale,h*scale,d*scale,k),beam=(a,b,r,k,n=8)=>g.beam(P(...a),P(...b),r*scale,k,n);
 // Twin steel cheek plates, sheave and pin, grease-darkened swivel.
 for(let side of [-1,1]){
  let A=P(-.25,.13,side*.17),B=P(.25,.13,side*.17),C=P(.17,.40,side*.17),D=P(-.16,.40,side*.17);
  g.quad(A,B,C,D,K);box(0,.10,side*.15,.42,.12,.12,'#8f763b');
  beam([0,.24,side*.16],[0,.24,side*.225],.094,steel,10);
  beam([-.17,.16,side*.18],[-.17,.16,side*.214],.037,'#655337',8);
 }
 beam([0,.24,-.15],[0,.24,.15],.19,'#565950',16);
 beam([0,.42,0],[0,.50,0],.068,steel);
 beam([0,.07,0],[0,-.11,0],.10,K,10);
 for(let j=0;j<12;j++){let a=j*Math.PI/6,b=(j+1)*Math.PI/6;beam([.092*Math.cos(a),-.12+.11*Math.sin(a),0],[.092*Math.cos(b),-.12+.11*Math.sin(b),0],.033,'#9d873f')}
 // Curved load hook with rounded shank and spring-loaded safety latch.
 for(let j=0;j<15;j++){let a=Math.PI*.70+j*Math.PI*1.51/15,b=a+Math.PI*1.51/15;let f=t=>[.09+.17*Math.cos(t),-.29+.17*Math.sin(t),0];beam(f(a),f(b),(.064-.014*j/15),K,9)}
 beam([-.02,-.13,0],[.16-.19*open,-.27-.08*open,0],.026,steel,6);
 // Paint chips are local to the cheeks; actual rigging uses the original connection point.
 for(let side of [-1,1])for(let j=0;j<5;j++)box(-.16+seed(j+8)*.32,.17+seed(j+17)*.13,side*.174,.034,.025,.008,'#665443');
}
// Shared articulated body. Sections along each limb use a stable local frame,
// with elbow and knee poles to keep the joints flexing in the correct plane.
// Static proportions by crew identity. A change of watch, PPE or duty
// must never change the actor. Scale about the soles, keep seated hips fixed.
const builds=[
 [1.04,1.12,'short','full'],[.99,1.02,'wave','stache'],[1.08,.91,'curl','none'],
 [.95,1.07,'crop','chin'],[1.06,.94,'curl','chin'],[.94,1.16,'crop','full'],
 [1.02,1.15,'wave','none'],[.97,.91,'long','stache'],[.98,1.19,'short','full'],
 [1.07,1.02,'crop','stache'],[.96,1.08,'curl','full'],[1.05,.98,'wave','chin'],
 [.93,1.01,'long','none'],[1.01,1.18,'short','none'],[1.03,.90,'curl','none']
];
function portrait(id,look=id){
 const [height,width,style,beard]=builds[(id+7*(look>=90?Math.floor((look-90)/6):0))%builds.length];
 const skin=['#bf7951','#d99b73','#8a5031','#b46a43','#79462e','#e2af88'][look%6];
 const hair=id===8?'#817872':id===0?'#514945':['#2e2420','#403027','#212124','#544138'][look%4];
 return {height,width,style,beard,skin,hair};
}
function crewLook(s,id){
 const n=s.rotation?.team?.[id]?.look;
 return n==null?id:90+n+6*Math.max(0,s.rotation.teamNumber||0);
}
function deckId(s,i){return (Offshore.dutyWatch(s)==='A'?4:6)+i}
function mariner(g,frame,id,station,t,reach=0,grip=null,look=id,eyes=false){
 const deck=station==='deck',eat=station==='meal',cook=station==='cook',sit=eat||['pilot','command','rest'].includes(station);
 const work=deck||station==='engine'||station==='wash',officer=!deck&&id<4;
 const {height,width,style,beard,skin,hair}=portrait(id,look),depth=1+(width-1)*1.47;
 const anchor=sit?.54:0;
 const P=(x,y,z)=>frame(x*width,anchor+(y-anchor)*height,z*depth);
 const target=k=>{
  const [x,y,z]=typeof grip==='function'?grip(k):[grip[0]+k*.088,grip[1]-.03,grip[2]];
  return [x/width,anchor+(y-anchor)/height,z/depth];
 };
 const shirt=deck?(id%2?'#de581f':'#e36621'):cook||id===14?'#f7efdf':work?'#d8652b':officer?'#e9efef':['#286577','#8e5445','#344c73'][id%3];
 const navy='#203345',pants=work?shirt:navy,boot='#1d252a',tape='#d7e2cc',glove=work?'#323e45':skin;
 const n=deck&&grip?14:9,phase=Math.sin(t),stride=deck?phase:0,breath=deck?0:.007*phase;
 const squat=.046*reach,Y=(sit?.541:.898)-squat+.022*stride*stride+breath;
 const lean=.093*reach+(sit?.045:0),H=(x,y,z)=>P(x,Y+y,z+lean*y*1.55);
 function section(rings,color,F=P,N=n){
  const pts=rings.map(([x,y,z,w,d])=>Array.from({length:N},(_,i)=>{const a=i*Math.PI*2/N;return F(x+w*Math.cos(a),y,z+d*Math.sin(a))}));
  // Smooth normals at the silhouette without washing out the seams and cuffs.
  const normals=pts.map((row,j)=>row.map((p,i)=>{
   const tangent=V.sub(row[(i+1)%N],row[(i+N-1)%N]);
   const along=V.sub(pts[Math.min(j+1,pts.length-1)][i],pts[Math.max(0,j-1)][i]);
   const n=V.norm(V.cross(along,tangent));
   return V.dot(n,V.sub(p,row[(i+Math.floor(N/2))%N]))<0?V.mul(n,-1):n;
  }));
  for(let j=1;j<pts.length;j++){
   const rgb=col(Array.isArray(color)?color[j-1]:color);
   const vert=(u,v)=>g.d.push(...pts[u][v],...normals[u][v],...rgb);
   for(let i=0;i<N;i++){
    const k=(i+1)%N;
    vert(j-1,i);vert(j,i);vert(j,k);vert(j-1,i);vert(j,k);vert(j-1,k);
   }
  }
 }
 const ball=(p,x,y,z,c,F=P,m=8)=>oval(g,...p,x,y,z,c,m,5,F);
 const line=(a,b,w,c,F=H)=>g.beam(F(...a),F(...b),w,c,6);
 function sleeve(a,b,profile,c){
  const axis=V.norm(V.sub(b,a)),u=V.norm(V.cross(axis,Math.abs(axis[0])>.91?[0,0,1]:[1,0,0])),v=V.cross(axis,u);
  const f=(x,y,z)=>P(...V.add(interpolate(a,b,y),V.add(V.mul(u,x),V.mul(v,-z))));
  // The axial coordinate runs from joint to joint, the radius follows muscle and cuff.
  section(profile.map(([p,r])=>[0,p,0,r,r]),profile.map(q=>q[2]||c),f);
 }
 function joint(a,b,pole,len){
  const d=V.sub(b,a),u=V.norm(d),p=V.norm(V.sub(pole,V.mul(u,V.dot(pole,u))));
  return V.add(interpolate(a,b,.5),V.mul(p,Math.sqrt(Math.max(0,len*len-V.dot(d,d)*.25))));
 }
 // First person renders the working arms only, clear of the collar and helmet.
 if(!eyes){
  const w=.98+.018*(id%4);
  section([[0,-.123,0,.12,.09],[0,-.07,0,.184,.127],[0,.015,0,.187,.126],[0,.08,0,.167,.116],[0,.118,0,.173,.119],[0,.143,0,.167,.11],[0,.29,0,.204*w,.13],[0,.376,0,.229*w,.129],[0,.43,0,.214*w,.107],[0,.481,0,.091,.077]], [pants,pants,pants,navy,shirt,shirt,work?tape:shirt,shirt,shirt],H,16);
  section([[0,.436,0,.079,.073],[0,.51,0,.067,.069],[0,.566,.012,.063,.055]],skin,H);
  section([[0,.428,0,.119,.105],[0,.488,.005,.083,.082],[0,.495,.005,.079,.079]],tint(shirt,.71),H);
  line([0,.12,.118],[0,.425,.124],.006,tint(shirt,.51));
  if(work){
   line([-.157,.146,.065],[-.11,.148,.097],.007,'#a5a29b');
   line([.057,.232,.127],[.133,.232,.111],.013,'#eee9cf');
   line([.062,.232,.14],[.124,.232,.125],.005,navy);
  }
 }

 for(const k of [-1,1]){
  if(!eyes){
   const u=.1*k,f=Math.max(0,-k*Math.cos(t)),step=deck&&t!==0?.085*f*f:0;
   const hip=[u,Y-.025,0],ankle=[u*1.19,.108+step,sit?.36:k*stride*.265-.018];
   const knee=joint(hip,ankle,[.083*k,0,1],sit?.38:.388);
   sleeve(hip,knee,[[0,.105],[.25,.109],[.57,.092],[.85,.082],[.94,.089],[1,.08]],pants);
   ball(knee,.081,.085,.08,pants);
   sleeve(knee,ankle,[[0,.083],[.18,.09],[.47,.083,work?tape:pants],[.61,.078],[.77,.07],[.86,.078],[1,.063]],pants);
   const [x,y,z]=ankle;
   section([[x,y-.105,z+.053,.083,.154],[x,y-.075,z+.053,.084,.153],[x,y-.029,z+.05,.079,.141],[x,y+.008,z+.022,.072,.105],[x,y+.066,z,.068,.078],[x,y+.089,z,.058,.066]],[boot,'#34404a',boot,boot,boot],P);
   line([u*.55,.263,.13],[u*1.51,.263,.105],.009,tint(shirt,.67));
   line([u*.55,.213,.13],[u*1.51,.213,.105],.006,tint(shirt,.78));
   if(officer)line([u*.93,.467,.01],[u*1.95,.438,.008],.022,navy);
   if(work)line([u*1.28,.343,.112],[u*1.48,.456,.059],.018,tape);
  }
  const shoulder=[.205*k,Y+.391,lean*.62-stride*k*.034];
  const q=(phase+1)*.5,feed=eat&&k>0,stir=cook&&k>0;
  let hand=deck?[.244*k,Y-.156+.392*reach,.10+.365*reach-stride*k*.234]:
   feed?[.069,Y+.328+q*.274,.498-q*.276]:
   stir?[.084+.08*Math.cos(t),Y+.388,.406+phase*.06]:
   [.173*k,Y+(sit?.304:work?.13:.028)+q*.05,sit?.432:work?.354:.263];
  if(grip)hand=target(k);
  const delta=V.sub(hand,shoulder);
  hand=V.add(shoulder,V.mul(delta,Math.min(1,.638/(Math.hypot(...delta)||1))));
  const elbow=joint(shoulder,hand,[.53*k,-1,-.8],.32);
  ball(shoulder,.087,.084,.089,shirt);
  sleeve(shoulder,elbow,[[0,.085],[.24,.086],[.43,.079,work?tape:shirt],[.58,.076],[.84,.067],[1,.063]],shirt);
  ball(elbow,.065,.064,.065,work?shirt:skin);
  sleeve(elbow,hand,[[0,.064],[.28,.069],[.63,.053,work?tape:skin],[.77,.049],[.87,.05,glove],[1,.038]],work?shirt:skin);
  ball(hand,.047,.065,.044,glove);
  ball([hand[0]-.039*k,hand[1]+.016,hand[2]+.014],.02,.039,.022,glove,P,6);
  if(grip)for(let i=-1;i<=2;i++)ball([hand[0],hand[1]+i*.023,hand[2]+.032],.037,.014,.018,'#596260',P,6);
  if(feed)line(hand,[.02,hand[1]+.024,hand[2]+.094-.17*q],.011,'#c9d1cc',P);
  if(stir)line(hand,[hand[0],Y+.18,hand[2]+.1],.014,hair,P);
 }
 if(eyes)return;
 const pitch=reach*.35+(sit?.13:0),F=(x,y,z)=>H(x,.64+Math.cos(pitch)*y-Math.sin(pitch)*z,.038+Math.sin(pitch)*y+Math.cos(pitch)*z);
 const jaw=.078+.004*(id%4);
 section([[0,-.133,.055,.042,.043],[0,-.107,.026,jaw,.089],[0,-.065,.013,.09,.098],[0,-.017,.006,.102,.103],[0,.014,0,.099,.102],[0,.072,-.005,.102,.108],[0,.122,-.009,.081,.092],[0,.148,-.01,.03,.046]],skin,F,16);
 for(let k of [-1,1]){
  ball([k*.098,-.011,0],.018,.035,.024,skin,F);
  ball([k*.039,.01,.095],.018,.007,.007,'#efe3ce',F);
  ball([k*.038,.01,.102],.0065,.0065,.004,'#332622',F);
  line([k*.02,.031,.103],[k*.062,.034,.087],.006,hair,F);
 }
 ball([0,-.015,.105],.018,.032,.025,tint(skin,1.04),F);
 line([-.029,-.071,.106],[.029,-.071,.106],.005,tint(skin,.53),F);
 if(beard==='full'||beard==='chin')section([[0,-.137,.052,.04,.046],[0,-.114,.026,jaw+.005,.092],[0,-.087,.014,.093,.099]],hair,F);
 const helmet=deck||station==='engine',curls=style==='curl';
 if(beard==='full')for(const d of [-1,1]){
  line([d*.097,-.014,.024],[d*.074,-.096,.071],.018,hair,F);
  line([d*.074,-.096,.071],[d*.032,-.116,.097],.022,hair,F);
 }
 if(beard==='stache'||beard==='full')for(const d of [-1,1])line([0,-.047,.113],[d*.047,-.06,.10],.011,hair,F);
 if(!helmet)ball([0,.082,-.022],.109,style==='crop'?.071:.086,.119,hair,F,12);
 if(style!=='crop'){
  ball([0,helmet?-.014:.027,-.064],.101,helmet?.062:style==='long'?.133:.094,.054,hair,F,10);
  for(const d of [-1,1])ball([d*.091,.034,-.016],.022,.046,.054,hair,F);
 }
 if(style==='long')ball([0,-.07,-.132],.072,.072,.071,hair,F,10);
 if(curls||style==='wave'){
  const n=curls?13:7;
  for(let j=0;j<n;j++){
   const a=2*Math.PI*j/n;
   if(helmet&&Math.cos(a)>.35)continue;
   ball([.086*Math.sin(a),helmet?.013:.069+.019*Math.sin(3*a),-.019+.096*Math.cos(a)],
    curls?.033:.045,helmet?.038:.056,.031,hair,F,6);
  }
  if(!helmet&&!cook)ball([0,.13,-.019],.105,curls?.063:.047,.107,hair,F,10);
 }
 if(deck||station==='engine'){
  const shell=id%3===0?'#f2b31b':'#f1eee2';
  section([[0,.052,.016,.129,.145],[0,.064,.016,.133,.153],[0,.071,0,.119,.124],[0,.123,-.006,.105,.109],[0,.167,-.009,.071,.08],[0,.189,-.01,.001,.001]],shell,F,18);
  for(let k of [-1,1]){
   line([.025*k,.182,-.047],[.025*k,.156,.068],.009,shell,F);
   line([.098*k,.05,-.017],[.082*k,-.104,.047],.006,boot,F);
  }
 }else if(cook)ball([0,.121,0],.128,.112,.137,shirt,F,12);
}
function deckWorker(g,base,heading,reach=0,walk=0,grip=null,id=1,look=id,eyes=false){
 const c=Math.cos(heading),a=Math.sin(heading),P=(x,y,z)=>[base[0]+c*x+a*z,base[1]+y,base[2]-a*x+c*z];
 const d=grip&&V.sub(grip,base);
 mariner(g,P,id,'deck',walk,reach,d&&[c*d[0]-a*d[2],d[1],a*d[0]+c*d[2]],look,eyes);
}
const poses=new Map();
function indoorCrew(id,station,phase,look=id){
 const key=id+'-'+station+'-'+phase+'-'+look;
 if(poses.has(key))return poses.get(key);
 const g=new Geo();mariner(g,(...p)=>p,id,station,phase*Math.PI/6,0,null,look);
 if(poses.size>=48)poses.delete(poses.keys().next().value);
 poses.set(key,g);return g;
}
function accommodations(s,t,cam,drawActor=null){
 const g=new Geo();
 if(cam!==10&&cam!==1&&cam!==6)return g;
 const level=cam===10&&typeof walker!=='undefined'?walker.level:3;
 const y=walkLevels[level];
 if(level>=0&&level<3)for(const d of roomDoors)if(d.level===level){
  g.append(poseGeo(cabinLeaf(level),d.x,y,d.z+.60,s.shutDoors?.[d.id]?0:-d.side*Math.PI/2));
 }
 for(const {id,station:k,position:p} of Offshore.crewRoutine(s)){
  function actor(x,z,a,base=0){
   const ph=((Math.floor(t*(k==='meal'?3:4))+id*5)%12+12)%12;
   const shape=indoorCrew(id,k,ph,crewLook(s,id));
   if(drawActor)drawActor(shape,x,y+base,z,a);
   else g.append(poseGeo(shape,x,y+base,z,a));
  }
  if(level===3){
   // The camera is the watch pilot, seated, on the wing or walking.
   // Never leave a duplicate in that seat. The other officer faces the
   // selected end even when using DP or when moving astern.
   const aft=cam===6||cam===10&&typeof walkReturn!=='undefined'&&walkReturn===6;
   if(k==='lookout')actor(3.53,20.74+bridgeOffset,0);
   if(k==='command')actor(pilotSeat.spacing,seatZ(aft)+bridgeOffset,aft?Math.PI:0,pilotSeat.base);
  }else if(level===0){
   if(k==='meal'){
    const table=p<4?9.27:12.35,f=p%4<2?-1:1,z=table+(p%2?.5:-.5),x=f<0?-2.35:-5.05;
    actor(x,z,f*Math.PI/2);
    g.cyl(x+.683*f,y+.881,z,.162,.035,'#fff2d6',12);
    g.cyl(x+.683*f,y+.92,z,.107,.049,'#cd853a',9);
    g.cyl(x+.88*f,y+.943,z+.195,.057,.159,'#9bcacc',8);
    g.box(x+.664*f,y+.875,z-.203,.232,.017,.018,'#c7d1cf');
   }
   if(k==='serve')actor(-5.87,10.82,1.57);
   if(k==='cook')actor(6.06,9.74,1.57);
   if(k==='wash')actor(5.12,12.81,0);
   if(k==='rest')actor(6.67,15.23+(id%2)*1.41,-1.57);
   if(k==='shelter'&&!s.balance?.loss)actor(5.92,19.91,0);
  }else if(level===-1&&k==='engine'){
   if(p===3&&s.ballast?.phase==='aligning'){
    const b=s.ballast,i=b.elapsed<4?b.src:b.dst;
    const z=valvePlace(b.src)+(valvePlace(b.dst)-valvePlace(b.src))*ramp(b.elapsed,3.4,4.6);
    const angle=valveTurns(b,i)*Math.PI*2;
    const hands=(b.elapsed>3.4&&b.elapsed<4.6)?null:k=>[k*.177*Math.cos(angle),1.30+k*.177*Math.sin(angle),.465];
    mariner(g,localFrame([1.495,y,z],Math.PI/2),id,'engine',t,.25,hands,crewLook(s,id));
   }else actor(...[[-3.83,12.16,-1.57],[.39,-5.73,1.57],[-.33,1.41,-1.57],[1.46,-17.56,1.57],[-3.91,14.93,-1.57]][p]);
  }else if(k==='sleep'&&(level===1||level===2)){
   const senior=[0,1,8].indexOf(id);
   if((level===2)!==(senior>=0))continue;
   const n=[2,3,4,5,6,7,9,10,11,12,13,14].indexOf(id),r=roomsFor(level)[senior>=0?senior:Math.floor(n/2)];
   const x=r.side<0?-6.39:6.78,Y=y+.54+(senior<0?n%2:0)*1.10,z=r.z0+.7;
   const face=portrait(id,crewLook(s,id));
   oval(g,x,Y+.232,z,.118,.122,.143,face.skin,8,4);
   oval(g,x,Y+.257,z-.064,.121,.124,.12,face.hair,7,4);
   oval(g,x,Y+.136,z+.88,.275,.155+.012*Math.sin(t*1.57+id),.775,'#386379',10,4);
  }
 }
 return g;
}
// Feet in ship coordinates, independent of crane swing, camera and hull motion.
const deckTracks=new WeakMap();
function holdDeck(s,id,x,z,yaw,phase,t){
 if(!deckTracks.has(s))deckTracks.set(s,new Map());
 deckTracks.get(s).set(id,{x,z,yaw,phase,t});
 return [x,z,yaw,phase,id];
}
function crewCycle(t,s){
 if(s.rescue||Offshore.dockCycle(s))return [];
 const routes=[[-.85,-34+5*Math.sin(t*.27),Math.cos(t*.27)>0?0:Math.PI,t*5.6],[.85,-11+4*Math.sin(t*.21+2),Math.cos(t*.21+2)>0?0:Math.PI,t*5.6+1.6]];
 return Offshore.crewRoutine(s).filter(m=>m.station==='deck').map(({id,position})=>{
  const [x,z,yaw,phase]=routes[position],old=deckTracks.get(s)?.get(id);
  if(!old||Math.abs(old.t-t)>15)return holdDeck(s,id,x,z,yaw,phase,t);
  const dt=Offshore.clamp(t-old.t,0,.28);
  const dx=x-old.x,dz=Math.abs(old.x)>1.22?0:z-old.z;
  const d=Math.hypot(dx,dz),step=Math.min(d,1.52*dt),f=step/(d||1);
  const turn=Offshore.angle((d>.01?Math.atan2(dx,dz):yaw)-old.yaw);
  return holdDeck(s,id,old.x+dx*f,old.z+dz*f,old.yaw+Offshore.clamp(turn,-5*dt,5*dt),old.phase+step*4.5,t);
 });
}
function deckPose(s,id,phase){
 return indoorCrew(id,'deck',Math.round(phase*6/Math.PI)%12,crewLook(s,id));
}
function crewMeshes(){return Array.from({length:8},(_,i)=>{let g=new Geo();deckWorker(g,[0,0,0],0,0,i*Math.PI/4);return g})}
// The quay closes one side of the enclosure. Follow the water side from
// the stern attachment around the bow, reversing the path for recovery.
function boomPath(s){
 const slip=Offshore.slipById(s.slipId),b=Offshore.berthById(s.berthId||'bport');
 const d=(slip?.side||s.berthSide)==='BE'?-1:1;
 const x=slip?11.6:14.5,aft=slip?-52.6:-55.7,wall=slip?9.91:Math.max(9.65,Offshore.pierFrame(b,s).x-.35);
 const short=b?.kind==='imbetiba',aftEye=short?-48.3:aft,foreEye=short?31.2:39;
 const nodes=[[ -wall,aftEye],[-6.2,aft],[6.8,aft],[x-1.4,aft+1.2],[x,-49],[x,19],[x-1,28],[x-3.7,34],[6,38],[1,39.4],[-5,39]];
 if(slip)nodes.push([-9.6,34],[-wall,14]);
 else nodes.push([-wall,foreEye]);
 let total=0;
 for(let i=0;i<nodes.length;i++){
  const p=nodes[i],prev=nodes[i-1];p[0]*=d;
  if(prev)total+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);
  p.push(total);
 }
 function at(f){
  const l=Offshore.clamp(f,0,1)*total;
  let i=1;while(i<nodes.length-1&&nodes[i][2]<l)i++;
  const a=nodes[i-1],b=nodes[i],v=(l-a[2])/(b[2]-a[2]);
  return [a[0]+v*(b[0]-a[0]),a[1]+v*(b[1]-a[1])];
 }
 return {at,total,d,slip};
}
// Keep the launch in its own water frame. It samples the moving water under
// four points of the hull instead of inheriting the moored ship's motion.
function harbourSurface(s,o){
 const c=Math.cos(s.h),a=Math.sin(s.h);
 return (x,z)=>surfaceHeight(o,x*c+z*a,z*c-x*a);
}
function boomBoat(s,path,o){
 const b=s.boom;
 if(!s.moored||!b||!['deploy','recover'].includes(b.phase))return null;
 path=path||boomPath(s);o=o||oceanState(s);
 const water=harbourSurface(s,o),f=Offshore.boomFraction(s),sign=b.phase==='recover'?-1:1;
 const u=b.elapsed/Offshore.boomDuration,edge=1-smooth(Math.min(u,1-u)/.07);
 const start=.054,end=path.slip ? .819 : .94;
 // A little lead on the tow, or a little distance behind the bow roller.
 const p=start+(end-start)*f;
 function track(t){
  const [x,z]=path.at(t);
  const stern=1-smooth((z+55)/7),bow=smooth((z-28)/9);
  return [x+path.d*(path.slip?1.04:2.12)*(1-stern*.70-bow*.84),z-stern*(path.slip?0:1.25)+bow*1.55];
 }
 const [x0,z0]=track(p),A=track(p-.031),B=track(p+.031);
 const aft=p<.45,along=path.slip&&aft;
 const dx=along?path.d*9:0,dz=along?0:(aft?-12:12);
 const x=x0+dx*edge,z=z0+dz*edge;
 const a0=Math.atan2(sign*(B[0]-A[0]),sign*(B[1]-A[1]));
 const a=a0+Offshore.angle(Math.atan2(dx,dz)+(u<.5?Math.PI:0)-a0)*edge;
 const sn=Math.sin(a),cs=Math.cos(a),H=(r,d)=>water(x+r*cs+d*sn,z-r*sn+d*cs);
 const fore=H(0,2.32),back=H(0,-2.32),bb=H(-1.1,0),be=H(1.1,0);
 const pitch=Math.atan2(fore-back,4.64)+.024+.009*Math.sin(4.9*o.t);
 const roll=Math.atan2(be-bb,2.2)+.012*Math.sin(2.35*o.t);
 const up=(fore+back+bb+be+2*H(0,0))/6;
 const forward=[sn*Math.cos(pitch),Math.sin(pitch),cs*Math.cos(pitch)];
 const right=V.add(V.mul([cs,0,-sn],Math.cos(roll)),V.mul(V.cross(forward,[cs,0,-sn]),Math.sin(roll)));
 const normal=V.cross(forward,right);
 function rotate(r,h,d){return [0,1,2].map(i=>right[i]*r+normal[i]*h+forward[i]*d)}
 function point(r,h,d){return V.add([x,up,z],rotate(r,h,d))}
 return {x,z,a,pitch,roll,up,rotate,point,edge,p,sign,advance:.69,approach:edge};
}
function launchCamera(s,aspect){
 const path=boomPath(s),b=boomBoat(s,path);
 if(!b)return null;
 const F=localFrame([s.x,0,s.z],s.h),v=b.z;
 // Follow from the free side. Round the transom and bow without camera cuts.
 const turn=(smooth((v-17)/21)+smooth((v+56)/22)-1)*1.34;
 const scale=Offshore.clamp(1.28/aspect,1.03,3);
 const r=6.8*scale,angle=turn+.34*b.sign;
 const height=path.slip?9.3:3.84+.73*Math.cos(b.p*7);
 return {eye:F(b.x+path.d*r*Math.cos(angle),height+1.15*(scale-1),v+r*Math.sin(angle)),
  look:F(b.x,.91+b.up*.26,v-.42*b.sign)};
}
let launchHull;
function boomSkiff(){
 if(launchHull)return launchHull;
 const g=new Geo(),tube='#293940',white='#f1eee2',safety='#f47622',metal='#a8b6b5',black='#14222b';
 const ribs=[[-3.18,1.16,.5],[-2.45,1.24,.50],[.7,1.24,.53],[1.64,1.14,.58],[2.51,.82,.71],[3.17,.42,.84],[3.58,.033,.93]];
 for(const k of [-1,1]){
  const point=(i,j)=>{const [z,w,h]=ribs[i];return [[0,-.55+.9*smooth((z-1)/2.6),z],[k*w*.86,-.16+(h-.5)*1.4,z],[k*w,h,z],[0,.43,z]][j]};
  for(let i=1;i<ribs.length;i++){
   for(let j=0;j<3;j++)g.quad(point(i-1,j),point(i,j),point(i,j+1),point(i-1,j+1),['#485964',white,'#657777'][j]);
   const a=point(i-1,2),b=point(i,2);
   g.beam(a,b,.308,tube,12);oval(g,...a,.306,.306,.306,tube,10,5);
   g.beam(interpolate(a,b,.13),interpolate(a,b,.24),.317,i%2?safety:'#e5dbb1',12);
   for(const q of [a,b])g.cyl(q[0],q[1]+.32,q[2],.063,.08,black,6);
   g.beam(V.add(a,[0,.36,0]),V.add(b,[0,.36,0]),.028,'#d5c2a2',5);
   g.beam(V.add(a,[k*.282,.048,0]),V.add(b,[k*.282,.048,0]),.041,safety,6);
  }
  g.box(k*.9,.64,-1.68,.27,.5,1.87,white);
  g.box(k*.9,.92,-1.68,.289,.085,1.88,black);
  for(const z of [-2.45,-.96])g.cyl(k*.9,1.20,z,.028,.50,metal,6);
  g.beam([k*.9,1.45,-2.45],[k*.9,1.45,-.96],.034,metal);
  // A-frame and navigation lights.
  for(const z of [-2.8,-2.14])g.beam([k*.96,.73,z],[k*.69,2.63,-2.54],.055,white);
  g.box(k*.71,2.69,-2.52,.22,.18,.18,k<0?'#ed3d32':'#37d987');
  g.box(k*.71,2.79,-2.52,.24,.039,.20,black);
 }
 g.box(0,.09,-3.14,2.32,.89,.12,white);
 g.box(0,.44,-.75,2.14,.055,4.71,'#69787b');
 g.beam([-.78,2.63,-2.54],[.78,2.63,-2.54],.066,white);
 g.cyl(.48,3.22,-2.53,.021,1.24,black,6);
 g.cyl(-.14,2.78,-2.54,.12,.21,safety);
 g.cyl(-.14,2.91,-2.54,.09,.075,'#fffadd');
 // Outboard, transom bracket, lower unit and cooling slots.
 g.box(0,.42,-3.4,.52,.69,.62,'#536169');g.box(0,-.29,-3.68,.28,1.05,.4,tube);
 oval(g,0,.74,-3.65,.46,.53,.51,black,14,8);
 g.box(0,.74,-3.65,.78,.58,.88,black);
 g.box(0,.80,-4.099,.58,.07,.02,'#d14529');
 for(let i=0;i<5;i++)g.box(.396,.69+i*.052,-3.65,.017,.02,.5,metal);
 // Helm console and swept windscreen.
 g.box(.3,.97,.85,.94,1.06,.65,white);g.box(.30,1.5,.85,1.04,.12,.74,black);
 g.box(.42,1.63,.81,.39,.22,.12,tube);g.box(.42,1.63,.745,.32,.18,.025,'#3d92aa');
 for(const x of [-.21,.82])g.beam([x,1.54,1.15],[x,2.04,.93],.032,metal);
 g.beam([-.21,2.04,.93],[.82,2.04,.93],.033,metal);
 g.quad([-.2,1.55,1.15],[.81,1.55,1.15],[.81,1.98,.96],[-.2,1.98,.96],'#376374');
 for(let j=0;j<12;j++){
  const rim=a=>[.29+.19*Math.cos(a),1.34+.16*Math.sin(a),.39+.10*Math.sin(a)];
  g.beam(rim(j*Math.PI/6),rim((j+1)*Math.PI/6),.025,black,5);
  if(j%4===0)g.beam(rim(j*Math.PI/6),[.29,1.34,.39],.02,metal,4);
 }
 g.box(0,.71,2.36,1.30,.55,.72,white);g.box(0,1,2.36,1.33,.07,.76,'#495a62');
 for(const x of [-.76,.76])g.cyl(x,1.19,1.91,.055,.7,metal);
 g.beam([-.75,1.35,1.91],[.75,1.35,1.91],.12,safety,12);
 deckWorker(g,[.32,.47,-.12],0,.4,0,[.29,1.4,.37],3);
 launchHull=g;
 return g;
}
function containmentGeo(s,time){
 if(!s.moored||Offshore.dockCycle(s))return null;
 const f=Offshore.boomFraction(s),path=boomPath(s),o=oceanState(s),water=harbourSurface(s,o);
 const boat=boomBoat(s,path,o);
 if(!f&&!boat)return null;
 const g=new Geo(),t=o.t;
 // A flexible skirt and buoyant continuous collar. Mooring ends stay fast,
 // intermediate floats deflect under current and the passing launch.
 // The launch turns around to recover. Keep the roller on the boom side.
 const side=boat?-path.d*boat.sign:0;
 const roller=boat&&[side*1.49,1.18,boat.sign>0?-2.52:1.83];
 const tow=boat&&boat.point(...roller);
 const join=boat?smooth(1-boat.edge):0;
 const length=boat?f+(boat.p-f)*join:f;
 const n=Math.ceil(path.total/.96);
 function point(p){
  let [x,z]=path.at(p);
  const dist=(length-p)*path.total;
  const slack=Math.sin(p*Math.PI)*Math.min(1,path.slip ? .36 : 1);
  const strain=join*smooth(1-dist/9);
  const swing=slack*(.56*Math.sin(p*18+t*.58)+.24*Math.cos(p*39-t*1.73)+.57*Math.sin(p*8));
  x+=swing*path.d;z+=.44*swing;
  if(strain){x+=(tow[0]-x)*strain;z+=(tow[2]-z)*strain}
  const h=water(x,z)+.17+.042*Math.sin(58*p+2.3*t);
  return [x,h+(tow?tow[1]-h:0)*strain*strain,z];
 }
 let a=point(0);
 for(let i=0;i/n<length;i++){
  const b=point(Math.min(length,(i+1)/n));
  if(Math.hypot(...V.sub(a,b))>.005){
   const lower=q=>V.add(q,[.085*path.d,-1.03,.09]);
   g.quad(a,b,lower(b),lower(a),'#bf4518');
   g.beam(a,b,.253,'#ff7221',8);
   g.beam(V.add(a,[0,.201,0]),V.add(b,[0,.201,0]),.074,'#ffa839',5);
   if(i%4===1)g.beam(a,interpolate(a,b,.16),.262,'#fff3bf',8);
   if(i%8===1)g.cyl(a[0],a[1]+.32,a[2],.10,.18,'#e7491f',7);
  }
  a=b;
 }
 if(boat){
  const q=new Geo(),dir=boat.sign;
  const grip=[side*1.01,1.52+.10*Math.sin(t*3.4),dir>0?-1.94:1.82];
  deckWorker(q,[side*(dir>0?.47:.59),.47,dir>0?-1.47:1.49],side*(dir>0?2.32:.87),.89,0,grip,4);
  const pin=[side*1.05,1.18,roller[2]];
  q.beam([side*1.05,.64,roller[2]],pin,.062,'#acbeba',7);
  q.beam(pin,roller,.085,'#acbeba',7);
  q.beam([roller[0],1.18,roller[2]-.21],[roller[0],1.18,roller[2]+.21],.139,'#ff921b',10);
  q.beam(grip,roller,.031,'#f2d485',6);
  for(let j=0;j<6;j++){
   const stored=1-f;
   if(j<Math.ceil(6*stored))q.beam([-.71,.65+j*.151,-2.87],[.66,.65+j*.151,-2.87],.105,j%2?'#e95411':'#fa9529',8);
  }
  const X=boat.rotate(1,0,0),Y=boat.rotate(0,1,0),Z=boat.rotate(0,0,1);
  for(const geo of [boomSkiff(),q]){
   const d=geo.d,origin=[boat.x,boat.up,boat.z];
   for(let i=0;i<d.length;i+=9){
    for(let j=0;j<3;j++)g.d.push(origin[j]+X[j]*d[i]+Y[j]*d[i+1]+Z[j]*d[i+2]);
    for(let j=0;j<3;j++)g.d.push(X[j]*d[i+3]+Y[j]*d[i+4]+Z[j]*d[i+5]);
    g.d.push(d[i+6],d[i+7],d[i+8]);
   }
  }
 }
 return g;
}
function mooringGeo(s,t,local){
 if(Offshore.dockCycle(s))return null;
 if(!s.mooringOp&&!s.mooringLines?.some(Boolean))return null;
 let g=new Geo(),o=s.mooringOp;
 const face=Offshore.berthById(s.berthId),height=face?.height??(s.slipId?3.32:3.78);
 Offshore.mooringStations(s).forEach(([x,y,z,bx,bz],i)=>{
  let on=s.mooringLines[i]?1:0,active=o?.index===i;
  if(active){let progress=o.waiting?0:Math.min(1,o.elapsed/3.5);on=o.mode==='tie'?progress:1-progress;}
  let from=local(x,y,z),shore=Offshore.dockLocal(bx,bz),to=[shore.x,height+(s.slipId?.86:.9),shore.z],p=from;
  const sign=Math.sign(x),deck=y-.62;
  const lead=local(sign*(i===0?5.36:8.84),deck+(i===0?1.37:1.93),z);
  if(on>.001){
   g.beam(from,lead,.057,'#d9b57a',8);
   p=lead;let end=interpolate(lead,to,on),span=Math.hypot(end[0]-lead[0],end[2]-lead[2]),sag=Math.min(.65,span*.08)+(active&&!o.waiting?.45*Math.sin(Math.PI*on):0);
   for(let j=1;j<=28;j++){let f=j/28,q=interpolate(lead,end,f);q[1]-=sag*Math.sin(Math.PI*f);g.beam(p,q,.055,j%2?'#b8a17a':'#c5ad82',8);p=q;}
  }
  if(active){
   const phase=o.waiting?0:o.elapsed*6,reach=o.waiting?.22:.65+.29*Math.sin(phase);
   const bx=x-sign*(i===0?.94:.16),bz=z+(i===0?.08:1.03);
   const grip=local(x-sign*.13,y+.22,z+(i===0?0:.5));
   deckWorker(g,local(bx,deck+.01,bz),s.h+Math.atan2(x-bx,z-bz),reach,0,grip,deckId(s,i%2),crewLook(s,deckId(s,i%2)));
   g.beam(grip,from,.055,'#c5ad82',10);
   const normal=face?face.h+Math.PI/2:s.slipId?s.h+sign*Math.PI/2:Offshore.dockHeading+Math.PI/2;
   deckWorker(g,[shore.x-1.35*Math.sin(normal),height+.03,shore.z-1.35*Math.cos(normal)],normal,reach,phase*.7);}
 });
 return g;
}
// The original Deck 01 starboard pedestal is part of the hull. The only
// moving assembly is its fixed-length yellow boom, fall and hook.
const deckCrane=Offshore.deckCrane;
const cranePivot=[deckCrane.x,walkLevels[1]+3.25,deckCrane.z];
const craneRest=Math.atan2(-1.40,1.98);
const tenderStation=12.95;
function tenderMotion(k,p,time){
 const approach=k==='crew'?1-smooth(p/.22):0;
 const advance=k==='crew'?smooth((p-.78)/.22):1;
 return {x:12.65+8*approach,z:-5-31*approach+(tenderStation+5)*advance,y:.10*Math.sin(time*2.5),advance,approach}
}
function deckCranePose(anim,time){
 const active=anim?.unit==='interno'&&anim.item?.type==='bag'&&anim.k!=='crew';
 const p=active?Offshore.clamp((time-anim.start)/LIFT_DURATION,0,1):0;
 const tipAt=a=>[deckCrane.x+deckCrane.radius*Math.cos(a),cranePivot[1]+.40,deckCrane.z+deckCrane.radius*Math.sin(a)];
 const restY=cranePivot[1]-.13;
 if(!active){
  const tip=tipAt(craneRest);
  return {tip,hook:[tip[0],restY,tip[2]],bag:null};
 }
 const pier=deckCrane.landing,boat=deckCrane.pickups[anim.i];
 const start=anim.load?boat:pier,end=anim.load?pier:boat;
 const swing=smooth((p-.48)/.24);
 const angle=p<.08?craneRest+(start-craneRest)*smooth(p/.08):
  p>.95?end+(craneRest-end)*smooth((p-.95)/.05):start+(end-start)*swing;
 const tip=tipAt(angle),source=tipAt(start),dest=tipAt(end);
 // Keep the bag on its support until the slings are taut. The tender and
 // its load share the same heave while in contact, including at release.
 const tenderY=1.62+tenderMotion(anim.k,p,time).y;
 const from=anim.load?tenderY:walkLevels[1]+.035,to=anim.load?walkLevels[1]+.035:tenderY;
 const high=walkLevels[1]+1.46;
 const bottom=p<.48?from+(high-from)*smooth((p-.32)/.16):high+(to-high)*smooth((p-.72)/.14);
 const point=p<.48?source:p>.72?dest:tip;
 const bag=[point[0],bottom,point[2]];
 const pick=ramp(p,.14,.215)-ramp(p,.903,.947);
 const tension=ramp(p,.265,.32)-ramp(p,.86,.895);
 const hookY=bottom+1.58+.30*tension;
 const extension=smooth((p-.08)/.12)*(1-smooth((p-.90)/.05));
 const hook=[tip[0],restY+(hookY-restY)*extension,tip[2]];
 const link=[bag[0]-.55*(1-pick),bottom+1.245+.095*pick+.30*tension,bag[2]];
 return {tip,hook,bag,p,link,tension,attached:p>=.215&&p<=.90};
}
function deckCraneAssembly(anim,time=0,s=null){
 const g=new Geo(),{tip,hook,bag,p,link,tension}=deckCranePose(anim,time);
 g.beam(cranePivot,tip,.17,C.yellow,8);
 g.beam(tip,hook,.025,C.dark,8);drawHook(g,hook,.40,bag?ramp(p,.178,.198)-ramp(p,.215,.234)+ramp(p,.895,.90)-ramp(p,.918,.938):0);
 if(!bag)return g;
 g.append(bagModel(!anim.load),...bag);
 for(const x of [-.48,.48])for(const z of [-.35,.35]){
  const a=[bag[0]+x,bag[1]+1.24,bag[2]+z];
  const mid=interpolate(a,link,.5);mid[2]+=.23*Math.sign(z)*(1-tension);
  riggingLine(g,[a,mid,link],.029,'#e38a36',6);
 }
 for(let i=0;i<12;i++){
  const u=k=>[link[0],link[1]+.076*Math.cos(k*Math.PI/6),link[2]+.052*Math.sin(k*Math.PI/6)];
  g.beam(u(i),u(i+1),.017,'#35a678',5);
 }
 const engage=anim.load?ramp(p,.858,.891)-ramp(p,.948,.993):ramp(p,.09,.157)-ramp(p,.218,.268);
 if(s&&!Offshore.roughWeather(s)){
  const x=6.64+.92*engage+.30*engage*(link[0]-bag[0]);
  const z=deckCrane.z+deckCrane.radius*Math.sin(deckCrane.landing);
  for(const side of [-1,1]){
   const base=[x,walkLevels[1]+.03,z+side*(.42+.57*(1-engage))];
   const target=side<0?V.add(link,[-.066,0,0]):V.add(hook,[.024,-.09,0]);
   deckWorker(g,base,Math.PI/2+side*.58,engage,side*Math.PI*engage*2,engage>.03?interpolate(V.add(base,[.26,.95,0]),target,engage):null,deckId(s,side<0?0:1),crewLook(s,deckId(s,side<0?0:1)));
  }
 }
 return g;
}

// Crew launch and shipboard transfers are modelled in the PSV frame.
// The evacuation floats in a horizontal frame independent of the sinking hull.
function rescueView(s,aspect){
 const F=localFrame([s.x,0,s.z],s.h),e=s.rescue,near=e.water||e.stage==='count'||e.stage==='done';
 if(e.stage==='order'||e.stage==='muster'){
  const point=shipMotion(s).point;
  return {eye:point(-.4,10.9,-8.8),look:point(0,4.1,e.stage==='order'?0:1.8*smooth(e.elapsed/3))};
 }
 const scale=Offshore.clamp(.98/aspect,1,1.8),r=near?13:28;
 return {eye:F(20+r*scale,(near?9:15)*scale,-9-r*.38*scale),look:F(near?19:10,near?.3:3,-4)};
}
function swimmerTrack(q,t){
 const j=q.lane,angle=t*.46+j;
 const sx=13+j%3*1.23,sz=-9+Math.floor(j/3)*2.54;
 const x=q.raft===2?20:23,z=q.raft===2?-10:-2;
 const f=q.raft?Offshore.clamp((t-q.start)/(q.finish-q.start-1.45),0,1):0;
 const boarding=q.raft?ramp(t,q.finish-1.45,q.finish):0;
 const seat=q.seat??0,dx=(seat%2-.5)*.7,dz=Math.floor(seat/2)*.54-.85;
 const a=(seat-3.5)*.11;
 const entryX=x-2.32*Math.cos(a),entryZ=z+2.32*Math.sin(a);
 const sway=(1-f)*.24;
 return {x:(sx+sway*Math.sin(angle))*(1-f)+entryX*f+(x+dx-entryX)*boarding,
  z:(sz+sway*Math.cos(angle))*(1-f)+entryZ*f+(z+dz-entryZ)*boarding,
  yaw:Math.atan2(entryX-sx,entryZ-sz),boarding};
}
function survivalScene(s){
 const e=s.rescue,g=new Geo(),o=oceanState(s),a=Math.sin(s.h),c=Math.cos(s.h);
 const height=(x,z)=>surfaceHeight(o,c*x+a*z,-a*x+c*z);
 const orange='#ff691e',ink='#242b2d',t=e.age;
 const craft=[[18,6],[23,-2],[20,-10]];
 function person(x,y,z,swim,i,yaw=0){
  const {skin:k,hair,height:h,width:w}=portrait(i,crewLook(s,i)),p=Math.sin(t*4+i*1.7);
  const F=localFrame([x,y,z],yaw);
  oval(g,0,.18,0,.24*w,.23*h,.19,'#ff941d',8,4,F);
  oval(g,0,.48*h,0,.134,.158,.134,k,8,5,F);
  oval(g,0,.59*h,-.015,.143,.086,.143,hair,8,4,F);
  g.beam(F(-.11,.29,.15),F(.11,.29,.15),.029,'#ffedb5',5);
  if(swim)for(const d of [-1,1]){
   const palm=F(d*.36,.16+.24*Math.max(0,p*d),.22+.34*p*d);
   g.beam(F(d*.16,.23,0),palm,.08,orange,6);oval(g,...palm,.081,.08,.08,k,6,3);
  }
 }
 for(let i=0;i<3;i++){
  const age=t-e.launch[i];
  if(e.launch[i]===null||age<0)continue;
  const [end,z]=craft[i],f=smooth(age/3),x=11+(end-11)*f;
  const y=height(x,z)+.14+(i===0?7:e.fall!=null&&e.launch[i]>=e.fall?-1.2:3.8)*(1-f);
  if(i===0){
   const hull=[[-1.24,-2.85],[1.24,-2.85],[1.24,1.72],[.72,2.67],[0,3.1],[-.72,2.67],[-1.24,1.72]];
   const rim=hull.map(([u,v])=>[x+u,z+v]);g.poly(rim,y+.12,ink);
   rim.forEach(([u,v],j)=>{
    const [w,q]=rim[(j+1)%rim.length];
    g.beam([u,y+.34,v],[w,y+.34,q],.32,orange,9);
    g.beam([u,y+.65,v],[w,y+.65,q],.035,ink,5);
   });
   g.box(x,y+.45,z+1.1,.84,.78,.53,'#eee5cc');g.box(x,y+.56,z-3.01,.58,.94,.58,ink);
   if(age<3)for(const d of [-1,1])g.beam([9,9,z+2*d],[x,y+.7,z+2*d],.035,ink);
  }else{
   const r=.28+1.66*f;
   g.cyl(x,y,z,r,.14,'#272d2d',12);
   for(const h of [.14,.46])g.ring(x,y+h*f,z,r,.08+.16*f,h<.2?ink:orange);
   for(let j=0;j<12;j++){
    const P=(n,k)=>[x+Math.cos(n*Math.PI/6)*r*k,y+f*(k===1?.57:1.82),z+Math.sin(n*Math.PI/6)*r*k];
    if(j!==0&&j!==11)g.quad(P(j,1),P(j+1,1),P(j+1,.47),P(j,.47),j%3?'#fb5d17':'#ff9034');
    if(j%3===0)g.beam(P(j,1),P(j,.47),.04,'#fff2ce',5);
    g.tri(P(j,.47),P(j+1,.47),[x,y+1.98*f,z],orange);
   }
   g.ring(x,y+.44*f,z,r+.22,.035,'#f5e4b7');
  }
  for(let j=0;j<e.safe[i];j++)person(x+((j%2)-.5)*.7,y+.26,z+Math.floor(j/2)*.54-.85,false,e.seats?.[i]?.[j]??j);
 }
 if(e.aboard&&!s.balance?.loss){
  const body=shipMotion(s);
  for(let j=0;j<e.aboard;j++){
   // Keep the 15 places in the clear centre lane while awaiting the boat.
   const row=Math.floor(j/3),col=j%3-1;
   const spread=e.stage==='order'?1:e.stage==='muster'?1-smooth(e.elapsed/3):0;
   const [x,y,z]=body.point(col*(.81+.33*spread),3.32,4.09-row*(.81+1.28*spread));
   const gait=e.stage==='muster'&&row&&e.elapsed<2.9?Math.sin(Math.PI*e.elapsed/3)*Math.sin(e.elapsed*9+j):0;
   const dx=x-s.x,dz=z-s.z;
   const crewId=Offshore.roster.length-e.aboard+j;
   if(y>0)deckWorker(g,[dx*c-dz*a,y,dx*a+dz*c],(1-spread)*Math.PI/2,0,gait,null,crewId,crewLook(s,crewId));
  }
 }
 for(const q of e.swimmers||[]){
  const {x,z,yaw,boarding:b}=swimmerTrack(q,t);
  const y=height(x,z)+Math.max(0,3-3*(t-e.fall)**2)+.4*b+.78*Math.sin(b*Math.PI);
  person(x,y,z,b<.3,q.id,yaw*(1-b));
 }
 return g;
}

function launchScene(s,anim,time){
 if(Offshore.roughWeather(s))return new Geo();
 const g=new Geo(),k=Offshore.current(s)[3];
 const p=anim?Offshore.clamp((time-anim.start)/LIFT_DURATION,0,1):0;
 const {x,y,z}=tenderMotion(k,p,time);
 const hull=[[-2.55,-8],[2.55,-8],[2.55,5],[1.6,8],[0,9.3],[-1.6,8],[-2.55,5]];
 const ring=hull.map(([a,b])=>[x+a,z+b]);
 g.poly(ring,1.6+y,'#60757a');
 ring.forEach(([a,b],i)=>{
  const [c,d]=ring[(i+1)%ring.length];
  g.quad([a,-.55,b],[a,1.6+y,b],[c,1.6+y,d],[c,-.55,d],'#204563');
  for(const h of [1.3,1.95])g.beam([a,h+y,b],[c,h+y,d],h<1.4?.17:.05,h<1.4?'#171e23':'#eeeeea');
  g.beam([a,1.6+y,b],[a,1.95+y,b],.05,'#eeeeea');
 });
 for(const sign of [-1,1])for(let i=-6;i<6;i+=2.5)g.beam([x+sign*2.55,1.08+y,z+i],[x+sign*2.55,1.7+y,z+i],.21,'#232933');
 g.box(x,2.8+y,z+3.3,4.2,2.4,5.3,'#f2eee3');
 g.box(x,3.4+y,z+3.3,4.28,.94,5.4,'#244356');
 for(let i=1;i<=6;i++)g.box(x,3.4+y,z+i,4.34,1,.11,'#f7f4e8');
 g.box(x,4.1+y,z+3.3,4.65,.24,5.8,'#f58e2c');
 g.cyl(x,5+y,z+3,.06,1.8,'#fff5e0');g.box(x,5.8+y,z+3,1.3,.21,.35,'#ece7d3');
 if(gateOpen(anim)){
  const {inbound,walkers}=Offshore.crewExchange(p);
  const h=1.65+y;
  // Keep the passage aft of the launch cabin and out of the crane's arc.
  for(const sign of [-1,1]){
   const b=-7+sign*.48;
   g.beam([8.5,3.27,b],[10.7,h-.08,b],.065,'#cbb998');
   g.beam([8.5,4.24,b],[10.7,h+.89,b],.035,'#e8bc4c');
   for(const [a,j] of [[8.5,3.27],[10.7,h-.08]])g.beam([a,j,b],[a,j+.97,b],.035,'#e8bc4c');
  }
  g.quad([8.5,3.34,-7.48],[8.5,3.34,-6.52],[10.7,h,-6.52],[10.7,h,-7.48],'#b5aaa0');
  for(const {t,u,id} of walkers){
   const a=11.8-4.8*u,r=Offshore.clamp((10.7-a)/2.2,0,1);
   deckWorker(g,[a,h+(3.35-h)*r,-7],inbound?-Math.PI/2:Math.PI/2,0,t*24,null,id,crewLook(s,id));
  }
 }
 deckWorker(g,[x+1.4,1.65+y,z-1.4],-Math.PI/2,.15);
 for(let i=0;i<2;i++){
  if(k!=='crew'&&(k!=='stores'||i<s.voyage.handled||i===s.voyage.handled&&anim))continue;
  const angle=deckCrane.pickups[i];
  g.append(bagModel(false),x-12.65+deckCrane.x+deckCrane.radius*Math.cos(angle),1.62+y,
    z-tenderStation+deckCrane.z+deckCrane.radius*Math.sin(angle));
 }
 if(k==='waste'&&!anim)g.append(bagModel(true),Offshore.bagLanding.x,walkLevels[1]+.035,Offshore.bagLanding.z);
 return g;
}
function bagModel(waste){
 const g=new Geo();g.cyl(0,.61,0,.67,1.22,waste?'#3f5755':'#e5dbb5',10);
 for(const x of [-.48,.48])for(const z of [-.35,.35])g.beam([x,.14,z],[x,1.24,z],.05,'#df8333');
 return g;
}
function instrumentBag(){
 const g=new Geo(),blue='#153e64',white='#fffbdf';
 g.cyl(0,.68,0,.659,1.31,'#ed9720',16);
 for(const y of [.11,1.29])g.cyl(0,y,0,.675,.14,blue,16);
 for(const y of [.36,1])g.cyl(0,y,0,.666,.075,white,16);
 for(const d of [-1,1]){
  for(const k of [-1,1])g.beam([d*.46,.1,k*.46],[d*.525,1.49,k*.525],.052,blue);
  const label=(u,h,w,l)=>g.box(d*.692,h,-u,.02,l,w,white);
  g.box(d*.663,.68,0,.036,.43,.7,blue);
  for(const u of [-.14,.14]){
   label(u+d*.079,.68,.05,.302);
   for(const y of [.81,u*d>0?.55:.68])label(u,y,.19,.045);
   label(u-d*.087,u*d>0?.68:.74,.049,u*d>0?.21:.125);
  }
 }
 return g;
}
function waitingBag(s,anim){
 if(anim||!s.dp)return;
 const job=Offshore.referenceBag(s)?.anim,item=job&&!job.load&&job.item;
 if(!item)return;
 const g=new Geo(),pos=[item.x,3.30,item.z];
 g.append(instrumentBag(),...pos);parkedSling(g,item,-2,pos,0,-Math.sign(item.x));
 return g;
}
function voyageCargo(c){
 if(c.reference)return instrumentBag();
 if(c.type==='bag')return bagModel(c.id.startsWith('waste'));
 const g=stowageGeo({stowage:[{...c,x:0,z:0}]},null,true);
 for(let i=1;i<g.d.length;i+=9)g.d[i]-=3.30;
 return g;
}

// A sling belongs to its load. Local coordinates persist from rest to hand,
// hook, tensioned lift and back to rest. The cargo mesh has no rigging baked in.
const ramp=(v,a,b)=>smooth((v-a)/(b-a));
function tackleSpec(item,i,side){
 const type=item?.type||['container','container','pipes','tree','reefer'][i];
 const [w,h,l]=({container:[1.26,2.74,3.02],reefer:[1.26,2.74,3.02],pipes:[1.55,1.65,3.59],tree:[1.55,3.75,1.75]})[type]||[item.w/2-.15,1.49,item.l/2-.15];
 return {w,h,l,side,edge:w+(type==='tree'?.35:.16),rest:Math.min(1.04,h-.28)};
}
function localFrame(pos,a){
 const c=Math.cos(a),s=Math.sin(a);
 return (x,y,z)=>[pos[0]+x*c+z*s,pos[1]+y,pos[2]-x*s+z*c];
}
function masterLink(spec,pick=0,tension=0){
 const {h,side:d,edge,rest}=spec;
 const rise=ramp(tension,0,.66),center=ramp(tension,.47,1);
 return [d*(edge+.29*pick)*(1-center),rest+(1.30-rest)*pick+(h+.66-1.3)*rise+2.53*center,0];
}
function sling(g,spec,link,tension=0,F=(...v)=>v){
 const {w,h,l,side,edge}=spec,metal='#344349',silver='#a6aba4',green='#30b989';
 const beam=(a,b,r,c)=>{if(Math.hypot(...V.sub(a,b))>.001)g.beam(F(...a),F(...b),r,c,5)};
 for(const u of [-1,1])for(const v of [-1,1]){
  const a=[w*u,h,l*v],end=[link[0],link[1]-.123,.047*v];
  // Contact with the rim supports slack legs until the ring clears the top.
  const lift=ramp(tension,.31,.94);
  const rim=[side*(edge-.023),h+.058,v*(.32+.095*u)];
  const bend=interpolate(rim,interpolate(a,end,.62),lift);
  let prev=a;
  for(let j=1;j<=10;j++){
   const f=j<=6?j/6:(j-6)/4;
   const b=j<=6?interpolate(a,bend,f):interpolate(bend,end,f);
   const bow=Math.sin(f*Math.PI)*(1-lift);
   if(j<=6){
    b[0]-=side*bow*(u===side?.39:.16);
    b[1]+=bow*(.066+.015*u);
   }else{
    b[0]+=side*bow*(.10+.04*u);
    b[1]-=bow*.075;
   }
   beam(prev,b,.024,metal);prev=b;
  }
  beam([a[0],h-.105,a[2]],a,.064,'#dbac4c');
  beam(end,interpolate(end,bend,.11),.042,silver);
 }
 // Elongated master link with a contrasting inspection band.
 for(let j=0;j<20;j++){
  const q=i=>[link[0],link[1]+.163*Math.sin(i*Math.PI/10),link[2]+.115*Math.cos(i*Math.PI/10)];
  beam(q(j),q(j+1),.028,j===9?'#ffd85b':green);
 }
}
function parkedSling(g,item,i,pos,a,side){
 const spec=tackleSpec(item,i,side);
 sling(g,spec,masterLink(spec),0,localFrame(pos,a));
}
function liftPose(s,anim,t,local,positions){
 const [x,z]=anim.landing?[anim.landing.x,anim.landing.z]:anim.item?[anim.item.x,anim.item.z]:positions[anim.i];
 const unit=anim.load&&!anim.voyage?'port':anim.unit,deck=local(x,3.30,z);
 const land=shoreCargo(anim.i,unit,s,anim.item),from=anim.load?land:deck,to=anim.load?deck:land;
 const p=Offshore.clamp((t-anim.start)/LIFT_DURATION,0,1),high=Math.max(from[1],to[1])+8;
 const swing=ramp(p,.445,.63),height=ramp(p,.326,.445)-ramp(p,.63,.749);
 const pos=interpolate(from,to,swing);pos[1]+=(high-pos[1])*height;
 if(unit==='port'&&swing>0&&swing<1){
  // Luff and slew around the turntable instead of cutting a chord through it.
  const [cx,,cz]=workApron(s).base;
  const az=P=>Math.atan2(P[0]-cx,P[2]-cz),radius=P=>Math.hypot(P[0]-cx,P[2]-cz);
  const a=az(from)+Offshore.angle(az(to)-az(from))*swing;
  const r=radius(from)*(1-swing)+radius(to)*swing;
  pos[0]=cx+r*Math.sin(a);pos[2]=cz+r*Math.cos(a);
 }
 const shoreAngle=shoreYaw(unit,s);
 const heading=shoreAngle+Offshore.angle(s.h-shoreAngle)*(anim.load?swing:1-swing);
 const side=x>0?-1:1,spec=tackleSpec(anim.item,anim.i,side);
 // The empty hook comes down beside the load, then goes up clear of the rim.
 const pick=ramp(p,.141,.203)-ramp(p,.881,.935);
 const tension=ramp(p,.255,.326)-ramp(p,.749,.824);
 const link=masterLink(spec,pick,tension),F=localFrame(pos,heading);
 const empty=1-ramp(p,.036,.125)+ramp(p,.956,1);
 const away=1-ramp(p,.119,.18)+ramp(p,.931,.98);
 let hook=F(link[0]-.09+side*away*(.035+.151*(1-pick)),link[1]+.594+(1-pick)*.27+empty*9,.57*away);
 if(anim.k==='references'&&p<.13){
  const base=craneBases[craneKey(anim)],dir=anim.side==='leste'?1:-1;
  const home=[base[0]+dir*36,base[1]+19,base[2]+(anim.crane==='vante'?9:-9)];
  const above=[hook[0],home[1],hook[2]];
  hook=interpolate(interpolate(home,above,ramp(p,0,.066)),hook,ramp(p,.066,.127));
 }
 const connected=p>=.21&&p<.868;
 const approach=ramp(p,.042,.137)-ramp(p,.214,.254)+ramp(p,.819,.857)-ramp(p,.938,1);
 const reach=ramp(p,.103,.163)-ramp(p,.215,.242)+ramp(p,.828,.857)-ramp(p,.936,.968);
 const present=p<.34||p>.737,aboard=anim.load?p>.5:p<.5;
 // Put the ring handler and latch operator on opposite sides of the hook.
 // Feet stay on the support while the wire takes up and the load clears it.
 const floor=localFrame(p<.5?from:to,heading);
 const alongside=pick*(1-ramp(p,.254,.337)+ramp(p,.74,.814));
 const worker=floor(side*(spec.edge+.48+.2*alongside+.19*(1-approach)),.016,-.398-1.48*(1-approach));
 const helper=floor(side*(spec.edge+.52+.17*alongside+.18*(1-approach)),.016,.435+1.48*(1-approach));
 const latch=ramp(p,.16,.198)-ramp(p,.215,.23)+ramp(p,.858,.868)-ramp(p,.886,.905);
 const latchGrip=localFrame(hook,heading)(.14-.17*latch,-.26-.072*latch,0);
 const assist=ramp(p,.138,.171)-ramp(p,.225,.248)+ramp(p,.833,.858)-ramp(p,.901,.939);
 return {x,z,p,from,to,deck,land,high,pos,h:spec.h,hw:spec.w,hl:spec.l,heading,spec,F,link,hook,connected,worker,helper,latch,latchGrip,assist,reach,approach,aboard,present,tension,ring:F(...link)};
}
function liftFocus(s,anim,t,local,positions){return liftPose(s,anim,t,local,positions).hook}
function rigCamera(s,anim,t,local,positions,aspect){
 if(anim.k==='hose'){
  const {end,tip,q,d,z}=hosePose(s,anim,t,local),k=Offshore.clamp(.68/aspect,1,1.45);
  const close=ramp(q,.21,.405),aim=interpolate(end,tip,.76);
  const wide=V.add(aim,[d*Math.cos(s.h)*14*k,10*k,-d*Math.sin(s.h)*14*k]);
  return {eye:interpolate(wide,local(d*(6.15+2.21*k),6.96,z-3.24*k),close),
   look:interpolate(aim,local(d*6.28,4.56,z),close)};
 }
 const q=liftPose(s,anim,t,local,positions);
 const {p,F,spec,ring,hook,pos,worker,helper}=q;
 if(anim.eyes&&anim.routes){
  const foot=rigFoot(anim,0,t),id=anim.routes[0].id;
  const height=portrait(id,crewLook(s,id)).height;
  const active=q.present&&q.aboard;
  const base=foot?local(foot.x,3.316,foot.z):active?worker:localFrame(q.deck,s.h)(spec.side*(spec.edge+.67),.016,-1.878);
  const eye=V.add(base,[0,(1.55-.06*(active?q.reach:0))*height+(foot?.018*Math.sin(2*foot.walk):0),0]);
  // Look along the path when changing bays, then track the master link.
  const localWeight=q.aboard?(anim.load?ramp(p,.73,.82):1-ramp(p,.25,.34)):0;
  const near=interpolate(ring,hook,.22);
  const target=interpolate(pos,near,localWeight*(.76+.24*q.reach));
  target[1]+=1.35*(1-localWeight)+.30*localWeight*(1-q.reach);
  const lean=localWeight*q.approach*Offshore.clamp(.14/aspect,.11,.32);
  const off=localFrame(eye,s.h)(spec.side*lean,.035*localWeight,-lean*.55);
  eye[0]=off[0];eye[1]=off[1];eye[2]=off[2];
  if(foot){
   const angle=foot.yaw+s.h;
   const ahead=V.add(eye,[3*Math.sin(angle),-.6,3*Math.cos(angle)]);
   return {eye,look:interpolate(ahead,target,ramp(foot.remaining,1.4,0))};
  }
  return {eye,look:target};
 }
 const bag=anim.k==='references';
 const close=(bag?ramp(p,.07,.137):ramp(p,.019,.101))-ramp(p,.24,.336)+ramp(p,.749,.835)-ramp(p,.932,1);
 const focus=interpolate(pos,hook,.48),near=interpolate(interpolate(worker,helper,.5),ring,.48);
 near[1]=pos[1]+1.02;
 const d=spec.side,k=Offshore.clamp(.76/aspect,1,1.49);
 const eye=bag&&(anim.load?p>.5:p<.5)?F(d*1.52,2.22,-3.05*k):F(d*(spec.edge+2.58*k),1.69+.14*k,-.59*k);
 const unit=anim.unit==='port'||!anim.voyage&&anim.load?null:Offshore.unitCenter(anim.unit);
 const dir=unit?(s.x>unit.x?1:-1):1;
 const awayFromPedestal=unit?(anim.crane==='ré'?1:-1): -1;
 const wide=[focus[0]+dir*13*k,focus[1]+10*k,focus[2]+awayFromPedestal*7*k];
 return {eye:interpolate(wide,eye,close),look:interpolate(focus,near,close)};
}
// Use the centre passage between bays, then step out to the sling.
// The next lift starts at the last position of each member of the watch.
function planRiggers(s,a,positions){
 if(a.unit==='interno'||a.k==='hose'||a.k==='crew')return;
 const [x,z]=a.landing?[a.landing.x,a.landing.z]:a.item?[a.item.x,a.item.z]:positions[a.i];
 const side=x>0?-1:1,spec=tackleSpec(a.item,a.i,side);
 a.walkStart=a.elapsed||0;a.walkDelay=0;a.walkTime=0;
 a.routes=[0,1].map(i=>{
  const id=deckId(s,i),end=[x+side*(spec.edge+(i?.70:.67)),z+(i?1.915:-1.878)];
  const old=deckTracks.get(s)?.get(id),path=[];
  const add=(x,z)=>{
   const prev=path.at(-1),len=prev?Math.hypot(prev.x-x,prev.z-z):0;
   if(!prev||len>.001)path.push({x,z,total:(prev?.total||0)+len});
  };
  if(old){
   add(old.x,old.z);
   if(Math.abs(end[1]-old.z)>.65||Math.sign(old.x)!==Math.sign(end[0])){
    const aisle=i?.52:-.52;
    add(aisle,old.z);add(aisle,end[1]);
   }
  }
  add(...end);
  const length=path.at(-1).total;
  a.walkDelay=Math.max(a.walkDelay,length/1.92+a.walkStart-(a.load?.804:.036)*LIFT_DURATION);
  return {id,path,length,yaw:old?.yaw};
 });
}
function rigFoot(a,i,t){
 const route=a.routes?.[i];
 if(!route||!route.length)return null;
 const d=Math.max(0,(t-a.start-a.walkStart+(a.walkTime||0))*1.92);
 if(d>=route.length)return null;
 const j=route.path.findIndex(pt=>pt.total>d),b=route.path[j],p=route.path[j-1];
 const f=(d-p.total)/(b.total-p.total);
 const yaw=Math.atan2(b.x-p.x,b.z-p.z);
 return {x:p.x+(b.x-p.x)*f,z:p.z+(b.z-p.z)*f,yaw,walk:d*4.5,remaining:route.length-d};
}
function lifting(s,anim,t,local,positions){
 const q=liftPose(s,anim,t,local,positions);
 const {p,pos,heading,hook,link,spec,tension,worker,present,reach,approach,ring,aboard}=q;
 const shore=craneKey(anim)==='port',apron=shore&&workApron(s);
 const base=shore?apron.base:craneBases[craneKey(anim)],geo=new Geo();
 const dx=hook[0]-base[0],dz=hook[2]-base[2];
 if(shore){
  const g=new Geo(),h=apron.b.h;
  crawlerBase(g,Math.atan2(dx,dz)-h,false);
  geo.append(poseGeo(g,base[0],base[1],base[2],h));
 }
 workingBoom(geo,base,hook,shore,heading,q.latch);
 sling(geo,spec,link,tension,q.F);
 if(!Offshore.roughWeather(s)){
  // Two distinct teams stay on their respective floors even at mid-lift.
  // Only the pair at the grounded end handles the ring and latch.
  for(const ship of [true,false]){
   const active=ship===aboard&&present;
   const turn=ship?s.h:shoreYaw(shore?'port':anim.unit,s);
   const d=spec.side,origin=ship?q.deck:q.land;
   const stand=localFrame(origin,turn);
   for(let i=0;i<2;i++){
    const id=ship?(anim.routes?.[i].id??deckId(s,i)):i+2;
    const k=i?-1:1;
    const foot=ship?rigFoot(anim,i,t):null;
    const amount=active&&!foot?(i?q.assist:reach):0;
    const goal=i?q.latchGrip:ring;
    const base=foot?local(foot.x,3.316,foot.z):active?(i?q.helper:worker):
     stand(d*(spec.edge+(i?.70:.67)),.016,i?1.915:-1.878);
    const entering=p<.14||p>.8&&p<.86;
    const stride=active&&approach>0&&approach<1?Math.sin(Math.PI*approach):0;
    const walk=foot?foot.walk:stride?Math.PI*2*approach:0;
    const face=turn-d*Math.PI/2+d*k*(.47+.31*amount);
    const yaw=foot?turn+foot.yaw:face+Offshore.angle(turn+(entering===!!i?Math.PI:0)-face)*stride*(1-amount);
    if(ship){
     const dx=base[0]-q.deck[0],dz=base[2]-q.deck[2];
     holdDeck(s,id,q.x+dx*Math.cos(s.h)-dz*Math.sin(s.h),q.z+dx*Math.sin(s.h)+dz*Math.cos(s.h),yaw-s.h,walk,t);
    }
    const free=localFrame(base,yaw)(0,1.065,.36);
    deckWorker(geo,base,yaw,amount,walk,amount>.001?interpolate(free,goal,amount):null,id,ship?crewLook(s,id):id,ship&&!i&&anim.eyes);
   }
  }
 }
 return {...q,geo,phase:liftPhase(p)};
}
function craneSet(create){
 const cache=new Map(),result={};
 for(const key of Object.keys(craneBases)){
  const kind=key.includes('-')?key.slice(1)+'-'+craneBases[key][1]:key;
  if(!cache.has(kind))cache.set(kind,create(idleCrane(key)));
  result[key]=cache.get(kind);
 }
 return result;
}
function idleCrane(id){const b0=Offshore.berthById(id);if(b0)return poseGeo(trackedCrane(),0,b0.height,0,b0.h);if(id==='port')return poseGeo(trackedCrane(),0,3.78,0,Offshore.dockHeading);const g=new Geo(),y=craneBases[id][1],d=id.includes('-leste-')?1:-1;
 workingBoom(g,[0,y,0],[d*36,y+19,id.endsWith('vante')?9:-9]);
 return g;
}
// A single hose extends from the service point to the moving coupling.
// Reversing the rig returns it along the same path, with the sling taking
// the weight before the lashing comes off.
function hosePhase(p,load){
 return load?p<.19?'Guindaste trazendo o mangote':p<.42?'Baixando a ponta':p<.51?'Recebendo o mangote':p<.67?'Amarrando o mangote':p<.82?'Conectando ao manifold':'Recolhendo o gato':
  p<.18?'Baixando o gato':p<.33?'Desconectando do manifold':p<.46?'Soltando a amarração':p<.6?'Liberando a ponta':'Guindaste recolhendo o mangote';
}
function hosePose(s,a,t,local){
 const {x,z,product}=a?.item||Offshore.hoseFitting(s),d=Math.sign(x);
 const p=a?Offshore.clamp((t-a.start)/LIFT_DURATION,0,1):1,q=a&&!a.load?1-p:p;
 const port=s.moored,unit=s.bulk?.unit||'b',plan=s.approachPlans[unit];
 let end;
 if(port){
  const b=Offshore.berthById(s.berthId||'bport'),point=Offshore.pierPoint(b,-2,Offshore.pierFrame(b,s).z+5);
  end=[point.x,b.height+1.25,point.z];
 }else{
  const c=Offshore.unitCenter(unit);
  end=[c.x+(plan?.unitSide==='leste'?21:-21),workLevel(Offshore.isFPSO(unit))+1.38,c.z+(plan?.crane==='ré'?-1:1)*(Offshore.isFPSO(unit)?40:18)];
 }
 const flange=local(x,4.41,z),receive=local(x+d*.33,4.83,z);
 const start=V.add(end,[0,1.25,0]),above=local(x+d*.33,Math.max(end[1]+3.6,9),z);
 const approach=interpolate(interpolate(start,above,ramp(q,.01,.235)),receive,ramp(q,.235,.428));
 const tip=interpolate(approach,flange,ramp(q,.69,.79));
 const neck=V.add(tip,[0,.46,0]),hook=V.add(neck,[0,1.07+12*ramp(q,.83,1),0]);
 return {end,flange,tip,neck,hook,d,x,z,p,q,product,port};
}
function hoseScene(s,a,t,local){
 const pose=hosePose(s,a,t,local);
 const {end,tip,neck,hook,d,x,z,q,product,port}=pose,g=new Geo();
 const paint={diesel:'#e39a39',water:'#3289c3',cement:'#c9ccc5'}[product],metal='#bdc8c9';
 const steel='#3e5159',line='#efb244',rubber='#242e36';
 const support=local(d*7.1,4.92,z),lash=ramp(q,.51,.65),guide=local(d*9.35,5.36,z);
 const bend=interpolate(V.add(neck,[0,.32,0]),local(d*7.1,5.12,z),ramp(q,.29,.51));
 const out=interpolate(interpolate(bend,end,.33),guide,ramp(q,.25,.49));
 const tube=(start,control,finish,n)=>{
  let prev=start;
  for(let i=1;i<=n;i++){
   const u=i/n,v=interpolate(interpolate(start,control,u),interpolate(control,finish,u),u);
   g.beam(prev,v,.142,rubber,9);
   if(i%4===2)g.beam(prev,interpolate(prev,v,.26),.151,paint,9);
   prev=v;
  }
 };
 tube(neck,V.add(neck,[0,.32,0]),bend,8);
 tube(bend,interpolate(bend,out,.5),out,7);
 const mid=interpolate(out,end,.5);mid[1]-=Math.min(port?.42:5,Math.hypot(out[0]-end[0],out[2]-end[2])*.25);
 tube(out,mid,end,23);
 g.beam(end,V.add(end,[0,-1.35,0]),.19,steel,10);
 g.beam(tip,neck,.166,metal,12);
 for(const [h,r,col] of [[0,.266,metal],[.13,.18,paint],[.35,.185,steel],[.45,.174,paint]])
  g.cyl(tip[0],tip[1]+h,tip[2],r,.086,col,16);
 for(let i=0;i<8*ramp(q,.78,.82);i++){
  const theta=i*Math.PI/4;
  g.cyl(tip[0]+.218*Math.cos(theta),tip[1]+.045,tip[2]+.218*Math.sin(theta),.03,.065,steel,6);
 }
 g.beam(local(d*7.1,3.7,z),support,.064,steel);
 g.beam(local(d*7.1,4.92,z-.32),local(d*7.1,4.92,z+.32),.066,metal);
 // Two contrasting turns, drawn progressively by the second seaman.
 for(let i=0;i<36*lash;i++){
  const wrap=j=>local(d*(6.99+.218*j/36),5.02+.249*Math.cos(j*.35),z+.22*Math.sin(j*.35));
  g.beam(wrap(i),wrap(i+1),.034,line,6);
 }
 if(!a)return g;
 const apron=port&&workApron(s),base=port?apron.base:craneBases[craneKey(a)];
 if(port){
  const crawler=new Geo(),h=apron.b.h;
  crawlerBase(crawler,Math.atan2(hook[0]-base[0],hook[2]-base[2])-h,false);
  g.append(poseGeo(crawler,...base,h));
 }
 workingBoom(g,base,hook,port,s.h,ramp(q,.795,.825)-ramp(q,.84,.91));
 const eye=localFrame(neck,s.h)(.09,.65-.53*ramp(q,.823,.89),0);
 for(let j=0;j<14;j++){
  const loop=i=>V.add(eye,[0,.095*Math.cos(i*Math.PI/7),.075*Math.sin(i*Math.PI/7)]);
  g.beam(loop(j),loop(j+1),.019,metal,5);
 }
 for(const sign of [-1,1])g.beam(localFrame(neck,s.h)(0,-.086,.17*sign),eye,.036,'#ee9033',6);
 if(!Offshore.roughWeather(s)){
  const walk=ramp(q,.275,.412)-ramp(q,.86,1);
  for(const k of [-1,1]){
   const base=local(d*(4.39+walk*(k<0?1.28:2.15)),3.31,z+k*.59);
   const pull=ramp(q,.37,.45)-ramp(q,.81,.88),tie=ramp(q,.47,.54)-ramp(q,.64,.71);
   const grip=k<0?V.add(tip,[0,.12,0]):interpolate(V.add(tip,[0,.24,0]),support,tie);
   const yaw=Math.atan2(grip[0]-base[0],grip[2]-base[2]);
   const free=localFrame(base,yaw)(0,1.08,.32);
   deckWorker(g,base,yaw,pull,walk*(1-walk)*10*k,pull?interpolate(free,grip,pull):null,deckId(s,k<0?0:1),crewLook(s,deckId(s,k<0?0:1)));
  }
 }
 return g;
}
function fleetShip(kind='support',color=null){
 let g=new Geo(),paint=color|| (kind==='merchant'?'#324b60':kind==='tug'?'#273d45':'#385b71');
 hull(g,Offshore.trafficHull,4,paint);
 g.box(0,4.12,-9,16,.22,39,kind==='merchant'?'#726e60':'#737b69');
 for(let y of [5.5,8.3,11.3])g.box(0,y,kind==='merchant'?16:20,17-(y-5.5)*.25,2.7,kind==='tug'?12:15,'#dde1d8');
 g.box(0,12.8,kind==='merchant'?16:20,17,.38,15,paint);
 for(let side of [-1,1]){rail(g,side*8.4,5.1,-7,44,'z','#b9c5c3');for(let z of [-25,-15,-5,8,14]){g.cyl(side*7.5,4.42,z,.37,.7,C.dark,8);g.box(side*7.5,4.85,z,.96,.18,.64,C.dark)}}
 for(let x=-7;x<7.5;x+=1.6){g.box(x,11.4,kind==='merchant'?23.56:27.56,1.28,1.36,.11,'#163746');g.box(x,11.4,kind==='merchant'?8.43:12.43,1.28,1.36,.11,'#243f4d')}
 for(let side of [-1,1]){for(let z=15;z<26;z+=1.8)g.box(side*8.05,11.45,z,.09,1.35,1.3,'#2a4755');g.box(side*5.4,14.2,17.2,2.5,3.4,3.3,kind==='merchant'?'#c5863d':paint);g.box(side*5.4,16.0,17.2,2.6,.27,3.4,'#29323a');}
 g.cyl(0,16.0,21,.16,7,'#dbe0d5',9);g.beam([-3,17.5,21],[3,17.5,21],.09,'#d2dcd9');g.box(0,19.55,21,3.7,.19,.27,'#e6e5dc');
 if(kind==='merchant'){for(let z of [-23,-16,-9,-2])for(let x of [-5.1,-1.7,1.7,5.1]){let c=container(['#9b4f3c','#507b79','#ac925c','#7d8788'][Math.floor(seed(x*4+z)*4)]);g.append(c,x,4.24,z);if(seed(z+x*7)>.48)g.box(x,8.10,z,2.5,2.6,6.1,['#59787b','#ae694b','#c1b08b'][Math.floor(seed(z*3+x)*3)])}}
 else{for(let x of [-5.0,5.0]){g.box(x,4.46,-2,2.5,.6,7.3,'#656c66');for(let i=0;i<3;i++)g.ring(x,4.85+i*.12,-2,1.23,.08,'#294d61')}g.box(0,4.9,-24,9,1.5,3.4,paint);for(let side of [-1,1])for(let z of [-27,-18,-9])g.cyl(side*8.4,3.9,z,.65,1.12,C.black,10)}
 if(kind==='tug'){
  // AHTS stern roller, winch drum and protective towing pins.
  g.beam([-5.4,4.2,-28.65],[5.4,4.2,-28.65],.73,'#58666a',18);
  g.box(0,4.47,3,9.5,.55,5.5,'#3b484a');
  for(let x of [-2.7,2.7]){g.beam([x-1.6,5.52,3],[x+1.6,5.52,3],.86,'#54656c',14);for(let j of [-1.65,1.65])g.beam([x+j,5.52,3],[x+j+.19,5.52,3],1.12,'#343f42',14);for(let j=0;j<13;j++)g.beam([x-1.45+j*.24,5.52,3.81],[x-1.45+j*.24,5.93,3.73],.035,'#9b9f8e',5)}
  for(let x of [-2.25,2.25]){g.cyl(x,4.7,-22.75,.40,1.35,'#bd8d40',12);g.cyl(x,5.4,-22.75,.51,.14,'#c8a14a',12)}
 }
 return g;
}
function fleetFar(){let g=new Geo();let p=Offshore.trafficHull;for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length];g.quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],4,b[1]],[a[0],4,a[1]],'#38576d')}g.poly(p,4,'#898777');g.box(0,8,19,16,8,15,'#e2e3dc');g.box(0,11.3,26.56,14,1.4,.15,'#264755');g.box(0,12.25,19,16,.55,15,'#324d60');g.cyl(0,15,19,.14,6,'#dce1d9',5);return g}
function walkFrame(p){return Math.floor(((p%(Math.PI*2)+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8}
function wildlifeGeo(s,t){
 let g=new Geo();
 // A small flock of gulls: curved wings, alternating flight and gliding.
 for(let i=0;i<6;i++){let a=t*.037+i*.67,r=38+7*i,x=Math.sin(a)*r,z=Math.cos(a)*r,y=12+2*i+Math.sin(a*2+i)*3,a2=a+Math.PI/2,co=Math.cos(a2),si=Math.sin(a2),P=(x1,y1,z1)=>[x+x1*co+z1*si,y+y1,z-x1*si+z1*co];
  let flap=Math.sin(t*4+i*1.8)*(.32+.17*Math.sin(t*.6+i));oval(g,0,0,0,.13,.12,.36,'#e3e5dc',7,4,P);oval(g,0,.035,.34,.10,.095,.11,'#dddcd4',6,3,P);
  g.tri(P(-.045,.01,.4),P(.045,.01,.4),P(0,-.025,.59),'#d2a64e');
  for(let j of [-1,1]){g.quad(P(j*.08,.02,.17),P(j*.44,flap*.55,.25),P(j*.68,flap,.04),P(j*.38,flap*.5,-.16),'#d3d9d9');g.tri(P(j*.44,flap*.55,.25),P(j*.88,flap*1.2,-.08),P(j*.68,flap,.04),'#506069');}
 }
 // Brief leaping fish in open water, with a small expanding splash. Purely visual.
 if(!Offshore.localMap(s.x,s.z)){for(let i=0;i<2;i++){let cycle=(t+3.4*i)%9,phase=cycle/1.35,x=(i?1:-1)*(15+4*i),z=-4+8*i+phase*4;if(phase<1){let h=.08+Math.sin(phase*Math.PI)*1.45,tilt=Math.cos(phase*Math.PI)*.85,co=Math.cos(tilt),si=Math.sin(tilt),P=(a,b,c)=>[x+a,h+b*co+c*si,z+c*co-b*si];oval(g,0,0,0,.12,.16,.55,'#718f9c',9,5,P);g.tri(P(0,0,-.45),P(0,.26,-.78),P(0,-.24,-.78),'#4e7385');g.tri(P(0,.09,0),P(0,.35,-.18),P(0,.13,-.32),'#446c7e');}if(cycle<.8||cycle>1.35&&cycle<2.25){let p=cycle<.8?cycle:cycle-1.35,zz=-4+8*i+(cycle<.8?0:4);g.ring(x,.045,zz,.25+p*1.22,.027,'#cee3e2');}}}
 return g
}
function shiftGeo(g,x,z){for(let i=0;i<g.d.length;i+=9){g.d[i]-=x;g.d[i+2]-=z}return g}
// External camera follows position, never the ship heading. Drag changes the world bearing.
function externalCamera(s,orbit,pitch,zoom,aspect=1){let dist=zoom*Math.max(1,.95/Math.max(.3,aspect));return {eye:[s.x+Math.sin(orbit)*Math.cos(pitch)*dist,8+Math.sin(pitch)*dist,s.z-Math.cos(orbit)*Math.cos(pitch)*dist],look:[s.x,4,s.z]}}
const propellerWash=Offshore.propellerWash;
// A north-up density field, sampled in world metres by both water renderers.
// Only freshly expelled water follows the propeller, older water keeps the
// direction and position of its emission as the vessel swings away.
const wakeSize=384;
function wakeField(renderer,s){
 const field=renderer.foamPixels||(renderer.foamPixels=new Uint8Array(wakeSize*wakeSize));
 field.fill(0);
 const center=wakeSize/2-.5;
 function dab(x,z,r,power){
  x+=center;z+=center;
  if(power<.012||x<-r||z<-r||x>wakeSize+r||z>wakeSize+r)return;
  const start=Math.max(0,Math.ceil(x-r)),end=Math.min(wakeSize-1,x+r),inv=1/(r*r);
  for(let j=Math.max(0,Math.ceil(z-r));j<=Math.min(wakeSize-1,z+r);j++){
   const row=j*wakeSize,dz=(j-z)*(j-z)*inv;
   for(let i=start;i<=end;i++){
    const weight=1-dz-(i-x)*(i-x)*inv;
    if(weight>0){const a=Math.min(255,255*power*weight*(.65+.35*weight));if(a>field[row+i])field[row+i]=a}
   }
  }
 }
 const trail=s.wakeTrail||[],now=s.navSeconds??s.seconds;
 const prev=[];
 function stamp(i,x,z,r,w){
  const a=prev[i];
  if(a){
   const d=Math.hypot(x-a.x,z-a.z);
   if(d<12)for(let j=1,steps=Math.ceil(d/Math.max(1,r*.55));j<steps;j++){
    let f=j/steps;dab(a.x+(x-a.x)*f,a.z+(z-a.z)*f,a.r+(r-a.r)*f,a.w+(w-a.w)*f);
   }
  }
  dab(x,z,r,w);prev[i]={x,z,r,w};
 }
 for(let k=0;k<=trail.length;k++){
  const a=k===trail.length?s:trail[k],age=a===s?0:now-a.sec;
  if(age<0||age>=48)continue;
  const co=Math.cos(a.h),si=Math.sin(a.h),dx=a.x-s.x,dz=a.z-s.z;
  if(Math.abs(dx)>260||Math.abs(dz)>260)continue;
  const forward=Math.max(0,Math.min(1,a.u/7)),fade=(1-age/48)**1.6;
  for(let i=0;i<2;i++){
   const side=i?1:-1,jet=a===s?propellerWash(s,i):a.jets?.[i];
   if(jet){
    const run=(jet.dp?26:17)*Math.sqrt(jet.p)*(1-Math.exp(-age*.36));
    const x=gear.x*side+run*jet.x,z=gear.z+run*jet.z;
    stamp(i,dx+co*x+si*z,dz-si*x+co*z,2.35+Math.min(10,age*.55),Math.sqrt(jet.p)*fade*(jet.dp?1.8:1));
   }else prev[i]=null;
   if(forward>.035){
    const x=side*(9.6+age*(.45+forward*.82)),z=-40;
    stamp(i+2,dx+co*x+si*z,dz-si*x+co*z,2.2+age*.23,forward*.73*fade);
   }else prev[i+2]=null;
  }
 }
 const co=Math.cos(s.h),si=Math.sin(s.h),local=(x,z,r,w)=>dab(co*x+si*z,-si*x+co*z,r,w);
 const v=Math.min(1,Math.max(0,s.u/6.8));
 for(const side of [-1,1]){
  // Follow the actual waterline through the shoulders, then peel outboard.
  if(v>.025)for(let i=0;i<bowLine.length;i++){
   const [x,z]=bowLine[i],u=i/(bowLine.length-1);
   local(side*(x+.16+v*(.32+1.35*u)),z,1.55+v*1.52,v*(1.15-.44*u));
   if(z<29)local(side*(x+v*(1.5+5*u)),z,1.4+u*2.2,.43*v*(1-u));
  }
  const i=side<0?0:1;
  const a=s.thrusterActual?.[i]||0,p=Math.abs(a);
  if(s.dp&&p>.001){
   const reach=4+19*Math.sqrt(p),intensity=Math.min(1,1.7*Math.sqrt(p));
   for(let d=0;d<reach;d++){
    const ripple=.06*d*Math.sin(now*2.7-d*.85+i);
    local(-Math.sign(a)*((i?8.45:7.25)+d),(i?-36:20.72)+ripple,1.35+.26*d,intensity*(1-d/reach));
   }
  }else if(p>.025)for(let d=0;d<4+13*p;d++)local(-Math.sign(a)*((i?7.7:6)+d),i?-36:20.72,1.35+.26*d,p*(1-d/(4+13*p)));
 }
 return field;
}
const bowLine=(()=>{
 const result=[],points=Offshore.playerHull.slice(4,10).reverse().map(([x,z])=>[x*.9,z*.95]);
 points.push([8.24,-40]);
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(x-u,z-v));
  for(let j=0;j<n;j++)result.push([x+(u-x)*j/n,z+(v-z)*j/n]);
 }
 return result;
})();
// Lift a short, broken crest against each cheek of the bow. The far wake
// lives entirely in the ocean material and never produces glowing ribbons.
function wakeGeo(s,t){
 const v=Math.min(1,Math.max(0,(s.u-.22)/6.6));
 if(v<.012||s.moored||s.anchor==='fundeado')return null;
 const g=new Geo(),co=Math.cos(s.h),si=Math.sin(s.h);
 const ocean=oceanState(s);
 const point=(x,y,z)=>{
  const X=co*x+si*z,Z=-si*x+co*z;
  return [X,y+surfaceHeight(ocean,X,Z),Z];
 };
 for(const side of [-1,1]){
  let last;
  for(let j=0;j<bowLine.length&&bowLine[j][1]>11;j++){
   const [x,z]=bowLine[j],f=(z-11)/22,phase=4*t-j*1.23+side;
   const lift=v*(.15+.88*f)*(.8+.18*Math.sin(phase)+.13*Math.cos(phase*.61));
   const root=point(side*x,.04,z),crest=point(side*(x+v*(.65+.45*f)),lift,z+.32*f);
   const toe=point(side*(x+v*(2.1+.24*Math.cos(phase))),.02,z-.4);
   if(last){
    g.quad(last.root,root,crest,last.crest,'#639798');
    g.quad(last.crest,crest,toe,last.toe,tint('#c8e2df',.78+.20*Math.sin(phase*.55)));
   }
   last={root,crest,toe};
   if(v>.35&&f>.18)for(let n=0;n<3;n++){
    const a=(t*1.65+seed(j*67+n*3+side))%1;
    const px=side*(x+v*(.6+1.5*a)),py=lift+v*f*2.3*a*(1-a),pz=z-2.6*a;
    const w=(1-a)*v*.15;
    g.tri(point(px-w,py,pz),point(px+w,py,pz-.08),point(px,py+w*1.5,pz+.08),'#c4dedc');
   }
  }
 }
 return g;
}
// Original stylized 3D rendering from the static OSM geography, not Google models.
function geoSurface(g,shape,y,k,ox=0,oz=0){for(let [a,b,c] of shape.t){let p=i=>[shape.p[i][0]-ox,y,shape.p[i][1]-oz];g.tri(p(a),p(c),p(b),k)}}
function geoSolid(g,shape,base,top,wall,roof,ox=0,oz=0){geoSurface(g,shape,top,roof,ox,oz);let p=shape.p;for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length];g.quad([a[0]-ox,base,a[1]-oz],[b[0]-ox,base,b[1]-oz],[b[0]-ox,top,b[1]-oz],[a[0]-ox,top,a[1]-oz],wall)}}
// Flush markings use two triangles each, also visible in the software renderer.
function paintFloor(g,x,y,z,w,l,color){
 const a=x-w/2,b=x+w/2,c=z-l/2,d=z+l/2;
 g.quad([a,y,c],[a,y,d],[b,y,d],[b,y,c],color);
}
function paving(g,x,y,z,w,l,color='#939fa2',size=7.5){
 const nx=Math.ceil(w/size),nz=Math.ceil(l/size),dx=w/nx,dz=l/nz;
 for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){
  const v=seed(181*a+13*b+x+z);
  paintFloor(g,x-w/2+(a+.5)*dx,y,z-l/2+(b+.5)*dz,dx-.063,dz-.063,tint(color,.914+.157*v));
 }
}
function cargoApron(g,plan,ox=0,oz=0){
 const y=plan.b.height+.029,center=ox+plan.x,white='#ebe8d1',amber='#edb631';
 for(const bay of plan.bays){
  const x=ox+bay.x,z=oz+bay.z;
  // Short L marks remain visible under an occupied 20-foot container.
  for(const d of [-1,1])for(const k of [-1,1]){
   paintFloor(g,x+1.67*d,y,z+3.57*k,.12,1.14,white);
   paintFloor(g,x+1.23*d,y+.001,z+4.08*k,.98,.12,white);
  }
 }
 // Central exclusion zone and striped crossing at the ends of the tracks.
 for(const d of [-1,1]){
  paintFloor(g,center,y,oz+d*6.2,11.5,.16,amber);
  paintFloor(g,center+d*5.75,y,oz,.16,12.55,amber);
  for(let j=-5;j<=5;j++){
   const x=center+j,z=oz+d*5.35;
   g.quad([x-.51,y,z-.56],[x+.04,y,z+.56],[x+.54,y,z+.56],[x-.01,y,z-.56],amber);
  }
  for(let j=0;j<4;j++)paintFloor(g,center,y,oz+d*(11+j*9.15),.13,3.4,white);
 }
}
function dockGeometry(){let result=new Geo(),raw=port();
 for(const along of new Set(Offshore.lineStations.flatMap(l=>[l[4],-l[4]]))){let x=-87,z=along+100;raw.box(x,3.99,z,2.1,.18,1.9,'#d9ac41');raw.cyl(x,4.32,z,.48,.82,'#263237');raw.cyl(x,4.72,z,.72,.24,'#18272b');}
 for(let z=10;z<226;z+=6){raw.box(-85.2,4.088,z,1.2,.028,2.6,z%12===4?'#293940':'#dcb33e');raw.box(-83.3,2.2,z,.22,2.1,.12,'#4e5b5c');}
 for(let z of [30,85,140,195]){for(let y=.7;y<3.8;y+=.46)raw.beam([-83.8,y,z-.48],[-83.8,y,z+.48],.065,C.yellow,5);for(let side of [-1,1])raw.beam([-83.8,.4,z+side*.48],[-83.8,4.15,z+side*.48],.06,C.yellow,5);}
 for(let z of [22,73,124,175,218]){raw.cyl(-106,9.8,z,.16,11.5,'#6f8589',8);raw.beam([-106,15.45,z],[-102,15.45,z],.11,C.steel,5);raw.box(-101.8,15.38,z,1.2,.22,.55,'#e9e2bd');}
 for(let z of [40,57,130,186]){raw.box(-107,4.06,z,2.3,.05,13.5,'#c8b25c');raw.box(-107,4.075,z,2.04,.05,13.2,'#919487');}
 for(let z of [48,153]){raw.box(-110,4.75,z,2.35,.9,9.8,'#3b464d');raw.box(-110,6.0,z+4.1,2.55,2.6,2.75,'#e0e3d9');raw.box(-110,6.42,z+5.5,2.12,.80,.04,'#2c4b58');raw.box(-110,5.9,z-1.0,2.45,2.35,7.25,'#687d75');for(let side of [-1,1])for(let d of [-4,-2.7,3.7])raw.beam([-110+side*1.13,4.3,z+d],[-110+side*1.41,4.3,z+d],.55,C.black,10);}
 let h=Offshore.dockHeading,c=Math.cos(h),si=Math.sin(h);
 for(let i=0;i<raw.d.length;i+=9){let [x,y,z,nx,ny,nz,r,g,b]=raw.d.slice(i,i+9),p=portXYZ(x,y,z);result.d.push(...p,c*nx+si*nz,ny,-si*nx+c*nz,r,g,b)}return result;
}
function treeModel(g,x,z,scale=1,n=1){let h=2.5+scale*2.9;g.cyl(x,2.38+h*.38,z,.22*scale,h*.76,'#70523b',6);for(let j=0;j<3;j++){let k=1+seed(n+j)*.6;oval(g,x+(seed(n+j*9)-.5)*scale*1.25,2.4+h*.7+j*.5*scale,z+(seed(n+j*4+11)-.5)*scale*1.3,1.45*k*scale,1.3*scale,1.5*k*scale,['#4a7450','#678451','#3b6549'][j],7,4)}}
function buildingFeatures(g,b,ox,oz){
 let center=b.p.reduce((p,a)=>[p[0]+a[0]/b.p.length,p[1]+a[1]/b.p.length],[0,0]),top=2.4+b.h;
 let c=[center[0]-ox,center[1]-oz];
 if(b.h>4){for(let j=0;j<b.p.length;j++){let a=b.p[j],z=b.p[(j+1)%b.p.length],dx=z[0]-a[0],dz=z[1]-a[1],len=Math.hypot(dx,dz);if(len<4||len>150)continue;
  let nx=(a[0]+z[0])/2-center[0],nz=(a[1]+z[1])/2-center[1],d=Math.hypot(nx,nz)||1;nx/=d;nz/=d;
  let start=[a[0]-ox+nx*.035,0,a[1]-oz+nz*.035],end=[z[0]-ox+nx*.035,0,z[1]-oz+nz*.035];
  for(let k=1;k<Math.min(14,Math.floor(len/5));k++){let f=k/Math.min(14,Math.floor(len/5)),p=interpolate(start,end,f),q=interpolate(start,end,Math.min(.98,f+1.35/len));
   let yy=3.8+Math.min(3,b.h*.35);g.quad([p[0],yy,p[2]],[q[0],yy,q[2]],[q[0],yy+1.15,q[2]],[p[0],yy+1.15,p[2]],seed(p[0]+p[2])>.43?'#735321':'#425d66')}
  g.beam([start[0],top+.08,start[2]],[end[0],top+.08,end[2]],.10,'#929f98',4);
 }}
 // Vent stacks on industrial roofs only; decorative, buildings remain at mapped footprint.
 if(b.type==='industrial'&&b.h>5){g.box(c[0],top+.48,c[1],2.1,.92,1.55,'#899a9d');g.cyl(c[0]+.6,top+1.15,c[1],.27,1.35,'#bac6be',8)}
}
// Original terminal architecture based on the user's aerial references. Dock-space
// coordinates match the actual navigable cuts in the game geography.
function dockMesh(g){let out=new Geo(),h=Offshore.dockHeading,c=Math.cos(h),si=Math.sin(h);for(let i=0;i<g.d.length;i+=9){let [x,y,z,nx,ny,nz,r,gg,b]=g.d.slice(i,i+9),p=Offshore.dockLocal(x,z);out.d.push(p.x,y,p.z,c*nx+si*nz,ny,-si*nx+c*nz,r,gg,b)}return out}
function poseGeo(geo,x,y,z,a){let out=new Geo(),c=Math.cos(a),s=Math.sin(a);for(let i=0;i<geo.d.length;i+=9){let [u,v,w,nx,ny,nz,r,gg,b]=geo.d.slice(i,i+9);out.d.push(x+u*c+w*s,y+v,z-u*s+w*c,nx*c+nz*s,ny,-nx*s+nz*c,r,gg,b)}return out}
const portRoof='#c2c5c1',portSteel='#809096',portConcrete='#889599';
// A crawler undercarriage, revolving upperworks, A-frame and lattice boom.
// Local Z follows the crawler track. The upperworks turn independently.
function crawlerBase(g,angle=0,detail=true){
 const steel='#39464b',tyre='#202b30',paint='#e5aa2e',cab='#f7e8bf';
 g.box(0,1.04,0,4.7,.83,4.2,steel);
 for(const side of [-1,1]){
  const x=side*2.3;
  g.box(x,.82,0,1.35,1.49,6.66,tyre);
  for(const z of [-3.28,3.28])g.beam([x-.67,.82,z],[x+.67,.82,z],.74,tyre,10);
  if(detail){
   for(let j=-4;j<=4;j++){
    g.beam([x+side*.65,.82,j*.8],[x+side*.74,.82,j*.8],Math.abs(j)===4?.51:.34,'#667073',8);
    g.box(x+side*.75,.82,j*.8,.10,.19,.19,tyre);
   }
   for(let j=-9;j<=9;j++)g.box(x,.83,j*.37,1.43,1.59,.097,steel);
  }
 }
 g.cyl(0,1.66,0,2.11,.45,tyre,14);
 const t=new Geo();
 t.box(0,2.4,-.56,4.98,1.2,6.4,paint);
 t.box(.58,3.81,-1.26,3.25,1.84,3.64,'#dea12e');
 for(let j=0;j<4;j++)t.box(0,2.6+.58*j,-3.57,5.16,.53,1.7,j===0?steel:paint);
 for(let i=-3;i<=3;i++)t.box(i*.7,2.6,-4.43,.35,.49,.05,'#eae3c4');
 t.box(-2.01,3.96,1.49,1.79,2.32,2.56,cab);
 t.box(-2.01,4.32,2.8,1.49,1.33,.08,'#163f54');
 t.box(-2.93,4.3,1.48,.07,1.32,2.18,'#204858');
 t.box(-2.01,5.14,1.49,1.99,.14,2.78,paint);
 for(const k of [-1,1]){
  t.beam([k,3,.6],[k,8,-1.8],.16,steel,6);
  t.beam([k,8,-1.8],[k,4.8,-3.5],.077,tyre,5);
 }
 t.beam([-1,8,-1.8],[1,8,-1.8],.19,steel,7);
 for(let j=0;j<6;j++)t.box(2.233,3.28+j*.21,-1.21,.067,.10,2.67,steel);
 g.append(poseGeo(t,0,0,0,angle));
}
function trackedCrane(detail=true){
 const g=new Geo(),gold='#edb334',dark='#253238';
 crawlerBase(g,Math.PI/2,detail);
 const P=(j,i,k)=>[1.43+1.62*j-.79*i,3.24+2.58*j+.51*i,k*.79];
 for(const k of [-1,1]){
  for(const i of [-1,1])g.beam(P(0,i,k),P(12,i,k),.128,gold,5);
  for(let j=0;j<12;j++){
   const i=j%2?1:-1;
   g.beam(P(j,i,k),P(j+1,-i,k),.083,gold,4);
   if(detail)g.beam(P(j,k,i),P(j+1,k,-i),.067,gold,4);
  }
  g.beam([-1.8,8,k],P(12,1,k),.054,dark,5);
  g.beam([20.87+k*.135,34.2,0],[20.87+k*.135,15.6,0],.046,dark,4);
 }
 g.box(20.87,34.2,0,1.54,1.12,2.1,gold);
 drawHook(g,[20.87,15.4,0],1.25);
 return g;
}
// Two travelling bridges per shed. The twin beams of each bridge share
// a trolley, rails and hoist. The two travel envelopes do not overlap.
function travellingBridge(side){
 const g=new Geo(),gold='#f0b02c',dark='#31404a',z=side*7.6;
 for(const x of [-.94,.94]){
  g.box(x,20.59,0,.69,1.16,31.66,gold);
  g.box(x,21.16,0,.88,.13,31.8,'#ffe492');
  g.box(x,20.07,0,.87,.16,31.8,'#986124');
 }
 for(const k of [-1,1]){
  g.box(0,20.54,k*15.7,4.7,.81,1.3,gold);
  for(let x of [-1.7,1.7])g.box(x,20.15,k*15.7,.69,.34,.85,dark);
  g.beam([k*.24,19.1,z],[k*.24,13.6,z],.052,dark,5);
 }
 g.box(0,19.57,z,3.65,1.16,2.86,'#df8823');
 g.cyl(0,18.94,z,.78,.24,dark,10);
 g.box(1.68,19.29,z,1.32,2.16,2.06,gold);
 g.box(2.36,19.4,z,.081,1.09,1.77,'#24495c');
 drawHook(g,[0,13.35,z],1.27);
 return poseGeo(g,0,0,0,Offshore.dockHeading);
}
function railTraffic(s,t,draw){
 if(Math.abs(s.x)>1600||Math.abs(s.z)>1600)return;
 const closed=Offshore.roughWeather(s);
 for(const q of Offshore.slips)for(let j=0;j<2;j++){
  const travel=q.occupied||closed?0:5.6*Math.sin(t*.136+q.id*1.1+j);
  const p=Offshore.dockLocal(q.back+(j?40:13)+travel,q.along);
  draw(j,p.x,p.z);
 }
}
function launchModel(green){
 const g=new Geo(),paint=green?'#29a96b':'#15476d',ivory='#f1ebd6';
 const outline=[[-2.4,-7.4],[2.4,-7.4],[2.4,4.5],[1.43,6.32],[0,8.1],[-1.43,6.32],[-2.4,4.5]];
 hull(g,outline,1.65,paint);g.poly(outline,1.66,'#949d93');
 g.box(0,2.75,0,3.85,2.24,9.25,ivory);
 g.box(0,3.96,0,4.13,.21,9.7,paint);
 g.box(0,3.1,4.65,3.47,1.1,.1,'#152f41');
 for(let k of [-1,1]){
  for(let j=0;j<7;j++)g.box(k*1.941,3.01,3.8-j*1.23,.07,.92,1.04,'#213e4b');
  g.box(k*2.39,1.32,-1.04,.24,.32,12.38,'#242f30');
  for(let j=-6;j<5;j+=2)g.box(k*2.24,2.03,j,.065,.76,.063,ivory);
  g.box(k*2.25,2.41,-1,.07,.07,11.4,ivory);
  g.box(k*.78,1.37,-7.53,.85,1.2,.91,'#24353c');
  g.cyl(k*1.48,4.14,-2.55,.43,.26,'#f78b32',10);
 }
 g.box(0,4.85,1,.096,1.88,.096,'#f6f4df');
 g.box(0,5.45,1,1.26,.13,.23,ivory);
 return g;
}
function pierEquipment(g,b){
 const z=b.length/2,H=b.height,steel='#46565b',gold='#d9a63a',ink='#263337',white='#e0e1ce';
 const pad=b.pad;
 for(let i=0,n=Math.ceil(b.length/11);i<n;i++){
  const u=-z+(i+.5)*b.length/n;
  g.box(pad*.5,H*.48,u,pad,H*.84,2.19,ink);
  for(const k of [-1,1])g.box(pad-.06,H*.51,u+.55*k,.12,H*.83,.74,'#374747');
  if(i%4===0)for(let j=0;j<6;j++)g.box(.12,.72+j*.48,u+2.16,.25,.064,.93,gold);
 }
 const len=Math.min(z-2,51);
 for(const u of [-len,-10,10,len]){
  g.box(-1.55,H+.07,u,1.83,.15,1.43,gold);
  g.cyl(-1.55,H+.43,u,.37,.76,ink,9);g.cyl(-1.55,H+.83,u,.58,.16,ink,9);
 }
 for(let u=-z+6;u<z;u+=23)g.box(-.5,H+.048,u,.9,.095,2.5,ink);
 if(b.kind==='imbetiba'&&b.id.endsWith('b'))return;
 const mac=b.kind==='imbetiba',off=b.group==='T1';
 const work=mac||b.kind==='supply';
 const poles=work?[-z+1.4,z-1.4]:Array.from({length:Math.max(0,Math.ceil((2*z-12)/57))},(_,i)=>-z+12+i*57);
 for(const u of poles){
  const x=mac?-6:work?-16:-12;
  g.cyl(x,H+6.5,u,.17,13,steel,6);
  g.box(x+.98,H+13,u,2.14,.16,.19,steel);
  g.box(x+1.83,H+12.79,u,1.4,.25,.98,'#ffefba');
 }
 if(['fuel','oil'].includes(b.kind)){
  for(let j=0;j<4;j++){
   const x=-4-j*1.32;
   g.beam([x,H+1,-z],[x,H+1,z],.42,[white,steel,'#ba6846','#699a9b'][j],8);
   g.beam([x,H+1,0],[x,H+9,0],.36,steel,7);
   g.beam([x,H+9,0],[x+2,H+16,0],.31,'#ad6244',6);
   g.beam([x+2,H+16,0],[x+4,H+11,2],.27,white,6);
  }
  if(!off)for(let u of [-26,26]){g.cyl(-36,H+9,u,16,18,white,24);g.cyl(-36,H+18,u,16.3,.45,steel,24)}
 }else if(b.kind==='ore'){
  g.box(-8,H+7,0,3.65,2,b.length,steel);
  g.box(-9,H+14,0,9.4,26,12,'#a95735');
  g.beam([-9,H+24,0],[21,H+33,0],1.54,'#d28131',6);
  for(let u=-z+8;u<z;u+=18)g.box(-8,H+3,u,1,7,1.32,steel);
 }else if(b.kind==='reels'){
  for(let j=-3;j<=3;j++)for(let m=0;m<2;m++){
   const x=-23-m*15,u=j*14;
   const reel=(d,e,r,k)=>g.beam([x+d,H+6,u],[x+e,H+6,u],r,k,18);
   reel(-3,3,4.75,ink);
   for(let k of [-1,1]){
    reel(k*3,k*3.6,6,m?'#b4472c':'#dfa12e');reel(k*3.6,k*3.8,1.8,steel);
   }
  }
 }else if(b.kind==='anchors'){
  for(let j=-3;j<=3;j++)for(let i=0;i<8;i++){
   const x=-15-3*i,u=j*9+Math.sin(i)*2;
   g.box(x,H+.97,u,3.9,1.9,3.33,'#6c4b36');
   g.ring(x,H+2.03,u,1.34,.22,'#93654b');
  }
 }else if(b.kind==='bulk'){
  for(let u of [-52,48]){
   g.box(-56,H+9,u,62,18,82,'#b9c1c0');
   g.box(-56,H+18,u,64,.57,84,'#698292');
   crane(g,-12,H,u,46,1);
  }
 }else if(b.kind==='repair'){
  // Repair apron, high-bay workshops and racks of pipe beside the dock.
  g.box(-83,2.62,0,148,1.38,b.length,'#aaa99e');
  g.box(-39,3.34,0,8.5,.05,b.length,'#656967');
  for(let u=-52;u<55;u+=9)g.box(-39,3.39,u,.17,.04,4.4,white);
  const blue='#416b78',roof='#789094';
  for(const u of [-26,24]){
   g.box(-103,11.25,u,68,16,43,'#d8d8ce');
   g.box(-103,19.39,u,69,.61,44,roof);
   g.box(-68.82,17.34,u,.41,2.16,43,blue);
   for(const k of [-1,1]){
    g.box(-68.6,9.11,u+k*10.3,.9,11.6,14.85,blue);
    g.box(-68.1,9.02,u+k*10.3,.18,11.1,13.64,'#344551');
    g.box(-67.5,14.85,u+k*10.3,3.15,.3,15.1,gold);
    for(let j=0;j<4;j++)g.box(-67.92,10.37,u+k*10.3+j*3.16-4.74,.19,1.06,2.5,'#84a6ac');
   }
   for(let x=-129;x<-69;x+=12)g.box(x,19.79,u,1.83,.24,40,'#aabcba');
   for(let j=0;j<4;j++){
    const x=-48-j*1.53;
    g.beam([x,4.27,u-12],[x,4.27,u+12],.73,'#834937',8);
    g.beam([x,5.72,u-12],[x,5.72,u+12],.73,steel,8);
   }
  }
  for(const u of [-41,-34,14,21])for(const x of [-25,-29]){
   g.box(x,4.65,u,2.58,2.57,6.2,x===-25?blue:'#a44e30');
   g.box(x,6,u,2.64,.15,6.22,'#cccbc0');
  }
  for(const u of [32,39,46]){
   g.cyl(-26,8.1,u,2.27,9.6,white,12);
   g.cyl(-26,11.7,u,2.29,.47,blue,12);
  }
 }else if(!work){
  for(let i=0;i<5;i++){
   const x=-18,u=(i-2)*8+11;
   g.box(x,H+1.28,u,2.5,2.56,6.12,[steel,'#b2603f',white,'#47758a',gold][i]);
   g.box(x-4,H+1.28,u,2.5,2.56,6.12,'#4c676f');
  }
 }
}
// Inspection platforms, access towers and yard personnel move with the pontoon.
function dockTeam(s){
 const g=new Geo(),d=s.rotation.repair,age=d.elapsed;
 if(age<19.9||age>24.1||Offshore.roughWeather(s))return g;
 for(const side of [-1,1]){
  const x=side*gear.x,z=gear.stock-1.56;
  const yellow='#e3b94a',steel='#425057';
  g.box(x,-4.65,z,2.06,.15,1.64,steel);
  for(const dx of [-.91,.91])for(const dz of [-.7,.7]){
   g.box(x+dx,-4.89,z+dz,.09,.82,.09,steel);
   g.box(x+dx,-4.1,z+dz,.061,.98,.061,yellow);
  }
  for(const h of [-4.05,-3.63])g.box(x,h,z-.7,1.84,.05,.06,yellow);
  const tool=[x+side*.47,-3.28+.16*Math.sin(age*4),z+.94];
  deckWorker(g,[x+side*.45,-4.57,z+.4],0,1,0,tool,side>0?2:3);
  deckWorker(g,[x-side*.49,-4.57,z+.07],side*.56,.34,0,null,1);
  g.box(x-side*.4,-4.41,z-.38,.71,.32,.42,'#285783');
 }
 return g;
}
function floatingDock(){
 const a=Offshore.atlas,g=new Geo(),red='#ad4133',trim='#e1e1d9',steel='#394747',yellow='#ecb63e';
 const top=a.height-3.6;
 g.box(0,-1,0,a.beam,5.2,a.length,red);
 g.box(0,1.62,0,40,.16,a.length,'#6e7c74');
 for(const d of [-1,1]){
  g.box(d*22,7.4,0,5,12,a.length,red);
  g.box(d*22,top,0,5,.17,a.length,steel);
  g.box(d*22,top+.12,0,4.7,.16,a.length,yellow);
 }
 const low=poseGeo(g,0,0,0,a.h);
 for(let z=-59;z<=60;z+=3.9)for(const x of [-6,0,6]){
  g.box(x,2.12,z,1.75,.9,1.43,steel);g.box(x,2.69,z,1.73,.24,1.39,'#b79968');
 }
 for(const d of [-1,1]){
  for(let z=-62;z<63;z+=5){
   g.box(d*19.43,7.4,z,.35,11.8,.52,'#89382e');
   g.box(d*24.51,8,z,.18,10.6,.48,'#84322b');
   g.box(d*24.36,14.1,z,.12,1.33,.12,trim);
   if(z%10===-2||z%10===8)g.box(d*19.1,10.9,z,1.2,.33,1.1,'#fff0be');
  }
  g.box(d*24.36,14.7,0,.12,.12,126,trim);
  g.box(d*19.1,6.2,0,1.25,.24,125,yellow);
  for(let z of [-52,-10,30,54]){
   g.box(d*22,7.6,z,5.13,1.31,2.48,trim);
   g.box(d*22,7.6,z,5.17,1,2.14,steel);
  }
  const x=d*22,z=d*22;
  g.cyl(x,14.72,z,1.74,2.3,steel,10);
  g.box(x,16.2,z,3.35,1.66,5,yellow);
  g.box(x-d,17.55,z+1,1.62,1.66,2.1,trim);g.box(x-d,17.68,z+1,1.7,.84,2.17,'#234653');
  g.beam([x,16,z],[d*11,24,z+8],.64,yellow,6);
  g.beam([d*11,24,z+8],[d*11,12,z+8],.064,steel,4);
  drawHook(g,[d*11,12,z+8],.86);
  for(const u of [-60,60]){
   g.cyl(x,16.6,u,.14,5.76,trim,6);
   g.box(x,19.5,u,3,.68,.53,'#fff0c6');
  }
 }
 g.box(-22,15.9,-47,5.15,4.64,9,trim);g.box(-22,16.63,-47,5.23,1.17,9.15,'#294a56');
 g.box(-22,18.26,-47,5.5,.24,9.65,red);
 return {x:a.x,z:a.z,geo:poseGeo(g,0,0,0,a.h),low,range:3900,atlas:true};
}
function imbetibaApron(){
 // The yard shares the centre pier frame. Leave the OSM tanks and sheds clear.
 const b=Offshore.berthById('im2b'),g=new Geo(),H=3.29;
 g.box(24,H-.51,-114,233,1.02,136,'#686e70');
 paving(g,24,H+.012,-114,233,136,'#a6a6a0',10);
 const low=poseGeo(g,0,0,0,b.h);
 for(const z of [-58,-100,-142]){
  g.box(24,H+.02,z,232,.04,9,'#656967');
  for(let x=-90;x<139;x+=9)g.box(x,H+.053,z,4.6,.05,.18,'#e3d9ba');
  for(const d of [-1,1])g.box(24,H+.067,z+4.1*d,232,.06,.17,'#fbc349');
 }
 const paints=['#8f4b34','#267975','#ecb041','#dadbd1','#44677b'];
 for(const x of [-81,-69,-11,56,69,97,110,124]){
  for(const z of [-75,-121]){
   if(z===-121&&x===-11)continue;
   for(let i=0;i<3;i++){
    const u=x+i*3.2,h=i===1?2.7:5.4;
    g.box(u,H+h/2,z,2.73,h,11,paints[(Math.abs(x)+i)%5]);
    g.box(u,H+h+.05,z,2.76,.10,11.04,'#d2cbc0');
    for(const d of [-1,1])g.box(u,H+2.6,z+d*5.53,2.75,.13,.12,'#4a5251');
   }
  }
 }
 for(const x of [-88,-57,12,50,90,135]){
  g.cyl(x,H+9,-65,.22,18,'#535f60',6);
  g.box(x,H+18,-65,3.4,.75,.95,'#ffebb3');
 }
 for(let k=0;k<5;k++){
  const z=-111-k*3;
  g.beam([22,H+1,z],[47,H+1,z],.76,'#484d50',8);
  g.beam([22,H+2.48,z],[47,H+2.48,z],.76,'#555451',8);
 }
 for(const x of [85,108,131]){
  g.cyl(x,H+6,-162,9,12,'#ebeadc',20);
  g.cyl(x,H+12.2,-162,9.19,.4,'#8d9b99',20);
  g.beam([x,H+2,-153],[x,H+2,-150],.56,'#b55d3a',8);
 }
 g.beam([71,H+2,-150],[131,H+2,-150],.56,'#b55d3a',8);
 return {x:b.wallX,z:b.wallZ,geo:poseGeo(g,0,0,0,b.h),low,range:3300};
}
function northYard(g,b){
 // Retaining curb between the concrete working face, service road and
 // compacted sand. Keep every prop landward of the lifting bays.
 const H=b.height,L=b.length;
 g.box(-44,H-.78,0,50,1.48,L,'#8e8068');
 paintFloor(g,-24,H-.033,0,10,L,'#4d575d');
 for(const x of [-19.5,-28.5])paintFloor(g,x,H-.015,0,.18,L,'#d2b358');
 for(let z=-L/2+4;z<L/2;z+=8)paintFloor(g,-24,H-.014,z,.17,4.1,'#e4e0c7');
 for(let j=-3;j<=3;j++)paintFloor(g,-24,H-.009,j*.74,7.6,.39,'#d6d4bd');
 g.box(-29.25,H+.02,0,.48,.21,L,'#9b9789');
 paintFloor(g,-49,H-.031,0,39.45,L,'#c09967');
 for(let i=0;i<13;i++){
  const z=(seed(i+5)-.5)*(L-25),x=-33-seed(i+1)*30;
  for(const d of [-1,1])paintFloor(g,x+d,H-.014,z,.35,8+seed(i)*16,'#b18d61');
 }
 for(const z of [-38,37]){
  const y=H+.01;
  paintFloor(g,-54,y,z,21,27,'#767f81');
  paving(g,-54,y+.009,z,21,27,'#929b99',7);
  for(let j=-2;j<=2;j++)for(const k of [-1,1]){
   if(seed(j+z*k)<.27)continue;
   const x=-54+3.45*j,u=z+5.8*k;
   g.box(x,y+1.32,u,2.53,2.63,6.13,['#3b7378','#9e4c38','#cc9446','#465d71','#ede6d7'][j+2]);
   g.box(x,y+2.65,u,2.56,.08,6.14,'#bdc2b6');
  }
 }
}
function portObjects(){
 const items=[floatingDock(),imbetibaApron()],cranes=trackedCrane(),supports=launchModel(true),taxi=launchModel(false);
 for(const b of Offshore.berths){
  if(b.legacy)continue;
  const g=new Geo(),H=b.height,z=b.length/2,w=b.group==='T1'?12:b.kind==='imbetiba'?3:19;
  g.box(-w/2,H-1.38,0,w,2.73,b.length,'#687679');
  g.box(-w/2,H-.181,0,w,.36,b.length,'#727a7c');
  g.box(-.54,H+.026,0,1.07,.055,b.length,'#e6b23b');
  if(b.kind==='ore')g.box(-8,H+7,0,3.65,2,b.length,'#6a6a68');
  const low=poseGeo(g,0,0,0,b.h);
  if(b.kind!=='imbetiba')paving(g,-w/2,H+.01,0,w,b.length,b.kind==='supply'?'#969fa1':'#a6a69d',9);
  else if(pierPlans[b.id])paving(g,pierPlans[b.id].x,H+.014,0,pierPlans[b.id].width-.65,b.length-3,'#a2a5a3');
  if(pierPlans[b.id])cargoApron(g,pierPlans[b.id]);
  if(b.kind==='supply')northYard(g,b);
  pierEquipment(g,b);
  if(['repair','yard','anchors','reels'].includes(b.kind)){
   g.append(cranes,b.kind==='imbetiba'?-8.34:-8,H,b.kind==='imbetiba'?-17:-15);
  }
  items.push({x:b.wallX,z:b.wallZ,geo:poseGeo(g,0,0,0,b.h),low,range:4750});
 }
 for(const t of Offshore.launches)items.push({geo:poseGeo(t.kind==='B-Port'?supports:taxi,0,0,0,t.h),x:t.x,z:t.z,range:1550});
 return items;
}
function slipStructure(q,low=false){
 let g=new Geo(),a=q.along-q.width/2,b=q.along+q.width/2,back=q.back,edge=q.edge,x0=back-17,x1=edge+2;
 // Concrete walkways follow the water rectangle; they never fill the slip.
 for(let z of [a-3.2,b+3.2]){
  g.box((back+edge)/2,2.78,z,edge-back,1.07,6.4,portConcrete);
  g.box((back+edge)/2,3.35,z+(z<a?3:-3),edge-back,.09,.34,'#d3b54a');
  for(let x=back+5;x<edge-3;x+=low?24:12){g.box(x,1.48,z+(z<a?3.28:-3.28),2.6,2.95,.52,'#303c3e');g.box(x,3.4,z,2.1,.15,1.2,'#6e7777');g.cyl(x,3.8,z,.29,.69,'#333c3d',9);g.cyl(x,4.17,z,.43,.13,'#333c3d',9);}
  for(let x=back+3;x<edge;x+=24){g.box(x,13.2,z,1.12,20,1.12,portSteel);g.box(x,3.47,z,1.85,.37,1.85,'#c9c5b6');g.beam([x,20.5,z],[Math.min(x+4,edge),23.1,z],.17,portSteel,5)}
  for(let x=back+15;!low&&x<edge-7;x+=32){let side=z<a?1:-1;for(let y=.6;y<3.4;y+=.45)g.beam([x-.42,y,z+side*2.99],[x+.42,y,z+side*2.99],.055,C.yellow,4)}
  g.box((x0+x1)/2,19.5,z,x1-x0,.60,.48,'#4d666e');g.box((x0+x1)/2,20.0,z,x1-x0,.10,.33,'#263b42');
  for(let x=back+12;x<edge-4;x+=24)g.box(x,22.6,z,1.10,.17,2.5,'#ebecd7');
 }
 g.box(back-3.5,2.75,q.along,7,1.1,q.width+12,portConcrete);
 // Roof with a low dual pitch, seams and realistic open steel front.
 let y0=24.1,y1=26.25,L=b-a+9,z1=a-4.5,z2=b+4.5;
 g.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,q.along],[x0,y1,q.along],portRoof);
 g.quad([x0,y1,q.along],[x1,y1,q.along],[x1,y0,z2],[x0,y0,z2],'#abb4b4');
 g.box((x0+x1)/2,y1+.09,q.along,x1-x0,.18,.25,'#e0ddd0');
 for(let x=x0+1;x<x1;x+=low?12:3.5){g.beam([x,y0+.04,z1],[x,y1+.04,q.along],.035,'#9aa3a1',4);g.beam([x,y1+.04,q.along],[x,y0+.04,z2],.035,'#969fa0',4)}
 for(let x=x0;x<x1;x+=24){g.beam([x,23.2,z1],[x,23.2,z2],.25,portSteel,6);g.beam([x,23.2,z1],[x,25.8,q.along],.15,portSteel,5);g.beam([x,25.8,q.along],[x,23.2,z2],.15,portSteel,5);for(let k=0;k<(low?0:4);k++){let zz=z1+L*k/4;g.beam([x,23.2,zz],[x,24.0+1.8*(1-Math.abs((zz+L/8-q.along)/(L/2))),zz+L/8],.075,portSteel,4)}}
 // Moving overhead bridges are shared meshes rendered by railTraffic.
 // End wall and loading zone; visible framework rather than a closed box.
 g.box(x0-1,12.8,q.along,.7,20.6,q.width+8.9,'#acb7ba');
 for(let z=a+3;z<b;z+=5)g.box(x0-.55,13,z,.08,6.1,3.15,'#68818a');
 g.box(edge+1.65,22.9,q.along,.38,.95,q.width+8.9,'#6c8288');
 // Number plates at the entrance: custom seven-segment mesh on steel.
 g.box(edge+1.92,21.35,q.along,.25,2.7,3.9,'#213943');
 drawDockDigit(g,q.id,edge+2.08,21.35,q.along,1.5,'#f0eddb');
 return dockMesh(g)
}
function drawDockDigit(g,n,x,y,z,scale,k){
 let segments=[[0,1,.8,.13],[.41,.5,.13,.82],[.41,-.5,.13,.82],[0,-1,.8,.13],[-.41,-.5,.13,.82],[-.41,.5,.13,.82],[0,0,.8,.13]],codes=['012345','12','01643','01236','5612','05623','056234','012','0123456','012356'];for(let i of codes[n]){let [u,v,w,h]=segments[+i];g.box(x,y+v*scale,z+u*scale,.055,h*scale,w*scale,k)}
}
function portYard(){
 let g=new Geo();
 // Visible open paved logistics yards, low industrial buildings and cargo stacks.
 for(let [cx,cz,w,l] of [[-225,-329,142,260],[-226,295,142,330],[-177,3,93,286]]){
  g.box(cx,2.39,cz,w,.10,l,'#767e7d');
  paving(g,cx,2.451,cz,w,l,'#999e9b',14);
  for(let z=cz-l/2+11;z<cz+l/2-10;z+=23)g.box(cx,2.46,z,w-10,.035,.2,'#ccc6a9');
  for(let z=cz-l/2+30;z<cz+l/2-20;z+=42)for(let x=cx-w/2+13;x<cx+w/2-10;x+=11){if(seed(x+z)>.24){let k=['#98714a','#9b4c36','#627b78','#cbc7a8'][Math.floor(seed(x*2+z)*4)];g.box(x,3.77,z,2.5,2.6,6.1,k);g.box(x,3.77,z+3.06,2.29,2.4,.07,tint(k,.82));if(seed(x-z)>.66)g.box(x,6.37,z,2.5,2.6,6.1,k);}}
 }
 for(let [x,z,w,l] of [[-354,-350,112,170],[-354,280,128,205],[-305,-18,110,190]]){
  g.box(x,9,z,w,13,l,'#e2e1d8');g.box(x,15.7,z,w+2,.65,l+2,'#a9b3b2');for(let dz=-l/2+12;dz<l/2;dz+=15){g.box(x+w/2+.05,7,z+dz,.11,6.4,8.1,'#536a72');g.box(x+w/2+.13,12,z+dz,.15,.7,8.1,'#84999c');}for(let dx=-w/2+10;dx<w/2;dx+=17)g.box(x+dx,16.15,z,3,.35,l*.84,'#8c9b9c');
 }
 // Diesel tank cluster and manifold pipe runs kept inside the yard.
 for(let x of [-476,-430])for(let z of [-210,-160,-110,-60]){g.cyl(x,9.2,z,17,14,'#d8dbd4',24);g.cyl(x,16.4,z,17.2,.56,'#b6c0be',24);g.ring(x,16.9,z,13.8,.10,'#e1e2d8');g.beam([x,2.6,z+17],[x,4.3,z+24],.40,'#a5b3b3',8)}
 for(let z=-440;z<=430;z+=55){g.cyl(-155,11.5,z,.19,18,'#70868b',8);g.beam([-155,20.4,z],[-151,20.4,z],.13,portSteel,6);g.box(-150.6,20.3,z,1,.33,.55,'#ede0af');}
 return dockMesh(g)
}
function mooredPortModel(t,i){let g=poseGeo(fleetShip('support',['#b94e32','#244f66','#26919e','#c75038'][i]),t.x,0,t.z,t.h),q=Offshore.slipById(t.slip),line=new Geo();
 for(let side of [-1,1])for(let lon of [-25,26]){let a=Offshore.dockLocal(q.edge-21+lon,q.along+side*8.8),b=Offshore.dockLocal(q.edge-21+lon*.68,q.along+side*(q.width/2+3.2));g.beam([a.x,5.2,a.z],[b.x,3.95,b.z],.095,'#a49c81',5)}return g}
function quayEdges(){
 let g=new Geo(),p=Offshore.geo.land.p;
 // Sandy beach bands on the channel's natural banks and rock embankments by the entrance.
 // Width is deliberately small, preserving the actual navigation silhouette.
 for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length],len=Math.hypot(a[0]-b[0],a[1]-b[1]);if(len<1||len>480)continue;
  let mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(Math.hypot(mx,mz)>6700)continue;
  let h=Offshore.dockHeading,loc=(mx+70)*Math.cos(h)-(mz-100)*Math.sin(h),along=(mx+70)*Math.sin(h)+(mz-100)*Math.cos(h);
  if(loc<45&&loc>-155&&along>-510&&along<565)continue;
  let dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,rx=-dz,rz=dx;
  // land polygon CCW: inward left; use a top ribbon on the land side.
  const rock=loc>180&&loc<460&&Math.abs(along)<1700;
  if(Offshore.berths.some(q=>Math.hypot(mx-q.wallX,mz-q.wallZ)<q.length*.52+12))continue;
  const w=rock?7:9+seed(i+51)*9;
  const strip=(u,v,y,k)=>g.quad([a[0]+rx*u,y,a[1]+rz*u],[a[0]+rx*v,y,a[1]+rz*v],
   [b[0]+rx*v,y,b[1]+rz*v],[b[0]+rx*u,y,b[1]+rz*u],k);
  strip(0,w,2.353,rock?'#827f72':tint('#dbb77f',.93+.12*seed(i)));
  if(!rock)strip(0,w*.24,2.366,'#b19067');
  if(loc>180&&loc<460&&Math.abs(along)<1700){for(let j=0;j<len;j+=8){let x=a[0]+dx*j+rx*2.5,z=a[1]+dz*j+rz*2.5;oval(g,x,2.20,z,2.8,.68,2.4,tint('#9a9d90',.78+.32*seed(i+j)),6,3)}}
 }return g
}
// Scenic infill only. Keep mapped objects, chart, coast and collision data intact.
function macaeInfill(data){
 const lots=[],blocks=[],roads=[],spots=[];
 function block(p){
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]);
  blocks.push([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]);
 }
 for(const b of [...data.features,...data.buildings])block(b.p);
 for(const road of data.roads)for(let i=1;i<road.p.length;i++){
  const [x,z]=road.p[i-1],[X,Z]=road.p[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
  if(len<.1)continue;
  const u=dx/len,v=dz/len;
  roads.push([x,z,u,v,len,road.w/2]);
  for(let d=10;d<len-6;d+=22)for(let side of [-1,1]){
   const a=x+u*d-side*v*19,b=z+v*d+side*u*19;
   if(Math.hypot(a+77700,b+57600)<1550)spots.push([a,b,u,v,seed(a+b)]);
  }
 }
 spots.sort((a,b)=>a[4]-b[4]);
 for(const [x,z,u,v] of spots){
  const tall=seed(x)>.84,w=tall?7:4.5,l=tall?9:6.5,r=Math.hypot(w,l)+1;
  if(blocks.some(([a,b,c,d])=>x+r>a&&x-r<b&&z+r>c&&z-r<d))continue;
  if(roads.some(([a,b,ux,uz,len,half])=>{
   const dx=x-a,dz=z-b,t=Math.min(len,Math.max(0,dx*ux+dz*uz));
   return (dx-t*ux)**2+(dz-t*uz)**2<(r+half)**2;
  }))continue;
  if(Offshore.signedPolygon(x,z,data.land.p)<r+6)continue;
  const p=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([a,b])=>[x+u*a-v*b,z+v*a+u*b]);
  lots.push({p,t:[[0,1,2],[0,2,3]],type:tall?'apartments':'house',h:tall?15+3*Math.floor(seed(z)*7):3.3+(seed(z)>.62?3:0),scenic:true});
  block(p);if(lots.length===220)break;
 }
 return lots;
}
function macaeBuilding(t,b,x,z){
 const g=t.geo,top=2.4+b.h,ind=b.type==='industrial',high=b.h>10;
 const choose=(colors,n)=>colors[Math.floor(seed(n)*colors.length)];
 const wall=ind?'#c5cbcb':choose(['#ded5bd','#e7e2d2','#d3c2aa','#c5d1cb','#dae0dd','#d7b599','#bfcccf'],x);
 const roof=ind?'#607d87':high?'#979f9d':choose(['#ad6044','#934f3a','#9d7362','#c37651','#919897'],z);
 geoSolid(g,b,2.4,top,wall,roof,t.x,t.z);
 if(ind){buildingFeatures(g,b,t.x,t.z);return}
 if(Math.hypot(x+77700,z+57600)>1750)return;
 const local=([a,c],y)=>[a-t.x,y,c-t.z];
 if(b.scenic&&!high){
  const [a,c,d,e]=b.p.map(q=>local(q,top)),left=interpolate(a,c,.5),right=interpolate(e,d,.5);
  left[1]=right[1]=top+1.65;
  g.quad(a,left,right,e,roof);g.quad(left,c,d,right,tint(roof,.86));
  g.tri(a,c,left,wall);g.tri(d,e,right,wall);
 }
 if(high)g.box(x-t.x,top+.91,z-t.z,4.1,1.8,3.5,'#b4b9b4');
 // Recessed glazing bands on the longest sea-facing walls, with a small geometry budget.
 const edges=b.p.map((a,i)=>{
  const c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1];
  return {a,c,dx,dz,len:Math.hypot(dx,dz)};
 }).filter(e=>e.len>5).sort((a,b)=>b.len-a.len).slice(0,high?4:2);
 for(const {a,c,dx,dz,len} of edges){
  const sign=(a[0]-x)*dz-(a[1]-z)*dx>0?1:-1;
  function point(f,y){return local([a[0]+f*dx+sign*.08*dz/len,a[1]+f*dz-sign*.08*dx/len],y)}
  const floors=Math.max(1,Math.min(12,Math.round(b.h/3.2))),n=high?3:2;
  for(let k=0;k<floors;k++){
   const y=2.4+(k+.32)*b.h/floors;
   for(let i=0;i<n;i++){
    const l=(i+.13)/n,r=(i+.87)/n;
    g.quad(point(l,y),point(r,y),point(r,y+1.3),point(l,y+1.3),seed(x+z+k*27+i*4)>.44?'#735321':k%2?'#496575':'#536c77');
   }
  }
 }
}
// Local port geometry keeps its detail, but there is only one mainland.
// Adjacent strips share vertices along the mapped plan-view contour.
function coastObjects(){
 const {p,t}=Offshore.coast,ox=-41000,oz=-27500;
 const land=new Geo(),tiles=new Map();
 // Set the inland plate back under the sloping beach. Share each seam
 // vertex with its neighbour, including the two local harbour joins.
 const natural=z=>z<Offshore.geo.bounds[0][1]&&z>Offshore.macae.bounds[1][1]||z>Offshore.geo.bounds[1][1];
 const bank=p.map(([x,z],i)=>{
  if(!i||i>=p.length-3||!natural(z))return [0,0];
  const dx=p[i+1][0]-p[i-1][0],dz=p[i+1][1]-p[i-1][1];
  const width=Math.min(21,Math.hypot(dx,dz)*.36)/Math.max(.01,Math.hypot(dx,dz));
  return [-dz*width,dx*width];
 });
 const inner=p.map(([x,z],i)=>[x+bank[i][0],z+bank[i][1]]);
 geoSurface(land,{p:inner,t},2.25,'#829671',ox,oz);
 function tile(x,z){
  const a=Math.floor(x/4200),b=Math.floor(z/4200),id=a*100+b;
  if(!tiles.has(id))tiles.set(id,{geo:new Geo(),x:a*4200+2100,z:b*4200+2100,range:14300});
  return tiles.get(id);
 }
 for(let i=1;i<p.length-2;i++){
  const [x,z]=p[i-1],[X,Z]=p[i],length=Math.hypot(X-x,Z-z);
  const T=tile((x+X)/2,(z+Z)/2),g=T.geo;
  const offset=(v,w,k)=>w*((1-v)*bank[i-1][k]+v*bank[i][k])/21;
  const P=(v,h,w=0)=>[x+(X-x)*v+offset(v,w,0)-T.x,h,z+(Z-z)*v+offset(v,w,1)-T.z];
  if(natural((z+Z)/2)){
   const n=Math.ceil(length/115),inland=([a,b,c])=>Offshore.mainland(a+T.x,c+T.z);
   for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n,k=i*73+j;
    g.quad(P(u,-3),P(v,-3),P(v,.08),P(u,.08),'#ac926b');
    g.quad(P(u,.08),P(v,.08),P(v,.54,3),P(u,.54,3),'#c7ad7d');
    g.quad(P(u,.54,3),P(v,.54,3),P(v,2.31,21),P(u,2.31,21),'#dfc993');
    g.quad(P(u,2.31,21),P(v,2.31,21),P(v,2.37,36),P(u,2.37,36),'#c8b981');
    if(length/n<22||!inland(P(u,0,60))||!inland(P(v,0,60)))continue;
    const peak=P((u+v)/2,3.6+seed(k)*4.5,55);
    g.tri(P(u,2.28,30),P(v,2.28,30),peak,tint('#819959',.83+seed(k+6)*.3));
    g.tri(P(v,2.28,30),P(v,2.27,92),peak,'#768350');
    g.tri(P(u,2.28,30),P(u,2.27,92),peak,'#718751');
   }
   // Back the beach below the running waterline, not on the chart boundary.
   g.quad(P(0,-4,20),P(1,-4,20),P(1,2.25,21),P(0,2.25,21),'#b39d6d');
  }else g.quad(P(0,-3),P(1,-3),P(1,2.25),P(0,2.25),'#9a987b');
 }
 return [{geo:land,x:ox,z:oz,range:86000},...tiles.values()];
}
function acuObjects(data=Offshore.geo){
 let ground=new Geo(),tiles=new Map();

 let center=p=>p.reduce((q,a)=>[q[0]+a[0]/p.length,q[1]+a[1]/p.length],[0,0]);
 function tile(x,z){let ox=Math.floor(x/650)*650+325,oz=Math.floor(z/650)*650+325,key=ox+','+oz;if(!tiles.has(key))tiles.set(key,{geo:new Geo(),x:ox,z:oz,range:2800});return tiles.get(key)}
 for(let f of data.features){
 if(f.type==='island'){
  const [x,z]=center(f.p),h=Math.min(65,3+f.p.length*.54);
  geoSolid(ground,f,-1,2.8,'#998c76','#638359');
  for(const [i,a] of f.p.entries()){
   const b=f.p[(i+1)%f.p.length];ground.tri([a[0],2.8,a[1]],[x,h,z],[b[0],2.8,b[1]],tint('#567652',.78+.35*seed(i)));
  }
  continue;
 }
 if(f.type==='pier'){
  geoSolid(ground,f,-1,3.4,'#586467','#808b90');
  // Imbetiba uses the same surveyed edges for equipment and collision.
  continue;
 }let pal={port:'#929a9b',water:'#42899c',wetland:'#668b6c',sand:'#dcb77e',wood:'#618a63',tank:'#9a9c85'}[f.type]||'#789471';geoSurface(ground,f,f.type==='sand'?2.345:2.32,pal);let [x,z]=center(f.p),t=tile(x,z),g=t.geo,lx=x-t.x,lz=z-t.z;
 if(f.type==='tank'){let radius=Math.max(4,Math.min(28,Math.sqrt(Math.abs(f.p.reduce((s,a,i)=>{let b=f.p[(i+1)%f.p.length];return s+a[0]*b[1]-a[1]*b[0]},0))/Math.PI/2)));g.cyl(lx,10,lz,radius,15,'#d2d5cb',16);g.cyl(lx,17.8,lz,radius*.96,.5,'#a1b0ac',16)}
 if(f.type==='port'&&f.name&&f.name!=='Terminal B-Port'){ // fictional warehouses and logistics yards on mapped industrial sites
  let e=f.p.map(p=>Math.hypot(p[0]-x,p[1]-z)),radius=Math.min(90,Math.max(15,Math.min(...e)*.45));
  g.box(lx,8,lz,Math.max(20,radius*1.2),12,Math.max(23,radius*.65),'#d7d7c6');g.box(lx,14.35,lz,Math.max(22,radius*1.24),.85,Math.max(25,radius*.7),'#526f73');
  if(radius>28){for(let k=0;k<3;k++)g.box(lx-radius*.5+k*9,4.1,lz+radius*.56,7,3.1,13,['#b65a3e','#78989e','#c0a765'][k]);}
 }
 if(f.type==='wood'||f.type==='wetland'){for(let k=0;k<Math.min(24,Math.max(5,f.p.length));k++){let i=(k*7)%f.p.length,px=(f.p[i][0]*(.36+seed(k)*.28)+x*(.64-seed(k)*.28))-t.x,pz=(f.p[i][1]*(.36+seed(k)*.28)+z*(.64-seed(k)*.28))-t.z;treeModel(g,px,pz,.65+seed(i+k)*.75,k+i)}}
 }
 // Lines and extruded actual building footprints use their shared east/north coordinates.
 for(let road of data.roads)for(let i=1;i<road.p.length;i++){let a=road.p[i-1],b=road.p[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.2||l>1500)continue;let t=tile((a[0]+b[0])/2,(a[1]+b[1])/2),w=road.w/2,rx=dz/l*w,rz=-dx/l*w,x=a[0]-t.x,z=a[1]-t.z,X=b[0]-t.x,Z=b[1]-t.z;t.geo.quad([x+rx,2.4,z+rz],[x-rx,2.4,z-rz],[X-rx,2.4,Z-rz],[X+rx,2.4,Z+rz],'#808984')}
 const city=data===Offshore.macae;
 for(const b of city?[...data.buildings,...macaeInfill(data)]:data.buildings){
  const [x,z]=center(b.p),t=tile(x,z);
  if(city){macaeBuilding(t,b,x,z);continue}
  geoSolid(t.geo,b,2.4,2.4+b.h,b.type==='industrial'?'#c5cbcb':'#d7c3a7',b.type==='industrial'?'#607d87':'#a76b4c',t.x,t.z);
  if(Math.hypot(x,z)<2400)buildingFeatures(t.geo,b,t.x,t.z);
 }
 for(let m of data.marks){let g=new Geo(),color=m.colour.includes('red')?'#b83f35':m.colour.includes('green')?'#3d9567':'#e6d18a',fixed=m.type!=='buoy_lateral';g.cyl(0,.25,0,fixed?.6:1.5,fixed?.5:.65,'#404c4a');g.cyl(0,fixed?2.2:1.4,0,fixed?.4:.6,fixed?4:2.2,color,12);g.cyl(0,fixed?4.5:2.9,0,.42,.7,color,8);g.cyl(0,fixed?5:3.4,0,.25,.32,'#f8eaa6',8);tiles.set('mark-'+m.x+','+m.z,{geo:g,x:m.x,z:m.z,range:10000})}
 if(data===Offshore.macae){
  const [x,z]=data.bounds[0];
  for(let i=0;i<ground.d.length;i+=9){ground.d[i]-=x;ground.d[i+2]-=z}
  return [{geo:ground,x,z,range:24000},...tiles.values()];
 }
 let detail=dockGeometry(),yard=portYard(),edges=quayEdges(),slipObjects=Offshore.slips.map(q=>({geo:slipStructure(q),low:slipStructure(q,true),x:0,z:0,range:3500})),moored=Offshore.parkedVessels.map((t,i)=>({geo:mooredPortModel(t,i),x:0,z:0,range:3400}));
 return [{geo:ground,x:0,z:0,range:15000},...tiles.values(),{geo:detail,x:0,z:0,range:3500},{geo:yard,x:0,z:0,range:3200},{geo:edges,x:0,z:0,range:8500},...slipObjects,...moored]
}
function semiPlatform(){
 let g=platform(); // additional visible pontoons, broad columns, diagonal truss and service decks
 for(let x of [-15,15]){g.box(x,1.05,0,10,3,58,'#963b2e');for(let z of [-20,20])g.cyl(x,5,z,5.4,9,'#cc6240',16)}
 g.box(0,9,0,34,2.2,8,'#ab4c35');return g;
}
function worldObjects(){
 const models={fpso:fpso(),fixed:platform(),semi:semiPlatform()};models.tlp=models.fixed;
 const others={},targets=new Set(Object.values(Offshore.missionIds));
 for(const type of ['fpso','fixed','semi']){
  const g=new Geo(),ship=type==='fpso';g.append(models[type]);
  for(const d of [-1,1])for(const e of [-1,1])crane(g,d*18,workLevel(ship),e*socketZ(ship),33,d);
  others[type]=g;
 }
 others.tlp=others.fixed;
 return [...coastObjects(),...portObjects(),...acuObjects(),...acuObjects(Offshore.macae),...Offshore.allUnits.map(u=>{
  const set=targets.has(u.id)?models:others;
  return {geo:set[u.type]||set.fixed,x:u.x,z:u.z,range:12000,facility:u};
 })];
}
const bridgePosts=[-6.26,-4.26,-2.06,2.06,4.26,6.26];
function bridgeCamera(s,aft,yaw,pitch,wing=0,consoleView=false){
 const local=(x,y,z)=>[s.x+Math.cos(s.h)*x+Math.sin(s.h)*z,y,s.z-Math.sin(s.h)*x+Math.cos(s.h)*z];
 const x=wing?wing*wingPlan.eye:consoleView?-pilotSeat.spacing:0;
 const z=wing?wingPlan.z:(consoleView?seatZ(aft)+(aft?-1:1)*pilotSeat.face:aft?9.22:21.936)+bridgeOffset;
 const y=walkLevels[3]+(wing?1.72:consoleView?pilotSeat.height:aft?1.72:1.84);
 const dy=Math.sin(pitch)*45,f=Math.cos(pitch)*45;
 let a=yaw+(wing?wing*Math.PI/2:aft?Math.PI:0);return {eye:local(x,y,z),look:local(x+Math.sin(a)*f,y+dy,z+Math.cos(a)*f)}
}
// A screen-space neon marker is projected from the actual structure's world position.
// No arrow is attached to a temporary waypoint, which is shown only on the chart.
function targetMarker(s){
 if(s.trial||s.balance?.loss)return null;
 const zone=Offshore.anchorage[s.plot?.points?.at(-1)?.id]||Offshore.anchorage[Offshore.current(s)[4]];
 if(zone&&Offshore.dist(s,zone)<3500&&Offshore.dist(s,zone)>50)return {x:zone.x,z:zone.z,y:16,label:zone.name,kind:'anchor'};
 let u=Offshore.displayUnit(s),w=Offshore.workMarker(s);
 if(u){if(Offshore.dist(s,u)>5000)return null;return {x:u.x,z:u.z,y:u.type==='fpso'?66:71,label:u.id,kind:'unit'};}
 if(s.berthId&&w&&!s.moored&&Offshore.dist(s,w)<1500)return {x:w.x,z:w.z,y:7,label:w.name,kind:'berth'};
 if(s.slipId&&w&&Offshore.dist(s,w)<1800)return {x:w.x,z:w.z,y:27,label:'SLIP '+s.slipId,kind:'berth'};
 if(!s.moored&&w?.id==='port'&&Offshore.dist(s,w)<1800)return {x:w.x,z:w.z,y:6,label:'BERÇO T2',kind:'berth'};
 return null;
}
function projectTarget(mark,eye,look,width,height,vertical=[0,1,0]){
 if(!mark||width<=0||height<=0)return null;
 let forward=V.norm(V.sub(look,eye)),right=V.norm(V.cross(vertical,forward)),up=V.cross(forward,right),d=V.sub([mark.x,mark.y,mark.z],eye),depth=V.dot(d,forward);
 if(depth<.5)return null;
 let f=height/(2*viewHalfTan),x=width/2+V.dot(d,right)*f/depth,y=height/2-V.dot(d,up)*f/depth;
 if(x<16||x>width-16||y<22||y>height-12)return null;
 return {x,y};
}

/* Interior independently modeled for a forward-facing PSV bridge. */
function bridgeY(y){return walkLevels[3]+(y-8.82)*.72}
function shiftBridge(g){for(let i=0;i<g.d.length;i+=9){g.d[i+1]=bridgeY(g.d[i+1]);g.d[i+2]+=bridgeOffset;let n=V.norm([g.d[i+3],g.d[i+4]/.72,g.d[i+5]]);g.d[i+3]=n[0];g.d[i+4]=n[1];g.d[i+5]=n[2]}return g;}
// Seat and instruments share a common local frame. All heights here are
// in metres except for the unscaled bridge model (converted by bridgeY).
const stations=[{sign:1,z:19.64},{sign:-1,z:9.14}];
const pilotSeat={spacing:1.178,base:.567,height:1.76,face:.14};
const seatZ=aft=>aft?10.46:18.33;
const consoles=[-1.86,-.628,.628,1.86],monitorY=10.317,screenLean=.207;
const frontScreens=consoles.map((x,i)=>({i,x,y:monitorY,z:stations[0].z,w:1.126,h:.908,lean:screenLean}));
// Rear station has two arm-mounted tablets and two small central readouts.
// X is positive to the right as seen by the operator facing aft.
const aftScreens=[-.785,-.262,.262,.785].map((x,i)=>{
 const arm=i===0||i===3;
 return {i,x,arm,y:arm?10.42:10.49,z:arm?9.72:9.48,w:arm?.43:.473,h:arm?.397:.426,lean:arm?.44:.32};
});
function monitorPoint(f,m,u,v,d=-.031){
 const dy=(.5-v)*m.h;
 return [f*(m.x+(u-.5)*m.w),m.y+dy,m.z+f*(d+m.lean*dy)];
}
const bridgeHalf=6.26;
const faces=[{end:21.72,f:1,sill:9.45},{end:9.18,f:-1,sill:9.46}];
function windowEdge(face,x,y){
 const h=(y-face.sill)/(12.77-face.sill);
 return [x*(1+.042*h),y,face.end+face.f*.62*h];
}
// Local station coordinates keep the LCD surface, frame, and picking ray aligned.
function screenPoint(f,z,x,y,d=0){
 return [f*x,y,z+f*(d+screenLean*(y-monitorY))];
}
function bridgeSeat(g,f,z,x){
 const leather='#1c2832',pad='#303e48',pipe='#788489';
 const Z=seatZ(f<0);
 const box=(u,y,d,w,h,l,k)=>g.box(x+u,y,Z+d*f,w,h,l,k);
 box(0,8.92,0,1.17,.12,1.77,'#252d30');
 for(const k of [-1,1]){
  box(k*.408,9,0,.051,.058,1.66,pipe);
  box(k*.53,8.996,0,.045,.015,1.7,'#d7b04a');
 }
 for(let j=-5;j<6;j++)box(j*.10,9.009,-.84,.096,.017,.075,j%2?'#171e20':'#ffcc53');
 g.cyl(x,9.05,Z,.31,.13,leather,16);
 g.cyl(x,9.56,Z,.13,1.05,pipe,16);g.cyl(x,9.29,Z,.165,.49,leather,16);
 const cushion=g.d.length;
 box(0,9.51,0,.56,.21,.54,leather);
 box(0,9.21,.42,.57,.055,.37,pipe);
 for(let i=-4;i<5;i++)box(i*.06,9.244,.42,.03,.017,.34,leather);
 oval(g,x,9.68,Z,.392,.15,.422,pad,16,8);
 // Tapered padded shell, stitched back panels and a mesh chart pocket.
 const rows=[[9.53,.26,-.23],[9.75,.39,-.29],[10.51,.384,-.38],[10.95,.306,-.43],[11.11,.247,-.435],[11.15,.17,-.44]];
 const P=(j,i)=>{
  const [y,w,d]=rows[j],a=i*Math.PI/8;
  return [x+w*Math.sin(a),y,Z+f*(d+.145*Math.cos(a))];
 };
 for(let i=0;i<16;i++){
  for(let j=1;j<rows.length;j++)g.quad(P(j-1,i),P(j,i),P(j,i+1),P(j-1,i+1),i>4&&i<12?leather:pad);
  g.tri(P(5,i),P(5,i+1),[x,11.164,Z-f*.44],pad);
 }
 for(let j=0;j<3;j++)oval(g,x,9.99+.306*j,Z-f*(.205+.035*j),.307,.203,.076,pad,12,6);
 box(0,10.03,-.525,.46,.47,.029,'#111c25');
 for(let j=0;j<5;j++){
  g.beam([x-.221+j*.073,9.84,Z-f*.55],[x-.073+j*.073,10.23,Z-f*.55],.009,'#52606b',4);
  g.beam([x-.073+j*.073,9.84,Z-f*.55],[x-.221+j*.073,10.23,Z-f*.55],.009,'#52606b',4);
 }
 for(let k of [-1,1]){
  box(k*.394,9.91,-.075,.066,.47,.092,pipe);
  oval(g,x+k*.403,10.116,Z+f*.08,.092,.109,.397,leather,12,6);
  box(k*.407,10.142,.417,.183,.091,.208,pad);
  g.cyl(x+k*.41,10.22,Z+f*.435,.044,.089,k<0?'#d85035':'#5ac5ad',8);
 }
 // Raise the cushion, back, arm rests and foot plate as a unit.
 for(let i=cushion+1;i<g.d.length;i+=9)g.d[i]+=.418;

}
function wheelhouse(g){
 const steel='#273744',rubber='#111c25',slate='#354553',metal='#a8b3b5';
 for(let i=0;i<67;i++){
  const x=-6.225+i*.186;
  for(let z=9.15-(i%4)*.73;z<21.78;z+=3.32){
   const a=Math.max(9.15,z),b=Math.min(z+3.312,21.78);
   if(b>a)g.quad([x,8.854,a],[x,8.854,b],[x+.182,8.854,b],[x+.182,8.854,a],tint('#985638',.76+.36*seed(i+z)));
  }
 }
 for(let i=0;i<28;i++){
  const z=8.55+i*.493;
  g.box(0,12.949,z+.24,13.13,.08,.486,i%2?'#f1e7d5':'#eadeca');
 }
 for(const x of [-5.3,-2.7,0,2.7,5.3])for(const z of [10.2,12.95,15.53,18.18,20.8]){
  g.cyl(x,12.89,z,.151,.051,metal,12);g.cyl(x,12.85,z,.116,.043,'#fff9e7',12);
 }
 for(const x of [-4.6,4.6])for(const z of [13.4,17.6]){
  g.box(x,12.88,z,.76,.08,.5,metal);
  for(let j=-4;j<=4;j++)g.box(x,12.83,z+j*.052,.63,.035,.022,steel);
 }
 for(const {sign:f,z} of stations){
  const box=(x,y,d,w,h,l,k)=>g.box(f*x,y,z+f*d,w,h,l,k);
  if(f>0)for(const x of consoles){
   box(x,9.34,.18,1.18,.96,.76,steel);
   for(let j=0;j<6;j++)box(x,9.12+j*.06,-.209,.82,.022,.022,rubber);
   box(x,9.80,-.098,1.244,.144,1.25,slate);
   box(x,9.76,-.718,1.23,.109,.055,metal);
   const frame=new Geo();
   frame.box(x,monitorY,.080,1.221,1.027,.19,rubber);
   frame.box(x,monitorY,-.018,1.136,.923,.019,'#091720');
   frame.box(x+.492,9.836,-.024,.056,.018,.01,'#6df794');
   for(let i=0;i<frame.d.length;i+=9){
    const d=frame.d;g.d.push(...screenPoint(f,z,d[i],d[i+1],d[i+2]),f*d[i+3],d[i+4]-screenLean*d[i+5],f*d[i+5],d[i+6],d[i+7],d[i+8]);
   }
   box(x,9.888,-.485,.617,.044,.312,rubber);
   for(let i=-5;i<=5;i++)for(let j=0;j<4;j++)box(x+.051*i,9.932,-.588+j*.062,.044,.043,.05,j===0&&i===5?'#64cdb0':i===-5?'#96afb7':'#5c6d79');
   for(const k of [-1,1]){
    const X=(x+k*.415)*f,Z=z-.48*f;
    g.cyl(X,9.91,Z,.085,.083,rubber,12);
    oval(g,X,9.96,Z,.055,.067,.055,k>0?metal:'#da9e64',10,5);
   }
  }
  if(f<0)for(const m of aftScreens){
   const x=-m.x;
   if(m.arm){
    const a=[x,10.57,seatZ(true)-.41],b=[x,10.37,m.z+.089];
    g.beam(a,b,.035,metal,8);
    g.cyl(x,10.585,a[2],.052,.088,rubber,10);
   }else{
    g.box(x,9.74,m.z+.021,.497,.76,.224,steel);
    g.cyl(x,10.17,m.z,.044,.406,metal,8);
   }
   const frame=new Geo();
   frame.box(0,0,.024,m.w+.052,m.h+.064,.087,slate);
   frame.box(0,0,-.018,m.w+.013,m.h+.017,.017,rubber);
   const d=frame.d;
   for(let i=0;i<d.length;i+=9){
    g.d.push(x-d[i],m.y+d[i+1],m.z-d[i+2]-m.lean*d[i+1],
     -d[i+3],d[i+4]-m.lean*d[i+5],-d[i+5],d[i+6],d[i+7],d[i+8]);
   }
  }
  // Shared controls between the seats. No transverse desk at the aft glazing.
  box(0,9.4,-1.34,.768,1.06,1.43,steel);
  box(0,9.95,-1.355,.816,.142,1.49,slate);
  box(0,10.01,-2.10,.853,.082,.056,metal);
  for(const k of [-1,1]){
   bridgeSeat(g,f,z,k*pilotSeat.spacing);
   for(let j=0;j<2;j++){
    const x=k*(.113+.165*j);
    box(x,10.032,-1.236,.149,.037,.607,rubber);
    for(let n=-3;n<=3;n++)box(x+.055,10.064,-1.236+n*.074,.03,.012,.012,n?'#dddcc9':'#69e2ae');
    box(x,10.072,-.843,.10,.08,.093,j?'#bf493f':'#60b38c');
   }
   for(let n=0;n<3;n++)box(k*(.095+n*.101),10.045,-1.63,.076,.041,.073,n===0?'#e9b156':rubber);
  }
  box(0,10.06,-1.86,.543,.103,.38,rubber);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)box(.086*i-.043,10.134,-1.76-j*.077,.065,.036,.059,i===3?'#6bada9':metal);
  g.beam([-f*.194,10.18,z-2.02*f],[-f*.194,10.18,z-1.73*f],.049,steel);
  for(const d of [-2.01,-1.73])box(-.194,10.165,d,.133,.16,.099,rubber);
  if(f>0)for(const k of [-1,1]){
   // Separate chart desk, VHF, speaker grille and handset.
   box(k*4.22,9.31,.15,2.51,.90,1.01,steel);box(k*4.22,9.8,.12,2.59,.13,1.16,slate);
   box(k*4.42,10.05,.24,1.02,.37,.49,rubber);
   box(k*4.45,10.06,-.016,.43,.18,.03,'#79b9ae');
   for(let n=0;n<5;n++)box(k*(4.74+n*.039),10.03,-.018,.022,.2,.027,metal);
   g.beam([k*4.04,10.07,z-.09*f],[k*4.04,10.42,z+.025*f],.052,rubber,8);
   for(const Y of [10.09,10.4])g.box(k*4.04,Y,z-.11*f,.17,.13,.17,rubber);
  }
  box(0,12.61,.48,2.88,.58,.56,'#895837');
  box(0,12.53,.196,2.75,.54,.083,rubber);
 }
 // Chart drawers and coffee counter, clear of the stair opening and wing access.
 for(const side of [-1,1]){
  g.box(side*5.73,9.43,15.45,.81,1.13,3.44,side<0?'#a56f43':'#e2d5ba');
  g.box(side*5.73,10.03,15.45,.88,.115,3.55,'#485052');
  for(const z of [14.26,15.45,16.64])for(let i=0;i<3;i++){
   g.box(side*5.315,9.09+.341*i,z,.036,.314,1.137,side<0?'#be8856':'#efdfc2');
   g.box(side*5.28,9.146+.341*i,z,.045,.059,.39,metal);
  }
 }
 g.box(-5.72,10.107,14.55,.62,.051,.84,metal);g.box(-5.72,10.136,14.55,.5,.027,.71,'#516369');
 g.cyl(-5.96,10.32,14.5,.034,.48,metal);g.beam([-5.96,10.56,14.5],[-5.66,10.56,14.5],.034,metal);
 g.box(-5.79,10.41,16,.46,.66,.5,rubber);g.box(-5.55,10.51,16,.13,.32,.52,metal);
 g.cyl(-5.45,10.21,16,.079,.21,'#fcf6e9');
}
function bridgeCabin(){
 const g=new Geo(),trim='#514a40',wall='#ede3cb';
 g.box(0,8.781,15.465,12.64,.121,12.68,'#462f28');
 g.box(0,13.1,15.46,13.58,.275,14.12,'#e7dac1');
 for(const face of faces){
  const {sill,end,f}=face;
  g.box(0,(8.82+sill)/2,end,12.65,sill-8.82,.148,wall);
  g.box(0,sill,end,12.63,.09,.21,'#846442');
  g.box(0,12.84,end+f*.62,13.38,.22,.34,wall);
  for(const x of bridgePosts){
   const a=windowEdge(face,x,sill),b=windowEdge(face,x,12.77);
   g.beam(a,b,.088,wall,4);
   g.beam(V.add(a,[0,0,-f*.058]),V.add(b,[0,0,-f*.058]),.039,trim,5);
   if(Math.abs(x)>2&&Math.abs(x)<5){
    const w=x-Math.sign(x)*.26;
    g.beam(windowEdge(face,x,12.72),windowEdge(face,w,10.76),.019,'#182931',5);
    g.beam(windowEdge(face,w,9.74),windowEdge(face,w,12.43),.024,'#192832',5);
   }
  }
 }
 for(const side of [-1,1]){
  const posts=side>0?[9.18,11.37,13.03,15.8,18.78,21.72]:[9.18,12.2,15.32,18.78,21.72];
  for(let i=0;i<posts.length;i++){
   const z=posts[i],end=i===0?-.62:i===posts.length-1?.62:0;
   g.beam([bridgeHalf*side,9.38,z],[(bridgeHalf+.263)*side,12.8,z+end],.079,wall,4);
   if(i===0||side>0&&i===2)continue;
   const l=z-posts[i-1];g.box(side*bridgeHalf,9.125,z-l/2,.14,.65,l,wall);
  }
  g.box(side*6.54,12.84,15.46,.207,.21,13.95,wall);
 }
 wheelhouse(g);return shiftBridge(g);
}
function bridgeGlazing(){
 const g=new Geo();
 function glaze(a,b,c,d,i){
  g.quad(a,b,c,d,['#234251','#375f70','#315263'][i%3]);
  const N=V.mul(V.norm(V.cross(V.sub(b,a),V.sub(d,a))),.009);
  const Q=(p,r,t)=>V.add(interpolate(p,r,t),N);
  g.quad(Q(a,d,.786),Q(b,c,.786),Q(b,c,.821),Q(a,d,.821),'#61879a');
 }
 for(const face of faces)for(let j=1;j<bridgePosts.length;j++){
  const A=bridgePosts[j-1],B=bridgePosts[j];
  const a=face.f>0?A:B,b=face.f>0?B:A;
  glaze(windowEdge(face,a,face.sill),windowEdge(face,b,face.sill),windowEdge(face,b,12.77),windowEdge(face,a,12.77),j);
 }
 for(const k of [-1,1]){
  const Z=k>0?[9.18,11.37,13.03,15.8,18.78,21.72]:[9.18,12.2,15.32,18.78,21.72];
  for(let i=1;i<Z.length;i++){
   if(k>0&&i===2)continue;
   const P=(j,top)=>[k*(bridgeHalf+(top?.263:0)),top?12.77:9.45,Z[j]+(top?(j===0?-.62:j===Z.length-1?.62:0):0)];
   const a=k>0?i:i-1,b=k>0?i-1:i;
   glaze(P(a,false),P(b,false),P(b,true),P(a,true),i);
  }
 }
 return shiftBridge(g);
}
function exteriorGlazing(s,eye,cam){
 if(cam===1||cam===6)return false;
 if(cam!==10)return true;
 let dx=eye[0]-s.x,dz=eye[2]-s.z,x=dx*Math.cos(s.h)-dz*Math.sin(s.h),z=dx*Math.sin(s.h)+dz*Math.cos(s.h);
 return !(Math.abs(x)<6.49&&z>8.75+bridgeOffset&&z<22.19+bridgeOffset&&eye[1]>walkLevels[3]&&eye[1]<walkLevels[3]+3.5);
}
function bridgeInterior(){return ship()}

// A continuous day/night cycle follows the same simulated clock as the HUD.
const skyModes={variavel:'Tempo variável',calmo:'Mar calmo',vento:'Vento forte · 30 nós',chuva:'Chuva',temporal:'Temporal · 43 nós',manual:'Vento ajustável'};
const seaWeather=Offshore.seaWeather;
// Deep-water components. Keep phase in double precision until it is relative
// to the player, so changing camera/LOD or crossing a chart tile has no effect.
const waveTrain=[[108,0,.28,0],[72,19,.17,2.2],[46,-27,.116,4.5],[24,39,.067,1.1]];
function oceanState(s,w=seaWeather(s)){
 const t=s.navSeconds??s.seconds??0;
 const waves=waveTrain.map(([length,offset,weight,phase])=>{
  const a=w.heading+offset*Math.PI/180,k=2*Math.PI/length,omega=Math.sqrt(9.81*k);
  const x=-k*Math.sin(a),z=-k*Math.cos(a);
  return {x,z,phase:(s.x*x+s.z*z-omega*t+phase)%(2*Math.PI),omega,amp:weight*w.height};
 });
 // Short harbour chop shares phase with the water shader and the floating gear.
 const chop=s.moored?[(-2.67*t)%6.28318530718,(-3.52*t)%6.28318530718,.067]:[0,0,0];
 return {waves,t,w,chop};
}
function surfaceHeight(o,x,z){
 let y=0;
 if(o.chop?.[2])y=o.chop[2]*(Math.sin(.66*x+.51*z+o.chop[0])+.55*Math.sin(-1.07*x+.68*z+o.chop[1]));
 for(const b of o.waves)y+=b.amp*Math.sin(b.x*x+b.z*z+b.phase);
 return y;
}
// Rigid hull about a point 8 m aft of the model origin. Longitudinal and
// transverse samples filter short chop, while encounter rate follows speed.
function shipMotion(s,o=oceanState(s)){
 const c=Math.cos(s.h),a=Math.sin(s.h),cx=-8*a,cz=-8*c;
 let lift=0,pitch=0,roll=0;
 for(const b of o.waves){
  const f=b.x*a+b.z*c,r=b.x*c-b.z*a;
  const encounter=b.omega-f*s.u-r*s.w;
  const phase=b.phase+cx*b.x+cz*b.z+.32*encounter;
  const span=.50+.50*Math.cos(f*24),beam=.5+.5*Math.cos(r*7);
  const gain=1/(1+.16*encounter*encounter);
  lift+=b.amp*Math.sin(phase)*span*beam*gain;
  pitch+=b.amp*Math.cos(phase)*Math.sin(f*23)/23*beam*gain;
  roll+=b.amp*Math.cos(phase+.12*encounter)*Math.sin(r*7)/7*span*gain*1.4;
 }
 pitch=.115*Math.tanh(pitch/.115);roll=.235*Math.tanh(roll/.235);
 if(s.grounded){pitch=0;roll=0;lift=0}
 if(s.balance){
  const b=s.balance,loss=b.loss;
  const wave=loss?Math.max(0,1-b.elapsed/5):1;
  roll=roll*wave*.38-b.heel;
  pitch=pitch*wave+b.trim;
  lift=lift*wave-b.sink;
 }
 // Limit the shoreward roll at a loaded fender while retaining heave.
 if(Math.abs(s.x-Offshore.ports.port.x)<210&&Math.abs(s.z-Offshore.ports.port.z)<210){
  const gap=Offshore.quayGap(s.x,s.z,s.h);
  if(gap<2&&Math.abs(Offshore.dockFrame(s.x,s.z).z)<140){
   const factor=smooth(Math.max(0,gap)/2);
   roll*=factor;pitch*=factor;lift*=.42+.58*factor;
  }
 }
 lift+=5-(s.draft||5);
 const dock=Offshore.dockCycle(s);
 if(dock){lift=dock.lift;pitch=roll=0}
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
 const rot=[cr,sr*cp,-sr*sp,0,-sr,cr*cp,-cr*sp,0,0,sp,cp,0,0,0,0,1];
 const matrix=M.mul(M.pose(s.x+cx,lift,s.z+cz,s.h),M.mul(rot,M.pose(0,0,8)));
 const point=(x,y,z)=>[0,1,2].map(i=>matrix[i]*x+matrix[4+i]*y+matrix[8+i]*z+matrix[12+i]);
 const fromWorld=([x,y,z])=>point((x-s.x)*c-(z-s.z)*a,y,(x-s.x)*a+(z-s.z)*c);
 return {matrix,point,fromWorld,lift,pitch,roll,up:matrix.slice(4,7)};
}
function onboardUp(cam,m){return cam===0||cam===3?[0,1,0]:m.up}
function waveUniforms(renderer,program,o){
 for(let i=0;i<4;i++){
  const b=o.waves[i];
  renderer.uni(program,'uWave'+i,[b.x,b.z,b.phase]);
 }
 renderer.uni(program,'uChop',o.chop);
 renderer.g.uniform1f(renderer.g.getUniformLocation(program,'uHs'),o.w.height);
}
const seaGLSL=`
uniform vec3 uWave0,uWave1,uWave2,uWave3;
uniform vec3 uChop;
uniform float uHs;
vec4 wavePhase(vec2 q){
 vec3 v=vec3(q,1.);
 return vec4(dot(v,uWave0),dot(v,uWave1),dot(v,uWave2),dot(v,uWave3));
}
const vec4 weights=vec4(.28,.17,.116,.067);
float waveY(vec2 q){float h=uHs*dot(weights,sin(wavePhase(q)));
 if(uChop.z>0.)h+=uChop.z*(sin(dot(q,vec2(.66,.51))+uChop.x)+.55*sin(dot(q,vec2(-1.07,.68))+uChop.y));
 return h;}
`;
// Drops are narrow 3D streaks. Depth testing keeps them behind bulkheads and bridge instruments.
// Sample past encounters in the vessel frame. Absolute birth times keep the
// same jets and rivulets visible across camera changes and different FPS.
function impactSampler(s,o){
 const co=Math.cos(s.h),si=Math.sin(s.h),relative=o.w.heading-s.h;
 const along=Math.cos(relative),across=Math.sin(relative),speed=Math.max(0,s.u);
 const parts=o.waves.map(b=>{
  const f=b.x*si+b.z*co,r=b.x*co-b.z*si;
  return {...b,f,r,rate:b.omega-f*s.u-r*s.w};
 });
 return (side,bow,age)=>{
  const x=side*(bow?3.5:9),z=bow?29:-19;
  let y=0,rising=0;
  for(const b of parts){
   const phase=b.phase+x*b.r+z*b.f+b.rate*age;
   y+=b.amp*Math.sin(phase);rising-=b.amp*b.rate*Math.cos(phase);
  }
  const face=bow?Math.max(0,along):Math.max(0,side*across);
  const drive=bow?speed/8:0;
  const energy=(.13+.72*face+.48*drive)*(bow?1+.3*side*across:1);
  return Offshore.clamp((.44*y+.36*rising+.066*o.w.height-.23)*energy,0,1);
 };
}
function waveSpray(s,o,cam,detail){
 if(s.balance?.loss)return null;
 if(o.w.height<.7)return null;
 const g=new Geo(),hit=impactSampler(s,o),t=o.t,relative=o.w.heading-s.h;
 const wx=-Math.sin(relative)*o.w.knots*.22,wz=-Math.cos(relative)*o.w.knots*.22-s.u*.65;
 const density=detail<.5?8:16;
 g.rain=true;
 for(const side of [-1,1])for(const bow of [true,false]){
  for(let tick=Math.floor(t*8);tick>=(t-2.8)*8;tick--){
   const age=t-tick/8,p=hit(side,bow,age);
   if(p<.07)continue;
   const origin=bow?29:-19,edge=bow?3.4:9;
   for(let j=0;j<density*p;j++){
    const key=tick*151+j*9+side*37+(bow?0:93);
    const a=seed(key),b=seed(key+1),c=seed(key+2),inside=b>.55;
    const vy=(5+13*p)*(.62+.48*a),vx=side*(inside?-2.7*b:1+4*b)+wx*(.16+.7*c);
    const X=side*(edge+c*.85)+vx*age,Z=origin+(c-.5)*(bow?4:30)+wz*age*(.60+.55*b);
    const Y=.28+p+vy*age-4.905*age*age;
    if(Y<0||Z< -50||Z>37)continue;
    const deck=Z>7?walkLevels[1]:walkLevels[0];
    if(Math.abs(X)<(Z>22?Math.max(1,(34-Z)*.59):8.8)&&Y<deck){
     if(vy-9.81*age<0&&Y>deck-1.6&&!(Z>7&&Z<22&&Math.abs(X)<7.5)){
      const d=.15+.47*a,h=deck+.07;
      g.quad([X-d,h,Z],[X,h,Z+d*.8],[X+d,h,Z],[X,h,Z-d*1.8],'#bce5e9');
     }
     continue;
    }
    if(Math.abs(X)<7.6&&Z<20.5&&Z>7.3&&Y<13.9)continue;
    const width=(.02+.14*(1-a))*(1+.3*age),tail=.014+.027*(1-a);
    const A=[X-width,Y,Z],B=[X+width,Y,Z+.03],C=[X-vx*tail,Y-(vy-9.81*age)*tail,Z-wz*tail];
    g.tri(A,B,C,a>.43?'#efffff':'#a7d6e2');
    if(detail>.5)g.tri([X,Y,Z-width],[X+.02,Y,Z+width],C,'#d5f7f8');
   }
   if(age<.68){
    const u=age/.68,radius=.4+u*(bow?3:5),z=origin+(bow?-5*u:0);
    const x=side*(edge+1+radius*.5),y=.6+p*(1+4*Math.sin(Math.PI*u));
    for(let n=0;n<7;n++){
     const b=seed(tick*11+n),dz=(n-3)*(bow?.57:1.8);
     g.tri([side*edge,.3,z+dz],[x,y*(.75+.4*b),z+dz-.8],[x+side*radius*b,.4,z+dz+.8],n%2?'#94c6d3':'#c9eeee');
    }
   }
  }
 }
 // Front glass, in the same inclined plane as the bridge window posts.
 // Depth testing leaves the consoles, mullions and HUD clear.
 if(cam===1||cam===10){
  const ageMax=4.5;
  for(let j=0;j<(detail<.5?92:183);j++){
   const age=((t+seed(j+81)*ageMax)%ageMax+ageMax)%ageMax;
   const key=Math.floor((t+seed(j+81)*ageMax)/ageMax)*203+j*7;
   const side=seed(key+3)>.5?1:-1;
   const p=hit(side,true,age+1.12)*Math.max(0,Math.cos(relative)+.22);
   if(p<.26||seed(key+4)>p)continue;
   const x=side*(.02+1.2*seed(key+2)**1.7),size=.002+.008*seed(key+1)*p;
   const y=11.19+1.38*seed(key)-age*age*(.03+size*10),z=21.71+bridgeOffset+(y-9.45)*.187;
   if(y<9.6||y>12.62)continue;
   const h=bridgeY(y),r=size*Math.min(1,age*8,(ageMax-age)*3);
   const A=[x-r,h,z],B=[x,h+r*1.45,z],C=[x+r,h,z],D=[x,h-r*1.18,z];
   g.tri(A,B,C,'#d7f6ff');g.tri(A,D,C,'#517387');
   const length=Math.min(.12,age*r*4);
   if(length>.02)g.tri([x-r*.34,h,z],[x+r*.34,h,z],[x+Math.sin(j)*.006,h+length,z+.26*length],'#bcdce6');
  }
 }
 return g.d.length?g:null;
}
function squall(s,t,eye,forward,right,up,detail,weather){
 const {rain,wind}=weather,windX=-Math.sin(weather.heading),windZ=-Math.cos(weather.heading);
 if(rain<.015)return null;
 const g=new Geo(),co=Math.cos(s.h),si=Math.sin(s.h),n=Math.ceil((detail<.5?350:780)*rain);
 g.rain=true;
 // Independent samples for each particle avoid correlated rows as the clock advances.
 let state=513831;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const frac=x=>x-Math.floor(x);
 for(let i=1;i<=n;i++){
  let depth=2.3+random()*21,phase=frac(random()+t*(.46+.53*random()));
  let x=(random()-.5)*depth*2.55,y=(.5-phase)*depth*1.6;
  let drift=(phase-.5)*wind*depth*1.6;
  let X=eye[0]+depth*forward[0]+right[0]*x+up[0]*y+drift*windX;
  let Y=eye[1]+depth*forward[1]+up[1]*y;
  let Z=eye[2]+depth*forward[2]+right[2]*x+up[2]*y+drift*windZ;
  if(Y<.08)continue;
  let lx=X*co-Z*si,lz=X*si+Z*co;
  if(Math.abs(lx)<8&&lz>6.5&&lz<22.5&&Y<14.1)continue;
  let length=depth*(.009+.018*frac(i*.176)),w=depth*.00083;
  let dx=w*right[0],dz=w*right[2];
  g.tri([X-dx,Y,Z-dz],[X+dx,Y,Z+dz],[X+length*wind*windX,Y-length,Z+length*wind*windZ],i%3?'#a8c1cc':'#d5e6eb');
 }
 return g.d.length?g:null;
}
// Visibility sectors in vessel coordinates. The simulation uses simplified
// fittings and rhythms, not charted characteristics or certified ranges.
const lightWhite='#fff3db',lightRed='#ff281a',lightGreen='#18ff7c';
function navLamps(v,eye,own=true){
 const a=Math.sin(v.h),c=Math.cos(v.h),dx=eye[0]-v.x,dz=eye[2]-v.z;
 const bearing=Math.atan2(dx*c-dz*a,dx*a+dz*c)*180/Math.PI;
 if(v.balance?.loss||v.moored&&!v.grounded)return [];
 if(v.grounded||v.anchor==='fundeado'){
  const set=[[0,16,20.8,lightWhite],[0,5.28,-50.55,lightWhite]];
  if(v.grounded)set.push([0,21.27,15.4,lightRed],[0,19.12,15.4,lightRed]);
  return set;
 }
 if(Math.abs(bearing)>112.5)return [[0,own?4.55:5.25,own?-50.96:-30.1,lightWhite]];
 const lamps=own?[[0,16,20.8,lightWhite],[0,21.27,15.4,lightWhite]]:
  [[0,16.7,27.5,lightWhite],[0,20,21,lightWhite]];
 if(bearing<=0)lamps.push([own?-8.91:-8.6,own?11.93:12.6,own?17.85:20,lightRed]);
 if(bearing>=0)lamps.push([own?8.91:8.6,own?11.93:12.6,own?17.85:20,lightGreen]);
 return lamps;
}
const cityLamps=new WeakMap();
function shoreLights(data){
 if(cityLamps.has(data))return cityLamps.get(data);
 const out=[];
 for(const b of data.buildings){
  const [x,z]=b.p[0];
  if(b.h>=6||seed(x*z)>.55)out.push([x,2.65+b.h,z,seed(x)>.8?'#ff6145':'#ffce84']);
 }
 for(const road of data.roads){
  for(let j=1;j<road.p.length;j++){
   const [x,z]=road.p[j-1],[X,Z]=road.p[j],d=Math.hypot(X-x,Z-z);
   if(d<16||d>1500)continue;
   const count=Math.ceil(d/65);
   for(let i=0;i<count;i++)out.push([x+(X-x)*i/count,5.6,z+(Z-z)*i/count,seed(z+j)>.26?'#ffc476':'#c5eaff']);
  }
 }
 cityLamps.set(data,out);return out;
}
function nightBeacons(s,eye,motion,time,day,add){
 if(day>=.99)return;
 const ship=(v,own)=>{
  const a=Math.sin(v.h),c=Math.cos(v.h);
  for(const [x,y,z,color] of navLamps(v,eye,own)){
   const p=own?motion.point(x,y,z):[v.x+x*c+z*a,y,v.z-x*a+z*c];
   add(...p,color,1.18,true);
  }
 };
 ship(s,true);
 for(const v of Offshore.nearbyTraffic(s,5500))ship(v,false);
 for(const data of [Offshore.geo,Offshore.macae]){
  const mac=data===Offshore.macae;
  if(Math.abs(s.x-(mac?-77400:0))>11000)continue;
  for(const m of data.marks){
   const phase=seed(m.x+m.z),period=2.6+phase*1.8;
   const flash=(time+phase*9)%period<.82;
   const color=m.colour.includes('red')?lightRed:m.colour.includes('green')?lightGreen:m.colour.includes('yellow')?'#ffcc49':lightWhite;
   add(m.x,m.type==='buoy_lateral'?3.48:5.1,m.z,color,flash?1.27:.23,flash);
  }
  const range=mac?3000:3400;
  for(const lamp of shoreLights(data)){
   if(Math.abs(lamp[0]-s.x)>range||Math.abs(lamp[2]-s.z)>range)continue;
   add(...lamp,.44,false);
  }
 }
 for(const u of Offshore.allUnits)if(Offshore.dist(s,u)<5000)
  {
   const tanker=u.type==='fpso',level=workLevel(tanker),near=Offshore.dist(s,u)<1100;
   for(const sign of [-1,1]){
    for(const offset of near?[-22,-11,0,11,22]:[-22,0,22]){
     add(u.x+sign*20.82,level+5.34,u.z+offset,'#ffefd1',1.17,offset===0);
     if(near)add(u.x+sign*8.22,level+7.88,u.z+offset,'#e1f4ff',1.12,false);
    }
    if(near&&!tanker)for(const y of [19,24,29])for(let dz=-26;dz<28;dz+=9)
     add(u.x+sign*20.32,y+4.38,u.z+dz,'#ffedc1',.91,false);
    if(tanker)for(const dz of [-58,-34,-10,14,38,62])add(u.x+sign*19.8,16.4,u.z+dz,'#ffe4b4',.91,false);
   }
  }
}
// Camera-facing pin lights with a soft additive halo. Depth testing keeps them
// behind the hull, pier, bridge mullions and other opaque objects.
function lightSprites(s,eye,motion,time,day,forward,right,up,height,soft=false){
 const g=new Geo();g.lights=true;
 const sprite=(center,r,h,color,energy,reflection)=>{
  if(soft){
   const d=V.mul(right,r*.31),v=V.mul(up,h*.31);
   g.quad(V.sub(V.sub(center,d),v),V.sub(V.add(center,d),v),V.add(V.add(center,d),v),V.add(V.sub(center,d),v),tint(color,energy));
   return;
  }
  const rgb=col(color).map(x=>x*energy);
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   for(let k=0;k<3;k++)g.d.push(center[k]+right[k]*r*a+up[k]*h*b);
   g.d.push(a,b,reflection?1:0,...rgb);
  }
 };
 nightBeacons(s,eye,motion,time,day,(x,y,z,color,strength,reflect)=>{
  const dir=[x-eye[0],y-eye[1],z-eye[2]],d=V.dot(dir,forward);
  if(d<1||d>6500||Math.abs(V.dot(dir,right))>d*2.7||Math.abs(V.dot(dir,up))>d*.95)return;
  const p=[x-s.x,y,z-s.z],factor=1-Math.min(1,day);
  const size=(.21+Math.min(.42,d*.005)+d*2*viewHalfTan*(reflect?9:4.9)/height)*Math.sqrt(strength);
  const intensity=strength*factor*Math.exp(-d*(reflect?.00021:.00039));
  sprite(p,size,size,color,intensity,false);
  if(reflect&&d<1500&&eye[1]>1&&d>16){
   const t=eye[1]/(eye[1]+y),glint=seed(x+z);
   const span=Math.min(25,d*.09);
   for(let i=-4;i<=4;i++){
    const q=t+i*span/(5*d),f=.6+.4*Math.sin(time*3.7+glint*48+i*41);
    const pos=[eye[0]-s.x+dir[0]*q,.1,eye[2]-s.z+dir[2]*q];
    const w=(.25+d*.0027)*f;
    sprite(pos,w,.03+w*.15,color,intensity*(1-Math.abs(i)/5)*.56*f,true);
   }
  }
 });
 return g;
}
function lighting(s){
 let hour=((6.5+(s.seconds||0)/3600)%24+24)%24,angle=(hour-6)/12*Math.PI,alt=Math.sin(angle),day=Math.max(.0,Math.min(1,(alt+.12)*4.1)),dusk=Math.max(0,1-Math.abs(alt)*4.5)*day;
 let sun=day>.12?V.norm([-.95*Math.cos(angle),Math.max(.12,alt),.38]):V.norm([.40,.55,-.52]);
 return {hour,day,dusk,sun,ambient:[.23+.77*day,.33+.67*day,.50+.50*day]}
}
let displayRange=1,screenPage=-1;
const rangesNM=[.125,.25,.5,1.5,3,6];
const displayNames=['RADAR','CARTA','MANOBRA','PROPULSÃO'];
// Ray-plane intersection in station coordinates. Both camera and monitors
// share the same hull motion, including pitch and roll.
function panelAt(x,y,w,h,aft,yaw,pitch){
 const u=(2*x-w)*viewHalfTan/h,v=(h-2*y)*viewHalfTan/h;
 const horizontal=Math.cos(pitch)-v*Math.sin(pitch);
 const dz=horizontal*Math.cos(yaw)-u*Math.sin(yaw);
 if(dz<=0)return -1;
 const rise=Math.sin(pitch)+v*Math.cos(pitch),f=aft?-1:1;
 const eyeX=-f*pilotSeat.spacing,eyeY=walkLevels[3]+pilotSeat.height;
 const dx=horizontal*Math.sin(yaw)+u*Math.cos(yaw);
 let hit=-1,best=Infinity;
 for(const m of aft?aftScreens:frontScreens){
  const distance=f*(m.z-seatZ(aft))-pilotSeat.face-.031;
  const slope=m.lean/.72,dy=eyeY-bridgeY(m.y);
  const depth=(distance+slope*dy)/(dz-slope*rise);
  if(depth<=0||depth>=best)continue;
  if(Math.abs(eyeX+depth*dx-m.x)<=m.w/2+.01&&Math.abs(dy+depth*rise)<=m.h*.36+.01){
   best=depth;hit=m.i;
  }
 }
 return hit;
}
function bridgeData(s,full=true){
 const d=Offshore.driveOutput(s),a=Math.sin(s.h),c=Math.cos(s.h),vel=Offshore.bodyMotion(s);
 const range=rangesNM[displayRange]*Offshore.NM;
 const radar=p=>({x:(p.x-s.x)*c-(p.z-s.z)*a,y:(p.x-s.x)*a+(p.z-s.z)*c});
 const ais=full?Offshore.aisTargets(s,range):[];
 const marks=full?[...Offshore.nearbyTraffic(s,range*2),...Offshore.parkedVessels,...Offshore.launches,...Offshore.allUnits]
  .filter(q=>Offshore.dist(s,q)<=range*1.6):[];
 const water=full?Offshore.keel(s):null,power=s.engines.map((on,i)=>on?((s.azMode||s.dp)?d.power[i]:s.throttle):0);
 return {ais,marks,range,radar,water,power,vel,hdg:((Math.round(s.h*180/Math.PI)%360)+360)%360,
  sog:Offshore.groundSpeed(s)*1.94384,cog:Offshore.course(s),rot:s.yaw*180/Math.PI*60,
  azimuth:s.dp||s.azMode?d.azimuth:[s.rudder,s.rudder],tunnels:s.thrusterActual.map(v=>v*100),
  dp:s.dp?Math.hypot(s.dpX-s.x,s.dpZ-s.z):null,weather:seaWeather(s)};
}
function bridgeInstruments(s,t,aft=false,all=false){
 const g=new Geo(),b=bridgeData(s,false);
 for(const {sign:f,z} of stations){
  if(!all&&aft!==(f<0))continue;
  for(const k of [-1,1])for(let j=0;j<2;j++){
   const x=f*k*(.113+.165*j),v=(k<0?b.tunnels:b.power)[j]/100;
   const base=z-1.236*f,tip=base+f*v*.218;
   g.beam([x,10.064,base],[x,10.309,tip],.024,'#c9d5d8',8);
   oval(g,x,10.317,tip,.073,.082,.072,'#15232c',10,5);
   g.box(x,10.39,tip,.073,.019,.05,j?'#55d19f':'#ef7554');
  }
 }
 return shiftBridge(g);
}
// Four independent displays share one texture upload. The magnifier on
// small devices reads the very same pixels. None of this controls the ship.
const displayAtlas={};
function updateDisplays(s,t){
 const a=displayAtlas;
 if(!a.canvas){
  if(typeof document==='undefined'||!document.createElement)return null;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext?.('2d');
  if(!ctx?.fillText||!ctx?.save)return null;
  canvas.width=1024;canvas.height=832;a.canvas=canvas;a.ctx=ctx;
 }
 if(a.ship===s&&a.range===displayRange&&t>=a.time&&t-a.time<.14)return a;
 a.time=t;a.ship=s;a.range=displayRange;
 const ctx=a.ctx,b=bridgeData(s),coast=Offshore.localMap(s.x,s.z)?Offshore.mapAt(s.x,s.z):Offshore.alongCoast(s.x,s.z,b.range*1.6)<b.range*1.6?{marks:[]}:null;
 const mint='#71f4cb',light='#e6f9f7',mid='#94bbc8',amber='#ffbd67',green='#4ed893';
 const line=(x,y,u,v,k,w=2)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=k;ctx.stroke()};
 const ring=(x,y,r,k,w=1.4)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.lineWidth=w;ctx.strokeStyle=k;ctx.stroke()};
 const box=(x,y,w,h,k)=>{ctx.fillStyle=k;ctx.fillRect(x,y,w,h)};
 const text=(x,y,msg,size,k=light,align='left')=>{ctx.font='600 '+size+'px monospace';ctx.textAlign=align;ctx.fillStyle=k;ctx.fillText(msg,x,y)};
 const degrees=h=>h===null?'—':String((Math.round(h)+360)%360).padStart(3,'0')+'°';
 const num=(v,d=1)=>v.toFixed(d).replace('.',',');
 const state=s.dp?'DP':s.azMode?'AZ':s.guide?'PILOTO':s.moored?'AMARRADO':'MANUAL';
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate(512*(i%2),320*(i>>1));
  box(0,0,512,320,'#061825');box(0,0,512,38,'#163744');
  text(14,27,displayNames[i],23,mint);text(496,26,i<2?(i?'N ↑':'PROA ↑')+'  '+rangesNM[displayRange]+' MN':state,19,light,'right');
  if(i<2){
   const radar=i===0,r=123,X=144,Y=179,k=r/b.range;
   const point=p=>{const q=radar?b.radar(p):{x:p.x-s.x,y:p.z-s.z};return [X+q.x*k,Y-q.y*k]};
   ctx.save();ctx.beginPath();if(radar)ctx.arc(X,Y,r,0,Math.PI*2);else ctx.rect(7,46,291,267);
   ctx.clip();box(0,38,305,284,radar?'#061e1d':'#174660');
   if(coast){
    for(const poly of Offshore.coastShapes){
     ctx.beginPath();poly.p.forEach(([x,z],n)=>{const q=point({x,z});if(n)ctx.lineTo(...q);else ctx.moveTo(...q)});
     ctx.closePath();ctx.fillStyle=radar?'#165537':'#a79970';ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=radar?green:'#ffdf96';ctx.stroke();
    }
    for(const b of Offshore.berths){
     const [a,c]=point(Offshore.pierPoint(b,0,-b.length/2)),[u,v]=point(Offshore.pierPoint(b,0,b.length/2));
     line(a,c,u,v,s.berthId===b.id?mint:radar?green:'#ecb970',s.berthId===b.id?4:2);
    }
    for(const p of coast.marks){const [x,y]=point(p);box(x-3,y-3,6,6,radar?mint:p.colour.includes('red')?'#ff594d':p.colour.includes('green')?'#5bffa8':amber)}
   }
   if(radar){
    for(let j=1;j<=4;j++)ring(X,Y,r*j/4,'#388473');
    for(let j=0;j<36;j++){const a=j*Math.PI/18;line(X+Math.sin(a)*111,Y-Math.cos(a)*111,X+Math.sin(a)*r,Y-Math.cos(a)*r,'#65afa3')}
    line(X-r,Y,X+r,Y,'#38756a',1);line(X,Y+r,X,Y-r,'#82c9ab',1.5);
    for(let j=0;j<24;j++){const a=t*2.1-j*.019;line(X,Y,X+r*Math.sin(a),Y-r*Math.cos(a),'rgba(90,254,157,'+(.36-j*.014)+')',2.5)}
   }else{
    for(let j=0;j<6;j++){line(13+j*53,46,13+j*53,311,'#40718a',1);line(8,50+j*52,298,50+j*52,'#40718a',1)}
    let last=[X,Y];
    for(const wp of s.plot?.points||[]){const pos=point(wp);line(...last,...pos,'#ff92dd',3);ring(...pos,6,'#ff92dd');last=pos}
    if(s.dp){
     const [x,y]=point({x:s.dpX,z:s.dpZ});
     ring(x,y,Math.max(5,k*9),mint,2);
    }
    for(const area of Object.values(Offshore.anchorage)){const [x,y]=point(area);ring(x,y,8,green)}
   }
   for(const q of b.marks){
    const [x,y]=point(q),alert=b.ais.some(v=>v.id===q.id&&v.risk);
    if(alert)ring(x,y,10,'#ff755b',3);
    box(x-4,y-4,8,8,alert?'#ff755b':amber);
    if(q.speed)line(x,y,x+Math.sin(q.h-(radar?s.h:0))*13,y-Math.cos(q.h-(radar?s.h:0))*13,amber);
    if(!radar)text(x+7,y-4,q.id,13);
   }
   const ang=radar?0:s.h;
   ctx.translate(X,Y);ctx.rotate(ang);line(0,0,0,-53,light,2);
   ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(7,9);ctx.lineTo(0,6);ctx.lineTo(-7,9);ctx.closePath();ctx.fillStyle=light;ctx.fill();ctx.restore();
   if(radar)ring(X,Y,r,green,2);
   let wp=s.plot?.points?.[0],target=b.marks.filter(q=>Offshore.dist(s,q)<b.range).sort((u,v)=>Offshore.dist(s,u)-Offshore.dist(s,v))[0];
   const contact=b.ais[0],ocean=!b.water&&Offshore.oceanDepth(s);
   if(radar&&contact){
    const ink=contact.risk?'#ff896a':mint;
    text(301,63,'AIS '+(contact.risk?'· ALERTA':'· ALVO'),19,ink);
    text(301,91,contact.id.slice(0,17),19,light);
    const info=[['DIST',num(contact.range/Offshore.NM,2)+' MN'],['COG',degrees(contact.cog)],['SOG',num(contact.sog)+' kn'],['CPA',num(contact.cpa/Offshore.NM,2)+' MN'],['TCPA',contact.tcpa==null?'—':num(contact.tcpa)+' min']];
    info.forEach(([l,v],j)=>{text(301,131+39*j,l,18,mid);text(498,131+39*j,v,20,j>2?ink:light,'right')});
   }else{
   const rows=radar?[['HDG',degrees(b.hdg)],['SOG',num(b.sog)+' kn'],['ALVO',target?target.id:'—'],['DIST',target?Math.round(Offshore.dist(s,target))+' m':'—']]:
    [['COG',degrees(b.cog)],['SOG',num(b.sog)+' kn'],['PRÓXIMO',wp?degrees(Offshore.bearing(s,wp)):'—'],['SONDA',b.water?num(b.water.water)+' m':ocean?'≈'+ocean+' m':'—']];
   rows.forEach(([l,v],j)=>{text(316,68+j*65,l,16,mid);text(316,96+j*65,String(v).slice(0,11),23,j===2?amber:light)});
   }
  }else if(i===2){
   const rows=[['PROA',degrees(b.hdg)],['SOG',num(b.sog)+' kn'],['LEME',num(s.rudder,0)+'°'],['GUINADA',num(b.rot)+'°/min'],['LATERAL',num(b.vel.side*1.94384)+' kn'],['DESVIO DP',b.dp===null?'—':num(b.dp)+' m']];
   rows.forEach(([l,v],j)=>{const x=14+j%2*251,y=48+(j>>1)*89;box(x,y,233,81,'#102c3c');text(x+12,y+26,l,18,mid);text(x+12,y+65,v,j<2?36:28,j===5?amber:mint)});
  }else{
   for(let j=0;j<2;j++){
    const x=130+j*251,y=124;
    ring(x,y,55,'#3e8597',3);ring(x,y,40,'#326372',2);
    const a=b.azimuth[j]*Math.PI/180+(b.power[j]<0?Math.PI:0);
    const l=Math.abs(b.power[j])*.5;colorArrow(x,y,a,l,j?green:'#ff816e');
    text(x,62,j?'BE':'BB',20,j?green:'#ff816e','center');
    text(x,y+7,Math.round(b.power[j])+'%',21,light,'center');
    text(x,204,Math.round(s.shafts?.[j]?.rpm||0)+' RPM',22,light,'center');
   }
   b.tunnels.forEach((v,j)=>{const y=229+43*j;text(14,y+18,j?'POPA':'PROA',18,mid);box(98,y,311,20,'#274654');box(253,y,1.55*v,20,v<0?'#f07564':green);line(253,y-4,253,y+24,light);text(498,y+18,Math.round(v)+'%',21,light,'right')});
  }
  ctx.restore();
 }
 // The overhead repeater is part of the same atlas and has no separate state.
 box(0,640,1024,192,'#081820');
 for(let j=0;j<2;j++){
  const x=95+j*191,dir=b.azimuth[j]*Math.PI/180;
  ring(x,730,62,'#427069',4);
  colorArrow(x,730,dir,51,mint);
  text(x,748,(j?'BE ':'BB ')+Math.round(b.power[j])+'%',24,light,'center');
  text(x,815,Math.round(s.shafts?.[j]?.rpm||0)+' RPM',20,green,'center');
 }
 text(565,687,'GUINADA  °/min',21,mid,'center');
 for(let i=-8;i<=8;i++)line(564+i*19,725,564+i*19,i%4?739:749,mid,2);
 box(564,708,Offshore.clamp(b.rot,-60,60)*2.5,10,amber);
 text(565,793,num(b.rot),32,mint,'center');
 ring(874,735,81,'#637e83',4);
 for(let j=0;j<36;j++){
  const a=(10*j-b.hdg)*Math.PI/180,c=Math.cos(a),d=Math.sin(a),r=j%3?74:65;
  line(874+81*d,735-81*c,874+r*d,735-r*c,j%3?mid:amber,3);
 }
 text(874,750,degrees(b.hdg),43,amber,'center');
 function colorArrow(x,y,a,len,c){
  if(len<1)return;
  const u=Math.sin(a),v=-Math.cos(a),X=x+u*len,Y=y+v*len;
  line(x,y,X,Y,c,5);
  for(let k of [-1,1])line(X,Y,X-10*u+k*7*v,Y-10*v-k*7*u,c,4);
 }
 if(screenPage>=0){
  const pane=document.getElementById('instrumentGlass');
  if(pane)pane.getContext('2d').drawImage(a.canvas,512*(screenPage%2),320*(screenPage>>1),512,320,0,0,512,320);
 }
 return a;
}
function instrumentGlass(renderer,s,t,motion,uniform){
 const a=updateDisplays(s,t);
 if(!a)return;
 const g=renderer.g;
 if(!g.texImage2D||!g.activeTexture||!g.TEXTURE4)return;
 g.activeTexture(g.TEXTURE4);
 if(!renderer.scope){
  const panel=new Geo();
  for(const {sign:f,z} of stations)for(let i=0;i<=4;i++){
   for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
    const [x,y,d]=i<4?monitorPoint(f,(f>0?frontScreens:aftScreens)[i],u,v):
     [f*(u-.5)*2.63,12.53+(.5-v)*.48,z+f*(.086+.037*v)];
    panel.d.push(x,bridgeY(y),d+bridgeOffset,0,0,-f,i<4?((i%2)+.003+u*.994)/2:.003+u*.994,
      (i<4?320*(i>>1)+1+318*v:641+190*v)/832,0);
   }
  }
  renderer.glass=renderer.mesh(panel);
  renderer.scope=g.createTexture();g.bindTexture(g.TEXTURE_2D,renderer.scope);
  for(const p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.LINEAR);
  for(const p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE);
  g.uniform1i(g.getUniformLocation(renderer.p,'uScreen'),4);
 }
 g.bindTexture(g.TEXTURE_2D,renderer.scope);
 if(renderer.scopeTime!==a.time){
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,a.canvas);
  renderer.scopeTime=a.time;
 }
 g.uniform1f(uniform,5);renderer.draw(renderer.glass,motion.matrix);g.uniform1f(uniform,0);g.activeTexture(g.TEXTURE0);
}
const graphicsLevels={economy:{pixel:.82,ocean:210,fps:20,detail:0},balanced:{pixel:1.18,ocean:412,fps:24,detail:1},high:{pixel:1.75,ocean:640,fps:30,detail:2}};
function graphicsConfig(mode,width){return graphicsLevels[mode]||graphicsLevels[width<750?'balanced':'high']}
// Work lights are anchored to the facility, including when a load changes
// hands. Only the closest unit can contain the moving crane and its workers.
function nearestFacility(s){
 let best=null,d=6500;
 for(const u of Offshore.allUnits){
  const distance=Offshore.dist(s,u);
  if(distance<d){d=distance;best=u}
 }
 return best;
}
function facilityLight(u,x,y,z,day){
 if(!u||day>=.99)return 0;
 const tanker=u.type==='fpso',X=Math.abs(x-u.x),Z=z-u.z,H=y-workLevel(tanker);
 if(X>23||Math.abs(Z)>(tanker?74:31)||y<7)return 0;
 const row=Math.max(-22,Math.min(22,Math.round(Z/11)*11));
 const pool=1/(1+((X-15)*.115)**2+((Z-row)*.144)**2);
 const upper=H>=-.25&&Math.abs(Z)<(tanker?47:28);
 const service=y>(tanker?8:18)&&H<-.25;
 return (1-day)*(upper?(.38+.88*pool)/(1+Math.max(0,H-3)**2*.017):service?.55+.32*pool:.24);
}
function deckIllumination(s,x,y,z,day){
 let co=Math.cos(s.h),si=Math.sin(s.h),X=(x-s.x)*co-(z-s.z)*si,Z=(x-s.x)*si+(z-s.z)*co;
 if(Math.abs(X)<7.5&&Z>7.5&&Z<21.5&&y>3.28&&y<13.8)return (1-day)*.76;
 if(X< -7.55&&X> -10&&Z>5.0&&Z<12.2&&y>5.5&&y<10.6)return (1-day)*.65/(1+(Z-9.0)**2*.12+(y-7.72)**2*.1);
 if(Z>=7.3&&Z<=21.0&&Math.abs(X)>=7.35&&Math.abs(X)<=9.65&&y>=5.5&&y<=8.85){
  let zDist=Math.min(...[9.7,13.1,17.5,20.1].map(v=>Math.abs(v-Z)));
  return (1-day)*.88/(1+zDist*zDist*.16+(7.72-y)**2*.085);
 }
 if(Z>=21.5&&Z<=33.5&&Math.abs(X)<=9&&y>=5.5&&y<=9.8){
  let a=1/(1+((Math.abs(X)-5.65)*.22)**2+((Z-21.7)*.16)**2+((y-7.58)*.21)**2),b=1/(1+(X*.25)**2+((Z-32.35)*.22)**2+((y-7.94)*.23)**2);
  return (1-day)*Math.min(.94,.88*a+.56*b);
 }
 if(Z>8.0||Z<PSV.stern||Math.abs(X)>13||y>9.0||y<1)return 0;
 let aft=Math.max(0,7.4-Z),a=1/(1+((X+5.7)*.13)**2+(aft*.045)**2),b=1/(1+((X-5.7)*.13)**2+(aft*.045)**2);
 let sternLamp=.78/(1+((Math.abs(X)-7.6)*.20)**2+((Z+47.8)*.15)**2+((y-6.75)*.20)**2);return (1-day)*Math.max(sternLamp,Math.min(1.1,(a+b)*.66)*Math.min(1,aft*.45));
}
// Seamless wave slopes (RG), cloud density (B) and fine spray noise (A).
// Both pipelines sample the same deterministic tile. No download or per-frame synthesis.
let offshoreTile;
function marineNoise(){
 if(offshoreTile)return offshoreTile;
 let n=256,count=n*n,tile=new Uint8ClampedArray(count*4),height=new Float32Array(count),cloud=new Float32Array(count),v=41821;
 const random=()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296-.5};
 for(let cells of [4,8,16,32,64,128]){
  const field=Float32Array.from({length:cells*cells},random),m=cells-1;
  for(let y=0;y<n;y++){let yf=y*cells/n,Y=yf|0,b=yf-Y;b=b*b*(3-2*b);
   for(let x=0;x<n;x++){let xf=x*cells/n,X=xf|0,a=xf-X;a=a*a*(3-2*a);
    let k=y*n+x,i=Y*cells,j=((Y+1)&m)*cells,r=(X+1)&m;
    let f=(field[i+X]*(1-a)+field[i+r]*a)*(1-b)+(field[j+X]*(1-a)+field[j+r]*a)*b;
    height[k]+=f*(16/cells)**.80;cloud[k]+=f*(4/cells)**.79;
   }
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let k=y*n+x;
  tile[k*4]=128+275*(height[y*n+((x+1)&255)]-height[y*n+((x-1)&255)]);
  tile[k*4+1]=128+275*(height[((y+1)&255)*n+x]-height[((y-1)&255)*n+x]);
  tile[k*4+2]=128+cloud[k]*206;tile[k*4+3]=128+random()*225;
 }
 return offshoreTile=new Uint8Array(tile.buffer);
}
// Project the actual manifest and fixed deck structures onto a 20 × 64 m local plane.
// A light change or lift invalidates this atlas, camera movement does not.
function deckShadows(renderer,s,light,skip=-1){
 let c=Math.cos(s.h),b=Math.sin(s.h),[sx,sy,sz]=light.sun;
 let dx=Math.round((b*sz-c*sx)/Math.max(.24,sy)*24)/24,dz=Math.round((-b*sx-c*sz)/Math.max(.24,sy)*24)/24;
 const key=[stowKey(s),skip,dx,dz].join('|');
 if(renderer.shadowKey===key)return renderer.shadowData;
 const w=256,h=512,mask=new Uint8Array(w*h);
 function stamp(x,z,width,length,height,alpha){
  let X=dx*height,Z=dz*height;
  let bottom=z-length/2,top=z+length/2;
  for(let i=Math.max(0,Math.floor((bottom+Math.min(0,Z)+52)*8));i<Math.min(h,Math.ceil((top+Math.max(0,Z)+52)*8));i++){
   let v=(i+.5)/8-52,t0=0,t1=1;
   if(Math.abs(Z)>.0001){let a=(v-top)/Z,b=(v-bottom)/Z;t0=Math.max(0,Math.min(a,b));t1=Math.min(1,Math.max(a,b));if(t0>t1)continue}
   let l=Math.max(0,Math.floor((10+x-width/2+Math.min(t0*X,t1*X))*12.8)),r=Math.min(w,Math.ceil((10+x+width/2+Math.max(t0*X,t1*X))*12.8));
   for(let j=l;j<r;j++){let k=i*w+j;mask[k]=Math.max(mask[k],alpha)}
  }
 }
 stamp(0,14.5,15,14,10.4,230);
 for(let side of [-1,1]){stamp(8.68*side,-19,.24,58,1.12,163);stamp(3.96*side,4.2,1.4,2.75,7.3,182)}
 stamp(0,-50.45,16,.28,1.1,160);
 if(s.stowage)for(let q of s.stowage)stamp(q.x,q.z,q.w-.14,q.l-.14,({tree:3.7,pipes:1.6,container:2.7,reefer:2.7})[q.type]||1.5,215);
 else cargoPositions.forEach(([x,z],i)=>{if(i!==skip&&s.cargo[i]===1)stamp(x,z,i===3?3.7:i===2?3.2:2.68,i===3?4.2:i===2?7.4:6.24,i===3?3.7:i===2?1.65:2.7,215)});
 let data=renderer.shadowData||new Uint8Array(w*h);data.fill(0);
 for(let k=w+1;k<data.length-w-1;k++)data[k]=(mask[k]*4+mask[k-1]+mask[k+1]+mask[k-w]+mask[k+w])>>3;
 renderer.shadowKey=key;renderer.shadowData=data;return data;
}
// North-up 8 m samples for light returned from the bottom. Keep the patch
// stationary until a new patch is needed. Never use it for contact tests.
function shoalLight(r,s){
 const local=Offshore.localMap(s.x,s.z)||Offshore.alongCoast(s.x,s.z,780)<780;
 const x=local?Math.round(s.x/64)*64:0,z=local?Math.round(s.z/64)*64:0;
 const tide=Math.round(Offshore.tideAt(s)*10)/10,exercise=!!s.bankExercise;
 const old=r.shallowPatch;
 if(old&&old.local===local&&(!local||old.x===x&&old.z===z&&old.exercise===exercise&&old.tide===tide))return old;
 const pixels=new Uint8Array(80*80);
 if(local)for(let j=0;j<80;j++)for(let i=0;i<80;i++){
  const bed=Offshore.bedAt(x+(i-39.5)*8,z+(j-39.5)*8,exercise);
  if(bed!=null)pixels[i+j*80]=Math.round(255*Offshore.clamp((9-bed-tide)/7,0,1));
 }
 return r.shallowPatch={local,x,z,exercise,tide,pixels};
}
function marineTextures(g){
 const texture=(slot,format,w,h,data,repeat)=>{
  g.activeTexture(g.TEXTURE0+slot);let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
  g.texImage2D(g.TEXTURE_2D,0,format,w,h,0,format,g.UNSIGNED_BYTE,data);
  for(let wrap of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,wrap,repeat?g.REPEAT:g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,repeat?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);
  if(repeat)g.generateMipmap(g.TEXTURE_2D);return t;
 };
 return {bottom:texture(3,g.LUMINANCE,80,80,null,false),wake:texture(2,g.LUMINANCE,wakeSize,wakeSize,null,false),noise:texture(0,g.RGBA,256,256,marineNoise(),true),shadows:texture(1,g.LUMINANCE,256,512,null,false)};
}

class Render{
constructor(canvas){this.c=canvas;let g=this.g=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance'});if(!g)throw Error('WebGL indisponível');let precision=(g.getShaderPrecisionFormat(g.FRAGMENT_SHADER,g.HIGH_FLOAT)?.precision||0)>0?'highp':'mediump';
this.p=this.program('attribute vec3 aP,aN,aC;uniform mat4 uVP,uM;varying vec3 vP,vN,vC,vLocal;void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*aN;vC=aC;vLocal=aP;gl_Position=uVP*p;}',`
precision ${precision} float;
varying vec3 vP,vN,vC,vLocal;uniform vec3 uEye,uSun,uShip,uFacility;uniform vec3 uWeather;uniform sampler2D uNoise,uShadows,uScreen;uniform float uDay,uDusk,uQuality;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float grain(vec3 p){vec3 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),f.z),mix(mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.z),f.y);}
${seaGLSL}
uniform vec3 uDeckUp,uDeckOrigin;uniform float uInside,uDiveTime;uniform vec2 uBedOrigin;
void main(){
 if(uInside>5.5){gl_FragColor=vec4(.42,.80,.91,.095);return;}
 if(uInside>4.5){gl_FragColor=texture2D(uScreen,vC.xy);return;}
 if(uInside>3.5){
  float l=length(vN.xy);
  float bloom=exp(-l*l*5.)*.37+1.85*exp(-l*l*59.);
  if(vN.z>.5)bloom=1.45*exp(-l*l*2.7);
  gl_FragColor=vec4(vC*bloom,1.);return;
 }
 // Inside the hull the water plane cannot clip a person or a step.
 if(uInside>.5 && uInside<1.5){
  vec3 N=normalize(vN),V=normalize(uEye-vP);
  float row=mod(vLocal.z+43.675+1.5,3.)-1.5;
  float strip=1.-smoothstep(.13,1.56,abs(row));
  float rise=clamp((vLocal.y+1.3)/4.5,0.,1.);
  float incidence=max(0.,dot(N,normalize(vec3(-.35,1.,.23))));
  float diff=.56+.18*strip+.24*incidence+.11*abs(N.x)+.10*rise;
  float sheen=pow(max(0.,dot(N,normalize(V+vec3(-.28,1.,.18)))),20.);
  vec3 c=vC*diff+vec3(.09,.115,.12)*sheen+.028*strip;
  if(vC.g>.89)c=vC;
  gl_FragColor=vec4(mix(c,vec3(.34,.44,.45),.22*smoothstep(9.,50.,length(vP-uEye))),1.);
  return;
 }
 float level=0.;
 if(vP.y<6.&&dot(vP.xz,vP.xz)<8100.)level=waveY(vP.xz)*(1.-smoothstep(65.,90.,length(vP.xz)));
 if(uInside<.5&&vP.y<level)discard;
 float deckY=dot(vP-uDeckOrigin,uDeckUp);
vec3 n=normalize(vN),sun=uSun,view=normalize(uEye-vP);
 float d=max(dot(n,sun),0.),dist=length(vP-uEye);vec3 p=mod(vLocal,256.);float closeup=1.-smoothstep(18.,100.,dist);
 if(uInside>2.5){
  vec2 pos=vP.xz+uBedOrigin;
  vec2 q=pos*.37;
  float broad=texture2D(uNoise,q*.045).b;
  float ridge=sin(q.y*14.+q.x*3.7+3.*sin(q.x*.7+q.y*.45)+broad*3.);
  float sand=grain(vec3(pos.x*12.,.7,pos.y*12.));
  float rays=texture2D(uNoise,pos*.048+uDiveTime*.012).g;
  vec2 local=vec2(dot(vP.xz,vec2(uShip.x,-uShip.y)),dot(vP.xz,uShip.yx));
  float w=8.5-5.*smoothstep(16.,34.,local.y);
  float shade=(1.-smoothstep(w-2.,w+3.,abs(local.x)))*smoothstep(-54.,-47.,local.y)*(1.-smoothstep(27.,35.,local.y));
  vec3 base=vC*vec3(.77,.95,.94)*(.68+.24*broad+.25*sand+.11*ridge+.18*rays);
  base*=mix(1.,.44,shade);
  gl_FragColor=vec4(mix(vec3(.023,.178,.207),base,exp(-max(0.,dist-4.)*.047)),1.);
  return;
 }
 if(uInside>1.5){
  vec3 N=faceforward(n,-view,n);
  vec3 L=normalize(vec3(-.35,.74,-.59));
  float facing=max(dot(N,view),0.);
  float diffuse=.45+.44*max(0.,dot(N,L))+.31*facing;
  vec2 q=vec2(vP.x+.37*vP.y,vP.z+.48*vP.y);
  float caustic=texture2D(uNoise,q*.15+vec2(.013,-.009)*uDiveTime).r;
  float spec=pow(max(0.,dot(N,normalize(L+view))),24.);
  vec3 paint=vC*(diffuse+.13*caustic+.04*(grain(p*17.)-.5))+.34*spec;
  vec3 water=vec3(.027,.21,.265);
  paint=mix(water,paint,exp(-vec3(.026,.014,.012)*max(dist-6.,0.)));
  float roof=smoothstep(-.32,.58,vP.y-level);
  paint=mix(paint,paint*.75+vec3(.04,.24,.24)*(.45+caustic),roof);
  paint+=vec3(.12,.32,.30)*(1.-smoothstep(.0,.13,abs(vP.y-level)));
  gl_FragColor=vec4(paint,1.);return;
 }
 float dirt=grain(p*vec3(.55,.18,.55));float detail=grain(p*9.);
 vec3 base=vC*(.88+.24*dirt+(detail-.5)*.17*closeup);
 bool aggregate=abs(n.y)>.96&&vC.r-vC.b>.19&&vC.g-vC.b>.10&&vC.r-vC.g>.08&&vC.r-vC.g<.19;
 if(aggregate&&((vP.y>2.335&&vP.y<2.38)||abs(vP.y-3.689)<.023)){
  float dune=grain(vec3(p.x*.075,1.,p.z*.11));
  base*=.83+.28*dune+.18*(detail-.5)*closeup;
 }
 float up=abs(n.y),brown=smoothstep(.0,.08,vC.r-vC.b)*(1.-smoothstep(.36,.55,vC.r))*smoothstep(.75,.94,up);
 float green=smoothstep(.015,.095,vC.g-vC.r)*smoothstep(.025,.19,vC.g-vC.b)*up;
 float steel=smoothstep(.08,.32,vC.r-vC.g)*(1.-smoothstep(.47,.72,vC.g))*(1.-brown);
 float timber=grain(p*vec3(34.,2.,1.5)),wet=smoothstep(.37,.66,grain(p*vec3(1.4,.8,.31)));
 if(uQuality>.5&&closeup>.01){
  float fibers=grain(p*vec3(84.,2.,4.));base*=1.+brown*((timber-.48)*.46+(fibers-.5)*.23-wet*.23);
  float rust=steel*smoothstep(.59,.82,grain(p*vec3(2.7,.42,2.7)))*(.38+.62*detail);
  base=mix(base,vec3(.28,.16,.10),rust*.70*closeup);
  float chip=smoothstep(.77,.91,grain(p*vec3(24.,5.,24.)))*steel*closeup;
  base=mix(base,vec3(.38,.39,.35),chip*.66);
 }
 float paintedDeck=max(step(7.3,abs(vLocal.x))*step(abs(vLocal.x),9.65)*step(7.3,vLocal.z)*step(vLocal.z,21.5),step(21.45,vLocal.z)*step(vLocal.z,33.5)*step(abs(vLocal.x),9.))*step(5.6,vLocal.y)*step(vLocal.y,5.85);
 float foliage=grain(p*.20)*.70+grain(p*.95)*.30;base=mix(base,base*(.65+foliage*.70),green*.9*(1.-paintedDeck));
 float glass=(1.-smoothstep(.12,.24,vC.r))*smoothstep(.015,.12,vC.b-vC.g)*(1.-up);
 float metal=1.-smoothstep(.06,.26,abs(vC.r-vC.b));float reflected=pow(max(dot(reflect(-sun,n),view),0.),mix(24.,52.,glass));
 float gloss=reflected*(.08+.20*metal+.26*glass+.23*brown*wet);
 if(up>.98&&vP.y>=2.3&&vP.y<3.86&&abs(vC.r-vC.b)<.10&&vC.r>.24){
  base=vC*(.87+.13*dirt+.055*(detail-.5)*closeup);
  gloss*=.1;
 }
 vec3 c=base*(.63+d*.62)+gloss*vec3(1.,.93,.78);c+=base*vec3(.08,.10,.13)*max(0.,n.y);
 c*=mix(vec3(.19,.28,.45),vec3(1.),uDay);c+=uDusk*base*vec3(.10,.012,-.018);
 // Two stern-facing area projectors in floating-origin world space.
 float X=vP.x*uShip.x-vP.z*uShip.y,Z=vP.x*uShip.y+vP.z*uShip.x;float aft=max(0.,7.4-Z);
 float A=1./(1.+pow(abs((X+5.7)*.13),2.)+pow(aft*.045,2.));float B=1./(1.+pow(abs((X-5.7)*.13),2.)+pow(aft*.045,2.));
 float mask=step(Z,8.)*step(-50.73,Z)*step(abs(X),13.)*step(deckY,9.)*step(1.,deckY);
 float backLight=.78/(1.+pow(abs(abs(X)-7.6)*.20,2.)+pow(abs(Z+47.8)*.15,2.)+pow(abs(deckY-6.75)*.20,2.));float flood=(1.-uDay)*max(backLight,min(1.1,(A+B)*.66)*min(1.,aft*.45))*mask;
 vec3 lampDir=normalize(vec3((X>0.?5.7:-5.7)-X,7.65-deckY,7.4-Z));
 float diffuse=.52+.48*abs(dot(n,vec3(lampDir.x*uShip.x+lampDir.z*uShip.y,lampDir.y,-lampDir.x*uShip.y+lampDir.z*uShip.x)));
 c+=base*flood*diffuse*vec3(1.28,1.11,.85);
 float sideMask=step(7.35,abs(X))*step(abs(X),9.65)*step(7.3,Z)*step(Z,21.)*step(5.5,deckY)*step(deckY,8.85);
 float zDist=min(min(abs(Z-9.7),abs(Z-13.1)),min(abs(Z-17.5),abs(Z-20.1)));
 float sideLight=(1.-uDay)*.88*sideMask/(1.+zDist*zDist*.16+(7.72-deckY)*(7.72-deckY)*.085);
 float rescueMask=step(-10.,X)*step(X,-7.55)*step(5.,Z)*step(Z,12.2)*step(5.5,deckY)*step(deckY,10.6);
 float rescueLight=(1.-uDay)*.65*rescueMask/(1.+(Z-9.)*(Z-9.)*.12+(deckY-7.72)*(deckY-7.72)*.1);
 float bowMask=step(21.5,Z)*step(Z,33.5)*step(abs(X),9.)*step(5.5,deckY)*step(deckY,9.8);
 float bowA=1./(1.+pow(abs(abs(X)-5.65)*.22,2.)+pow(abs(Z-21.7)*.16,2.)+pow(abs(deckY-7.58)*.21,2.));
 float bowB=1./(1.+pow(abs(X)*.25,2.)+pow(abs(Z-32.35)*.22,2.)+pow(abs(deckY-7.94)*.23,2.));
 float bowLight=(1.-uDay)*min(.94,.88*bowA+.56*bowB)*bowMask;
 c+=base*max(bowLight,max(sideLight,rescueLight))*vec3(1.19,1.10,.86)*(.64+.36*up);
 float cabinMask=step(abs(X),7.5)*step(7.5,Z)*step(Z,21.5)*step(3.28,deckY)*step(deckY,13.8);c+=base*(1.-uDay)*.69*cabinMask*vec3(1.,.96,.85);
 float painted=green*sideMask;
 vec3 wallLamp=normalize(vec3((X>0.?7.85:-7.85)-X,7.72-deckY,(floor((Z-9.7)/3.5+.5)*3.5+9.7)-Z));
 vec3 lampWorld=vec3(wallLamp.x*uShip.x+wallLamp.z*uShip.y,wallLamp.y,-wallLamp.x*uShip.y+wallLamp.z*uShip.x);
 c+=vec3(1.,.89,.66)*painted*sideLight*wet*.46*pow(max(dot(reflect(-lampWorld,n),view),0.),18.);
 vec3 bowLamp=normalize(vec3((X>0.?5.65:-5.65)-X,7.58-deckY,21.7-Z));
 vec3 bowWorld=vec3(bowLamp.x*uShip.x+bowLamp.z*uShip.y,bowLamp.y,-bowLamp.x*uShip.y+bowLamp.z*uShip.x);
 c+=vec3(1.,.91,.72)*green*bowLight*wet*.48*pow(max(dot(reflect(-bowWorld,n),view),0.),15.);

 // Soft directional deck shadows from the active stowage and steelwork.
 if(abs(deckY-3.27)<.36&&abs(X)<8.4&&Z<7.&&Z> -50.73&&up>.8){
  float occlusion=texture2D(uShadows,vec2((X+10.)*.05,(Z+52.)/64.)).r;
  vec2 uv=vec2(X*.39,Z*.064);
  vec4 wood=texture2D(uNoise,uv);
  float puddle=smoothstep(.36,.64,wood.b+.23*(wet-.5)+.25*uWeather.y);
  float streak=pow(clamp(1.-abs(dot(n,view)),0.,1.),3.);
  vec3 skyTint=mix(vec3(.15,.20,.27),vec3(.55,.72,.84),uDay);
  c*=1.+brown*((wood.a-.5)*.16+(wood.r-.5)*.17-.21*puddle);
  c=mix(c,skyTint,(.08+.45*streak)*puddle*max(brown,.2));
  c*=1.-occlusion*mix(.24,.58,uDay)*(1.-.77*uWeather.x)*vec3(1.,.94,.83);
  c+=vec3(1.,.87,.61)*flood*puddle*(.04+.28*streak);
 }
 if(abs(X)<10.&&Z> -51.&&Z<34.&&vP.y<6.&&up<.25){
  float patina=texture2D(uNoise,vec2((Z+X)*.26,vP.y*.09)).b;
  c*=.73+.25*smoothstep(.0,2.2,vP.y-level)+.10*patina;
  c+=vec3(.011,.047,.051)*uDay*(1.-smoothstep(.0,1.6,vP.y-level));
 }
 if(vLocal.y>10.6&&vLocal.y<13.6&&abs(vLocal.x)<7.6&&vLocal.z>9.&&vLocal.z<22.&&glass>.004){
  float band=texture2D(uNoise,reflect(-view,n).xz*.7).b;
  c+=vec3(.14,.26,.33)*(.34+band)*uDay;
 }
 // Floodlights on both lips of the cargo deck and the service galleries.
 if(uFacility.y>0. && uDay<.99 && vP.y>=7.){
  vec3 q=vP-uFacility;
  bool tanker=uFacility.y<25.;
  if(abs(q.x)<23. && abs(q.z)<(tanker?74.:31.)){
   float row=clamp(floor(q.z/11.+.5)*11.,-22.,22.);
   vec2 delta=vec2((abs(q.x)-15.)*.115,(q.z-row)*.144);
   float pool=1./(1.+dot(delta,delta));
   float high=max(q.y-3.,0.);
   float fill=q.y>=-.25&&abs(q.z)<(tanker?47.:28.)?(.38+.88*pool)/(1.+high*high*.017):
    (vP.y>(tanker?8.:18.)&&q.y<-.25?.55+.32*pool:.24);
   c+=base*vec3(1.01,.939,.81)*fill*(1.-uDay);
  }
 }
 bool emissive=(vC.g>.85&&vC.r<.48&&vC.b>.45)||(vC.r>.97&&vC.g>.85&&vC.b>.70);
 if(distance(vC,vec3(115.,83.,33.)/255.)<.002){
  c=mix(vec3(.28,.39,.46),vec3(1.,.76,.42),1.-uDay);
 }
 // Cabin surfaces use diffuse fixtures instead of the weathering of exterior steel.
 if(cabinMask>.5&&abs(X)<7.36&&Z>7.58&&Z<21.4){
  float falloff=.6+.14*up+.20*abs(dot(n,normalize(vec3(.44,.81,.36))))+.09*max(0.,dot(n,view));
  vec3 material=vC*(1.+(detail-.5)*.052);
  if(deckY>10.58&&deckY<10.65&&up>.8)material*=1.+.32*(timber-.5);
  c=material*falloff*mix(vec3(.82,.77,.69),vec3(1.,1.,.995),uDay);
 }
 if(emissive)c=mix(c,vC,max(.38,1.-uDay*.65));
 vec3 atmosphere=mix(vec3(.065,.11,.20),vec3(.60,.73,.80),uDay);
 float fog=1.-exp(-dist*(.000255+.0036*uWeather.y));
 atmosphere=mix(atmosphere,vec3(.515,.59,.64)*(.16+.84*uDay),uWeather.x);
 c*=1.-vec3(.31,.25,.17)*uWeather.x*uDay;
 c+=vec3(.09,.13,.15)*uWeather.y*pow(1.-clamp(abs(dot(n,view)),0.,1.),3.)*max(up,.12);
 c*=mix(vec3(1.),vec3(1.17,.91,.74),uDusk*d);
 c=mix(vec3(dot(c,vec3(.23,.68,.09))),c,1.07);
 gl_FragColor=vec4(mix(c,atmosphere,fog),1.);
}`);
this.w=this.program('attribute vec3 aP;varying vec2 vUV;void main(){vUV=aP.xy;gl_Position=vec4(aP,1.);}',`
precision ${precision} float;
varying vec2 vUV;uniform vec3 uEye,uForward,uRight,uUp,uOffset,uSun,uPort;uniform float uTime,uAspect,uFov,uCoast,uRough,uDay,uDusk,uQuality;
float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract(p.x*p.y*19.19);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.03+17.)+.13*noise(p*4.1+36.)+.05*noise(p*8.2);}
uniform vec3 uWeather;uniform sampler2D uNoise;
uniform float uDive;uniform vec3 uVessel,uLaunch;uniform sampler2D uWake;uniform sampler2D uShoal;uniform vec3 uBedOffset;
vec3 atmosphere(vec3 ray,vec3 sun){
 float y=clamp(ray.y,0.,1.),beam=clamp(dot(ray,sun),0.,1.);
 float disk=smoothstep(.99982,.99997,beam),halo=pow(beam,20.);
 vec3 haze=mix(vec3(.84,.90,.93),vec3(1.,.60,.335),uDusk);
 vec3 sky=mix(haze,mix(vec3(.115,.395,.71),vec3(.19,.28,.54),uDusk),1.-exp(-y*4.8));
 vec2 uv=ray.xz/(y+.085)*.23+vec2(-uTime*.0015,.023);
 float puff=texture2D(uNoise,uv).b;
 float stratus=texture2D(uNoise,uv*vec2(2.7,5.1)+vec2(.12,uTime*.00065)).b;
 float mass=puff*.76+stratus*.24;
 float silver=texture2D(uNoise,uv+sun.xz*.024).b;
 float cloud=smoothstep(.45,.62,mass)*smoothstep(.006,.105,y);
 float edge=clamp(.54+(mass-silver)*1.6+.26*halo,.0,1.);
 vec3 clouds=mix(vec3(.44,.555,.68),vec3(1.,.995,.965),edge);
 clouds=mix(clouds,mix(vec3(.37,.32,.44),vec3(1.,.75,.49),edge),uDusk);
 vec3 day=mix(sky,clouds,cloud*.93);
 day+=(halo*.30+pow(beam,240.)*.39+disk*1.45)*(1.-cloud*.77)*vec3(1.,.835,.57);
 vec3 night=mix(vec3(.073,.119,.185),vec3(.008,.014,.048),smoothstep(0.,.57,y));
 night+=vec3(.51,.69,.97)*(halo*.14+disk*.87+cloud*.077);
 float stars=step(.997,hash(floor(ray.xz/(y+.08)*265.)))*smoothstep(.06,.45,y)*(1.-cloud);
 vec3 overcast=mix(vec3(.515,.59,.64),vec3(.155,.205,.265)+.21*puff+.13*stratus,smoothstep(.0,.43,y));
 return mix(mix(night+stars*.59,day,uDay),overcast*mix(.155,1.,uDay),uWeather.x);
}
${seaGLSL}
void main(){
 vec3 ray=normalize(uForward+uRight*vUV.x*uAspect*uFov+uUp*vUV.y*uFov),sun=uSun;
 if(uDive>.5){
  vec2 uv=ray.xz/(.16+abs(ray.y));
  float light=smoothstep(-.6,.58,ray.y);
  float beam=texture2D(uNoise,vec2(ray.x*.92+.42*ray.z+ray.y*.18+uTime*.002,.6)).r;
  float caustic=texture2D(uNoise,uv*.27+uTime*.017).g;
  vec3 sea=mix(vec3(.008,.06,.106),vec3(.024,.35,.415),light);
  sea+=light*vec3(.24,.39,.38)*(.31*beam+smoothstep(.16,.83,ray.y)*caustic);
  float surface=smoothstep(.025,.22,ray.y);
  vec2 pos=uEye.xz+uv*abs(uEye.y);
  float crest=texture2D(uNoise,pos*.047+uTime*.015).b;
  float ripple=sin(pos.x*1.6+crest*5.+uTime*.84+pos.y*2.5);
  sea+=surface*vec3(.12,.27,.31)*(.28+.42*caustic+.32*crest+.14*ripple);
  gl_FragColor=vec4(sea*(.62+.38*uDay),1.);return;
 }
 if(ray.y>=0.){gl_FragColor=vec4(atmosphere(ray,sun),1.);return;}
 float flatDist=min(15000.,max(.25,uEye.y)/max(.0005,-ray.y)),dist=flatDist;
 float scale=1.-smoothstep(300.,1000.,flatDist);
 vec2 p=uEye.xz+ray.xz*dist;
 if(scale>0.){
  for(int j=0;j<4;j++){
   float y=waveY(p)*scale;
   dist=mix(dist,clamp((uEye.y-y)/max(.001,-ray.y),flatDist*.35,flatDist*1.65),.74);
   p=uEye.xz+ray.xz*dist;
   if(j==1&&uQuality<.5)break;
  }
 }
 vec4 phases=wavePhase(p),slopes=cos(phases)*weights*uHs;
 float a=sin(phases.x),crest=dot(weights,sin(phases));
 float fade=1.-smoothstep(105.,650.,dist);
 vec2 grad=(slopes.x*uWave0.xy+slopes.y*uWave1.xy+slopes.z*uWave2.xy+slopes.w*uWave3.xy)*(.18+.82*fade);
 // Two oblique moving swell fields and short capillaries break up repeated wave bands.
 vec2 longUV=(uEye.xz+uOffset.xz+ray.xz*dist)/64.;
 vec4 wave=texture2D(uNoise,longUV+vec2(-.018,.004)*uTime);
 vec4 chop=texture2D(uNoise,vec2(longUV.y+longUV.x,longUV.y-longUV.x)*3.+vec2(.009,-.023)*uTime);
 vec2 slope=(wave.rg-.5)*.44+(chop.rg-.5)*.29;
 if(uQuality>.5)slope+=(texture2D(uNoise,longUV*13.+vec2(.053,.017)*uTime).rg-.5)*.16;
 grad=grad*1.32+slope*mix(.37,1.13,uRough)*(.20+.8*fade);
 if(uWeather.y>.01&&dist<115.){
  vec2 q=fract(longUV*104.)-.5;
  float phase=fract(uTime*2.5+hash(floor(longUV*104.)));
  float ring=1.-smoothstep(.0,.075,abs(length(q)-phase*.47));
  grad+=q*ring*(1.-phase)*.95*uWeather.y*fade;
 }
 vec3 n=normalize(vec3(-grad.x,1.,-grad.y));
 vec2 wp=uEye.xz+ray.xz*dist,rel=wp-uPort.xz;
 vec2 dock=vec2(rel.x*.8504+rel.y*.5262,-rel.x*.5262+rel.y*.8504);
 float harbor=uCoast*(1.-smoothstep(1700.,4200.,length(rel)));
 vec3 ref=reflect(ray,n);float fres=.05+.91*pow(1.-clamp(dot(n,-ray),0.,1.),3.9);
 float glint=pow(max(dot(ref,sun),0.),mix(300.,115.,uRough));
 float mottled=wave.b*.66+chop.b*.34;
 vec3 deep=mix(vec3(.012,.123,.215),vec3(.045,.365,.43),mottled*.82+.08*a);
 float bank=1.-smoothstep(22.,100.,min(abs(dock.x+14.),abs(dock.x-265.)));
 deep=mix(deep,mix(vec3(.016,.245,.265),vec3(.084,.515,.455),bank*.5+mottled*.46),harbor*.96+uCoast*.04);
 if(uBedOffset.z>.5){
  vec2 q=wp+uBedOffset.xy+(chop.xy-.5)*5.;
  float shallows=texture2D(uShoal,q/640.+.5).r*(1.-smoothstep(165.,275.,length(wp)));
  deep+=vec3(.29,.39,.18)*shallows*(.60+.65*mottled);
 }
 deep*=mix(vec3(.12,.20,.32),vec3(1.),uDay);
 float roofEdge=-19.3+(dock.y+322.)*.04655;
 float cover=(1.-smoothstep(roofEdge-3.,roofEdge+2.,dock.x))*(1.-smoothstep(151.,155.,abs(dock.y+322.)))*harbor;
 vec3 reflection=mix(vec3(.08,.12,.19),mix(vec3(.79,.87,.93),vec3(.28,.57,.83),smoothstep(.0,.72,ref.y)),uDay);
 reflection=mix(reflection,vec3(1.,.60,.35),uDusk*(1.-smoothstep(.0,.60,ref.y))*.84);
 vec3 color=mix(deep*(.76+.34*max(dot(n,sun),0.)),reflection,fres)+glint*mix(vec3(.30,.46,.77),vec3(1.,.88,.65),uDay)*1.70;
 color=mix(color,mix(vec3(.06,.135,.16),vec3(.45,.54,.59),fres)*(.19+.81*uDay)*(.70+.53*mottled+.30*n.y),.86*uWeather.x);
 color*=1.-.57*cover;
 color*=1.+fade*(.31*crest-.085)*min(1.,uHs/2.);
 color+=vec3(.018,.11,.105)*smoothstep(.10,.50,crest)*fade*uDay*uRough;
 vec2 pos=vec2(dot(wp,vec2(uVessel.x,-uVessel.y)),dot(wp,uVessel.yx));
 float ax=abs(pos.x),z=pos.y,vel=uVessel.z;
 float span=8.42-8.42*pow(clamp((z-12.)/21.,0.,1.),2.)-1.2*smoothstep(45.,51.,-z);
 float shipDist=length(max(vec2(ax-span,max(z-33.,-50.-z)),vec2(0.)));
 float broken=chop.r*.55+wave.g*.45;
 float trough=1.-smoothstep(.0,5.+broken*5.,shipDist);
 color*=1.-.58*trough;
 float shine=trough*smoothstep(.26,.76,broken);
 color=mix(color,vec3(.45,.17,.072)*(.21+.79*uDay),shine*.42);
 vec2 foamUV=(wp+(wave.rg+chop.rg-1.)*1.55)/384.+.5;
 float eddy=texture2D(uWake,foamUV).r*(1.-smoothstep(.44,.50,max(abs(foamUV.x-.5),abs(foamUV.y-.5))));
 float foam=smoothstep(.56,.84,mottled)*smoothstep(.37,.8,chop.g)*fade*(.19+.60*uRough)*(1.-.88*uCoast);
 float breaking=smoothstep(.15,.88,uRough)*smoothstep(.48,.73,mottled)*smoothstep(.11,.39,length(grad))*fade;
 foam+=breaking*(.23+.34*uWeather.z);
 float lip=smoothstep(.15,.40,crest+.21*(mottled-.5));
 foam+=lip*smoothstep(.5,4.,uHs)*fade*(.32+.83*smoothstep(.29,.64,broken));
 foam+=eddy*(.19+.98*smoothstep(.28,.76,chop.b*.42+chop.a*.42+wave.g*.16));
 if(abs(uLaunch.x)<100.){
  vec2 delta=pos-uLaunch.xy;
  if(dot(delta,delta)<400.){
   vec2 dir=vec2(sin(uLaunch.z),cos(uLaunch.z));
   float ahead=dot(delta,dir),side=abs(dot(delta,vec2(dir.y,-dir.x)));
   float behind=max(-ahead-3.5,0.);
   vec2 stream=vec2(side,ahead+uTime*3.);
   vec4 rip=texture2D(uNoise,stream*.24+chop.rb*.24);
   float froth=rip.r*.38+rip.a*.30+chop.b*.32;
   float trail=(1.-smoothstep(.10,.78+behind*.18,side+(.51-froth)*1.42))*
      (1.-smoothstep(1.,14.,behind))*smoothstep(.0,1.5,behind);
   float lane=abs(side-(1.24+(.24+.052*broken)*(1.5-ahead))+.74*(froth-.5));
   float lip=(1.-smoothstep(.0,.57+.032*behind,lane))*smoothstep(-12.,.7,ahead)*(1.-smoothstep(1.4,3.8,ahead));
   color*=1.-.48*(1.-smoothstep(.95,2.35,side))*(1.-smoothstep(2.1,4.2,abs(ahead)));
   color=mix(color,vec3(.13,.54,.50)*(.2+.8*uDay),.55*trail);
   foam+=max(lip,trail)*(.31+1.23*smoothstep(.32,.68,froth));
  }
 }
 color=mix(color,vec3(.80,.94,.94)*(.23+.77*uDay),clamp(foam,0.,.94));
 float fog=1.-exp(-dist*(.00046+.0036*uWeather.y));
 vec3 horizon=mix(vec3(.073,.119,.185),mix(vec3(.84,.90,.93),vec3(1.,.60,.335),uDusk),uDay);
 horizon=mix(horizon,vec3(.515,.59,.64)*mix(.155,1.,uDay),uWeather.x);
 gl_FragColor=vec4(mix(color,horizon,fog),1.);
}`);
this.marine=marineTextures(g);
for(let program of [this.p,this.w]){
 g.useProgram(program);g.uniform1i(g.getUniformLocation(program,'uNoise'),0);
}
g.useProgram(this.w);g.uniform1i(g.getUniformLocation(this.w,'uWake'),2);g.uniform1i(g.getUniformLocation(this.w,'uShoal'),3);
g.useProgram(this.p);g.uniform1i(g.getUniformLocation(this.p,'uShadows'),1);
this.wbuf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.wbuf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,-1,1,0,-1,1,0,1,-1,0,1,1,0]),g.STATIC_DRAW);g.enable(g.DEPTH_TEST);g.clearColor(.53,.69,.79,1);let shared=new Map();this.bridges=[-1,1].map(side=>this.mesh(travellingBridge(side)));this.objects=worldObjects().map(o=>{if(!shared.has(o.geo))shared.set(o.geo,this.mesh(o.geo));return {x:o.x,z:o.z,range:o.range,atlas:o.atlas,facility:o.facility,mesh:shared.get(o.geo),low:o.low?this.mesh(o.low):null}});this.fleet=Object.fromEntries(["support","merchant","tug"].map(k=>[k,this.mesh(fleetShip(k))]));this.farFleet=this.mesh(fleetFar());this.cranes=craneSet(g=>this.mesh(g));this.ship=this.mesh(ship());this.gate=this.mesh(transferGate());this.deckArm=this.mesh(deckCraneAssembly());this.bridge=this.ship;this.glazing=this.mesh(bridgeGlazing());this.crew=crewMeshes().map(b=>this.mesh(b));this.cargo=offshoreCargo().map(b=>this.mesh(b));this.marker=this.mesh(new Geo().ring(0,.3,0,11,.32,'#51ffac'));this.pos=cargoPositions;this.hook=this.mesh(new Geo().cyl(0,0,0,.22,.55,C.dark).ring(0,-.4,0,.23,.1,C.yellow))}
program(v,f){let g=this.g,shader=(s,k)=>{let h=g.createShader(k);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));return h},p=g.createProgram();g.attachShader(p,shader(v,g.VERTEX_SHADER));g.attachShader(p,shader(f,g.FRAGMENT_SHADER));
// Both programs share the same position index. The ocean has no color or normal array.
g.bindAttribLocation(p,0,'aP');
g.bindAttribLocation(p,1,'aN');
g.bindAttribLocation(p,2,'aC');
g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p}
mesh(b){let g=this.g,buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(b.d),g.STATIC_DRAW);return{buf,count:b.d.length/9}}
// Reuse the buffer object across frames. bufferData replaces its store for each draw.
drawPerson(shape,pose){
 const cache=this.people||(this.people=new Map());

  if(!cache.has(shape)){
   if(cache.size>=36){
    const first=cache.keys().next().value;
    this.g.deleteBuffer(cache.get(first).buf);cache.delete(first);
   }
   cache.set(shape,this.mesh(shape));
  }
 this.draw(cache.get(shape),pose);
}
drawPeople(s,t,cam,motion){
 const drawActor=(shape,x,y,z,a)=>this.drawPerson(shape,M.mul(motion.matrix,M.pose(x,y,z,a)));
 this.drawTransient(accommodations(s,t,cam,drawActor),motion.matrix);
}
drawTransient(geo,pose){
 if(!geo.d.length)return;
 let g=this.g;
 if(!this.stream)this.stream=g.createBuffer();
 g.bindBuffer(g.ARRAY_BUFFER,this.stream);
 g.bufferData(g.ARRAY_BUFFER,new Float32Array(geo.d),g.STREAM_DRAW);
 this.draw({buf:this.stream,count:geo.d.length/9},pose);
}
att(p,n,stride,off){let g=this.g,l=g.getAttribLocation(p,n);if(l>=0){g.enableVertexAttribArray(l);g.vertexAttribPointer(l,3,g.FLOAT,false,stride,off)}}uni(p,k,v){let g=this.g,l=g.getUniformLocation(p,k);if(v.length===16)g.uniformMatrix4fv(l,false,v);else g.uniform3fv(l,v)}draw(o,m=M.pose()){let g=this.g;g.bindBuffer(g.ARRAY_BUFFER,o.buf);this.att(this.p,'aP',36,0);this.att(this.p,'aN',36,12);this.att(this.p,'aC',36,24);m=m.slice();m[12]-=this.ox||0;m[14]-=this.oz||0;this.uni(this.p,'uM',m);g.drawArrays(g.TRIANGLES,0,o.count)}
frame(s,eye,look,t,anim,cam=0,nav=null,anchorAge=Infinity){applyDents(this,s);let g=this.g,c=this.c,quality=graphicsConfig(this.quality,c.clientWidth),d=Math.min(devicePixelRatio||1,quality.pixel),w=Math.floor(c.clientWidth*d),h=Math.floor(c.clientHeight*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);this.ox=s.x;this.oz=s.z;let realEye=eye;eye=[eye[0]-s.x,eye[1],eye[2]-s.z];look=[look[0]-s.x,look[1],look[2]-s.z];const ocean=oceanState(s),motion=shipMotion(s,ocean),vertical=onboardUp(cam,motion);let vp=M.mul(M.persp(w/Math.max(1,h),cam===10?.067:.25),M.look(eye,look,vertical));let forward=V.norm(V.sub(look,eye)),right=V.norm(V.cross(vertical,forward)),up=V.cross(forward,right);g.disable(g.DEPTH_TEST);g.depthMask(false);let lightingNow=lighting(s),weather=seaWeather(s),uniformLight=p=>{waveUniforms(this,p,ocean);this.uni(p,'uWeather',[weather.cloud,weather.rain,weather.wind]);this.uni(p,'uSun',lightingNow.sun);g.uniform1f(g.getUniformLocation(p,'uDay'),lightingNow.day);g.uniform1f(g.getUniformLocation(p,'uDusk'),lightingNow.dusk);g.uniform1f(g.getUniformLocation(p,'uQuality'),quality.detail)};
 // Closed lower rooms do not need an ocean, port, deck shadows or distant traffic.
 const below=cam===10&&typeof walker!=='undefined'&&walker.level===-1;
 const enclosed=below&&walker.y<.8&&(walker.z<-.25||walker.z>17);
 if(!enclosed){
 let oldKey=this.shadowKey,atlas=deckShadows(this,s,lightingNow,anim?.i??-1);
if(this.shadowKey!==oldKey){g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.marine.shadows);g.texSubImage2D(g.TEXTURE_2D,0,0,0,256,512,g.LUMINANCE,g.UNSIGNED_BYTE,atlas)}
// WebGL 1 can reject the fullscreen draw if a previously enabled mesh attribute
// points to a deleted or short buffer, even when the sky shader doesn't use it.
g.disableVertexAttribArray(1);
g.disableVertexAttribArray(2);
g.useProgram(this.w);uniformLight(this.w);
g.uniform1f(g.getUniformLocation(this.w,'uDive'),cam===11?1:0);
const oldPatch=this.shallowPatch,patch=shoalLight(this,s);
if(patch!==oldPatch){
 g.activeTexture(g.TEXTURE0+3);g.bindTexture(g.TEXTURE_2D,this.marine.bottom);
 g.texSubImage2D(g.TEXTURE_2D,0,0,0,80,80,g.LUMINANCE,g.UNSIGNED_BYTE,patch.pixels);
}
this.uni(this.w,'uBedOffset',patch.local?[s.x-patch.x,s.z-patch.z,1]:[0,0,0]);
g.activeTexture(g.TEXTURE0+2);g.bindTexture(g.TEXTURE_2D,this.marine.wake);
g.texSubImage2D(g.TEXTURE_2D,0,0,0,wakeSize,wakeSize,g.LUMINANCE,g.UNSIGNED_BYTE,wakeField(this,s));
g.activeTexture(g.TEXTURE0);
const launch=boomBoat(s);
this.uni(this.w,'uLaunch',launch?[launch.x,launch.z,launch.a]:[2000,2000,0]);
this.uni(this.w,'uVessel',[Math.cos(s.h),Math.sin(s.h),Math.max(-1,Math.min(1,Offshore.bodyMotion(s).long/6.8))]);this.uni(this.w,'uPort',[Offshore.ports.port.x-s.x,0,Offshore.ports.port.z-s.z]);g.bindBuffer(g.ARRAY_BUFFER,this.wbuf);this.att(this.w,'aP',0,0);this.uni(this.w,'uEye',eye);this.uni(this.w,'uForward',forward);this.uni(this.w,'uRight',right);this.uni(this.w,'uUp',up);this.uni(this.w,'uOffset',[s.x%4096,0,s.z%4096]);g.uniform1f(g.getUniformLocation(this.w,'uTime'),t%10000);g.uniform1f(g.getUniformLocation(this.w,'uAspect'),w/Math.max(1,h));g.uniform1f(g.getUniformLocation(this.w,'uFov'),viewHalfTan);g.uniform1f(g.getUniformLocation(this.w,'uCoast'),Offshore.localMap(s.x,s.z)?1:0);g.uniform1f(g.getUniformLocation(this.w,'uRough'),weather.sea);g.drawArrays(g.TRIANGLES,0,6);
// GL errors don't normally throw. Sample infrequently to avoid stalling mobile GPUs.
// The existing frame error handler switches to software without resetting the trip.
if(this.nextCheck===undefined||t>=this.nextCheck){
 this.nextCheck=t+2;
 const error=g.getError();
 if(error!==g.NO_ERROR)throw Error('WebGL · falha de renderização '+error);
}
}
g.depthMask(true);g.enable(g.DEPTH_TEST);g.useProgram(this.p);uniformLight(this.p);this.uni(this.p,'uDeckUp',motion.up);this.uni(this.p,'uDeckOrigin',[motion.matrix[12]-s.x,motion.matrix[13],motion.matrix[14]-s.z]);this.uni(this.p,'uVP',vp);this.uni(this.p,'uEye',eye);this.uni(this.p,'uShip',[Math.cos(s.h),Math.sin(s.h),0]);this.uni(this.p,'uFacility',[0,0,0]);
 const inside=g.getUniformLocation(this.p,'uInside');
 if(cam===10&&(below||realEye[1]<7)){
  if(!this.machinery)this.machinery=this.mesh(machinery());
  const uniform=g.getUniformLocation(this.p,'uInside');
  g.uniform1f(uniform,1);this.draw(this.machinery,motion.matrix);
  this.drawTransient(ccmDisplays(s),motion.matrix);
  if(s.balance?.tons)this.drawTransient(floodedRooms(s),motion.matrix);
  if(!this.door)this.door=this.mesh(pressureDoor());
  for(const z of doorFrames)this.draw(this.door,M.mul(motion.matrix,leafPose(s,z)));
  if(below)this.drawPeople(s,t,cam,motion);
  g.uniform1f(uniform,0);
  if(enclosed)return;
 }
 g.uniform1f(inside,cam===11?2:0);
 if(cam===11||cam===0&&(weather.height>2||s.balance?.loss||s.rotation?.repair?.phase==="cycle")){
  if(!this.gear)this.gear=gearMeshes(b=>this.mesh(b));
  g.uniform1f(g.getUniformLocation(this.p,'uDiveTime'),t%10000);
  placeGear(s,this.gear,(part,m)=>this.draw(part,M.mul(motion.matrix,m)));
  if(cam===11){
   const patch=bottomPatch(this,s,realEye);
   if(!patch.gpu)patch.gpu=this.mesh(patch.geo);
   g.uniform1f(inside,3);
   g.uniform2f?.(g.getUniformLocation(this.p,'uBedOrigin'),s.x%512,s.z%512);
   this.draw(patch.gpu,M.pose(patch.x,-Offshore.tideAt(s),patch.z));
   g.uniform1f(inside,2);
   this.draw(this.ship,motion.matrix);
   this.drawTransient(anchorAssembly(s,anchorAge,motion,true),M.pose(s.x,0,s.z));
   this.drawTransient(propBubbles(s,t),motion.matrix);
   g.uniform1f(inside,0);return;
  }
 }
 const near=(x,z,r=12000)=>Math.hypot(x-s.x,z-s.z)<r;railTraffic(s,t,(i,x,z)=>this.draw(this.bridges[i],M.pose(x,0,z)));
 const setFacility=u=>this.uni(this.p,'uFacility',u?[u.x-s.x,workLevel(u.type==='fpso'),u.z-s.z]:[0,0,0]);
 for(const o of this.objects)if(near(o.x,o.z,o.range||12000)){
  if(o.facility)setFacility(o.facility);
  this.draw(o.low&&(eye[1]>220||!near(o.x,o.z,1050))?o.low:o.mesh,M.pose(o.x,o.atlas?(Offshore.dockCycle(s)?.offset||0):0,o.z));
 }
 setFacility(lightingNow.day<.99?nearestFacility(s):null);
 for(let [id,b] of Object.entries(craneBases))if(near(b[0],b[2])&&(!anim||id!==(craneKey(anim)==='port'&&s.berthId&&s.berthId!=='bport'?workingPier(s):craneKey(anim))))this.draw(this.cranes[id],M.pose(b[0],0,b[2]));for(let t of Offshore.nearbyTraffic(s,12000))this.draw(near(t.x,t.z,1200)?(this.fleet[t.kind]||this.fleet.support):this.farFleet,M.pose(t.x,0,t.z,t.h));let target=Offshore.target(s),local=motion.point;let mark=Offshore.workMarker(s);if(!s.trial&&!s.moored&&cam!==10&&mark&&Offshore.dist(s,mark)<2600)this.draw(this.marker,M.pose(mark.x,0,mark.z));let wake=cam===10&&realEye[1]<4?null:wakeGeo(s,t);if(wake)this.drawTransient(wake,M.pose(s.x,.12,s.z));this.draw((cam===1||cam===6)?this.bridge:this.ship,motion.matrix);
 if(exteriorGlazing(s,realEye,cam))this.draw(this.glazing,motion.matrix);let lashKey=stowKey(s)+':'+(anim?.i??-1);if(this.lashKey!==lashKey){if(this.lashMesh)g.deleteBuffer(this.lashMesh.buf);this.lashMesh=this.mesh(s.stowage?stowageGeo(s,anim):cargoLashings(s,anim?.i));this.lashKey=lashKey}this.draw(this.lashMesh,motion.matrix);if(cam===1||cam===6||cam===10&&realEye[1]>walkLevels[3]){
  this.drawTransient(bridgeInstruments(s,t,cam===6,true),motion.matrix);
  instrumentGlass(this,s,t,motion,inside);
 }
 if(!below)this.drawPeople(s,t,cam,motion);
 if(cam===10&&typeof walker!=='undefined'&&walker.level>=0&&walker.level<3){
  const level=walker.level;
  if(!this.panes)this.panes=[];
  if(!this.panes[level])this.panes[level]=this.mesh(cabinPanes(level));
  g.uniform1f(inside,6);g.depthMask(false);g.enable(g.BLEND);
  g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  this.draw(this.panes[level],motion.matrix);
  g.disable(g.BLEND);g.depthMask(true);g.uniform1f(inside,0);
 }
 if(!anim&&!s.mooringOp)for(let [x,z,a,ph,id] of crewCycle(t,s))this.drawPerson(deckPose(s,id,ph),M.mul(motion.matrix,M.pose(x,3.32,z,a)));this.drawTransient(wildlifeGeo(s,t),M.pose(s.x,0,s.z));if(!s.stowage)for(let i=0;i<s.cargo.length;i++){
  if(anim?.i===i||s.cargo[i]!==1)continue;
  const [x,z]=this.pos[i];this.draw(this.cargo[i],M.mul(motion.matrix,M.pose(x,3.3,z)));
 }
 const waiting=waitingBag(s,anim);if(waiting)this.drawTransient(waiting,motion.matrix);
 staging(this,s,anim,(g,p)=>this.draw(g,M.pose(...p)));
 platformWalkers(s,t,(x,y,z,a,ph)=>this.draw(this.crew[walkFrame(ph)],M.pose(x,y,z,a)));
 if(Offshore.dockCycle(s))this.drawTransient(dockTeam(s),motion.matrix);
 if(s.rescue)this.drawTransient(survivalScene(s),M.pose(s.x,0,s.z,s.h));else if(s.voyage?.index<3)this.drawTransient(launchScene(s,anim,t),motion.matrix);const armPose=motion.matrix;if(!gateOpen(anim))this.draw(this.gate,armPose);
if(anim?.unit==='interno'&&anim.k!=='crew')this.drawTransient(deckCraneAssembly(anim,t,s),armPose);
else this.draw(this.deckArm,armPose);
if(s.hose||anim?.k==='hose')this.drawTransient(shiftGeo(hoseScene(s,anim?.k==='hose'?anim:null,t,local),s.x,s.z),M.pose(s.x,0,s.z));
if(anim&&anim.k!=='hose'&&anim.unit!=='interno'){let lift=lifting(s,anim,t,local,this.pos);if(anim.item){
 if(this.activeLoad!==anim.item){
  if(this.activeMesh?.buf)this.g.deleteBuffer(this.activeMesh.buf);
  this.activeMesh=this.mesh(voyageCargo(anim.item));this.activeLoad=anim.item;
 }
 this.draw(this.activeMesh,M.pose(...lift.pos,lift.heading));
 }else this.draw(this.cargo[anim.i],M.pose(...lift.pos,lift.heading));this.drawTransient(shiftGeo(lift.geo,s.x,s.z),M.pose(s.x,0,s.z))}const barrier=containmentGeo(s,t);if(barrier)this.drawTransient(barrier,M.pose(s.x,0,s.z,s.h));let ropes=mooringGeo(s,t,local);if(ropes){this.drawTransient(shiftGeo(ropes,s.x,s.z),M.pose(s.x,0,s.z))}
 if(cam===0||cam===3||s.anchor==='fundeado')this.drawTransient(anchorAssembly(s,anchorAge,motion,false),M.pose(s.x,0,s.z));
 if(lightingNow.day<.99){
  const lamps=lightSprites(s,realEye,motion,t,lightingNow.day,forward,right,up,c.clientHeight);
  g.uniform1f(inside,4);g.depthMask(false);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);
  this.drawTransient(lamps,M.pose(s.x,0,s.z));
  g.disable(g.BLEND);g.depthMask(true);g.uniform1f(inside,0);
 }
 const spray=cam===10&&realEye[1]<4?null:waveSpray(s,ocean,cam,quality.detail);
 if(spray){
  g.enable(g.BLEND);g.blendColor(0,0,0,.57);g.blendFunc(g.CONSTANT_ALPHA,g.ONE_MINUS_CONSTANT_ALPHA);
  g.depthMask(false);this.drawTransient(spray,motion.matrix);g.depthMask(true);g.disable(g.BLEND);
 }
 let drops=cam===10&&realEye[1]<4?null:squall(s,t,eye,forward,right,up,quality.detail,weather);
 if(drops){
  g.enable(g.BLEND);g.blendColor(0,0,0,.46);g.blendFunc(g.CONSTANT_ALPHA,g.ONE_MINUS_CONSTANT_ALPHA);
  this.drawTransient(drops,M.pose(s.x,0,s.z));g.disable(g.BLEND);
 }
}
}

// Software 3D rasterization fallback: perspective projection, view frustum clipping,
// face lighting and depth-sorted mesh triangles. Uses the same world and game state.
// Small camera-relative height and slope grid shared by the CPU ocean and
// its hull clipping. No trigonometry per screen pixel.
function seaGrid(renderer,o){
 const N=257,L=128,v=renderer.waveGrid||(renderer.waveGrid=new Float32Array(N*N*3));
 v.fill(0);
 const waves=o.chop?.[2]?[...o.waves,{x:.66,z:.51,phase:o.chop[0],amp:o.chop[2]},
  {x:-1.07,z:.68,phase:o.chop[1],amp:.55*o.chop[2]}]:o.waves;
 for(const b of waves){
  const c=Math.cos(2*b.x),s=Math.sin(2*b.x);
  for(let j=0;j<N;j++){
   const phase=b.phase-256*b.x+2*(j-L)*b.z;
   let y=b.amp*Math.sin(phase),m=b.amp*Math.cos(phase);
   for(let i=0,k=j*N*3;i<N;i++,k+=3){
    v[k]+=y;v[k+1]+=b.x*m;v[k+2]+=b.z*m;
    const ny=c*y+s*m;m=c*m-s*y;y=ny;
   }
  }
 }
 return function sample(x,z,axis=0){
  const f=L+.5*x,g=L+.5*z;
  if(f<0||g<0||f>=256||g>=256)return 0;
  const a=f|0,b=g|0,i=(a+b*N)*3+axis,j=i+N*3,u=f-a,r=g-b;
  return ((1-r)*(v[i]+(v[i+3]-v[i])*u)+r*(v[j]+(v[j+3]-v[j])*u))*
   Math.min(1,(256-Math.max(Math.abs(x),Math.abs(z)))/56);
 };
}
function softOcean(renderer,g,W,H,eye,forward,right,up,time,s){
 if(typeof document.createElement!=='function')return;
 try{
 let c=renderer.ocean||(renderer.ocean=document.createElement('canvas')),w=Math.min(graphicsConfig(renderer.quality,W).ocean,W),h=Math.max(1,Math.min(506,Math.round(w*H/W)));
 if(c.width!==w||c.height!==h){c.width=w;c.height=h;renderer.oceanPixels=null}
 let q=c.getContext('2d');if(!q||!q.createImageData)return;let img=renderer.oceanPixels||(renderer.oceanPixels=q.createImageData(w,h)),data=img.data,light=lighting(s),sun=light.sun,coast=Offshore.localMap(s.x,s.z)?1:0;
 let clamp=(a)=>Math.max(0,Math.min(1,a)),detail=graphicsConfig(renderer.quality,W).detail;
 // Sample the same periodic data as WebGL. Integer addressing keeps the CPU fallback light.
 const tile=marineNoise(),co=Math.cos(s.h),si=Math.sin(s.h),foamField=wakeField(renderer,s),patch=shoalLight(renderer,s);
 const sample=(x,z)=>(((z&255)<<8)|(x&255))*4;
 const t=time%10000,dt=light.dusk,weather=seaWeather(s),{sea,rain,cloud}=weather;
 const water=renderer.water=seaGrid(renderer,oceanState(s,weather));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let u=(2*(x+.5)/w-1)*W/H*viewHalfTan,v=(1-2*(y+.5)/h)*viewHalfTan,rx=forward[0]+right[0]*u+up[0]*v,ry=forward[1]+right[1]*u+up[1]*v,rz=forward[2]+right[2]*u+up[2]*v,len=Math.sqrt(rx*rx+ry*ry+rz*rz);rx/=len;ry/=len;rz/=len;let r,b,gg;
  if(ry>=0){
   let k=1-Math.exp(-ry*4.8),cx=rx/(ry+.085)*59-t*.38+4096,cz=rz/(ry+.085)*59+4096;
   let cloudAt=tile[sample(cx,cz)+2]/255,fine=tile[sample(cx*2.7,cz*5.1+t*.16)+2]/255,mass=cloudAt*.76+fine*.24;
   let cl=clamp((mass-.445)*5.4)*clamp(ry*12),edge=clamp(.54+(mass-tile[sample(cx+sun[0]*6,cz+sun[2]*6)+2]/255)*1.6);
   let sd=Math.max(0,rx*sun[0]+ry*sun[1]+rz*sun[2]),glow=(sd**20*74+sd**240*110+(sd>.99984?270:0))*(1-cl*.72);
   r=(212-181*k+dt*(43-21*k))*(1-cl)+(116+138*edge)*cl+glow;
   gg=(229-130*k-dt*(76-47*k))*(1-cl)+(143+107*edge-dt*57)*cl+glow*.83;
   b=(237-53*k-dt*(142-96*k))*(1-cl)+(174+71*edge-dt*103)*cl+glow*.59;
   let storm=clamp(ry*2.5)*(90*mass-78);
   r+=(132+storm-r)*cloud;gg+=(150+storm-gg)*cloud;b+=(163+storm-b)*cloud;
   if(cloud<.46&&light.day<.5&&ry>.095&&tile[sample(rx*460/(ry+.1),rz*460/(ry+.1))+3]>238&&cl<.15){r+=780;gg+=610;b+=400}
  }else{
   let d=Math.min(15000,Math.max(.25,eye[1])/-ry),px=eye[0]+rx*d,pz=eye[2]+rz*d;
   const flat=d;
   if(flat<340&&ry<-.003){
    for(let j=0;j<2;j++){
     const level=water(px-s.x,pz-s.z);
     d=.25*d+.75*Math.min(1.65*flat,Math.max(.35*flat,(eye[1]-level)/-ry));
     px=eye[0]+rx*d;pz=eye[2]+rz*d;
    }
   }
   const X=px-s.x,Z=pz-s.z,crest=water(X,Z)/weather.height;
   let m=sample(px*4-t*4.6,pz*4+t),n=sample((px+pz)*12+t*2.3,(pz-px)*12-t*5.9),f=sample(px*52+t*13.57,pz*52+t*4.35);
   let fade=clamp(1-d/560),strength=(.36+.98*sea)*(.24+.76*fade);
   let nx=((tile[m]-128)*.0019+(tile[n]-128)*.00112+(tile[f]-128)*.00061)*strength;
   let nz=((tile[m+1]-128)*.0019+(tile[n+1]-128)*.00112+(tile[f+1]-128)*.00061)*strength;
   nx-=1.32*water(X,Z,1);nz-=1.32*water(X,Z,2);
   let inv=1/Math.sqrt(1+nx*nx+nz*nz),cos=clamp((-rx*nx-ry-rz*nz)*inv),fres=.055+.92*(1-cos)**3.7;
   let spec=Math.max(0,rx*sun[0]+ry*sun[1]+rz*sun[2]+2*cos*inv*(sun[0]*nx+sun[1]+sun[2]*nz));
   let glint=spec>.91?395*spec**220:0,swirl=(tile[m+2]+tile[n+2]*.52)/388,fo=clamp((swirl-.61)*4)*fade*(.035+.49*sea),fog=1-Math.exp(-d*(.00048+.0036*rain));
   r=(5+11*swirl)*(1-fres)+(187+dt*66)*fres+glint;
   gg=(30+60*swirl+coast*34)*(1-fres)+(213-dt*58)*fres+glint*.89;
   b=(57+55*swirl+coast*8)*(1-fres)+(233-dt*129)*fres+glint*.68;
   if(patch.local){
    const qx=(px-patch.x+nx*4)/8+39.5,qz=(pz-patch.z+nz*4)/8+39.5;
    if(qx>=0&&qz>=0&&qx<79&&qz<79){
     const j=Math.floor(qz)*80+Math.floor(qx),a=qx%1,v=qz%1,k=patch.pixels;
     const depth=((1-a)*(k[j]*(1-v)+k[j+80]*v)+a*(k[j+1]*(1-v)+k[j+81]*v))/255;
     const glow=depth*(1-fres)*(.65+.6*swirl)*clamp((275-Math.hypot(px-s.x,pz-s.z))/110);
     r+=74*glow;gg+=99*glow;b+=46*glow;
    }
   }
   let mist=(1-cloud*.82);
   r=r*mist+cloud*(15+78*fres);gg=gg*mist+cloud*(28+85*fres);b=b*mist+cloud*(37+88*fres);
   fo+=clamp((Math.abs(nx)+Math.abs(nz)-.20)*4)*clamp((swirl-.50)*4)*sea*fade*(coast?.15:1);
   const body=1+(.45*crest-.065)*fade*clamp(weather.height/2);
   r*=body;gg*=body;b*=body;
   fo+=clamp((crest+.19*(swirl-.5)-.15)*4)*clamp((weather.height-.5)/3.5)*fade*(.34+.85*clamp((swirl-.32)*3));
   if(d<360){
    let ax=Math.abs((px-s.x)*co-(pz-s.z)*si),z=(px-s.x)*si+(pz-s.z)*co;
    let span=8.42-8.42*clamp((z-12)/21)**2-1.2*clamp((-z-45)/6);
    let dist=Math.max(0,ax-span,z-33,-50-z),broken=(tile[n]*.55+tile[m+1]*.45)/255;
    let trough=clamp(1-dist/(5+broken*5)),shade=1-.68*trough;
    r=r*shade+88*trough*clamp((broken-.28)*2);gg=gg*shade+22*trough*broken;b=b*shade;
    const fx=px-s.x+nx*3+191.5,fz=pz-s.z+nz*3+191.5;
    if(fx>=0&&fz>=0&&fx<383&&fz<383){
     const i=Math.floor(fx)+384*Math.floor(fz),u=fx%1,v=fz%1;
     const eddy=((1-u)*((1-v)*foamField[i]+v*foamField[i+384])+u*((1-v)*foamField[i+1]+v*foamField[i+385]))/255;
     fo+=eddy*clamp((192-Math.max(Math.abs(fx-191.5),Math.abs(fz-191.5)))/22)*(.19+.98*clamp((tile[n+2]*.42+tile[n+3]*.42+tile[m+1]*.16-72)/122));
    }
   }
   fo=Math.min(.96,fo);r=(r*(1-fo)+205*fo)*(1-fog)+(212+dt*43)*fog;gg=(gg*(1-fo)+231*fo)*(1-fog)+(229-dt*76)*fog;b=(b*(1-fo)+237*fo)*(1-fog)+(237-dt*142)*fog;
   r+=cloud*fog*(132-212-dt*43);gg+=cloud*fog*(150-229+dt*76);b+=cloud*fog*(163-237+dt*142);
  }
  let k=(y*w+x)*4,day=light.day,night=ry>=0?.48:1;
  data[k]=r*(.14*night+(1-.14*night)*day);data[k+1]=gg*(.24*night+(1-.24*night)*day);data[k+2]=b*(.42*night+(1-.42*night)*day);data[k+3]=255;
 }
q.putImageData(img,0,0);g.imageSmoothingEnabled=true;g.drawImage(c,0,0,W,H);
 }catch(e){/* Retain gradient fallback on limited devices. */}
}
// Software z-buffer: depth tested triangles, not painter ordering. This prevents long
// hull/rail/board faces from painting over nearer cargo and numbered deck graphics.
function rasterFaces(renderer,ctx,W,H,faces){
 if(typeof document.createElement!=='function')return false;
 try{
  let cfg=graphicsConfig(renderer.quality,W),maxPixels=cfg.detail===0?180000:cfg.detail===1?350000:570000;
  let ratio=Math.min(1,Math.sqrt(maxPixels/(W*H))),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio));
  let canvas=renderer.depthCanvas||(renderer.depthCanvas=document.createElement('canvas'));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;renderer.depthImage=null;renderer.depthBuffer=null}
  let c=canvas.getContext('2d');if(!c||!c.createImageData||!c.putImageData)return false;
  let img=renderer.depthImage||(renderer.depthImage=c.createImageData(w,h)),px=img.data,dep=renderer.depthBuffer||(renderer.depthBuffer=new Float32Array(w*h));px.fill(0);dep.fill(0);
  let sx=w/W,sy=h/H,view=renderer.surfaceView,noise=marineNoise();
  for(let face of faces){let pts=face.points,depth=face.depths,color=face.color;
   for(let j=1;j<pts.length-1;j++){
    let a=pts[0],b=pts[j],cc=pts[j+1],ax=a[0]*sx,ay=a[1]*sy,bx=b[0]*sx,by=b[1]*sy,cx=cc[0]*sx,cy=cc[1]*sy;
    let den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-6)continue;
    let loX=Math.max(0,Math.floor(Math.min(ax,bx,cx))),hiX=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx))),loY=Math.max(0,Math.floor(Math.min(ay,by,cy))),hiY=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));if(loX>hiX||loY>hiY)continue;
    let ua=(by-cy)/den,ub=(cx-bx)/den,va=(cy-ay)/den,vb=(ax-cx)/den,az=depth[0],bz=depth[j],cz=depth[j+1],dz=ua*(az-cz)+va*(bz-cz);
    for(let y=loY;y<=hiY;y++){
     let u=ua*(loX+.5-cx)+ub*(y+.5-cy),v=va*(loX+.5-cx)+vb*(y+.5-cy),z=cz+u*(az-cz)+v*(bz-cz),k=y*w+loX;
     for(let x=loX;x<=hiX;x++,k++,u+=ua,v+=va,z+=dz){
      if(u<-.00006||v<-.00006||u+v>1.00006||z<=dep[k])continue;
      if(face.waterTest&&renderer.water&&view){
       const a=((x+.5)/sx-W*.5)/view.f,b=(H*.5-(y+.5)/sy)/view.f;
       const py=view.eye[1]+(view.forward[1]+a*view.right[1]+b*view.up[1])/z;
       if(py<6){
        const xx=view.eye[0]-view.x+(view.forward[0]+a*view.right[0]+b*view.up[0])/z;
        const zz=view.eye[2]-view.z+(view.forward[2]+a*view.right[2]+b*view.up[2])/z;
        if(py<renderer.water(xx,zz))continue;
       }
      }
      dep[k]=z;let p=k*4;
      if(face.rain){
       let mix=px[p+3] ? .29 : 1;
       for(let j=0;j<3;j++)px[p+j]+=(color[j]-px[p+j])*mix;
       if(!px[p+3])px[p+3]=88;
       continue;
      }
      px[p]=color[0];px[p+1]=color[1];px[p+2]=color[2];px[p+3]=255;
      if(face.onDeck&&view&&z>.006){
       let a=((x+.5)/sx-W*.5)/view.f,b=(H*.5-(y+.5)/sy)/view.f;
       let xx=view.eye[0]-view.x+(view.forward[0]+a*view.right[0]+b*view.up[0])/z,zz=view.eye[2]-view.z+(view.forward[2]+a*view.right[2]+b*view.up[2])/z;
       let lx=xx*view.co-zz*view.si,lz=xx*view.si+zz*view.co;
       let dim=renderer.deckMask[Math.floor((lz+52)*8)*256+Math.floor((lx+10)*12.8)]||0;
       let j=(((Math.floor(lz*16)&255)<<8)|(Math.floor(lx*100)&255))*4;
       let wet=Math.min(1,Math.max(0,(noise[j+2]-87)*.013+view.rain*.51));
       let shade=(.97+(noise[j+3]-128)*.00064+(noise[j]-128)*.0005-.16*wet)*(1-dim*(.001+.00143*view.day)*(1-.77*view.cloud));
       let reflection=wet*(.5+.5*view.day)*Math.min(1,.092/z);
       px[p]=color[0]*shade+26*reflection;px[p+1]=color[1]*shade+33*reflection;px[p+2]=color[2]*shade+39*reflection;
      }
     }
    }
   }
  }
  c.putImageData(img,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(canvas,0,0,W,H);return true;
 }catch(e){return false}
}
class SoftRender{
constructor(c){this.c=c;this.ctx=c.getContext('2d');if(!this.ctx)throw Error('Canvas indisponível');this.bridges=[-1,1].map(travellingBridge);this.objects=worldObjects();this.fleet=Object.fromEntries(["support","merchant","tug"].map(k=>[k,fleetShip(k)]));this.farFleet=fleetFar();this.cranes=craneSet(g=>g);this.ship=ship();this.gate=transferGate();this.deckArm=deckCraneAssembly();this.bridge=this.ship;this.glazing=bridgeGlazing();this.crew=crewMeshes();this.cargo=offshoreCargo();this.pos=cargoPositions;this.marker=new Geo().ring(0,.25,0,11,.32,'#51ffac');this.hook=new Geo().cyl(0,0,0,.25,.6,C.dark);this.last=0;this.wave=[];for(let i=0;i<520;i++)this.wave.push([Math.sin(i*12.31)*.5+.5,Math.cos(i*3.71)*.5+.5,3+(i%9)]);}
frame(s,eye,look,time,anim,cam=0,nav=null,anchorAge=Infinity){applyDents(this,s);if(cam!==10&&time-this.last<1/graphicsConfig(this.quality,this.c.clientWidth).fps)return;this.last=time;let c=this.c,g=this.ctx,W=Math.round(c.clientWidth),H=Math.round(c.clientHeight);if(!W||!H)return;if(c.width!==W||c.height!==H){c.width=W;c.height=H}const motion=shipMotion(s),vertical=onboardUp(cam,motion);let forward=V.norm(V.sub(look,eye)),right=V.norm(V.cross(vertical,forward)),up=V.cross(forward,right),f=H/(2*viewHalfTan),horizon=H*.5+f*forward[1]/Math.max(.1,Math.sqrt(1-forward[1]*forward[1]));let sky=g.createLinearGradient(0,0,0,Math.max(1,H*.75));sky.addColorStop(0,'#4a8dc0');sky.addColorStop(.8,'#bfd8df');sky.addColorStop(1,'#d6e3e3');g.fillStyle=sky;g.fillRect(0,0,W,H);let hy=Math.max(0,Math.min(H,horizon)),sea=g.createLinearGradient(0,hy,0,Math.max(hy+1,H));sea.addColorStop(0,'#7b9fae');sea.addColorStop(.3,'#275d71');sea.addColorStop(1,'#10394d');g.fillStyle=sea;g.fillRect(0,hy,W,H-hy);if(cam!==11)softOcean(this,g,W,H,eye,forward,right,up,time,s);
 else{
  const blue=g.createLinearGradient(0,0,0,H);
  blue.addColorStop(0,'#328997');blue.addColorStop(.52,'#0e495f');blue.addColorStop(1,'#031a2c');
  g.fillStyle=blue;g.fillRect(0,0,W,H);
 }
function view(x,y,z){let a=x-eye[0],b=y-eye[1],d=z-eye[2];return[a*right[0]+b*right[1]+d*right[2],a*up[0]+b*up[1]+d*up[2],a*forward[0]+b*forward[1]+d*forward[2]]}
function screen(p){return[W/2+p[0]*f/p[2],H/2-p[1]*f/p[2]]}
g.lineWidth=.45;for(let i=0;i<(cam===11||Offshore.localMap(s.x,s.z)?0:this.wave.length);i+=5){let [a,b,l]=this.wave[i],xx=((a*700-eye[0]+350)%700+700)%700+eye[0]-350,zz=((b*700-eye[2]+350)%700+700)%700+eye[2]-350,p=view(xx,0,zz),q=view(xx+l,0,zz+Math.sin(time+i)*2);if(p[2]<1||q[2]<1)continue;let A=screen(p),B=screen(q);g.strokeStyle=i%7===0?'#e5f4e85b':i%3===0?'#123e5470':'#9dc6d145';g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke()}
let faces=[],illum=lighting(s),weather=seaWeather(s);
const nearest=illum.day<.99?nearestFacility(s):null;
this.deckMask=deckShadows(this,s,illum,anim?.i??-1);
this.surfaceView={eye,forward,right,up,f,co:Math.cos(s.h),si:Math.sin(s.h),x:s.x,z:s.z,day:illum.day,rain:weather.rain,cloud:weather.cloud};
const clipNear=cam===10?.067:.4;let deckBase=(cam===1||cam===6)?this.bridge:this.ship;function mesh(geo,x=0,y=0,z=0,ang=0,mat=null,unit=nearest){let co=Math.cos(ang),si=Math.sin(ang),d=geo.d;for(let i=0;i<d.length;i+=27){if(cam!==11&&!mat&&d[i+1]+y<0&&d[i+10]+y<0&&d[i+19]+y<0)continue;let p=[],distance=0,cx=0,cy=0,cz=0;for(let j=0;j<3;j++){let k=i+j*9,xx=d[k]*co+d[k+2]*si+x,zz=-d[k]*si+d[k+2]*co+z,yy=d[k+1]+y;
 if(mat){
  const a=d[k],b=d[k+1],c=d[k+2];
  xx=mat[0]*a+mat[4]*b+mat[8]*c+mat[12];
  yy=mat[1]*a+mat[5]*b+mat[9]*c+mat[13];
  zz=mat[2]*a+mat[6]*b+mat[10]*c+mat[14];
 }
 p.push(view(xx,yy,zz));distance+=p[j][2]/3;cx+=xx/3;cy+=yy/3;cz+=zz/3}if(p.every(q=>q[2]<clipNear))continue;
let nx=d[i+3]*co+d[i+5]*si,nz=-d[i+3]*si+d[i+5]*co,ny=d[i+4];
 if(mat){
  const a=nx,b=ny,c=nz;
  nx=mat[0]*a+mat[4]*b+mat[8]*c;ny=mat[1]*a+mat[5]*b+mat[9]*c;nz=mat[2]*a+mat[6]*b+mat[10]*c;
 }
 let light=.54+.14*Math.max(0,ny)+Math.max(0,nx*illum.sun[0]+ny*illum.sun[1]+nz*illum.sun[2])*.58*(1-weather.cloud*.86);
if(geo===deckBase&&cy<3.2)light*=.69+.31*Math.min(1,Math.max(0,cy/2.4));
const inPlant=geo===machineryModel||geo===doorLeaf;if(inPlant)light=.72+.14*Math.abs(nx)+.16*Math.max(0,ny);
let clip=[];for(let j=0;j<p.length;j++){let a=p[j],b=p[(j+1)%p.length],A=a[2]>=clipNear,B=b[2]>=clipNear;if(A)clip.push(a);if(A!==B){let t=(clipNear-a[2])/(b[2]-a[2]);clip.push(a.map((v,k)=>v+(b[k]-v)*t))}}if(clip.length<3)continue;let points=clip.map(screen);if(points.every(q=>q[0]<-10)||points.every(q=>q[0]>W+10)||points.every(q=>q[1]<-10)||points.every(q=>q[1]>H+10))continue;let ar=0;for(let j=0;j<points.length;j++){let a=points[j],b=points[(j+1)%points.length];ar+=a[0]*b[1]-b[0]*a[1]}if(Math.abs(ar)<.12)continue;let fog=1-Math.exp(-Math.max(0,distance)*(.00028+.0036*weather.rain)),emissive=(d[i+7]>.85&&d[i+6]<.48&&d[i+8]>.45)||(d[i+6]>.97&&d[i+7]>.85&&d[i+8]>.70),flood=illum.day<.99?deckIllumination(s,cx,cy,cz,illum.day)+facilityLight(unit,cx,cy,cz,illum.day):0,color=[0,1,2].map(k=>Math.round(Math.min(1,(emissive?Math.max(.72,light)*d[i+6+k]:d[i+6+k]*(light*(inPlant?1:illum.ambient[k])+flood*[1.03,.92,.74][k]))*(1-fog)+[.57,.68,.74][k]*illum.ambient[k]*fog)*255));if(geo.lights)color=[0,1,2].map(k=>Math.round(255*d[i+6+k]));
if(Math.abs(d[i+6]-115/255)+Math.abs(d[i+7]-83/255)+Math.abs(d[i+8]-33/255)<.002)color=illum.day<.5?[255,190,108]:[73,102,116];
if(cam===11){
 const n=V.norm([eye[0]-cx,eye[1]-cy,eye[2]-cz]),facing=Math.abs(n[0]*nx+n[1]*ny+n[2]*nz);
 const illumination=.42+.35*facing+.42*Math.abs(nx*.35-ny*.74+nz*.59);
 color=[0,1,2].map(k=>{
  const m=Math.exp(-Math.max(0,distance-6)*[.024,.012,.01][k]);
  return Math.round(Math.min(255,255*d[i+6+k]*illumination*m+[6,56,66][k]*(1-m)));
 });
}let sortDepth=distance;if(geo===deckBase&&Math.abs(ny)>.9&&Math.abs(d[i])<8.0&&d[i+2]<8.8&&d[i+2]>PSV.stern){if(Math.abs(d[i+1]-3)<.015)sortDepth+=4;else if(d[i+1]>3.27&&d[i+1]<3.32)sortDepth-=.40}faces.push({waterTest:cam!==11&&!!mat&&(geo===deckBase||geo.gear)&&d[i+1]<7,points,depths:clip.map(q=>1/q[2]),color,rain:geo.rain,onDeck:geo===deckBase&&Math.abs(ny)>.85&&d[i+1]>3.24&&d[i+1]<3.32&&d[i+2]<7.52,distance:sortDepth,fill:'rgb('+color.join(',')+')'})}}
const local=motion.point;
 const aboard=(geo,offset)=>mesh(geo,0,0,0,0,offset?M.mul(motion.matrix,offset):motion.matrix);
 if(cam===11||cam===0&&(weather.height>2||s.balance?.loss||s.rotation?.repair?.phase==="cycle")){
  if(!this.gear)this.gear=gearMeshes(b=>{b.gear=true;return b});
  placeGear(s,this.gear,aboard);
  if(cam===11){
   const patch=bottomPatch(this,s,eye);
   mesh(patch.geo,patch.x,-Offshore.tideAt(s),patch.z);
   mesh(anchorAssembly(s,anchorAge,motion,true),s.x,0,s.z);
   aboard(this.ship);aboard(propBubbles(s,time));
   if(!rasterFaces(this,g,W,H,faces)){
    faces.sort((a,b)=>b.distance-a.distance);
    for(const q of faces){g.fillStyle=q.fill;g.beginPath();for(const p of q.points)g.lineTo(...p);g.closePath();g.fill()}
   }
   return;
  }
 }
 const near=(x,z,r=12000)=>Math.hypot(x-s.x,z-s.z)<r;railTraffic(s,time,(i,x,z)=>mesh(this.bridges[i],x,0,z));for(let o of this.objects)if(near(o.x,o.z,o.range===2800?1600:o.range||12000))mesh(o.low&&(eye[1]>220||!near(o.x,o.z,1050))?o.low:o.geo,o.x,o.atlas?(Offshore.dockCycle(s)?.offset||0):0,o.z,0,null,o.facility);for(let [id,b] of Object.entries(craneBases))if(near(b[0],b[2])&&(!anim||id!==(craneKey(anim)==='port'&&s.berthId&&s.berthId!=='bport'?workingPier(s):craneKey(anim))))mesh(this.cranes[id],b[0],0,b[2]);for(let t of Offshore.nearbyTraffic(s,12000))mesh(near(t.x,t.z,550)?(this.fleet[t.kind]||this.fleet.support):this.farFleet,t.x,0,t.z,t.h);let t=Offshore.target(s);let mark=Offshore.workMarker(s);if(!s.trial&&!s.moored&&cam!==10&&mark&&Offshore.dist(s,mark)<2600)mesh(this.marker,mark.x,0,mark.z);let wake=cam===10&&eye[1]<4?null:wakeGeo(s,time);if(wake)mesh(wake,s.x,.12,s.z);aboard(deckBase);
 // Always composite the ship and quay already projected, even if a later
 // dynamic model fails. Let the frame handler report the original error.
 try{
 if(cam===10&&eye[1]<7){aboard(machinery());aboard(ccmDisplays(s));if(s.balance?.tons)aboard(floodedRooms(s));for(const z of doorFrames)aboard(pressureDoor(),leafPose(s,z))}if(exteriorGlazing(s,eye,cam))aboard(this.glazing);let lashKey=stowKey(s)+':'+(anim?.i??-1);if(this.lashKey!==lashKey){this.lashGeo=s.stowage?stowageGeo(s,anim):cargoLashings(s,anim?.i);this.lashKey=lashKey}aboard(this.lashGeo);if(cam===1||cam===6||cam===10&&eye[1]>walkLevels[3])aboard(bridgeInstruments(s,time,cam===6,true));aboard(accommodations(s,time,cam));if(!anim&&!s.mooringOp)for(let [x,z,a,ph,id] of crewCycle(time,s))aboard(deckPose(s,id,ph),M.pose(x,3.32,z,a));mesh(wildlifeGeo(s,time),s.x,0,s.z);const barrier=containmentGeo(s,time);if(barrier)mesh(barrier,s.x,0,s.z,s.h);let ropes=mooringGeo(s,time,local);if(ropes)mesh(shiftGeo(ropes,s.x,s.z),s.x,0,s.z);if(!s.stowage)for(let i=0;i<s.cargo.length;i++){
  if(anim?.i===i||s.cargo[i]!==1)continue;
  const [x,z]=this.pos[i];aboard(this.cargo[i],M.pose(x,3.3,z));
 }
 const waiting=waitingBag(s,anim);if(waiting)aboard(waiting);
 staging(this,s,anim,(g,p)=>mesh(g,...p));
 platformWalkers(s,time,(x,y,z,a,ph)=>mesh(this.crew[walkFrame(ph)],x,y,z,a));
 if(Offshore.dockCycle(s))aboard(dockTeam(s));
 if(s.rescue)mesh(survivalScene(s),s.x,0,s.z,s.h);else if(s.voyage?.index<3)aboard(launchScene(s,anim,time));if(!gateOpen(anim))aboard(this.gate);aboard(anim?.unit==='interno'&&anim.k!=='crew'?deckCraneAssembly(anim,time,s):this.deckArm);
if(s.hose||anim?.k==='hose')mesh(hoseScene(s,anim?.k==='hose'?anim:null,time,local),0,0,0);
if(anim&&anim.k!=='hose'&&anim.unit!=='interno'){let lift=lifting(s,anim,time,local,this.pos);mesh(anim.item?voyageCargo(anim.item):this.cargo[anim.i],...lift.pos,lift.heading);mesh(lift.geo,0,0,0)}let drops=cam===10&&eye[1]<4?null:squall(s,time,[eye[0]-s.x,eye[1],eye[2]-s.z],forward,right,up,graphicsConfig(this.quality,W).detail,weather);
const spray=cam===10&&eye[1]<4?null:waveSpray(s,oceanState(s,weather),cam,graphicsConfig(this.quality,W).detail);
if(cam===0||cam===3||s.anchor==='fundeado')mesh(anchorAssembly(s,anchorAge,motion,false),s.x,0,s.z);
if(illum.day<.99)mesh(lightSprites(s,eye,motion,time,illum.day,forward,right,up,H,true),s.x,0,s.z);
if(spray)aboard(spray);
if(drops)mesh(drops,s.x,0,s.z);
 }finally{
 if(!rasterFaces(this,g,W,H,faces)){faces.sort((a,b)=>b.distance-a.distance);for(let a of faces){g.fillStyle=a.fill;g.strokeStyle=a.fill;g.beginPath();g.moveTo(...a.points[0]);for(let j=1;j<a.points.length;j++)g.lineTo(...a.points[j]);g.closePath();g.fill()}}
 }
}
}

