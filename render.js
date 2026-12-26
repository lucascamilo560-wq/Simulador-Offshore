/* Original WebGL models and rendering. No external dependencies. */
'use strict';
const V={sub:(a,b)=>a.map((v,i)=>v-b[i]),add:(a,b)=>a.map((v,i)=>v+b[i]),mul:(a,s)=>a.map(v=>v*s),dot:(a,b)=>a.reduce((t,v,i)=>t+v*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>a.map(v=>v/(Math.hypot(...a)||1))};
let viewHalfTan=Math.tan(40*Math.PI/180);
const M={pose:(x=0,y=0,z=0,a=0)=>[Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,x,y,z,1],mul:(a,b)=>{let o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];return o},look:(e,t,vertical=[0,1,0])=>{let z=V.norm(V.sub(e,t)),x=V.norm(V.cross(vertical,z)),y=V.cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1]},persp:(a,n=.25,f=16000)=>{let q=1/viewHalfTan;return[-q/a,0,0,0,0,q,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]}};
const col=c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];
class Geo{constructor(){this.d=[]}tri(a,b,c,k){let n=V.norm(V.cross(V.sub(b,a),V.sub(c,a))),co=col(k);for(let p of[a,b,c])this.d.push(...p,...n,...co);return this}quad(a,b,c,d,k){return this.tri(a,b,c,k).tri(a,c,d,k)}box(x,y,z,w,h,d,k){let p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(a=>[x+a[0]*w/2,y+a[1]*h/2,z+a[2]*d/2]);for(let f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])this.quad(...f.map(i=>p[i]),k);return this}beam(a,b,r,k,n=7){let v=V.norm(V.sub(b,a)),u=V.norm(V.cross(v,Math.abs(v[1])>.9?[1,0,0]:[0,1,0])),w=V.cross(v,u),ring=(p,i)=>V.add(p,V.add(V.mul(u,Math.cos(i*Math.PI*2/n)*r),V.mul(w,Math.sin(i*Math.PI*2/n)*r)));for(let i=0;i<n;i++){let p=ring(a,i),q=ring(a,i+1),s=ring(b,i),t=ring(b,i+1);this.quad(p,s,t,q,k).tri(a,p,q,k).tri(b,t,s,k)}return this}cyl(x,y,z,r,h,k,n=12){return this.beam([x,y-h/2,z],[x,y+h/2,z],r,k,n)}ring(x,y,z,r,t,k){for(let i=0;i<20;i++){let a=i*Math.PI/10,b=(i+1)*Math.PI/10;this.beam([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],t,k,4)}return this}poly(p,y,k){for(let i=1;i<p.length-1;i++)this.tri([p[0][0],y,p[0][1]],[p[i+1][0],y,p[i+1][1]],[p[i][0],y,p[i][1]],k);return this}append(b,x=0,y=0,z=0){if(b.heads)copyHeads(this,b,M.pose(x,y,z));for(let i=0;i<b.d.length;i+=9)this.d.push(b.d[i]+x,b.d[i+1]+y,b.d[i+2]+z,...b.d.slice(i+3,i+9));return this}}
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
function platformWalkers(s,t,draw,job=null){
 if(Offshore.roughWeather(s))return;
 for(const u of Offshore.allUnits){
  if(Math.abs(s.x-u.x)>240||Math.abs(s.z-u.z)>240)continue;
  const y=workLevel(u.type==='fpso')+.04;
  for(const k of [-1,1])for(const j of [0,1]){
   const id=2+j+(k>0?2:0),a=(t*habits[id][0]+j*23+k*7+100)%76;
   const z=19-Math.abs(a-38);
   const x=u.x+k*(j?5.94:7.36);
   if(job&&liftAreas.has(job)){
    const dx=x-s.x,dz=u.z-s.z,C=Math.cos(s.h),B=Math.sin(s.h);
    if(liftAreas.get(job).unsafe(dx*C-dz*B,dx*B+dz*C,1))continue;
   }
   draw(x,y,u.z+z,a<38?0:Math.PI,t*habits[id][0]*Math.PI/habits[id][1]+j*2+k,id);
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
// Gate and link are evaluated in the same (unscaled) hook frame. The top of
// the link enters above the nose, then drops onto the saddle. Reverse on release.
function hookGate(open){
 const pivot=[.025,-.135,0],angle=-.64-open*.94;
 return [pivot,V.add(pivot,[.254*Math.cos(angle),.254*Math.sin(angle),0])];
}
function throatPath(f){
 const inward=ramp(f,0,.60),down=ramp(f,.60,1);
 return [.415-.292*inward-.033*down,-.214-.217*down-.163,0];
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
 // A tapered forging. Thick heel, rounded bowl, polished saddle and narrow nose.
 // Coordinates share the hook frame with the gate pivot and the master link.
 const spine=[
  [0,-.084,.059],[-.014,-.15,.062],[-.061,-.211,.067],
  [-.101,-.29,.072],[-.108,-.375,.075],[-.085,-.443,.076],
  [-.036,-.493,.075],[.023,-.516,.069],[.09,-.521,.062],
  [.151,-.506,.054],[.204,-.469,.048],[.236,-.412,.042],
  [.249,-.354,.035],[.248,-.322,.027],[.237,-.295,.014],[.231,-.289,.003]
 ];
 let last;
 for(let j=0;j<spine.length;j++){
  const [u,v,r]=spine[j],prev=spine[Math.max(0,j-1)],next=spine[Math.min(spine.length-1,j+1)];
  const a=Math.atan2(next[1]-prev[1],next[0]-prev[0]),row=[];
  for(let i=0;i<=16;i++){
   const t=i*Math.PI/8,m=r*Math.cos(t);
   const point=P(u-m*Math.sin(a),v+m*Math.cos(a),r*.85*Math.sin(t));
   const normal=V.norm([-Math.sin(a)*Math.cos(t),Math.cos(a)*Math.cos(t),Math.sin(t)/.85]);
   const worn=j>=6&&j<=11&&Math.cos(t)>.75;
   const color=col(worn?'#bfc3bc':j>=13?'#da9227':'#e9ab32');
   row.push([...point,...normal,...color]);
   if(i&&last)g.d.push(...last[i-1],...row[i-1],...row[i],...last[i-1],...row[i],...last[i]);
  }
  last=row;
 }
 for(const [v,r,color] of [[-.018,.123,'#373d40'],[-.056,.11,'#848780'],[-.09,.087,'#30363b']])
  beam([0,v,0],[0,v-.034,0],r,color,16);
 const [pivot,tip]=hookGate(open);
 // Side plates pivot about a fixed through-pin. Paired ears straddle the shank.
 for(const d of [-1,1]){
  const end=V.add(tip,[0,0,d*.018]);
  beam([pivot[0],pivot[1],d*.06],end,.014,'#c8d1ce',8);
  beam([pivot[0],pivot[1],d*.058],[pivot[0],pivot[1],d*.073],.033,'#9ca7a7',12);
  beam([pivot[0],pivot[1],d*.073],[pivot[0],pivot[1],d*.084],.017,'#434b50',6);
 }
 beam(V.add(tip,[0,0,-.024]),V.add(tip,[0,0,.024]),.015,'#626969');
 beam(pivot,tip,.012,'#8c999e');
 for(let j=0;j<24;j++){
  const spring=i=>[pivot[0]+.027*Math.cos(i),pivot[1]+.027*Math.sin(i),-.044+i*.0036];
  beam(spring(j),spring(j+1),.005,'#394343',5);
 }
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
// Anatomical facial surface. Build one VBO per identity, not one per step.
const heads=new Map();
function headModel(id,look){
 const key=id+'/'+look;
 if(heads.has(key))return heads.get(key);
 const {skin,hair,beard}=portrait(id,look);
 const g=new Geo(),tone=col(skin),stubble=col(hair);
 const weights=Array.from({length:4},(_,i)=>.07+.75*seed((id+1)*151+look*17+i*29)**2);
 weights[3]*=[3,1,.14,.16,.25,.52,.44,.13,4,1,1,.1,.18,.72,.3][id%15];
 const sum=weights.reduce((a,b)=>a+b);
 const points=new Float32Array(hmHeads[1].length),normals=new Float32Array(points.length);
 for(let j=0;j<4;j++)for(let i=0;i<points.length;i++)points[i]+=hmHeads[j+1][i]*weights[j]/sum*.0001;
 // Taper the cut edge of the source mesh into the shirt collar.
 for(let i=0;i<points.length;i+=3){
  const f=ramp(-points[i+1],.103,.142);
  points[i]*=1-.23*f;points[i+2]*=1-.21*f;
  if(points[i+1]<-.136)points[i+1]=-.136;
 }
 const faces=hmHeads[0],indices=[];
 for(let i=0;i<faces.length;i+=4){
  const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3,d=faces[i+3]*3;
  indices.push(a,b,c,a,c,d);
  const x=points[b]-points[d],y=points[b+1]-points[d+1],z=points[b+2]-points[d+2];
  const X=points[c]-points[a],Y=points[c+1]-points[a+1],Z=points[c+2]-points[a+2];
  for(const v of [a,b,c,d]){
   normals[v]+=y*Z-z*Y;normals[v+1]+=z*X-x*Z;normals[v+2]+=x*Y-y*X;
  }
 }
 const colors=new Float32Array(points.length);
 for(let i=0;i<points.length;i+=3){
  const x=Math.abs(points[i]),y=points[i+1],z=points[i+2];
  const len=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;
  for(let j=0;j<3;j++)normals[i+j]/=len;
  const lip=z>.089&&Math.hypot(x/.029,(y+.057)/.009)<1;
  const brow=z>.074&&x>.011&&x<.057&&Math.abs(y-.036+.11*x)<.0038;
  const moustache=(beard==='full'||beard==='stache')&&z>.093&&x<.031&&Math.abs(y+.044+x*.29)<.005;
  const chin=beard==='chin'&&y<-.072&&x<.021&&z>.06;
  const fuzz=beard==='full'&&y<-.076+Math.max(0,x-.026)*.98&&z>.006&&!(y>-.068&&x<.031);
  // Pigment and ambient occlusion are evaluated in bind space so they
  // stay attached to the cheekbones, eye sockets and jaw as the head turns.
  const patch=(u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));
  const front=Offshore.clamp((z-.038)*25,0,1);
  const flush=front*(patch(.047,-.025,.024,.019)+.78*patch(.004,-.022,.014,.012))+.58*ramp(x,.079,.098);
  const socket=front*patch(.032,.012,.025,.012);
  const beardArea=front*Offshore.clamp((-.04-y+.47*x)*29,0,1);
  const freckle=seed(i+id*57),age=weights[3]/sum;
  const shade=.955+.072*normals[i+1]-.19*socket-.12*ramp(y,.024,.064)
   -.19*ramp(-y,.083,.122)+.041*(freckle-.5)-.052*beardArea-.15*age*(freckle>.93);
  const edge=lip?Math.max(0,1-(x/.03)**4):0;
  const shadow=brow?.71:moustache||chin||fuzz?.63+.29*freckle:0;
  for(let j=0;j<3;j++){
   const value=tone[j]*shade*(1+flush*[.077,-.072,-.057][j])*(1-edge*[.023,.23,.16][j]);
   colors[i+j]=value*(1-shadow)+stubble[j]*(.8+.48*seed(i))*shadow;
  }
 }
 for(const i of indices)g.d.push(points[i],points[i+1],points[i+2],normals[i],normals[i+1],normals[i+2],colors[i],colors[i+1],colors[i+2]);
 for(const side of [-1,1]){
  const x=side*.03165;
  oval(g,x,.012,.076,.0142,.014,.014,'#e5dbcc',14,8);
  oval(g,x,.012,.0894,.006,.006,.0018,['#493526','#282420','#465045'][id%3],12,7);
  oval(g,x,.012,.091,.0031,.0031,.001,'#191512',10,6);
  oval(g,x-.0014,.014,.092,.001,.001,.0006,'#fff6db',6,4);
 }
 g.d=new Float32Array(g.d);
 if(heads.size>=30)heads.delete(heads.keys().next().value);
 heads.set(key,g);return g;
}
function headPart(g,id,look,F){
 const o=F(0,0,0),u=V.sub(F(1,0,0),o),v=V.sub(F(0,1,0),o),w=V.sub(F(0,0,1),o);
 (g.heads??=[]).push({shape:headModel(id,look),matrix:[...u,0,...v,0,...w,0,...o,1]});
}
function copyHeads(dst,src,m){
 for(const part of src.heads||[])(dst.heads??=[]).push({shape:part.shape,matrix:M.mul(m,part.matrix)});
}
// Each row specifies speed, stride, arm swing, lateral sway and preferred pause.
const habits=[
 [1.13,.69,.17,.019,'observe'],[1.31,.73,.19,.024,'radio'],[1.48,.79,.23,.017,'observe'],
 [1.24,.62,.17,.027,'stretch'],[1.43,.78,.24,.017,'observe'],[1.08,.59,.16,.034,'rest'],
 [1.28,.70,.19,.025,'radio'],[1.47,.68,.26,.019,'stretch'],[.99,.60,.15,.029,'rest'],
 [1.38,.74,.23,.016,'radio'],[1.21,.64,.20,.026,'stretch'],[1.45,.76,.27,.023,'observe'],
 [1.29,.60,.19,.017,'radio'],[1.04,.62,.16,.031,'rest'],[1.52,.72,.28,.022,'stretch']
];

function mariner(g,frame,id,station,t,reach=0,grip=null,look=id,eyes=false,mood=null){
 const deck=station==='deck',eat=station==='meal',cook=station==='cook',sit=eat||['pilot','command','rest'].includes(station);
 const work=deck||station==='engine'||station==='wash',officer=!deck&&id<4;
 const {height,width,style,beard,skin,hair}=portrait(id,look),depth=1+(width-1)*1.47;
 const anchor=sit?.54:0;
 const habit=habits[id%15],phase=Math.sin(t),pace=deck?(mood?.pace??(t!==0?1:0)):0;
 const still=mood?.rest||0,sign=id%2?-1:1;
 const drift=habit[3]*phase*pace+still*.038*sign;
 const P=(x,y,z)=>frame(x*width+drift*Offshore.clamp(y/.88,0,1),anchor+(y-anchor)*height,z*depth);
 const target=k=>{
  const [x,y,z]=typeof grip==='function'?grip(k):[grip[0]+k*.088,grip[1]-.03,grip[2]];
  return [x/width,anchor+(y-anchor)/height,z/depth];
 };
 const shirt=deck?(id%2?'#de581f':'#e36621'):cook||id===14?'#f7efdf':work?'#d8652b':officer?'#e9efef':['#286577','#8e5445','#344c73'][id%3];
 const navy='#203345',pants=work?shirt:navy,boot='#1d252a',tape='#d7e2cc',glove=work?'#323e45':skin;
 const n=deck&&grip?18:14,stride=phase*pace,breath=.005*Math.sin((mood?.clock??t)*.63+id);
 const gesture=mood?.gesture||habit[4];
 const squat=.046*reach,Y=(sit?.541:.898)-squat+.021*pace*Math.cos(2*t)+breath;
 const lean=.093*reach+(sit?.045:0)+.024*pace+.016*still,twist=.12*stride+.18*still*sign;
 const H=(x,y,z)=>P(x*Math.cos(twist)+z*Math.sin(twist),Y+y,z*Math.cos(twist)-x*Math.sin(twist)+lean*y*1.55);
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
 // Rounded cloth caps with continuous lighting at the shoulder seam.
 function clothCap([x,y,z],r,h,d,color){
  section(Array.from({length:10},(_,i)=>{
   const a=(i/9-.5)*Math.PI,f=Math.max(.002,Math.cos(a));
   return [x,y+Math.sin(a)*h,z,r*f,d*f];
  }),color,P,16);
 }
 const line=(a,b,w,c,F=H)=>g.beam(F(...a),F(...b),w,c,6);
 function sleeve(a,b,profile,c){
  const axis=V.norm(V.sub(b,a)),u=V.norm(V.cross(axis,Math.abs(axis[0])>.91?[0,0,1]:[1,0,0])),v=V.cross(axis,u);
  const f=(x,y,z)=>P(...V.add(interpolate(a,b,y),V.add(V.mul(u,x),V.mul(v,-z))));
  // The axial coordinate runs from joint to joint, the radius follows muscle and cuff.
  const rings=[],colors=[];
  for(let i=0;i<profile.length;i++){
   const [p,r,k]=profile[i],prev=profile[i-1];
   if(work&&prev&&!prev[2]&&p>.64&&p-prev[0]>.115){
    const a=prev[0]+(p-prev[0])*.42;
    rings.push([.004,a,.002,r+.009],[-.002,a+.055,-.002,r-.001]);
    colors.push(tint(c,1.035),tint(c,.78));
   }
   rings.push([0,p,0,r]);colors.push(k||c);
  }
  section(rings.map(([x,y,z,r])=>[x,y,z,r,r]),colors,f);
 }
 function joint(a,b,pole,len){
  const d=V.sub(b,a),u=V.norm(d),p=V.norm(V.sub(pole,V.mul(u,V.dot(pole,u))));
  return V.add(interpolate(a,b,.5),V.mul(p,Math.sqrt(Math.max(0,len*len-V.dot(d,d)*.25))));
 }
 // First person renders the working arms only, clear of the collar and helmet.
 if(!eyes){
  const w=.98+.018*(id%4);
  const dark=tint(shirt,.69),hem=tint(shirt,.84);
  section([[0,-.123,0,.12,.09],[0,-.07,0,.184,.127],[0,.015,0,.187,.126],[0,.08,0,.167,.116],
   [0,.118,0,.173,.119],[0,.129,.004,.184,.124],[0,.148,0,.174,.116],[.004,.164,-.003,.186,.124],
   [-.003,.183,0,.181,.119],[0,.228,0,.19,.127],[0,.29,0,.204*w,.13],[0,.298,0,.209*w,.132],
   [0,.352,0,.223*w,.133],[0,.361,0,.223*w,.131],[0,.397,0,.224*w,.121],[0,.43,0,.207*w,.11],[0,.461,0,.168,.087],[0,.481,0,.091,.077]],
   [pants,pants,pants,navy,dark,shirt,hem,shirt,hem,shirt,work?'#9caba9':shirt,work?tape:shirt,work?'#a3b2ae':shirt,shirt,shirt,shirt,shirt],H,22);
  section([[0,.436,0,.079,.073],[0,.51,0,.067,.069],[0,.566,.012,.063,.055]],skin,H);
  section([[0,.428,0,.119,.105],[0,.488,.005,.083,.082],[0,.495,.005,.079,.079]],tint(shirt,.71),H);
  for(const d of [-1,1]){
   line([d*.009,.12,.129],[d*.009,.332,.135],.003,hem);
   line([d*.009,.332,.135],[d*.009,.43,.112],.003,hem);
  }
  line([0,.12,.13],[0,.372,.135],.004,dark);
  line([0,.372,.135],[0,.424,.118],.004,dark);
  line([0,.406,.125],[.003,.385,.135],.005,'#98938a');
  if(work){
   line([-.157,.146,.065],[-.11,.148,.097],.007,'#a5a29b');
   line([.057,.232,.127],[.133,.232,.111],.013,'#eee9cf');
   line([.062,.232,.14],[.124,.232,.125],.005,navy);
   // Breast pockets with flaps, collar piping and clipped hand radio.
   for(const d of [-1,1]){
    for(const [a,b,za,zb,color] of [[.037,.09,.135,.123,hem],[.09,.149,.123,.093,shirt]]){
     const front=(x,y,z)=>H(d*x,y,z);
     g.quad(front(a,.193,za-.007),front(b,.193,zb-.007),front(b,.285,zb),front(a,.285,za),color);
     line([d*a,.281,za],[d*b,.281,zb],.004,dark);
     line([d*a,.262,za+.001],[d*b,.262,zb+.001],.002,tint(shirt,1.18));
    }
    line([d*.039,.287,.135],[d*.15,.287,.096],.006,hem);
    line([d*.147,.282,.096],[d*.147,.195,.087],.002,dark);
    line([d*.04,.195,.129],[d*.147,.195,.087],.003,hem);
    line([d*.088,.264,.125],[d*.088,.264,.131],.006,'#594438');
    line([d*.125,.355,-.112],[d*.128,.463,-.062],.017,tape);
    line([d*.038,.296,.133],[d*.04,.216,.12],.004,tint(shirt,.74));
    line([d*.053,.47,.076],[d*.015,.414,.129],.013,tint(shirt,.8));
   }
   line([-.111,.248,.119],[-.112,.316,.12],.031,navy);
   line([-.129,.31,.122],[-.135,.402,.129],.005,boot);
   line([-.113,.294,.151],[-.097,.294,.151],.004,'#5eafa4');
   for(let i=0;i<4;i++)line([-.123,.266+i*.005,.151],[-.098,.266+i*.005,.151],.0016,boot);
   for(let i=0;i<11;i++)line([0,.145+i*.02,.134],[.003,.148+i*.02,.135],.0019,'#8f7667');
  }
 }

 for(const k of [-1,1]){
  if(!eyes){
   const u=.1*k,f=Math.max(0,k*Math.cos(t)),step=.092*f*f*pace;
   const hip=[u,Y-.025,0],ankle=[u*1.19,.108+step,sit?.36:k*stride*habit[1]*.45-.018+k*still*.055];
   const knee=joint(hip,ankle,[.083*k,0,1],sit?.38:.388);
   sleeve(hip,knee,[[0,.105],[.25,.109],[.57,.092],[.85,.082],[.94,.089],[1,.08]],pants);
   clothCap(knee,.081,.085,.08,pants);
   sleeve(knee,ankle,[[0,.083],[.18,.09],[.47,.083,work?tape:pants],[.61,.078],[.77,.07],[.86,.078],[1,.063]],pants);
   const [x,y,z]=ankle;
   section([[x,y-.105,z+.053,.083,.154],[x,y-.075,z+.053,.084,.153],[x,y-.029,z+.05,.079,.141],[x,y+.008,z+.022,.072,.105],[x,y+.066,z,.068,.078],[x,y+.089,z,.058,.066]],[boot,'#34404a',boot,boot,boot],P);
   line([u*.55,.263,.13],[u*1.51,.263,.105],.009,tint(shirt,.67));
   line([u*.55,.213,.13],[u*1.51,.213,.105],.006,tint(shirt,.78));
   if(officer)line([u*.93,.467,.01],[u*1.95,.438,.008],.022,navy);
   if(work)line([u*1.28,.343,.112],[u*1.48,.456,.059],.018,tape);
  }
  const shoulder=[.205*k,Y+.391+.012*k*stride,lean*.62-twist*k*.192];
  const q=(phase+1)*.5,feed=eat&&k>0,stir=cook&&k>0;
  let hand=deck?[.244*k,Y-.156+.392*reach,.10+.365*reach-stride*k*habit[2]]:
   feed?[.069,Y+.328+q*.274,.498-q*.276]:
   stir?[.084+.08*Math.cos(t),Y+.388,.406+phase*.06]:
   [.173*k,Y+(sit?.304:work?.13:.028)+q*.05,sit?.432:work?.354:.263];
  if(!grip&&still>0){
   const end=gesture==='radio'&&k===sign?[.124*k,Y+.36,.205]:
    gesture==='observe'&&k===sign?[.103*k,Y+.679,.195]:
    gesture==='stretch'?[.06*k,Y+.21,.52]:
    gesture==='rest'?[.229*k,Y+.07,.103]:hand;
   hand=interpolate(hand,end,still);
  }
  if(grip)hand=target(k);
  const delta=V.sub(hand,shoulder);
  hand=V.add(shoulder,V.mul(delta,Math.min(1,.638/(Math.hypot(...delta)||1))));
  const elbow=joint(shoulder,hand,[.53*k,-1,-.8],.32);
  clothCap(shoulder,.089,.077,.092,shirt);
  sleeve(shoulder,elbow,[[0,.085],[.24,.086],[.43,.079,work?tape:shirt],[.58,.076],[.84,.067],[1,.063]],shirt);
  clothCap(elbow,.065,.064,.065,work?shirt:skin);
  sleeve(elbow,hand,[[0,.064],[.28,.069],[.63,.053,work?tape:skin],[.77,.049],[.87,.05,glove],[1,.038]],work?shirt:skin);
  ball(hand,.047,.065,.044,glove);
  ball([hand[0]-.039*k,hand[1]+.016,hand[2]+.014],.02,.039,.022,glove,P,6);
  for(let i=0;i<4;i++){
   const L=[.069,.078,.072,.057][i],x=hand[0]+k*(i-1.5)*.021;
   const bend=grip?.85:deck?.35:.16;
   const first=[x,hand[1]-.035,hand[2]+.019];
   const mid=[x,first[1]-L*(.62-bend*.42),first[2]+L*bend*.54];
   const last=[x-k*.008,mid[1]-L*.35,mid[2]+L*bend*.33];
   line(first,mid,.011,glove,P);line(mid,last,.010,tint(glove,.94),P);
  }
  if(feed)line(hand,[.02,hand[1]+.024,hand[2]+.094-.17*q],.011,'#c9d1cc',P);
  if(stir)line(hand,[hand[0],Y+.18,hand[2]+.1],.014,hair,P);
 }
 if(eyes)return;
 const nod=mood?.clock??t;
 const pitch=reach*.35+(sit?.13:0)+.026*Math.sin(nod+id)+still*(gesture==='observe'?-.19:.12);
 const glance=.09*Math.sin(.56*nod+id*2)+still*sign*.48;
 const F=(x,y,z)=>H(x*Math.cos(glance)+z*Math.sin(glance),.64+Math.cos(pitch)*y-Math.sin(pitch)*z,.038+Math.sin(pitch)*y+Math.cos(pitch)*(Math.cos(glance)*z-x*Math.sin(glance)));
 headPart(g,id,look,F);
 const helmet=deck||station==='engine',curls=style==='curl';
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
function deckWorker(g,base,heading,reach=0,walk=0,grip=null,id=1,look=id,eyes=false,mood=null){
 const c=Math.cos(heading),a=Math.sin(heading),P=(x,y,z)=>[base[0]+c*x+a*z,base[1]+y,base[2]-a*x+c*z];
 const d=grip&&V.sub(grip,base);
 mariner(g,P,id,'deck',walk,reach,d&&[c*d[0]-a*d[2],d[1],a*d[0]+c*d[2]],look,eyes,mood);
}
const poses=new Map();
function indoorCrew(id,station,phase,look=id,mood=null){
 const key=id+'-'+station+'-'+phase+'-'+look+(mood?'/'+mood.gesture+mood.rest+'/'+mood.pace+'/'+mood.clock:'');
 if(poses.has(key))return poses.get(key);
 const g=new Geo();mariner(g,(...p)=>p,id,station,phase*Math.PI/6,0,null,look,false,mood);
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
  if(deckTracks.get(s)?.get(id)?.returning&&!s.balance?.loss&&!Offshore.roughWeather(s))continue;
  function actor(x,z,a,base=0){
   const ph=((Math.floor(t*(k==='meal'?3:4))+id*5)%12+12)%12;
   const beat=(t+id*5.71)%(14+id%5);
   const rest=Math.round(5*(ramp(beat,0,1)-ramp(beat,2,3)))/5;
   const idle=rest&&['lookout','rest','engine','command','serve'].includes(k);
   const shape=indoorCrew(id,k,ph,crewLook(s,id),idle?{rest,pace:0,clock:ph*.52,gesture:k==='lookout'?'observe':k==='command'?'radio':habits[id][4]}:null);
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
// Track a change of station in ship coordinates. Reverse the painted escape
// route for a climb to the forecastle, using its real stair and deck heights.
function postPath(old,post){
 const path=[],side=post.side==='BB'?-1:1,upper=walkLevels[1]+.02,lower=walkLevels[0]+.02;
 const add=(x,z,y=lower)=>path.push({x,z,y});
 const end=post.bow?[side*1.02,31.12,upper]:[side*7.97,-47.09,lower];
 if(!old)return [{x:end[0],z:end[1],y:end[2]}];
 const wasBow=old.y>lower+.1;
 if(wasBow&&!post.bow){
  for(const [x,z,l] of escapeRoute(Math.sign(old.x)||side))add(x,z,walkLevels[l]+.02);
 }
 if(!wasBow&&post.bow){
  if(Math.abs(old.x)>7.6){add(old.x,6.31);add(2.8,6.31);add(2.8,1.98)}
  else{add(Math.sign(old.x)*.52,old.z);add(Math.sign(old.x)*.52,1.98)}
  for(const [x,z,l] of escapeRoute(side).reverse().slice(1))add(x,z,walkLevels[l]+.02);
 }
 if(!post.bow){
  if(!wasBow&&Math.abs(old.x)>7.6&&Math.sign(old.x)===side){add(...end);return path}
  if(!wasBow){
   if(Math.abs(old.x)>7.6)add(old.x,1.98);
   else{add(Math.sign(old.x)*.52,old.z);add(Math.sign(old.x)*.52,1.98)}
  }
  add(side*7.97,1.98);
 }
 add(...end);
 return path;
}
function postPose(t,s,post){
 const {id,bow,side,watchKind,position}=post,sign=side==='BB'?-1:1;
 const [speed,length]=habits[id],old=deckTracks.get(s)?.get(id);
 const key=post.place;
 let q=old;
 if(!q||Math.abs(t-q.t)>15){
  const start=postPath(null,post)[0];
  q={...start,t,phase:0,yaw:bow?0:Math.PI};
 }
 const path=q.post===key?q.path:postPath(old===q?q:null,post);
 const dt=Offshore.clamp(t-q.t,0,.35),goal=path[0];
 const dx=goal?goal.x-q.x:0,dz=goal?goal.z-q.z:0,dy=goal?goal.y-(q.y??3.32):0;
 const distance=Math.hypot(dx,dz,dy),step=Math.min(distance,speed*dt),f=step/(distance||1);
 if(step>=distance&&goal)path.shift();
 const beat=(t+position*5)%10;
 const radio=watchKind!=='bar'&&beat<2.7;
 const scan=Math.sin(t*.59+id);
 const facing=sign*((bow?watchKind==='bar'?.37:1.08:2.18)+scan*.34);
 const turn=Offshore.angle((distance>.02?Math.atan2(dx,dz):facing)-q.yaw);
 const yaw=q.yaw+Offshore.clamp(turn,-3*dt,3*dt);
 const row=holdDeck(s,id,q.x+dx*f,q.z+dz*f,yaw,q.phase+step*Math.PI/length,t);
 const y=(q.y??3.32)+dy*f;
 Object.assign(deckTracks.get(s).get(id),{post:key,path,y});
 const u=radio?beat:beat-3.5,rest=path.length?0:ramp(u,0,.5)-ramp(u,2,2.65);
 row.push({pace:step>.0001?1:0,rest:Math.round(rest*4)/4,clock:Math.floor(beat*2)/2,gesture:radio?'radio':'observe'},y);
 return row;
}
// Following the final lift, walk back along the centre aisle. An intervening
// lift can still take over from the exact last foot position.
function standDown(s){
 const tracks=deckTracks.get(s);
 if(!tracks||['landOld','take','give','collect','land','load','unload'].includes(Offshore.current(s)?.[3]))return;
 for(const [id,q] of tracks)if(q.rigger)q.returning=true;
}
function walkBack(s,t,id,q){
 const [speed,length]=habits[id],aisle=id%2?.52:-.52;
 const dx=aisle-q.x,dz=Math.abs(dx)>.01?0:2.1-q.z;
 const d=Math.hypot(dx,dz),step=Math.min(d,speed*Offshore.clamp(t-q.t,0,.35)),f=step/(d||1);
 const row=holdDeck(s,id,q.x+dx*f,q.z+dz*f,q.yaw+Offshore.clamp(Offshore.angle(Math.atan2(dx,dz)-q.yaw),-.2,.2),q.phase+step*Math.PI/length,t);
 if(d<.01)deckTracks.get(s).delete(id);
 else deckTracks.get(s).get(id).returning=true;
 row.push({pace:1,clock:0,rest:0,gesture:'rest'});
 return row;
}
function crewCycle(t,s){
 if(s.rescue||Offshore.dockCycle(s))return [];
 const people=Offshore.crewRoutine(s),tracks=deckTracks.get(s);
 const leaving=m=>tracks?.get(m.id)?.returning&&!s.balance?.loss&&!Offshore.roughWeather(s);
 return people.filter(m=>m.station==='deck'||m.station==='approach'||leaving(m)).map(m=>{
  const {id,position}=m;
  if(m.station==='approach')return postPose(t,s,m);
  if(leaving(m))return walkBack(s,t,id,tracks.get(id));
  if(tracks?.get(id)?.post)tracks.delete(id);
  const [speed,length,,,gesture]=habits[id],old=deckTracks.get(s)?.get(id);
  const x=position?.77:-.77,center=position?-12:-34,span=position?4.6:5.4;
  const duration=2*span/speed+.52,pause=3+id%4*.83,period=duration+pause;
  const clock=t+id*3.72,leg=Math.floor(clock/period),u=clock-leg*period;
  const dir=leg%2?-1:1;
  // Ease out of each stop and take a moment to look around before turning.
  const travel=Math.min(duration,u),accel=.52;
  const dist=travel<accel?travel**2/(2*accel):travel>duration-accel?
   duration-accel-(duration-travel)**2/(2*accel):travel-accel/2;
  const z=center+dir*(speed*dist-span);
  const yaw=(dir<0?Math.PI:0)+Math.PI*ramp(u,period-1.25,period);
  const dt=old?Offshore.clamp(t-old.t,0,.28):0;
  let row,pace=0;
  if(!old||Math.abs(old.t-t)>15)row=holdDeck(s,id,x,z,yaw,0,t);
  else{
   const dx=x-old.x,dz=Math.abs(old.x)>1.22?0:z-old.z;
   const d=Math.hypot(dx,dz),step=Math.min(d,speed*dt),f=step/(d||1);
   const turn=Offshore.angle((d>.012?Math.atan2(dx,dz):yaw)-old.yaw);
   pace=dt?Math.min(1,step/(speed*dt)):0;
   row=holdDeck(s,id,old.x+dx*f,old.z+dz*f,old.yaw+Offshore.clamp(turn,-4*dt,4*dt),old.phase+step*Math.PI/length,t);
  }
  const rest=(1-pace)*(ramp(u,duration,duration+.65)-ramp(u,period-2,period-1.25));
  row.push({pace:Math.round(pace*5)/5,rest:Math.round(rest*6)/6,clock:Math.floor(clock%10*2)/2,
   gesture:leg%3===0?'rest':leg%3===1?gesture:'observe'});
  return row;
 });
}
function deckPose(s,id,phase,mood){
 return indoorCrew(id,'deck',Math.round(phase*6/Math.PI)%12,crewLook(s,id),mood);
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
  p>.984?end+(craneRest-end)*smooth((p-.984)/.016):start+(end-start)*swing;
 const tip=tipAt(angle),source=tipAt(start),dest=tipAt(end);
 // Keep the bag on its support until the slings are taut. The tender and
 // its load share the same heave while in contact, including at release.
 const tenderY=1.62+tenderMotion(anim.k,p,time).y;
 const from=anim.load?tenderY:walkLevels[1]+.035,to=anim.load?walkLevels[1]+.035:tenderY;
 const high=walkLevels[1]+1.46;
 const bottom=p<.48?from+(high-from)*smooth((p-.32)/.16):high+(to-high)*smooth((p-.72)/.14);
 const point=p<.48?source:p>.72?dest:tip;
 const bag=[point[0],bottom,point[2]];
 const pick=ramp(p,.124,.18)-ramp(p,.955,.989);
 const latch=ramp(p,.16,.18)-ramp(p,.217,.239)+ramp(p,.916,.924)-ramp(p,.954,.968);
 const insertion=ramp(p,.182,.214)-ramp(p,.93,.952);
 const tension=ramp(p,.265,.32)-ramp(p,.86,.895);
 const hookY=bottom+1.58+.30*tension;
 const extension=smooth((p-.08)/.07)*(1-smooth((p-.955)/.029));
 const hook=[tip[0],restY+(hookY-restY)*extension,tip[2]];
 const [u,v]=throatPath(insertion);
 const link=[bag[0]-.55*(1-pick)-u*.40*pick,bottom+1.245+(.335+v*.40)*pick+.30*tension,bag[2]];
 return {tip,hook,bag,p,link,tension,latch,insertion,attached:insertion>.999};
}
function deckCraneAssembly(anim,time=0,s=null){
 const g=new Geo(),{tip,hook,bag,p,link,tension,latch}=deckCranePose(anim,time);
 g.beam(cranePivot,tip,.17,C.yellow,8);
 g.beam(tip,hook,.025,C.dark,8);const block=new Geo();drawHook(block,[0,0,0],.40,latch);g.append(poseGeo(block,...hook,Math.PI));
 if(!bag)return g;
 g.append(bagModel(!anim.load),...bag);
 for(const x of [-.48,.48])for(const z of [-.35,.35]){
  const a=[bag[0]+x,bag[1]+1.24,bag[2]+z];
  const mid=interpolate(a,link,.5);mid[2]+=.23*Math.sign(z)*(1-tension);
  riggingLine(g,[a,mid,V.add(link,[0,-.085,0])],.029,'#e38a36',6);
 }
 for(let i=0;i<12;i++){
  const u=k=>[link[0],link[1]-.0136+.0788*Math.cos(k*Math.PI/6),link[2]+.054*Math.sin(k*Math.PI/6)];
  g.beam(u(i),u(i+1),.0112,'#35a678',8);
 }
 const engage=anim.load?ramp(p,.896,.922)-ramp(p,.963,.999):ramp(p,.09,.157)-ramp(p,.218,.264);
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
  const a=[w*u,h,l*v],end=[link[0],link[1]-.209,.047*v];
  // Contact with the rim supports slack legs until the ring clears the top.
  const lift=ramp(tension,.31,.94);
  // Leave a clear throat. Gather the slack legs beside the link, on
  // the far side of the operator, before they fan out under tension.
  const rim=[side*(edge-.023),h+.058,side*Math.min(l*.86,.83)+v*(.12+.041*u)];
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
    b[2]+=side*bow*.36;
   }
   beam(prev,b,.024,metal);prev=b;
  }
  beam([a[0],h-.105,a[2]],a,.064,'#dbac4c');
  beam(end,interpolate(end,bend,.11),.042,silver);
 }
 // Elongated master link with a contrasting inspection band.
 for(let j=0;j<40;j++){
  const q=i=>[link[0],link[1]-.034+.197*Math.sin(i*Math.PI/20),link[2]+.135*Math.cos(i*Math.PI/20)];
  beam(q(j),q(j+1),.028,j>=18&&j<=20?'#ffd85b':green);
 }
}
function parkedSling(g,item,i,pos,a,side){
 const spec=tackleSpec(item,i,side);
 sling(g,spec,masterLink(spec),0,localFrame(pos,a));
}
function liftPose(s,anim,t,local,positions=cargoPositions,pathOnly=false){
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
 if(pathOnly)return {x,z,pos,heading,spec,land,unit};
 // The empty hook comes down beside the load, then goes up clear of the rim.
 const pick=ramp(p,.112,.174)-ramp(p,.910,.946);
 const tension=ramp(p,.255,.326)-ramp(p,.749,.824);
 const link=masterLink(spec,pick,tension),F=localFrame(pos,heading);
 const empty=1-ramp(p,.036,.139)+ramp(p,.946,1);
 const latch=ramp(p,.151,.18)-ramp(p,.215,.224)+ramp(p,.858,.868)-ramp(p,.907,.922);
 const insertion=ramp(p,.198,.214)-ramp(p,.873,.904);
 const [u,v]=throatPath(insertion),hookYaw=heading+(side<0?Math.PI:0);
 const hx=link[0]-side*.09,hy=link[1]+.594;
 const grip=ramp(p,.095,.13)-ramp(p,.946,.983);
 link[0]+=side*(u-.09)*grip;link[1]+=(v+.594)*grip;
 let hook=F(hx,hy+empty*9,0);
 if(anim.k==='references'&&p<.13){
  const base=craneBases[craneKey(anim)],dir=anim.side==='leste'?1:-1;
  const home=[base[0]+dir*36,base[1]+19,base[2]+(anim.crane==='vante'?9:-9)];
  const above=[hook[0],home[1],hook[2]];
  hook=interpolate(interpolate(home,above,ramp(p,0,.066)),hook,ramp(p,.066,.127));
 }
 const connected=insertion>=1-1e-8;
 const approach=ramp(p,.042,.137)-ramp(p,.214,.254)+ramp(p,.826,.857)-ramp(p,.938,1);
 const reach=ramp(p,.103,.163)-ramp(p,.215,.242)+ramp(p,.828,.857)-ramp(p,.936,.968);
 const present=p<.255||p>.824,aboard=anim.load?p>.5:p<.5;
 // Put the ring handler and latch operator on opposite sides of the hook.
 // Feet stay on the support while the wire takes up and the load clears it.
 const floor=localFrame(p<.5?from:to,heading);
 const alongside=pick*(1-ramp(p,.254,.337)+ramp(p,.74,.814));
 const worker=floor(side*(spec.edge+.48+.2*alongside+.19*(1-approach)),.016,-.398-1.48*(1-approach));
 const helper=floor(side*(spec.edge+.52+.17*alongside+.18*(1-approach)),.016,.435+1.48*(1-approach));
 const handle=interpolate(...hookGate(latch),.33);
 const latchGrip=localFrame(hook,hookYaw)(handle[0],handle[1],side*.096);
 const assist=ramp(p,.138,.171)-ramp(p,.225,.248)+ramp(p,.833,.858)-ramp(p,.901,.939);
 return {x,z,p,from,to,deck,land,high,pos,h:spec.h,hw:spec.w,hl:spec.l,heading,spec,F,link,hook,hookYaw,insertion,connected,worker,helper,latch,latchGrip,assist,reach,approach,aboard,present,tension,ring:F(...link)};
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
  const base=teamPosition(s,anim,q,local,true,0,foot);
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
 // Close profile of the throat through the gap between the two riggers.
 const detail=ramp(p,.134,.173)-ramp(p,.218,.245)+ramp(p,.823,.858)-ramp(p,.91,.95);
 const lens=localFrame(hook,q.hookYaw);
 return {eye:interpolate(interpolate(wide,eye,close),lens(.002,-.28,-.87*k),detail),
  look:interpolate(interpolate(focus,near,close),lens(.14,-.405,0),detail)};
}
// Model the footprint swept by the actual crane, in the ship's reference frame.
// Sample spacing and rotation are included in the buffer, even during a slew.
const liftAreas=new WeakMap();
function liftGuard(s,a,positions=cargoPositions){
 const local=localFrame([s.x,0,s.z],s.h),ghost={...a,start:0};
 const pose=p=>liftPose(s,ghost,p*LIFT_DURATION,local,positions||cargoPositions,true);
 const {x,z,spec,land,unit}=pose(0);
 const w=Math.max(spec.edge,(a.item?.w||0)/2),l=Math.max(spec.l,(a.item?.l||0)/2);
 const c=Math.cos(s.h),b=Math.sin(s.h);
 const inverse=([X,,Z])=>[(X-s.x)*c-(Z-s.z)*b,(X-s.x)*b+(Z-s.z)*c];
 const samples=[];
 let gap=0;
 for(let i=0;i<=100;i++){
  const {pos,heading}=pose(.445+.185*i/100),[u,v]=inverse(pos),h=heading-s.h;
  const prev=samples.at(-1);
  if(prev)gap=Math.max(gap,Math.hypot(u-prev.u,v-prev.v)+Math.hypot(w,l)*Math.abs(h-prev.h));
  samples.push({u,v,h,C:Math.cos(h),B:Math.sin(h)});
 }
 const margin=1.15+.55*gap;
 function unsafe(X,Z,extra=0){
  return samples.some(({u,v,C,B})=>{
   const dx=X-u,dz=Z-v;
   return Math.abs(dx*C-dz*B)<=w+margin+extra&&Math.abs(dx*B+dz*C)<=l+margin+extra;
  });
 }
 const turn=shoreYaw(unit,s),shore=localFrame(land,turn);
 // Keep the pair on the same clear side when a load crosses the central aisle.
 const lane=[];
 for(let delta=0;delta<=55&&!lane.length;delta+=.5)for(const k of [-1,1]){
  const v=z+k*delta;
  if(v>=-47&&v<=.25&&[-.5,.5].every(u=>!unsafe(u,v,.55)))lane.push(v);
 }
 const wait=[[-.5,lane[0]],[.5,lane[0]]];
 const ashore=[];
 for(const k of [-1,1]){
  let station;
  for(let r=0;r<12&&!station;r+=.5)for(const d of [spec.side,-spec.side]){
   const point=shore(d*(w+2.45),.016,k*(1.35+r));
   if(!unsafe(...inverse(point),.5)){station=point;break}
  }
  if(station)ashore.push(station);
 }
 // No clear muster point means no lift.
 const clear=lane.length>0&&ashore.length>=2;
 const distance=Math.max(3.4,...wait.map(([u,v])=>Math.hypot(x+spec.side*(w+.67)-u,z-v)+.6),
  ...ashore.slice(0,2).map(q=>Math.hypot(q[0]-land[0],q[2]-land[2])));
 const zone={unsafe,wait,ashore,clear,distance};
 liftAreas.set(a,zone);
 return zone;
}
function teamPosition(s,a,q,local,ship,i,foot){
 if(foot)return local(foot.x,3.316,foot.z);
 const zone=liftAreas.get(a)||liftGuard(s,a);
 const [x,z]=zone.wait[i];
 const safe=ship?local(x,3.316,z??0):zone.ashore[i]||q.land;
 if(!zone.clear||!q.present||ship!==q.aboard)return safe;
 const p=q.p;
 const near=p<.5?1-ramp(p,.224,.254):ramp(p,.826,.856);
 return interpolate(safe,i?q.helper:q.worker,near);
}
// Give the crew time to walk and the operator time to see the gate cycle. Time outside these intervals is unchanged.
function transitTime(a,dt){
 const zone=liftAreas.get(a);
 if(!zone?.clear&&!(a.unit==='interno'&&a.k!=='crew'))return dt;
 let t=a.elapsed;
 const walk=zone?.distance/1.14;
 const intervals=zone?[[.151,.198,1.32],[.198,.224,1.68],[.224,.254,walk],
  [.826,.856,walk],[.858,.919,2.85]]:[[.16,.239,2.6],[.895,.984,3.65]];
 for(const [first,last,seconds] of intervals){
  const start=first*LIFT_DURATION,end=last*LIFT_DURATION;
  if(t>=end||t+dt<=start)continue;
  if(t<start){dt-=start-t;t=start}
  const factor=Math.max(1,seconds/(end-start));
  const used=Math.min(dt,(end-t)*factor);
  t+=used/factor;dt-=used;
 }
 return t+dt-a.elapsed;
}

// Use the centre passage between bays, then step out to the sling.
// The next lift starts at the last position of each member of the watch.
function planRiggers(s,a,positions){
 if(a.unit==='interno'||a.k==='hose'||a.k==='crew')return;
 const [x,z]=a.landing?[a.landing.x,a.landing.z]:a.item?[a.item.x,a.item.z]:positions[a.i];
 const side=x>0?-1:1,spec=tackleSpec(a.item,a.i,side);
 const zone=liftGuard(s,a,positions);
 a.walkStart=a.elapsed||0;a.walkDelay=0;a.walkTime=0;
 a.routes=[0,1].map(i=>{
  const id=deckId(s,i),speed=habits[id][0],end=a.load&&zone.clear?zone.wait[i]:[x+side*(spec.edge+(i?.70:.67)),z+(i?1.915:-1.878)];
  const old=deckTracks.get(s)?.get(id),path=[];
  const add=(x,z)=>{
   const prev=path.at(-1),len=prev?Math.hypot(prev.x-x,prev.z-z):0;
   if(!prev||len>.001)path.push({x,z,total:(prev?.total||0)+len});
  };
  if(old&&!old.post){
   add(old.x,old.z);
   if(Math.abs(end[1]-old.z)>.65||Math.sign(old.x)!==Math.sign(end[0])){
    const aisle=i?.52:-.52;
    add(aisle,old.z);add(aisle,end[1]);
   }
  }
  add(...end);
  const length=path.at(-1).total;
  a.walkDelay=Math.max(a.walkDelay,length/speed+a.walkStart-Math.max(a.walkStart,.036*LIFT_DURATION));
  return {id,path,length,speed,yaw:old?.yaw};
 });
}
function rigFoot(a,i,t){
 const route=a.routes?.[i];
 if(!route||!route.length)return null;
 const d=Math.max(0,(t-a.start-a.walkStart+(a.walkTime||0))*route.speed);
 if(d>=route.length)return null;
 const j=route.path.findIndex(pt=>pt.total>d),b=route.path[j],p=route.path[j-1];
 const f=(d-p.total)/(b.total-p.total);
 const yaw=Math.atan2(b.x-p.x,b.z-p.z);
 return {x:p.x+(b.x-p.x)*f,z:p.z+(b.z-p.z)*f,yaw,walk:d*Math.PI/habits[route.id][1],remaining:route.length-d};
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
 workingBoom(geo,base,hook,shore,q.hookYaw,q.latch);
 sling(geo,spec,link,tension,q.F);
 if(!Offshore.roughWeather(s)){
  // Two distinct teams stay on their respective floors even at mid-lift.
  // Only the pair at the grounded end handles the ring and latch.
  for(const ship of [true,false]){
   const active=ship===aboard&&present;
   const turn=ship?s.h:shoreYaw(shore?'port':anim.unit,s);
   const d=spec.side;
   for(let i=0;i<2;i++){
    const id=ship?(anim.routes?.[i].id??deckId(s,i)):i+2;
    const k=i?-1:1;
    const foot=ship?rigFoot(anim,i,t):null;
    const amount=active&&!foot?(i?q.assist:reach):0;
    const goal=i?q.latchGrip:V.add(ring,[0,-.132,-.07]);
    const base=teamPosition(s,anim,q,local,ship,i,foot);
    const entering=p<.14||p>.8&&p<.86;
    const stride=active&&approach>0&&approach<1?Math.sin(Math.PI*approach):0;
    const stepSize=habits[id][1];
    const walk=foot?foot.walk:stride?Math.PI*approach*(p>.8&&p<.86||p>.214&&p<.255?liftAreas.get(anim).distance:1.48)/stepSize:0;
    const face=turn-d*Math.PI/2+d*k*(.47+.31*amount);
    const yaw=foot?turn+foot.yaw:face+Offshore.angle(turn+(entering===!!i?Math.PI:0)-face)*stride*(1-amount);
    if(ship){
     const dx=base[0]-q.deck[0],dz=base[2]-q.deck[2];
     holdDeck(s,id,q.x+dx*Math.cos(s.h)-dz*Math.sin(s.h),q.z+dx*Math.sin(s.h)+dz*Math.cos(s.h),yaw-s.h,walk,t);
     deckTracks.get(s).get(id).rigger=true;
    }
    const free=localFrame(base,yaw)(0,1.065,.36);
    deckWorker(geo,base,yaw,amount,walk,amount>.001?interpolate(free,goal,amount):null,id,ship?crewLook(s,id):id,ship&&!i&&anim.eyes,{pace:foot?1:stride,clock:t});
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
function shiftGeo(g,x,z){for(const h of g.heads||[]){h.matrix[12]-=x;h.matrix[14]-=z}for(let i=0;i<g.d.length;i+=9){g.d[i]-=x;g.d[i+2]-=z}return g}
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
function poseGeo(geo,x,y,z,a){let out=new Geo();if(geo.heads)copyHeads(out,geo,M.pose(x,y,z,a));let c=Math.cos(a),s=Math.sin(a);for(let i=0;i<geo.d.length;i+=9){let [u,v,w,nx,ny,nz,r,gg,b]=geo.d.slice(i,i+9);out.d.push(x+u*c+w*s,y+v,z-u*s+w*c,nx*c+nz*s,ny,-nx*s+nz*c,r,gg,b)}return out}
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
mesh(b){let g=this.g,buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(b.d),g.STATIC_DRAW);return{buf,count:b.d.length/9,heads:b.heads}}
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
 this.draw({buf:this.stream,count:geo.d.length/9,heads:geo.heads},pose);
}
att(p,n,stride,off){let g=this.g,l=g.getAttribLocation(p,n);if(l>=0){g.enableVertexAttribArray(l);g.vertexAttribPointer(l,3,g.FLOAT,false,stride,off)}}uni(p,k,v){let g=this.g,l=g.getUniformLocation(p,k);if(v.length===16)g.uniformMatrix4fv(l,false,v);else g.uniform3fv(l,v)}draw(o,m=M.pose()){let g=this.g;
 if(o.heads){
  const cache=this.facesGPU||(this.facesGPU=new Map());
  for(const {shape,matrix} of o.heads){
   if(!cache.has(shape)){
    if(cache.size>=32){const old=cache.keys().next().value;g.deleteBuffer(cache.get(old).buf);cache.delete(old)}
    cache.set(shape,this.mesh(shape));
   }
   this.draw(cache.get(shape),M.mul(m,matrix));
  }
 }
 g.bindBuffer(g.ARRAY_BUFFER,o.buf);this.att(this.p,'aP',36,0);this.att(this.p,'aN',36,12);this.att(this.p,'aC',36,24);m=m.slice();m[12]-=this.ox||0;m[14]-=this.oz||0;this.uni(this.p,'uM',m);g.drawArrays(g.TRIANGLES,0,o.count)}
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
 if(!anim&&!s.mooringOp)for(let [x,z,a,ph,id,mood,y=3.32] of crewCycle(t,s))this.drawPerson(deckPose(s,id,ph,mood),M.mul(motion.matrix,M.pose(x,y,z,a)));this.drawTransient(wildlifeGeo(s,t),M.pose(s.x,0,s.z));if(!s.stowage)for(let i=0;i<s.cargo.length;i++){
  if(anim?.i===i||s.cargo[i]!==1)continue;
  const [x,z]=this.pos[i];this.draw(this.cargo[i],M.mul(motion.matrix,M.pose(x,3.3,z)));
 }
 const waiting=waitingBag(s,anim);if(waiting)this.drawTransient(waiting,motion.matrix);
 staging(this,s,anim,(g,p)=>this.draw(g,M.pose(...p)));
 platformWalkers(s,t,(x,y,z,a,ph,id)=>this.drawPerson(deckPose(s,id,ph),M.pose(x,y,z,a)),anim);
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
const clipNear=cam===10?.067:.4;let deckBase=(cam===1||cam===6)?this.bridge:this.ship;function mesh(geo,x=0,y=0,z=0,ang=0,mat=null,unit=nearest){
 if(geo.heads)for(const part of geo.heads)mesh(part.shape,0,0,0,0,M.mul(mat||M.pose(x,y,z,ang),part.matrix),unit);
 let co=Math.cos(ang),si=Math.sin(ang),d=geo.d;for(let i=0;i<d.length;i+=27){if(cam!==11&&!mat&&d[i+1]+y<0&&d[i+10]+y<0&&d[i+19]+y<0)continue;let p=[],distance=0,cx=0,cy=0,cz=0;for(let j=0;j<3;j++){let k=i+j*9,xx=d[k]*co+d[k+2]*si+x,zz=-d[k]*si+d[k+2]*co+z,yy=d[k+1]+y;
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
 if(cam===10&&eye[1]<7){aboard(machinery());aboard(ccmDisplays(s));if(s.balance?.tons)aboard(floodedRooms(s));for(const z of doorFrames)aboard(pressureDoor(),leafPose(s,z))}if(exteriorGlazing(s,eye,cam))aboard(this.glazing);let lashKey=stowKey(s)+':'+(anim?.i??-1);if(this.lashKey!==lashKey){this.lashGeo=s.stowage?stowageGeo(s,anim):cargoLashings(s,anim?.i);this.lashKey=lashKey}aboard(this.lashGeo);if(cam===1||cam===6||cam===10&&eye[1]>walkLevels[3])aboard(bridgeInstruments(s,time,cam===6,true));aboard(accommodations(s,time,cam));if(!anim&&!s.mooringOp)for(let [x,z,a,ph,id,mood,y=3.32] of crewCycle(time,s))aboard(deckPose(s,id,ph,mood),M.pose(x,y,z,a));mesh(wildlifeGeo(s,time),s.x,0,s.z);const barrier=containmentGeo(s,time);if(barrier)mesh(barrier,s.x,0,s.z,s.h);let ropes=mooringGeo(s,time,local);if(ropes)mesh(shiftGeo(ropes,s.x,s.z),s.x,0,s.z);if(!s.stowage)for(let i=0;i<s.cargo.length;i++){
  if(anim?.i===i||s.cargo[i]!==1)continue;
  const [x,z]=this.pos[i];aboard(this.cargo[i],M.pose(x,3.3,z));
 }
 const waiting=waitingBag(s,anim);if(waiting)aboard(waiting);
 staging(this,s,anim,(g,p)=>mesh(g,...p));
 platformWalkers(s,time,(x,y,z,a,ph,id)=>mesh(deckPose(s,id,ph),x,y,z,a),anim);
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
// HM08 head geometry, CC0. Generated by tools/build-heads.py.
const hmHeads=[
[
1408,0,1,1407,4,2,3,5,1409,1408,2,7,7,2,4,8,10,7,8,11,1410,1409,7,10,13,10,11,14,1411,1410,10,13,16,13,14,17,1412,1411,13,16,19,16,17,20,1413,1412,16,19,22,19,20,23,1414,1413,19,22,25,22,23,26,1415,1414,22,25,
28,25,26,29,1416,1415,25,28,1487,28,29,1486,1537,1416,28,1487,37,34,35,38,1419,1418,34,37,1422,1421,43,46,46,43,42,45,1423,1422,46,49,49,46,45,48,1538,1423,49,1489,1489,49,48,1491,1425,1407,1,54,56,5,3,55,59,56,55,58,1426,1425,54,57,
62,59,58,61,1427,1426,57,60,101,62,61,100,1432,1427,60,102,68,65,64,67,1429,1428,63,66,71,68,67,70,1430,1429,66,69,74,71,70,73,1431,1430,69,72,1445,38,35,1450,1540,1491,48,1449,1449,48,45,1447,1447,1446,78,79,1539,1486,29,1443,1443,29,26,1441,
1441,26,23,1440,1440,23,20,1439,1439,20,17,1438,1438,17,14,1437,1458,11,8,1436,1456,4,5,1457,1457,5,56,1455,1436,8,4,1456,1434,59,62,1435,1455,56,59,1434,1437,1458,92,82,1453,65,68,1454,1454,68,71,1452,1452,71,74,1433,1451,1453,96,103,65,101,100,64,
1428,1432,102,63,1435,1451,103,95,108,103,96,104,104,96,97,105,105,97,98,106,106,98,99,107,118,113,109,114,115,110,111,116,116,111,112,117,114,109,110,115,124,118,114,120,120,114,115,121,121,115,116,122,122,116,117,123,130,124,120,126,119,125,129,123,
126,120,121,127,127,121,122,128,128,122,123,129,136,130,126,132,125,131,135,129,132,126,127,133,133,127,128,134,134,128,129,135,78,140,141,79,142,80,79,141,1494,1492,80,142,138,76,75,137,147,85,84,146,149,87,86,148,146,84,83,145,148,86,85,147,
145,83,82,144,154,92,91,153,155,93,94,156,153,91,89,151,152,90,93,155,156,94,95,157,151,89,90,152,108,157,95,103,82,92,154,144,113,118,166,165,118,124,167,166,124,130,168,167,130,136,169,168,180,174,175,181,177,171,174,180,178,172,170,176,
179,173,172,178,176,170,171,177,165,166,181,175,194,186,185,193,193,185,158,188,195,187,186,194,188,158,159,189,189,159,160,190,173,179,190,160,207,179,178,206,179,207,212,190,205,177,180,208,208,180,181,209,216,194,193,215,215,193,188,210,217,195,194,216,
210,188,189,211,204,176,177,205,1499,1497,195,217,211,189,190,212,206,178,176,204,166,167,209,181,167,168,221,209,168,169,220,221,225,207,206,224,224,206,204,222,222,204,205,223,228,221,220,227,233,208,228,235,229,222,223,230,208,209,221,228,232,225,224,231,
235,228,227,234,231,224,222,229,236,233,235,238,238,235,234,237,1640,242,241,1639,1639,241,239,1641,1641,239,240,1642,258,217,216,257,256,215,210,253,257,216,215,256,254,211,212,255,1501,1499,217,258,253,210,211,254,261,254,255,262,260,253,254,261,263,256,253,260,
225,255,212,207,225,232,262,255,1643,265,266,1644,1640,249,272,1644,1601,242,266,1610,1649,1643,271,854,863,952,951,861,294,1544,882,293,280,278,279,281,1504,280,281,1503,198,202,281,279,1503,281,202,1498,289,1480,882,290,291,201,200,290,200,199,289,290,1480,292,293,882,
1544,291,290,882,197,203,1479,283,199,198,279,289,274,298,299,275,336,337,318,319,300,305,306,301,298,303,304,299,307,302,301,306,305,310,311,306,303,308,309,304,312,307,306,311,310,315,316,311,308,313,314,309,317,312,311,316,333,360,359,285,286,333,334,320,
365,327,274,364,324,321,322,323,325,324,323,326,298,274,327,328,303,298,328,329,308,303,329,330,313,308,330,331,285,313,331,332,333,285,332,334,286,320,325,326,318,326,323,319,319,323,322,287,1464,1462,296,297,364,367,287,322,277,278,280,338,1504,282,339,1506,
282,284,340,339,358,286,326,318,1477,1557,1558,1478,315,341,342,316,343,317,316,342,320,344,347,325,344,320,334,354,330,351,352,331,327,348,349,328,346,324,325,347,328,349,350,329,365,366,348,327,331,352,353,332,345,321,324,346,354,334,332,353,329,350,351,330,
1482,343,342,1481,377,378,368,363,405,371,370,406,285,359,314,313,360,333,286,358,321,365,364,322,274,275,367,364,321,345,366,365,404,373,371,405,455,362,357,454,1752,1482,1481,1753,352,389,390,353,383,346,347,384,391,354,353,390,344,381,384,347,348,385,386,349,
349,386,387,350,381,344,354,391,392,366,345,382,350,387,388,351,366,392,385,348,351,388,389,352,382,345,346,383,395,392,382,393,393,382,383,394,398,395,393,396,396,393,394,397,395,386,385,392,383,384,381,394,381,391,397,394,397,391,390,389,396,397,389,388,
398,396,388,387,395,398,387,386,373,399,400,371,371,400,401,370,363,368,407,408,1754,1753,1481,1484,408,412,413,411,412,414,415,413,498,416,417,497,416,418,419,417,418,420,421,419,425,422,423,426,500,425,426,501,431,428,429,432,434,431,432,435,439,442,441,440,
446,445,444,437,424,412,408,407,414,412,424,427,498,414,427,499,418,416,430,433,420,418,433,436,369,361,403,402,502,503,442,439,437,444,443,438,404,405,440,441,356,355,456,450,1761,447,448,1762,1771,504,449,1763,1755,1548,1483,1756,1774,1750,410,1764,506,505,453,459,
457,451,452,458,507,506,459,462,460,457,458,461,508,507,462,465,463,460,461,464,509,508,465,468,466,463,464,467,1772,470,453,1763,459,453,470,471,462,459,471,472,465,462,472,473,468,465,473,474,1764,410,447,1761,451,457,456,409,450,456,457,460,460,463,454,450,
455,454,463,466,477,439,440,478,475,437,438,476,510,502,439,477,405,406,478,440,480,484,478,406,477,478,484,483,510,477,483,511,511,482,476,510,475,476,482,481,512,511,483,489,489,483,484,490,1746,1745,479,485,480,486,490,484,487,481,482,488,414,498,497,415,
428,500,501,429,416,498,499,430,438,443,503,502,1762,448,504,1771,458,452,505,506,461,458,506,507,464,461,507,508,467,464,508,509,476,438,502,510,481,518,519,475,488,482,511,512,518,481,487,517,470,515,514,471,471,514,522,472,1772,1770,515,470,518,535,536,519,
446,437,475,519,473,521,520,474,472,522,521,473,526,434,435,527,521,538,537,520,524,420,436,528,515,532,531,514,529,445,446,530,535,552,553,536,522,539,538,521,535,518,517,534,514,531,539,522,530,446,519,536,1770,1769,532,515,420,524,525,421,538,555,554,537,
531,548,556,539,539,556,555,538,552,535,534,551,1769,1760,549,532,546,529,530,547,541,524,528,545,524,541,542,525,532,549,548,531,570,553,552,569,547,530,536,553,543,526,527,544,564,547,553,570,560,543,544,561,555,572,571,554,548,565,573,556,556,573,572,555,
569,552,551,568,1760,1759,566,549,563,546,547,564,558,541,545,562,541,558,559,542,549,566,565,548,569,586,587,570,604,587,586,603,581,564,570,587,577,560,561,578,572,589,588,571,565,582,590,573,573,590,589,572,586,569,568,585,1759,1758,583,566,580,563,564,581,
575,558,562,579,558,575,576,559,670,676,693,687,566,583,582,565,592,575,579,596,575,592,593,576,653,659,676,670,583,600,599,582,603,620,621,604,598,581,587,604,659,653,636,642,594,577,578,595,589,606,605,588,642,636,619,625,582,599,607,590,590,607,606,589,
603,586,585,602,1758,1757,600,583,597,580,581,598,606,623,622,605,619,602,608,625,599,616,624,607,607,624,623,606,620,603,602,619,1757,1768,617,600,614,597,598,615,609,592,596,613,592,609,610,593,591,608,602,585,600,617,616,599,638,621,620,637,615,598,604,621,
585,568,574,591,611,594,595,612,632,615,621,638,568,551,557,574,628,611,612,629,623,640,639,622,551,534,540,557,616,633,641,624,624,641,640,623,637,620,619,636,1768,1767,634,617,631,614,615,632,626,609,613,630,609,626,627,610,534,517,523,540,617,634,633,616,
638,637,654,655,671,672,655,654,649,632,638,655,517,487,493,523,645,628,629,646,640,657,656,639,487,488,494,493,633,650,658,641,641,658,657,640,654,637,636,653,1767,1766,651,634,648,631,632,649,643,626,630,647,626,643,644,627,513,494,488,512,634,651,650,633,
657,674,673,656,512,489,495,513,650,667,675,658,658,675,674,657,671,654,653,670,1766,1765,668,651,665,648,649,666,660,643,647,664,643,660,661,644,489,490,496,495,651,668,667,650,688,689,672,671,666,649,655,672,492,496,490,486,662,645,646,663,677,660,664,681,
660,677,678,661,668,685,684,667,683,666,672,689,679,662,663,680,674,691,690,673,667,684,692,675,675,692,691,674,688,671,670,687,1765,1776,685,668,682,665,666,683,699,682,683,700,705,706,689,688,687,693,710,704,694,677,681,698,677,694,695,678,686,678,695,703,
700,683,689,706,696,679,680,697,691,708,707,690,684,701,709,692,692,709,708,691,688,687,704,705,1776,1775,702,685,702,701,684,685,1775,703,695,694,699,700,694,698,1642,240,250,1655,723,485,479,722,712,725,380,379,399,729,730,400,402,403,423,422,730,721,401,400,
726,727,746,744,741,876,877,740,749,745,748,750,751,749,750,752,753,751,752,754,755,753,754,756,757,755,756,758,759,757,758,760,763,761,762,764,765,763,764,766,767,765,766,768,769,767,768,770,771,769,770,772,740,877,878,739,971,780,779,970,780,784,783,779,
784,788,787,783,788,793,791,787,796,798,799,792,792,1018,790,795,769,771,777,776,767,769,776,775,783,787,789,785,742,875,876,741,249,1640,1639,248,745,749,764,762,749,751,766,764,751,753,768,766,753,755,770,768,755,757,772,770,757,759,773,772,750,800,801,752,
758,804,805,760,756,803,804,758,754,802,803,756,752,801,802,754,800,806,807,801,804,810,811,805,801,807,808,802,802,808,809,803,803,809,810,804,806,812,813,807,810,816,817,811,807,813,814,808,808,814,815,809,809,815,816,810,812,818,819,813,816,822,823,817,
813,819,820,814,814,820,821,815,815,821,822,816,818,824,825,819,822,828,829,823,819,825,826,820,820,826,827,821,821,827,828,822,824,830,831,825,828,834,835,829,825,831,832,826,826,832,833,827,827,833,834,828,999,836,837,1000,1013,840,841,998,1000,837,838,1012,
1012,838,839,1011,1011,839,840,1013,949,845,1781,1030,1030,1781,1780,1002,947,1777,844,948,988,1779,846,945,948,844,845,949,945,846,847,946,1645,1646,850,851,1646,1647,853,850,956,958,959,968,1656,1645,851,1508,917,924,925,918,1647,1649,854,853,860,955,952,863,958,956,955,860,
925,926,919,918,1650,1651,878,877,750,748,868,800,806,800,868,869,812,806,869,870,818,812,870,871,824,818,871,872,830,824,872,873,219,213,884,885,1493,87,149,1495,138,137,886,183,1509,887,150,1495,1509,187,195,1497,888,183,886,889,884,213,888,889,144,154,173,160,
147,146,158,185,108,104,109,113,149,148,186,187,155,156,175,174,105,106,111,110,151,152,171,170,145,144,160,159,104,105,110,109,148,147,185,186,156,157,165,175,152,155,174,171,154,153,172,173,113,165,157,108,146,145,159,158,153,151,170,172,106,107,112,111,
739,878,895,894,1651,1652,895,878,787,791,794,789,727,726,902,901,897,899,905,904,903,896,904,905,874,905,899,900,874,743,903,905,782,786,907,906,799,1019,1018,792,793,788,1019,799,796,792,795,797,906,907,908,909,975,974,896,903,975,976,782,906,898,737,876,875,
1015,910,774,1014,775,776,912,911,980,982,761,774,978,977,748,745,981,980,774,910,978,979,739,894,982,979,762,761,973,868,748,977,944,843,1779,988,856,848,843,944,1507,1508,851,842,1002,1780,1778,950,946,847,1777,947,894,895,852,849,940,1787,1784,941,983,869,868,973,
1693,1694,915,1004,1956,1024,1009,1955,1957,921,1024,1956,1690,1691,873,872,1689,1690,872,871,1688,1689,871,870,1695,1688,870,869,1020,830,873,1023,925,932,933,926,1008,1007,936,929,924,931,932,925,927,934,935,928,985,986,931,924,926,933,934,927,1801,987,938,1794,1797,940,941,1796,
1798,939,940,1797,1802,1003,943,1799,1794,938,939,1798,1796,941,942,1800,1784,948,949,1783,1790,988,945,1785,1787,947,948,1784,1788,946,947,1787,1791,1002,950,1789,1785,945,946,1788,1010,865,864,1005,953,866,951,952,248,246,961,957,954,273,272,249,954,249,248,957,1033,1031,861,951,
926,927,920,919,927,928,921,920,1654,252,251,1653,961,246,247,962,1655,250,252,1654,1961,954,957,1958,1961,1962,273,954,921,928,1029,1024,969,966,956,968,966,967,955,956,1958,957,961,1959,746,971,970,744,1024,1029,1008,1009,906,909,974,975,903,743,976,975,741,740,982,980,
894,738,977,978,742,741,980,981,745,762,979,978,740,739,979,982,867,973,977,738,914,983,973,867,1687,1695,869,983,923,930,986,985,1795,937,987,1801,1786,944,988,1790,966,991,990,967,966,969,992,991,1009,1008,929,922,967,990,993,953,1966,995,996,1964,1025,1012,1011,1032,
864,862,1006,1005,1968,1969,916,984,1022,866,997,1035,230,223,233,236,995,965,964,996,1029,1028,1007,1008,866,953,993,997,1034,1000,1012,1025,1792,1030,1002,1791,967,953,952,955,1001,994,865,1010,1021,1013,998,1026,1020,999,1000,1034,1803,1027,1003,1802,836,999,1004,915,1032,1011,1013,1021,
1022,1010,1005,1033,1959,1965,997,993,205,208,233,223,370,401,479,1745,722,479,401,721,1746,485,491,1747,485,723,724,491,897,904,727,901,904,896,746,727,971,746,896,974,974,909,780,971,784,780,909,908,779,783,785,781,970,779,781,972,972,778,744,970,778,747,726,744,
902,726,747,732,1542,1717,892,1657,1705,900,899,1704,1704,899,897,1703,1703,897,901,1702,1702,901,902,1701,282,283,1479,284,1017,1015,1014,1016,761,763,1014,774,763,765,1016,1014,907,786,790,1018,908,907,1018,1019,788,784,908,1019,1017,1016,775,911,765,767,775,1016,930,923,858,859,
1793,857,937,1795,987,1790,1785,938,965,995,226,963,963,226,962,247,999,1020,1023,1004,1005,1006,1031,1033,832,1025,1032,833,1010,1022,1035,1001,928,935,1028,1029,831,1034,1025,832,1783,949,1030,1792,834,1021,1026,835,830,1020,1034,831,1800,942,1027,1803,833,1032,1021,834,866,1022,1033,951,
1966,1001,1035,1970,1970,1035,997,1965,2182,1036,1037,2181,2184,15,18,2183,2185,12,15,2184,2186,9,12,2185,2187,6,9,2186,2188,54,1,2181,2190,72,69,2189,2193,1061,1057,2192,2189,69,66,2194,2207,1490,53,2191,2194,66,63,2192,2197,47,50,2196,2193,102,60,2198,2199,44,47,2197,
2198,60,57,2200,2200,57,54,2188,2203,33,36,2202,2208,1488,30,2195,2205,24,27,2204,2182,0,6,2187,2206,21,24,2205,2183,18,21,2206,1076,1050,1051,1077,1073,1047,1048,1074,1068,1042,1043,1069,1062,1036,1038,1064,1082,1056,1055,1081,1077,1051,1052,1078,1069,1043,1044,1070,1064,1038,1039,1065,
1061,1087,1083,1057,1087,1061,1056,1082,1514,1512,1053,1079,1070,1044,1045,1071,1065,1039,1040,1066,1084,1058,1057,1083,1513,1511,1046,1072,1066,1040,1041,1067,1085,1059,1058,1084,1080,1054,1037,1063,1067,1041,1042,1068,1036,1062,1063,1037,1086,1060,1059,1085,1081,1055,1054,1080,1107,1081,1080,1106,1102,1076,1077,1103,
1099,1073,1074,1100,1094,1068,1069,1095,1088,1062,1064,1090,1108,1082,1081,1107,1103,1077,1078,1104,1095,1069,1070,1096,1090,1064,1065,1091,1087,1113,1109,1083,1113,1087,1082,1108,1516,1514,1079,1105,1096,1070,1071,1097,1091,1065,1066,1092,1110,1084,1083,1109,1515,1513,1072,1098,1092,1066,1067,1093,1111,1085,1084,1110,
1106,1080,1063,1089,1093,1067,1068,1094,1062,1088,1089,1063,1112,1086,1085,1111,1137,1111,1110,1136,1132,1106,1089,1115,1119,1093,1094,1120,1088,1114,1115,1089,1138,1112,1111,1137,1133,1107,1106,1132,1128,1102,1103,1129,1125,1099,1100,1126,1120,1094,1095,1121,1114,1088,1090,1116,1134,1108,1107,1133,1129,1103,1104,1130,
1121,1095,1096,1122,1116,1090,1091,1117,1113,1139,1135,1109,1139,1113,1108,1134,1518,1516,1105,1131,1122,1096,1097,1123,1117,1091,1092,1118,1136,1110,1109,1135,1517,1515,1098,1124,1118,1092,1093,1119,1140,1114,1116,1142,1160,1134,1133,1159,1155,1129,1130,1156,1147,1121,1122,1148,1142,1116,1117,1143,1139,1165,1161,1135,
1165,1139,1134,1160,1520,1518,1131,1157,1148,1122,1123,1149,1143,1117,1118,1144,1162,1136,1135,1161,1519,1517,1124,1150,1144,1118,1119,1145,1163,1137,1136,1162,1158,1132,1115,1141,1145,1119,1120,1146,1114,1140,1141,1115,1164,1138,1137,1163,1159,1133,1132,1158,1154,1128,1129,1155,1151,1125,1126,1152,1146,1120,1121,1147,
1140,1166,1167,1141,1190,1164,1163,1189,1185,1159,1158,1184,1180,1154,1155,1181,1177,1151,1152,1178,1172,1146,1147,1173,1166,1140,1142,1168,1186,1160,1159,1185,1181,1155,1156,1182,1173,1147,1148,1174,1168,1142,1143,1169,1165,1191,1187,1161,1191,1165,1160,1186,1522,1520,1157,1183,1174,1148,1149,1175,1169,1143,1144,1170,
1188,1162,1161,1187,1521,1519,1150,1176,1170,1144,1145,1171,1189,1163,1162,1188,1184,1158,1141,1167,1171,1145,1146,1172,1196,1170,1171,1197,1171,1172,1209,1197,1172,1173,1198,1209,1174,1175,1206,1199,1216,1190,1189,1215,1521,1176,1201,1523,1177,1178,1203,1202,1180,1181,1200,1205,1192,1166,1168,1194,1181,1182,1207,1200,
1184,1211,1210,1185,1198,1173,1174,1199,1189,1188,1193,1215,1191,1217,1213,1187,1188,1187,1213,1193,1524,1522,1183,1208,1191,1186,1195,1217,1186,1185,1210,1195,1184,1167,1214,1211,1192,1214,1167,1166,1168,1169,1212,1194,1169,1170,1196,1212,1176,1177,1202,1201,1151,1177,1176,1150,1125,1151,1150,1124,1124,1098,1099,1125,
1196,1222,1238,1212,1217,1243,1239,1213,1195,1221,1243,1217,1524,1526,1233,1207,1200,1226,1231,1205,1211,1237,1236,1210,1206,1232,1225,1199,1194,1220,1218,1192,1210,1236,1221,1195,1523,1525,1232,1206,1197,1223,1222,1196,1212,1238,1220,1194,1214,1240,1237,1211,1193,1219,1241,1215,1203,1229,1228,1202,1209,1235,1223,1197,
1215,1241,1242,1216,1213,1239,1219,1193,1207,1233,1226,1200,1198,1224,1235,1209,1192,1218,1240,1214,1202,1228,1227,1201,1199,1225,1224,1198,1525,1527,1258,1232,1223,1249,1248,1222,1237,1263,1262,1236,1241,1267,1268,1242,1219,1245,1267,1241,1229,1255,1254,1228,1235,1261,1249,1223,1218,1244,1266,1240,1239,1265,1245,1219,
1233,1259,1252,1226,1224,1250,1261,1235,1243,1269,1265,1239,1221,1247,1269,1243,1228,1254,1253,1227,1225,1251,1250,1224,1238,1264,1246,1220,1236,1262,1247,1221,1526,1528,1259,1233,1226,1252,1257,1231,1232,1258,1251,1225,1220,1246,1244,1218,1222,1248,1264,1238,1240,1266,1263,1237,1245,1271,1293,1267,1255,1281,1280,1254,
1261,1287,1275,1249,1244,1270,1292,1266,1265,1291,1271,1245,1259,1285,1278,1252,1250,1276,1287,1261,1269,1295,1291,1265,1247,1273,1295,1269,1254,1280,1279,1253,1251,1277,1276,1250,1264,1290,1272,1246,1262,1288,1273,1247,1528,1530,1285,1259,1252,1278,1283,1257,1258,1284,1277,1251,1246,1272,1270,1244,1248,1274,1290,1264,
1266,1292,1289,1263,1527,1529,1284,1258,1249,1275,1274,1248,1263,1289,1288,1262,1267,1293,1294,1268,1718,1332,1331,1296,1315,1312,1300,1327,1323,1304,1724,1533,1723,1532,1531,1722,1328,1299,1298,1329,1532,1723,1306,1321,1299,1328,1333,1719,1296,1331,1330,1297,1305,1322,1319,1308,1722,1531,1324,1303,1727,1536,1534,1725,
1302,1325,1317,1310,1304,1323,1322,1305,1719,1333,1326,1301,1310,1317,1318,1309,1335,1721,1303,1324,1313,1314,1325,1302,1312,1315,1332,1718,1536,1727,1308,1319,1721,1335,1334,1720,1314,1313,1301,1326,1309,1318,1535,1726,1316,1311,1307,1320,1327,1300,1720,1334,1533,1724,1311,1316,1297,1330,1329,1298,1726,1535,1320,1307,
1536,1270,1272,1534,1284,1327,1334,1277,1333,1278,1285,1326,1288,1323,1533,1273,1534,1272,1290,1321,1530,1314,1326,1285,1335,1276,1277,1334,1328,1283,1278,1333,1273,1533,1316,1295,1295,1316,1320,1291,1315,1529,1279,1332,1276,1335,1324,1287,1332,1279,1280,1331,1535,1271,1291,1320,1270,1536,1319,1292,1283,1328,1329,1282,
1531,1275,1287,1324,1331,1280,1281,1330,1318,1293,1271,1535,218,259,885,884,1648,852,895,1652,849,913,738,894,196,218,884,889,889,886,887,196,886,137,150,887,88,150,137,75,1450,35,32,1442,31,32,35,34,1417,31,34,1418,2203,1047,1046,2195,1047,1073,1072,1046,1073,1099,1098,1072,
1341,817,823,1340,1336,1026,998,1337,1342,811,817,1341,1026,1336,1338,835,1343,805,811,1342,1345,759,760,1344,1339,829,835,1338,1344,760,805,1343,1340,823,829,1339,1346,1347,911,912,1347,1348,1017,911,1348,1349,1015,1017,1349,1350,910,1015,1351,1350,782,976,1351,1352,742,981,1353,1352,743,874,
1353,1354,898,875,1707,1354,900,1705,294,293,1462,1464,1463,1462,293,292,1357,1356,729,399,1748,1357,399,373,1359,1358,404,441,1360,1359,441,442,1361,1360,442,503,1361,1362,429,501,1363,1362,443,444,1364,1363,444,445,1365,1364,445,529,1365,1366,544,527,1367,1366,546,563,1368,1367,563,580,
1368,1369,595,578,1369,1370,612,595,1371,1370,614,631,1372,1371,631,648,1372,1373,663,646,1373,1374,680,663,1374,1375,697,680,1376,1375,699,698,1376,1377,679,696,1377,1378,662,679,1379,1378,664,647,1379,1380,628,645,1381,1380,630,613,1382,1381,613,596,1382,1383,577,594,1383,1384,560,577,
1385,1384,562,545,1386,1385,545,528,1386,1387,434,526,1388,1387,436,433,1389,1388,433,430,1390,1389,430,499,1390,1391,425,500,1392,1391,427,424,1392,1393,402,422,1749,1394,379,369,1394,1395,712,379,277,1460,1463,292,277,338,1467,1460,797,795,1347,1346,795,790,1348,1347,790,786,1349,1348,
786,782,1350,1349,981,910,1350,1351,976,743,1352,1351,875,742,1352,1353,874,900,1354,1353,276,335,367,275,1541,1467,338,1506,1541,1506,339,1465,380,725,1356,1357,361,380,1357,1748,423,403,1358,1359,426,423,1359,1360,501,426,1360,1361,503,443,1362,1361,432,429,1362,1363,435,432,1363,1364,
527,435,1364,1365,529,546,1366,1365,561,544,1366,1367,578,561,1367,1368,580,597,1369,1368,597,614,1370,1369,629,612,1370,1371,646,629,1371,1372,648,665,1373,1372,665,682,1374,1373,682,699,1375,1374,696,697,1375,1376,698,681,1377,1376,681,664,1378,1377,645,662,1378,1379,647,630,1380,1379,
611,628,1380,1381,594,611,1381,1382,596,579,1383,1382,579,562,1384,1383,543,560,1384,1385,526,543,1385,1386,528,436,1387,1386,431,434,1387,1388,428,431,1388,1389,500,428,1389,1390,499,427,1391,1390,422,425,1391,1392,424,407,1393,1392,368,378,1394,1749,378,711,1395,1394,1466,1465,339,340,
1674,1673,1397,1396,1673,1672,1398,1397,1672,1671,1399,1398,1670,1669,1401,1400,1669,879,1402,1401,879,1728,1403,1402,1728,1675,1404,1403,1675,1729,1405,1404,1729,1730,1406,1405,2,1408,1407,3,6,0,1408,1409,9,6,1409,1410,12,9,1410,1411,15,12,1411,1412,18,15,1412,1413,21,18,1413,1414,
24,21,1414,1415,27,24,1415,1416,1488,27,1416,1537,36,33,1418,1419,47,44,1421,1422,50,47,1422,1423,1490,50,1423,1538,55,3,1407,1425,58,55,1425,1426,61,58,1426,1427,100,61,1427,1432,67,64,1428,1429,70,67,1429,1430,73,70,1430,1431,64,100,1432,1428,30,1417,1418,33,
90,1457,1455,93,83,1438,1437,82,80,1449,1447,79,76,1445,1450,75,92,1458,1436,91,97,1454,1452,98,98,1452,1433,99,14,11,1458,1437,85,1440,1439,84,62,101,1451,1435,86,1441,1440,85,75,1450,1442,88,1493,1539,1443,87,96,1453,1454,97,91,1436,1456,89,89,1456,1457,90,
101,65,1453,1451,94,1434,1435,95,84,1439,1438,83,45,42,1446,1447,93,1455,1434,94,1492,1540,1449,80,87,1443,1441,86,31,1487,1486,32,1461,1466,340,284,1479,1549,1461,284,1470,1469,1468,1471,1510,182,214,1500,163,1472,1474,162,1496,890,182,1510,163,162,199,200,337,336,1465,1466,
164,1473,1472,163,164,163,200,201,1471,1468,890,1496,337,288,358,318,1713,1716,1658,1619,1405,1406,244,245,1404,1405,245,243,1403,1404,243,713,713,714,1402,1403,314,359,1483,1548,1545,1483,359,360,1546,1547,358,288,309,314,341,315,304,309,315,310,299,304,310,305,305,300,275,299,
275,300,295,276,292,1480,278,277,377,376,711,378,300,301,296,295,297,296,301,302,1417,1537,1487,31,1424,1538,1489,52,52,1489,1491,51,1448,51,1491,1540,1442,32,1486,1539,143,81,1492,1494,218,196,1497,1499,259,218,1499,1501,282,1504,1503,283,283,1503,1498,197,714,715,1401,1402,
203,1556,1549,1479,280,1504,1506,338,1648,1656,1508,852,88,1493,1495,150,187,1509,1495,149,887,1509,1497,196,1659,1470,1471,1713,849,852,1508,1507,142,141,1619,1658,2196,50,1490,2207,2204,27,1488,2208,1078,1052,1512,1514,1071,1045,1511,1513,1104,1078,1514,1516,1097,1071,1513,1515,1130,1104,1516,1518,
1123,1097,1515,1517,1156,1130,1518,1520,1149,1123,1517,1519,1182,1156,1520,1522,1175,1149,1519,1521,1175,1521,1523,1206,1207,1182,1522,1524,1208,1234,1526,1524,1201,1227,1525,1523,1227,1253,1527,1525,1234,1260,1528,1526,1260,1286,1530,1528,1253,1279,1529,1527,1317,1294,1293,1318,1323,1288,1289,1322,1532,1274,1275,1531,
1529,1315,1327,1284,1330,1281,1282,1329,1325,1286,1294,1317,1314,1530,1286,1325,715,716,1400,1401,30,1488,1537,1417,53,1490,1538,1424,88,1442,1539,1493,81,1448,1540,1492,731,733,724,723,1629,1659,1713,1619,1505,336,319,287,1480,289,279,278,287,367,335,1505,1484,341,314,1548,1598,1739,1674,1396,
1546,288,1461,1549,341,1484,1481,342,723,722,728,731,1549,1556,1485,1546,734,728,722,721,721,730,881,734,880,881,730,729,295,296,1462,1463,276,295,1463,1460,1460,1467,335,276,1505,335,1467,1541,1541,1465,336,1505,161,184,203,197,288,337,1466,1461,1355,880,729,1356,1356,725,1552,1355,
1553,1552,725,712,1554,1553,712,1395,1395,711,1555,1554,711,376,1668,1555,1556,1477,1478,1485,1732,1551,883,1731,1556,203,184,1477,892,1500,123,117,1399,1400,716,720,720,719,1398,1399,1717,1510,1500,892,719,717,1397,1398,717,718,1396,1397,1716,1496,1510,1717,1587,1615,1616,1564,1396,718,1599,1598,
1596,1595,1598,1599,1595,1596,1593,1592,1592,1593,1590,1589,1587,1586,1589,1590,1562,1586,1587,1564,1707,1708,898,1354,1624,1621,1572,1567,131,125,1472,1473,125,119,1474,1472,1628,1617,1566,1565,1667,1474,119,214,1625,1577,1578,1624,1617,1622,1574,1566,1627,1582,1575,1620,1623,1576,1577,1625,1620,1575,1576,1623,
1626,1622,1579,1580,1630,1635,1581,1578,1626,1580,1582,1627,1577,1631,1630,1578,1576,1632,1631,1577,1734,1735,1586,1562,1590,1614,1615,1587,1735,1736,1589,1586,1736,1737,1592,1589,1665,1667,214,182,182,890,1663,1665,1737,1738,1595,1592,1738,1739,1598,1595,1611,1612,268,269,1612,1605,267,268,257,256,263,1597,
258,257,1597,1594,1501,258,1594,1591,1591,1588,259,1501,1588,1585,885,259,1585,1476,219,885,1613,1611,269,1502,252,1603,1602,251,250,1604,1603,252,239,1600,1606,240,242,1601,1607,241,241,1607,1600,239,240,1606,1604,250,267,1605,1608,264,264,1608,1609,265,265,1609,1610,266,1502,270,1614,1613,
270,893,1615,1614,893,736,1616,1615,140,1629,1619,141,1564,1616,1618,1563,1578,1581,1621,1624,1583,1584,1617,1628,1568,1625,1624,1567,1584,1579,1622,1617,1571,1627,1620,1570,1569,1623,1625,1568,1570,1620,1623,1569,1573,1574,1622,1626,1573,1626,1627,1571,1575,1633,1632,1576,1661,1663,890,1468,1660,1661,1468,1469,
1459,1557,1660,1469,1459,1560,1558,1557,1628,1565,1559,1550,1582,1634,1633,1575,1580,1636,1634,1582,1580,1579,1637,1636,1701,1706,1635,1630,1579,1584,1638,1637,1709,1708,1637,1638,1618,1616,736,735,248,1639,1641,246,246,1641,1642,247,271,1643,1644,272,242,1640,1644,266,264,265,1643,1649,247,1642,1655,963,
269,268,1646,1645,268,267,1647,1646,1502,269,1645,1656,267,264,1649,1647,735,736,1651,1650,736,893,1652,1651,965,1654,1653,964,963,1655,1654,965,270,1648,1652,893,270,1502,1656,1648,1650,877,876,737,1634,1705,1704,1633,142,1658,1542,1494,1494,1542,1657,143,1471,1496,1716,1713,119,123,1500,214,
1562,1564,1563,1561,883,1551,1550,1559,1557,1477,184,1660,1555,1559,1565,1554,1565,1566,1553,1554,1661,1660,184,161,161,1662,1663,1661,1566,1574,1552,1553,1574,1573,1355,1552,1498,1662,161,197,1573,1571,880,1355,1662,1664,1665,1663,881,880,1571,1570,1498,202,1664,1662,1666,1664,202,198,162,1666,198,199,
1666,1667,1665,1664,1667,1666,162,1474,734,881,1570,1569,728,734,1569,1568,1568,1567,731,728,1567,1572,733,731,1731,883,1668,1740,1400,1399,1671,1670,1955,1954,1676,1677,1692,1678,1677,1693,1691,1679,1678,1692,1960,1957,1679,1680,1963,1960,1680,1681,1967,1963,1681,1682,1971,1967,1682,1683,1968,1971,1683,1684,
1687,1686,1685,1684,1680,1679,1691,1690,1677,1676,1694,1693,1683,1682,1688,1695,1684,1683,1695,1687,1023,1692,1693,1004,1681,1680,1690,1689,1682,1681,1689,1688,873,1691,1692,1023,983,914,1686,1687,1668,883,1559,1555,1698,1696,1697,1699,1628,1550,1698,1583,1696,1698,1550,1551,1732,1742,1696,1551,1698,1699,1700,1583,
1700,1638,1584,1583,1633,1704,1703,1632,1632,1703,1702,1631,1631,1702,1701,1630,1636,1707,1705,1634,1636,1637,1708,1707,902,732,1706,1701,737,898,1708,1709,1561,1563,1711,1712,1714,1715,1543,1475,1709,1638,1700,1710,1715,1470,192,1543,1709,1710,1618,735,1459,1715,1714,1560,1470,1715,1459,1469,1710,1711,1563,1618,
737,1709,735,1650,1699,1711,1710,1700,1658,1716,1717,1542,1711,1699,1697,1712,1475,1543,219,1476,213,219,1543,192,192,891,888,213,891,191,183,888,138,183,191,139,139,77,76,138,1445,76,77,1444,1444,39,38,1445,37,38,39,40,1419,37,40,1420,1593,1613,1614,1590,1593,1596,1611,1613,
1596,1599,1612,1611,1605,1612,1599,718,1608,1605,718,717,1609,1608,717,719,1610,1609,719,720,1322,1289,1292,1319,1281,1255,1256,1282,1255,1229,1230,1256,1204,1230,1229,1203,1179,1204,1203,1178,1178,1152,1153,1179,1152,1126,1127,1153,1126,1100,1101,1127,1100,1074,1075,1101,1074,1048,1049,1075,2201,1049,1048,2202,
1420,41,36,1419,720,716,1601,1610,1607,1601,716,715,1600,1607,715,714,1606,1600,714,713,713,243,1604,1606,243,245,1603,1604,245,244,1602,1603,1274,1532,1321,1290,1282,1256,1257,1283,1268,1294,1286,1260,891,192,1470,1659,1659,1629,191,891,139,191,1629,140,140,78,77,139,1657,892,117,112,
143,1657,112,107,81,143,107,99,1725,1534,1321,1306,1727,1725,1305,1308,1725,1306,1304,1305,1306,1723,1724,1304,1723,1722,1311,1724,1722,1303,1307,1311,1726,1307,1303,1721,1721,1720,1309,1726,1310,1309,1720,1300,1302,1310,1300,1312,1313,1302,1312,1718,1718,1296,1301,1313,1296,1297,1719,1301,1299,1719,1297,1298,
1256,1230,1231,1257,1205,1231,1230,1204,1204,1179,1180,1205,1154,1180,1179,1153,1153,1127,1128,1154,1127,1101,1102,1128,1076,1102,1101,1075,1050,1076,1075,1049,2199,1050,1049,2201,1421,44,41,1420,1420,40,43,1421,40,39,42,43,1446,42,39,1444,1444,77,78,1446,1448,81,99,1433,1433,74,51,1448,
52,51,74,73,1424,52,73,1431,1431,72,53,1424,2190,1060,1053,2191,1079,1053,1060,1086,1105,1079,1086,1112,1112,1138,1131,1105,1157,1131,1138,1164,1164,1190,1183,1157,1190,1216,1208,1183,1234,1208,1216,1242,1242,1268,1260,1234,1561,1733,1734,1562,1696,1742,1741,1697,1712,1697,1741,1743,1712,1743,1733,1561,
1740,1668,376,372,374,372,376,377,375,363,408,411,450,454,357,356,379,380,361,369,1754,1755,355,356,456,355,1744,409,1750,1751,374,375,486,480,1745,1746,406,370,1745,480,486,1746,1747,492,1358,1748,373,404,1393,1749,369,402,403,361,1748,1358,407,368,1749,1393,374,377,363,375,
417,419,469,449,497,417,449,504,504,448,415,497,413,415,448,447,411,413,447,410,375,411,410,1750,1740,372,1547,1546,374,1751,1547,372,1546,1485,1731,1740,1485,1478,1732,1731,1478,1558,1742,1732,1558,1560,1741,1742,1560,1714,1743,1741,1733,1743,1714,1475,1475,1476,1734,1733,362,1752,1753,357,
356,357,1753,1754,355,1755,1756,1744,1484,1548,1755,1754,469,516,1770,1772,505,1771,1763,453,1773,1774,1744,1756,452,1762,1771,505,409,1764,1761,451,1744,1774,1764,409,451,1761,1762,452,469,1772,1763,449,516,533,1769,1770,533,550,1760,1769,550,567,1759,1760,567,584,1758,1759,584,601,1757,1758,
601,618,1768,1757,618,635,1767,1768,635,652,1766,1767,652,669,1765,1766,669,686,1776,1765,686,703,1775,1776,1751,1750,1774,1773,1547,1545,360,358,1547,1751,1773,1545,1756,1483,1545,1773,700,706,1775,694,706,705,702,1775,702,708,709,701,705,704,708,702,704,710,707,708,661,678,686,669,
669,652,644,661,652,635,627,644,635,618,610,627,618,601,593,610,576,593,601,584,584,567,559,576,567,550,542,559,550,533,525,542,533,516,421,525,419,421,516,469,1735,1734,1476,1585,1736,1735,1585,1588,1737,1736,1588,1591,1738,1737,1591,1594,1739,1738,1594,1597,1674,1739,1597,263,
263,260,1673,1674,260,261,1672,1673,261,262,1671,1672,1670,1671,262,232,232,231,1669,1670,231,229,879,1669,229,230,1728,879,230,236,1675,1728,236,238,1729,1675,238,237,1730,1729,941,1784,1783,942,939,1788,1787,940,1003,1791,1789,943,938,1785,1788,939,937,1786,1790,987,1027,1792,1791,1003,
942,1783,1792,1027,856,944,1786,1782,1786,937,857,1782,984,985,924,917,916,923,985,984,1962,1972,1804,273,1807,992,969,1806,968,1805,1806,969,1805,1809,1810,1806,1972,1973,1808,1804,1811,1807,1806,1810,1809,1813,1814,1810,1973,1974,1812,1808,1815,1811,1810,1814,1686,1820,1819,1685,1969,1975,1818,916,
867,1816,1817,914,1820,1686,914,1817,867,738,913,1816,858,923,916,1818,853,854,1808,1812,1804,1808,854,271,1813,1809,960,855,968,959,989,1805,989,960,1809,1805,271,272,273,1804,850,853,1812,1821,842,851,850,1821,2168,848,856,2158,2157,859,858,2159,2169,1507,842,2160,2140,1827,1832,2139,
2171,913,849,2162,2172,1820,1817,2163,2146,1834,1843,2145,2144,1842,1841,2147,2175,1815,1814,2165,2160,842,1821,2173,2152,1825,1835,2151,2142,1830,1838,2153,2151,1835,1836,2148,2159,858,1818,2167,2153,1838,1839,2143,2155,1976,1834,2146,2150,1833,1827,2140,2158,856,1782,2170,2138,1831,1824,2141,2156,1977,1840,2154,
1859,1837,1836,1858,1852,1830,1824,1846,1844,1822,1843,1865,1842,1864,1863,1841,1835,1857,1858,1836,1853,1831,1822,1844,1833,1855,1849,1827,1830,1852,1860,1838,1976,1978,1856,1834,1848,1826,1832,1854,1851,1829,1828,1850,1850,1828,1840,1862,1838,1860,1861,1839,1827,1849,1854,1832,1831,1853,1846,1824,1825,1847,1857,1835,
1977,1979,1862,1840,1845,1823,1826,1848,1834,1856,1865,1843,1864,1842,1839,1861,1847,1869,1879,1857,1979,1981,1884,1862,1867,1845,1848,1870,1856,1878,1887,1865,1886,1864,1861,1883,1881,1859,1858,1880,1874,1852,1846,1868,1866,1844,1865,1887,1864,1886,1885,1863,1857,1879,1880,1858,1875,1853,1844,1866,1855,1877,1871,1849,
1852,1874,1882,1860,1978,1980,1878,1856,1870,1848,1854,1876,1873,1851,1850,1872,1872,1850,1862,1884,1860,1882,1883,1861,1849,1871,1876,1854,1853,1875,1868,1846,2048,1982,1900,2071,2077,1904,1905,2068,2076,1893,1898,2024,2083,1897,1890,2065,2082,1891,1901,2064,2047,1983,1906,2078,2071,1900,1909,2020,2019,1908,1907,2081,
2064,1901,1902,2080,2063,1899,1893,2076,2027,1896,1904,2077,2119,1888,1909,2109,2122,1897,1888,2119,2126,1892,1898,2115,2127,1895,1894,2116,2116,1894,1906,2117,2130,1889,1892,2126,2110,1908,1905,2128,2114,1903,1902,2121,2113,1896,1890,2129,1949,2050,2029,1941,1935,1932,2023,1945,2018,1953,1947,2031,2050,1949,1987,2060,
1933,1934,1938,2039,1946,2030,2055,1952,2054,1951,1939,2040,1941,2029,2028,1940,1952,2055,2031,1947,2049,1948,1989,2034,2051,1950,1951,2054,1986,2059,2022,1944,1934,1933,2040,1939,1951,1916,1928,1939,1950,1917,1916,1951,1953,1914,1920,1947,1984,1935,1945,1922,1935,1984,1925,1942,1918,1949,1941,1926,1921,1946,1952,1915,
1948,1919,1910,1989,1923,1944,1943,1924,1930,1937,1938,1929,1989,1910,1931,1936,1949,1918,1912,1987,1942,1925,1924,1943,1937,1930,1927,1940,1922,1945,1936,1931,1988,1911,1914,1953,1985,1934,1939,1928,1913,1986,1944,1923,2082,2064,1879,1869,2064,2080,1880,1879,1881,1880,2080,2025,1980,1881,2025,2048,2048,2071,1878,1980,
2071,2020,1887,1878,1866,1887,2020,2026,1678,1956,1955,1677,1679,1957,1956,1678,991,1961,1958,990,991,992,1962,1961,990,1958,1959,993,1001,1966,1964,994,1684,1685,1969,1968,961,962,1965,1959,995,1966,1970,226,226,1970,1965,962,1009,922,1954,1955,920,921,1957,1960,919,920,1960,1963,918,919,1963,1967,
917,918,1967,1971,984,917,1971,1968,992,1807,1972,1962,1807,1811,1973,1972,1811,1815,1974,1973,1685,1819,1975,1969,2149,1837,1976,2155,2147,1841,1977,2156,1837,1859,1978,1976,1841,1863,1979,1977,1863,1885,1981,1979,1859,1881,1980,1978,2025,1903,1982,2048,2081,1907,1983,2047,1919,1948,1987,1912,1915,1952,1947,1920,
1926,1941,1940,1927,1934,1985,1929,1938,1875,1866,2026,2083,2083,2065,1868,1875,2110,1994,1993,2120,2111,1996,1995,2121,2112,1999,1998,2123,2113,2001,2000,2124,2131,2012,2002,2125,2124,2000,2009,2128,2123,1998,2004,2115,2122,1997,2010,2129,2118,1990,1996,2111,2132,2013,2008,2117,2125,2002,1991,2109,2114,2003,2012,2131,
2120,1993,2013,2132,1896,2027,2065,1890,1874,1868,2065,2027,2027,2077,1882,1874,2077,2068,1883,1882,1886,1883,2068,2019,2019,2081,1885,1886,1894,2079,2078,1906,1981,1885,2081,2047,1944,2022,2042,1943,2034,1989,1936,2037,1908,2019,2068,1905,2033,1988,1953,2018,1897,2083,2026,1888,1895,2069,2079,1894,2047,2078,1884,1981,
1892,2070,2024,1898,1872,1884,2078,2079,1903,2025,2080,1902,1888,2026,2020,1909,1873,1872,2079,2069,1889,2021,2070,1892,2063,2076,1871,1877,2076,2024,1876,1871,1870,1876,2024,2070,1867,1870,2070,2021,1937,2038,2039,1938,1932,1935,1942,2041,2041,1942,1943,2042,1948,2049,2060,1987,2041,2042,2017,2016,1945,2023,2037,1936,
1932,2041,2016,2057,2057,2073,2023,1932,2073,2015,2037,2023,2034,2037,2015,2062,2049,2034,2062,2052,2052,2075,2060,2049,2050,2060,2075,2053,2053,2046,2029,2050,2046,2045,2028,2029,2038,2028,2045,2014,2038,1937,1940,2028,2014,2067,2039,2038,1933,2039,2067,2058,2058,2066,2040,1933,2054,2040,2066,2035,2051,2054,2035,2032,
2043,2036,2055,2030,2036,2044,2031,2055,2018,2031,2044,2056,2033,2018,2056,2061,2074,2072,2022,2059,2072,2017,2042,2022,2105,2106,2066,2058,2099,2097,2017,2072,1911,1913,1990,2011,2093,2105,2058,2067,2094,2093,2067,2014,1911,1988,1986,1913,2098,2097,2086,2085,2101,2103,2086,2084,2074,2059,2033,2061,2089,2098,2085,2087,
2100,2089,2087,2088,2096,2075,2052,2088,2087,2085,2102,2095,1988,2033,2059,1986,2085,2086,2103,2102,2095,2102,2091,2107,2084,2086,2097,2099,2016,2017,2097,2098,2057,2016,2098,2089,2073,2057,2089,2100,2091,2090,2106,2105,2092,2090,2103,2101,2088,2087,2095,2096,2061,2056,2084,2099,2056,2044,2101,2084,2102,2103,2090,2091,
2100,2062,2015,2073,2032,2035,2104,2043,2092,2101,2044,2036,2104,2106,2090,2092,2096,2095,2107,2108,2035,2066,2106,2104,2108,2107,2093,2094,2107,2091,2105,2093,2108,2053,2075,2096,2088,2052,2062,2100,2014,2045,2046,2094,2094,2046,2053,2108,1992,2119,2109,1991,1997,2122,2119,1992,2005,2126,2115,2004,2007,2127,2116,2006,
2006,2116,2117,2008,2011,2130,2126,2005,1994,2110,2128,2009,2003,2114,2121,1995,2001,2113,2129,2010,1908,2110,2120,1907,1901,2111,2121,1902,1899,2112,2123,1893,1896,2113,2124,1904,1982,2131,2125,1900,1904,2124,2128,1905,1893,2123,2115,1898,1897,2122,2129,1890,1891,2118,2111,1901,1983,2132,2117,1906,1900,2125,2109,1909,
1903,2114,2131,1982,1907,2120,2132,1983,2003,1995,1924,1925,2012,2003,1925,1984,1984,1922,2002,2012,1922,1931,1991,2002,1992,1991,1931,1910,1997,1992,1910,1919,1919,1912,2010,1997,2001,2010,1912,1918,1918,1926,2000,2001,1926,1927,2009,2000,1994,2009,1927,1930,1930,1929,1993,1994,2013,1993,1929,1985,1985,1928,2008,2013,
2006,2008,1928,1916,2007,2006,1916,1917,1921,1915,1998,1999,1915,1920,2004,1998,2005,2004,1920,1914,2011,2005,1914,1911,1913,1923,1996,1990,1923,1924,1995,1996,1823,2135,2134,1826,1829,2133,2136,1828,1831,2138,2137,1822,2161,2140,2139,2170,1830,2142,2141,1824,1842,2144,2143,1839,1867,2021,2082,1869,2164,2146,2145,2173,
2172,2144,2147,2174,1837,2149,2148,1836,1822,2137,2145,1843,2166,2152,2151,2177,2171,2142,2153,2178,2177,2151,2148,2165,2021,1889,1891,2082,1828,2136,2154,1840,2178,2153,2143,2163,2179,2155,2146,2164,2176,2150,2140,2161,1826,2134,2139,1832,2169,2138,2141,2162,2180,2156,2154,2167,2175,2149,2155,2179,2174,2147,2156,2180,
2135,2168,2158,2134,2133,2157,2159,2136,2138,2169,2160,2137,2142,2171,2162,2141,2144,2172,2163,2143,2149,2175,2165,2148,2137,2160,2173,2145,2136,2159,2167,2154,2134,2158,2170,2139,2043,2030,2051,2032,857,2161,2170,1782,2118,1891,1889,2130,1812,2164,2173,1821,1820,2172,2174,1819,855,2166,2177,1813,913,2171,2178,1816,
1813,2177,2165,1814,2118,2130,2011,1990,1816,2178,2163,1817,1974,2179,2164,1812,1793,2176,2161,857,1507,2169,2162,849,1975,2180,2167,1818,1815,2175,2179,1974,1819,2174,2180,1975,2104,2092,2036,2043,2061,2099,2072,2074,1950,2051,2030,1946,1917,1950,1946,1921,1921,1999,2007,1917,2127,2007,1999,2112,2112,1899,1895,2127,
2069,1895,1899,2063,1873,2069,2063,1877,1851,1873,1877,1855,1855,1833,1829,1851,2133,1829,1833,2150,2157,2133,2150,2176,2176,1793,859,2157,1793,1795,930,859,986,930,1795,1801,1801,1794,931,986,1794,1798,932,931,1869,1847,1845,1867,1823,1845,1847,1825,2135,1823,1825,2152,2168,2135,2152,2166,2166,855,848,2168,
843,848,855,960,1779,843,960,989,846,1779,989,959,847,846,959,958,1777,847,958,860,844,1777,860,863,845,844,863,861,1781,845,861,1031,1780,1781,1031,1006,1778,1780,1006,862,1798,1797,933,932,1797,1796,934,933,1796,1800,935,934,1028,935,1800,1803,1803,1802,1007,1028,1802,1799,936,1007,
0,2182,2181,1,1041,2184,2183,1042,1040,2185,2184,1041,1039,2186,2185,1040,1038,2187,2186,1039,1054,2188,2181,1037,1060,2190,2189,1059,102,2193,2192,63,1059,2189,2194,1058,1512,2207,2191,1053,1058,2194,2192,1057,1051,2197,2196,1052,1061,2193,2198,1056,1050,2199,2197,1051,1056,2198,2200,1055,1055,2200,2188,1054,
1047,2203,2202,1048,1511,2208,2195,1046,1044,2205,2204,1045,1036,2182,2187,1038,1043,2206,2205,1044,1042,2183,2206,1043,33,2203,2195,30,1052,2196,2207,1512,1045,2204,2208,1511,41,2201,2202,36,44,2199,2201,41,72,2190,2191,53,3527,3526,2210,2209,2213,2214,2212,2211,3528,2216,2211,3527,2216,2217,2213,2211,
2219,2220,2217,2216,3529,2219,2216,3528,2222,2223,2220,2219,3530,2222,2219,3529,2225,2226,2223,2222,3531,2225,2222,3530,2228,2229,2226,2225,3532,2228,2225,3531,2231,2232,2229,2228,3533,2231,2228,3532,2234,2235,2232,2231,3534,2234,2231,3533,2237,2238,2235,2234,3535,2237,2234,3534,3603,3602,2238,2237,3653,3603,2237,3535,
2246,2247,2244,2243,3538,2246,2243,3537,3541,2255,2252,3540,2255,2254,2251,2252,3542,2258,2255,3541,2258,2257,2254,2255,3654,3605,2258,3542,3605,3607,2257,2258,3544,2263,2210,3526,2265,2264,2212,2214,2268,2267,2264,2265,3545,2266,2263,3544,2271,2270,2267,2268,3546,2269,2266,3545,2310,2309,2270,2271,3551,2311,2269,3546,
2277,2276,2273,2274,3548,2275,2272,3547,2280,2279,2276,2277,3549,2278,2275,3548,2283,2282,2279,2280,3550,2281,2278,3549,3564,3569,2244,2247,3656,3568,2257,3607,3568,3566,2254,2257,3566,2288,2287,3565,3655,3562,2238,3602,3562,3560,2235,2238,3560,3559,2232,2235,3559,3558,2229,2232,3558,3557,2226,2229,3557,3556,2223,2226,
3577,3555,2217,2220,3575,3576,2214,2213,3576,3574,2265,2214,3555,3575,2213,2217,3553,3554,2271,2268,3574,3553,2268,2265,3556,2291,2301,3577,3572,3573,2277,2274,3573,3571,2280,2277,3571,3552,2283,2280,3570,2312,2305,3572,2274,2273,2309,2310,3547,2272,2311,3551,3554,2304,2312,3570,2317,2313,2305,2312,2313,2314,2306,2305,
2314,2315,2307,2306,2315,2316,2308,2307,2327,2323,2318,2322,2324,2325,2320,2319,2325,2326,2321,2320,2323,2324,2319,2318,2333,2329,2323,2327,2329,2330,2324,2323,2330,2331,2325,2324,2331,2332,2326,2325,2339,2335,2329,2333,2328,2332,2338,2334,2335,2336,2330,2329,2336,2337,2331,2330,2337,2338,2332,2331,136,132,2335,2339,
2334,2338,135,131,132,133,2336,2335,133,134,2337,2336,134,135,2338,2337,2287,2288,2344,2343,2345,2344,2288,2289,3610,2345,2289,3608,2341,2340,2284,2285,2350,2349,2293,2294,2352,2351,2295,2296,2349,2348,2292,2293,2351,2350,2294,2295,2348,2347,2291,2292,2357,2356,2300,2301,2358,2359,2303,2302,2356,2354,2298,2300,
2355,2358,2302,2299,2359,2360,2304,2303,2354,2355,2299,2298,2317,2312,2304,2360,2291,2347,2357,2301,2322,2367,2368,2327,2327,2368,2369,2333,2333,2369,2370,2339,2339,2370,169,136,2381,2382,2376,2375,2378,2381,2375,2372,2379,2377,2371,2373,2380,2379,2373,2374,2377,2378,2372,2371,2367,2376,2382,2368,2395,2394,2386,2387,
2394,2389,2361,2386,2396,2395,2387,2388,2389,2390,2362,2361,2390,2391,2363,2362,2374,2363,2391,2380,2407,2406,2379,2380,2380,2391,2412,2407,2405,2408,2381,2378,2408,2409,2382,2381,2416,2415,2394,2395,2415,2410,2389,2394,2417,2416,2395,2396,2410,2411,2390,2389,2404,2405,2378,2377,3615,2417,2396,3613,2411,2412,2391,2390,
2406,2404,2377,2379,2368,2382,2409,2369,2369,2409,2420,2370,2370,2420,220,169,2424,2423,2406,2407,2423,2421,2404,2406,2421,2422,2405,2404,2431,2432,2426,2408,2427,2428,2422,2421,2408,2426,2420,2409,2430,2429,2423,2424,2432,234,227,2426,2429,2427,2421,2423,2433,2434,2432,2431,2434,237,234,2432,3750,3749,2437,2438,
3749,3751,2435,2437,3751,3752,2436,2435,2452,2451,2416,2417,2450,2447,2410,2415,2451,2450,2415,2416,2448,2449,2412,2411,3617,2452,2417,3615,2447,2448,2411,2410,2455,2456,2449,2448,2454,2455,2448,2447,2457,2454,2447,2450,2424,2407,2412,2449,2424,2449,2456,2430,3753,3754,2460,2459,3750,3754,2466,2444,3714,3722,2460,2438,
3759,2987,2465,3753,2995,2994,3075,3076,294,2486,3012,1544,2474,2475,2473,2472,3620,3619,2475,2474,2399,2473,2475,2402,3619,3614,2402,2475,2483,2484,3012,3597,291,2484,2401,201,2401,2484,2483,2400,3597,3012,2486,2485,1544,3012,2484,291,2398,2477,3596,2403,2400,2483,2473,2399,2468,2469,2490,2489,2523,2506,2505,2524,
2491,2492,2496,2495,2489,2490,2494,2493,307,2496,2492,302,2495,2496,2500,2499,2493,2494,2498,2497,312,2500,2496,307,2499,2500,2504,2503,2497,2498,2502,2501,317,2504,2500,312,2520,2479,2545,2546,2480,2507,2521,2520,2550,2549,2468,2514,2511,2510,2509,2508,2512,2513,2510,2511,2489,2515,2514,2468,2493,2516,2515,2489,
2497,2517,2516,2493,2501,2518,2517,2497,2479,2519,2518,2501,2520,2521,2519,2479,2480,2513,2512,2507,2505,2506,2510,2513,2506,2481,2509,2510,1464,297,2488,3581,2549,2509,2481,2552,2471,2525,2474,2472,3620,3622,2526,2476,2476,2526,2527,2478,2544,2505,2513,2480,3594,3595,3673,3672,2503,2504,2529,2528,343,2529,2504,317,
2507,2512,2533,2530,2530,2540,2521,2507,2517,2518,2538,2537,2514,2515,2535,2534,2532,2533,2512,2511,2515,2516,2536,2535,2550,2514,2534,2551,2518,2519,2539,2538,2531,2532,2511,2508,2540,2539,2519,2521,2516,2517,2537,2536,1482,3598,2529,343,2562,2548,2553,2563,2590,2591,2555,2556,2479,2501,2502,2545,2546,2544,2480,2520,
2508,2509,2549,2550,2468,2549,2552,2469,2508,2550,2551,2531,2589,2590,2556,2558,455,2639,2543,362,1752,3856,3598,1482,2538,2539,2575,2574,2568,2569,2533,2532,2576,2575,2539,2540,2530,2533,2569,2566,2534,2535,2571,2570,2535,2536,2572,2571,2566,2576,2540,2530,2577,2567,2531,2551,2536,2537,2573,2572,2551,2534,2570,2577,
2537,2538,2574,2573,2567,2568,2532,2531,2580,2578,2567,2577,2578,2579,2568,2567,2583,2581,2578,2580,2581,2582,2579,2578,2580,2577,2570,2571,2568,2579,2566,2569,2566,2579,2582,2576,2582,2574,2575,2576,2581,2573,2574,2582,2583,2572,2573,2581,2580,2571,2572,2583,2558,2556,2585,2584,2556,2555,2586,2585,2548,2593,2592,2553,
3857,3600,3598,3856,2593,2596,2598,2597,2597,2598,2600,2599,2672,2671,2602,2601,2601,2602,2604,2603,2603,2604,2606,2605,2610,2611,2608,2607,2674,2675,2611,2610,2616,2617,2614,2613,2619,2620,2617,2616,2624,2625,2626,2627,2631,2622,2629,2630,2609,2592,2593,2597,2599,2612,2609,2597,2672,2673,2612,2599,2603,2618,2615,2601,
2605,2621,2618,2603,2554,2587,2588,2547,2676,2624,2627,2677,2622,2623,2628,2629,2589,2626,2625,2590,2542,2635,2640,2541,3864,3865,2633,2632,3874,3866,2634,2678,3858,3859,3599,3663,3877,3867,2595,3854,2680,2643,2638,2679,2641,2642,2637,2636,2681,2646,2643,2680,2644,2645,2642,2641,2682,2649,2646,2681,2647,2648,2645,2644,
509,468,2649,2682,466,467,2648,2647,3875,3866,2638,2651,2643,2652,2651,2638,2646,2653,2652,2643,2649,2654,2653,2646,468,474,2654,2649,3867,3864,2632,2595,2636,2594,2640,2641,2635,2644,2641,2640,2644,2635,2639,2647,455,466,2647,2639,2657,2658,2625,2624,2655,2656,2623,2622,2683,2657,2624,2676,2590,2625,2658,2591,
2660,2591,2658,2664,2657,2663,2664,2658,2683,2684,2663,2657,2684,2683,2656,2662,2655,2661,2662,2656,2685,2669,2663,2684,2669,2670,2664,2663,3851,2665,2659,3850,2660,2664,2670,2666,2667,2668,2662,2661,2599,2600,2671,2672,2613,2614,2675,2674,2601,2615,2673,2672,2623,2676,2677,2628,3865,3874,2678,2633,2642,2680,2679,2637,
2645,2681,2680,2642,2648,2682,2681,2645,467,509,2682,2648,2656,2683,2676,2623,2661,2655,2691,2690,2668,2685,2684,2662,2690,2689,2667,2661,2651,2652,2686,2687,2652,2653,2693,2686,3875,2651,2687,3873,2690,2691,2706,2705,2631,2691,2655,2622,2654,474,520,2692,2653,2654,2692,2693,2696,2697,2620,2619,2689,523,493,2667,
2694,2698,2621,2605,2687,2686,2701,2702,2699,2700,2631,2630,2705,2706,2721,2720,2693,2692,2707,2708,2705,2704,2689,2690,2686,2693,2708,2701,2700,2706,2691,2631,3873,2687,2702,3872,2605,2606,2695,2694,2701,2708,2723,2716,2708,2707,2722,2723,2720,2719,2704,2705,3872,2702,2717,3863,2714,2715,2700,2699,2709,2713,2698,2694,
2694,2695,2710,2709,2702,2701,2716,2717,2736,2735,2720,2721,2715,2721,2706,2700,2711,2712,2697,2696,2730,2736,2721,2715,2726,2727,2712,2711,2722,554,571,2737,2716,2723,2738,2731,2723,2722,2737,2738,2735,2734,2719,2720,3863,2717,2732,3862,2729,2730,2715,2714,2724,2728,2713,2709,2709,2710,2725,2724,2717,2716,2731,2732,
2735,2736,2751,2750,2766,2765,2750,2751,2745,2751,2736,2730,2741,2742,2727,2726,2737,571,588,2752,2731,2738,2753,2746,2738,2737,2752,2753,2750,2749,2734,2735,3862,2732,2747,3861,2744,2745,2730,2729,2739,2743,2728,2724,2724,2725,2740,2739,2824,2839,693,676,2732,2731,2746,2747,2754,2758,2743,2739,2739,2740,2755,2754,
2809,2824,676,659,2747,2746,2761,2762,2765,2766,2781,2780,2760,2766,2751,2745,659,642,2794,2809,2756,2757,2742,2741,2752,588,605,2767,642,625,2779,2794,2746,2753,2768,2761,2753,2752,2767,2768,2765,2764,2749,2750,3861,2747,2762,3860,2759,2760,2745,2744,2767,605,622,2782,2779,625,608,2764,2761,2768,2783,2776,
2768,2767,2782,2783,2780,2779,2764,2765,3860,2762,2777,3871,2774,2775,2760,2759,2769,2773,2758,2754,2754,2755,2770,2769,591,2749,2764,608,2762,2761,2776,2777,2796,2795,2780,2781,2775,2781,2766,2760,2749,591,574,2734,2771,2772,2757,2756,2790,2796,2781,2775,2734,574,557,2719,2786,2787,2772,2771,2782,622,639,2797,
2719,557,540,2704,2776,2783,2798,2791,2783,2782,2797,2798,2795,2794,2779,2780,3871,2777,2792,3870,2789,2790,2775,2774,2784,2788,2773,2769,2769,2770,2785,2784,2777,2776,2791,2792,2796,2811,2810,2795,2825,2810,2811,2826,2805,2811,2796,2790,2669,495,496,2670,2801,2802,2787,2786,2797,639,656,2812,2791,2798,2813,2806,
2798,2797,2812,2813,2810,2809,2794,2795,3870,2792,2807,3869,2804,2805,2790,2789,2799,2803,2788,2784,2784,2785,2800,2799,513,2685,2668,494,2792,2791,2806,2807,2812,656,673,2827,2806,2813,2828,2821,2813,2812,2827,2828,2825,2824,2809,2810,3869,2807,2822,3868,2819,2820,2805,2804,2814,2818,2803,2799,2799,2800,2815,2814,
2807,2806,2821,2822,2840,2825,2826,2841,2820,2826,2811,2805,3851,1747,491,2665,2816,2817,2802,2801,2829,2833,2818,2814,2814,2815,2830,2829,2822,2821,2836,2837,2835,2841,2826,2820,2831,2832,2817,2816,2827,673,690,2842,2821,2828,2843,2836,2828,2827,2842,2843,2840,2839,2824,2825,3868,2822,2837,3879,2834,2835,2820,2819,
2849,2850,2835,2834,2855,2840,2841,2856,2839,2854,710,693,2844,2848,2833,2829,2829,2830,2845,2844,2838,2853,2845,2830,2850,2856,2841,2835,2846,2847,2832,2831,2842,690,707,2857,2836,2843,2858,2851,2843,2842,2857,2858,2840,2855,2854,2839,3879,2837,2852,3878,2852,2837,2836,2851,3878,2844,2845,2853,2849,2848,2844,2850,
3752,3764,2445,2436,2871,2870,2659,2665,2860,2564,2565,2872,2584,2585,2877,2876,2587,2607,2608,2588,2877,2585,2586,2869,2873,2889,2891,2874,2886,2885,3007,3006,2893,2894,2892,2890,2895,2896,2894,2893,2897,2898,2896,2895,2899,2900,2898,2897,2901,2902,2900,2899,2903,2904,2902,2901,2907,2908,2906,2905,2909,2910,2908,2907,
2911,2912,2910,2909,2913,2914,2912,2911,2915,2916,2914,2913,2885,2884,3008,3007,3094,3093,2922,2923,2923,2922,2925,2926,2926,2925,2928,2929,2929,2928,2931,2933,2935,2932,2938,2937,2932,2934,2930,3138,2913,2920,2921,2915,2911,2919,2920,2913,2925,785,789,2928,2887,2886,3006,3005,2444,2443,3749,3750,2890,2906,2908,2893,
2893,2908,2910,2895,2895,2910,2912,2897,2897,2912,2914,2899,2899,2914,2916,2901,2901,2916,2917,2903,2894,2896,2940,2939,2902,2904,2944,2943,2900,2902,2943,2942,2898,2900,2942,2941,2896,2898,2941,2940,2939,2940,2946,2945,2943,2944,2950,2949,2940,2941,2947,2946,2941,2942,2948,2947,2942,2943,2949,2948,2945,2946,2952,2951,
2949,2950,2956,2955,2946,2947,2953,2952,2947,2948,2954,2953,2948,2949,2955,2954,2951,2952,2958,2957,2955,2956,2962,2961,2952,2953,2959,2958,2953,2954,2960,2959,2954,2955,2961,2960,2957,2958,2964,2963,2961,2962,2968,2967,2958,2959,2965,2964,2959,2960,2966,2965,2960,2961,2967,2966,2963,2964,2970,2969,2967,2968,2974,2973,
2964,2965,2971,2970,2965,2966,2972,2971,2966,2967,2973,2972,3119,3120,837,836,3133,3118,841,840,3120,3132,838,837,3132,3131,839,838,3131,3133,840,839,3074,3150,3883,2978,3150,3122,3882,3883,3072,3073,2977,3880,3110,3070,2979,3881,3073,3074,2978,2977,3070,3071,2980,2979,3755,2984,2983,3756,3756,2983,2986,3757,
3080,3091,3083,3082,3765,3624,2984,3755,3046,3047,3053,3052,3757,2986,2987,3759,2993,2995,3076,3079,3082,2993,3079,3080,3053,3047,3048,3054,3760,3007,3008,3761,2894,2939,2998,2892,2945,2999,2998,2939,2951,3000,2999,2945,2957,3001,3000,2951,2963,3002,3001,2957,2969,3003,3002,2963,2419,3015,3014,2413,3609,3611,2352,2296,
2341,2384,3016,2340,3625,3611,2353,3017,3625,3613,2396,2388,3018,3019,3016,2384,3014,3019,3018,2413,2347,2363,2374,2357,2350,2386,2361,2349,2317,2322,2318,2313,2352,2388,2387,2351,2358,2375,2376,2359,2314,2319,2320,2315,2354,2371,2372,2355,2348,2362,2363,2347,2313,2318,2319,2314,2351,2387,2386,2350,2359,2376,2367,2360,
2355,2372,2375,2358,2357,2374,2373,2356,2322,2317,2360,2367,2349,2361,2362,2348,2356,2373,2371,2354,2315,2320,2321,2316,2884,3024,3025,3008,3761,3008,3025,3762,2928,789,794,2931,2874,3031,3032,2873,3027,3034,3035,3029,3033,3035,3034,3026,3004,3030,3029,3035,3004,3035,3033,2888,2924,3036,3037,2927,2938,2932,3138,3139,
2933,2938,3139,2929,2935,2936,2934,2932,3036,3039,3038,3037,3097,3033,3026,3096,3097,3036,2924,3098,3028,3005,3006,2882,3135,3134,2918,3040,2919,3041,3042,2920,3102,2918,2905,3104,3100,2890,2892,3099,3103,3040,2918,3102,3100,3024,2884,3101,3104,2905,2906,3101,3095,3099,2892,2998,3069,3110,3881,2976,2989,3069,2976,2981,
3623,2975,2984,3624,3122,950,1778,3882,3071,3072,3880,2980,3024,2982,2985,3025,3066,3067,3886,3889,3105,3095,2998,2999,3801,3124,915,1694,4055,4054,3129,3144,4056,4055,3144,3050,3798,3002,3003,3799,3797,3001,3002,3798,3796,3000,3001,3797,3802,2999,3000,3796,3140,3143,3003,2969,3053,3054,3060,3059,3128,929,936,3127,
3052,3053,3059,3058,3055,3056,3062,3061,3107,3052,3058,3108,3054,3055,3061,3060,3901,3895,3064,3109,3898,3897,3067,3066,3899,3898,3066,3065,3902,1799,943,3123,3895,3899,3065,3064,3897,3900,3068,3067,3886,3885,3074,3073,3891,3887,3070,3110,3889,3886,3073,3072,3890,3889,3072,3071,3892,1789,950,3122,3887,3890,3071,3070,
3130,3125,864,865,3077,3076,3075,2996,2443,3081,3085,2441,3078,2444,2466,2467,3078,3081,2443,2444,3153,3075,2994,3151,3054,3048,3049,3055,3055,3049,3050,3056,3763,1653,251,2446,3085,3086,2442,2441,3764,3763,2446,2445,4060,4057,3081,3078,4060,3078,2467,4061,3050,3144,3149,3056,3092,3091,3080,3089,3089,3080,3079,3090,
4057,4058,3085,3081,2891,2889,3093,3094,3144,3129,3128,3149,3036,3097,3096,3039,3033,3097,3098,2888,2886,3102,3104,2885,3024,3100,3099,2883,2887,3103,3102,2886,2890,3100,3101,2906,2885,3104,3101,2884,2997,2883,3099,3095,3044,2997,3095,3105,3795,3105,2999,3802,3051,3107,3108,3057,3896,3901,3109,3063,3888,3891,3110,3069,
3089,3090,3112,3113,3089,3113,3114,3092,3129,922,929,3128,3090,3077,3115,3112,4064,1964,996,3116,3145,3152,3131,3132,864,3125,3126,862,4066,3106,3045,4067,3142,3155,3117,2996,2428,2433,2431,2422,3116,996,964,3088,3149,3128,3127,3148,2996,3117,3115,3077,3154,3145,3132,3120,3893,3892,3122,3150,3090,3079,3076,3077,
3121,3130,865,994,3141,3146,3118,3133,3140,3154,3120,3119,3903,3902,3123,3147,836,915,3124,3119,3152,3141,3133,3131,3142,3153,3125,3130,4058,3115,3117,4063,2405,2422,2431,2408,2555,3850,2659,2586,2870,2869,2586,2659,2878,2871,724,733,3027,3031,2874,3034,3034,2874,2891,3026,3094,3096,3026,2891,3096,3094,2923,3039,
2926,3038,3039,2923,2922,781,785,2925,3093,972,781,2922,972,3093,2889,778,778,2889,2873,747,3032,732,747,2873,3658,3766,3022,3823,3812,3811,3029,3030,3811,3810,3027,3029,3810,3809,3031,3027,3809,3808,3032,3031,2476,2478,3596,2477,3137,3136,3134,3135,2905,2918,3134,2907,2907,3134,3136,2909,3037,3138,2930,2927,
3038,3139,3138,3037,2929,3139,3038,2926,3137,3041,2919,3136,2909,3136,2919,2911,3057,2992,2991,3051,3894,3896,3063,2990,3109,3064,3887,3891,3088,3087,2425,3116,3087,2442,3086,2425,3119,3124,3143,3140,3125,3153,3151,3126,2971,2972,3152,3145,3130,3121,3155,3142,3056,3149,3148,3062,2970,2971,3145,3154,3885,3893,3150,3074,
2973,2974,3146,3141,2969,2970,3154,3140,3900,3903,3147,3068,2972,2973,3141,3152,2996,3075,3153,3142,4064,4068,3155,3121,4068,4063,3117,3155,4280,4279,3157,3156,4282,4281,2227,2224,4283,4282,2224,2221,4284,4283,2221,2218,4285,4284,2218,2215,4286,4279,2210,2263,4288,4287,2278,2281,4291,4290,3177,3181,4287,4292,2275,2278,
4305,4289,2262,3606,4292,4290,2272,2275,4295,4294,2259,2256,4291,4296,2269,2311,4297,4295,2256,2253,4296,4298,2266,2269,4298,4286,2263,2266,4301,4300,2245,2242,4306,4293,2239,3604,4303,4302,2236,2233,4280,4285,2215,2209,4304,4303,2233,2230,4281,4304,2230,2227,3196,3197,3171,3170,3193,3194,3168,3167,3188,3189,3163,3162,
3182,3184,3158,3156,3202,3201,3175,3176,3197,3198,3172,3171,3189,3190,3164,3163,3184,3185,3159,3158,3181,3177,3203,3207,3207,3202,3176,3181,3630,3199,3173,3628,3190,3191,3165,3164,3185,3186,3160,3159,3204,3203,3177,3178,3629,3192,3166,3627,3186,3187,3161,3160,3205,3204,3178,3179,3200,3183,3157,3174,3187,3188,3162,3161,
3156,3157,3183,3182,3206,3205,3179,3180,3201,3200,3174,3175,3227,3226,3200,3201,3222,3223,3197,3196,3219,3220,3194,3193,3214,3215,3189,3188,3208,3210,3184,3182,3228,3227,3201,3202,3223,3224,3198,3197,3215,3216,3190,3189,3210,3211,3185,3184,3207,3203,3229,3233,3233,3228,3202,3207,3632,3225,3199,3630,3216,3217,3191,3190,
3211,3212,3186,3185,3230,3229,3203,3204,3631,3218,3192,3629,3212,3213,3187,3186,3231,3230,3204,3205,3226,3209,3183,3200,3213,3214,3188,3187,3182,3183,3209,3208,3232,3231,3205,3206,3257,3256,3230,3231,3252,3235,3209,3226,3239,3240,3214,3213,3208,3209,3235,3234,3258,3257,3231,3232,3253,3252,3226,3227,3248,3249,3223,3222,
3245,3246,3220,3219,3240,3241,3215,3214,3234,3236,3210,3208,3254,3253,3227,3228,3249,3250,3224,3223,3241,3242,3216,3215,3236,3237,3211,3210,3233,3229,3255,3259,3259,3254,3228,3233,3634,3251,3225,3632,3242,3243,3217,3216,3237,3238,3212,3211,3256,3255,3229,3230,3633,3244,3218,3631,3238,3239,3213,3212,3260,3262,3236,3234,
3280,3279,3253,3254,3275,3276,3250,3249,3267,3268,3242,3241,3262,3263,3237,3236,3259,3255,3281,3285,3285,3280,3254,3259,3636,3277,3251,3634,3268,3269,3243,3242,3263,3264,3238,3237,3282,3281,3255,3256,3635,3270,3244,3633,3264,3265,3239,3238,3283,3282,3256,3257,3278,3261,3235,3252,3265,3266,3240,3239,3234,3235,3261,3260,
3284,3283,3257,3258,3279,3278,3252,3253,3274,3275,3249,3248,3271,3272,3246,3245,3266,3267,3241,3240,3260,3261,3287,3286,3310,3309,3283,3284,3305,3304,3278,3279,3300,3301,3275,3274,3297,3298,3272,3271,3292,3293,3267,3266,3286,3288,3262,3260,3306,3305,3279,3280,3301,3302,3276,3275,3293,3294,3268,3267,3288,3289,3263,3262,
3285,3281,3307,3311,3311,3306,3280,3285,3638,3303,3277,3636,3294,3295,3269,3268,3289,3290,3264,3263,3308,3307,3281,3282,3637,3296,3270,3635,3290,3291,3265,3264,3309,3308,3282,3283,3304,3287,3261,3278,3291,3292,3266,3265,3316,3317,3291,3290,3291,3317,3329,3292,3292,3329,3318,3293,3294,3319,3326,3295,3336,3335,3309,3310,
3637,3639,3321,3296,3297,3322,3323,3298,3300,3325,3320,3301,3312,3314,3288,3286,3301,3320,3327,3302,3304,3305,3330,3331,3318,3319,3294,3293,3309,3335,3313,3308,3311,3307,3333,3337,3308,3313,3333,3307,3640,3328,3303,3638,3311,3337,3315,3306,3306,3315,3330,3305,3304,3331,3334,3287,3312,3286,3287,3334,3288,3314,3332,3289,
3289,3332,3316,3290,3296,3321,3322,3297,3271,3270,3296,3297,3245,3244,3270,3271,3244,3245,3219,3218,3316,3332,3358,3342,3337,3333,3359,3363,3315,3337,3363,3341,3640,3327,3353,3642,3320,3325,3351,3346,3331,3330,3356,3357,3326,3319,3345,3352,3314,3312,3338,3340,3330,3315,3341,3356,3639,3326,3352,3641,3317,3316,3342,3343,
3332,3314,3340,3358,3334,3331,3357,3360,3313,3335,3361,3339,3323,3322,3348,3349,3329,3317,3343,3355,3335,3336,3362,3361,3333,3313,3339,3359,3327,3320,3346,3353,3318,3329,3355,3344,3312,3334,3360,3338,3322,3321,3347,3348,3319,3318,3344,3345,3641,3352,3378,3643,3343,3342,3368,3369,3357,3356,3382,3383,3361,3362,3388,3387,
3339,3361,3387,3365,3349,3348,3374,3375,3355,3343,3369,3381,3338,3360,3386,3364,3359,3339,3365,3385,3353,3346,3372,3379,3344,3355,3381,3370,3363,3359,3385,3389,3341,3363,3389,3367,3348,3347,3373,3374,3345,3344,3370,3371,3358,3340,3366,3384,3356,3341,3367,3382,3642,3353,3379,3644,3346,3351,3377,3372,3352,3345,3371,3378,
3340,3338,3364,3366,3342,3358,3384,3368,3360,3357,3383,3386,3365,3387,3413,3391,3375,3374,3400,3401,3381,3369,3395,3407,3364,3386,3412,3390,3385,3365,3391,3411,3379,3372,3398,3405,3370,3381,3407,3396,3389,3385,3411,3415,3367,3389,3415,3393,3374,3373,3399,3400,3371,3370,3396,3397,3384,3366,3392,3410,3382,3367,3393,3408,
3644,3379,3405,3646,3372,3377,3403,3398,3378,3371,3397,3404,3366,3364,3390,3392,3368,3384,3410,3394,3386,3383,3409,3412,3643,3378,3404,3645,3369,3368,3394,3395,3383,3382,3408,3409,3387,3388,3414,3413,3824,3416,3451,3452,3435,3447,3420,3432,3443,3649,3830,3424,3829,3828,3647,3648,3448,3449,3418,3419,3648,3441,3426,3829,
3419,3825,3453,3448,3416,3417,3450,3451,3425,3428,3439,3442,3828,3423,3444,3647,3833,3831,3650,3652,3422,3430,3437,3445,3424,3425,3442,3443,3825,3421,3446,3453,3430,3429,3438,3437,3455,3444,3423,3827,3433,3422,3445,3434,3432,3824,3452,3435,3652,3439,3428,3833,3827,3826,3454,3455,3434,3446,3421,3433,3429,3832,3651,3438,
3436,3440,3427,3431,3447,3454,3826,3420,3649,3436,3431,3830,3417,3418,3449,3450,3832,3427,3440,3651,3652,3650,3392,3390,3404,3397,3454,3447,3453,3446,3405,3398,3408,3393,3649,3443,3650,3441,3410,3392,3646,3405,3446,3434,3455,3454,3397,3396,3448,3453,3398,3403,3393,3415,3436,3649,3415,3411,3440,3436,3435,3452,3399,3645,
3396,3407,3444,3455,3452,3451,3400,3399,3651,3440,3411,3391,3390,3412,3439,3652,3403,3402,3449,3448,3647,3444,3407,3395,3451,3450,3401,3400,3438,3651,3391,3413,2418,3014,3015,2453,3758,3762,3025,2985,2982,3024,2883,3043,2397,3019,3014,2418,3019,2397,3017,3016,3016,3017,2353,2340,2297,2284,2340,2353,3569,3561,2241,2244,
2240,2243,2244,2241,3536,3537,2243,2240,4301,4293,3166,3167,3167,3166,3192,3193,3193,3192,3218,3219,3461,3460,2962,2956,3456,3457,3118,3146,3462,3461,2956,2950,3146,2974,3458,3456,3463,3462,2950,2944,3465,3464,2904,2903,3459,3458,2974,2968,3464,3463,2944,2904,3460,3459,2968,2962,3466,3042,3041,3467,3467,3041,3137,3468,
3468,3137,3135,3469,3469,3135,3040,3470,3471,3098,2924,3470,3471,3103,2887,3472,3473,3004,2888,3472,3473,3005,3028,3474,3813,3812,3030,3474,294,1464,3581,2486,3582,2485,2486,3581,3477,2584,2876,3476,3852,2558,2584,3477,3479,2626,2589,3478,3480,2627,2626,3479,3481,2677,2627,3480,3481,2675,2614,3482,3483,2629,2628,3482,
3484,2630,2629,3483,3485,2699,2630,3484,3485,2697,2712,3486,3487,2729,2714,3486,3488,2744,2729,3487,3488,2742,2757,3489,3489,2757,2772,3490,3491,2789,2774,3490,3492,2804,2789,3491,3492,2802,2817,3493,3493,2817,2832,3494,3494,2832,2847,3495,3496,2848,2849,3495,3496,2846,2831,3497,3497,2831,2816,3498,3499,2803,2818,3498,
3499,2801,2786,3500,3501,2773,2788,3500,3502,2758,2773,3501,3502,2756,2741,3503,3503,2741,2726,3504,3505,2713,2728,3504,3506,2698,2713,3505,3506,2696,2619,3507,3508,2618,2621,3507,3509,2615,2618,3508,3510,2673,2615,3509,3510,2674,2610,3511,3512,2609,2612,3511,3512,2607,2587,3513,3853,2554,2564,3514,3514,2564,2860,3515,
2471,2485,3582,3579,2471,3579,3585,2525,2936,3466,3467,2934,2934,3467,3468,2930,2930,3468,3469,2927,2927,3469,3470,2924,3103,3471,3470,3040,3098,3471,3472,2888,3005,3473,3472,2887,3004,3473,3474,3030,2470,2469,2552,2522,3657,3622,2525,3585,3657,3583,2526,3622,2565,3477,3476,2872,2547,3852,3477,2565,2608,3479,3478,2588,
2611,3480,3479,2608,2675,3481,3480,2611,2677,3481,3482,2628,2617,3483,3482,2614,2620,3484,3483,2617,2697,3485,3484,2620,2699,3485,3486,2714,2727,3487,3486,2712,2742,3488,3487,2727,2744,3488,3489,2759,2759,3489,3490,2774,2787,3491,3490,2772,2802,3492,3491,2787,2804,3492,3493,2819,2819,3493,3494,2834,2834,3494,3495,2849,
2846,3496,3495,2847,2848,3496,3497,2833,2833,3497,3498,2818,2801,3499,3498,2816,2803,3499,3500,2788,2771,3501,3500,2786,2756,3502,3501,2771,2758,3502,3503,2743,2743,3503,3504,2728,2711,3505,3504,2726,2696,3506,3505,2711,2698,3506,3507,2621,2616,3508,3507,2619,2613,3509,3508,2616,2674,3510,3509,2613,2673,3510,3511,2612,
2607,3512,3511,2610,2609,3512,3513,2592,2553,3853,3514,2563,2563,3514,3515,2859,3584,2527,2526,3583,3783,3516,3517,3782,3782,3517,3518,3781,3781,3518,3519,3780,3779,3520,3521,3778,3778,3521,3522,3009,3009,3522,3523,3834,3834,3523,3524,3784,3784,3524,3525,3835,2211,2212,3526,3527,2215,3528,3527,2209,2218,3529,3528,2215,
2221,3530,3529,2218,2224,3531,3530,2221,2227,3532,3531,2224,2230,3533,3532,2227,2233,3534,3533,2230,2236,3535,3534,2233,3604,3653,3535,2236,2245,3538,3537,2242,2256,3541,3540,2253,2259,3542,3541,2256,3606,3654,3542,2259,2264,3544,3526,2212,2267,3545,3544,2264,2270,3546,3545,2267,2309,3551,3546,2270,2276,3548,3547,2273,
2279,3549,3548,2276,2282,3550,3549,2279,2273,3547,3551,2309,2239,2242,3537,3536,2299,2302,3574,3576,2292,2291,3556,3557,2289,2288,3566,3568,2285,2284,3569,3564,2301,2300,3555,3577,2306,2307,3571,3573,2307,2308,3552,3571,2223,3556,3577,2220,2294,2293,3558,3559,2271,3554,3570,2310,2295,2294,3559,3560,2284,2297,3561,3569,
3609,2296,3562,3655,2305,2306,3573,3572,2300,2298,3575,3555,2298,2299,3576,3575,2310,3570,3572,2274,2303,2304,3554,3553,2293,2292,3557,3558,2254,3566,3565,2251,2302,2303,3553,3574,3608,2289,3568,3656,2296,2295,3560,3562,2240,2241,3602,3603,3580,2478,2527,3584,3596,2478,3580,3664,3588,3589,3586,3587,3626,3616,2414,2383,
2366,2365,3591,3590,3612,3626,2383,3020,2366,2401,2400,2365,2524,3584,3583,2523,164,2366,3590,1473,164,201,2401,2366,3589,3612,3020,3586,2524,2505,2544,2482,3819,3731,3767,3822,3525,2440,244,1406,3524,2439,2440,3525,3523,2861,2439,3524,2861,3523,3522,2862,2502,3663,3599,2545,3660,2546,2545,3599,3661,2482,2544,3662,
2498,2503,2528,2502,2494,2499,2503,2498,2490,2495,2499,2494,2495,2490,2469,2491,2469,2470,2487,2491,2485,2471,2472,3597,2562,2563,2859,2561,2491,2487,2488,2492,297,302,2492,2488,3536,2240,3603,3653,3543,2261,3605,3654,2261,2260,3607,3605,3567,3656,3607,2260,3561,3655,3602,2241,2346,3610,3608,2290,2418,3615,3613,2397,
2453,3617,3615,2418,2476,2477,3619,3620,2477,2398,3614,3619,2862,3522,3521,2863,2403,3596,3664,3671,2474,2525,3622,3620,3758,2985,3624,3765,2297,2353,3611,3609,2388,2352,3611,3625,3017,2397,3613,3625,3768,3819,3589,3588,2982,3623,3624,2985,2345,3767,3731,2344,4294,4305,3606,2259,4302,4306,3604,2236,3198,3630,3628,3172,
3191,3629,3627,3165,3224,3632,3630,3198,3217,3631,3629,3191,3250,3634,3632,3224,3243,3633,3631,3217,3276,3636,3634,3250,3269,3635,3633,3243,3302,3638,3636,3276,3295,3637,3635,3269,3295,3326,3639,3637,3327,3640,3638,3302,3328,3640,3642,3354,3321,3639,3641,3347,3347,3641,3643,3373,3354,3642,3644,3380,3380,3644,3646,3406,
3373,3643,3645,3399,3437,3438,3413,3414,3443,3442,3409,3408,3648,3647,3395,3394,3645,3404,3447,3435,3450,3449,3402,3401,3445,3437,3414,3406,3434,3445,3406,3646,2863,3521,3520,2864,2239,3536,3653,3604,2262,3543,3654,3606,2297,3609,3655,3561,2290,3608,3656,3567,3735,3682,1572,1621,3740,3731,3819,3768,3621,2481,2506,2523,
3597,2472,2473,2483,2481,3621,2522,2552,3600,3663,2502,2528,3711,3516,3783,3844,3661,3664,3580,2482,2528,2529,3598,3600,2871,2878,2875,2870,3664,3661,3601,3671,2879,2869,2870,2875,2869,2879,3011,2877,3010,2876,2877,3011,2487,3582,3581,2488,2470,3579,3582,2487,3579,2470,2522,3585,3621,3657,3585,2522,3657,3621,2523,3583,
2364,2398,2403,2385,2482,3580,3584,2524,3475,3476,2876,3010,3476,3475,3667,2872,3668,2860,2872,3667,3669,3515,2860,3668,3515,3669,3670,2859,2859,3670,3777,2561,3671,3601,3595,3594,3837,3836,3013,3666,3671,3594,2385,2403,3022,2326,2332,3616,3519,2868,2864,3520,2868,3519,3518,2867,3823,3022,3616,3626,2867,3518,3517,2865,
2865,3517,3516,2866,3822,3823,3626,3612,3700,3679,3728,3727,3516,3711,3712,2866,3709,3712,3711,3708,3708,3705,3706,3709,3705,3702,3703,3706,3700,3703,3702,3699,3677,3679,3700,3699,3813,3474,3028,3814,3741,3692,1581,1635,131,1473,3590,2334,2334,3590,3591,2328,3739,3680,3681,3729,3776,2414,2328,3591,3736,3735,3692,3691,
3729,3681,3688,3733,3738,3732,3689,3695,3734,3736,3691,3690,3732,3734,3690,3689,3737,3694,3693,3733,3032,3808,1706,732,3737,3738,3695,3694,3691,3692,3741,3742,3690,3691,3742,3743,3839,3677,3699,3840,3703,3700,3727,3726,3840,3699,3702,3841,3841,3702,3705,3842,3774,2383,2414,3776,2383,3774,3772,3020,3842,3705,3708,3843,
3843,3708,3711,3844,3723,2463,2462,3724,3724,2462,2461,3717,2451,3710,2457,2450,2452,3707,3710,2451,3617,3704,3707,2452,3704,3617,2453,3701,3701,2453,3015,3698,3698,3015,2419,3593,3725,3618,2463,3723,2446,251,1602,3715,2445,2446,3715,3716,2435,2436,3718,3713,2438,2437,3719,3714,2437,2435,3713,3719,2436,2445,3716,3718,
2461,2458,3720,3717,2458,2459,3721,3720,2459,2460,3722,3721,3618,3725,3726,2464,2464,3726,3727,3023,3023,3727,3728,2881,2343,2344,3731,3740,3679,3678,3730,3728,3696,3739,3729,3697,3683,3682,3735,3736,3697,3729,3733,3693,3686,3685,3732,3738,3684,3683,3736,3734,3685,3684,3734,3732,3687,3737,3733,3688,3687,3686,3738,3737,
3689,3690,3743,3744,3770,3586,3020,3772,3769,3587,3586,3770,3578,3587,3769,3672,3578,3672,3673,3675,3739,3665,3674,3680,3695,3689,3744,3745,3694,3695,3745,3746,3694,3746,3747,3693,3693,3747,3748,3697,3815,3748,3747,3814,3730,2880,2881,3728,2443,2441,3751,3749,2441,2442,3752,3751,2465,2466,3754,3753,2438,2460,3754,3750,
2458,3759,3753,2459,2442,3087,3764,3752,2463,3755,3756,2462,2462,3756,3757,2461,3618,3765,3755,2463,2461,3757,3759,2458,2880,3760,3761,2881,2881,3761,3762,3023,3088,964,1653,3763,3087,3088,3763,3764,2464,3023,3762,3758,2464,3758,3765,3618,3760,2882,3006,3007,3745,3744,3811,3812,2345,3610,3658,3767,3610,2346,3766,3658,
3589,3819,3822,3612,2328,2414,3616,2332,3677,3676,3678,3679,3013,3674,3665,3666,3672,3769,2385,3594,3670,3669,3680,3674,3680,3669,3668,3681,3770,2364,2385,3769,2364,3770,3772,3771,3681,3668,3667,3688,3688,3667,3475,3687,3614,2398,2364,3771,3687,3475,3010,3686,3771,3772,3774,3773,3011,3685,3686,3010,3614,3771,3773,2402,
3775,2399,2402,3773,2365,2400,2399,3775,3775,3773,3774,3776,3776,3591,2365,3775,2879,3684,3685,3011,2875,3683,3684,2879,3683,2875,2878,3682,3836,3845,3777,3013,3520,3779,3780,3519,4054,3785,1676,1954,3800,3801,3785,3786,3799,3800,3786,3787,4059,3788,3787,4056,4062,3789,3788,4059,4065,3790,3789,4062,4069,3791,3790,4065,
4066,3792,3791,4069,3795,3792,3793,3794,3788,3798,3799,3787,3785,3801,1694,1676,3791,3802,3796,3790,3792,3795,3802,3791,3143,3124,3801,3800,3789,3797,3798,3788,3790,3796,3797,3789,3003,3143,3800,3799,3105,3795,3794,3044,3777,3670,3674,3013,3805,3806,3804,3803,3739,3696,3805,3665,3803,3666,3665,3805,3837,3666,3803,3847,
3805,3696,3807,3806,3807,3696,3697,3748,3744,3743,3810,3811,3743,3742,3809,3810,3742,3741,3808,3809,3746,3745,3812,3813,3746,3813,3814,3747,2882,3815,3814,3028,3676,3818,3817,3678,3820,3592,3659,3821,3815,3816,3807,3748,3821,3659,2393,3588,3815,2880,3730,3816,3578,3675,3820,3821,3588,3587,3578,3821,3816,3730,3678,3817,
2882,3760,2880,3815,3806,3807,3816,3817,3767,3658,3823,3822,3817,3818,3804,3806,3592,3593,2419,3659,2413,2393,3659,2419,2393,2413,3018,3021,3021,3018,2384,2392,2341,2342,2392,2384,2342,2341,2285,2286,3564,3563,2286,2285,3563,3564,2247,2248,2246,2249,2248,2247,3538,3539,2249,2246,3706,3703,3726,3725,3706,3725,3723,3709,
3709,3723,3724,3712,3717,2866,3712,3724,3720,2865,2866,3717,3721,2867,2865,3720,3722,2868,2867,3721,3442,3439,3412,3409,3401,3402,3376,3375,3375,3376,3350,3349,3324,3323,3349,3350,3299,3298,3323,3324,3298,3299,3273,3272,3272,3273,3247,3246,3246,3247,3221,3220,3220,3221,3195,3194,3194,3195,3169,3168,4299,4300,3168,3169,
3539,3538,2245,2250,2868,3722,3714,2864,3719,2863,2864,3714,3713,2862,2863,3719,3718,2861,2862,3713,2861,3718,3716,2439,2439,3716,3715,2440,2434,3835,1730,237,3394,3410,3441,3648,3402,3403,3377,3376,3388,3380,3406,3414,3021,3768,3588,2393,3768,3021,2392,3740,2342,2343,3740,2392,2343,2342,2286,2287,3766,2321,2326,3022,
2346,2316,2321,3766,2290,2308,2316,2346,3831,3426,3441,3650,3833,3428,3425,3831,3831,3425,3424,3426,3426,3424,3830,3829,3829,3830,3431,3828,3828,3431,3427,3423,3832,3827,3423,3427,3827,3832,3429,3826,3430,3420,3826,3429,3422,3432,3420,3430,3433,3824,3432,3422,3824,3433,3421,3416,3416,3421,3825,3417,3419,3418,3417,3825,
3376,3377,3351,3350,3325,3324,3350,3351,3324,3325,3300,3299,3274,3273,3299,3300,3273,3274,3248,3247,3247,3248,3222,3221,3196,3195,3221,3222,3170,3169,3195,3196,4297,4299,3169,3170,3540,3539,2250,2253,3539,3540,2252,2249,2249,2252,2251,2248,3565,3563,2248,2251,3563,3565,2287,2286,3567,3552,2308,2290,3552,3567,2260,2283,
2261,2282,2283,2260,3543,3550,2282,2261,3550,3543,2262,2281,4288,4289,3173,3180,3199,3206,3180,3173,3225,3232,3206,3199,3232,3225,3251,3258,3277,3284,3258,3251,3284,3277,3303,3310,3310,3303,3328,3336,3354,3362,3336,3328,3362,3354,3380,3388,3676,3677,3839,3838,3803,3804,3846,3847,3818,3848,3846,3804,3818,3676,3838,3848,
3845,2557,2561,3777,2559,2562,2561,2557,2560,2596,2593,2548,2635,2542,2543,2639,2564,2554,2547,2565,3857,2542,2541,3858,2640,2594,3849,2541,3854,2560,2559,3855,2666,3851,3850,2660,2591,2660,3850,2555,3478,2589,2558,3852,3513,2587,2554,3853,2588,3478,3852,2547,2592,3513,3853,2553,2559,2560,2548,2562,2602,2634,2650,2604,
2671,2678,2634,2602,2678,2671,2600,2633,2598,2632,2633,2600,2596,2595,2632,2598,2560,3854,2595,2596,3845,3661,3662,2557,2559,2557,3662,3855,3661,3845,3836,3601,3601,3836,3837,3595,3595,3837,3847,3673,3673,3847,3846,3675,3675,3846,3848,3820,3838,3592,3820,3848,3592,3838,3839,3593,362,2543,3856,1752,2542,3857,3856,2543,
2541,3849,3859,3858,3600,3857,3858,3663,2650,3875,3873,2688,2679,2638,3866,3874,3876,3859,3849,3877,2637,2679,3874,3865,2594,2636,3864,3867,3849,2594,3867,3877,2636,2637,3865,3864,2650,2634,3866,3875,2688,3873,3872,2703,2703,3872,3863,2718,2718,3863,3862,2733,2733,3862,3861,2748,2748,3861,3860,2763,2763,3860,3871,2778,
2778,3871,3870,2793,2793,3870,3869,2808,2808,3869,3868,2823,2823,3868,3879,2838,2838,3879,3878,2853,3855,3876,3877,3854,3662,2544,2546,3660,3662,3660,3876,3855,3859,3876,3660,3599,2850,2844,3878,2856,2856,3878,2852,2855,2852,2851,2858,2857,2855,2852,2857,2854,2854,2857,707,710,2815,2823,2838,2830,2823,2815,2800,2808,
2808,2800,2785,2793,2793,2785,2770,2778,2778,2770,2755,2763,2740,2748,2763,2755,2748,2740,2725,2733,2733,2725,2710,2718,2718,2710,2695,2703,2703,2695,2606,2688,2604,2650,2688,2606,3840,3698,3593,3839,3841,3701,3698,3840,3842,3704,3701,3841,3843,3707,3704,3842,3844,3710,3707,3843,3783,2457,3710,3844,2457,3783,3782,2454,
2454,3782,3781,2455,2455,3781,3780,2456,3779,2430,2456,3780,2430,3779,3778,2429,2429,3778,3009,2427,2427,3009,3834,2428,2428,3834,3784,2433,2433,3784,3835,2434,3067,3068,3885,3886,3065,3066,3889,3890,3123,943,1789,3892,3064,3065,3890,3887,3063,3109,3891,3888,3147,3123,3892,3893,3068,3147,3893,3885,2989,3884,3888,3069,
3888,3884,2990,3063,3106,3046,3052,3107,3045,3106,3107,3051,4061,2467,3904,4070,3907,3906,3092,3114,3091,3092,3906,3905,3905,3906,3910,3909,4070,3904,3908,4071,3911,3910,3906,3907,3909,3910,3914,3913,4071,3908,3912,4072,3915,3914,3910,3911,3794,3793,3919,3920,4067,3045,3918,4073,2997,3044,3917,3916,3920,3917,3044,3794,
2997,3916,3043,2883,2991,3918,3045,3051,2986,3912,3908,2987,3904,2465,2987,3908,3913,2988,3084,3909,3091,3905,3111,3083,3111,3905,3909,3084,2465,3904,2467,2466,2983,3921,3912,2986,2975,3921,2983,2984,4266,4256,2989,2981,4255,4257,2991,2992,4267,4258,2975,3623,4238,4237,3932,3927,4269,4260,2982,3043,4270,4261,3917,3920,
4244,4243,3943,3934,4242,4245,3941,3942,4273,4263,3914,3915,4258,4271,3921,2975,4250,4249,3935,3925,4240,4251,3938,3930,4249,4246,3936,3935,4257,4265,3918,2991,4251,4241,3939,3938,4253,4244,3934,4074,4248,4238,3927,3933,4256,4268,3884,2989,4236,4239,3924,3931,4254,4252,3940,4075,3959,3958,3936,3937,3952,3946,3924,3930,
3944,3965,3943,3922,3942,3941,3963,3964,3935,3936,3958,3957,3953,3944,3922,3931,3933,3927,3949,3955,3930,3938,3960,3952,4074,3934,3956,4076,3948,3954,3932,3926,3951,3950,3928,3929,3950,3962,3940,3928,3938,3939,3961,3960,3927,3932,3954,3949,3931,3924,3946,3953,3925,3935,3957,3947,4075,3940,3962,4077,3945,3948,3926,3923,
3934,3943,3965,3956,3964,3961,3939,3942,3947,3957,3979,3969,4077,3962,3984,4079,3967,3970,3948,3945,3956,3965,3987,3978,3986,3983,3961,3964,3981,3980,3958,3959,3974,3968,3946,3952,3966,3987,3965,3944,3964,3963,3985,3986,3957,3958,3980,3979,3975,3966,3944,3953,3955,3949,3971,3977,3952,3960,3982,3974,4076,3956,3978,4078,
3970,3976,3954,3948,3973,3972,3950,3951,3972,3984,3962,3950,3960,3961,3983,3982,3949,3954,3976,3971,3953,3946,3968,3975,4146,4169,4000,4080,4175,4166,4005,4004,4174,4122,3998,3993,4181,4163,3990,3997,4180,4162,4001,3991,4145,4176,4006,4081,4169,4118,4009,4000,4117,4179,4007,4008,4162,4178,4002,4001,4161,4174,3993,3999,
4125,4175,4004,3996,4217,4207,4009,3988,4220,4217,3988,3997,4224,4213,3998,3992,4225,4214,3994,3995,4214,4215,4006,3994,4228,4224,3992,3989,4208,4226,4005,4008,4212,4219,4002,4003,4211,4227,3990,3996,4049,4041,4127,4148,4035,4045,4121,4032,4116,4129,4047,4053,4148,4158,4085,4049,4033,4137,4038,4034,4046,4052,4153,4128,
4152,4138,4039,4051,4041,4040,4126,4127,4052,4047,4129,4153,4147,4132,4087,4048,4149,4152,4051,4050,4084,4044,4120,4157,4034,4039,4138,4033,4051,4039,4028,4016,4050,4051,4016,4017,4053,4047,4020,4014,4082,4022,4045,4035,4035,4042,4025,4082,4018,4026,4041,4049,4021,4015,4052,4046,4048,4087,4010,4019,4023,4024,4043,4044,
4030,4029,4038,4037,4087,4036,4031,4010,4049,4085,4012,4018,4042,4043,4024,4025,4037,4040,4027,4030,4022,4031,4036,4045,4086,4053,4014,4011,4083,4028,4039,4034,4013,4023,4044,4084,4180,3969,3979,4162,4162,3979,3980,4178,3981,4123,4178,3980,4078,4146,4123,3981,4146,4078,3978,4169,4169,3978,3987,4118,3966,4124,4118,3987,
3786,3785,4054,4055,3787,3786,4055,4056,3113,3112,4057,4060,3113,4060,4061,3114,3112,3115,4058,4057,3121,994,1964,4064,3792,4066,4067,3793,3085,4058,4063,3086,3116,2425,4068,4064,2425,3086,4063,4068,3129,4054,1954,922,3049,4059,4056,3050,3048,4062,4059,3049,3047,4065,4062,3048,3046,4069,4065,3047,3106,4066,4069,3046,
3114,4061,4070,3907,3907,4070,4071,3911,3911,4071,4072,3915,3793,4067,4073,3919,4247,4253,4074,3937,4245,4254,4075,3941,3937,4074,4076,3959,3941,4075,4077,3963,3963,4077,4079,3985,3959,4076,4078,3981,4123,4146,4080,4003,4179,4145,4081,4007,4019,4012,4085,4048,4015,4020,4047,4052,4026,4027,4040,4041,4034,4038,4029,4083,
3975,4181,4124,3966,4181,3975,3968,4163,4208,4218,4091,4092,4209,4219,4093,4094,4210,4221,4096,4097,4211,4222,4098,4099,4229,4223,4100,4110,4222,4226,4107,4098,4221,4213,4102,4096,4220,4227,4108,4095,4216,4209,4094,4088,4230,4215,4106,4111,4223,4207,4089,4100,4212,4229,4110,4101,4218,4230,4111,4091,3996,3990,4163,4125,
3974,4125,4163,3968,4125,3974,3982,4175,4175,3982,3983,4166,3986,4117,4166,3983,4117,3986,3985,4179,3994,4006,4176,4177,4079,4145,4179,3985,4044,4043,4140,4120,4132,4135,4036,4087,4008,4005,4166,4117,4131,4116,4053,4086,3997,3988,4124,4181,3995,3994,4177,4167,4145,4079,3984,4176,3992,3998,4122,4168,3972,4177,4176,3984,
4003,4002,4178,4123,3988,4009,4118,4124,3973,4167,4177,3972,3989,3992,4168,4119,4161,3977,3971,4174,4174,3971,3976,4122,3970,4168,4122,3976,3967,4119,4168,3970,4037,4038,4137,4136,4032,4139,4042,4035,4139,4140,4043,4042,4048,4085,4158,4147,4139,4114,4115,4140,4045,4036,4135,4121,4032,4155,4114,4139,4155,4032,4121,4171,
4171,4121,4135,4113,4132,4160,4113,4135,4147,4150,4160,4132,4150,4147,4158,4173,4148,4151,4173,4158,4151,4148,4127,4144,4144,4127,4126,4143,4136,4112,4143,4126,4136,4126,4040,4037,4112,4136,4137,4165,4033,4156,4165,4137,4156,4033,4138,4164,4152,4133,4164,4138,4149,4130,4133,4152,4141,4128,4153,4134,4134,4153,4129,4142,
4116,4154,4142,4129,4131,4159,4154,4116,4172,4157,4120,4170,4170,4120,4140,4115,4203,4156,4164,4204,4197,4170,4115,4195,4011,4109,4088,4013,4191,4165,4156,4203,4192,4112,4165,4191,4011,4013,4084,4086,4196,4183,4184,4195,4199,4182,4184,4201,4172,4159,4131,4157,4187,4185,4183,4196,4198,4186,4185,4187,4194,4186,4150,4173,
4185,4193,4200,4183,4086,4084,4157,4131,4183,4200,4201,4184,4193,4205,4189,4200,4182,4197,4195,4184,4114,4196,4195,4115,4155,4187,4196,4114,4171,4198,4187,4155,4189,4203,4204,4188,4190,4199,4201,4188,4186,4194,4193,4185,4159,4197,4182,4154,4154,4182,4199,4142,4200,4189,4188,4201,4198,4171,4113,4160,4130,4141,4202,4133,
4190,4134,4142,4199,4202,4190,4188,4204,4194,4206,4205,4193,4133,4202,4204,4164,4206,4192,4191,4205,4205,4191,4203,4189,4206,4194,4173,4151,4186,4198,4160,4150,4112,4192,4144,4143,4192,4206,4151,4144,4090,4089,4207,4217,4095,4090,4217,4220,4103,4102,4213,4224,4105,4104,4214,4225,4104,4106,4215,4214,4109,4103,4224,4228,
4092,4107,4226,4208,4101,4093,4219,4212,4099,4108,4227,4211,4008,4007,4218,4208,4001,4002,4219,4209,3999,3993,4221,4210,3996,4004,4222,4211,4080,4000,4223,4229,4004,4005,4226,4222,3993,3998,4213,4221,3997,3990,4227,4220,3991,4001,4209,4216,4081,4006,4215,4230,4000,4009,4207,4223,4003,4080,4229,4212,4007,4081,4230,4218,
4101,4025,4024,4093,4110,4082,4025,4101,4082,4110,4100,4022,4022,4100,4089,4031,4090,4010,4031,4089,4095,4019,4010,4090,4019,4095,4108,4012,4099,4018,4012,4108,4018,4099,4098,4026,4026,4098,4107,4027,4092,4030,4027,4107,4030,4092,4091,4029,4111,4083,4029,4091,4083,4111,4106,4028,4104,4016,4028,4106,4105,4017,4016,4104,
4021,4097,4096,4015,4015,4096,4102,4020,4103,4014,4020,4102,4109,4011,4014,4103,4013,4088,4094,4023,4023,4094,4093,4024,3923,3926,4232,4233,3929,3928,4234,4231,3931,3922,4235,4236,4259,4268,4237,4238,3930,3924,4239,4240,3942,3939,4241,4242,3967,3969,4180,4119,4262,4271,4243,4244,4270,4272,4245,4242,3937,3936,4246,4247,
3922,3943,4243,4235,4264,4275,4249,4250,4269,4276,4251,4240,4275,4263,4246,4249,4119,4180,3991,3989,3928,3940,4252,4234,4276,4261,4241,4251,4277,4262,4244,4253,4274,4259,4238,4248,3926,3932,4237,4232,4267,4260,4239,4236,4278,4265,4252,4254,4273,4277,4253,4247,4272,4278,4254,4245,4233,4232,4256,4266,4231,4234,4257,4255,
4236,4235,4258,4267,4240,4239,4260,4269,4242,4241,4261,4270,4247,4246,4263,4273,4235,4243,4271,4258,4234,4252,4265,4257,4232,4237,4268,4256,4141,4130,4149,4128,2990,3884,4268,4259,4216,4228,3989,3991,3912,3921,4271,4262,3920,3919,4272,4270,2988,3913,4275,4264,3043,3916,4276,4269,3913,3914,4263,4275,4216,4088,4109,4228,
3916,3917,4261,4276,4072,3912,4262,4277,3894,2990,4259,4274,3623,2982,4260,4267,4073,3918,4265,4278,3915,4072,4277,4273,3919,4073,4278,4272,4202,4141,4134,4190,4159,4172,4170,4197,4050,4046,4128,4149,4017,4021,4046,4050,4021,4017,4105,4097,4225,4210,4097,4105,4210,4225,3995,3999,4167,4161,3999,3995,3973,3977,4161,4167,
3951,3955,3977,3973,3955,3951,3929,3933,4231,4248,3933,3929,4255,4274,4248,4231,4274,4255,2992,3894,3894,2992,3057,3896,3108,3901,3896,3057,3901,3108,3058,3895,3895,3058,3059,3899,3969,3967,3945,3947,3923,3925,3947,3945,4233,4250,3925,3923,4266,4264,4250,4233,4264,4266,2981,2988,2976,3084,2988,2981,3881,3111,3084,2976,
2979,3083,3111,3881,2980,3082,3083,2979,3880,2993,3082,2980,2977,2995,2993,3880,2978,2994,2995,2977,3883,3151,2994,2978,3882,3126,3151,3883,1778,862,3126,3882,3899,3059,3060,3898,3898,3060,3061,3897,3897,3061,3062,3900,3148,3903,3900,3062,3903,3148,3127,3902,3902,3127,936,1799,2209,2210,4279,4280,3161,3162,4281,4282,
3160,3161,4282,4283,3159,3160,4283,4284,3158,3159,4284,4285,3174,3157,4279,4286,3180,3179,4287,4288,2311,2272,4290,4291,3179,3178,4292,4287,3628,3173,4289,4305,3178,3177,4290,4292,3171,3172,4294,4295,3181,3176,4296,4291,3170,3171,4295,4297,3176,3175,4298,4296,3175,3174,4286,4298,3167,3168,4300,4301,3627,3166,4293,4306,
3164,3165,4302,4303,3156,3158,4285,4280,3163,3164,4303,4304,3162,3163,4304,4281,2242,2239,4293,4301,3172,3628,4305,4294,3165,3627,4306,4302,2250,2245,4300,4299,2253,2250,4299,4297,2281,2262,4289,4288,3835,3525,1406,1730,2426,227,220,2420,2704,540,523,2689,2667,493,494,2668,2685,513,495,2669,492,2666,2670,496,
2666,492,1747,3851,2665,491,724,2871,3682,2878,733,1572,3692,3735,1621,1581,3808,3741,1635,1706,2440,3715,1602,244,2707,537,554,2722,2692,520,537,2707,
],
[
-364,139,934,-324,141,942,-363,156,936,-322,154,945,-364,168,934,-322,166,945,-404,134,923,-405,148,922,-407,157,918,-441,123,898,-441,137,900,-449,145,897,-464,109,870,-471,118,865,-479,128,866,-468,103,855,-481,111,851,-492,117,842,-477,95,842,-486,101,832,-498,105,825,-477,
93,831,-489,94,821,-500,94,814,-475,86,826,-487,87,815,-498,85,810,-470,80,826,-482,77,814,-495,74,810,-462,71,838,-470,57,829,-478,47,820,-447,60,866,-451,45,854,-458,36,841,-417,52,897,-420,32,889,-424,21,879,-379,19,901,-376,28,912,-377,48,926,-331,18,
914,-329,28,920,-326,49,934,-285,22,917,-285,33,921,-287,53,928,-244,29,916,-249,39,917,-248,57,916,-192,49,906,-202,53,902,-218,64,899,-284,132,938,-279,146,938,-277,156,939,-247,118,928,-240,131,935,-235,139,939,-217,104,921,-209,115,924,-203,121,931,-189,90,899,
-179,94,908,-168,97,909,-183,83,892,-172,86,903,-164,88,904,-184,79,890,-170,75,901,-162,74,905,-192,70,891,-173,66,902,-164,64,905,-471,18,816,-434,3,847,-384,-7,878,-327,-8,897,-274,-4,906,-228,10,910,-168,43,909,-496,145,852,-513,126,826,-523,109,810,-525,
95,802,-526,84,801,-523,72,799,-498,39,800,-371,191,937,-317,191,948,-419,182,913,-463,165,888,-266,177,945,-225,158,947,-191,143,944,-152,110,921,-142,91,908,-141,74,907,-148,58,906,-192,103,916,-186,107,918,-203,96,912,-168,127,934,-130,124,930,-119,101,916,-118,80,
917,-127,63,917,-148,145,940,-106,128,949,-98,99,940,-101,74,937,-109,54,937,-125,154,958,-80,123,978,-74,86,968,-84,62,968,-92,36,967,-97,158,984,-66,-46,1077,-52,115,988,-49,80,989,-55,39,1005,-70,-1,1023,-66,147,992,-36,-35,1080,-28,113,998,-27,80,1007,
-31,42,1021,-37,7,1041,-32,138,998,0,-31,1082,0,107,1007,0,77,1013,0,44,1027,0,12,1046,0,127,1007,-484,9,811,-441,-12,838,-386,-22,867,-324,-23,891,-263,-15,902,-214,1,909,-146,44,914,-513,150,844,-533,132,819,-542,112,803,-544,97,797,-543,84,794,-539,
71,791,-513,33,795,-372,202,948,-311,203,962,-425,194,920,-472,176,886,-260,193,960,-213,177,957,-175,163,950,-561,121,796,-555,139,814,-535,160,842,-164,-163,976,-64,-135,1139,-31,-139,1164,0,-140,1167,-152,178,968,-116,183,991,-84,179,1006,-41,167,1005,0,169,1014,-373,215,
960,-303,216,981,-436,207,931,-498,187,888,-242,209,983,-191,193,983,-374,247,985,-287,244,1009,-451,236,948,-524,213,893,-216,235,1015,-155,209,1005,-121,-69,1013,-451,-33,833,-209,-204,950,-560,102,787,-560,83,784,-554,66,782,-578,132,786,-574,157,803,-558,186,835,-391,-46,860,
-428,-126,865,-580,107,775,-576,83,767,-571,57,768,-549,9,774,-153,-193,987,-95,-162,1118,-69,-169,1162,-40,-179,1190,0,-189,1197,-114,-162,1071,-186,-238,961,-369,290,1007,-273,297,1028,-459,279,957,-538,261,891,-169,294,1041,-113,232,1033,-602,151,762,-594,186,783,-581,226,823,-492,
-104,825,-95,-56,1049,-602,116,753,-598,81,746,-589,48,746,-570,-10,757,-533,-156,812,0,238,1031,-51,231,1030,-371,347,1001,-273,354,1025,-459,332,951,-542,308,882,-202,992,770,0,314,1040,-74,316,1049,-374,402,991,-273,409,1020,-460,381,934,-542,349,862,-172,358,1040,0,371,
1036,-72,361,1042,-172,417,1038,0,425,1035,-73,422,1033,-428,656,872,-319,693,926,-528,607,788,-591,527,678,-195,598,987,0,620,996,-93,611,990,-453,786,779,-332,846,838,-549,707,678,-614,609,564,-206,720,952,0,740,959,-98,735,957,-633,172,730,-625,212,755,-599,264,804,
-628,130,713,-625,83,708,-615,39,709,-596,-40,729,-656,188,678,-643,240,714,-610,300,779,-657,134,659,-691,221,416,-672,332,476,-641,436,569,-707,105,374,-717,-9,350,-715,-127,340,-676,-342,384,-672,374,372,-647,496,457,-654,532,387,-87,-343,1175,-81,-337,1194,-89,-320,1205,-100,
-291,1201,-102,-257,1188,-101,-200,1148,-128,-249,1125,-122,-199,1086,-159,-247,1010,-154,-223,1000,-170,-272,979,-94,-406,1047,-134,-384,1000,-147,-317,1104,-173,-361,959,-72,-209,1194,-42,-217,1215,0,-226,1219,-70,-286,1226,-34,-285,1242,0,-290,1248,-61,-320,1228,-28,-319,1244,0,-324,1249,-64,-359,
1177,-59,-360,1190,-53,-341,1217,-26,-348,1230,0,-350,1236,-47,-374,1157,-39,-382,1164,-39,-366,1196,-18,-375,1201,0,-376,1205,-49,-388,1119,-39,-401,1121,-24,-391,1156,-13,-398,1153,0,-400,1150,-62,-399,1082,-58,-426,1084,-22,-411,1114,-11,-418,1110,0,-422,1106,-158,-356,999,-167,-328,1040,
-127,-375,1011,-124,-342,1099,-130,-332,1103,-149,-340,1051,-135,-349,1060,-136,-362,1026,-146,-360,1011,-88,-349,1161,-69,-358,1163,-55,-369,1145,-55,-375,1113,-68,-380,1076,-88,-384,1046,-117,-402,1016,-113,-385,1020,-118,-312,1163,-173,-311,1027,-179,-337,975,-128,-278,1147,-164,-269,1019,-171,-281,988,-31,
-438,1092,-15,-445,1092,0,-449,1090,-120,-369,1028,-112,-344,1089,-123,-346,1061,-123,-363,1040,-90,-353,1141,-74,-357,1145,-65,-363,1132,-62,-364,1104,-72,-362,1071,-88,-367,1046,-107,-372,1030,-78,-551,1106,-47,-545,1106,-19,-562,1113,-147,-396,990,-97,-431,1052,-126,-425,1020,-283,-684,915,0,-563,
1117,-243,-613,977,-109,-335,1152,-106,-345,1139,-103,-348,1123,-114,-324,1163,-263,-634,946,-286,-668,917,-196,-732,973,-241,-714,943,-225,-521,995,-265,-700,925,-211,-571,1012,-212,-598,1009,-252,-551,980,-243,-596,985,-267,-622,946,-307,-668,907,-310,-692,905,-110,-354,1043,-105,-338,1082,-113,-341,1060,
-117,-357,1047,-89,-354,1127,-80,-352,1125,-71,-346,1119,-71,-344,1094,-78,-341,1068,-89,-356,1050,-100,-353,1043,-96,-338,1110,-95,-331,1079,-105,-333,1058,-87,-334,1106,-84,-332,1085,-91,-331,1059,-80,-335,1106,-281,-720,913,-255,-741,930,-201,-765,966,-276,-667,920,-271,-678,920,-256,-689,930,-237,
-701,949,-197,-720,979,-258,-637,946,-239,-623,973,-115,-572,1088,-180,-591,1039,-211,-605,1007,-235,-632,969,-208,-620,1003,-227,-637,965,-205,-628,996,-221,-642,954,-202,-637,981,-216,-644,948,-195,-639,972,-210,-644,936,-187,-641,962,-270,-662,921,-266,-674,922,-253,-640,943,-264,-661,922,-262,-670,
923,-244,-643,941,-254,-662,920,-254,-666,920,-235,-647,934,-250,-661,916,-252,-666,914,-231,-647,927,-250,-656,899,-253,-662,895,-227,-645,916,-221,-648,925,-221,-659,944,-225,-676,952,-231,-688,951,-250,-681,932,-246,-676,932,-238,-664,924,-238,-657,912,-241,-661,888,-228,-651,898,-179,-606,1034,
-177,-616,1025,-176,-631,1006,-50,-559,1114,-119,-588,1081,-118,-603,1069,-118,-624,1040,-22,-569,1119,0,-571,1121,-86,-565,1104,-87,-583,1096,-89,-600,1084,-90,-622,1051,-54,-582,1106,-58,-600,1094,-59,-622,1059,-25,-587,1111,-25,-603,1099,-30,-624,1064,0,-589,1113,0,-604,1100,0,-624,1066,-172,
-637,995,-116,-632,1024,-89,-634,1030,-56,-636,1038,-29,-637,1043,0,-637,1044,-177,-646,960,-184,-658,977,-192,-683,985,-195,-699,983,-140,-779,986,-145,-729,1010,-124,-649,1008,-129,-660,1016,-139,-686,1022,-143,-708,1019,-62,-791,994,-72,-741,1038,-58,-653,1034,-58,-660,1041,-66,-690,1051,-70,-712,
1050,0,-793,1000,0,-749,1054,0,-652,1048,0,-657,1053,0,-693,1058,0,-717,1061,-203,-633,986,-224,-639,960,-238,-645,939,-257,-660,921,-257,-667,922,-223,-668,950,-241,-670,931,-177,-623,1015,-119,-614,1055,-89,-613,1069,-59,-613,1078,-29,-615,1084,0,-615,1085,-187,-669,986,-131,-671,1022,
-62,-672,1048,0,-671,1056,-88,-639,1007,-111,-639,1001,-160,-638,980,-55,-648,1026,-120,-642,1006,-171,-638,938,0,-648,1002,-24,-645,1001,-53,-639,998,0,-646,1045,-214,-636,923,-178,-634,949,-254,-649,877,-265,-656,869,-227,-639,903,-254,-669,868,-223,-665,883,-87,-625,1002,-108,-622,993,-156,
-630,971,-63,-645,1008,-111,-639,990,-188,-652,903,0,-631,1006,-23,-626,1004,-54,-626,999,0,-652,1014,-228,-599,915,-183,-598,927,-289,-627,855,-302,-645,850,-246,-603,893,-271,-687,860,-237,-692,870,-70,-592,987,-100,-595,976,-152,-597,949,-73,-676,991,-126,-672,967,-201,-682,888,0,-600,
1003,-21,-593,997,-44,-592,994,0,-688,999,-231,-543,920,-191,-536,946,-292,-601,848,-309,-641,835,-251,-553,897,-273,-725,854,-235,-735,868,-66,-543,989,-95,-539,982,-155,-534,962,-71,-725,984,-134,-714,952,-195,-727,890,0,-546,999,-17,-547,996,-42,-545,992,0,-735,1006,-235,-485,922,
-190,-481,950,-297,-569,836,-318,-631,819,-259,-498,898,-274,-750,846,-233,-768,863,-63,-492,994,-91,-487,986,-155,-480,966,-68,-766,972,-137,-759,936,-191,-763,884,0,-499,1005,-16,-498,1000,-40,-492,997,0,-766,993,-240,-416,921,-194,-409,951,-315,-533,814,-333,-622,792,-267,-433,886,-279,
-781,818,-236,-809,833,-65,-415,989,-94,-415,985,-154,-408,969,-52,-831,913,-145,-814,875,-190,-812,847,0,-441,988,-15,-434,993,-35,-425,993,0,-839,905,-231,-335,839,-185,-317,852,-341,-489,761,-372,-593,733,-270,-359,823,-300,-785,749,-251,-828,756,-60,-303,896,-91,-300,888,-147,-310,
862,-70,-903,814,-144,-855,788,-199,-841,764,0,-339,893,-7,-328,900,-33,-314,900,0,-918,802,-233,-245,707,-197,-227,711,-373,-426,648,-393,-561,626,-283,-268,700,-326,-762,612,-270,-797,611,-66,-186,737,-98,-184,732,-162,-207,720,-72,-936,627,-160,-892,624,-222,-842,617,0,-236,738,
-6,-218,741,-36,-199,739,0,-975,640,-281,-192,494,-246,-167,495,-409,-390,462,-422,-530,438,-324,-229,487,-343,-755,437,-294,-802,430,-89,-129,504,-130,-124,503,-204,-151,494,-85,-955,446,-173,-920,442,-246,-874,436,0,-186,520,-8,-166,510,-48,-144,507,0,-986,449,-284,-239,257,-244,
-215,261,-421,-413,224,-408,-518,211,-330,-276,250,-346,-724,210,-322,-800,186,-92,-176,267,-132,-175,266,-206,-201,257,-89,-1080,93,-198,-937,71,-284,-889,118,0,-217,290,-17,-200,282,-54,-186,271,0,-1094,100,-251,-336,49,-210,-320,56,-379,-447,13,-362,-507,-17,-298,-359,38,-249,-643,
-38,-240,-741,-44,-80,-293,67,-108,-297,70,-170,-319,74,-74,-876,-41,-131,-851,-47,-193,-808,-40,0,-314,89,-18,-306,77,-43,-298,70,0,-888,-37,-175,-465,-63,-163,-440,-63,-265,-494,-78,-246,-534,-76,-193,-472,-65,-193,-588,-73,-174,-608,-70,-60,-433,-63,-85,-451,-61,-132,-433,-65,
-51,-643,-72,-95,-631,-65,-143,-626,-76,0,-462,-41,-19,-457,-43,-36,-436,-61,0,-636,-56,-280,-597,950,-331,-668,895,-296,580,965,-402,554,926,-492,512,853,-574,451,770,-690,208,519,-697,112,485,-672,299,575,-641,378,674,-195,-807,952,-140,-824,971,-62,-835,987,0,-825,994,-327,
-701,887,-76,-1135,790,-156,-1123,765,-138,-873,962,-299,-745,898,-261,-771,920,-73,-894,1000,0,-1125,846,0,-900,1022,-197,-847,922,-581,-616,505,-613,-527,417,-543,-807,463,-649,-481,-18,-597,-731,144,-564,-832,189,-525,-898,255,-480,-946,334,-377,-1024,504,-73,-1160,726,-570,-790,-28,-154,-1144,
701,0,-1135,794,-612,-719,-121,-564,-895,-72,-605,-837,-170,-567,-1028,-109,-608,-973,-207,-580,-1175,-144,-626,-1118,-242,-633,-1301,-188,-660,-1244,-287,-689,-1405,-250,-730,-1331,-348,-781,-1471,-307,-820,-1409,-404,-507,-919,98,-537,-862,41,-481,-1007,64,-534,-953,4,-493,-1118,25,-540,-1074,-37,-519,-1255,-6,
-561,-1214,-70,-552,-1395,-48,-602,-1348,-113,-633,-1504,-100,-662,-1458,-174,-759,-1526,-226,-469,-970,156,-473,-1289,58,-507,-1430,26,-572,-1554,-17,0,-1158,726,-74,-1189,570,-151,-1178,540,0,-1193,580,-345,-1074,355,-67,-1209,424,-139,-1206,411,0,-1208,423,-314,-1135,291,-59,-1307,342,-124,-1301,330,0,
-1312,356,-284,-1228,235,-62,-1464,346,-252,-1406,253,-125,-1451,326,0,-1468,355,-309,-1381,209,-280,-1552,211,-336,-1531,178,-203,-1568,243,-186,-1429,282,-618,-783,-304,-613,-920,-342,-611,-1064,-378,-662,-1173,-418,-738,-1269,-460,-829,-1354,-508,-561,-733,-442,-568,-871,-472,-596,-1004,-501,-635,-1129,-534,-707,-1245,
-560,-788,-1344,-607,-465,-705,-569,-481,-838,-576,-522,-968,-599,-567,-1093,-618,-643,-1221,-651,-734,-1333,-698,-383,-679,-648,-388,-804,-667,-428,-940,-684,-467,-1065,-702,-553,-1210,-730,-649,-1338,-778,-301,-650,-732,-313,-779,-737,-342,-918,-755,-363,-1051,-771,-447,-1217,-808,-540,-1363,-856,-225,-615,-795,-234,-751,-796,
-250,-893,-810,-266,-1045,-823,-322,-1220,-871,-408,-1384,-916,0,-570,-850,0,-707,-838,0,-848,-849,0,-1028,-864,0,-1239,-882,0,-1444,-951,-740,-139,123,-799,350,-196,-580,984,-581,-480,1067,-627,-771,603,-317,-744,720,-411,-786,239,-169,-709,-374,69,-737,-10,190,-734,-128,173,-700,-365,155,-729,
119,214,-701,241,285,-786,278,-98,-791,198,-230,-793,114,-290,-751,-98,-307,-777,-17,-314,-671,942,-246,-455,1177,-305,0,1283,-314,-552,1101,-276,0,1291,53,0,1257,310,-358,1178,277,-658,-446,-120,-642,-658,-251,-597,-586,-397,-491,-573,-551,-405,-561,-644,-309,-528,-742,-224,-507,-798,-377,-1008,
581,-490,-921,422,-541,-867,345,-584,-797,276,-619,-695,232,-380,455,975,-314,-779,872,-266,-819,901,-38,-263,1237,-292,-492,943,-540,-63,782,-578,-107,765,-498,-6,806,-532,26,789,-467,-65,831,-519,-28,794,-151,-80,975,-408,-85,861,-113,9,959,-640,-432,394,-641,-522,80,-655,-567,213,
-236,-1107,642,-233,-1073,764,-493,-880,528,-303,-1033,709,-372,-988,651,-159,-1106,812,-78,-1122,840,-311,-1067,572,-235,-1090,713,-307,-1050,647,-287,-1111,422,-261,-1166,343,-204,-1190,382,-222,-1148,486,-441,-998,216,-405,-1321,121,-449,-1478,98,-677,-390,-19,-666,-399,-199,0,-451,-882,-718,-177,-349,-659,
-189,-505,-576,-158,-645,-499,-128,-786,-392,-110,-887,-291,-96,-950,0,-89,-1059,-736,-101,-368,-683,-84,-542,-596,-50,-678,-515,-10,-825,-405,16,-917,-307,29,-987,0,34,-1107,-752,-20,-380,-688,51,-577,-608,91,-710,-518,131,-852,-422,158,-950,-326,174,-1021,0,189,-1136,-781,171,-366,-707,309,
-567,-637,386,-719,-552,444,-857,-464,479,-944,-375,513,-1006,0,547,-1137,-789,300,-276,-769,513,-443,-698,625,-563,-623,719,-680,-520,805,-781,-427,883,-845,0,984,-923,-393,1206,28,-513,1128,28,-484,1106,268,-624,659,491,-626,1000,6,-712,800,-9,-567,778,614,-734,793,-213,-757,660,-150,
-783,384,-111,-460,875,707,-334,944,749,-206,888,864,0,919,868,-94,911,869,-678,788,156,-595,989,235,-737,651,-5,-712,633,112,-73,-1178,662,-153,-1161,629,0,-1179,669,-647,-562,-156,-233,-1125,565,-305,-1084,495,-366,-1042,425,-623,-619,-52,-598,-693,29,-570,-787,87,-504,-921,191,-463,
-968,264,-538,-866,139,-667,-502,-263,-693,-199,-409,-716,-104,-449,-739,13,-471,-767,229,-446,-782,382,-328,-767,489,-112,-582,918,408,-650,755,296,-691,608,217,-465,1049,476,0,1187,532,-89,1021,778,0,1035,779,-340,1121,498,-108,-1432,-947,-76,-568,-856,-77,-709,-849,-88,1178,532,-184,968,
-901,-139,555,-1087,-71,-453,-874,-135,1281,52,-196,1264,-319,-122,189,-1112,-110,36,-1080,-95,-87,-1019,-97,1246,316,-77,-1035,-866,-77,-859,-850,-80,-1237,-884,-437,-1042,121,-407,-1061,176,-426,-1155,84,-381,-1172,141,-240,-1265,283,-187,-1289,312,-154,-583,-836,-207,-1227,-886,-225,1228,297,-153,-472,-843,
-200,-89,-999,-161,-874,-837,-258,-1410,-938,-266,537,-1051,-234,184,-1070,-216,33,-1033,-326,939,-891,-314,1237,-318,-170,-1038,-853,-261,1254,43,-154,-723,-827,-204,1159,534,-364,139,910,-327,137,919,-402,134,899,-433,124,868,-453,116,842,-464,106,830,-467,99,822,-470,94,818,-469,90,818,-463,
84,817,-454,78,831,-433,68,855,-411,60,881,-373,59,906,-330,57,916,-292,63,912,-256,65,899,-232,71,889,-285,130,917,-250,116,910,-232,106,910,-225,94,900,-219,87,897,-219,81,893,-227,77,891,-228,99,906,-367,137,890,-327,137,900,-407,132,872,-434,127,846,-452,117,
824,-462,112,814,-467,104,806,-466,99,802,-466,94,799,-467,90,797,-459,79,806,-434,66,828,-411,63,856,-376,57,883,-326,59,896,-291,60,894,-250,68,877,-235,74,870,-281,131,899,-246,120,892,-230,113,884,-226,98,881,-221,91,878,-220,86,877,-225,82,874,-230,104,881,
-366,184,903,-323,184,913,-407,176,885,-434,163,863,-456,147,843,-471,131,828,-479,119,819,-483,106,813,-485,92,813,-484,80,800,-470,54,816,-449,34,836,-420,15,856,-371,10,875,-315,-2,898,-270,6,893,-238,19,883,-206,40,868,-273,174,913,-235,156,903,-208,136,888,-186,
103,864,-184,88,858,-185,75,856,-191,60,862,-193,117,876,-366,225,870,-318,225,878,-407,208,854,-437,191,836,-460,171,822,-477,151,810,-487,131,801,-494,111,797,-496,94,794,-493,79,792,-479,44,800,-461,18,811,-426,-9,826,-378,-27,841,-313,-36,847,-263,-24,844,-230,-9,
836,-192,24,828,-265,215,878,-220,189,869,-192,160,857,-171,111,839,-169,92,835,-170,73,831,-178,51,828,-176,134,845,-363,249,833,-313,250,837,-406,232,822,-436,209,808,-459,189,797,-478,168,786,-489,144,776,-495,120,770,-496,98,767,-493,79,764,-479,40,765,-460,13,773,
-428,-18,783,-377,-41,791,-311,-51,796,-260,-36,797,-225,-20,796,-188,15,795,-261,242,836,-214,211,831,-182,180,821,-160,119,806,-159,97,802,-161,74,797,-170,47,796,-168,148,814,-359,259,801,-310,260,804,-400,244,793,-432,221,784,-454,202,772,-472,178,763,-484,153,755,-490,
126,748,-491,102,745,-489,82,740,-474,43,740,-455,12,744,-422,-17,749,-375,-43,754,-311,-53,760,-258,-40,763,-225,-22,765,-187,13,767,-258,250,803,-214,222,799,-182,191,792,-157,126,781,-156,101,778,-159,75,773,-169,47,770,-164,158,786,-355,263,774,-156,105,759,-396,250,
770,-185,197,769,-451,207,753,-466,183,745,-486,130,732,-488,106,728,-257,-36,738,-469,43,721,-450,16,722,-420,-13,724,-372,-38,727,-309,-49,732,-484,84,723,-226,-20,742,-188,16,746,-479,158,738,-215,228,773,-257,255,776,-428,227,763,-158,133,761,-308,264,776,-159,79,755,
-169,49,750,-166,165,766,-351,263,750,-158,110,741,-389,250,748,-189,201,748,-444,210,735,-461,187,728,-477,136,716,-478,111,711,-257,-29,714,-462,51,702,-445,22,701,-415,-6,700,-368,-30,702,-307,-41,708,-478,87,707,-226,-14,721,-189,20,726,-472,162,722,-218,229,750,-259,
254,751,-420,230,741,-160,137,742,-306,262,751,-160,84,737,-170,54,732,-171,170,745,-346,259,726,-163,114,719,-383,250,724,-195,202,724,-436,211,714,-453,190,710,-468,142,697,-470,118,693,-258,-17,689,-453,59,683,-436,32,679,-407,6,676,-363,-16,677,-305,-26,682,-467,95,
689,-230,-4,697,-192,28,704,-463,167,704,-223,228,725,-261,250,726,-413,230,719,-168,142,720,-304,259,726,-165,89,716,-175,60,710,-177,173,722,-342,249,695,-176,121,690,-374,241,694,-208,200,695,-421,207,686,-438,188,684,-452,145,673,-452,123,668,-264,3,661,-438,70,657,
-421,48,652,-396,23,649,-356,3,649,-306,-4,654,-451,102,665,-236,13,668,-203,42,675,-448,168,678,-233,222,695,-267,240,695,-400,225,691,-181,147,691,-305,248,695,-178,98,687,-187,71,681,-191,174,693,-353,85,608,-344,73,609,-338,62,611,-316,59,611,-360,117,607,-299,
74,609,-287,92,607,-358,158,615,-295,191,628,-306,198,632,-343,191,628,-277,152,615,-315,205,636,-275,123,610,-279,107,608,-281,167,619,-360,104,607,-293,82,608,-246,52,634,-416,98,632,-222,172,652,-217,88,642,-209,110,646,-309,228,659,-214,149,651,-380,210,655,-282,221,
656,-256,207,655,-417,166,645,-231,66,636,-260,42,631,-419,111,634,-310,29,626,-347,36,625,-375,51,625,-396,68,627,-408,86,630,-279,35,629,-420,128,636,-420,147,640,-330,-1556,-996,-140,-1570,-997,-494,-1526,-982,-643,-1482,-927,-763,-1445,-853,-826,-1433,-759,-881,-1425,-660,-943,-1437,-555,
-946,-1486,-448,-914,-1546,-352,-391,-1507,140,-360,-1354,168,-336,-1198,188,-361,-1093,234,-396,-1033,284,-418,-1005,344,-429,-986,419,-435,-964,504,-437,-937,589,-337,-750,858,-315,-724,889,-302,-710,903,-265,-684,924,-258,-679,926,-254,-674,926,-251,-669,924,-248,-666,919,-247,-661,908,-249,-660,889,-260,
-665,870,-287,-665,854,-289,-682,845,-293,-693,835,-305,-705,809,-340,-695,744,-376,-661,620,-383,-644,435,-367,-615,209,-304,-572,-37,-219,-560,-75,-230,-483,-72,-338,-403,26,-375,-345,238,-366,-310,475,-339,-336,673,-307,-420,794,-290,-482,852,-276,-534,867,-269,-575,871,-267,-613,874,-239,-643,
889,-238,-649,903,-241,-654,917,-246,-653,923,-250,-652,926,-256,-652,926,-263,-650,928,-271,-653,927,-289,-645,921,-306,-635,915,-690,120,538,-684,202,568,-667,282,626,-632,351,720,-564,419,809,-478,469,886,-390,503,953,-285,523,986,-184,540,1007,-86,551,1008,0,559,1011,-322,146,944,
-362,148,936,-401,140,925,-439,128,899,-466,114,867,-474,108,857,-479,99,840,-480,95,829,-478,87,821,-474,79,821,-465,66,835,-450,54,863,-418,44,897,-377,39,921,-327,39,927,-285,43,928,-250,46,918,-208,58,902,-281,138,940,-243,125,932,-215,109,924,-188,91,906,-178,
86,898,-176,78,895,-181,70,896,-196,99,916,-158,60,907,-234,147,943,-201,130,937,-410,163,913,-485,138,861,-501,121,835,-509,106,818,-511,94,808,-512,83,806,-487,42,810,-506,72,806,-381,7,888,-428,12,862,-330,5,905,-282,9,912,-182,44,910,-239,19,913,-462,27,
828,-179,115,926,-152,75,906,-160,102,914,-155,89,906,-275,161,941,-365,173,932,-319,170,944,-452,151,892,-353,-218,905,-96,-308,1204,-182,-314,961,-31,-299,1244,-68,-303,1229,0,-306,1248,-174,-293,1020,-183,-309,977,-125,-296,1158,-202,-113,938,-282,-151,917,-328,-121,891,-226,-84,911,
-32,-88,1124,0,-87,1127,-65,-91,1115,-494,-242,836,-553,-205,787,-251,-263,941,-286,-329,937,-171,-259,973,-71,-258,1219,-20,-475,1088,0,-477,1087,-101,-470,1061,-38,-469,1086,-248,-363,944,-488,64,811,-476,68,819,-466,74,833,-222,48,908,-230,60,902,-216,39,909,-193,26,909,-512,
57,799,-176,21,913,-531,55,793,-161,-58,944,-563,38,768,-132,-173,1024,-580,21,747,-105,-23,998,-604,0,716,-704,-232,352,-138,-207,1034,-145,-241,1056,-156,-299,1095,-152,-262,1073,-728,-279,98,-717,-254,159,-547,48,785,-131,-38,965,-461,82,823,-242,68,890,-464,83,800,-240,72,
870,-478,68,806,-221,29,875,-488,63,795,-210,5,832,-488,62,764,-205,-5,796,-484,63,739,-205,-7,765,-478,64,721,-206,-5,743,-470,70,704,-207,0,723,-463,77,686,-211,9,701,-447,85,663,-219,24,671,-409,181,648,-397,196,652,-236,190,654,-359,222,657,-208,128,649,
-337,228,660,-468,70,826,-226,54,907,-499,60,806,-207,31,911,-158,-282,1083,-155,6,918,-469,-182,853,0,-265,1244,-141,-472,1041,-204,-401,956,-188,-481,1012,-65,-467,1077,-192,-315,954,-367,-545,896,-338,-468,921,-357,-713,860,-359,-673,874,-330,-626,905,-304,-573,943,-217,-294,948,-301,
-236,928,-332,-303,922,-326,-560,924,-386,-283,900,-526,-378,749,-578,-325,696,-544,-451,692,-593,-389,626,-366,-621,884,-390,-679,848,-82,-958,1003,-148,-939,961,-208,-907,910,-267,-866,867,-329,-813,845,0,-958,1021,-358,-779,828,-380,-727,828,-287,-955,825,-228,-1000,866,-163,-1038,912,-82,-1061,
947,-417,-777,756,-391,-843,755,0,-1068,957,-342,-900,786,-431,-619,815,-434,-698,778,-603,-155,738,-633,-264,645,-629,-313,570,-628,-85,694,-659,-191,597,-667,-236,531,-634,-35,665,-676,-121,559,-684,-159,494,-640,15,647,-685,-47,531,-689,-78,465,-651,71,646,-691,35,521,-698,17,466,
-417,604,899,-583,489,725,0,677,982,-97,671,974,-202,659,969,-703,106,429,-310,635,945,-513,562,824,-691,214,467,-675,315,524,-644,406,622,-704,-106,404,-709,2,408,-692,-197,418,-670,-282,450,-636,-364,482,-605,-447,533,-413,-687,816,-568,-533,618,-251,-33,900,-279,-915,846,0,
-1025,997,-405,-751,792,-224,-963,892,-83,-1020,979,-161,-1000,944,-378,-809,791,-332,-865,810,-400,-616,857,-320,-46,886,-81,-1090,916,-163,-1068,881,-231,-1030,835,-294,-984,796,-353,-931,755,0,-1097,925,-404,-874,719,-437,-807,712,-456,-709,722,-546,654,747,-604,566,626,-442,713,835,-327,760,
896,-669,352,428,-644,464,518,-722,-144,291,-726,-18,300,-713,102,323,-682,-392,305,-693,228,366,-590,-727,388,-629,-630,336,-654,-510,313,0,817,926,-96,812,927,-206,794,923,-705,-271,299,-125,26,936,-195,-11,906,-315,-78,886,-245,-173,932,-184,-133,956,-132,-140,1015,-142,-108,998,
-111,-131,1059,-116,-99,1041,-92,-132,1103,-90,-94,1088,-269,-517,961,-467,426,913,-548,385,838,-621,329,754,-659,265,666,-676,199,616,-680,126,589,-178,479,1024,0,-275,-971,-85,-281,-955,-177,-291,-923,-256,-310,-862,-345,-330,-786,-451,-350,-672,-534,-371,-565,-622,-365,-452,-668,-351,-360,-674,
-304,-287,-673,-358,-258,-664,-428,-333,-510,-462,-549,-427,-456,-646,-325,-431,-748,-237,-405,-819,-165,-382,-886,-80,-364,-916,0,-359,-927,-609,-453,-437,-384,-455,888,-429,-441,846,-408,-542,855,-447,-530,804,-463,-617,761,-79,-1109,879,-160,-1089,848,-231,-1053,803,-298,-1011,757,-365,-961,708,0,-1116,
886,-428,-902,665,-472,-837,630,-516,-703,609,-509,-591,698,-489,-502,752,-476,-421,798,-232,-55,899,-431,-264,871,-400,-196,881,-170,-27,917,-140,-11,939,-358,95,607,-307,67,609,-359,131,608,-359,144,610,-355,171,619,-349,181,622,-287,180,623,-337,199,633,-274,138,613,-331,205,636,
-278,466,1009,-80,490,1023,0,496,1024,-271,-430,944,-312,-397,931,-509,-307,793,-567,-258,752,-622,-201,705,-645,-137,648,-661,-80,611,-669,-18,588,-675,53,577,-242,-470,973,-408,-350,885,-360,-371,912,-456,-342,842,-112,-557,1083,-142,-749,995,-62,-762,1010,0,-770,1010,-276,-692,917,-278,
-651,927,-183,-584,1035,-178,-553,1030,0,-522,1087,-20,-520,1089,-44,-509,1090,-72,-514,1087,-107,-526,1081,-112,-412,982,-110,-484,978,-114,-537,970,-116,-599,959,-150,-597,1059,-151,-609,1049,-147,-627,1025,-152,-581,1065,-166,-190,265,-168,-136,500,-115,-187,729,-108,-304,881,-123,-628,984,-129,-636,
997,-149,-618,1037,-145,-636,1012,-148,-538,1056,-149,-571,1061,-104,-451,-61,-139,-305,68,-682,877,-495,0,1175,-670,-780,443,-230,-205,1147,-665,-339,1123,-663,-794,164,-266,-395,684,-976,-481,654,-888,-729,411,-512,-792,242,-328,-586,592,-791,-659,508,-651,0,773,-1056,-780,312,-396,-162,757,-1041,
-288,720,-1015,-787,71,-306,-696,189,-592,-766,114,-377,-442,315,-966,-535,287,-873,-620,245,-736,0,368,-1134,-348,338,-1035,-753,129,-472,-131,365,-1113,-248,355,-1082,-679,403,307,-750,499,-9,-733,488,78,-716,467,161,-713,267,229,-774,379,-30,-763,368,33,-748,344,102,-742,123,151,-782,
285,-41,-774,274,12,-762,245,67,-675,-392,-93,-681,-360,-159,-731,-160,-292,-696,-278,-239,-685,-316,-207,-745,-20,139,-763,-163,38,-886,195,-121,-795,-338,-15,-846,155,-56,-898,172,-174,-904,91,-251,-876,-91,-268,-892,-22,-281,-821,-367,-50,-765,-286,15,-904,132,-221,-901,42,-270,-758,-18,
47,-814,123,-29,-786,88,-1,-773,60,20,-819,-378,-93,-833,-357,-121,-857,-165,-252,-856,-261,-192,-848,-298,-155,-756,-81,47,-767,-160,10,-909,159,-113,-798,-310,-32,-869,123,-55,-932,149,-161,-954,64,-232,-918,-99,-274,-932,-41,-272,-832,-343,-65,-770,-255,1,-949,104,-206,-952,25,-250,
-763,-37,20,-841,96,-27,-811,61,-6,-785,32,5,-842,-362,-89,-853,-345,-129,-897,-174,-250,-886,-261,-188,-876,-288,-159,-760,-88,20,-781,-154,-10,-885,117,-117,-790,-279,-38,-850,94,-63,-906,113,-160,-918,54,-219,-921,-107,-249,-918,-46,-248,-819,-298,-62,-773,-240,-11,-914,90,-194,-918,
17,-237,-765,-52,5,-830,70,-34,-810,37,-15,-792,12,-5,-847,-310,-93,-867,-302,-128,-913,-156,-235,-891,-230,-185,-884,-272,-146,-764,-94,-1,-784,-138,-53,-850,92,-117,-788,-238,-42,-805,77,-75,-872,90,-152,-892,32,-191,-911,-112,-214,-912,-62,-210,-828,-253,-53,-758,-211,-31,-884,65,
-170,-902,-3,-200,-764,-71,-15,-808,45,-51,-806,14,-31,-796,-8,-19,-834,-260,-79,-846,-235,-106,-907,-134,-212,-874,-186,-174,-852,-217,-137,-760,-103,-26,-748,-119,-53,-827,13,-108,-729,-213,-64,-794,8,-88,-851,10,-120,-880,-10,-146,-881,-93,-180,-885,-67,-174,-796,-220,-77,-722,-193,-53,
-867,4,-133,-888,-34,-161,-761,-81,-37,-783,-4,-71,-791,-21,-55,-787,-40,-45,-816,-209,-87,-804,-200,-112,-871,-118,-182,-833,-164,-158,-810,-187,-131,-754,-98,-41,-767,-77,-60,-787,-115,-167,-810,-136,-174,-772,-69,-48,-750,-97,-52,-770,-182,-150,-793,-160,-167,-823,-112,-177,-750,-186,-137,-738,
-192,-121,-785,-52,-55,-788,-36,-66,-787,-21,-74,-759,-86,-48,-861,-46,-151,-849,-23,-128,-713,-163,-65,-727,-194,-101,-850,-72,-168,-838,-92,-176,-858,-31,-139,-836,-18,-115,0,-189,-1008,-90,-190,-993,-184,-197,-950,-276,-206,-905,-571,850,525,-461,976,630,-375,-222,-843,-634,709,403,-670,572,
308,-479,-244,-735,0,1129,668,-334,1040,642,-84,1117,667,-553,-266,-599,-681,-280,-381,-697,-243,-322,-200,1089,660,-637,-279,-467,-696,437,237,-723,310,165,-750,199,111,-712,-221,-269,-761,30,38,-857,-210,-231,-769,6,15,-897,-205,-230,-772,-14,0,-903,-195,-212,-779,-38,-14,-892,-166,-195,
-776,-61,-39,-852,-140,-173,-797,-16,-85,-717,-182,-76,-820,-16,-102,-739,-112,-64,-789,37,-83,-755,-99,-34,-759,-123,-54,-870,-162,-158,-847,-184,-123,-797,-4,-46,-783,20,-65,-733,-207,-45,-892,13,-163,-903,-19,-178,-833,-207,-75,-813,-219,-68,-761,-78,-30,-792,-28,-36,-877,35,-146,-861,
46,-130,-912,-99,-194,-910,-64,-192,-913,-124,-193,-838,-193,-100,-740,-228,-52,-834,49,-109,-778,-54,-29,-898,-145,-176,-758,-133,-152,-746,-104,-78,-757,-71,-82,-761,-60,-94,-821,-32,-119,-860,-237,-140,-761,-101,-17,-859,110,-122,-785,-38,-87,-758,-88,-61,-885,74,-187,-796,0,-11,-789,-144,
-35,-816,-274,-59,-738,-162,-146,-725,-171,-127,-825,-51,-146,-827,-36,-127,-780,-65,-160,-812,-30,-109,-734,-113,-78,-777,-72,-163,-785,-49,-141,-749,-99,-69,-757,-152,-156,-777,-135,-163,-794,-97,-171,-774,-63,-70,-779,-50,-80,-778,-55,-151,-797,-44,-129,-743,-146,-146,-732,-150,-134,-890,-180,-208,
-782,-27,-6,-720,-129,-84,-721,-171,-99,-815,-68,-163,-724,-125,-90,-719,-149,-112,-805,-84,-173,-829,-42,-137,-796,-41,-119,-756,-82,-74,-776,-98,-161,-792,-33,-94,-717,-149,-87,-795,-39,-111,-732,-115,-86,-895,6,-228,-820,57,-45,-794,-256,-39,-778,-83,-162,-771,-117,-156,-856,-263,-115,-902,
-59,-228,-875,105,-160,-768,-63,-6,-774,-48,-99,-753,-94,-75,-787,-39,-100,-719,-137,-100,-891,43,-212,-839,-281,-89,-903,-145,-222,-905,-115,-230,-807,21,-24,-871,-210,-178,-832,86,-73,-765,-224,-22,-759,-54,-125,-747,-84,-113,-748,-70,-121,-743,-103,-103,-734,-118,-95,-748,-93,-88,-758,-76,
-146,-760,-91,-145,-761,-59,-147,-764,-107,-147,-751,-127,-143,-743,-110,-117,-729,-127,-107,-749,-67,-107,-745,-78,-97,-762,-52,-112,-743,-107,-85,-762,-55,-138,-750,-89,-128,-752,-73,-134,-765,-63,-155,-768,-91,-154,-766,-77,-155,-750,-111,-132,-732,-132,-119,-756,-101,-30,-854,-199,-129,-787,39,-59,
-905,-8,-190,-832,-228,-58,-794,-18,-28,-881,55,-162,-915,-110,-207,-910,-131,-203,-787,61,-81,-775,-133,-56,-881,-172,-168,-804,8,-39,-751,-207,-36,-892,28,-179,-846,-224,-70,-762,-75,-22,-866,76,-143,-914,-66,-202,-851,-212,-97,-766,-230,-48,-842,73,-114,-779,-47,-21,-897,-157,-187,-855,
-11,-244,-853,153,-169,-829,158,-122,-845,-89,-248,-761,-165,57,-754,-291,26,-869,114,-207,-867,87,-222,-769,-358,4,-786,-383,-41,-803,-355,-116,-802,-290,-142,-757,-68,69,-758,8,72,-807,-254,-171,-782,123,5,-770,97,35,-865,48,-237,-794,137,-31,-809,145,-65,-789,-381,-80,-829,-158,
-223,-761,63,58,-819,-203,-200,-803,-10,-261,-792,140,-187,-791,-87,-263,-746,-153,84,-805,89,-237,-733,-355,18,-750,-344,-111,-755,49,99,-771,183,8,-776,186,-82,-771,-159,-240,-781,160,-136,-739,-288,52,-797,115,-216,-741,-385,-25,-752,-292,-141,-749,-46,98,-756,-259,-189,-764,156,48,
-804,49,-248,-770,192,-36,-736,-371,-65,-761,115,80,-763,-209,-213,-325,140,930,-364,140,927,-469,98,832,-465,105,848,-459,110,858,-437,124,886,-403,134,913,-283,130,927,-197,80,890,-208,74,884,-224,69,893,-205,92,897,-210,100,908,-196,85,894,-459,75,837,-252,64,909,-287,
61,922,-220,106,913,-328,58,926,-247,118,918,-374,56,923,-416,60,891,-442,65,862,-467,84,825,-469,91,822,-471,94,825,-234,65,897,-462,79,831,364,139,934,324,141,942,363,156,936,322,154,945,364,168,934,322,166,945,404,134,923,405,148,922,407,157,918,441,123,
898,441,137,900,449,145,897,464,109,870,471,118,865,479,128,866,468,103,855,481,111,851,492,117,842,477,95,842,486,101,832,498,105,825,477,93,831,489,94,821,500,94,814,475,86,826,487,87,815,498,85,810,470,80,826,482,77,814,495,74,810,462,71,838,
470,57,829,478,47,820,447,60,866,451,45,854,458,36,841,417,52,897,420,32,889,424,21,879,379,19,901,376,28,912,377,48,926,331,18,914,329,28,920,326,49,934,285,22,917,285,33,921,287,53,928,244,29,916,249,39,917,248,57,916,192,49,906,202,
53,902,218,64,899,284,132,938,279,146,938,277,156,939,247,118,928,240,131,935,235,139,939,217,104,921,209,115,924,203,121,931,189,90,899,179,94,908,168,97,909,183,83,892,172,86,903,164,88,904,184,79,890,170,75,901,162,74,905,192,70,891,173,66,
902,164,64,905,471,18,816,434,3,847,384,-7,878,327,-8,897,274,-4,906,228,10,910,168,43,909,496,145,852,513,126,826,523,109,810,525,95,802,526,84,801,523,72,799,498,39,800,371,191,937,317,191,948,419,182,913,463,165,888,266,177,945,225,158,947,
191,143,944,152,110,921,142,91,908,141,74,907,148,58,906,192,103,916,186,107,918,203,96,912,168,127,934,130,124,930,119,101,916,118,80,917,127,63,917,148,145,940,106,128,949,98,99,940,101,74,937,109,54,937,125,154,958,80,123,978,74,86,968,84,
62,968,92,36,967,97,158,984,66,-46,1077,52,115,988,49,80,989,55,39,1005,70,-1,1023,66,147,992,36,-35,1080,28,113,998,27,80,1007,31,42,1021,37,7,1041,32,138,998,484,9,811,441,-12,838,386,-22,867,324,-23,891,263,-15,902,214,1,909,146,44,
914,513,150,844,533,132,819,542,112,803,544,97,797,543,84,794,539,71,791,513,33,795,372,202,948,311,203,962,425,194,920,472,176,886,260,193,960,213,177,957,175,163,950,561,121,796,555,139,814,535,160,842,164,-163,976,64,-135,1139,31,-139,1164,152,178,968,
116,183,991,84,179,1006,41,167,1005,373,215,960,303,216,981,436,207,931,498,187,888,242,209,983,191,193,983,374,247,985,287,244,1009,451,236,948,524,213,893,216,235,1015,155,209,1005,121,-69,1013,451,-33,833,209,-204,950,560,102,787,560,83,784,554,66,782,578,
132,786,574,157,803,558,186,835,391,-46,860,428,-126,865,580,107,775,576,83,767,571,57,768,549,9,774,153,-193,987,95,-162,1118,69,-169,1162,40,-179,1190,114,-162,1071,186,-238,961,369,290,1007,273,297,1028,459,279,957,538,261,891,169,294,1041,113,232,1033,602,151,
762,594,186,783,581,226,823,492,-104,825,95,-56,1049,602,116,753,598,81,746,589,48,746,570,-10,757,533,-156,812,51,231,1030,371,347,1001,273,354,1025,459,332,951,542,308,882,202,992,770,74,316,1049,374,402,991,273,409,1020,460,381,934,542,349,862,172,358,1040,
72,361,1042,172,417,1038,73,422,1033,428,656,872,319,693,926,528,607,788,591,527,678,195,598,987,93,611,990,453,786,779,332,846,838,549,707,678,614,609,564,206,720,952,98,735,957,633,172,730,625,212,755,599,264,804,628,130,713,625,83,708,615,39,709,596,
-40,729,656,188,678,643,240,714,610,300,779,657,134,659,691,221,416,672,332,476,641,436,569,707,105,374,717,-9,350,715,-127,340,676,-342,384,672,374,372,647,496,457,654,532,387,87,-343,1175,81,-337,1194,89,-320,1205,100,-291,1201,102,-257,1188,101,-200,1148,128,-249,
1125,122,-199,1086,159,-247,1010,154,-223,1000,170,-272,979,94,-406,1047,134,-384,1000,147,-317,1104,173,-361,959,72,-209,1194,42,-217,1215,70,-286,1226,34,-285,1242,61,-320,1228,28,-319,1244,64,-359,1177,59,-360,1190,53,-341,1217,26,-348,1230,47,-374,1157,39,-382,1164,39,-366,1196,
18,-375,1201,49,-388,1119,39,-401,1121,24,-391,1156,13,-398,1153,62,-399,1082,58,-426,1084,22,-411,1114,11,-418,1110,158,-356,999,167,-328,1040,127,-375,1011,124,-342,1099,130,-332,1103,149,-340,1051,135,-349,1060,136,-362,1026,146,-360,1011,88,-349,1161,69,-358,1163,55,-369,1145,55,
-375,1113,68,-380,1076,88,-384,1046,117,-402,1016,113,-385,1020,118,-312,1163,173,-311,1027,179,-337,975,128,-278,1147,164,-269,1019,171,-281,988,31,-438,1092,15,-445,1092,120,-369,1028,112,-344,1089,123,-346,1061,123,-363,1040,90,-353,1141,74,-357,1145,65,-363,1132,62,-364,1104,72,-362,
1071,88,-367,1046,107,-372,1030,78,-551,1106,47,-545,1106,19,-562,1113,147,-396,990,97,-431,1052,126,-425,1020,283,-684,915,243,-613,977,109,-335,1152,106,-345,1139,103,-348,1123,114,-324,1163,263,-634,946,286,-668,917,196,-732,973,241,-714,943,225,-521,995,265,-700,925,211,-571,1012,
212,-598,1009,252,-551,980,243,-596,985,267,-622,946,307,-668,907,310,-692,905,110,-354,1043,105,-338,1082,113,-341,1060,117,-357,1047,89,-354,1127,80,-352,1125,71,-346,1119,71,-344,1094,78,-341,1068,89,-356,1050,100,-353,1043,96,-338,1110,95,-331,1079,105,-333,1058,87,-334,1106,84,
-332,1085,91,-331,1059,80,-335,1106,281,-720,913,255,-741,930,201,-765,966,276,-667,920,271,-678,920,256,-689,930,237,-701,949,197,-720,979,258,-637,946,239,-623,973,115,-572,1088,180,-591,1039,211,-605,1007,235,-632,969,208,-620,1003,227,-637,965,205,-628,996,221,-642,954,202,-637,
981,216,-644,948,195,-639,972,210,-644,936,187,-641,962,270,-662,921,266,-674,922,253,-640,943,264,-661,922,262,-670,923,244,-643,941,254,-662,920,254,-666,920,235,-647,934,250,-661,916,252,-666,914,231,-647,927,250,-656,899,253,-662,895,227,-645,916,221,-648,925,221,-659,944,
225,-676,952,231,-688,951,250,-681,932,246,-676,932,238,-664,924,238,-657,912,241,-661,888,228,-651,898,179,-606,1034,177,-616,1025,176,-631,1006,50,-559,1114,119,-588,1081,118,-603,1069,118,-624,1040,22,-569,1119,86,-565,1104,87,-583,1096,89,-600,1084,90,-622,1051,54,-582,1106,58,
-600,1094,59,-622,1059,25,-587,1111,25,-603,1099,30,-624,1064,172,-637,995,116,-632,1024,89,-634,1030,56,-636,1038,29,-637,1043,177,-646,960,184,-658,977,192,-683,985,195,-699,983,140,-779,986,145,-729,1010,124,-649,1008,129,-660,1016,139,-686,1022,143,-708,1019,62,-791,994,72,-741,
1038,58,-653,1034,58,-660,1041,66,-690,1051,70,-712,1050,203,-633,986,224,-639,960,238,-645,939,257,-660,921,257,-667,922,223,-668,950,241,-670,931,177,-623,1015,119,-614,1055,89,-613,1069,59,-613,1078,29,-615,1084,187,-669,986,131,-671,1022,62,-672,1048,88,-639,1007,111,-639,1001,
160,-638,980,55,-648,1026,120,-642,1006,171,-638,938,24,-645,1001,53,-639,998,214,-636,923,178,-634,949,254,-649,877,265,-656,869,227,-639,903,254,-669,868,223,-665,883,87,-625,1002,108,-622,993,156,-630,971,63,-645,1008,111,-639,990,188,-652,903,23,-626,1004,54,-626,999,228,
-599,915,183,-598,927,289,-627,855,302,-645,850,246,-603,893,271,-687,860,237,-692,870,70,-592,987,100,-595,976,152,-597,949,73,-676,991,126,-672,967,201,-682,888,21,-593,997,44,-592,994,231,-543,920,191,-536,946,292,-601,848,309,-641,835,251,-553,897,273,-725,854,235,-735,
868,66,-543,989,95,-539,982,155,-534,962,71,-725,984,134,-714,952,195,-727,890,17,-547,996,42,-545,992,235,-485,922,190,-481,950,297,-569,836,318,-631,819,259,-498,898,274,-750,846,233,-768,863,63,-492,994,91,-487,986,155,-480,966,68,-766,972,137,-759,936,191,-763,884,
16,-498,1000,40,-492,997,240,-416,921,194,-409,951,315,-533,814,333,-622,792,267,-433,886,279,-781,818,236,-809,833,65,-415,989,94,-415,985,154,-408,969,52,-831,913,145,-814,875,190,-812,847,15,-434,993,35,-425,993,231,-335,839,185,-317,852,341,-489,761,372,-593,733,270,
-359,823,300,-785,749,251,-828,756,60,-303,896,91,-300,888,147,-310,862,70,-903,814,144,-855,788,199,-841,764,7,-328,900,33,-314,900,233,-245,707,197,-227,711,373,-426,648,393,-561,626,283,-268,700,326,-762,612,270,-797,611,66,-186,737,98,-184,732,162,-207,720,72,-936,
627,160,-892,624,222,-842,617,6,-218,741,36,-199,739,281,-192,494,246,-167,495,409,-390,462,422,-530,438,324,-229,487,343,-755,437,294,-802,430,89,-129,504,130,-124,503,204,-151,494,85,-955,446,173,-920,442,246,-874,436,8,-166,510,48,-144,507,284,-239,257,244,-215,261,
421,-413,224,408,-518,211,330,-276,250,346,-724,210,322,-800,186,92,-176,267,132,-175,266,206,-201,257,89,-1080,93,198,-937,71,284,-889,118,17,-200,282,54,-186,271,251,-336,49,210,-320,56,379,-447,13,362,-507,-17,298,-359,38,249,-643,-38,240,-741,-44,80,-293,67,108,
-297,70,170,-319,74,74,-876,-41,131,-851,-47,193,-808,-40,18,-306,77,43,-298,70,175,-465,-63,163,-440,-63,265,-494,-78,246,-534,-76,193,-472,-65,193,-588,-73,174,-608,-70,60,-433,-63,85,-451,-61,132,-433,-65,51,-643,-72,95,-631,-65,143,-626,-76,19,-457,-43,36,-436,
-61,280,-597,950,331,-668,895,296,580,965,402,554,926,492,512,853,574,451,770,690,208,519,697,112,485,672,299,575,641,378,674,195,-807,952,140,-824,971,62,-835,987,327,-701,887,76,-1135,790,156,-1123,765,138,-873,962,299,-745,898,261,-771,920,73,-894,1000,197,-847,922,
581,-616,505,613,-527,417,543,-807,463,649,-481,-18,597,-731,144,564,-832,189,525,-898,255,480,-946,334,377,-1024,504,73,-1160,726,570,-790,-28,154,-1144,701,612,-719,-121,564,-895,-72,605,-837,-170,567,-1028,-109,608,-973,-207,580,-1175,-144,626,-1118,-242,633,-1301,-188,660,-1244,-287,689,
-1405,-250,730,-1331,-348,781,-1471,-307,820,-1409,-404,507,-919,98,537,-862,41,481,-1007,64,534,-953,4,493,-1118,25,540,-1074,-37,519,-1255,-6,561,-1214,-70,552,-1395,-48,602,-1348,-113,633,-1504,-100,662,-1458,-174,759,-1526,-226,469,-970,156,473,-1289,58,507,-1430,26,572,-1554,-17,74,-1189,
570,151,-1178,540,345,-1074,355,67,-1209,424,139,-1206,411,314,-1135,291,59,-1307,342,124,-1301,330,284,-1228,235,62,-1464,346,252,-1406,253,125,-1451,326,309,-1381,209,280,-1552,211,336,-1531,178,203,-1568,243,186,-1429,282,618,-783,-304,613,-920,-342,611,-1064,-378,662,-1173,-418,738,-1269,-460,
829,-1354,-508,561,-733,-442,568,-871,-472,596,-1004,-501,635,-1129,-534,707,-1245,-560,788,-1344,-607,465,-705,-569,481,-838,-576,522,-968,-599,567,-1093,-618,643,-1221,-651,734,-1333,-698,383,-679,-648,388,-804,-667,428,-940,-684,467,-1065,-702,553,-1210,-730,649,-1338,-778,301,-650,-732,313,-779,-737,342,
-918,-755,363,-1051,-771,447,-1217,-808,540,-1363,-856,225,-615,-795,234,-751,-796,250,-893,-810,266,-1045,-823,322,-1220,-871,408,-1384,-916,740,-139,123,799,350,-196,580,984,-581,480,1067,-627,771,603,-317,744,720,-411,786,239,-169,709,-374,69,737,-10,190,734,-128,173,700,-365,155,729,119,
214,701,241,285,786,278,-98,791,198,-230,793,114,-290,751,-98,-307,777,-17,-314,671,942,-246,455,1177,-305,552,1101,-276,358,1178,277,658,-446,-120,642,-658,-251,597,-586,-397,491,-573,-551,405,-561,-644,309,-528,-742,224,-507,-798,377,-1008,581,490,-921,422,541,-867,345,584,-797,276,
619,-695,232,380,455,975,314,-779,872,266,-819,901,38,-263,1237,292,-492,943,540,-63,782,578,-107,765,498,-6,806,532,26,789,467,-65,831,519,-28,794,151,-80,975,408,-85,861,113,9,959,640,-432,394,641,-522,80,655,-567,213,236,-1107,642,233,-1073,764,493,-880,528,303,
-1033,709,372,-988,651,159,-1106,812,78,-1122,840,311,-1067,572,235,-1090,713,307,-1050,647,287,-1111,422,261,-1166,343,204,-1190,382,222,-1148,486,441,-998,216,405,-1321,121,449,-1478,98,677,-390,-19,666,-399,-199,718,-177,-349,659,-189,-505,576,-158,-645,499,-128,-786,392,-110,-887,291,-96,
-950,736,-101,-368,683,-84,-542,596,-50,-678,515,-10,-825,405,16,-917,307,29,-987,752,-20,-380,688,51,-577,608,91,-710,518,131,-852,422,158,-950,326,174,-1021,781,171,-366,707,309,-567,637,386,-719,552,444,-857,464,479,-944,375,513,-1006,789,300,-276,769,513,-443,698,625,-563,
623,719,-680,520,805,-781,427,883,-845,393,1206,28,513,1128,28,484,1106,268,624,659,491,626,1000,6,712,800,-9,567,778,614,734,793,-213,757,660,-150,783,384,-111,460,875,707,334,944,749,206,888,864,94,911,869,678,788,156,595,989,235,737,651,-5,712,633,112,73,
-1178,662,153,-1161,629,647,-562,-156,233,-1125,565,305,-1084,495,366,-1042,425,623,-619,-52,598,-693,29,570,-787,87,504,-921,191,463,-968,264,538,-866,139,667,-502,-263,693,-199,-409,716,-104,-449,739,13,-471,767,229,-446,782,382,-328,767,489,-112,582,918,408,650,755,296,691,608,
217,465,1049,476,89,1021,778,340,1121,498,108,-1432,-947,76,-568,-856,77,-709,-849,88,1178,532,184,968,-901,139,555,-1087,71,-453,-874,135,1281,52,196,1264,-319,122,189,-1112,110,36,-1080,95,-87,-1019,97,1246,316,77,-1035,-866,77,-859,-850,80,-1237,-884,437,-1042,121,407,-1061,176,
426,-1155,84,381,-1172,141,240,-1265,283,187,-1289,312,154,-583,-836,207,-1227,-886,225,1228,297,153,-472,-843,200,-89,-999,161,-874,-837,258,-1410,-938,266,537,-1051,234,184,-1070,216,33,-1033,326,939,-891,314,1237,-318,170,-1038,-853,261,1254,43,154,-723,-827,204,1159,534,364,139,910,327,
137,919,402,134,899,433,124,868,453,116,842,464,106,830,467,99,822,470,94,818,469,90,818,463,84,817,454,78,831,433,68,855,411,60,881,373,59,906,330,57,916,292,63,912,256,65,899,232,71,889,285,130,917,250,116,910,232,106,910,225,94,900,219,87,
897,219,81,893,227,77,891,228,99,906,367,137,890,327,137,900,407,132,872,434,127,846,452,117,824,462,112,814,467,104,806,466,99,802,466,94,799,467,90,797,459,79,806,434,66,828,411,63,856,376,57,883,326,59,896,291,60,894,250,68,877,235,74,870,
281,131,899,246,120,892,230,113,884,226,98,881,221,91,878,220,86,877,225,82,874,230,104,881,366,184,903,323,184,913,407,176,885,434,163,863,456,147,843,471,131,828,479,119,819,483,106,813,485,92,813,484,80,800,470,54,816,449,34,836,420,15,856,371,
10,875,315,-2,898,270,6,893,238,19,883,206,40,868,273,174,913,235,156,903,208,136,888,186,103,864,184,88,858,185,75,856,191,60,862,193,117,876,366,225,870,318,225,878,407,208,854,437,191,836,460,171,822,477,151,810,487,131,801,494,111,797,496,94,
794,493,79,792,479,44,800,461,18,811,426,-9,826,378,-27,841,313,-36,847,263,-24,844,230,-9,836,192,24,828,265,215,878,220,189,869,192,160,857,171,111,839,169,92,835,170,73,831,178,51,828,176,134,845,363,249,833,313,250,837,406,232,822,436,209,808,
459,189,797,478,168,786,489,144,776,495,120,770,496,98,767,493,79,764,479,40,765,460,13,773,428,-18,783,377,-41,791,311,-51,796,260,-36,797,225,-20,796,188,15,795,261,242,836,214,211,831,182,180,821,160,119,806,159,97,802,161,74,797,170,47,796,168,
148,814,359,259,801,310,260,804,400,244,793,432,221,784,454,202,772,472,178,763,484,153,755,490,126,748,491,102,745,489,82,740,474,43,740,455,12,744,422,-17,749,375,-43,754,311,-53,760,258,-40,763,225,-22,765,187,13,767,258,250,803,214,222,799,182,191,
792,157,126,781,156,101,778,159,75,773,169,47,770,164,158,786,355,263,774,156,105,759,396,250,770,185,197,769,451,207,753,466,183,745,486,130,732,488,106,728,257,-36,738,469,43,721,450,16,722,420,-13,724,372,-38,727,309,-49,732,484,84,723,226,-20,742,
188,16,746,479,158,738,215,228,773,257,255,776,428,227,763,158,133,761,308,264,776,159,79,755,169,49,750,166,165,766,351,263,750,158,110,741,389,250,748,189,201,748,444,210,735,461,187,728,477,136,716,478,111,711,257,-29,714,462,51,702,445,22,701,415,
-6,700,368,-30,702,307,-41,708,478,87,707,226,-14,721,189,20,726,472,162,722,218,229,750,259,254,751,420,230,741,160,137,742,306,262,751,160,84,737,170,54,732,171,170,745,346,259,726,163,114,719,383,250,724,195,202,724,436,211,714,453,190,710,468,142,
697,470,118,693,258,-17,689,453,59,683,436,32,679,407,6,676,363,-16,677,305,-26,682,467,95,689,230,-4,697,192,28,704,463,167,704,223,228,725,261,250,726,413,230,719,168,142,720,304,259,726,165,89,716,175,60,710,177,173,722,342,249,695,176,121,690,
374,241,694,208,200,695,421,207,686,438,188,684,452,145,673,452,123,668,264,3,661,438,70,657,421,48,652,396,23,649,356,3,649,306,-4,654,451,102,665,236,13,668,203,42,675,448,168,678,233,222,695,267,240,695,400,225,691,181,147,691,305,248,695,178,
98,687,187,71,681,191,174,693,353,85,608,344,73,609,338,62,611,316,59,611,360,117,607,299,74,609,287,92,607,358,158,615,295,191,628,306,198,632,343,191,628,277,152,615,315,205,636,275,123,610,279,107,608,281,167,619,360,104,607,293,82,608,246,52,
634,416,98,632,222,172,652,217,88,642,209,110,646,309,228,659,214,149,651,380,210,655,282,221,656,256,207,655,417,166,645,231,66,636,260,42,631,419,111,634,310,29,626,347,36,625,375,51,625,396,68,627,408,86,630,279,35,629,420,128,636,420,147,640,
330,-1556,-996,140,-1570,-997,494,-1526,-982,643,-1482,-927,763,-1445,-853,826,-1433,-759,881,-1425,-660,943,-1437,-555,946,-1486,-448,914,-1546,-352,391,-1507,140,360,-1354,168,336,-1198,188,361,-1093,234,396,-1033,284,418,-1005,344,429,-986,419,435,-964,504,437,-937,589,337,-750,858,315,-724,889,302,
-710,903,265,-684,924,258,-679,926,254,-674,926,251,-669,924,248,-666,919,247,-661,908,249,-660,889,260,-665,870,287,-665,854,289,-682,845,293,-693,835,305,-705,809,340,-695,744,376,-661,620,383,-644,435,367,-615,209,304,-572,-37,219,-560,-75,230,-483,-72,338,-403,26,375,-345,
238,366,-310,475,339,-336,673,307,-420,794,290,-482,852,276,-534,867,269,-575,871,267,-613,874,239,-643,889,238,-649,903,241,-654,917,246,-653,923,250,-652,926,256,-652,926,263,-650,928,271,-653,927,289,-645,921,306,-635,915,690,120,538,684,202,568,667,282,626,632,351,720,
564,419,809,478,469,886,390,503,953,285,523,986,184,540,1007,86,551,1008,322,146,944,362,148,936,401,140,925,439,128,899,466,114,867,474,108,857,479,99,840,480,95,829,478,87,821,474,79,821,465,66,835,450,54,863,418,44,897,377,39,921,327,39,927,285,
43,928,250,46,918,208,58,902,281,138,940,243,125,932,215,109,924,188,91,906,178,86,898,176,78,895,181,70,896,196,99,916,158,60,907,234,147,943,201,130,937,410,163,913,485,138,861,501,121,835,509,106,818,511,94,808,512,83,806,487,42,810,506,72,
806,381,7,888,428,12,862,330,5,905,282,9,912,182,44,910,239,19,913,462,27,828,179,115,926,152,75,906,160,102,914,155,89,906,275,161,941,365,173,932,319,170,944,452,151,892,353,-218,905,96,-308,1204,182,-314,961,31,-299,1244,68,-303,1229,174,-293,1020,
183,-309,977,125,-296,1158,202,-113,938,282,-151,917,328,-121,891,226,-84,911,32,-88,1124,65,-91,1115,494,-242,836,553,-205,787,251,-263,941,286,-329,937,171,-259,973,71,-258,1219,20,-475,1088,101,-470,1061,38,-469,1086,248,-363,944,488,64,811,476,68,819,466,74,833,222,
48,908,230,60,902,216,39,909,193,26,909,512,57,799,176,21,913,531,55,793,161,-58,944,563,38,768,132,-173,1024,580,21,747,105,-23,998,604,0,716,704,-232,352,138,-207,1034,145,-241,1056,156,-299,1095,152,-262,1073,728,-279,98,717,-254,159,547,48,785,131,-38,
965,461,82,823,242,68,890,464,83,800,240,72,870,478,68,806,221,29,875,488,63,795,210,5,832,488,62,764,205,-5,796,484,63,739,205,-7,765,478,64,721,206,-5,743,470,70,704,207,0,723,463,77,686,211,9,701,447,85,663,219,24,671,409,181,648,
397,196,652,236,190,654,359,222,657,208,128,649,337,228,660,468,70,826,226,54,907,499,60,806,207,31,911,158,-282,1083,155,6,918,469,-182,853,141,-472,1041,204,-401,956,188,-481,1012,65,-467,1077,192,-315,954,367,-545,896,338,-468,921,357,-713,860,359,-673,874,330,
-626,905,304,-573,943,217,-294,948,301,-236,928,332,-303,922,326,-560,924,386,-283,900,526,-378,749,578,-325,696,544,-451,692,593,-389,626,366,-621,884,390,-679,848,82,-958,1003,148,-939,961,208,-907,910,267,-866,867,329,-813,845,358,-779,828,380,-727,828,287,-955,825,228,-1000,
866,163,-1038,912,82,-1061,947,417,-777,756,391,-843,755,342,-900,786,431,-619,815,434,-698,778,603,-155,738,633,-264,645,629,-313,570,628,-85,694,659,-191,597,667,-236,531,634,-35,665,676,-121,559,684,-159,494,640,15,647,685,-47,531,689,-78,465,651,71,646,691,35,521,
698,17,466,417,604,899,583,489,725,97,671,974,202,659,969,703,106,429,310,635,945,513,562,824,691,214,467,675,315,524,644,406,622,704,-106,404,709,2,408,692,-197,418,670,-282,450,636,-364,482,605,-447,533,413,-687,816,568,-533,618,251,-33,900,279,-915,846,405,
-751,792,224,-963,892,83,-1020,979,161,-1000,944,378,-809,791,332,-865,810,400,-616,857,320,-46,886,81,-1090,916,163,-1068,881,231,-1030,835,294,-984,796,353,-931,755,404,-874,719,437,-807,712,456,-709,722,546,654,747,604,566,626,442,713,835,327,760,896,669,352,428,644,464,
518,722,-144,291,726,-18,300,713,102,323,682,-392,305,693,228,366,590,-727,388,629,-630,336,654,-510,313,96,812,927,206,794,923,705,-271,299,125,26,936,195,-11,906,315,-78,886,245,-173,932,184,-133,956,132,-140,1015,142,-108,998,111,-131,1059,116,-99,1041,92,-132,1103,
90,-94,1088,269,-517,961,467,426,913,548,385,838,621,329,754,659,265,666,676,199,616,680,126,589,178,479,1024,85,-281,-955,177,-291,-923,256,-310,-862,345,-330,-786,451,-350,-672,534,-371,-565,622,-365,-452,668,-351,-360,674,-304,-287,673,-358,-258,664,-428,-333,510,-462,-549,427,
-456,-646,325,-431,-748,237,-405,-819,165,-382,-886,80,-364,-916,609,-453,-437,384,-455,888,429,-441,846,408,-542,855,447,-530,804,463,-617,761,79,-1109,879,160,-1089,848,231,-1053,803,298,-1011,757,365,-961,708,428,-902,665,472,-837,630,516,-703,609,509,-591,698,489,-502,752,476,-421,
798,232,-55,899,431,-264,871,400,-196,881,170,-27,917,140,-11,939,358,95,607,307,67,609,359,131,608,359,144,610,355,171,619,349,181,622,287,180,623,337,199,633,274,138,613,331,205,636,278,466,1009,80,490,1023,271,-430,944,312,-397,931,509,-307,793,567,-258,752,
622,-201,705,645,-137,648,661,-80,611,669,-18,588,675,53,577,242,-470,973,408,-350,885,360,-371,912,456,-342,842,112,-557,1083,142,-749,995,62,-762,1010,276,-692,917,278,-651,927,183,-584,1035,178,-553,1030,20,-520,1089,44,-509,1090,72,-514,1087,107,-526,1081,112,-412,982,110,
-484,978,114,-537,970,116,-599,959,150,-597,1059,151,-609,1049,147,-627,1025,152,-581,1065,166,-190,265,168,-136,500,115,-187,729,108,-304,881,123,-628,984,129,-636,997,149,-618,1037,145,-636,1012,148,-538,1056,149,-571,1061,104,-451,-61,139,-305,68,682,877,-495,780,443,-230,205,1147,
-665,339,1123,-663,794,164,-266,395,684,-976,481,654,-888,729,411,-512,792,242,-328,586,592,-791,659,508,-651,780,312,-396,162,757,-1041,288,720,-1015,787,71,-306,696,189,-592,766,114,-377,442,315,-966,535,287,-873,620,245,-736,348,338,-1035,753,129,-472,131,365,-1113,248,355,-1082,
679,403,307,750,499,-9,733,488,78,716,467,161,713,267,229,774,379,-30,763,368,33,748,344,102,742,123,151,782,285,-41,774,274,12,762,245,67,675,-392,-93,681,-360,-159,731,-160,-292,696,-278,-239,685,-316,-207,745,-20,139,763,-163,38,886,195,-121,795,-338,-15,846,
155,-56,898,172,-174,904,91,-251,876,-91,-268,892,-22,-281,821,-367,-50,765,-286,15,904,132,-221,901,42,-270,758,-18,47,814,123,-29,786,88,-1,773,60,20,819,-378,-93,833,-357,-121,857,-165,-252,856,-261,-192,848,-298,-155,756,-81,47,767,-160,10,909,159,-113,798,-310,
-32,869,123,-55,932,149,-161,954,64,-232,918,-99,-274,932,-41,-272,832,-343,-65,770,-255,1,949,104,-206,952,25,-250,763,-37,20,841,96,-27,811,61,-6,785,32,5,842,-362,-89,853,-345,-129,897,-174,-250,886,-261,-188,876,-288,-159,760,-88,20,781,-154,-10,885,117,-117,
790,-279,-38,850,94,-63,906,113,-160,918,54,-219,921,-107,-249,918,-46,-248,819,-298,-62,773,-240,-11,914,90,-194,918,17,-237,765,-52,5,830,70,-34,810,37,-15,792,12,-5,847,-310,-93,867,-302,-128,913,-156,-235,891,-230,-185,884,-272,-146,764,-94,-1,784,-138,-53,850,
92,-117,788,-238,-42,805,77,-75,872,90,-152,892,32,-191,911,-112,-214,912,-62,-210,828,-253,-53,758,-211,-31,884,65,-170,902,-3,-200,764,-71,-15,808,45,-51,806,14,-31,796,-8,-19,834,-260,-79,846,-235,-106,907,-134,-212,874,-186,-174,852,-217,-137,760,-103,-26,748,-119,
-53,827,13,-108,729,-213,-64,794,8,-88,851,10,-120,880,-10,-146,881,-93,-180,885,-67,-174,796,-220,-77,722,-193,-53,867,4,-133,888,-34,-161,761,-81,-37,783,-4,-71,791,-21,-55,787,-40,-45,816,-209,-87,804,-200,-112,871,-118,-182,833,-164,-158,810,-187,-131,754,-98,-41,
767,-77,-60,787,-115,-167,810,-136,-174,772,-69,-48,750,-97,-52,770,-182,-150,793,-160,-167,823,-112,-177,750,-186,-137,738,-192,-121,785,-52,-55,788,-36,-66,787,-21,-74,759,-86,-48,861,-46,-151,849,-23,-128,713,-163,-65,727,-194,-101,850,-72,-168,838,-92,-176,858,-31,-139,836,
-18,-115,90,-190,-993,184,-197,-950,276,-206,-905,571,850,525,461,976,630,375,-222,-843,634,709,403,670,572,308,479,-244,-735,334,1040,642,84,1117,667,553,-266,-599,681,-280,-381,697,-243,-322,200,1089,660,637,-279,-467,696,437,237,723,310,165,750,199,111,712,-221,-269,761,30,
38,857,-210,-231,769,6,15,897,-205,-230,772,-14,0,903,-195,-212,779,-38,-14,892,-166,-195,776,-61,-39,852,-140,-173,797,-16,-85,717,-182,-76,820,-16,-102,739,-112,-64,789,37,-83,755,-99,-34,759,-123,-54,870,-162,-158,847,-184,-123,797,-4,-46,783,20,-65,733,-207,-45,
892,13,-163,903,-19,-178,833,-207,-75,813,-219,-68,761,-78,-30,792,-28,-36,877,35,-146,861,46,-130,912,-99,-194,910,-64,-192,913,-124,-193,838,-193,-100,740,-228,-52,834,49,-109,778,-54,-29,898,-145,-176,758,-133,-152,746,-104,-78,757,-71,-82,761,-60,-94,821,-32,-119,860,
-237,-140,761,-101,-17,859,110,-122,785,-38,-87,758,-88,-61,885,74,-187,796,0,-11,789,-144,-35,816,-274,-59,738,-162,-146,725,-171,-127,825,-51,-146,827,-36,-127,780,-65,-160,812,-30,-109,734,-113,-78,777,-72,-163,785,-49,-141,749,-99,-69,757,-152,-156,777,-135,-163,794,-97,
-171,774,-63,-70,779,-50,-80,778,-55,-151,797,-44,-129,743,-146,-146,732,-150,-134,890,-180,-208,782,-27,-6,720,-129,-84,721,-171,-99,815,-68,-163,724,-125,-90,719,-149,-112,805,-84,-173,829,-42,-137,796,-41,-119,756,-82,-74,776,-98,-161,792,-33,-94,717,-149,-87,795,-39,-111,
732,-115,-86,895,6,-228,820,57,-45,794,-256,-39,778,-83,-162,771,-117,-156,856,-263,-115,902,-59,-228,875,105,-160,768,-63,-6,774,-48,-99,753,-94,-75,787,-39,-100,719,-137,-100,891,43,-212,839,-281,-89,903,-145,-222,905,-115,-230,807,21,-24,871,-210,-178,832,86,-73,765,
-224,-22,759,-54,-125,747,-84,-113,748,-70,-121,743,-103,-103,734,-118,-95,748,-93,-88,758,-76,-146,760,-91,-145,761,-59,-147,764,-107,-147,751,-127,-143,743,-110,-117,729,-127,-107,749,-67,-107,745,-78,-97,762,-52,-112,743,-107,-85,762,-55,-138,750,-89,-128,752,-73,-134,765,-63,
-155,768,-91,-154,766,-77,-155,750,-111,-132,732,-132,-119,756,-101,-30,854,-199,-129,787,39,-59,905,-8,-190,832,-228,-58,794,-18,-28,881,55,-162,915,-110,-207,910,-131,-203,787,61,-81,775,-133,-56,881,-172,-168,804,8,-39,751,-207,-36,892,28,-179,846,-224,-70,762,-75,-22,
866,76,-143,914,-66,-202,851,-212,-97,766,-230,-48,842,73,-114,779,-47,-21,897,-157,-187,855,-11,-244,853,153,-169,829,158,-122,845,-89,-248,761,-165,57,754,-291,26,869,114,-207,867,87,-222,769,-358,4,786,-383,-41,803,-355,-116,802,-290,-142,757,-68,69,758,8,72,807,
-254,-171,782,123,5,770,97,35,865,48,-237,794,137,-31,809,145,-65,789,-381,-80,829,-158,-223,761,63,58,819,-203,-200,803,-10,-261,792,140,-187,791,-87,-263,746,-153,84,805,89,-237,733,-355,18,750,-344,-111,755,49,99,771,183,8,776,186,-82,771,-159,-240,781,160,
-136,739,-288,52,797,115,-216,741,-385,-25,752,-292,-141,749,-46,98,756,-259,-189,764,156,48,804,49,-248,770,192,-36,736,-371,-65,761,115,80,763,-209,-213,325,140,930,364,140,927,469,98,832,465,105,848,459,110,858,437,124,886,403,134,913,283,130,927,197,80,890,
208,74,884,224,69,893,205,92,897,210,100,908,196,85,894,459,75,837,252,64,909,287,61,922,220,106,913,328,58,926,247,118,918,374,56,923,416,60,891,442,65,862,467,84,825,469,91,822,471,94,825,234,65,897,462,79,831,
],
[
-364,133,934,-324,135,942,-363,151,936,-322,149,945,-364,163,934,-321,161,945,-404,128,923,-405,143,922,-407,152,918,-441,117,898,-441,132,900,-449,140,897,-464,104,870,-471,112,865,-479,123,866,-468,98,855,-481,106,851,-492,112,842,-477,91,842,-486,97,832,-498,100,825,-477,
88,831,-489,90,821,-500,88,814,-475,82,826,-487,82,815,-498,81,810,-470,75,826,-482,71,814,-495,68,810,-462,66,838,-470,52,829,-478,42,820,-447,55,866,-451,39,854,-458,31,841,-417,47,897,-420,28,889,-424,16,879,-379,14,901,-376,23,912,-377,43,926,-331,13,
914,-329,23,920,-326,43,934,-285,17,917,-285,27,921,-287,47,928,-244,25,916,-249,34,917,-248,51,916,-191,44,906,-201,49,902,-218,60,899,-284,126,938,-279,140,938,-275,153,939,-247,112,928,-240,128,935,-234,143,939,-217,99,921,-209,111,924,-199,124,931,-189,86,899,
-179,88,908,-168,91,909,-183,79,892,-172,81,903,-164,83,904,-183,73,890,-169,70,901,-162,69,905,-192,65,891,-172,61,902,-163,58,905,-471,14,816,-434,-2,847,-384,-12,878,-327,-13,897,-275,-8,906,-227,5,910,-165,38,909,-496,141,852,-513,120,826,-523,104,810,-525,
89,802,-526,79,801,-523,67,799,-498,33,800,-371,186,937,-317,188,948,-417,171,913,-462,158,889,-265,181,945,-219,163,947,-189,144,944,-152,105,921,-141,86,908,-140,70,907,-146,53,906,-192,99,916,-186,102,918,-203,90,912,-168,122,934,-129,118,930,-118,95,916,-117,74,
918,-126,56,917,-148,139,940,-106,123,949,-99,94,940,-102,67,937,-110,47,935,-125,150,958,-83,116,969,-79,81,963,-85,56,946,-95,25,950,-97,152,984,-68,-66,1030,-57,108,980,-56,72,978,-59,32,984,-72,-15,997,-68,142,990,-36,-65,1035,-30,103,987,-29,69,987,
-31,31,996,-35,-15,1010,-35,134,995,0,-64,1035,0,100,991,0,68,991,0,30,997,0,-15,1012,0,130,998,-484,3,811,-441,-17,838,-386,-28,867,-325,-29,891,-265,-21,902,-211,-5,909,-143,41,917,-513,145,844,-533,127,819,-542,107,803,-544,91,797,-543,79,794,-539,
65,791,-513,27,795,-369,181,948,-311,181,962,-421,176,920,-470,164,887,-261,181,960,-213,171,957,-175,158,950,-561,115,796,-555,133,814,-534,153,842,-194,-170,976,-66,-154,1088,-34,-160,1099,0,-162,1101,-152,172,968,-116,177,991,-84,177,1004,-41,172,1008,0,170,1011,-372,200,
967,-301,201,981,-436,193,931,-494,176,889,-246,196,983,-191,187,983,-373,235,989,-288,238,1009,-449,225,946,-524,207,893,-216,230,1015,-155,203,1005,-125,-80,1004,-451,-39,833,-243,-212,950,-560,97,787,-560,78,784,-554,61,782,-578,127,786,-574,149,803,-556,175,835,-391,-51,860,
-431,-132,866,-580,102,775,-576,78,767,-571,53,768,-549,4,774,-189,-201,987,-102,-180,1093,-69,-192,1117,-36,-201,1130,0,-209,1127,-128,-176,1059,-227,-246,961,-367,288,1000,-274,293,1027,-459,274,956,-539,256,894,-169,284,1031,-115,226,1024,-602,144,762,-594,171,784,-577,204,825,-493,
-110,825,-97,-72,1024,-602,110,753,-598,75,746,-589,43,746,-570,-16,757,-537,-161,814,0,232,1028,-55,231,1028,-364,343,986,-268,350,1013,-457,329,945,-548,304,887,-202,915,735,0,303,1039,-74,299,1040,-360,389,962,-261,397,995,-457,376,924,-543,340,863,-168,353,1030,0,360,
1036,-75,357,1035,-165,410,1023,0,415,1030,-71,413,1026,-425,628,843,-318,652,891,-515,584,763,-584,508,667,-195,569,966,0,586,980,-93,578,972,-449,747,737,-330,787,794,-543,682,657,-607,585,557,-206,670,921,0,688,936,-98,681,929,-633,163,730,-620,195,756,-594,235,808,
-628,126,712,-625,77,707,-615,33,709,-596,-46,729,-652,178,677,-638,221,715,-607,274,785,-656,130,658,-672,212,419,-661,323,483,-637,423,569,-696,99,377,-714,-17,349,-715,-135,340,-679,-347,384,-663,365,373,-644,482,459,-651,523,386,-97,-390,1164,-92,-376,1176,-98,-349,1180,-106,
-295,1168,-105,-263,1148,-108,-217,1124,-141,-257,1112,-137,-209,1080,-200,-252,1010,-183,-223,1000,-212,-281,980,-115,-414,1085,-166,-391,1029,-174,-345,1114,-218,-373,982,-72,-230,1147,-38,-242,1162,0,-246,1156,-73,-301,1191,-38,-308,1203,0,-310,1207,-64,-352,1199,-32,-355,1210,0,-355,1214,-80,-401,
1166,-73,-397,1181,-56,-376,1193,-29,-379,1204,0,-379,1208,-65,-409,1161,-54,-412,1172,-45,-398,1187,-22,-400,1192,0,-400,1194,-64,-412,1139,-53,-421,1148,-34,-415,1174,-17,-417,1173,0,-416,1173,-88,-414,1114,-75,-438,1126,-34,-426,1151,-17,-429,1152,0,-427,1151,-197,-367,1014,-198,-342,1053,
-154,-383,1044,-138,-376,1109,-149,-364,1112,-175,-359,1070,-158,-369,1083,-161,-374,1055,-178,-370,1033,-98,-393,1151,-85,-399,1149,-76,-409,1145,-77,-403,1129,-90,-397,1106,-114,-397,1081,-147,-408,1052,-139,-393,1055,-137,-339,1157,-209,-324,1034,-219,-347,987,-142,-287,1138,-204,-274,1020,-213,-291,989,-42,
-446,1138,-20,-449,1138,0,-451,1142,-148,-381,1055,-130,-375,1102,-147,-368,1083,-153,-376,1064,-103,-396,1141,-93,-402,1145,-84,-400,1139,-80,-395,1121,-93,-387,1095,-113,-387,1072,-136,-385,1058,-88,-531,1174,-52,-531,1171,-26,-545,1182,-182,-412,1032,-119,-434,1095,-153,-427,1061,-297,-694,1023,0,-547,
1185,-260,-618,1058,-130,-375,1142,-118,-388,1139,-115,-386,1129,-133,-362,1155,-277,-643,1041,-296,-678,1022,-206,-792,1067,-253,-743,1047,-249,-523,1046,-277,-718,1036,-234,-573,1073,-232,-594,1086,-273,-559,1029,-264,-595,1052,-286,-624,1030,-316,-679,1004,-318,-703,1003,-140,-372,1063,-126,-365,1096,-140,-362,1077,
-145,-375,1069,-103,-393,1134,-96,-391,1133,-87,-382,1130,-89,-374,1109,-101,-366,1085,-114,-378,1070,-127,-372,1063,-111,-373,1118,-117,-358,1092,-131,-356,1074,-103,-368,1115,-104,-361,1098,-114,-355,1075,-96,-369,1116,-295,-737,1015,-263,-761,1030,-207,-816,1051,-286,-679,1030,-285,-689,1030,-269,-703,1043,-247,
-724,1057,-208,-771,1078,-272,-653,1043,-258,-635,1059,-132,-559,1158,-201,-590,1111,-232,-608,1089,-254,-649,1062,-229,-633,1086,-244,-663,1058,-220,-650,1080,-229,-674,1036,-207,-671,1058,-222,-674,1020,-199,-675,1037,-224,-635,998,-197,-657,1011,-274,-676,1032,-273,-684,1034,-264,-661,1043,-263,-676,1030,-262,-679,
1031,-251,-670,1040,-251,-673,1009,-252,-673,1010,-238,-675,1022,-247,-671,995,-248,-671,996,-238,-668,1002,-257,-647,966,-255,-660,969,-239,-634,976,-212,-657,1030,-206,-662,1054,-226,-687,1068,-242,-704,1067,-260,-691,1047,-247,-683,1046,-232,-673,1029,-237,-665,1006,-242,-665,971,-219,-659,995,-198,-618,1111,
-191,-637,1104,-179,-664,1078,-56,-548,1186,-133,-587,1156,-128,-615,1146,-120,-655,1111,-26,-553,1190,0,-555,1192,-94,-552,1174,-97,-581,1170,-98,-608,1160,-92,-651,1119,-61,-578,1182,-64,-606,1171,-59,-645,1127,-28,-580,1187,-33,-607,1175,-30,-644,1131,0,-582,1188,0,-610,1176,0,-644,1136,-175,
-671,1062,-116,-667,1087,-89,-666,1097,-56,-663,1103,-28,-656,1107,0,-655,1110,-165,-657,1058,-176,-659,1074,-197,-698,1096,-214,-731,1091,-141,-856,1069,-148,-811,1108,-120,-660,1087,-125,-667,1105,-148,-712,1130,-150,-760,1125,-65,-879,1083,-72,-832,1134,-58,-671,1123,-60,-673,1138,-68,-722,1160,-71,-773,
1155,0,-883,1087,0,-836,1150,0,-663,1139,0,-672,1151,0,-727,1167,0,-777,1167,-213,-663,1068,-233,-672,1050,-242,-674,1034,-254,-676,1022,-254,-676,1023,-214,-673,1062,-237,-674,1038,-186,-653,1091,-125,-636,1129,-94,-631,1144,-63,-629,1152,-31,-632,1157,0,-626,1157,-183,-672,1091,-137,-684,1125,
-62,-687,1152,0,-686,1161,-83,-669,1072,-112,-665,1065,-168,-666,1042,-55,-670,1110,-120,-649,1072,-160,-654,1033,0,-674,1066,-22,-666,1063,-52,-664,1060,0,-662,1126,-239,-602,973,-207,-605,999,-282,-625,921,-275,-661,930,-255,-601,947,-263,-674,930,-230,-667,951,-86,-643,1071,-109,-640,1059,-174,
-609,1032,-60,-668,1080,-116,-665,1049,-184,-658,986,0,-647,1070,-23,-640,1069,-54,-640,1067,0,-674,1095,-247,-604,966,-201,-604,980,-298,-633,898,-309,-650,892,-261,-608,943,-280,-691,914,-247,-697,932,-78,-591,1064,-110,-597,1050,-169,-599,1013,-72,-702,1073,-131,-698,1034,-209,-687,962,0,-611,
1065,-23,-596,1065,-49,-595,1064,0,-714,1078,-253,-550,958,-216,-542,992,-299,-605,884,-314,-646,872,-270,-558,935,-279,-729,903,-243,-741,928,-82,-538,1070,-113,-534,1064,-180,-537,1025,-69,-775,1054,-136,-746,1040,-203,-734,966,0,-549,1056,-25,-548,1061,-53,-542,1069,0,-790,1065,-263,-492,947,
-222,-487,992,-304,-577,865,-321,-636,852,-281,-503,922,-279,-754,891,-240,-773,918,-87,-488,1075,-117,-483,1061,-186,-481,1021,-66,-841,1032,-138,-800,1018,-196,-771,953,0,-504,1061,-28,-500,1067,-57,-491,1071,0,-842,1046,-273,-424,929,-231,-417,961,-321,-540,830,-333,-625,816,-294,-441,896,-281,
-786,854,-238,-813,877,-92,-417,1030,-127,-417,1020,-192,-414,984,-51,-869,966,-145,-826,942,-191,-820,902,0,-447,1009,-30,-437,1026,-56,-426,1034,0,-873,959,-254,-342,839,-211,-324,852,-342,-493,763,-372,-598,741,-288,-366,823,-300,-790,761,-251,-833,770,-79,-310,896,-113,-306,888,-170,-316,
862,-70,-914,851,-144,-862,815,-199,-846,779,0,-346,893,-18,-335,900,-48,-321,900,0,-929,839,-233,-250,708,-197,-231,713,-373,-432,649,-393,-566,627,-283,-273,701,-326,-766,612,-270,-803,611,-66,-192,737,-98,-190,732,-161,-212,720,-72,-940,628,-160,-898,624,-222,-847,617,0,-242,738,
-6,-224,741,-36,-205,739,0,-980,642,-281,-198,494,-246,-173,495,-409,-396,462,-422,-536,438,-324,-234,487,-343,-760,436,-294,-808,430,-89,-134,504,-130,-128,503,-205,-156,494,-85,-959,446,-173,-926,442,-246,-879,436,0,-191,520,-8,-171,510,-48,-149,507,0,-992,449,-284,-245,257,-244,
-220,259,-421,-418,224,-408,-523,211,-330,-281,250,-346,-728,210,-322,-805,186,-92,-180,265,-132,-178,264,-206,-207,256,-89,-1085,93,-198,-942,71,-284,-895,118,0,-223,289,-17,-205,281,-54,-190,269,0,-1100,100,-251,-341,47,-210,-325,54,-379,-452,13,-362,-513,-17,-298,-364,37,-249,-648,
-38,-240,-745,-44,-80,-297,64,-108,-300,68,-170,-324,72,-74,-881,-41,-131,-856,-47,-193,-813,-40,0,-318,87,-19,-311,74,-43,-303,67,0,-893,-37,-175,-471,-63,-163,-446,-65,-265,-499,-78,-246,-539,-76,-193,-478,-65,-193,-592,-73,-174,-614,-70,-60,-438,-64,-85,-456,-62,-132,-439,-66,
-51,-649,-72,-95,-636,-65,-143,-632,-76,0,-467,-42,-20,-463,-44,-36,-441,-62,0,-642,-56,-302,-596,1013,-340,-679,981,-292,550,935,-393,527,896,-487,499,835,-565,444,760,-677,201,520,-691,106,484,-664,289,580,-633,368,669,-204,-850,1031,-141,-890,1050,-67,-911,1065,0,-911,1072,-339,
-713,974,-80,-1164,819,-161,-1155,791,-144,-926,1031,-310,-768,992,-265,-802,1011,-75,-952,1060,0,-1158,875,0,-955,1071,-209,-888,1003,-604,-630,499,-624,-534,418,-567,-841,443,-658,-519,-7,-604,-739,143,-575,-845,186,-538,-918,248,-488,-971,325,-382,-1063,492,-76,-1182,755,-572,-796,-29,-158,-1169,
714,0,-1162,823,-610,-723,-120,-563,-898,-91,-604,-841,-188,-564,-1088,-147,-597,-1035,-253,-590,-1239,-189,-628,-1178,-301,-646,-1373,-223,-681,-1316,-330,-715,-1488,-256,-757,-1409,-365,-810,-1559,-295,-851,-1494,-396,-512,-928,97,-540,-868,39,-480,-1011,61,-535,-957,-12,-497,-1170,31,-536,-1137,-53,-528,-1324,-21,
-563,-1277,-99,-573,-1473,-48,-622,-1424,-128,-655,-1589,-87,-686,-1542,-169,-786,-1617,-209,-473,-980,158,-482,-1358,50,-522,-1507,26,-590,-1636,-13,0,-1179,754,-74,-1196,570,-151,-1185,540,0,-1199,580,-350,-1086,353,-67,-1213,419,-139,-1211,411,0,-1212,409,-316,-1139,282,-61,-1383,350,-128,-1378,345,0,
-1388,356,-306,-1293,247,-64,-1544,333,-258,-1486,266,-127,-1534,325,0,-1548,340,-318,-1460,221,-288,-1638,231,-346,-1613,191,-211,-1656,261,-189,-1511,297,-616,-787,-308,-615,-982,-370,-638,-1127,-421,-687,-1244,-453,-765,-1347,-469,-860,-1438,-501,-575,-745,-426,-588,-933,-473,-620,-1071,-522,-659,-1201,-544,-734,-1323,
-567,-817,-1427,-601,-498,-708,-554,-516,-897,-581,-553,-1033,-613,-594,-1167,-627,-668,-1304,-657,-761,-1416,-702,-428,-674,-645,-432,-866,-656,-457,-1006,-686,-495,-1148,-716,-575,-1295,-750,-674,-1424,-795,-341,-645,-727,-352,-837,-735,-369,-982,-764,-396,-1137,-793,-465,-1300,-823,-559,-1449,-873,-250,-615,-790,-251,-810,-796,
-266,-956,-806,-285,-1118,-833,-331,-1315,-875,-424,-1475,-932,0,-576,-850,0,-784,-809,0,-921,-825,0,-1082,-842,0,-1315,-892,0,-1520,-968,-741,-205,134,-791,291,-180,-580,1007,-624,-480,1092,-675,-773,612,-341,-744,733,-440,-780,178,-134,-718,-422,85,-738,-56,242,-734,-184,226,-699,-429,194,-714,
82,265,-682,230,307,-785,202,-68,-776,147,-201,-789,84,-267,-737,-132,-329,-771,-42,-329,-671,954,-280,-455,1195,-349,0,1305,-365,-552,1117,-316,0,1302,17,0,1254,289,-358,1178,257,-649,-476,-111,-622,-658,-251,-597,-591,-396,-519,-572,-555,-446,-556,-659,-343,-526,-750,-244,-509,-797,-387,-1058,
570,-503,-957,403,-559,-895,330,-605,-816,267,-632,-706,230,-361,429,938,-325,-810,955,-276,-852,980,-37,-279,1187,-328,-497,966,-540,-68,782,-579,-112,765,-498,-11,806,-532,20,789,-468,-71,831,-519,-34,794,-162,-88,975,-409,-91,861,-111,4,959,-646,-439,395,-646,-600,89,-662,-575,207,
-244,-1142,651,-243,-1117,782,-512,-927,504,-317,-1093,719,-387,-1055,651,-165,-1144,838,-82,-1154,869,-320,-1104,572,-245,-1131,729,-320,-1104,655,-291,-1123,424,-262,-1171,337,-205,-1197,382,-224,-1157,487,-444,-1008,218,-417,-1394,129,-457,-1554,93,-690,-416,0,-663,-436,-193,0,-460,-889,-735,-180,-364,-696,
-175,-536,-618,-145,-679,-530,-117,-817,-407,-112,-924,-295,-112,-995,0,-109,-1111,-754,-101,-391,-732,-65,-575,-644,-40,-715,-548,-1,-855,-414,16,-946,-309,22,-1025,0,20,-1156,-780,-13,-401,-737,53,-606,-655,93,-743,-538,137,-873,-425,165,-970,-326,177,-1050,0,193,-1166,-800,141,-338,-739,304,
-592,-659,390,-745,-558,457,-881,-464,498,-967,-375,533,-1031,0,571,-1164,-792,239,-250,-778,518,-467,-701,636,-592,-623,737,-714,-520,828,-820,-427,911,-888,0,1018,-974,-393,1216,-5,-513,1135,-2,-485,1103,250,-619,638,483,-626,1006,-21,-712,804,-32,-557,745,584,-734,801,-241,-757,666,-172,
-780,335,-95,-458,822,671,-336,878,717,-206,813,826,0,845,842,-94,833,836,-678,789,140,-595,988,217,-737,652,-24,-712,633,97,-75,-1190,674,-156,-1178,634,0,-1191,680,-644,-552,-169,-237,-1144,566,-310,-1108,493,-374,-1069,421,-623,-615,-63,-601,-699,27,-576,-794,87,-513,-934,190,-467,
-982,262,-544,-876,139,-667,-488,-277,-723,-181,-433,-758,-78,-471,-779,27,-490,-795,219,-456,-792,383,-348,-767,491,-128,-583,895,388,-650,753,285,-691,607,208,-465,1001,451,0,1150,515,-89,940,748,0,956,753,-341,1078,475,-113,-1513,-972,-77,-575,-854,-79,-791,-819,-88,1135,513,-184,1001,
-950,-139,579,-1114,-73,-464,-882,-135,1291,16,-196,1285,-368,-122,189,-1148,-110,19,-1134,-95,-110,-1082,-97,1243,294,-78,-1090,-843,-82,-933,-823,-85,-1319,-896,-440,-1049,123,-410,-1068,178,-450,-1211,104,-396,-1241,159,-249,-1340,301,-194,-1366,331,-162,-589,-832,-206,-1318,-894,-225,1226,276,-162,-478,-847,
-199,-110,-1053,-170,-942,-821,-261,-1498,-955,-266,559,-1077,-234,186,-1101,-216,18,-1083,-326,970,-937,-314,1257,-366,-182,-1110,-845,-261,1263,8,-160,-794,-810,-204,1122,515,-364,133,910,-327,133,919,-402,129,899,-433,118,868,-453,111,842,-464,101,830,-467,93,822,-470,88,818,-469,85,818,-463,
79,817,-454,73,831,-433,63,855,-411,56,881,-373,53,906,-330,52,916,-292,58,912,-256,59,899,-232,66,889,-285,125,917,-250,110,910,-232,101,910,-225,89,900,-219,83,897,-219,75,893,-227,72,891,-228,94,906,-367,132,890,-327,131,900,-407,128,872,-434,121,846,-452,112,
824,-462,106,814,-467,99,806,-466,94,802,-466,88,799,-467,84,797,-459,73,806,-434,61,828,-411,57,856,-376,52,883,-326,54,896,-291,55,894,-250,64,877,-235,68,870,-281,125,899,-246,116,892,-230,108,884,-226,93,881,-221,86,878,-220,81,877,-225,76,874,-230,99,881,
-366,178,903,-323,180,913,-407,170,885,-434,157,863,-456,142,843,-471,127,828,-479,113,819,-483,101,813,-485,86,813,-484,74,811,-470,50,827,-449,28,846,-420,9,856,-371,6,875,-315,-8,898,-270,0,893,-238,14,883,-206,35,868,-273,169,913,-235,150,903,-208,130,888,-186,
97,864,-184,84,858,-185,70,856,-191,54,862,-193,112,876,-366,220,870,-318,219,878,-407,203,854,-437,185,836,-460,166,822,-477,145,810,-487,126,801,-494,106,797,-496,89,794,-493,74,792,-479,39,800,-461,13,811,-426,-14,826,-378,-33,841,-313,-41,847,-263,-29,844,-230,-14,
836,-192,19,828,-265,209,878,-220,184,869,-192,156,857,-171,105,839,-169,86,835,-170,67,831,-178,45,828,-176,129,845,-363,243,833,-313,244,837,-406,226,822,-436,205,808,-459,183,797,-478,162,786,-489,138,776,-495,115,770,-496,94,767,-493,73,764,-479,36,765,-460,8,773,
-428,-23,783,-377,-47,791,-311,-56,796,-260,-42,797,-225,-26,796,-188,10,795,-261,237,836,-214,206,831,-182,175,821,-160,113,806,-159,91,802,-161,68,797,-170,42,796,-168,143,814,-359,253,801,-310,255,804,-400,239,793,-432,216,784,-454,196,772,-472,173,763,-484,148,755,-490,
121,748,-491,97,745,-489,77,740,-474,37,740,-455,6,744,-422,-22,749,-375,-47,754,-311,-59,760,-258,-45,763,-225,-28,765,-187,9,767,-258,245,803,-214,217,799,-182,185,792,-157,121,781,-156,95,778,-159,71,773,-169,41,770,-164,152,786,-355,257,774,-156,99,759,-396,244,
770,-185,192,769,-451,201,753,-466,178,745,-486,126,732,-488,100,728,-257,-40,738,-469,38,721,-450,10,722,-420,-19,724,-372,-43,727,-309,-53,732,-484,80,723,-226,-25,742,-188,10,746,-479,152,738,-215,222,773,-257,249,776,-428,222,763,-158,127,761,-308,258,776,-159,74,755,
-169,43,750,-166,160,766,-351,257,750,-158,104,741,-389,245,748,-189,195,748,-444,204,735,-461,181,728,-477,131,716,-478,105,711,-257,-33,714,-462,45,702,-445,17,701,-415,-10,700,-368,-35,702,-307,-45,708,-478,83,707,-226,-19,721,-189,15,726,-472,156,722,-218,223,750,-259,
248,751,-420,225,741,-160,132,742,-306,258,751,-160,79,737,-170,48,732,-171,164,745,-346,253,726,-163,110,719,-383,244,724,-195,196,724,-436,207,714,-453,185,710,-468,136,697,-470,112,693,-258,-21,689,-453,53,683,-436,27,679,-407,1,676,-363,-22,677,-305,-31,682,-467,90,
689,-230,-10,697,-192,22,704,-463,161,704,-223,223,725,-261,245,726,-413,225,719,-168,137,720,-304,254,726,-165,83,716,-175,54,710,-177,167,722,-342,243,695,-176,115,690,-374,236,694,-208,194,695,-421,202,686,-438,183,684,-452,140,673,-452,117,668,-264,-3,661,-438,66,657,
-421,42,652,-396,17,649,-356,-2,649,-306,-10,654,-451,97,665,-236,8,668,-203,36,675,-448,162,678,-233,217,695,-267,234,695,-400,220,691,-181,141,691,-305,243,695,-178,93,687,-187,66,681,-191,168,693,-353,79,608,-344,69,609,-338,57,611,-316,53,611,-360,111,607,-299,
69,609,-287,87,607,-358,153,615,-295,185,628,-306,193,632,-343,185,628,-277,146,615,-315,199,636,-275,117,610,-279,102,608,-281,161,619,-360,100,607,-293,76,608,-246,46,634,-416,93,632,-222,166,652,-217,82,642,-209,104,646,-309,222,659,-214,145,651,-380,204,655,-282,215,
656,-256,202,655,-417,160,645,-231,61,636,-260,37,631,-419,107,634,-310,24,626,-347,30,625,-375,45,625,-396,62,627,-408,80,630,-279,30,629,-420,122,636,-420,143,640,-342,-1648,-1011,-150,-1667,-1021,-512,-1616,-994,-666,-1570,-936,-791,-1532,-859,-856,-1519,-761,-914,-1512,-659,-978,-1524,-549,
-982,-1575,-438,-948,-1637,-339,-401,-1585,142,-372,-1427,175,-354,-1268,202,-365,-1099,231,-400,-1044,286,-423,-1025,342,-439,-1018,408,-444,-1006,486,-452,-998,574,-343,-775,937,-328,-743,977,-312,-724,1004,-277,-693,1036,-266,-687,1039,-255,-683,1037,-250,-675,1027,-247,-672,1015,-247,-668,993,-251,-660,966,-273,
-663,926,-296,-670,903,-296,-686,889,-297,-697,873,-307,-710,840,-340,-700,757,-376,-665,621,-383,-649,435,-367,-621,209,-304,-578,-37,-219,-566,-75,-230,-488,-72,-338,-408,26,-375,-351,238,-366,-315,475,-339,-342,674,-316,-427,794,-305,-489,866,-291,-539,894,-282,-580,909,-279,-619,920,-273,-611,
930,-250,-640,967,-241,-669,997,-245,-674,1012,-250,-676,1025,-258,-674,1032,-268,-669,1034,-277,-666,1035,-304,-652,1015,-324,-642,995,-686,114,537,-676,195,570,-659,270,627,-625,342,713,-556,413,803,-473,456,869,-374,477,918,-271,496,954,-180,519,989,-86,528,996,0,534,999,-322,140,944,
-362,142,936,-401,134,925,-439,123,899,-466,110,867,-474,102,857,-479,93,840,-480,90,829,-478,81,821,-474,74,821,-465,62,835,-450,49,863,-418,39,897,-377,34,921,-327,34,927,-285,37,928,-250,41,918,-208,52,902,-281,133,940,-243,120,932,-215,104,924,-188,85,906,-178,
81,898,-176,72,895,-181,65,896,-196,94,916,-157,55,907,-229,155,943,-198,134,937,-410,157,913,-485,132,861,-501,116,835,-509,101,818,-511,88,808,-512,77,806,-487,38,810,-506,67,806,-381,2,888,-428,7,862,-330,-1,905,-282,4,912,-181,38,910,-238,13,913,-462,21,
828,-179,109,926,-151,69,906,-160,96,914,-155,84,906,-271,168,941,-365,172,932,-317,175,944,-452,146,892,-377,-222,910,-104,-322,1178,-225,-322,966,-34,-331,1210,-70,-328,1198,0,-332,1213,-212,-302,1023,-224,-318,981,-139,-311,1148,-221,-119,938,-303,-157,917,-340,-127,892,-240,-91,911,
-33,-113,1066,0,-114,1066,-64,-112,1060,-514,-249,852,-562,-210,794,-288,-271,943,-323,-338,946,-204,-261,968,-73,-270,1174,-22,-474,1138,0,-476,1142,-120,-468,1113,-45,-470,1139,-287,-373,962,-488,58,811,-476,62,819,-466,70,833,-222,42,908,-230,54,902,-215,33,909,-190,20,909,-512,
52,799,-173,16,913,-531,50,793,-168,-65,948,-563,32,768,-155,-181,1023,-580,16,747,-104,-34,988,-604,-5,716,-705,-240,352,-155,-209,1034,-173,-238,1056,-186,-319,1104,-178,-265,1074,-732,-335,101,-713,-316,193,-547,43,785,-131,-46,964,-461,76,823,-242,63,890,-464,79,800,-240,66,
870,-478,63,817,-221,23,875,-488,58,795,-210,-1,832,-488,57,764,-205,-10,796,-484,57,739,-205,-13,765,-478,59,721,-206,-10,743,-470,65,704,-207,-4,723,-463,73,686,-211,3,701,-447,81,663,-219,19,671,-409,176,648,-397,192,652,-236,185,654,-359,216,657,-208,123,649,
-337,223,660,-468,65,826,-226,49,907,-499,55,806,-206,25,911,-186,-291,1087,-152,1,919,-477,-188,858,0,-283,1191,-167,-473,1087,-243,-410,987,-218,-481,1067,-77,-468,1130,-224,-323,954,-393,-546,914,-371,-473,936,-364,-731,934,-366,-677,946,-348,-631,968,-325,-576,986,-259,-302,951,-332,
-244,932,-366,-311,931,-353,-558,956,-416,-289,915,-560,-383,778,-598,-327,711,-565,-458,711,-604,-392,633,-378,-621,935,-397,-686,910,-84,-997,1044,-154,-975,1009,-220,-942,973,-288,-908,942,-344,-856,911,0,-1003,1062,-371,-809,898,-389,-754,893,-310,-1009,863,-242,-1044,896,-169,-1077,941,-88,-1102,
980,-443,-811,796,-420,-890,812,0,-1109,991,-369,-965,837,-452,-622,848,-457,-713,819,-605,-159,738,-640,-263,648,-636,-316,571,-629,-91,694,-663,-193,598,-670,-238,531,-635,-41,665,-677,-125,559,-685,-165,494,-640,9,646,-685,-52,530,-689,-83,464,-651,66,645,-688,29,520,-696,12,464,
-412,579,872,-574,477,713,0,635,964,-97,629,952,-202,618,942,-694,101,434,-308,602,914,-501,543,800,-674,206,471,-664,305,532,-636,396,620,-704,-112,404,-708,-4,407,-693,-203,418,-672,-287,450,-641,-371,482,-614,-453,534,-425,-698,867,-580,-540,622,-254,-38,900,-301,-962,902,0,
-1073,1044,-424,-782,843,-237,-1003,935,-93,-1065,1026,-168,-1038,978,-399,-858,849,-361,-922,874,-415,-618,896,-324,-50,886,-86,-1127,947,-168,-1106,908,-244,-1077,861,-314,-1044,823,-377,-1003,788,0,-1134,955,-428,-932,753,-467,-849,734,-488,-726,749,-527,630,717,-593,545,618,-437,683,799,-324,713,
856,-660,342,432,-638,451,519,-722,-160,291,-726,-36,301,-699,91,323,-686,-402,302,-674,219,367,-615,-749,375,-646,-642,330,-662,-519,314,0,755,900,-96,747,895,-206,732,887,-706,-284,297,-121,21,936,-200,-15,906,-323,-84,886,-272,-180,932,-207,-140,956,-153,-150,1014,-157,-117,995,
-122,-145,1043,-123,-111,1025,-95,-150,1068,-91,-112,1052,-297,-524,998,-463,413,897,-547,379,836,-615,312,753,-651,251,672,-668,190,620,-677,121,588,-171,466,1004,0,-295,-1004,-85,-301,-993,-176,-307,-953,-266,-320,-886,-368,-330,-810,-475,-345,-706,-557,-364,-592,-636,-364,-464,-679,-336,-377,-705,
-308,-312,-687,-376,-272,-668,-417,-344,-530,-460,-572,-459,-452,-683,-350,-429,-767,-252,-409,-828,-169,-392,-900,-80,-380,-938,0,-374,-947,-616,-456,-442,-415,-458,901,-457,-447,872,-430,-540,871,-469,-532,827,-488,-623,794,-84,-1146,909,-166,-1127,875,-242,-1099,822,-316,-1073,773,-385,-1037,724,0,-1151,
915,-446,-970,670,-498,-886,622,-545,-725,610,-529,-600,716,-514,-509,781,-512,-428,834,-240,-62,899,-456,-271,889,-415,-200,888,-174,-34,918,-139,-16,941,-358,90,607,-307,62,609,-359,126,608,-359,139,610,-355,165,619,-349,175,622,-287,175,623,-337,194,633,-274,132,613,-331,200,636,
-262,447,976,-79,475,1014,0,478,1016,-308,-434,964,-345,-405,943,-540,-314,820,-585,-263,764,-627,-204,707,-647,-141,648,-662,-85,611,-669,-24,587,-674,48,576,-275,-473,1002,-445,-360,907,-394,-382,925,-490,-348,874,-129,-539,1150,-144,-834,1091,-63,-852,1109,0,-860,1105,-293,-707,1024,-291,
-661,1029,-204,-576,1103,-203,-549,1091,0,-515,1146,-24,-513,1146,-51,-504,1149,-82,-507,1147,-125,-511,1138,-147,-417,1011,-138,-482,1048,-134,-536,1044,-129,-599,1036,-164,-601,1135,-161,-626,1127,-149,-659,1096,-167,-572,1136,-166,-196,264,-168,-142,500,-115,-193,729,-130,-312,881,-126,-638,1053,-134,-668,
1059,-156,-643,1112,-147,-666,1076,-164,-522,1118,-167,-555,1133,-104,-456,-62,-139,-309,65,-682,893,-529,0,1206,-726,-783,445,-249,-205,1177,-720,-339,1152,-715,-777,116,-241,-395,708,-1008,-481,676,-920,-750,410,-537,-793,190,-301,-588,609,-820,-671,517,-677,0,804,-1095,-800,304,-414,-162,787,-1078,
-288,748,-1051,-790,28,-303,-739,183,-617,-798,77,-376,-444,326,-984,-549,294,-893,-653,243,-762,0,387,-1152,-348,353,-1053,-782,133,-481,-131,382,-1134,-248,372,-1100,-674,396,307,-750,500,-23,-733,487,67,-716,465,152,-697,248,240,-766,352,-25,-752,352,42,-735,326,115,-739,36,190,-777,
210,-9,-766,209,45,-754,193,95,-677,-427,-63,-689,-399,-142,-726,-190,-309,-707,-316,-250,-695,-359,-204,-749,-79,180,-791,-216,39,-854,193,-117,-812,-370,-1,-848,119,-49,-844,206,-198,-861,127,-287,-851,-94,-342,-863,-16,-355,-839,-402,-35,-783,-328,19,-851,172,-245,-866,69,-322,-785,-76,
40,-831,71,-11,-815,44,11,-800,13,34,-825,-440,-97,-815,-384,-150,-833,-170,-313,-829,-278,-254,-826,-320,-217,-788,-129,42,-805,-211,10,-872,176,-108,-811,-356,-20,-862,102,-53,-869,188,-181,-892,111,-269,-882,-97,-336,-888,-29,-332,-847,-382,-51,-802,-304,-1,-885,158,-232,-898,54,-296,
-802,-87,6,-848,50,-19,-836,2,-3,-823,-26,2,-840,-398,-100,-838,-351,-162,-866,-168,-310,-857,-271,-240,-857,-300,-209,-804,-127,17,-822,-205,-8,-874,120,-100,-808,-336,-33,-854,66,-56,-864,142,-156,-881,82,-233,-885,-104,-303,-880,-36,-292,-839,-350,-73,-808,-287,-8,-873,124,-199,-885,
32,-261,-807,-89,-20,-852,17,-38,-843,-18,-24,-836,-42,-21,-843,-342,-109,-853,-316,-155,-881,-158,-292,-863,-247,-232,-861,-280,-191,-810,-128,-7,-807,-179,-46,-826,91,-126,-787,-282,-36,-813,45,-75,-821,107,-173,-849,55,-221,-883,-129,-274,-880,-69,-264,-820,-308,-73,-779,-246,-25,-830,86,
-197,-865,6,-238,-805,-99,-42,-836,3,-56,-846,-28,-44,-840,-55,-47,-829,-306,-104,-831,-276,-139,-875,-153,-266,-851,-215,-219,-833,-249,-177,-803,-132,-35,-770,-151,-50,-831,-13,-129,-745,-248,-68,-822,-20,-99,-835,-6,-150,-867,-22,-191,-873,-117,-236,-872,-91,-231,-788,-263,-88,-744,-212,-54,
-846,-8,-170,-877,-50,-211,-803,-107,-59,-830,-26,-82,-835,-34,-73,-830,-66,-68,-806,-259,-109,-805,-245,-150,-868,-146,-239,-836,-197,-199,-813,-228,-174,-787,-129,-52,-811,-99,-79,-807,-150,-222,-825,-166,-229,-816,-91,-67,-780,-130,-63,-790,-214,-181,-805,-189,-211,-836,-140,-233,-769,-221,-162,-753,
-224,-141,-824,-73,-78,-819,-51,-79,-832,-42,-96,-801,-112,-68,-862,-69,-195,-851,-49,-156,-741,-190,-75,-747,-226,-117,-849,-97,-221,-845,-122,-230,-857,-54,-179,-845,-48,-138,0,-210,-1056,-90,-213,-1042,-184,-217,-999,-281,-220,-941,-569,818,490,-461,903,577,-392,-223,-870,-632,697,393,-669,567,
304,-508,-231,-764,0,1067,649,-334,976,606,-84,1053,644,-585,-254,-627,-696,-262,-400,-716,-245,-340,-200,1025,633,-661,-272,-487,-693,431,235,-713,290,179,-741,147,143,-713,-251,-280,-792,-34,42,-834,-223,-283,-803,-54,3,-866,-212,-279,-823,-64,-23,-875,-208,-261,-826,-76,-46,-867,-189,-246,
-821,-87,-61,-853,-169,-226,-832,-43,-109,-741,-215,-88,-842,-43,-124,-761,-151,-67,-807,10,-95,-790,-129,-46,-777,-155,-39,-857,-200,-202,-836,-229,-164,-838,-29,-64,-819,-11,-68,-750,-224,-38,-861,15,-203,-878,-23,-226,-822,-263,-103,-808,-268,-80,-800,-105,-53,-835,-61,-61,-831,41,-179,-826,
44,-157,-885,-119,-256,-883,-81,-250,-890,-145,-250,-831,-248,-135,-752,-255,-53,-826,38,-129,-824,-83,-55,-880,-173,-231,-785,-172,-193,-780,-141,-93,-802,-97,-103,-787,-78,-113,-825,-60,-141,-839,-261,-181,-807,-133,-29,-832,111,-124,-812,-48,-110,-798,-116,-77,-836,107,-202,-840,-49,-36,-825,-184,
-31,-823,-330,-81,-765,-198,-174,-754,-206,-150,-838,-81,-184,-833,-65,-157,-799,-96,-206,-835,-57,-131,-758,-154,-89,-796,-107,-211,-801,-82,-174,-774,-136,-81,-781,-188,-191,-796,-170,-210,-809,-131,-227,-814,-79,-87,-807,-59,-96,-797,-87,-189,-800,-74,-159,-774,-181,-185,-767,-190,-163,-867,-197,-254,
-829,-69,-35,-750,-169,-96,-753,-204,-121,-825,-101,-212,-764,-167,-110,-757,-183,-144,-819,-116,-223,-841,-73,-171,-801,-69,-145,-803,-109,-93,-798,-137,-215,-826,-51,-116,-748,-186,-106,-814,-64,-136,-769,-153,-100,-855,19,-257,-847,12,-45,-802,-306,-35,-794,-119,-216,-792,-155,-205,-837,-291,-150,-873,
-64,-278,-823,127,-170,-808,-93,-32,-795,-61,-119,-794,-124,-90,-809,-58,-123,-762,-176,-123,-852,73,-230,-831,-322,-110,-877,-160,-274,-879,-126,-287,-847,-27,-36,-853,-231,-226,-833,52,-68,-789,-269,-19,-770,-89,-147,-785,-123,-139,-767,-107,-144,-784,-143,-127,-776,-153,-122,-792,-126,-110,-777,-117,
-187,-785,-131,-188,-776,-98,-181,-791,-149,-193,-783,-165,-180,-781,-150,-150,-772,-165,-139,-776,-94,-123,-791,-108,-116,-782,-79,-130,-785,-145,-104,-769,-93,-165,-783,-131,-159,-766,-115,-166,-783,-101,-198,-790,-133,-206,-783,-116,-204,-785,-153,-172,-773,-170,-157,-795,-132,-42,-837,-238,-170,-820,0,-61,
-871,-5,-232,-829,-285,-71,-839,-59,-54,-828,70,-189,-883,-129,-264,-884,-151,-260,-803,28,-87,-791,-172,-46,-855,-203,-212,-839,-26,-53,-768,-231,-30,-853,42,-212,-837,-282,-96,-802,-102,-48,-820,88,-165,-884,-78,-260,-838,-262,-132,-770,-264,-43,-825,68,-130,-825,-80,-53,-873,-183,-239,-835,
-35,-299,-808,163,-180,-806,136,-127,-817,-114,-295,-779,-222,60,-769,-339,32,-815,137,-224,-831,99,-249,-796,-384,28,-810,-417,-2,-778,-413,-125,-781,-328,-170,-776,-123,78,-775,-62,83,-787,-279,-207,-793,68,19,-781,48,44,-843,42,-278,-798,75,-16,-808,92,-59,-790,-456,-66,-804,-181,
-264,-770,-9,78,-795,-226,-240,-791,-57,-281,-776,112,-174,-765,-122,-284,-760,-216,91,-795,77,-245,-762,-385,40,-734,-379,-108,-765,2,146,-776,114,35,-781,127,-66,-751,-188,-270,-774,122,-118,-753,-339,51,-783,98,-210,-773,-414,18,-736,-321,-163,-759,-104,131,-741,-285,-214,-768,93,70,
-798,21,-267,-781,124,-12,-741,-432,-54,-763,70,122,-748,-237,-244,-325,134,930,-364,135,927,-469,93,832,-465,99,848,-459,106,858,-437,119,886,-403,128,913,-283,124,927,-197,75,890,-208,69,884,-224,63,893,-205,87,897,-210,94,908,-196,79,894,-459,69,837,-252,59,909,-287,
55,922,-220,101,913,-328,52,926,-247,113,918,-374,50,923,-416,54,891,-442,61,862,-467,78,825,-469,85,822,-471,88,825,-234,61,897,-462,73,831,364,133,934,324,135,942,363,151,936,322,149,945,364,163,934,321,161,945,404,128,923,405,143,922,407,152,918,441,117,
898,441,132,900,449,140,897,464,104,870,471,112,865,479,123,866,468,98,855,481,106,851,492,112,842,477,91,842,486,97,832,498,100,825,477,88,831,489,90,821,500,88,814,475,82,826,487,82,815,498,81,810,470,75,826,482,71,814,495,68,810,462,66,838,
470,52,829,478,42,820,447,55,866,451,39,854,458,31,841,417,47,897,420,28,889,424,16,879,379,14,901,376,23,912,377,43,926,331,13,914,329,23,920,326,43,934,285,17,917,285,27,921,287,47,928,244,25,916,249,34,917,248,51,916,191,44,906,201,
49,902,218,60,899,284,126,938,279,140,938,275,153,939,247,112,928,240,128,935,234,143,939,217,99,921,209,111,924,199,124,931,189,86,899,179,88,908,168,91,909,183,79,892,172,81,903,164,83,904,183,73,890,169,70,901,162,69,905,192,65,891,172,61,
902,163,58,905,471,14,816,434,-2,847,384,-12,878,327,-13,897,275,-8,906,227,5,910,165,38,909,496,141,852,513,120,826,523,104,810,525,89,802,526,79,801,523,67,799,498,33,800,371,186,937,317,188,948,417,171,913,462,158,889,265,181,945,219,163,947,
189,144,944,152,105,921,141,86,908,140,70,907,146,53,906,192,99,916,186,102,918,203,90,912,168,122,934,129,118,930,118,95,916,117,74,918,126,56,917,148,139,940,106,123,949,99,94,940,102,67,937,110,47,935,125,150,958,83,116,969,79,81,963,85,
56,946,95,25,950,97,152,984,68,-66,1030,57,108,980,56,72,978,59,32,984,72,-15,997,68,142,990,36,-65,1035,30,103,987,29,69,987,31,31,996,35,-15,1010,35,134,995,484,3,811,441,-17,838,386,-28,867,325,-29,891,265,-21,902,211,-5,909,143,41,
917,513,145,844,533,127,819,542,107,803,544,91,797,543,79,794,539,65,791,513,27,795,369,181,948,311,181,962,421,176,920,470,164,887,261,181,960,213,171,957,175,158,950,561,115,796,555,133,814,534,153,842,194,-170,976,66,-154,1088,34,-160,1099,152,172,968,
116,177,991,84,177,1004,41,172,1008,372,200,967,301,201,981,436,193,931,494,176,889,246,196,983,191,187,983,373,235,989,288,238,1009,449,225,946,524,207,893,216,230,1015,155,203,1005,125,-80,1004,451,-39,833,243,-212,950,560,97,787,560,78,784,554,61,782,578,
127,786,574,149,803,556,175,835,391,-51,860,431,-132,866,580,102,775,576,78,767,571,53,768,549,4,774,189,-201,987,102,-180,1093,69,-192,1117,36,-201,1130,128,-176,1059,227,-246,961,367,288,1000,274,293,1027,459,274,956,539,256,894,169,284,1031,115,226,1024,602,144,
762,594,171,784,577,204,825,493,-110,825,97,-72,1024,602,110,753,598,75,746,589,43,746,570,-16,757,537,-161,814,55,231,1028,364,343,986,268,350,1013,457,329,945,548,304,887,202,915,735,74,299,1040,360,389,962,261,397,995,457,376,924,543,340,863,168,353,1030,
75,357,1035,165,410,1023,71,413,1026,425,628,843,318,652,891,515,584,763,584,508,667,195,569,966,93,578,972,449,747,737,330,787,794,543,682,657,607,585,557,206,670,921,98,681,929,633,163,730,620,195,756,594,235,808,628,126,712,625,77,707,615,33,709,596,
-46,729,652,178,677,638,221,715,607,274,785,656,130,658,672,212,419,661,323,483,637,423,569,696,99,377,714,-17,349,715,-135,340,679,-347,384,663,365,373,644,482,459,651,523,386,97,-390,1164,92,-376,1176,98,-349,1180,106,-295,1168,105,-263,1148,108,-217,1124,141,-257,
1112,137,-209,1080,200,-252,1010,183,-223,1000,212,-281,980,115,-414,1085,166,-391,1029,174,-345,1114,218,-373,982,72,-230,1147,38,-242,1162,73,-301,1191,38,-308,1203,64,-352,1199,32,-355,1210,80,-401,1166,73,-397,1181,56,-376,1193,29,-379,1204,65,-409,1161,54,-412,1172,45,-398,1187,
22,-400,1192,64,-412,1139,53,-421,1148,34,-415,1174,17,-417,1173,88,-414,1114,75,-438,1126,34,-426,1151,17,-429,1152,197,-367,1014,198,-342,1053,154,-383,1044,138,-376,1109,149,-364,1112,175,-359,1070,158,-369,1083,161,-374,1055,178,-370,1033,98,-393,1151,85,-399,1149,76,-409,1145,77,
-403,1129,90,-397,1106,114,-397,1081,147,-408,1052,139,-393,1055,137,-339,1157,209,-324,1034,219,-347,987,142,-287,1138,204,-274,1020,213,-291,989,42,-446,1138,20,-449,1138,148,-381,1055,130,-375,1102,147,-368,1083,153,-376,1064,103,-396,1141,93,-402,1145,84,-400,1139,80,-395,1121,93,-387,
1095,113,-387,1072,136,-385,1058,88,-531,1174,52,-531,1171,26,-545,1182,182,-412,1032,119,-434,1095,153,-427,1061,297,-694,1023,260,-618,1058,130,-375,1142,118,-388,1139,115,-386,1129,133,-362,1155,277,-643,1041,296,-678,1022,206,-792,1067,253,-743,1047,249,-523,1046,277,-718,1036,234,-573,1073,
232,-594,1086,273,-559,1029,264,-595,1052,286,-624,1030,316,-679,1004,318,-703,1003,140,-372,1063,126,-365,1096,140,-362,1077,145,-375,1069,103,-393,1134,96,-391,1133,87,-382,1130,89,-374,1109,101,-366,1085,114,-378,1070,127,-372,1063,111,-373,1118,117,-358,1092,131,-356,1074,103,-368,1115,104,
-361,1098,114,-355,1075,96,-369,1116,295,-737,1015,263,-761,1030,207,-816,1051,286,-679,1030,285,-689,1030,269,-703,1043,247,-724,1057,208,-771,1078,272,-653,1043,258,-635,1059,132,-559,1158,201,-590,1111,232,-608,1089,254,-649,1062,229,-633,1086,244,-663,1058,220,-650,1080,229,-674,1036,207,-671,
1058,222,-674,1020,199,-675,1037,224,-635,998,197,-657,1011,274,-676,1032,273,-684,1034,264,-661,1043,263,-676,1030,262,-679,1031,251,-670,1040,251,-673,1009,252,-673,1010,238,-675,1022,247,-671,995,248,-671,996,238,-668,1002,257,-647,966,255,-660,969,239,-634,976,212,-657,1030,206,-662,1054,
226,-687,1068,242,-704,1067,260,-691,1047,247,-683,1046,232,-673,1029,237,-665,1006,242,-665,971,219,-659,995,198,-618,1111,191,-637,1104,179,-664,1078,56,-548,1186,133,-587,1156,128,-615,1146,120,-655,1111,26,-553,1190,94,-552,1174,97,-581,1170,98,-608,1160,92,-651,1119,61,-578,1182,64,
-606,1171,59,-645,1127,28,-580,1187,33,-607,1175,30,-644,1131,175,-671,1062,116,-667,1087,89,-666,1097,56,-663,1103,28,-656,1107,165,-657,1058,176,-659,1074,197,-698,1096,214,-731,1091,141,-856,1069,148,-811,1108,120,-660,1087,125,-667,1105,148,-712,1130,150,-760,1125,65,-879,1083,72,-832,
1134,58,-671,1123,60,-673,1138,68,-722,1160,71,-773,1155,213,-663,1068,233,-672,1050,242,-674,1034,254,-676,1022,254,-676,1023,214,-673,1062,237,-674,1038,186,-653,1091,125,-636,1129,94,-631,1144,63,-629,1152,31,-632,1157,183,-672,1091,137,-684,1125,62,-687,1152,83,-669,1072,112,-665,1065,
168,-666,1042,55,-670,1110,120,-649,1072,160,-654,1033,22,-666,1063,52,-664,1060,239,-602,973,207,-605,999,282,-625,921,275,-661,930,255,-601,947,263,-674,930,230,-667,951,86,-643,1071,109,-640,1059,174,-609,1032,60,-668,1080,116,-665,1049,184,-658,986,23,-640,1069,54,-640,1067,247,
-604,966,201,-604,980,298,-633,898,309,-650,892,261,-608,943,280,-691,914,247,-697,932,78,-591,1064,110,-597,1050,169,-599,1013,72,-702,1073,131,-698,1034,209,-687,962,23,-596,1065,49,-595,1064,253,-550,958,216,-542,992,299,-605,884,314,-646,872,270,-558,935,279,-729,903,243,-741,
928,82,-538,1070,113,-534,1064,180,-537,1025,69,-775,1054,136,-746,1040,203,-734,966,25,-548,1061,53,-542,1069,263,-492,947,222,-487,992,304,-577,865,321,-636,852,281,-503,922,279,-754,891,240,-773,918,87,-488,1075,117,-483,1061,186,-481,1021,66,-841,1032,138,-800,1018,196,-771,953,
28,-500,1067,57,-491,1071,273,-424,929,231,-417,961,321,-540,830,333,-625,816,294,-441,896,281,-786,854,238,-813,877,92,-417,1030,127,-417,1020,192,-414,984,51,-869,966,145,-826,942,191,-820,902,30,-437,1026,56,-426,1034,254,-342,839,211,-324,852,342,-493,763,372,-598,741,288,
-366,823,300,-790,761,251,-833,770,79,-310,896,113,-306,888,170,-316,862,70,-914,851,144,-862,815,199,-846,779,18,-335,900,48,-321,900,233,-250,708,197,-231,713,373,-432,649,393,-566,627,283,-273,701,326,-766,612,270,-803,611,66,-192,737,98,-190,732,161,-212,720,72,-940,
628,160,-898,624,222,-847,617,6,-224,741,36,-205,739,281,-198,494,246,-173,495,409,-396,462,422,-536,438,324,-234,487,343,-760,436,294,-808,430,89,-134,504,130,-128,503,205,-156,494,85,-959,446,173,-926,442,246,-879,436,8,-171,510,48,-149,507,284,-245,257,244,-220,259,
421,-418,224,408,-523,211,330,-281,250,346,-728,210,322,-805,186,92,-180,265,132,-178,264,206,-207,256,89,-1085,93,198,-942,71,284,-895,118,17,-205,281,54,-190,269,251,-341,47,210,-325,54,379,-452,13,362,-513,-17,298,-364,37,249,-648,-38,240,-745,-44,80,-297,64,108,
-300,68,170,-324,72,74,-881,-41,131,-856,-47,193,-813,-40,19,-311,74,43,-303,67,175,-471,-63,163,-446,-65,265,-499,-78,246,-539,-76,193,-478,-65,193,-592,-73,174,-614,-70,60,-438,-64,85,-456,-62,132,-439,-66,51,-649,-72,95,-636,-65,143,-632,-76,20,-463,-44,36,-441,
-62,302,-596,1013,340,-679,981,292,550,935,393,527,896,487,499,835,565,444,760,677,201,520,691,106,484,664,289,580,633,368,669,204,-850,1031,141,-890,1050,67,-911,1065,339,-713,974,80,-1164,819,161,-1155,791,144,-926,1031,310,-768,992,265,-802,1011,75,-952,1060,209,-888,1003,
604,-630,499,624,-534,418,567,-841,443,658,-519,-7,604,-739,143,575,-845,186,538,-918,248,488,-971,325,382,-1063,492,76,-1182,755,572,-796,-29,158,-1169,714,610,-723,-120,563,-898,-91,604,-841,-188,564,-1088,-147,597,-1035,-253,590,-1239,-189,628,-1178,-301,646,-1373,-223,681,-1316,-330,715,
-1488,-256,757,-1409,-365,810,-1559,-295,851,-1494,-396,512,-928,97,540,-868,39,480,-1011,61,535,-957,-12,497,-1170,31,536,-1137,-53,528,-1324,-21,563,-1277,-99,573,-1473,-48,622,-1424,-128,655,-1589,-87,686,-1542,-169,786,-1617,-209,473,-980,158,482,-1358,50,522,-1507,26,590,-1636,-13,74,-1196,
570,151,-1185,540,350,-1086,353,67,-1213,419,139,-1211,411,316,-1139,282,61,-1383,350,128,-1378,345,306,-1293,247,64,-1544,333,258,-1486,266,127,-1534,325,318,-1460,221,288,-1638,231,346,-1613,191,211,-1656,261,189,-1511,297,616,-787,-308,615,-982,-370,638,-1127,-421,687,-1244,-453,765,-1347,-469,
860,-1438,-501,575,-745,-426,588,-933,-473,620,-1071,-522,659,-1201,-544,734,-1323,-567,817,-1427,-601,498,-708,-554,516,-897,-581,553,-1033,-613,594,-1167,-627,668,-1304,-657,761,-1416,-702,428,-674,-645,432,-866,-656,457,-1006,-686,495,-1148,-716,575,-1295,-750,674,-1424,-795,341,-645,-727,352,-837,-735,369,
-982,-764,396,-1137,-793,465,-1300,-823,559,-1449,-873,250,-615,-790,251,-810,-796,266,-956,-806,285,-1118,-833,331,-1315,-875,424,-1475,-932,741,-205,134,791,291,-180,580,1007,-624,480,1092,-675,773,612,-341,744,733,-440,780,178,-134,718,-422,85,738,-56,242,734,-184,226,699,-429,194,714,82,
265,682,230,307,785,202,-68,776,147,-201,789,84,-267,737,-132,-329,771,-42,-329,671,954,-280,455,1195,-349,552,1117,-316,358,1178,257,649,-476,-111,622,-658,-251,597,-591,-396,519,-572,-555,446,-556,-659,343,-526,-750,244,-509,-797,387,-1058,570,503,-957,403,559,-895,330,605,-816,267,
632,-706,230,361,429,938,325,-810,955,276,-852,980,37,-279,1187,328,-497,966,540,-68,782,579,-112,765,498,-11,806,532,20,789,468,-71,831,519,-34,794,162,-88,975,409,-91,861,111,4,959,646,-439,395,646,-600,89,662,-575,207,244,-1142,651,243,-1117,782,512,-927,504,317,
-1093,719,387,-1055,651,165,-1144,838,82,-1154,869,320,-1104,572,245,-1131,729,320,-1104,655,291,-1123,424,262,-1171,337,205,-1197,382,224,-1157,487,444,-1008,218,417,-1394,129,457,-1554,93,690,-416,0,663,-436,-193,735,-180,-364,696,-175,-536,618,-145,-679,530,-117,-817,407,-112,-924,295,-112,
-995,754,-101,-391,732,-65,-575,644,-40,-715,548,-1,-855,414,16,-946,309,22,-1025,780,-13,-401,737,53,-606,655,93,-743,538,137,-873,425,165,-970,326,177,-1050,800,141,-338,739,304,-592,659,390,-745,558,457,-881,464,498,-967,375,533,-1031,792,239,-250,778,518,-467,701,636,-592,
623,737,-714,520,828,-820,427,911,-888,393,1216,-5,513,1135,-2,485,1103,250,619,638,483,626,1006,-21,712,804,-32,557,745,584,734,801,-241,757,666,-172,780,335,-95,458,822,671,336,878,717,206,813,826,94,833,836,678,789,140,595,988,217,737,652,-24,712,633,97,75,
-1190,674,156,-1178,634,644,-552,-169,237,-1144,566,310,-1108,493,374,-1069,421,623,-615,-63,601,-699,27,576,-794,87,513,-934,190,467,-982,262,544,-876,139,667,-488,-277,723,-181,-433,758,-78,-471,779,27,-490,795,219,-456,792,383,-348,767,491,-128,583,895,388,650,753,285,691,607,
208,465,1001,451,89,940,748,341,1078,475,113,-1513,-972,77,-575,-854,79,-791,-819,88,1135,513,184,1001,-950,139,579,-1114,73,-464,-882,135,1291,16,196,1285,-368,122,189,-1148,110,19,-1134,95,-110,-1082,97,1243,294,78,-1090,-843,82,-933,-823,85,-1319,-896,440,-1049,123,410,-1068,178,
450,-1211,104,396,-1241,159,249,-1340,301,194,-1366,331,162,-589,-832,206,-1318,-894,225,1226,276,162,-478,-847,199,-110,-1053,170,-942,-821,261,-1498,-955,266,559,-1077,234,186,-1101,216,18,-1083,326,970,-937,314,1257,-366,182,-1110,-845,261,1263,8,160,-794,-810,204,1122,515,364,133,910,327,
133,919,402,129,899,433,118,868,453,111,842,464,101,830,467,93,822,470,88,818,469,85,818,463,79,817,454,73,831,433,63,855,411,56,881,373,53,906,330,52,916,292,58,912,256,59,899,232,66,889,285,125,917,250,110,910,232,101,910,225,89,900,219,83,
897,219,75,893,227,72,891,228,94,906,367,132,890,327,131,900,407,128,872,434,121,846,452,112,824,462,106,814,467,99,806,466,94,802,466,88,799,467,84,797,459,73,806,434,61,828,411,57,856,376,52,883,326,54,896,291,55,894,250,64,877,235,68,870,
281,125,899,246,116,892,230,108,884,226,93,881,221,86,878,220,81,877,225,76,874,230,99,881,366,178,903,323,180,913,407,170,885,434,157,863,456,142,843,471,127,828,479,113,819,483,101,813,485,86,813,484,74,811,470,50,827,449,28,846,420,9,856,371,
6,875,315,-8,898,270,0,893,238,14,883,206,35,868,273,169,913,235,150,903,208,130,888,186,97,864,184,84,858,185,70,856,191,54,862,193,112,876,366,220,870,318,219,878,407,203,854,437,185,836,460,166,822,477,145,810,487,126,801,494,106,797,496,89,
794,493,74,792,479,39,800,461,13,811,426,-14,826,378,-33,841,313,-41,847,263,-29,844,230,-14,836,192,19,828,265,209,878,220,184,869,192,156,857,171,105,839,169,86,835,170,67,831,178,45,828,176,129,845,363,243,833,313,244,837,406,226,822,436,205,808,
459,183,797,478,162,786,489,138,776,495,115,770,496,94,767,493,73,764,479,36,765,460,8,773,428,-23,783,377,-47,791,311,-56,796,260,-42,797,225,-26,796,188,10,795,261,237,836,214,206,831,182,175,821,160,113,806,159,91,802,161,68,797,170,42,796,168,
143,814,359,253,801,310,255,804,400,239,793,432,216,784,454,196,772,472,173,763,484,148,755,490,121,748,491,97,745,489,77,740,474,37,740,455,6,744,422,-22,749,375,-47,754,311,-59,760,258,-45,763,225,-28,765,187,9,767,258,245,803,214,217,799,182,185,
792,157,121,781,156,95,778,159,71,773,169,41,770,164,152,786,355,257,774,156,99,759,396,244,770,185,192,769,451,201,753,466,178,745,486,126,732,488,100,728,257,-40,738,469,38,721,450,10,722,420,-19,724,372,-43,727,309,-53,732,484,80,723,226,-25,742,
188,10,746,479,152,738,215,222,773,257,249,776,428,222,763,158,127,761,308,258,776,159,74,755,169,43,750,166,160,766,351,257,750,158,104,741,389,245,748,189,195,748,444,204,735,461,181,728,477,131,716,478,105,711,257,-33,714,462,45,702,445,17,701,415,
-10,700,368,-35,702,307,-45,708,478,83,707,226,-19,721,189,15,726,472,156,722,218,223,750,259,248,751,420,225,741,160,132,742,306,258,751,160,79,737,170,48,732,171,164,745,346,253,726,163,110,719,383,244,724,195,196,724,436,207,714,453,185,710,468,136,
697,470,112,693,258,-21,689,453,53,683,436,27,679,407,1,676,363,-22,677,305,-31,682,467,90,689,230,-10,697,192,22,704,463,161,704,223,223,725,261,245,726,413,225,719,168,137,720,304,254,726,165,83,716,175,54,710,177,167,722,342,243,695,176,115,690,
374,236,694,208,194,695,421,202,686,438,183,684,452,140,673,452,117,668,264,-3,661,438,66,657,421,42,652,396,17,649,356,-2,649,306,-10,654,451,97,665,236,8,668,203,36,675,448,162,678,233,217,695,267,234,695,400,220,691,181,141,691,305,243,695,178,
93,687,187,66,681,191,168,693,353,79,608,344,69,609,338,57,611,316,53,611,360,111,607,299,69,609,287,87,607,358,153,615,295,185,628,306,193,632,343,185,628,277,146,615,315,199,636,275,117,610,279,102,608,281,161,619,360,100,607,293,76,608,246,46,
634,416,93,632,222,166,652,217,82,642,209,104,646,309,222,659,214,145,651,380,204,655,282,215,656,256,202,655,417,160,645,231,61,636,260,37,631,419,107,634,310,24,626,347,30,625,375,45,625,396,62,627,408,80,630,279,30,629,420,122,636,420,143,640,
342,-1648,-1011,150,-1667,-1021,512,-1616,-994,666,-1570,-936,791,-1532,-859,856,-1519,-761,914,-1512,-659,978,-1524,-549,982,-1575,-438,948,-1637,-339,401,-1585,142,372,-1427,175,354,-1268,202,365,-1099,231,400,-1044,286,423,-1025,342,439,-1018,408,444,-1006,486,452,-998,574,343,-775,937,328,-743,977,312,
-724,1004,277,-693,1036,266,-687,1039,255,-683,1037,250,-675,1027,247,-672,1015,247,-668,993,251,-660,966,273,-663,926,296,-670,903,296,-686,889,297,-697,873,307,-710,840,340,-700,757,376,-665,621,383,-649,435,367,-621,209,304,-578,-37,219,-566,-75,230,-488,-72,338,-408,26,375,-351,
238,366,-315,475,339,-342,674,316,-427,794,305,-489,866,291,-539,894,282,-580,909,279,-619,920,273,-611,930,250,-640,967,241,-669,997,245,-674,1012,250,-676,1025,258,-674,1032,268,-669,1034,277,-666,1035,304,-652,1015,324,-642,995,686,114,537,676,195,570,659,270,627,625,342,713,
556,413,803,473,456,869,374,477,918,271,496,954,180,519,989,86,528,996,322,140,944,362,142,936,401,134,925,439,123,899,466,110,867,474,102,857,479,93,840,480,90,829,478,81,821,474,74,821,465,62,835,450,49,863,418,39,897,377,34,921,327,34,927,285,
37,928,250,41,918,208,52,902,281,133,940,243,120,932,215,104,924,188,85,906,178,81,898,176,72,895,181,65,896,196,94,916,157,55,907,229,155,943,198,134,937,410,157,913,485,132,861,501,116,835,509,101,818,511,88,808,512,77,806,487,38,810,506,67,
806,381,2,888,428,7,862,330,-1,905,282,4,912,181,38,910,238,13,913,462,21,828,179,109,926,151,69,906,160,96,914,155,84,906,271,168,941,365,172,932,317,175,944,452,146,892,377,-222,910,104,-322,1178,225,-322,966,34,-331,1210,70,-328,1198,212,-302,1023,
224,-318,981,139,-311,1148,221,-119,938,303,-157,917,340,-127,892,240,-91,911,33,-113,1066,64,-112,1060,514,-249,852,562,-210,794,288,-271,943,323,-338,946,204,-261,968,73,-270,1174,22,-474,1138,120,-468,1113,45,-470,1139,287,-373,962,488,58,811,476,62,819,466,70,833,222,
42,908,230,54,902,215,33,909,190,20,909,512,52,799,173,16,913,531,50,793,168,-65,948,563,32,768,155,-181,1023,580,16,747,104,-34,988,604,-5,716,705,-240,352,155,-209,1034,173,-238,1056,186,-319,1104,178,-265,1074,732,-335,101,713,-316,193,547,43,785,131,-46,
964,461,76,823,242,63,890,464,79,800,240,66,870,478,63,817,221,23,875,488,58,795,210,-1,832,488,57,764,205,-10,796,484,57,739,205,-13,765,478,59,721,206,-10,743,470,65,704,207,-4,723,463,73,686,211,3,701,447,81,663,219,19,671,409,176,648,
397,192,652,236,185,654,359,216,657,208,123,649,337,223,660,468,65,826,226,49,907,499,55,806,206,25,911,186,-291,1087,152,1,919,477,-188,858,167,-473,1087,243,-410,987,218,-481,1067,77,-468,1130,224,-323,954,393,-546,914,371,-473,936,364,-731,934,366,-677,946,348,
-631,968,325,-576,986,259,-302,951,332,-244,932,366,-311,931,353,-558,956,416,-289,915,560,-383,778,598,-327,711,565,-458,711,604,-392,633,378,-621,935,397,-686,910,84,-997,1044,154,-975,1009,220,-942,973,288,-908,942,344,-856,911,371,-809,898,389,-754,893,310,-1009,863,242,-1044,
896,169,-1077,941,88,-1102,980,443,-811,796,420,-890,812,369,-965,837,452,-622,848,457,-713,819,605,-159,738,640,-263,648,636,-316,571,629,-91,694,663,-193,598,670,-238,531,635,-41,665,677,-125,559,685,-165,494,640,9,646,685,-52,530,689,-83,464,651,66,645,688,29,520,
696,12,464,412,579,872,574,477,713,97,629,952,202,618,942,694,101,434,308,602,914,501,543,800,674,206,471,664,305,532,636,396,620,704,-112,404,708,-4,407,693,-203,418,672,-287,450,641,-371,482,614,-453,534,425,-698,867,580,-540,622,254,-38,900,301,-962,902,424,
-782,843,237,-1003,935,93,-1065,1026,168,-1038,978,399,-858,849,361,-922,874,415,-618,896,324,-50,886,86,-1127,947,168,-1106,908,244,-1077,861,314,-1044,823,377,-1003,788,428,-932,753,467,-849,734,488,-726,749,527,630,717,593,545,618,437,683,799,324,713,856,660,342,432,638,451,
519,722,-160,291,726,-36,301,699,91,323,686,-402,302,674,219,367,615,-749,375,646,-642,330,662,-519,314,96,747,895,206,732,887,706,-284,297,121,21,936,200,-15,906,323,-84,886,272,-180,932,207,-140,956,153,-150,1014,157,-117,995,122,-145,1043,123,-111,1025,95,-150,1068,
91,-112,1052,297,-524,998,463,413,897,547,379,836,615,312,753,651,251,672,668,190,620,677,121,588,171,466,1004,85,-301,-993,176,-307,-953,266,-320,-886,368,-330,-810,475,-345,-706,557,-364,-592,636,-364,-464,679,-336,-377,705,-308,-312,687,-376,-272,668,-417,-344,530,-460,-572,459,
-452,-683,350,-429,-767,252,-409,-828,169,-392,-900,80,-380,-938,616,-456,-442,415,-458,901,457,-447,872,430,-540,871,469,-532,827,488,-623,794,84,-1146,909,166,-1127,875,242,-1099,822,316,-1073,773,385,-1037,724,446,-970,670,498,-886,622,545,-725,610,529,-600,716,514,-509,781,512,-428,
834,240,-62,899,456,-271,889,415,-200,888,174,-34,918,139,-16,941,358,90,607,307,62,609,359,126,608,359,139,610,355,165,619,349,175,622,287,175,623,337,194,633,274,132,613,331,200,636,262,447,976,79,475,1014,308,-434,964,345,-405,943,540,-314,820,585,-263,764,
627,-204,707,647,-141,648,662,-85,611,669,-24,587,674,48,576,275,-473,1002,445,-360,907,394,-382,925,490,-348,874,129,-539,1150,144,-834,1091,63,-852,1109,293,-707,1024,291,-661,1029,204,-576,1103,203,-549,1091,24,-513,1146,51,-504,1149,82,-507,1147,125,-511,1138,147,-417,1011,138,
-482,1048,134,-536,1044,129,-599,1036,164,-601,1135,161,-626,1127,149,-659,1096,167,-572,1136,166,-196,264,168,-142,500,115,-193,729,130,-312,881,126,-638,1053,134,-668,1059,156,-643,1112,147,-666,1076,164,-522,1118,167,-555,1133,104,-456,-62,139,-309,65,682,893,-529,783,445,-249,205,1177,
-720,339,1152,-715,777,116,-241,395,708,-1008,481,676,-920,750,410,-537,793,190,-301,588,609,-820,671,517,-677,800,304,-414,162,787,-1078,288,748,-1051,790,28,-303,739,183,-617,798,77,-376,444,326,-984,549,294,-893,653,243,-762,348,353,-1053,782,133,-481,131,382,-1134,248,372,-1100,
674,396,307,750,500,-23,733,487,67,716,465,152,697,248,240,766,352,-25,752,352,42,735,326,115,739,36,190,777,210,-9,766,209,45,754,193,95,677,-427,-63,689,-399,-142,726,-190,-309,707,-316,-250,695,-359,-204,749,-79,180,791,-216,39,854,193,-117,812,-370,-1,848,
119,-49,844,206,-198,861,127,-287,851,-94,-342,863,-16,-355,839,-402,-35,783,-328,19,851,172,-245,866,69,-322,785,-76,40,831,71,-11,815,44,11,800,13,34,825,-440,-97,815,-384,-150,833,-170,-313,829,-278,-254,826,-320,-217,788,-129,42,805,-211,10,872,176,-108,811,-356,
-20,862,102,-53,869,188,-181,892,111,-269,882,-97,-336,888,-29,-332,847,-382,-51,802,-304,-1,885,158,-232,898,54,-296,802,-87,6,848,50,-19,836,2,-3,823,-26,2,840,-398,-100,838,-351,-162,866,-168,-310,857,-271,-240,857,-300,-209,804,-127,17,822,-205,-8,874,120,-100,
808,-336,-33,854,66,-56,864,142,-156,881,82,-233,885,-104,-303,880,-36,-292,839,-350,-73,808,-287,-8,873,124,-199,885,32,-261,807,-89,-20,852,17,-38,843,-18,-24,836,-42,-21,843,-342,-109,853,-316,-155,881,-158,-292,863,-247,-232,861,-280,-191,810,-128,-7,807,-179,-46,826,
91,-126,787,-282,-36,813,45,-75,821,107,-173,849,55,-221,883,-129,-274,880,-69,-264,820,-308,-73,779,-246,-25,830,86,-197,865,6,-238,805,-99,-42,836,3,-56,846,-28,-44,840,-55,-47,829,-306,-104,831,-276,-139,875,-153,-266,851,-215,-219,833,-249,-177,803,-132,-35,770,-151,
-50,831,-13,-129,745,-248,-68,822,-20,-99,835,-6,-150,867,-22,-191,873,-117,-236,872,-91,-231,788,-263,-88,744,-212,-54,846,-8,-170,877,-50,-211,803,-107,-59,830,-26,-82,835,-34,-73,830,-66,-68,806,-259,-109,805,-245,-150,868,-146,-239,836,-197,-199,813,-228,-174,787,-129,-52,
811,-99,-79,807,-150,-222,825,-166,-229,816,-91,-67,780,-130,-63,790,-214,-181,805,-189,-211,836,-140,-233,769,-221,-162,753,-224,-141,824,-73,-78,819,-51,-79,832,-42,-96,801,-112,-68,862,-69,-195,851,-49,-156,741,-190,-75,747,-226,-117,849,-97,-221,845,-122,-230,857,-54,-179,845,
-48,-138,90,-213,-1042,184,-217,-999,281,-220,-941,569,818,490,461,903,577,392,-223,-870,632,697,393,669,567,304,508,-231,-764,334,976,606,84,1053,644,585,-254,-627,696,-262,-400,716,-245,-340,200,1025,633,661,-272,-487,693,431,235,713,290,179,741,147,143,713,-251,-280,792,-34,
42,834,-223,-283,803,-54,3,866,-212,-279,823,-64,-23,875,-208,-261,826,-76,-46,867,-189,-246,821,-87,-61,853,-169,-226,832,-43,-109,741,-215,-88,842,-43,-124,761,-151,-67,807,10,-95,790,-129,-46,777,-155,-39,857,-200,-202,836,-229,-164,838,-29,-64,819,-11,-68,750,-224,-38,
861,15,-203,878,-23,-226,822,-263,-103,808,-268,-80,800,-105,-53,835,-61,-61,831,41,-179,826,44,-157,885,-119,-256,883,-81,-250,890,-145,-250,831,-248,-135,752,-255,-53,826,38,-129,824,-83,-55,880,-173,-231,785,-172,-193,780,-141,-93,802,-97,-103,787,-78,-113,825,-60,-141,839,
-261,-181,807,-133,-29,832,111,-124,812,-48,-110,798,-116,-77,836,107,-202,840,-49,-36,825,-184,-31,823,-330,-81,765,-198,-174,754,-206,-150,838,-81,-184,833,-65,-157,799,-96,-206,835,-57,-131,758,-154,-89,796,-107,-211,801,-82,-174,774,-136,-81,781,-188,-191,796,-170,-210,809,-131,
-227,814,-79,-87,807,-59,-96,797,-87,-189,800,-74,-159,774,-181,-185,767,-190,-163,867,-197,-254,829,-69,-35,750,-169,-96,753,-204,-121,825,-101,-212,764,-167,-110,757,-183,-144,819,-116,-223,841,-73,-171,801,-69,-145,803,-109,-93,798,-137,-215,826,-51,-116,748,-186,-106,814,-64,-136,
769,-153,-100,855,19,-257,847,12,-45,802,-306,-35,794,-119,-216,792,-155,-205,837,-291,-150,873,-64,-278,823,127,-170,808,-93,-32,795,-61,-119,794,-124,-90,809,-58,-123,762,-176,-123,852,73,-230,831,-322,-110,877,-160,-274,879,-126,-287,847,-27,-36,853,-231,-226,833,52,-68,789,
-269,-19,770,-89,-147,785,-123,-139,767,-107,-144,784,-143,-127,776,-153,-122,792,-126,-110,777,-117,-187,785,-131,-188,776,-98,-181,791,-149,-193,783,-165,-180,781,-150,-150,772,-165,-139,776,-94,-123,791,-108,-116,782,-79,-130,785,-145,-104,769,-93,-165,783,-131,-159,766,-115,-166,783,-101,
-198,790,-133,-206,783,-116,-204,785,-153,-172,773,-170,-157,795,-132,-42,837,-238,-170,820,0,-61,871,-5,-232,829,-285,-71,839,-59,-54,828,70,-189,883,-129,-264,884,-151,-260,803,28,-87,791,-172,-46,855,-203,-212,839,-26,-53,768,-231,-30,853,42,-212,837,-282,-96,802,-102,-48,
820,88,-165,884,-78,-260,838,-262,-132,770,-264,-43,825,68,-130,825,-80,-53,873,-183,-239,835,-35,-299,808,163,-180,806,136,-127,817,-114,-295,779,-222,60,769,-339,32,815,137,-224,831,99,-249,796,-384,28,810,-417,-2,778,-413,-125,781,-328,-170,776,-123,78,775,-62,83,787,
-279,-207,793,68,19,781,48,44,843,42,-278,798,75,-16,808,92,-59,790,-456,-66,804,-181,-264,770,-9,78,795,-226,-240,791,-57,-281,776,112,-174,765,-122,-284,760,-216,91,795,77,-245,762,-385,40,734,-379,-108,765,2,146,776,114,35,781,127,-66,751,-188,-270,774,122,
-118,753,-339,51,783,98,-210,773,-414,18,736,-321,-163,759,-104,131,741,-285,-214,768,93,70,798,21,-267,781,124,-12,741,-432,-54,763,70,122,748,-237,-244,325,134,930,364,135,927,469,93,832,465,99,848,459,106,858,437,119,886,403,128,913,283,124,927,197,75,890,
208,69,884,224,63,893,205,87,897,210,94,908,196,79,894,459,69,837,252,59,909,287,55,922,220,101,913,328,52,926,247,113,918,374,50,923,416,54,891,442,61,862,467,78,825,469,85,822,471,88,825,234,61,897,462,73,831,
],
[
-366,145,947,-329,147,956,-366,159,973,-328,161,978,-364,177,974,-326,179,978,-387,141,935,-396,151,957,-401,169,958,-414,134,919,-419,144,941,-429,162,938,-425,128,905,-439,138,918,-455,152,911,-433,124,894,-454,132,896,-467,142,888,-437,120,870,-461,125,872,-474,129,867,-440,
117,862,-465,119,854,-475,119,847,-439,113,860,-465,112,843,-473,109,836,-439,109,863,-463,103,846,-470,100,838,-429,92,883,-445,75,882,-454,64,877,-413,79,903,-427,59,901,-434,49,895,-394,67,917,-401,46,916,-407,35,912,-373,27,923,-370,39,927,-365,62,927,-333,24,
929,-332,35,932,-330,61,934,-292,24,931,-291,34,933,-298,62,934,-254,28,926,-257,38,928,-266,60,930,-205,40,920,-211,47,920,-221,59,920,-294,143,950,-292,157,972,-292,173,973,-256,137,935,-257,147,956,-255,159,956,-227,115,919,-224,123,937,-223,136,939,-204,83,922,
-191,85,922,-184,89,920,-203,69,920,-191,66,918,-182,66,917,-204,65,919,-192,58,917,-183,55,916,-208,61,919,-198,52,918,-189,48,917,-448,19,883,-417,6,902,-378,-1,915,-329,-4,920,-278,-2,921,-235,4,921,-174,23,920,-466,165,898,-484,151,871,-494,137,853,-497,
122,835,-495,103,820,-489,77,824,-469,36,863,-360,198,969,-318,203,970,-401,193,952,-438,179,930,-280,199,962,-245,183,956,-213,159,935,-161,103,916,-147,75,916,-147,53,919,-152,33,921,-205,102,927,-199,108,926,-211,95,920,-181,124,923,-141,110,921,-129,78,928,-127,54,
929,-132,33,930,-158,141,926,-114,118,937,-107,83,936,-108,53,938,-114,27,939,-130,151,943,-88,117,947,-82,79,946,-85,43,949,-96,10,953,-100,156,955,-65,-71,1009,-59,110,955,-56,70,954,-59,29,961,-71,-18,975,-69,149,961,-36,-64,1017,-30,101,959,-28,63,962,
-31,23,970,-32,-20,987,-35,138,964,0,-64,1020,0,97,962,0,60,964,0,21,973,0,-20,991,0,133,966,-459,-1,875,-425,-16,895,-381,-25,906,-321,-27,914,-269,-19,917,-220,-10,919,-147,14,928,-473,170,894,-493,156,869,-506,141,847,-511,122,828,-508,98,811,-506,
70,821,-482,19,855,-360,210,965,-310,215,967,-405,202,948,-443,185,929,-268,211,958,-229,193,951,-192,170,937,-527,150,838,-512,166,859,-487,184,888,-160,-200,975,-56,-159,1060,-30,-160,1075,0,-162,1083,-156,182,953,-122,191,966,-84,187,972,-41,176,975,0,170,977,-354,226,
964,-302,229,967,-407,217,950,-453,201,925,-243,221,970,-193,206,960,-349,253,967,-280,256,980,-410,242,948,-462,224,919,-210,246,980,-158,222,976,-122,-88,985,-440,-46,888,-203,-238,941,-532,129,818,-533,98,806,-527,63,809,-548,159,818,-532,180,844,-503,202,878,-390,-55,905,
-427,-131,904,-553,133,799,-554,95,788,-551,53,790,-528,-23,832,-151,-227,995,-85,-194,1059,-61,-194,1080,-34,-195,1098,0,-196,1108,-108,-196,1038,-178,-267,959,-342,288,969,-261,289,989,-414,275,942,-472,253,904,-164,272,999,-113,224,987,-569,166,790,-551,195,821,-520,225,860,-488,
-113,883,-93,-77,999,-577,132,770,-580,89,760,-579,38,768,-559,-48,819,-519,-157,871,0,211,991,-53,216,990,-344,336,972,-259,344,1004,-420,318,936,-482,291,890,-211,971,714,0,261,1007,-69,266,1006,-351,398,972,-266,416,1016,-432,374,927,-498,339,874,-165,340,1018,0,331,
1026,-73,333,1018,-170,417,1022,0,412,1020,-82,414,1019,-413,660,828,-312,702,885,-513,600,752,-598,524,663,-196,606,983,0,615,977,-96,615,978,-443,788,714,-327,842,769,-559,719,641,-645,622,537,-206,727,920,0,737,921,-101,734,921,-591,175,755,-570,217,791,-534,256,838,
-605,129,732,-614,83,729,-617,28,740,-592,-78,797,-617,186,713,-591,242,755,-553,295,810,-634,128,687,-716,216,441,-694,329,498,-657,432,573,-728,104,407,-734,-10,394,-735,-121,394,-714,-343,414,-718,378,388,-690,506,455,-709,551,383,-93,-358,1074,-86,-358,1089,-98,-334,1096,-104,
-285,1099,-103,-262,1092,-95,-227,1077,-130,-261,1065,-117,-230,1052,-170,-273,1017,-164,-258,1010,-183,-299,997,-101,-395,993,-142,-392,1017,-147,-360,1061,-177,-393,981,-67,-227,1100,-37,-227,1118,0,-228,1128,-73,-285,1119,-32,-287,1137,0,-289,1144,-64,-335,1113,-28,-343,1130,0,-345,1134,-64,-371,
1070,-53,-370,1084,-56,-357,1106,-22,-367,1119,0,-370,1122,-49,-380,1046,-40,-385,1053,-39,-374,1088,-17,-390,1092,0,-391,1092,-51,-384,1017,-40,-387,1009,-27,-395,1056,-14,-399,1059,0,-400,1062,-75,-392,1000,-58,-420,1001,-29,-399,1017,-14,-404,1026,0,-408,1029,-161,-387,1030,-158,-370,1046,
-127,-381,1027,-124,-369,1053,-133,-369,1058,-141,-375,1043,-128,-373,1045,-129,-376,1038,-143,-383,1032,-95,-358,1066,-74,-368,1062,-57,-375,1044,-62,-378,1024,-80,-377,1012,-100,-381,1006,-127,-395,1005,-120,-384,1015,-137,-333,1078,-174,-350,1035,-181,-373,1006,-136,-282,1072,-176,-288,1022,-183,-304,1004,-36,
-414,1009,-18,-424,1015,0,-428,1018,-117,-375,1028,-114,-367,1050,-117,-371,1043,-118,-373,1036,-95,-360,1060,-82,-363,1057,-75,-367,1048,-75,-370,1033,-84,-367,1020,-95,-373,1015,-110,-374,1019,-81,-536,1048,-54,-535,1056,-27,-540,1056,-159,-407,997,-97,-413,987,-133,-411,987,-261,-705,935,0,-541,
1054,-228,-610,977,-119,-363,1067,-110,-365,1063,-106,-365,1057,-126,-356,1074,-244,-642,957,-262,-688,938,-177,-786,967,-214,-760,951,-229,-493,968,-239,-738,941,-211,-524,984,-203,-582,998,-268,-555,961,-245,-580,971,-264,-624,954,-279,-689,929,-279,-712,923,-107,-371,1032,-107,-367,1047,-109,-369,1042,
-111,-370,1036,-94,-362,1057,-87,-364,1054,-82,-367,1048,-82,-367,1040,-86,-368,1032,-94,-371,1026,-101,-370,1028,-102,-366,1053,-98,-366,1045,-102,-368,1039,-95,-365,1051,-90,-366,1043,-94,-367,1036,-89,-365,1047,-255,-755,926,-232,-779,935,-183,-819,949,-249,-686,942,-249,-699,942,-228,-724,949,-206,
-743,961,-171,-767,975,-233,-654,957,-217,-630,975,-116,-555,1051,-171,-588,1019,-196,-606,997,-211,-642,973,-190,-626,995,-205,-649,971,-186,-639,994,-194,-662,968,-176,-659,983,-190,-667,967,-171,-666,977,-189,-671,960,-170,-669,971,-241,-683,944,-241,-693,945,-226,-658,955,-235,-680,946,-235,-688,
946,-219,-662,955,-222,-675,949,-225,-680,948,-209,-664,957,-216,-673,948,-218,-678,948,-203,-668,957,-210,-675,952,-213,-679,951,-200,-668,955,-189,-680,955,-190,-691,962,-194,-714,968,-199,-726,966,-222,-713,954,-217,-703,956,-210,-686,953,-209,-682,949,-208,-683,944,-191,-680,946,-168,-612,1016,
-165,-627,1010,-158,-652,996,-56,-548,1070,-115,-588,1055,-112,-606,1052,-113,-646,1022,-30,-553,1077,0,-561,1080,-81,-548,1060,-87,-578,1065,-87,-601,1065,-90,-646,1034,-62,-574,1072,-62,-600,1074,-64,-645,1049,-29,-581,1084,-31,-602,1084,-32,-647,1056,0,-586,1088,0,-610,1087,0,-650,1055,-152,
-662,988,-110,-658,1006,-88,-659,1009,-63,-661,1017,-31,-662,1024,0,-662,1024,-157,-685,973,-157,-696,982,-158,-724,989,-164,-742,985,-134,-832,960,-127,-780,1002,-114,-689,999,-117,-700,1004,-120,-732,1014,-124,-751,1013,-58,-836,965,-60,-789,1017,-62,-690,1016,-60,-702,1024,-57,-746,1036,-59,-766,
1033,0,-828,965,0,-792,1020,0,-691,1020,0,-701,1029,0,-748,1043,0,-770,1038,-180,-649,989,-201,-654,971,-214,-662,955,-227,-676,949,-230,-683,947,-191,-703,967,-213,-696,955,-162,-639,1002,-114,-629,1038,-89,-626,1054,-64,-623,1066,-35,-624,1074,0,-632,1076,-156,-710,988,-118,-713,1010,
-56,-720,1031,0,-723,1038,-85,-667,996,-107,-668,990,-148,-671,979,-66,-682,1009,-114,-681,987,-158,-677,960,0,-669,1011,-30,-670,1010,-62,-666,1003,0,-682,1013,-186,-673,952,-167,-676,959,-204,-681,953,-209,-686,954,-195,-672,951,-208,-689,912,-190,-683,920,-86,-671,995,-104,-673,989,-145,
-679,975,-69,-674,999,-112,-674,984,-161,-675,941,0,-674,1009,-29,-675,1009,-62,-673,1000,0,-676,1010,-206,-607,903,-176,-606,906,-257,-647,859,-269,-670,852,-224,-615,886,-243,-708,867,-216,-709,881,-70,-611,952,-98,-615,942,-147,-610,918,-73,-691,965,-124,-690,942,-176,-699,906,0,-621,
967,-22,-612,962,-44,-611,958,0,-707,972,-230,-558,886,-197,-549,910,-271,-620,823,-282,-661,814,-245,-568,862,-255,-733,834,-223,-744,851,-73,-561,953,-103,-558,946,-167,-549,928,-73,-741,954,-132,-729,917,-182,-741,879,0,-567,962,-19,-567,958,-42,-564,955,0,-755,975,-247,-503,886,
-211,-500,914,-284,-590,801,-296,-650,789,-260,-517,861,-263,-761,812,-231,-782,828,-78,-511,954,-110,-507,949,-181,-499,930,-72,-784,939,-145,-775,904,-191,-783,854,0,-520,963,-18,-519,959,-47,-513,956,0,-786,960,-264,-432,884,-230,-422,916,-308,-553,779,-322,-641,757,-278,-451,850,-277,
-801,782,-238,-827,797,-89,-434,950,-128,-429,948,-195,-421,934,-54,-851,878,-151,-833,839,-194,-830,810,0,-460,945,-20,-454,949,-45,-445,950,0,-860,869,-241,-353,803,-199,-333,816,-341,-508,725,-371,-613,697,-275,-377,787,-303,-805,712,-252,-848,719,-66,-321,860,-102,-318,852,-158,-325,
826,-71,-924,778,-145,-874,752,-201,-862,727,0,-357,857,-9,-346,864,-37,-332,864,0,-939,766,-235,-263,671,-202,-244,675,-378,-445,612,-401,-580,590,-283,-286,665,-333,-782,576,-275,-820,574,-71,-203,699,-105,-202,695,-167,-224,683,-73,-950,586,-161,-912,586,-224,-861,580,0,-255,701,
-7,-237,704,-38,-217,701,0,-982,599,-284,-209,455,-247,-184,457,-415,-409,424,-434,-546,405,-326,-247,449,-355,-768,407,-302,-818,396,-91,-146,465,-132,-141,465,-208,-168,456,-85,-957,402,-173,-926,401,-251,-887,398,0,-204,481,-9,-185,473,-48,-161,468,0,-987,405,-286,-257,217,-244,
-232,221,-425,-433,186,-412,-532,176,-331,-294,211,-352,-733,181,-327,-813,153,-92,-195,228,-133,-193,226,-207,-219,218,-89,-1085,53,-199,-960,31,-285,-911,78,0,-235,250,-17,-218,243,-54,-203,231,0,-1076,59,-252,-310,1,-211,-298,6,-382,-467,-28,-365,-526,-58,-298,-328,-10,-251,-664,
-80,-235,-734,-31,-80,-276,16,-109,-280,19,-170,-298,21,-73,-865,-78,-131,-862,-87,-194,-829,-82,0,-294,34,-18,-287,24,-43,-280,19,0,-873,-74,-175,-484,-104,-164,-462,-105,-266,-514,-118,-247,-554,-118,-194,-493,-107,-194,-608,-115,-174,-629,-112,-60,-452,-104,-85,-470,-102,-132,-452,-106,
-52,-663,-113,-102,-659,-100,-143,-647,-100,0,-482,-82,-19,-478,-85,-36,-455,-102,0,-657,-98,-289,-608,945,-303,-690,915,-292,593,956,-386,561,906,-472,513,838,-550,453,762,-684,204,545,-705,111,512,-656,294,603,-615,380,677,-187,-846,934,-134,-860,947,-62,-862,954,0,-856,958,-302,
-721,906,-72,-1126,750,-141,-1111,718,-132,-896,935,-277,-778,905,-240,-812,915,-72,-904,950,0,-1117,815,0,-899,960,-197,-879,914,-600,-655,594,-657,-554,519,-528,-828,488,-677,-483,50,-577,-705,177,-532,-801,224,-477,-867,274,-421,-919,330,-315,-1000,458,-73,-1135,677,-563,-815,-67,-141,-1112,
637,0,-1130,759,-584,-757,-158,-554,-932,-115,-573,-878,-211,-547,-1061,-148,-568,-1012,-242,-560,-1178,-192,-584,-1133,-279,-602,-1285,-240,-625,-1233,-326,-665,-1378,-281,-689,-1326,-367,-751,-1459,-318,-776,-1407,-404,-498,-937,77,-534,-878,10,-482,-1033,28,-522,-985,-37,-473,-1151,-7,-516,-1109,-71,-492,-1275,-38,
-530,-1225,-113,-525,-1388,-89,-571,-1336,-161,-595,-1487,-131,-635,-1433,-204,-717,-1517,-241,-450,-980,131,-450,-1310,29,-481,-1431,-9,-544,-1537,-54,0,-1139,688,-69,-1157,477,-138,-1146,452,0,-1160,487,-313,-1074,307,-65,-1215,380,-131,-1208,363,0,-1207,389,-300,-1149,249,-55,-1330,295,-116,-1325,284,0,
-1335,309,-281,-1261,201,-59,-1467,278,-239,-1418,204,-120,-1450,257,0,-1474,286,-293,-1394,168,-266,-1553,172,-318,-1533,137,-196,-1569,198,-180,-1433,231,-568,-824,-323,-563,-962,-353,-581,-1091,-383,-623,-1193,-421,-687,-1285,-459,-772,-1369,-497,-528,-770,-441,-527,-917,-464,-549,-1044,-497,-593,-1154,-525,-657,-1256,
-555,-739,-1346,-591,-459,-734,-549,-462,-882,-566,-486,-1009,-593,-531,-1125,-620,-601,-1239,-645,-686,-1338,-681,-376,-702,-620,-381,-853,-627,-404,-985,-658,-447,-1106,-697,-518,-1235,-726,-608,-1347,-763,-304,-681,-666,-304,-829,-674,-322,-967,-703,-359,-1101,-748,-419,-1239,-790,-507,-1371,-834,-229,-665,-691,-229,-808,-701,
-240,-952,-729,-260,-1097,-777,-302,-1255,-833,-382,-1403,-885,0,-649,-749,0,-793,-752,0,-945,-773,0,-1104,-808,0,-1274,-855,0,-1456,-910,-748,-143,192,-770,352,-150,-557,943,-614,-453,1032,-663,-723,550,-299,-686,681,-403,-776,250,-110,-737,-374,137,-741,-13,271,-742,-142,252,-714,-375,226,-735,
116,289,-731,245,335,-775,276,-47,-781,208,-170,-775,127,-224,-727,-102,-236,-746,-20,-246,-645,892,-281,-427,1139,-338,0,1253,-349,-554,1047,-320,0,1281,11,0,1248,271,-364,1164,236,-659,-452,-49,-590,-691,-266,-559,-607,-396,-476,-585,-530,-392,-560,-626,-313,-546,-674,-235,-537,-703,-322,-997,
544,-442,-909,423,-505,-853,375,-573,-782,328,-635,-657,292,-358,459,959,-287,-809,883,-244,-845,897,-35,-258,1131,-327,-511,926,-532,-84,852,-562,-120,834,-477,-26,866,-505,0,843,-459,-77,884,-500,-54,859,-154,-106,966,-403,-89,903,-117,-13,950,-689,-451,443,-676,-526,149,-678,-546,259,
-200,-1076,584,-202,-1083,730,-455,-894,532,-273,-1038,677,-327,-995,627,-144,-1107,773,-70,-1110,804,-257,-1037,524,-205,-1073,663,-262,-1036,607,-259,-1103,364,-249,-1176,298,-193,-1196,336,-201,-1128,413,-405,-1014,187,-383,-1343,90,-426,-1472,54,-705,-391,49,-654,-406,-128,0,-514,-771,-696,-180,-284,-647,
-190,-532,-577,-168,-674,-502,-141,-808,-394,-128,-919,-293,-118,-981,0,-100,-1056,-716,-89,-300,-659,-79,-558,-595,-50,-718,-511,-10,-870,-418,-2,-962,-325,11,-1033,0,35,-1115,-735,1,-315,-677,48,-587,-618,93,-754,-530,138,-897,-435,171,-996,-336,179,-1067,0,190,-1161,-759,180,-293,-690,289,
-558,-635,361,-726,-561,430,-902,-459,471,-990,-370,505,-1051,0,536,-1178,-770,296,-230,-714,477,-415,-672,588,-552,-625,706,-725,-522,792,-827,-429,870,-891,0,972,-969,-398,1199,-12,-547,1093,-36,-510,1074,200,-673,683,455,-658,936,-56,-724,791,-50,-577,789,562,-703,745,-225,-735,608,-166,
-771,380,-75,-455,864,632,-332,925,684,-211,879,802,0,910,823,-102,902,817,-717,800,108,-636,937,141,-746,643,-32,-745,648,93,-71,-1136,578,-139,-1120,546,0,-1142,589,-619,-582,-150,-197,-1089,493,-255,-1056,431,-309,-1023,365,-597,-648,-64,-572,-706,19,-544,-786,75,-459,-914,185,-408,
-958,241,-507,-859,134,-620,-516,-234,-692,-193,-377,-708,-94,-398,-719,18,-407,-731,222,-402,-743,372,-294,-757,487,-112,-605,903,311,-695,776,246,-734,629,203,-482,1022,395,0,1177,495,-99,999,727,0,1011,733,-344,1106,452,-102,-1452,-911,-77,-652,-740,-78,-796,-745,-91,1168,485,-184,955,
-946,-138,545,-1133,-77,-517,-755,-135,1271,11,-181,1238,-353,-121,191,-1150,-110,30,-1106,-100,-103,-1047,-97,1237,278,-84,-1103,-803,-80,-945,-767,-90,-1273,-853,-434,-1066,84,-393,-1091,140,-421,-1183,52,-373,-1206,107,-233,-1290,243,-176,-1314,268,-154,-657,-718,-185,-1269,-846,-225,1218,259,-156,-525,-727,
-200,-113,-1022,-160,-946,-752,-230,-1438,-911,-262,530,-1098,-236,187,-1116,-217,17,-1077,-326,927,-936,-307,1202,-357,-170,-1101,-792,-261,1243,1,-154,-799,-728,-208,1147,478,-367,150,894,-326,148,902,-394,141,890,-407,132,884,-417,128,875,-423,126,868,-430,122,865,-431,118,861,-430,113,860,-429,
110,861,-424,102,869,-408,87,884,-388,77,900,-364,74,915,-329,75,923,-298,74,926,-278,73,920,-244,75,910,-291,143,902,-261,133,901,-233,110,901,-220,85,893,-219,79,897,-225,77,899,-234,75,903,-221,96,894,-357,172,852,-325,169,863,-387,162,840,-410,154,824,-425,148,
810,-433,139,803,-437,132,798,-438,125,794,-438,119,791,-438,113,789,-431,100,797,-409,87,818,-391,77,830,-362,72,840,-323,65,855,-300,66,876,-276,65,873,-240,68,878,-285,162,878,-254,143,882,-235,116,886,-220,88,877,-220,81,877,-223,77,879,-231,71,878,-225,97,885,
-361,213,858,-325,213,873,-393,210,843,-417,191,828,-437,172,814,-451,160,805,-459,150,798,-458,136,792,-461,124,791,-456,110,787,-449,79,800,-431,55,814,-407,29,831,-375,10,846,-323,0,854,-280,14,852,-248,25,843,-216,43,830,-282,194,878,-244,167,866,-220,145,851,-197,
111,827,-196,96,820,-198,80,819,-204,64,823,-204,128,838,-363,245,825,-319,245,839,-401,237,811,-422,212,798,-445,192,785,-459,175,775,-469,156,768,-474,136,763,-475,116,759,-474,96,757,-464,56,764,-449,29,774,-421,1,787,-385,-22,802,-322,-31,808,-276,-17,807,-244,-2,
800,-205,32,791,-277,231,843,-232,203,832,-207,175,821,-185,122,803,-183,102,799,-185,83,795,-193,61,792,-193,146,808,-363,261,790,-318,264,798,-399,246,781,-425,226,769,-450,206,758,-467,186,750,-475,163,739,-478,137,733,-479,116,730,-479,94,727,-472,52,729,-454,20,736,
-429,-12,746,-387,-35,754,-320,-46,760,-274,-30,761,-240,-13,758,-202,23,759,-275,256,799,-227,223,795,-197,192,785,-175,130,770,-176,108,765,-179,83,761,-189,55,760,-185,160,777,-363,272,760,-318,272,765,-400,256,752,-425,235,744,-446,215,734,-464,192,725,-475,167,719,-480,
142,711,-481,117,708,-481,94,704,-470,52,703,-453,19,707,-427,-12,712,-385,-37,718,-321,-48,722,-272,-33,726,-240,-16,727,-200,21,730,-273,262,767,-231,234,763,-199,204,756,-174,137,744,-171,112,740,-177,85,736,-187,56,733,-183,168,750,-363,276,733,-171,116,721,-399,260,
729,-200,209,732,-445,219,714,-463,195,708,-479,143,695,-480,119,691,-272,-29,701,-470,52,684,-454,22,686,-425,-6,686,-382,-32,689,-317,-43,696,-480,95,686,-241,-14,705,-203,24,709,-474,171,701,-231,241,735,-271,267,739,-424,240,722,-174,144,724,-315,276,737,-177,89,717,
-187,58,713,-183,176,729,-361,276,710,-174,121,703,-397,262,707,-205,213,711,-442,221,697,-460,199,691,-475,148,678,-474,123,674,-271,-22,677,-466,60,664,-448,29,663,-421,1,663,-376,-24,664,-315,-34,671,-476,98,670,-240,-6,685,-204,29,689,-473,175,684,-235,242,713,-273,
266,714,-421,242,702,-177,148,705,-317,275,713,-177,93,699,-188,63,694,-189,181,707,-355,271,688,-178,125,682,-392,263,684,-209,215,687,-437,223,675,-454,201,672,-469,152,660,-470,129,656,-270,-9,652,-456,68,645,-439,40,641,-412,13,639,-370,-8,639,-316,-19,644,-468,104,
651,-244,5,660,-206,38,667,-464,178,665,-238,241,688,-276,263,689,-417,242,681,-185,154,683,-315,272,689,-182,99,678,-191,71,672,-195,185,685,-354,263,657,-192,131,653,-382,253,655,-222,213,658,-425,219,649,-441,200,647,-457,157,636,-453,135,631,-276,14,623,-442,81,619,
-425,57,614,-399,33,612,-362,14,612,-314,4,616,-453,113,626,-249,23,631,-217,52,638,-451,180,641,-247,235,658,-280,253,656,-407,237,653,-199,159,654,-316,262,657,-193,110,650,-204,80,644,-207,186,655,-358,98,570,-348,87,570,-344,75,572,-324,73,574,-364,131,569,-308,
88,571,-295,107,569,-362,173,576,-306,206,591,-315,213,595,-351,206,591,-287,167,577,-322,220,598,-285,138,571,-288,122,570,-291,182,580,-363,119,568,-301,96,569,-255,64,596,-419,110,595,-234,186,614,-229,101,603,-222,122,608,-320,242,621,-226,163,612,-386,224,617,-293,235,
619,-269,223,617,-421,179,608,-242,78,598,-271,55,593,-422,123,597,-318,40,589,-352,48,586,-380,62,586,-400,80,589,-410,99,591,-289,47,592,-422,140,599,-424,160,603,-303,-1551,-955,-138,-1568,-956,-462,-1518,-933,-604,-1479,-885,-712,-1444,-818,-774,-1428,-730,-838,-1427,-635,-883,-1444,-534,
-891,-1481,-435,-862,-1535,-347,-371,-1511,103,-341,-1369,133,-328,-1233,156,-348,-1120,195,-362,-1047,247,-359,-993,302,-369,-962,392,-383,-955,483,-389,-947,575,-316,-770,878,-295,-748,903,-272,-733,922,-242,-710,944,-235,-702,948,-229,-696,949,-225,-689,949,-220,-684,948,-217,-682,946,-214,-684,949,-210,
-690,940,-263,-690,856,-271,-699,821,-282,-710,796,-302,-722,765,-336,-715,706,-386,-683,584,-396,-657,406,-372,-626,178,-306,-592,-78,-222,-581,-117,-231,-503,-114,-339,-364,-21,-377,-364,197,-368,-328,437,-341,-356,637,-308,-440,758,-287,-501,816,-266,-552,831,-254,-591,843,-240,-627,872,-200,-676,
952,-206,-672,954,-212,-670,952,-216,-670,951,-222,-669,950,-228,-671,950,-235,-673,949,-243,-672,947,-274,-661,940,-298,-653,928,-687,117,573,-664,199,604,-635,279,654,-592,357,725,-526,422,803,-453,475,874,-370,514,936,-278,541,981,-184,550,997,-92,554,994,0,556,994,-328,152,971,
-366,152,962,-396,145,946,-417,138,931,-435,131,913,-444,127,897,-449,123,870,-451,118,861,-452,114,851,-450,105,857,-436,84,884,-420,69,904,-397,57,919,-366,50,929,-331,48,934,-296,47,936,-260,49,930,-217,53,919,-292,150,962,-255,142,947,-224,117,930,-199,82,923,-197,
67,920,-199,61,918,-205,57,919,-208,96,923,-176,42,919,-251,172,960,-221,150,940,-401,182,956,-459,159,904,-473,145,881,-482,133,864,-482,120,843,-483,107,828,-461,51,872,-481,92,832,-376,14,919,-412,23,907,-332,12,925,-287,12,927,-193,33,921,-247,18,924,-441,35,
890,-190,116,925,-166,53,917,-175,95,917,-167,70,915,-286,188,973,-363,190,971,-322,192,976,-432,172,936,-352,-238,925,-102,-311,1101,-187,-343,984,-30,-316,1134,-73,-310,1116,0,-318,1142,-178,-315,1024,-185,-335,996,-140,-310,1078,-204,-132,945,-284,-173,926,-338,-132,917,-232,-108,926,
-29,-119,1051,0,-119,1057,-58,-119,1037,-504,-252,888,-555,-211,854,-256,-299,936,-296,-361,930,-185,-289,981,-72,-260,1115,-21,-450,1020,0,-451,1020,-105,-445,995,-44,-446,1015,-249,-383,944,-465,81,857,-459,88,860,-436,104,871,-231,42,924,-244,60,924,-226,34,922,-200,13,920,-482,
54,843,-181,2,922,-497,43,837,-169,-82,942,-543,12,808,-131,-209,1016,-574,-8,790,-102,-42,968,-609,-28,764,-731,-233,398,-141,-239,1029,-151,-262,1040,-157,-341,1061,-157,-282,1048,-743,-277,165,-738,-270,236,-520,30,824,-131,-61,958,-427,107,865,-256,74,915,-436,106,793,-251,66,
877,-454,96,794,-229,34,837,-470,79,759,-223,12,796,-477,73,728,-218,2,759,-478,72,703,-218,1,728,-476,74,685,-220,2,706,-472,79,667,-222,8,686,-465,86,649,-223,18,664,-450,96,624,-233,34,633,-414,194,611,-401,209,614,-249,204,616,-368,236,619,-221,141,611,
-347,242,622,-445,95,870,-236,51,924,-473,69,853,-216,25,922,-163,-313,1055,-159,-13,932,-466,-187,899,0,-261,1140,-141,-444,987,-206,-402,964,-179,-444,979,-71,-446,1006,-192,-338,968,-383,-573,882,-366,-497,903,-327,-732,884,-330,-694,897,-326,-647,913,-318,-593,930,-216,-323,949,-306,
-267,930,-349,-334,922,-349,-581,909,-399,-306,917,-557,-390,816,-612,-338,770,-569,-469,757,-630,-406,699,-355,-646,890,-357,-702,872,-74,-958,950,-141,-947,931,-204,-925,896,-249,-887,872,-296,-842,858,0,-955,958,-333,-798,850,-354,-752,855,-263,-960,835,-208,-1005,869,-144,-1040,895,-68,-1049,
914,-391,-798,785,-352,-859,786,0,-1049,917,-307,-913,807,-422,-645,827,-412,-725,802,-595,-164,813,-656,-273,719,-674,-334,640,-628,-114,765,-688,-204,663,-704,-254,583,-644,-57,726,-700,-127,615,-716,-167,541,-650,7,698,-706,-48,583,-722,-75,513,-646,68,683,-700,35,567,-719,17,503,
-401,611,871,-575,487,715,0,673,951,-100,671,952,-202,665,956,-719,106,458,-303,648,926,-494,556,799,-701,210,493,-675,310,551,-636,405,626,-730,-101,449,-728,2,445,-722,-201,466,-708,-302,490,-683,-392,548,-645,-479,619,-383,-714,841,-582,-555,688,-256,-42,919,-255,-926,853,0,
-1010,941,-375,-774,825,-211,-972,881,-76,-1010,935,-144,-1003,918,-346,-829,821,-299,-879,833,-386,-645,860,-321,-53,914,-69,-1080,883,-141,-1070,865,-215,-1043,835,-277,-997,796,-320,-945,764,0,-1080,888,-364,-890,737,-413,-826,733,-451,-737,750,-538,655,704,-621,568,606,-430,717,777,-321,764,
835,-707,351,446,-673,465,519,-739,-136,336,-737,-16,340,-733,105,354,-712,-373,352,-725,228,391,-602,-742,436,-658,-625,397,-696,-497,367,0,809,880,-102,803,878,-209,794,870,-732,-257,341,-131,5,938,-200,-29,924,-325,-88,913,-246,-200,933,-184,-164,957,-132,-176,1001,-143,-139,982,
-107,-162,1022,-111,-125,1004,-83,-159,1041,-82,-121,1022,-296,-531,946,-441,427,907,-509,384,841,-569,326,771,-612,262,707,-641,193,661,-661,124,634,-177,487,1011,0,-313,-914,-85,-316,-896,-173,-326,-858,-258,-331,-805,-346,-333,-748,-435,-338,-664,-516,-355,-563,-589,-370,-458,-649,-352,-321,-662,
-309,-220,-662,-367,-182,-630,-433,-288,-493,-457,-537,-410,-441,-632,-327,-432,-696,-242,-427,-734,-164,-419,-773,-80,-410,-807,0,-406,-833,-568,-468,-424,-408,-482,884,-455,-461,865,-421,-564,855,-466,-548,826,-465,-639,787,-71,-1102,849,-139,-1096,827,-211,-1073,789,-275,-1025,745,-324,-973,704,0,-1104,
864,-383,-922,670,-445,-856,650,-515,-746,655,-518,-617,739,-516,-522,797,-506,-434,844,-246,-72,921,-451,-279,910,-409,-210,918,-185,-53,931,-145,-33,943,-362,110,569,-314,80,571,-365,146,571,-363,159,573,-360,186,580,-356,196,584,-298,196,585,-345,214,595,-284,153,574,-340,220,598,
-267,483,1004,-87,488,1008,0,489,1007,-290,-445,937,-334,-426,921,-536,-318,860,-587,-270,822,-629,-215,773,-656,-154,726,-672,-88,677,-679,-20,646,-675,51,630,-255,-468,954,-434,-380,897,-384,-405,908,-485,-354,884,-112,-540,1039,-129,-805,980,-58,-810,982,0,-813,988,-254,-720,935,-255,
-668,945,-172,-565,1013,-177,-507,994,0,-499,1032,-25,-499,1034,-51,-496,1031,-79,-495,1022,-111,-499,1011,-151,-426,947,-132,-504,942,-123,-554,936,-113,-616,927,-142,-597,1041,-141,-617,1032,-137,-648,1005,-142,-568,1040,-167,-209,226,-169,-153,461,-123,-204,693,-119,-320,845,-118,-673,983,-125,-667,
983,-139,-635,1022,-134,-657,996,-144,-503,1003,-142,-548,1028,-105,-470,-103,-140,-287,16,-635,842,-529,0,1164,-715,-751,432,-208,-206,1136,-709,-331,1092,-702,-781,165,-206,-397,672,-1015,-484,642,-933,-702,389,-501,-764,246,-269,-589,580,-837,-652,481,-657,0,759,-1102,-737,301,-359,-161,744,-1087,
-288,708,-1059,-764,73,-243,-682,178,-590,-754,104,-318,-454,317,-1011,-549,281,-916,-626,234,-765,0,353,-1181,-349,337,-1082,-727,131,-423,-123,365,-1160,-257,357,-1128,-731,412,325,-762,512,-10,-759,510,88,-751,489,176,-739,272,276,-771,395,6,-765,386,85,-754,360,155,-745,125,222,-773,
286,17,-767,277,78,-757,249,131,-692,-395,-12,-687,-365,-75,-712,-164,-218,-690,-283,-160,-685,-322,-125,-747,-18,212,-769,-161,105,-868,192,-72,-806,-336,55,-839,158,-2,-873,176,-132,-874,95,-210,-849,-88,-221,-861,-18,-238,-835,-364,21,-772,-284,83,-876,136,-181,-872,46,-229,-763,-16,
111,-812,126,31,-786,91,64,-775,64,85,-834,-376,-23,-829,-355,-58,-835,-163,-198,-840,-259,-133,-836,-296,-93,-763,-80,112,-778,-157,77,-896,163,-68,-809,-307,35,-864,127,-4,-909,154,-123,-928,69,-195,-893,-96,-229,-904,-37,-231,-839,-340,-1,-781,-252,67,-923,110,-169,-925,29,-211,
-768,-34,87,-838,100,28,-815,65,53,-790,37,68,-844,-359,-26,-849,-343,-68,-875,-171,-201,-870,-258,-133,-867,-286,-101,-769,-87,87,-790,-151,52,-871,121,-72,-799,-277,28,-846,99,-13,-884,118,-120,-892,58,-180,-898,-103,-204,-893,-42,-207,-825,-296,2,-783,-237,53,-890,95,-155,-892,
21,-197,-772,-49,70,-830,74,20,-813,40,44,-796,16,57,-849,-308,-31,-864,-299,-68,-892,-153,-187,-877,-227,-131,-875,-269,-88,-773,-91,64,-788,-135,13,-835,96,-68,-792,-237,29,-798,81,-19,-853,95,-105,-870,37,-146,-892,-109,-167,-892,-59,-163,-831,-251,12,-762,-208,39,-863,70,
-128,-880,1,-157,-769,-67,48,-803,48,8,-806,18,31,-799,-5,43,-834,-258,-15,-843,-232,-45,-888,-131,-163,-861,-183,-119,-843,-214,-79,-765,-101,40,-749,-118,18,-816,17,-54,-726,-212,7,-786,11,-32,-839,15,-71,-863,-5,-100,-867,-90,-129,-869,-63,-127,-792,-219,-9,-720,-192,19,
-853,8,-86,-871,-29,-115,-764,-79,27,-779,-2,-12,-789,-19,7,-787,-38,19,-811,-207,-22,-799,-197,-53,-856,-115,-133,-822,-160,-104,-803,-184,-77,-755,-96,26,-766,-73,2,-774,-112,-113,-797,-133,-121,-773,-67,14,-750,-95,13,-760,-180,-93,-782,-157,-111,-809,-108,-126,-741,-184,-76,-729,
-191,-53,-783,-50,8,-783,-33,-3,-782,-18,-15,-760,-84,16,-847,-41,-103,-837,-19,-79,-710,-162,5,-721,-192,-33,-835,-67,-120,-824,-89,-127,-845,-27,-91,-825,-14,-65,0,-213,-988,-92,-215,-975,-185,-225,-943,-276,-230,-897,-594,859,461,-467,943,525,-378,-239,-834,-679,734,365,-722,594,
299,-479,-247,-728,0,1103,622,-336,1012,576,-95,1091,618,-549,-265,-615,-670,-275,-349,-681,-238,-260,-208,1062,605,-618,-279,-489,-743,454,253,-748,319,218,-750,202,178,-698,-226,-191,-766,32,103,-836,-208,-174,-773,8,80,-878,-202,-178,-780,-11,66,-885,-192,-161,-784,-35,49,-875,-163,-143,
-778,-58,24,-839,-136,-122,-791,-13,-30,-713,-181,-7,-812,-12,-50,-737,-111,7,-781,40,-27,-759,-97,32,-762,-121,17,-858,-159,-103,-840,-181,-66,-796,-1,16,-778,23,-7,-734,-206,29,-873,17,-118,-884,-15,-134,-832,-205,-13,-813,-217,-1,-765,-76,34,-792,-26,28,-859,39,-100,-846,
50,-83,-893,-96,-145,-890,-61,-145,-896,-121,-142,-834,-190,-40,-740,-227,21,-822,53,-59,-780,-51,33,-884,-142,-125,-748,-130,-94,-742,-102,-14,-753,-69,-23,-756,-58,-31,-810,-29,-64,-853,-234,-81,-769,-98,48,-844,114,-72,-779,-35,-24,-758,-86,2,-863,79,-147,-800,3,50,-796,-141,
28,-821,-272,5,-730,-159,-86,-718,-168,-64,-812,-48,-95,-816,-32,-74,-766,-61,-106,-802,-27,-52,-730,-112,-10,-764,-70,-107,-773,-46,-86,-746,-98,-3,-748,-150,-97,-765,-132,-106,-781,-94,-118,-771,-61,-7,-775,-48,-16,-765,-51,-97,-786,-41,-74,-733,-144,-87,-725,-148,-74,-874,-176,-156,
-788,-23,57,-715,-128,-17,-714,-168,-33,-802,-65,-112,-719,-123,-27,-713,-147,-49,-791,-81,-119,-816,-39,-85,-787,-39,-62,-754,-79,-14,-764,-96,-104,-785,-30,-35,-711,-148,-21,-785,-37,-53,-728,-113,-21,-871,10,-186,-818,60,14,-800,-253,29,-764,-80,-106,-760,-114,-100,-852,-259,-55,-882,
-55,-185,-855,109,-118,-775,-59,58,-767,-46,-36,-751,-92,-13,-779,-37,-40,-713,-134,-37,-868,47,-171,-839,-278,-26,-883,-142,-173,-885,-112,-182,-809,25,36,-857,-206,-124,-825,89,-19,-773,-221,46,-750,-52,-64,-740,-82,-53,-739,-68,-58,-738,-100,-44,-728,-116,-34,-744,-90,-28,-746,-73,
-86,-749,-89,-85,-748,-57,-88,-754,-105,-90,-742,-125,-84,-735,-107,-59,-722,-125,-48,-743,-65,-44,-741,-76,-38,-754,-50,-50,-738,-105,-25,-750,-53,-77,-742,-87,-69,-741,-71,-73,-752,-61,-97,-756,-89,-96,-753,-75,-97,-741,-108,-75,-725,-129,-62,-762,-99,36,-846,-196,-72,-783,42,0,
-883,-4,-145,-834,-226,6,-795,-15,35,-862,60,-117,-896,-107,-157,-891,-128,-154,-779,64,-24,-778,-131,14,-867,-168,-113,-801,11,24,-753,-206,36,-871,32,-134,-845,-222,-7,-768,-72,41,-849,80,-96,-895,-61,-155,-847,-209,-36,-768,-229,23,-831,78,-65,-782,-44,41,-882,-154,-136,-829,
-9,-190,-831,155,-119,-815,163,-67,-823,-88,-189,-765,-163,124,-761,-289,94,-843,118,-159,-842,90,-171,-781,-356,72,-798,-381,28,-799,-354,-48,-795,-289,-73,-760,-67,135,-760,10,135,-795,-253,-105,-783,125,70,-771,101,100,-840,50,-185,-792,140,31,-800,149,-7,-804,-379,-10,-810,-157,
-161,-763,66,123,-803,-202,-135,-776,-10,-198,-774,145,-128,-766,-87,-196,-752,-150,152,-780,90,-179,-749,-354,86,-746,-344,-33,-755,52,166,-770,187,73,-774,194,-25,-749,-160,-170,-774,176,-79,-746,-286,119,-774,117,-158,-762,-383,45,-743,-292,-66,-754,-45,166,-742,-260,-115,-763,159,112,
-779,51,-188,-771,197,28,-751,-370,3,-760,119,145,-745,-209,-143,-330,143,939,-366,143,926,-430,121,877,-428,123,889,-421,127,893,-405,130,907,-387,137,920,-294,140,935,-218,72,912,-222,69,913,-231,68,915,-213,84,909,-218,94,907,-212,76,911,-422,101,885,-274,70,923,-298,
71,929,-227,112,910,-330,71,929,-257,130,926,-365,71,923,-390,75,914,-407,87,902,-429,111,877,-431,115,874,-430,118,875,-251,68,923,-427,107,878,366,145,947,329,147,956,366,159,973,328,161,978,364,177,974,326,179,978,387,141,935,396,151,957,401,169,958,414,134,
919,419,144,941,429,162,938,425,128,905,439,138,918,455,152,911,433,124,894,454,132,896,467,142,888,437,120,870,461,125,872,474,129,867,440,117,862,465,119,854,475,119,847,439,113,860,465,112,843,473,109,836,439,109,863,463,103,846,470,100,838,429,92,883,
445,75,882,454,64,877,413,79,903,427,59,901,434,49,895,394,67,917,401,46,916,407,35,912,373,27,923,370,39,927,365,62,927,333,24,929,332,35,932,330,61,934,292,24,931,291,34,933,298,62,934,254,28,926,257,38,928,266,60,930,205,40,920,211,
47,920,221,59,920,294,143,950,292,157,972,292,173,973,256,137,935,257,147,956,255,159,956,227,115,919,224,123,937,223,136,939,204,83,922,191,85,922,184,89,920,203,69,920,191,66,918,182,66,917,204,65,919,192,58,917,183,55,916,208,61,919,198,52,
918,189,48,917,448,19,883,417,6,902,378,-1,915,329,-4,920,278,-2,921,235,4,921,174,23,920,466,165,898,484,151,871,494,137,853,497,122,835,495,103,820,489,77,824,469,36,863,360,198,969,318,203,970,401,193,952,438,179,930,280,199,962,245,183,956,
213,159,935,161,103,916,147,75,916,147,53,919,152,33,921,205,102,927,199,108,926,211,95,920,181,124,923,141,110,921,129,78,928,127,54,929,132,33,930,158,141,926,114,118,937,107,83,936,108,53,938,114,27,939,130,151,943,88,117,947,82,79,946,85,
43,949,96,10,953,100,156,955,65,-71,1009,59,110,955,56,70,954,59,29,961,71,-18,975,69,149,961,36,-64,1017,30,101,959,28,63,962,31,23,970,32,-20,987,35,138,964,459,-1,875,425,-16,895,381,-25,906,321,-27,914,269,-19,917,220,-10,919,147,14,
928,473,170,894,493,156,869,506,141,847,511,122,828,508,98,811,506,70,821,482,19,855,360,210,965,310,215,967,405,202,948,443,185,929,268,211,958,229,193,951,192,170,937,527,150,838,512,166,859,487,184,888,160,-200,975,56,-159,1060,30,-160,1075,156,182,953,
122,191,966,84,187,972,41,176,975,354,226,964,302,229,967,407,217,950,453,201,925,243,221,970,193,206,960,349,253,967,280,256,980,410,242,948,462,224,919,210,246,980,158,222,976,122,-88,985,440,-46,888,203,-238,941,532,129,818,533,98,806,527,63,809,548,
159,818,532,180,844,503,202,878,390,-55,905,427,-131,904,553,133,799,554,95,788,551,53,790,528,-23,832,151,-227,995,85,-194,1059,61,-194,1080,34,-195,1098,108,-196,1038,178,-267,959,342,288,969,261,289,989,414,275,942,472,253,904,164,272,999,113,224,987,569,166,
790,551,195,821,520,225,860,488,-113,883,93,-77,999,577,132,770,580,89,760,579,38,768,559,-48,819,519,-157,871,53,216,990,344,336,972,259,344,1004,420,318,936,482,291,890,211,971,714,69,266,1006,351,398,972,266,416,1016,432,374,927,498,339,874,165,340,1018,
73,333,1018,170,417,1022,82,414,1019,413,660,828,312,702,885,513,600,752,598,524,663,196,606,983,96,615,978,443,788,714,327,842,769,559,719,641,645,622,537,206,727,920,101,734,921,591,175,755,570,217,791,534,256,838,605,129,732,614,83,729,617,28,740,592,
-78,797,617,186,713,591,242,755,553,295,810,634,128,687,716,216,441,694,329,498,657,432,573,728,104,407,734,-10,394,735,-121,394,714,-343,414,718,378,388,690,506,455,709,551,383,93,-358,1074,86,-358,1089,98,-334,1096,104,-285,1099,103,-262,1092,95,-227,1077,130,-261,
1065,117,-230,1052,170,-273,1017,164,-258,1010,183,-299,997,101,-395,993,142,-392,1017,147,-360,1061,177,-393,981,67,-227,1100,37,-227,1118,73,-285,1119,32,-287,1137,64,-335,1113,28,-343,1130,64,-371,1070,53,-370,1084,56,-357,1106,22,-367,1119,49,-380,1046,40,-385,1053,39,-374,1088,
17,-390,1092,51,-384,1017,40,-387,1009,27,-395,1056,14,-399,1059,75,-392,1000,58,-420,1001,29,-399,1017,14,-404,1026,161,-387,1030,158,-370,1046,127,-381,1027,124,-369,1053,133,-369,1058,141,-375,1043,128,-373,1045,129,-376,1038,143,-383,1032,95,-358,1066,74,-368,1062,57,-375,1044,62,
-378,1024,80,-377,1012,100,-381,1006,127,-395,1005,120,-384,1015,137,-333,1078,174,-350,1035,181,-373,1006,136,-282,1072,176,-288,1022,183,-304,1004,36,-414,1009,18,-424,1015,117,-375,1028,114,-367,1050,117,-371,1043,118,-373,1036,95,-360,1060,82,-363,1057,75,-367,1048,75,-370,1033,84,-367,
1020,95,-373,1015,110,-374,1019,81,-536,1048,54,-535,1056,27,-540,1056,159,-407,997,97,-413,987,133,-411,987,261,-705,935,228,-610,977,119,-363,1067,110,-365,1063,106,-365,1057,126,-356,1074,244,-642,957,262,-688,938,177,-786,967,214,-760,951,229,-493,968,239,-738,941,211,-524,984,
203,-582,998,268,-555,961,245,-580,971,264,-624,954,279,-689,929,279,-712,923,107,-371,1032,107,-367,1047,109,-369,1042,111,-370,1036,94,-362,1057,87,-364,1054,82,-367,1048,82,-367,1040,86,-368,1032,94,-371,1026,101,-370,1028,102,-366,1053,98,-366,1045,102,-368,1039,95,-365,1051,90,
-366,1043,94,-367,1036,89,-365,1047,255,-755,926,232,-779,935,183,-819,949,249,-686,942,249,-699,942,228,-724,949,206,-743,961,171,-767,975,233,-654,957,217,-630,975,116,-555,1051,171,-588,1019,196,-606,997,211,-642,973,190,-626,995,205,-649,971,186,-639,994,194,-662,968,176,-659,
983,190,-667,967,171,-666,977,189,-671,960,170,-669,971,241,-683,944,241,-693,945,226,-658,955,235,-680,946,235,-688,946,219,-662,955,222,-675,949,225,-680,948,209,-664,957,216,-673,948,218,-678,948,203,-668,957,210,-675,952,213,-679,951,200,-668,955,189,-680,955,190,-691,962,
194,-714,968,199,-726,966,222,-713,954,217,-703,956,210,-686,953,209,-682,949,208,-683,944,191,-680,946,168,-612,1016,165,-627,1010,158,-652,996,56,-548,1070,115,-588,1055,112,-606,1052,113,-646,1022,30,-553,1077,81,-548,1060,87,-578,1065,87,-601,1065,90,-646,1034,62,-574,1072,62,
-600,1074,64,-645,1049,29,-581,1084,31,-602,1084,32,-647,1056,152,-662,988,110,-658,1006,88,-659,1009,63,-661,1017,31,-662,1024,157,-685,973,157,-696,982,158,-724,989,164,-742,985,134,-832,960,127,-780,1002,114,-689,999,117,-700,1004,120,-732,1014,124,-751,1013,58,-836,965,60,-789,
1017,62,-690,1016,60,-702,1024,57,-746,1036,59,-766,1033,180,-649,989,201,-654,971,214,-662,955,227,-676,949,230,-683,947,191,-703,967,213,-696,955,162,-639,1002,114,-629,1038,89,-626,1054,64,-623,1066,35,-624,1074,156,-710,988,118,-713,1010,56,-720,1031,85,-667,996,107,-668,990,
148,-671,979,66,-682,1009,114,-681,987,158,-677,960,30,-670,1010,62,-666,1003,186,-673,952,167,-676,959,204,-681,953,209,-686,954,195,-672,951,208,-689,912,190,-683,920,86,-671,995,104,-673,989,145,-679,975,69,-674,999,112,-674,984,161,-675,941,29,-675,1009,62,-673,1000,206,
-607,903,176,-606,906,257,-647,859,269,-670,852,224,-615,886,243,-708,867,216,-709,881,70,-611,952,98,-615,942,147,-610,918,73,-691,965,124,-690,942,176,-699,906,22,-612,962,44,-611,958,230,-558,886,197,-549,910,271,-620,823,282,-661,814,245,-568,862,255,-733,834,223,-744,
851,73,-561,953,103,-558,946,167,-549,928,73,-741,954,132,-729,917,182,-741,879,19,-567,958,42,-564,955,247,-503,886,211,-500,914,284,-590,801,296,-650,789,260,-517,861,263,-761,812,231,-782,828,78,-511,954,110,-507,949,181,-499,930,72,-784,939,145,-775,904,191,-783,854,
18,-519,959,47,-513,956,264,-432,884,230,-422,916,308,-553,779,322,-641,757,278,-451,850,277,-801,782,238,-827,797,89,-434,950,128,-429,948,195,-421,934,54,-851,878,151,-833,839,194,-830,810,20,-454,949,45,-445,950,241,-353,803,199,-333,816,341,-508,725,371,-613,697,275,
-377,787,303,-805,712,252,-848,719,66,-321,860,102,-318,852,158,-325,826,71,-924,778,145,-874,752,201,-862,727,9,-346,864,37,-332,864,235,-263,671,202,-244,675,378,-445,612,401,-580,590,283,-286,665,333,-782,576,275,-820,574,71,-203,699,105,-202,695,167,-224,683,73,-950,
586,161,-912,586,224,-861,580,7,-237,704,38,-217,701,284,-209,455,247,-184,457,415,-409,424,434,-546,405,326,-247,449,355,-768,407,302,-818,396,91,-146,465,132,-141,465,208,-168,456,85,-957,402,173,-926,401,251,-887,398,9,-185,473,48,-161,468,286,-257,217,244,-232,221,
425,-433,186,412,-532,176,331,-294,211,352,-733,181,327,-813,153,92,-195,228,133,-193,226,207,-219,218,89,-1085,53,199,-960,31,285,-911,78,17,-218,243,54,-203,231,252,-310,1,211,-298,6,382,-467,-28,365,-526,-58,298,-328,-10,251,-664,-80,235,-734,-31,80,-276,16,109,
-280,19,170,-298,21,73,-865,-78,131,-862,-87,194,-829,-82,18,-287,24,43,-280,19,175,-484,-104,164,-462,-105,266,-514,-118,247,-554,-118,194,-493,-107,194,-608,-115,174,-629,-112,60,-452,-104,85,-470,-102,132,-452,-106,52,-663,-113,102,-659,-100,143,-647,-100,19,-478,-85,36,-455,
-102,289,-608,945,303,-690,915,292,593,956,386,561,906,472,513,838,550,453,762,684,204,545,705,111,512,656,294,603,615,380,677,187,-846,934,134,-860,947,62,-862,954,302,-721,906,72,-1126,750,141,-1111,718,132,-896,935,277,-778,905,240,-812,915,72,-904,950,197,-879,914,
600,-655,594,657,-554,519,528,-828,488,677,-483,50,577,-705,177,532,-801,224,477,-867,274,421,-919,330,315,-1000,458,73,-1135,677,563,-815,-67,141,-1112,637,584,-757,-158,554,-932,-115,573,-878,-211,547,-1061,-148,568,-1012,-242,560,-1178,-192,584,-1133,-279,602,-1285,-240,625,-1233,-326,665,
-1378,-281,689,-1326,-367,751,-1459,-318,776,-1407,-404,498,-937,77,534,-878,10,482,-1033,28,522,-985,-37,473,-1151,-7,516,-1109,-71,492,-1275,-38,530,-1225,-113,525,-1388,-89,571,-1336,-161,595,-1487,-131,635,-1433,-204,717,-1517,-241,450,-980,131,450,-1310,29,481,-1431,-9,544,-1537,-54,69,-1157,
477,138,-1146,452,313,-1074,307,65,-1215,380,131,-1208,363,300,-1149,249,55,-1330,295,116,-1325,284,281,-1261,201,59,-1467,278,239,-1418,204,120,-1450,257,293,-1394,168,266,-1553,172,318,-1533,137,196,-1569,198,180,-1433,231,568,-824,-323,563,-962,-353,581,-1091,-383,623,-1193,-421,687,-1285,-459,
772,-1369,-497,528,-770,-441,527,-917,-464,549,-1044,-497,593,-1154,-525,657,-1256,-555,739,-1346,-591,459,-734,-549,462,-882,-566,486,-1009,-593,531,-1125,-620,601,-1239,-645,686,-1338,-681,376,-702,-620,381,-853,-627,404,-985,-658,447,-1106,-697,518,-1235,-726,608,-1347,-763,304,-681,-666,304,-829,-674,322,
-967,-703,359,-1101,-748,419,-1239,-790,507,-1371,-834,229,-665,-691,229,-808,-701,240,-952,-729,260,-1097,-777,302,-1255,-833,382,-1403,-885,748,-143,192,770,352,-150,557,943,-614,453,1032,-663,723,550,-299,686,681,-403,776,250,-110,737,-374,137,741,-13,271,742,-142,252,714,-375,226,735,116,
289,731,245,335,775,276,-47,781,208,-170,775,127,-224,727,-102,-236,746,-20,-246,645,892,-281,427,1139,-338,554,1047,-320,364,1164,236,659,-452,-49,590,-691,-266,559,-607,-396,476,-585,-530,392,-560,-626,313,-546,-674,235,-537,-703,322,-997,544,442,-909,423,505,-853,375,573,-782,328,
635,-657,292,358,459,959,287,-809,883,244,-845,897,35,-258,1131,327,-511,926,532,-84,852,562,-120,834,477,-26,866,505,0,843,459,-77,884,500,-54,859,154,-106,966,403,-89,903,117,-13,950,689,-451,443,676,-526,149,678,-546,259,200,-1076,584,202,-1083,730,455,-894,532,273,
-1038,677,327,-995,627,144,-1107,773,70,-1110,804,257,-1037,524,205,-1073,663,262,-1036,607,259,-1103,364,249,-1176,298,193,-1196,336,201,-1128,413,405,-1014,187,383,-1343,90,426,-1472,54,705,-391,49,654,-406,-128,696,-180,-284,647,-190,-532,577,-168,-674,502,-141,-808,394,-128,-919,293,-118,
-981,716,-89,-300,659,-79,-558,595,-50,-718,511,-10,-870,418,-2,-962,325,11,-1033,735,1,-315,677,48,-587,618,93,-754,530,138,-897,435,171,-996,336,179,-1067,759,180,-293,690,289,-558,635,361,-726,561,430,-902,459,471,-990,370,505,-1051,770,296,-230,714,477,-415,672,588,-552,
625,706,-725,522,792,-827,429,870,-891,398,1199,-12,547,1093,-36,510,1074,200,673,683,455,658,936,-56,724,791,-50,577,789,562,703,745,-225,735,608,-166,771,380,-75,455,864,632,332,925,684,211,879,802,102,902,817,717,800,108,636,937,141,746,643,-32,745,648,93,71,
-1136,578,139,-1120,546,619,-582,-150,197,-1089,493,255,-1056,431,309,-1023,365,597,-648,-64,572,-706,19,544,-786,75,459,-914,185,408,-958,241,507,-859,134,620,-516,-234,692,-193,-377,708,-94,-398,719,18,-407,731,222,-402,743,372,-294,757,487,-112,605,903,311,695,776,246,734,629,
203,482,1022,395,99,999,727,344,1106,452,102,-1452,-911,77,-652,-740,78,-796,-745,91,1168,485,184,955,-946,138,545,-1133,77,-517,-755,135,1271,11,181,1238,-353,121,191,-1150,110,30,-1106,100,-103,-1047,97,1237,278,84,-1103,-803,80,-945,-767,90,-1273,-853,434,-1066,84,393,-1091,140,
421,-1183,52,373,-1206,107,233,-1290,243,176,-1314,268,154,-657,-718,185,-1269,-846,225,1218,259,156,-525,-727,200,-113,-1022,160,-946,-752,230,-1438,-911,262,530,-1098,236,187,-1116,217,17,-1077,326,927,-936,307,1202,-357,170,-1101,-792,261,1243,1,154,-799,-728,208,1147,478,367,150,894,326,
148,902,394,141,890,407,132,884,417,128,875,423,126,868,430,122,865,431,118,861,430,113,860,429,110,861,424,102,869,408,87,884,388,77,900,364,74,915,329,75,923,298,74,926,278,73,920,244,75,910,291,143,902,261,133,901,233,110,901,220,85,893,219,79,
897,225,77,899,234,75,903,221,96,894,357,172,852,325,169,863,387,162,840,410,154,824,425,148,810,433,139,803,437,132,798,438,125,794,438,119,791,438,113,789,431,100,797,409,87,818,391,77,830,362,72,840,323,65,855,300,66,876,276,65,873,240,68,878,
285,162,878,254,143,882,235,116,886,220,88,877,220,81,877,223,77,879,231,71,878,225,97,885,361,213,858,325,213,873,393,210,843,417,191,828,437,172,814,451,160,805,459,150,798,458,136,792,461,124,791,456,110,787,449,79,800,431,55,814,407,29,831,375,
10,846,323,0,854,280,14,852,248,25,843,216,43,830,282,194,878,244,167,866,220,145,851,197,111,827,196,96,820,198,80,819,204,64,823,204,128,838,363,245,825,319,245,839,401,237,811,422,212,798,445,192,785,459,175,775,469,156,768,474,136,763,475,116,
759,474,96,757,464,56,764,449,29,774,421,1,787,385,-22,802,322,-31,808,276,-17,807,244,-2,800,205,32,791,277,231,843,232,203,832,207,175,821,185,122,803,183,102,799,185,83,795,193,61,792,193,146,808,363,261,790,318,264,798,399,246,781,425,226,769,
450,206,758,467,186,750,475,163,739,478,137,733,479,116,730,479,94,727,472,52,729,454,20,736,429,-12,746,387,-35,754,320,-46,760,274,-30,761,240,-13,758,202,23,759,275,256,799,227,223,795,197,192,785,175,130,770,176,108,765,179,83,761,189,55,760,185,
160,777,363,272,760,318,272,765,400,256,752,425,235,744,446,215,734,464,192,725,475,167,719,480,142,711,481,117,708,481,94,704,470,52,703,453,19,707,427,-12,712,385,-37,718,321,-48,722,272,-33,726,240,-16,727,200,21,730,273,262,767,231,234,763,199,204,
756,174,137,744,171,112,740,177,85,736,187,56,733,183,168,750,363,276,733,171,116,721,399,260,729,200,209,732,445,219,714,463,195,708,479,143,695,480,119,691,272,-29,701,470,52,684,454,22,686,425,-6,686,382,-32,689,317,-43,696,480,95,686,241,-14,705,
203,24,709,474,171,701,231,241,735,271,267,739,424,240,722,174,144,724,315,276,737,177,89,717,187,58,713,183,176,729,361,276,710,174,121,703,397,262,707,205,213,711,442,221,697,460,199,691,475,148,678,474,123,674,271,-22,677,466,60,664,448,29,663,421,
1,663,376,-24,664,315,-34,671,476,98,670,240,-6,685,204,29,689,473,175,684,235,242,713,273,266,714,421,242,702,177,148,705,317,275,713,177,93,699,188,63,694,189,181,707,355,271,688,178,125,682,392,263,684,209,215,687,437,223,675,454,201,672,469,152,
660,470,129,656,270,-9,652,456,68,645,439,40,641,412,13,639,370,-8,639,316,-19,644,468,104,651,244,5,660,206,38,667,464,178,665,238,241,688,276,263,689,417,242,681,185,154,683,315,272,689,182,99,678,191,71,672,195,185,685,354,263,657,192,131,653,
382,253,655,222,213,658,425,219,649,441,200,647,457,157,636,453,135,631,276,14,623,442,81,619,425,57,614,399,33,612,362,14,612,314,4,616,453,113,626,249,23,631,217,52,638,451,180,641,247,235,658,280,253,656,407,237,653,199,159,654,316,262,657,193,
110,650,204,80,644,207,186,655,358,98,570,348,87,570,344,75,572,324,73,574,364,131,569,308,88,571,295,107,569,362,173,576,306,206,591,315,213,595,351,206,591,287,167,577,322,220,598,285,138,571,288,122,570,291,182,580,363,119,568,301,96,569,255,64,
596,419,110,595,234,186,614,229,101,603,222,122,608,320,242,621,226,163,612,386,224,617,293,235,619,269,223,617,421,179,608,242,78,598,271,55,593,422,123,597,318,40,589,352,48,586,380,62,586,400,80,589,410,99,591,289,47,592,422,140,599,424,160,603,
303,-1551,-955,138,-1568,-956,462,-1518,-933,604,-1479,-885,712,-1444,-818,774,-1428,-730,838,-1427,-635,883,-1444,-534,891,-1481,-435,862,-1535,-347,371,-1511,103,341,-1369,133,328,-1233,156,348,-1120,195,362,-1047,247,359,-993,302,369,-962,392,383,-955,483,389,-947,575,316,-770,878,295,-748,903,272,
-733,922,242,-710,944,235,-702,948,229,-696,949,225,-689,949,220,-684,948,217,-682,946,214,-684,949,210,-690,940,263,-690,856,271,-699,821,282,-710,796,302,-722,765,336,-715,706,386,-683,584,396,-657,406,372,-626,178,306,-592,-78,222,-581,-117,231,-503,-114,339,-364,-21,377,-364,
197,368,-328,437,341,-356,637,308,-440,758,287,-501,816,266,-552,831,254,-591,843,240,-627,872,200,-676,952,206,-672,954,212,-670,952,216,-670,951,222,-669,950,228,-671,950,235,-673,949,243,-672,947,274,-661,940,298,-653,928,687,117,573,664,199,604,635,279,654,592,357,725,
526,422,803,453,475,874,370,514,936,278,541,981,184,550,997,92,554,994,328,152,971,366,152,962,396,145,946,417,138,931,435,131,913,444,127,897,449,123,870,451,118,861,452,114,851,450,105,857,436,84,884,420,69,904,397,57,919,366,50,929,331,48,934,296,
47,936,260,49,930,217,53,919,292,150,962,255,142,947,224,117,930,199,82,923,197,67,920,199,61,918,205,57,919,208,96,923,176,42,919,251,172,960,221,150,940,401,182,956,459,159,904,473,145,881,482,133,864,482,120,843,483,107,828,461,51,872,481,92,
832,376,14,919,412,23,907,332,12,925,287,12,927,193,33,921,247,18,924,441,35,890,190,116,925,166,53,917,175,95,917,167,70,915,286,188,973,363,190,971,322,192,976,432,172,936,352,-238,925,102,-311,1101,187,-343,984,30,-316,1134,73,-310,1116,178,-315,1024,
185,-335,996,140,-310,1078,204,-132,945,284,-173,926,338,-132,917,232,-108,926,29,-119,1051,58,-119,1037,504,-252,888,555,-211,854,256,-299,936,296,-361,930,185,-289,981,72,-260,1115,21,-450,1020,105,-445,995,44,-446,1015,249,-383,944,465,81,857,459,88,860,436,104,871,231,
42,924,244,60,924,226,34,922,200,13,920,482,54,843,181,2,922,497,43,837,169,-82,942,543,12,808,131,-209,1016,574,-8,790,102,-42,968,609,-28,764,731,-233,398,141,-239,1029,151,-262,1040,157,-341,1061,157,-282,1048,743,-277,165,738,-270,236,520,30,824,131,-61,
958,427,107,865,256,74,915,436,106,793,251,66,877,454,96,794,229,34,837,470,79,759,223,12,796,477,73,728,218,2,759,478,72,703,218,1,728,476,74,685,220,2,706,472,79,667,222,8,686,465,86,649,223,18,664,450,96,624,233,34,633,414,194,611,
401,209,614,249,204,616,368,236,619,221,141,611,347,242,622,445,95,870,236,51,924,473,69,853,216,25,922,163,-313,1055,159,-13,932,466,-187,899,141,-444,987,206,-402,964,179,-444,979,71,-446,1006,192,-338,968,383,-573,882,366,-497,903,327,-732,884,330,-694,897,326,
-647,913,318,-593,930,216,-323,949,306,-267,930,349,-334,922,349,-581,909,399,-306,917,557,-390,816,612,-338,770,569,-469,757,630,-406,699,355,-646,890,357,-702,872,74,-958,950,141,-947,931,204,-925,896,249,-887,872,296,-842,858,333,-798,850,354,-752,855,263,-960,835,208,-1005,
869,144,-1040,895,68,-1049,914,391,-798,785,352,-859,786,307,-913,807,422,-645,827,412,-725,802,595,-164,813,656,-273,719,674,-334,640,628,-114,765,688,-204,663,704,-254,583,644,-57,726,700,-127,615,716,-167,541,650,7,698,706,-48,583,722,-75,513,646,68,683,700,35,567,
719,17,503,401,611,871,575,487,715,100,671,952,202,665,956,719,106,458,303,648,926,494,556,799,701,210,493,675,310,551,636,405,626,730,-101,449,728,2,445,722,-201,466,708,-302,490,683,-392,548,645,-479,619,383,-714,841,582,-555,688,256,-42,919,255,-926,853,375,
-774,825,211,-972,881,76,-1010,935,144,-1003,918,346,-829,821,299,-879,833,386,-645,860,321,-53,914,69,-1080,883,141,-1070,865,215,-1043,835,277,-997,796,320,-945,764,364,-890,737,413,-826,733,451,-737,750,538,655,704,621,568,606,430,717,777,321,764,835,707,351,446,673,465,
519,739,-136,336,737,-16,340,733,105,354,712,-373,352,725,228,391,602,-742,436,658,-625,397,696,-497,367,102,803,878,209,794,870,732,-257,341,131,5,938,200,-29,924,325,-88,913,246,-200,933,184,-164,957,132,-176,1001,143,-139,982,107,-162,1022,111,-125,1004,83,-159,1041,
82,-121,1022,296,-531,946,441,427,907,509,384,841,569,326,771,612,262,707,641,193,661,661,124,634,177,487,1011,85,-316,-896,173,-326,-858,258,-331,-805,346,-333,-748,435,-338,-664,516,-355,-563,589,-370,-458,649,-352,-321,662,-309,-220,662,-367,-182,630,-433,-288,493,-457,-537,410,
-441,-632,327,-432,-696,242,-427,-734,164,-419,-773,80,-410,-807,568,-468,-424,408,-482,884,455,-461,865,421,-564,855,466,-548,826,465,-639,787,71,-1102,849,139,-1096,827,211,-1073,789,275,-1025,745,324,-973,704,383,-922,670,445,-856,650,515,-746,655,518,-617,739,516,-522,797,506,-434,
844,246,-72,921,451,-279,910,409,-210,918,185,-53,931,145,-33,943,362,110,569,314,80,571,365,146,571,363,159,573,360,186,580,356,196,584,298,196,585,345,214,595,284,153,574,340,220,598,267,483,1004,87,488,1008,290,-445,937,334,-426,921,536,-318,860,587,-270,822,
629,-215,773,656,-154,726,672,-88,677,679,-20,646,675,51,630,255,-468,954,434,-380,897,384,-405,908,485,-354,884,112,-540,1039,129,-805,980,58,-810,982,254,-720,935,255,-668,945,172,-565,1013,177,-507,994,25,-499,1034,51,-496,1031,79,-495,1022,111,-499,1011,151,-426,947,132,
-504,942,123,-554,936,113,-616,927,142,-597,1041,141,-617,1032,137,-648,1005,142,-568,1040,167,-209,226,169,-153,461,123,-204,693,119,-320,845,118,-673,983,125,-667,983,139,-635,1022,134,-657,996,144,-503,1003,142,-548,1028,105,-470,-103,140,-287,16,635,842,-529,751,432,-208,206,1136,
-709,331,1092,-702,781,165,-206,397,672,-1015,484,642,-933,702,389,-501,764,246,-269,589,580,-837,652,481,-657,737,301,-359,161,744,-1087,288,708,-1059,764,73,-243,682,178,-590,754,104,-318,454,317,-1011,549,281,-916,626,234,-765,349,337,-1082,727,131,-423,123,365,-1160,257,357,-1128,
731,412,325,762,512,-10,759,510,88,751,489,176,739,272,276,771,395,6,765,386,85,754,360,155,745,125,222,773,286,17,767,277,78,757,249,131,692,-395,-12,687,-365,-75,712,-164,-218,690,-283,-160,685,-322,-125,747,-18,212,769,-161,105,868,192,-72,806,-336,55,839,
158,-2,873,176,-132,874,95,-210,849,-88,-221,861,-18,-238,835,-364,21,772,-284,83,876,136,-181,872,46,-229,763,-16,111,812,126,31,786,91,64,775,64,85,834,-376,-23,829,-355,-58,835,-163,-198,840,-259,-133,836,-296,-93,763,-80,112,778,-157,77,896,163,-68,809,-307,
35,864,127,-4,909,154,-123,928,69,-195,893,-96,-229,904,-37,-231,839,-340,-1,781,-252,67,923,110,-169,925,29,-211,768,-34,87,838,100,28,815,65,53,790,37,68,844,-359,-26,849,-343,-68,875,-171,-201,870,-258,-133,867,-286,-101,769,-87,87,790,-151,52,871,121,-72,
799,-277,28,846,99,-13,884,118,-120,892,58,-180,898,-103,-204,893,-42,-207,825,-296,2,783,-237,53,890,95,-155,892,21,-197,772,-49,70,830,74,20,813,40,44,796,16,57,849,-308,-31,864,-299,-68,892,-153,-187,877,-227,-131,875,-269,-88,773,-91,64,788,-135,13,835,
96,-68,792,-237,29,798,81,-19,853,95,-105,870,37,-146,892,-109,-167,892,-59,-163,831,-251,12,762,-208,39,863,70,-128,880,1,-157,769,-67,48,803,48,8,806,18,31,799,-5,43,834,-258,-15,843,-232,-45,888,-131,-163,861,-183,-119,843,-214,-79,765,-101,40,749,-118,
18,816,17,-54,726,-212,7,786,11,-32,839,15,-71,863,-5,-100,867,-90,-129,869,-63,-127,792,-219,-9,720,-192,19,853,8,-86,871,-29,-115,764,-79,27,779,-2,-12,789,-19,7,787,-38,19,811,-207,-22,799,-197,-53,856,-115,-133,822,-160,-104,803,-184,-77,755,-96,26,
766,-73,2,774,-112,-113,797,-133,-121,773,-67,14,750,-95,13,760,-180,-93,782,-157,-111,809,-108,-126,741,-184,-76,729,-191,-53,783,-50,8,783,-33,-3,782,-18,-15,760,-84,16,847,-41,-103,837,-19,-79,710,-162,5,721,-192,-33,835,-67,-120,824,-89,-127,845,-27,-91,825,
-14,-65,92,-215,-975,185,-225,-943,276,-230,-897,594,859,461,467,943,525,378,-239,-834,679,734,365,722,594,299,479,-247,-728,336,1012,576,95,1091,618,549,-265,-615,670,-275,-349,681,-238,-260,208,1062,605,618,-279,-489,743,454,253,748,319,218,750,202,178,698,-226,-191,766,32,
103,836,-208,-174,773,8,80,878,-202,-178,780,-11,66,885,-192,-161,784,-35,49,875,-163,-143,778,-58,24,839,-136,-122,791,-13,-30,713,-181,-7,812,-12,-50,737,-111,7,781,40,-27,759,-97,32,762,-121,17,858,-159,-103,840,-181,-66,796,-1,16,778,23,-7,734,-206,29,
873,17,-118,884,-15,-134,832,-205,-13,813,-217,-1,765,-76,34,792,-26,28,859,39,-100,846,50,-83,893,-96,-145,890,-61,-145,896,-121,-142,834,-190,-40,740,-227,21,822,53,-59,780,-51,33,884,-142,-125,748,-130,-94,742,-102,-14,753,-69,-23,756,-58,-31,810,-29,-64,853,
-234,-81,769,-98,48,844,114,-72,779,-35,-24,758,-86,2,863,79,-147,800,3,50,796,-141,28,821,-272,5,730,-159,-86,718,-168,-64,812,-48,-95,816,-32,-74,766,-61,-106,802,-27,-52,730,-112,-10,764,-70,-107,773,-46,-86,746,-98,-3,748,-150,-97,765,-132,-106,781,-94,
-118,771,-61,-7,775,-48,-16,765,-51,-97,786,-41,-74,733,-144,-87,725,-148,-74,874,-176,-156,788,-23,57,715,-128,-17,714,-168,-33,802,-65,-112,719,-123,-27,713,-147,-49,791,-81,-119,816,-39,-85,787,-39,-62,754,-79,-14,764,-96,-104,785,-30,-35,711,-148,-21,785,-37,-53,
728,-113,-21,871,10,-186,818,60,14,800,-253,29,764,-80,-106,760,-114,-100,852,-259,-55,882,-55,-185,855,109,-118,775,-59,58,767,-46,-36,751,-92,-13,779,-37,-40,713,-134,-37,868,47,-171,839,-278,-26,883,-142,-173,885,-112,-182,809,25,36,857,-206,-124,825,89,-19,773,
-221,46,750,-52,-64,740,-82,-53,739,-68,-58,738,-100,-44,728,-116,-34,744,-90,-28,746,-73,-86,749,-89,-85,748,-57,-88,754,-105,-90,742,-125,-84,735,-107,-59,722,-125,-48,743,-65,-44,741,-76,-38,754,-50,-50,738,-105,-25,750,-53,-77,742,-87,-69,741,-71,-73,752,-61,
-97,756,-89,-96,753,-75,-97,741,-108,-75,725,-129,-62,762,-99,36,846,-196,-72,783,42,0,883,-4,-145,834,-226,6,795,-15,35,862,60,-117,896,-107,-157,891,-128,-154,779,64,-24,778,-131,14,867,-168,-113,801,11,24,753,-206,36,871,32,-134,845,-222,-7,768,-72,41,
849,80,-96,895,-61,-155,847,-209,-36,768,-229,23,831,78,-65,782,-44,41,882,-154,-136,829,-9,-190,831,155,-119,815,163,-67,823,-88,-189,765,-163,124,761,-289,94,843,118,-159,842,90,-171,781,-356,72,798,-381,28,799,-354,-48,795,-289,-73,760,-67,135,760,10,135,795,
-253,-105,783,125,70,771,101,100,840,50,-185,792,140,31,800,149,-7,804,-379,-10,810,-157,-161,763,66,123,803,-202,-135,776,-10,-198,774,145,-128,766,-87,-196,752,-150,152,780,90,-179,749,-354,86,746,-344,-33,755,52,166,770,187,73,774,194,-25,749,-160,-170,774,176,
-79,746,-286,119,774,117,-158,762,-383,45,743,-292,-66,754,-45,166,742,-260,-115,763,159,112,779,51,-188,771,197,28,751,-370,3,760,119,145,745,-209,-143,330,143,939,366,143,926,430,121,877,428,123,889,421,127,893,405,130,907,387,137,920,294,140,935,218,72,912,
222,69,913,231,68,915,213,84,909,218,94,907,212,76,911,422,101,885,274,70,923,298,71,929,227,112,910,330,71,929,257,130,926,365,71,923,390,75,914,407,87,902,429,111,877,431,115,874,430,118,875,251,68,923,427,107,878,
],
[
-363,113,935,-324,118,939,-362,130,938,-322,136,946,-363,140,938,-321,147,946,-398,103,925,-401,119,925,-403,124,920,-428,98,911,-434,107,908,-442,113,904,-447,91,895,-456,99,892,-467,103,884,-453,88,887,-468,91,876,-476,93,868,-460,83,872,-473,85,860,-481,87,850,-461,
79,860,-474,80,848,-483,81,836,-458,74,856,-472,75,847,-483,75,834,-454,71,862,-468,68,850,-479,67,839,-443,65,871,-453,52,860,-460,46,847,-428,57,881,-437,46,869,-444,35,856,-403,46,896,-409,32,887,-411,21,878,-372,11,894,-369,20,904,-367,36,912,-327,5,
902,-323,16,902,-324,35,911,-282,8,910,-280,20,908,-287,39,913,-241,18,904,-242,30,902,-251,45,901,-192,37,899,-202,43,894,-218,55,888,-284,116,934,-279,130,939,-277,142,941,-245,104,928,-239,116,934,-235,124,940,-217,90,920,-209,101,924,-203,107,930,-189,78,895,
-180,80,906,-174,81,907,-183,72,887,-173,73,898,-167,71,901,-184,68,883,-171,63,895,-163,59,901,-192,59,883,-173,54,896,-165,50,901,-462,13,824,-429,-8,847,-381,-20,867,-327,-28,887,-272,-22,901,-224,-8,903,-167,27,912,-481,110,867,-498,105,843,-502,100,814,-503,
97,790,-504,85,787,-498,73,789,-484,35,811,-365,151,939,-316,160,951,-413,135,915,-455,121,892,-268,156,949,-225,143,948,-191,127,946,-152,95,920,-142,78,906,-141,61,904,-147,43,909,-192,90,915,-186,93,917,-203,82,909,-168,112,934,-130,108,931,-119,87,915,-118,66,
914,-125,45,921,-148,130,941,-106,112,949,-98,84,938,-99,58,942,-107,33,945,-125,139,959,-80,105,977,-74,70,966,-81,35,983,-89,6,982,-97,139,985,-66,-70,1069,-52,98,987,-49,63,986,-55,22,1001,-70,-21,1015,-66,129,993,-36,-63,1084,-28,94,997,-27,61,1000,
-31,24,1023,-37,-15,1046,-32,120,998,0,-60,1086,0,87,1007,0,56,1016,0,23,1025,0,-14,1051,0,108,1007,-474,6,816,-436,-15,839,-382,-27,865,-327,-34,888,-263,-27,902,-207,-13,901,-144,26,919,-499,127,851,-519,122,818,-523,117,790,-523,105,773,-524,89,770,-516,
73,768,-502,30,795,-367,163,951,-311,172,965,-422,147,920,-469,133,886,-258,170,964,-212,161,960,-175,147,952,-553,135,762,-544,146,794,-523,148,837,-164,-179,959,-66,-169,1134,-35,-176,1162,0,-178,1165,-152,160,972,-116,164,995,-84,161,1010,-41,148,1007,0,150,1016,-368,188,
966,-301,194,985,-435,170,928,-489,153,883,-239,191,989,-190,180,987,-366,223,985,-286,227,1012,-447,205,937,-510,182,882,-210,222,1022,-154,199,1018,-121,-88,1002,-458,-46,839,-208,-219,926,-551,115,740,-552,91,740,-540,68,742,-585,154,733,-572,172,770,-549,175,822,-395,-61,867,
-420,-155,833,-581,125,706,-581,89,707,-566,59,713,-539,1,752,-153,-212,969,-97,-194,1112,-76,-207,1159,-52,-221,1190,0,-229,1206,-114,-188,1059,-184,-251,940,-362,273,1000,-271,278,1034,-450,250,947,-524,219,882,-169,272,1051,-113,211,1038,-609,175,702,-594,204,746,-566,211,810,-484,
-133,798,-95,-78,1039,-609,131,674,-609,83,676,-591,45,681,-565,-27,724,-526,-182,788,0,217,1038,-51,212,1036,-364,325,995,-272,335,1034,-452,303,944,-527,271,875,-202,985,821,0,293,1050,-75,294,1059,-367,380,988,-273,391,1026,-457,355,934,-531,320,862,-172,337,1054,0,347,
1049,-72,339,1056,-173,396,1041,0,405,1040,-77,401,1041,-428,643,902,-319,677,959,-528,599,817,-602,536,704,-197,580,1014,0,598,1024,-94,592,1018,-453,780,817,-332,836,881,-560,709,724,-628,621,596,-206,704,987,0,722,995,-98,718,992,-627,190,673,-610,232,724,-577,250,796,
-628,135,642,-634,77,645,-621,29,652,-602,-62,700,-640,200,644,-619,255,700,-580,288,777,-643,134,609,-680,236,408,-657,349,479,-644,448,588,-695,121,358,-717,11,343,-715,-106,327,-674,-334,358,-672,389,374,-664,512,473,-675,550,404,-89,-377,1166,-85,-374,1185,-95,-359,1198,-109,
-328,1195,-111,-293,1183,-108,-234,1143,-128,-270,1117,-121,-224,1075,-158,-264,990,-152,-243,981,-168,-284,957,-94,-428,1017,-145,-396,964,-143,-334,1090,-170,-366,921,-86,-252,1192,-53,-263,1215,0,-273,1231,-80,-331,1223,-43,-334,1240,0,-339,1246,-68,-366,1224,-32,-367,1242,0,-373,1246,-64,-396,
1166,-59,-401,1179,-56,-386,1211,-27,-394,1225,0,-397,1230,-47,-413,1141,-38,-421,1147,-41,-409,1185,-18,-418,1189,0,-420,1194,-48,-420,1097,-39,-435,1096,-24,-429,1136,-13,-436,1130,0,-438,1128,-62,-428,1054,-58,-456,1051,-22,-445,1086,-11,-452,1078,0,-455,1074,-160,-364,968,-160,-337,1019,
-137,-389,981,-131,-359,1088,-135,-349,1092,-152,-352,1029,-144,-362,1038,-146,-374,998,-154,-370,982,-91,-379,1150,-69,-393,1151,-55,-403,1132,-53,-405,1095,-68,-405,1055,-88,-405,1021,-124,-419,986,-118,-402,993,-120,-338,1154,-164,-320,1006,-168,-345,949,-129,-300,1138,-160,-281,999,-169,-292,965,-31,
-469,1055,-15,-475,1053,0,-480,1048,-128,-384,1000,-122,-360,1077,-133,-361,1040,-136,-377,1014,-90,-379,1132,-74,-387,1133,-63,-393,1118,-62,-390,1086,-72,-385,1052,-88,-387,1025,-111,-387,1005,-77,-590,1031,-47,-589,1035,-19,-593,1038,-154,-411,946,-97,-456,1017,-133,-446,989,-286,-697,862,0,-593,
1041,-243,-632,930,-111,-361,1143,-109,-368,1131,-105,-369,1115,-116,-351,1153,-263,-647,899,-288,-683,862,-196,-734,921,-241,-724,892,-219,-538,935,-265,-714,871,-210,-589,954,-211,-621,962,-249,-575,915,-243,-609,929,-267,-636,895,-302,-682,845,-305,-701,837,-116,-370,1019,-110,-353,1069,-120,-356,1042,
-127,-373,1023,-91,-378,1118,-80,-378,1115,-70,-373,1106,-69,-368,1079,-76,-362,1050,-88,-374,1029,-101,-370,1021,-99,-358,1101,-95,-349,1066,-105,-350,1041,-87,-356,1095,-82,-352,1070,-89,-350,1042,-79,-358,1093,-281,-732,855,-254,-753,876,-199,-775,910,-280,-680,869,-273,-693,868,-256,-704,878,-237,
-711,900,-197,-721,927,-260,-652,900,-239,-641,929,-115,-611,1026,-180,-623,991,-211,-632,963,-234,-648,926,-208,-640,958,-227,-652,921,-204,-646,950,-221,-658,910,-199,-652,934,-216,-658,903,-195,-655,926,-212,-658,891,-186,-657,915,-272,-676,872,-267,-688,871,-254,-655,899,-267,-675,873,-264,-684,
872,-247,-659,897,-257,-675,873,-257,-682,872,-237,-661,890,-254,-673,869,-256,-680,866,-233,-662,882,-255,-668,854,-258,-677,850,-229,-659,871,-222,-661,880,-221,-672,898,-226,-688,905,-231,-698,903,-249,-695,883,-246,-690,883,-239,-678,878,-240,-671,867,-244,-674,843,-232,-663,853,-178,-632,986,
-177,-639,977,-176,-648,955,-50,-607,1038,-117,-622,1018,-119,-634,1005,-120,-644,980,-23,-608,1042,0,-608,1042,-82,-609,1034,-87,-622,1026,-87,-636,1012,-92,-645,985,-54,-623,1032,-58,-637,1018,-62,-647,987,-25,-624,1034,-27,-636,1020,-31,-649,988,0,-624,1034,0,-636,1020,0,-651,988,-172,
-653,945,-118,-650,962,-92,-650,963,-61,-652,965,-31,-655,966,0,-658,968,-177,-660,913,-183,-672,929,-192,-690,935,-195,-703,932,-141,-797,920,-148,-731,951,-126,-670,949,-130,-680,957,-140,-698,962,-145,-714,960,-62,-818,920,-79,-742,965,-61,-670,961,-63,-679,967,-72,-701,977,-76,-718,
976,0,-817,926,0,-744,976,0,-672,969,0,-680,973,0,-704,979,0,-719,982,-202,-650,941,-224,-656,915,-241,-660,895,-261,-674,874,-260,-681,872,-223,-680,904,-242,-684,883,-177,-644,965,-120,-640,994,-90,-643,1000,-60,-644,1003,-29,-645,1004,0,-645,1004,-187,-681,936,-133,-688,962,
-67,-687,974,0,-690,977,-91,-661,942,-113,-660,941,-160,-656,930,-61,-666,955,-122,-663,948,-171,-651,892,0,-671,931,-26,-668,930,-54,-662,930,0,-667,967,-216,-649,879,-177,-650,903,-259,-661,834,-273,-669,825,-230,-653,858,-259,-681,823,-225,-675,837,-89,-648,939,-108,-644,935,-156,
-648,922,-66,-666,939,-111,-659,931,-188,-663,858,0,-656,934,-24,-651,934,-56,-649,931,0,-675,941,-233,-614,872,-183,-613,885,-301,-642,814,-313,-661,807,-252,-618,850,-278,-698,815,-241,-702,824,-70,-616,925,-100,-617,919,-152,-612,904,-76,-694,926,-126,-687,912,-202,-692,841,0,-628,
933,-21,-619,928,-44,-617,926,0,-707,927,-237,-558,882,-192,-551,908,-302,-615,804,-319,-657,792,-259,-568,857,-278,-735,809,-236,-744,820,-66,-564,932,-95,-560,931,-155,-552,922,-74,-738,916,-134,-726,896,-195,-737,842,0,-572,935,-18,-573,931,-42,-570,930,0,-744,932,-245,-498,890,
-192,-497,923,-308,-586,791,-327,-646,767,-268,-512,860,-278,-757,794,-234,-775,813,-65,-512,948,-91,-507,943,-156,-498,938,-68,-788,901,-137,-774,878,-191,-772,833,0,-525,950,-16,-522,947,-40,-516,946,0,-785,920,-246,-416,859,-201,-406,898,-328,-542,746,-344,-631,721,-273,-438,819,-280,
-777,738,-236,-805,752,-65,-425,928,-94,-422,925,-160,-407,912,-52,-841,818,-147,-818,792,-190,-810,766,0,-451,921,-15,-445,929,-35,-436,930,0,-847,813,-232,-343,813,-187,-323,827,-361,-487,705,-388,-616,659,-276,-365,796,-300,-783,671,-251,-830,702,-59,-315,871,-91,-311,862,-147,-316,
838,-70,-905,753,-144,-858,733,-199,-843,708,0,-351,867,-7,-340,874,-33,-326,875,0,-914,741,-234,-245,688,-197,-227,692,-385,-433,619,-402,-595,589,-285,-266,678,-326,-756,562,-270,-792,557,-66,-189,719,-98,-186,715,-161,-208,701,-72,-929,565,-160,-887,565,-222,-837,561,0,-239,716,
-6,-222,721,-36,-203,721,0,-962,574,-281,-181,475,-246,-157,479,-415,-392,434,-425,-549,406,-324,-217,468,-343,-735,396,-294,-781,380,-89,-119,490,-130,-113,489,-205,-139,480,-85,-947,387,-173,-904,381,-246,-858,378,0,-175,503,-8,-156,493,-48,-133,491,0,-986,391,-284,-215,237,-244,
-189,241,-421,-386,194,-408,-484,178,-330,-250,228,-346,-683,172,-320,-760,141,-92,-152,250,-132,-150,249,-206,-177,239,-89,-1043,64,-198,-900,14,-281,-851,60,0,-194,270,-17,-177,264,-54,-162,254,0,-1057,85,-251,-298,23,-210,-283,30,-379,-407,-21,-362,-465,-54,-298,-320,11,-249,-599,
-82,-240,-697,-94,-80,-257,43,-108,-260,48,-170,-282,49,-74,-832,-91,-131,-807,-101,-193,-764,-95,0,-279,65,-18,-271,52,-43,-262,46,0,-844,-79,-175,-421,-96,-163,-396,-97,-265,-449,-113,-246,-489,-115,-193,-428,-99,-193,-543,-114,-174,-563,-112,-60,-389,-95,-85,-407,-93,-132,-389,-97,
-51,-598,-116,-95,-586,-109,-143,-581,-119,0,-418,-75,-20,-414,-76,-36,-392,-93,0,-592,-100,-274,-617,889,-338,-688,840,-302,562,994,-402,536,946,-492,500,876,-569,450,787,-676,219,518,-676,124,473,-656,309,589,-622,384,687,-189,-819,885,-140,-845,898,-62,-863,911,0,-851,921,-332,
-712,830,-76,-1084,709,-156,-1097,688,-131,-894,889,-295,-753,837,-256,-781,863,-70,-919,927,0,-1066,758,0,-923,951,-187,-853,849,-583,-679,472,-613,-570,387,-566,-810,432,-619,-452,2,-597,-675,110,-573,-776,155,-557,-866,212,-516,-936,285,-377,-1013,434,-73,-1114,644,-570,-748,-69,-154,-1123,
625,0,-1072,711,-596,-681,-158,-564,-855,-118,-598,-798,-196,-567,-985,-143,-600,-928,-221,-580,-1114,-184,-627,-1056,-251,-633,-1213,-223,-660,-1155,-298,-697,-1291,-266,-731,-1217,-346,-798,-1341,-298,-826,-1277,-382,-528,-885,49,-537,-816,-8,-513,-982,19,-535,-913,-56,-509,-1086,-19,-540,-1031,-87,-517,-1203,-56,
-561,-1155,-125,-543,-1329,-73,-603,-1268,-153,-647,-1418,-85,-674,-1355,-178,-782,-1411,-204,-525,-961,123,-482,-1247,30,-494,-1376,13,-578,-1487,12,0,-1102,645,-74,-1226,522,-151,-1220,500,0,-1215,525,-359,-1064,292,-67,-1293,433,-139,-1277,416,0,-1280,421,-336,-1125,240,-59,-1353,365,-124,-1341,347,0,
-1351,367,-302,-1208,200,-62,-1450,343,-225,-1365,214,-122,-1433,318,0,-1452,347,-309,-1344,181,-257,-1495,192,-318,-1479,168,-190,-1520,230,-173,-1390,249,-591,-739,-313,-573,-870,-331,-602,-1003,-348,-662,-1091,-385,-738,-1160,-428,-829,-1222,-464,-547,-684,-415,-557,-814,-418,-587,-938,-432,-635,-1044,-468,-708,-1133,
-500,-788,-1202,-532,-475,-647,-505,-486,-774,-493,-520,-894,-503,-568,-1004,-525,-644,-1104,-565,-734,-1178,-600,-390,-615,-572,-402,-740,-562,-434,-859,-566,-478,-974,-585,-553,-1084,-614,-647,-1171,-658,-309,-582,-635,-319,-709,-622,-344,-834,-630,-380,-957,-636,-446,-1076,-668,-534,-1181,-708,-230,-551,-688,-238,-678,-680,
-254,-810,-681,-276,-942,-690,-323,-1078,-710,-400,-1192,-754,0,-482,-789,0,-615,-769,0,-761,-766,0,-911,-769,0,-1087,-785,0,-1233,-822,-758,-110,139,-794,379,-184,-580,1057,-528,-480,1142,-570,-771,661,-287,-744,784,-374,-784,273,-155,-724,-345,83,-757,19,205,-754,-99,189,-720,-336,170,-752,
148,230,-690,251,317,-782,310,-85,-780,232,-222,-763,157,-275,-706,-51,-288,-729,30,-299,-671,995,-198,-455,1232,-242,0,1339,-245,-552,1155,-217,0,1326,121,0,1276,376,-358,1201,339,-636,-423,-85,-599,-620,-277,-559,-540,-418,-480,-517,-530,-397,-493,-602,-313,-464,-660,-233,-434,-716,-377,-1001,
513,-501,-898,373,-556,-833,310,-587,-748,251,-619,-648,208,-380,433,983,-317,-796,814,-263,-828,842,-49,-309,1236,-290,-529,892,-533,-78,760,-572,-119,743,-502,-12,810,-520,21,776,-467,-87,820,-514,-43,786,-151,-97,963,-407,-112,850,-113,-7,952,-638,-451,364,-656,-494,97,-655,-528,185,
-236,-1104,570,-233,-1071,694,-493,-865,475,-303,-1033,641,-372,-984,585,-159,-1084,738,-77,-1076,757,-315,-1065,503,-235,-1087,641,-307,-1046,579,-311,-1129,366,-285,-1190,311,-204,-1219,334,-222,-1163,404,-511,-1009,188,-437,-1286,109,-449,-1432,96,-686,-361,-3,-641,-390,-180,0,-369,-837,-683,-136,-336,-659,
-119,-523,-585,-83,-660,-499,-42,-798,-392,-18,-899,-292,-2,-959,0,12,-1069,-706,-55,-361,-683,-11,-554,-599,29,-687,-515,78,-832,-405,109,-921,-307,126,-990,0,137,-1110,-725,37,-373,-688,124,-579,-608,172,-710,-518,221,-850,-422,254,-947,-326,274,-1015,0,295,-1130,-759,210,-342,-707,381,
-555,-637,467,-702,-552,532,-836,-464,574,-921,-375,611,-980,0,652,-1109,-787,328,-260,-769,578,-418,-698,696,-533,-623,798,-645,-520,889,-738,-427,970,-798,0,1075,-870,-393,1243,91,-513,1165,87,-484,1128,326,-637,672,523,-626,1037,58,-712,838,31,-567,781,651,-734,843,-173,-757,707,-116,
-783,403,-92,-460,873,749,-334,939,797,-206,876,908,0,907,914,-94,898,916,-678,818,196,-595,1013,286,-737,689,27,-716,665,143,-73,-1158,588,-153,-1164,564,0,-1147,592,-629,-538,-190,-233,-1120,468,-319,-1088,431,-370,-1030,354,-617,-583,-93,-598,-646,-12,-570,-735,48,-543,-896,147,-520,
-969,226,-550,-818,94,-618,-474,-301,-682,-132,-432,-703,-39,-466,-721,84,-482,-767,294,-438,-782,440,-310,-767,529,-111,-582,933,456,-658,777,337,-698,634,245,-465,1060,531,0,1194,593,-89,1015,830,0,1027,832,-340,1130,555,-116,-1224,-823,-77,-492,-770,-78,-626,-751,-88,1184,593,-184,1058,
-848,-139,657,-1060,-77,-378,-815,-135,1316,120,-196,1320,-250,-122,293,-1105,-110,138,-1083,-95,12,-1030,-97,1266,382,-76,-917,-766,-78,-771,-752,-87,-1085,-783,-503,-1040,103,-485,-1073,163,-474,-1136,72,-445,-1163,136,-254,-1275,273,-182,-1295,280,-155,-517,-730,-195,-1081,-766,-225,1249,361,-156,-402,-770,
-200,9,-1008,-161,-788,-728,-255,-1205,-806,-266,637,-1023,-234,285,-1064,-216,134,-1037,-326,1030,-841,-314,1293,-251,-167,-929,-743,-261,1289,109,-156,-649,-719,-204,1166,594,-364,117,911,-326,122,921,-398,108,895,-425,103,877,-443,97,861,-450,92,853,-454,87,847,-455,84,843,-454,80,841,-451,
77,844,-440,71,852,-420,61,866,-398,51,879,-366,43,894,-324,41,896,-288,44,899,-254,51,884,-233,60,874,-283,117,919,-247,105,911,-232,95,901,-225,83,891,-219,76,885,-219,71,883,-227,66,878,-229,88,897,-365,119,892,-327,123,902,-400,112,878,-425,108,863,-441,101,
847,-449,97,840,-454,92,834,-454,88,828,-453,85,822,-454,82,821,-444,74,830,-420,63,847,-398,57,860,-368,49,872,-323,48,879,-290,50,880,-250,58,866,-235,63,861,-281,118,899,-246,108,891,-230,102,881,-226,87,877,-221,80,872,-220,76,871,-225,71,867,-230,94,878,
-365,162,907,-322,169,917,-403,147,890,-432,131,871,-450,118,855,-461,107,840,-467,98,831,-471,88,826,-473,80,823,-472,72,823,-458,49,832,-438,29,846,-411,7,861,-371,-6,875,-314,-11,879,-270,-3,876,-239,9,871,-206,30,862,-273,160,915,-235,142,904,-208,123,889,-186,
92,862,-184,78,855,-185,65,853,-191,50,856,-193,106,875,-366,208,876,-318,213,883,-410,188,862,-440,165,844,-459,144,829,-471,127,816,-476,113,806,-477,100,797,-480,88,793,-480,74,791,-468,42,796,-450,16,802,-417,-11,815,-373,-30,826,-314,-38,833,-263,-31,833,-230,-18,
828,-192,16,823,-265,203,884,-220,178,872,-192,151,860,-171,101,838,-169,82,833,-170,64,828,-178,42,823,-176,125,846,-365,235,839,-313,240,843,-406,213,829,-438,189,814,-459,168,800,-474,149,788,-482,132,778,-483,113,770,-484,95,766,-480,78,762,-473,38,761,-453,10,767,
-424,-23,775,-376,-49,782,-311,-58,786,-260,-43,788,-225,-27,787,-188,8,789,-261,233,842,-214,202,835,-182,171,825,-160,111,806,-159,89,800,-161,67,795,-170,40,792,-168,140,816,-359,249,807,-310,253,810,-401,229,799,-434,203,789,-454,184,777,-470,163,766,-480,142,757,-484,
121,750,-485,100,744,-482,82,739,-471,40,735,-453,9,738,-422,-21,741,-375,-46,744,-311,-58,750,-258,-44,754,-225,-28,756,-187,9,761,-258,243,810,-214,215,804,-182,185,797,-157,120,781,-156,95,776,-159,71,770,-169,41,766,-164,151,788,-355,256,781,-156,100,757,-396,239,
776,-185,192,774,-451,193,757,-466,171,748,-482,127,733,-484,105,727,-257,-38,728,-467,42,717,-450,13,716,-420,-15,715,-372,-40,717,-309,-51,722,-481,84,721,-226,-24,734,-188,12,740,-476,150,741,-215,222,778,-257,248,783,-429,214,768,-158,128,762,-308,258,784,-159,75,752,
-169,45,746,-166,160,768,-351,258,758,-158,107,740,-390,244,753,-189,196,753,-444,200,739,-461,178,732,-477,133,718,-478,110,711,-257,-30,706,-462,50,698,-445,22,695,-415,-7,693,-368,-30,693,-307,-42,699,-476,88,705,-226,-16,712,-189,18,720,-472,156,724,-218,224,755,-259,
249,758,-420,221,747,-160,134,744,-306,258,759,-160,80,735,-170,51,727,-171,165,748,-346,256,733,-163,113,719,-383,246,729,-195,199,729,-436,207,718,-453,186,713,-468,140,698,-470,117,692,-258,-17,682,-453,59,679,-436,31,673,-407,6,670,-363,-16,669,-305,-26,673,-467,95,
688,-230,-5,689,-192,27,699,-463,164,706,-223,225,730,-261,247,733,-413,227,724,-168,139,722,-304,256,733,-165,86,714,-175,59,707,-177,170,726,-342,247,701,-176,119,691,-374,240,699,-208,199,698,-421,206,689,-438,188,687,-452,146,674,-452,124,668,-264,4,653,-438,72,654,
-421,49,648,-396,25,644,-356,5,643,-306,-4,647,-451,104,664,-236,14,662,-203,42,671,-448,167,682,-233,221,700,-267,239,700,-400,224,695,-181,146,693,-305,247,701,-178,97,686,-187,71,678,-191,173,696,-353,89,606,-344,78,606,-338,67,608,-316,63,607,-360,121,607,-299,
78,606,-287,96,606,-358,162,617,-295,194,632,-306,201,636,-343,194,631,-277,156,617,-315,206,639,-275,127,610,-279,111,608,-281,170,621,-360,109,606,-293,86,606,-246,54,630,-416,101,631,-222,174,655,-217,90,641,-209,112,645,-309,229,664,-214,151,652,-380,211,659,-282,222,
661,-256,208,660,-417,168,648,-231,68,633,-260,45,627,-419,114,634,-310,33,621,-347,39,620,-375,54,620,-396,71,624,-408,89,628,-279,38,624,-420,131,637,-420,150,642,-322,-1298,-845,-152,-1317,-870,-484,-1293,-792,-634,-1269,-749,-762,-1240,-692,-826,-1244,-627,-881,-1253,-560,-943,-1284,-491,
-956,-1339,-404,-938,-1404,-314,-391,-1463,143,-388,-1323,156,-383,-1187,171,-421,-1103,207,-449,-1043,245,-455,-1006,293,-444,-974,358,-435,-948,442,-437,-928,528,-350,-766,805,-315,-733,826,-298,-720,839,-266,-699,872,-259,-693,876,-255,-689,876,-252,-685,876,-249,-681,872,-249,-677,862,-252,-675,844,-265,
-678,826,-297,-679,812,-298,-696,801,-302,-702,781,-312,-707,734,-347,-705,660,-380,-676,575,-383,-640,401,-367,-578,175,-304,-529,-76,-219,-515,-114,-230,-438,-106,-338,-363,-4,-375,-318,211,-368,-297,451,-346,-333,648,-320,-415,739,-300,-489,784,-286,-549,827,-278,-591,830,-276,-627,832,-243,-655,
845,-241,-662,859,-244,-667,872,-248,-667,877,-253,-665,880,-259,-665,880,-267,-664,880,-275,-665,879,-289,-659,866,-307,-647,851,-665,128,528,-663,213,569,-643,291,636,-608,354,727,-556,410,823,-478,453,903,-390,484,967,-291,504,1007,-187,518,1026,-87,529,1027,0,536,1033,-322,125,943,
-361,122,937,-398,111,926,-429,102,912,-449,95,895,-460,89,881,-465,85,867,-465,79,855,-464,75,853,-461,68,855,-446,58,868,-433,53,877,-408,42,892,-367,27,909,-324,28,908,-285,31,911,-248,40,900,-209,50,891,-281,122,937,-242,110,929,-215,95,922,-186,79,907,-178,
74,894,-178,67,888,-181,59,890,-196,86,913,-162,44,903,-234,132,944,-201,115,937,-406,129,916,-471,107,874,-485,99,855,-491,92,834,-493,87,814,-493,78,816,-469,42,830,-487,69,820,-376,-5,877,-419,6,859,-329,-11,891,-280,-7,904,-182,31,906,-237,5,905,-449,23,
840,-179,101,925,-157,58,902,-165,85,914,-158,72,903,-275,147,942,-363,145,935,-319,152,945,-446,118,897,-351,-231,878,-104,-346,1198,-169,-320,931,-36,-347,1244,-75,-348,1225,0,-354,1247,-163,-302,999,-172,-318,952,-125,-321,1149,-198,-128,919,-278,-168,892,-323,-138,859,-220,-102,885,
-32,-123,1125,0,-118,1125,-64,-121,1109,-491,-270,801,-548,-233,761,-253,-275,926,-284,-345,914,-170,-272,950,-84,-304,1217,-19,-506,1040,0,-508,1038,-101,-501,1017,-40,-502,1040,-231,-383,912,-472,56,842,-463,59,854,-449,69,866,-220,38,893,-231,50,891,-215,28,895,-193,10,908,-492,
59,799,-173,8,912,-510,56,775,-161,-72,933,-556,32,730,-132,-195,1009,-582,10,702,-105,-42,989,-616,-15,675,-704,-213,332,-138,-227,1018,-144,-257,1041,-146,-314,1079,-146,-277,1060,-745,-250,112,-737,-225,176,-534,48,755,-131,-54,955,-446,74,848,-239,56,877,-449,78,825,-240,61,
860,-466,62,827,-221,18,867,-476,61,793,-210,-4,825,-479,59,761,-205,-12,789,-480,61,736,-205,-12,758,-476,64,718,-206,-9,736,-470,69,701,-207,-2,716,-463,77,683,-211,8,695,-447,87,661,-219,25,666,-409,183,652,-397,198,655,-236,191,658,-359,223,662,-208,130,649,
-337,229,665,-456,63,862,-226,46,891,-482,54,824,-205,19,902,-149,-297,1067,-157,-2,921,-465,-213,825,0,-314,1244,-141,-499,995,-203,-413,892,-179,-489,954,-67,-500,1034,-184,-315,909,-390,-584,880,-346,-510,897,-365,-731,823,-367,-698,837,-338,-641,841,-294,-593,871,-208,-306,937,-293,
-255,890,-333,-333,882,-323,-586,875,-381,-296,867,-508,-383,707,-567,-330,663,-534,-499,646,-593,-424,598,-378,-646,856,-396,-706,831,-73,-975,928,-130,-954,891,-188,-912,836,-265,-873,806,-329,-838,787,0,-972,943,-369,-795,774,-394,-748,789,-266,-950,744,-201,-993,781,-132,-1020,825,-71,-1039,
855,-419,-789,703,-385,-843,694,0,-1043,858,-320,-894,708,-443,-653,795,-444,-726,732,-598,-161,718,-615,-259,617,-615,-320,541,-628,-95,674,-649,-185,577,-650,-229,505,-642,-41,642,-670,-112,544,-678,-147,478,-645,11,618,-673,-37,520,-680,-65,452,-657,69,610,-682,43,517,-693,29,460,
-417,589,924,-586,491,748,0,659,1015,-97,652,1005,-203,640,999,-676,119,410,-311,619,975,-515,554,851,-678,227,457,-656,331,530,-640,415,641,-693,-89,389,-707,18,402,-692,-181,400,-665,-273,425,-627,-387,451,-618,-518,501,-421,-715,788,-568,-618,576,-249,-47,898,-265,-917,770,0,
-1022,906,-411,-769,745,-193,-963,809,-70,-1018,894,-129,-1001,862,-381,-820,736,-318,-862,740,-413,-647,840,-320,-60,892,-74,-1053,824,-142,-1042,799,-215,-1021,758,-279,-978,721,-337,-925,684,0,-1057,825,-402,-875,660,-439,-816,658,-451,-737,665,-546,649,776,-615,576,653,-442,703,869,-327,747,
934,-662,368,428,-653,479,532,-722,-121,276,-726,4,292,-717,123,316,-682,-374,275,-682,243,361,-590,-723,363,-629,-626,312,-654,-501,285,0,802,966,-96,797,967,-206,779,961,-705,-249,277,-126,15,934,-195,-25,905,-315,-93,879,-235,-192,893,-184,-149,940,-132,-161,1001,-142,-126,984,
-111,-155,1047,-116,-121,1029,-92,-161,1095,-90,-121,1079,-263,-539,889,-467,406,924,-542,367,848,-594,323,757,-630,274,673,-652,207,611,-654,132,573,-180,458,1041,0,-181,-978,-85,-189,-951,-173,-204,-907,-260,-225,-840,-348,-249,-768,-435,-273,-678,-510,-296,-579,-593,-301,-477,-647,-293,-392,-654,
-263,-282,-647,-333,-245,-631,-381,-370,-493,-399,-557,-411,-381,-630,-327,-355,-705,-244,-328,-771,-164,-301,-839,-80,-281,-881,0,-273,-905,-573,-403,-465,-407,-474,858,-420,-458,795,-431,-572,829,-446,-562,756,-460,-657,713,-75,-1067,792,-152,-1066,771,-227,-1049,731,-295,-1010,689,-363,-960,644,0,-1064,
790,-428,-900,606,-472,-839,576,-542,-760,576,-540,-668,669,-516,-549,723,-491,-437,773,-232,-69,884,-431,-285,838,-396,-218,855,-176,-40,916,-141,-25,932,-358,99,606,-307,71,606,-359,135,609,-359,148,612,-355,174,622,-349,184,627,-287,183,627,-337,201,636,-274,142,614,-331,208,640,
-282,448,1028,-83,467,1040,0,473,1043,-259,-470,901,-314,-450,905,-503,-321,761,-558,-277,719,-611,-205,678,-641,-136,634,-658,-75,599,-661,-11,574,-671,58,567,-233,-494,896,-407,-370,834,-378,-404,881,-465,-358,822,-110,-594,1025,-142,-755,934,-64,-775,936,0,-784,935,-276,-707,864,-280,
-665,875,-180,-609,987,-181,-566,981,0,-546,1034,-20,-545,1034,-44,-544,1034,-72,-547,1023,-107,-552,1020,-114,-418,922,-110,-503,939,-114,-557,922,-116,-619,906,-150,-625,1004,-151,-635,993,-149,-645,970,-150,-615,1011,-166,-166,247,-168,-126,485,-115,-189,711,-107,-313,856,-123,-648,928,-130,-657,
940,-150,-640,982,-145,-651,956,-141,-560,997,-147,-601,1005,-104,-407,-95,-139,-269,43,-682,944,-449,0,1251,-606,-780,496,-209,-205,1224,-603,-339,1200,-603,-775,193,-258,-395,778,-939,-481,745,-853,-729,480,-493,-775,275,-309,-586,678,-761,-659,585,-625,0,873,-1016,-780,374,-383,-162,856,-1002,
-288,818,-977,-747,103,-293,-696,264,-586,-744,140,-374,-442,411,-953,-535,377,-862,-620,326,-727,0,474,-1117,-348,437,-1021,-747,202,-470,-131,469,-1097,-248,457,-1066,-693,420,315,-750,539,12,-733,525,101,-719,498,180,-713,274,260,-768,410,-17,-754,396,47,-741,366,131,-761,152,167,-782,
318,-28,-774,309,26,-773,276,81,-672,-363,-60,-667,-333,-121,-683,-128,-266,-660,-246,-211,-663,-289,-172,-763,9,154,-776,-134,53,-872,224,-134,-807,-309,-5,-846,184,-58,-867,201,-196,-862,120,-274,-833,-62,-283,-845,7,-301,-831,-338,-43,-776,-257,27,-868,161,-244,-858,71,-293,-771,10,
61,-820,152,-22,-798,117,11,-785,89,34,-825,-349,-89,-818,-328,-122,-817,-136,-257,-825,-232,-194,-824,-269,-156,-769,-52,61,-783,-131,21,-896,188,-130,-809,-281,-24,-869,152,-61,-904,178,-187,-917,93,-261,-876,-70,-293,-889,-12,-296,-836,-314,-64,-784,-227,11,-915,133,-234,-912,54,-277,
-775,-8,34,-846,125,-27,-823,90,-1,-799,61,13,-837,-334,-92,-840,-316,-133,-859,-145,-264,-855,-232,-197,-855,-259,-165,-774,-59,34,-793,-125,-3,-871,145,-133,-799,-250,-29,-850,123,-71,-880,142,-184,-882,83,-245,-882,-78,-268,-879,-17,-272,-821,-270,-58,-784,-211,-4,-882,119,-221,-880,
46,-262,-778,-23,17,-837,99,-36,-819,66,-11,-804,41,2,-842,-281,-93,-855,-273,-132,-878,-127,-251,-864,-201,-195,-864,-244,-152,-777,-65,10,-790,-109,-40,-834,121,-127,-791,-209,-24,-802,106,-74,-848,119,-165,-861,61,-209,-880,-83,-230,-880,-33,-226,-828,-224,-46,-763,-182,-13,-856,94,
-192,-869,26,-219,-772,-42,-6,-808,74,-46,-813,43,-24,-804,21,-11,-829,-231,-76,-836,-206,-106,-876,-105,-225,-850,-157,-180,-835,-188,-140,-768,-74,-13,-750,-91,-33,-815,42,-113,-723,-184,-44,-787,37,-87,-836,39,-132,-858,19,-162,-857,-64,-191,-860,-38,-189,-788,-191,-62,-719,-164,-31,
-849,33,-148,-864,-5,-178,-765,-53,-27,-781,25,-65,-791,8,-47,-789,-11,-34,-805,-180,-77,-791,-171,-113,-846,-90,-194,-813,-135,-165,-795,-158,-137,-756,-70,-26,-767,-48,-54,-767,-87,-171,-788,-107,-181,-774,-40,-40,-750,-68,-39,-753,-153,-151,-773,-131,-170,-801,-83,-187,-733,-157,-131,-723,
-163,-107,-785,-23,-47,-784,-7,-56,-783,8,-71,-761,-57,-38,-840,-17,-165,-833,6,-140,-708,-134,-46,-715,-165,-86,-827,-43,-180,-815,-63,-187,-840,-2,-151,-823,11,-125,0,-92,-1023,-90,-93,-1007,-184,-104,-959,-277,-117,-912,-571,857,568,-461,978,679,-376,-135,-850,-644,725,438,-685,595,
328,-479,-162,-745,0,1128,726,-334,1041,695,-84,1117,724,-550,-193,-615,-664,-216,-409,-665,-198,-318,-200,1089,716,-619,-213,-488,-705,463,248,-728,332,188,-768,227,125,-671,-190,-239,-774,59,53,-821,-181,-235,-781,34,28,-862,-176,-242,-785,15,11,-871,-166,-225,-788,-9,-6,-865,-137,-205,
-781,-32,-31,-830,-111,-183,-791,13,-87,-708,-153,-59,-811,13,-109,-736,-83,-44,-784,66,-82,-760,-70,-20,-764,-94,-33,-849,-133,-163,-832,-156,-126,-799,25,-38,-781,49,-61,-733,-178,-21,-866,42,-181,-875,10,-197,-827,-178,-71,-810,-190,-56,-767,-49,-20,-794,1,-25,-854,64,-162,-842,
74,-143,-883,-70,-207,-881,-35,-207,-885,-95,-205,-827,-164,-99,-740,-199,-30,-821,78,-119,-783,-25,-21,-874,-116,-187,-740,-104,-152,-740,-75,-67,-752,-43,-78,-753,-31,-84,-807,-3,-122,-843,-208,-143,-771,-73,-6,-844,139,-132,-778,-9,-79,-758,-59,-52,-856,103,-211,-807,29,-4,-797,-116,
-27,-816,-245,-54,-722,-133,-141,-711,-142,-120,-807,-23,-154,-812,-7,-133,-760,-36,-164,-800,-1,-110,-727,-84,-62,-757,-43,-165,-768,-20,-144,-745,-70,-56,-740,-123,-155,-757,-106,-165,-772,-68,-176,-771,-35,-61,-773,-21,-69,-759,-26,-155,-782,-15,-130,-727,-118,-144,-718,-121,-130,-862,-151,-218,
-793,2,2,-712,-100,-69,-708,-142,-87,-795,-39,-171,-715,-96,-81,-708,-120,-105,-784,-56,-179,-812,-13,-144,-784,-12,-118,-754,-53,-69,-756,-69,-162,-784,-4,-90,-706,-120,-74,-783,-10,-108,-724,-86,-75,-860,35,-249,-824,86,-40,-800,-227,-27,-756,-54,-163,-752,-88,-157,-844,-234,-117,-870,
-30,-248,-851,134,-181,-779,-35,4,-765,-19,-91,-750,-65,-67,-777,-10,-95,-709,-108,-92,-858,72,-235,-834,-252,-87,-871,-116,-236,-872,-86,-245,-814,50,-19,-846,-181,-187,-830,115,-74,-773,-195,-9,-745,-25,-118,-737,-55,-110,-735,-41,-113,-735,-74,-100,-725,-89,-91,-742,-64,-84,-740,-47,
-142,-742,-62,-141,-742,-30,-143,-748,-79,-148,-735,-98,-141,-731,-81,-115,-718,-98,-105,-739,-38,-98,-739,-49,-93,-751,-23,-104,-736,-78,-80,-745,-26,-132,-738,-60,-125,-736,-44,-127,-745,-34,-153,-749,-62,-153,-747,-49,-153,-736,-82,-132,-719,-103,-118,-763,-72,-17,-837,-170,-131,-787,67,-54,
-874,21,-208,-832,-200,-52,-800,10,-19,-855,84,-179,-885,-81,-220,-881,-102,-217,-781,90,-80,-780,-104,-38,-858,-143,-174,-806,37,-30,-754,-178,-15,-863,57,-197,-840,-195,-66,-770,-46,-13,-845,105,-156,-883,-37,-218,-841,-183,-96,-766,-201,-29,-829,102,-125,-786,-18,-14,-871,-129,-197,-818,
18,-246,-828,182,-176,-814,186,-122,-811,-60,-246,-775,-136,72,-767,-262,39,-835,143,-218,-833,115,-230,-782,-329,14,-794,-354,-35,-788,-326,-106,-785,-262,-129,-771,-39,83,-773,36,86,-785,-225,-160,-794,152,19,-783,126,49,-829,77,-244,-802,166,-21,-809,173,-60,-796,-352,-71,-799,-129,
-216,-775,92,72,-792,-174,-191,-764,19,-250,-766,168,-181,-753,-57,-247,-760,-124,100,-771,118,-232,-746,-326,30,-736,-315,-86,-771,78,115,-782,213,22,-770,215,-73,-736,-130,-220,-761,189,-128,-753,-259,66,-767,144,-212,-751,-356,-14,-732,-263,-117,-764,-17,113,-730,-231,-166,-778,185,62,
-768,78,-241,-779,222,-23,-744,-342,-52,-776,144,94,-732,-181,-193,-323,121,932,-363,115,924,-456,84,856,-453,89,865,-447,94,875,-427,100,892,-398,106,909,-283,118,929,-207,68,886,-217,63,879,-228,59,881,-214,81,894,-218,86,904,-207,75,890,-439,68,865,-253,48,894,-287,
41,908,-226,93,910,-324,37,905,-245,104,921,-366,38,906,-400,48,889,-422,59,877,-453,74,855,-457,78,851,-458,81,851,-236,53,885,-447,72,860,363,113,935,324,118,939,362,130,938,322,136,946,363,140,938,321,147,946,398,103,925,401,119,925,403,124,920,428,98,
911,434,107,908,442,113,904,447,91,895,456,99,892,467,103,884,453,88,887,468,91,876,476,93,868,460,83,872,473,85,860,481,87,850,461,79,860,474,80,848,483,81,836,458,74,856,472,75,847,483,75,834,454,71,862,468,68,850,479,67,839,443,65,871,
453,52,860,460,46,847,428,57,881,437,46,869,444,35,856,403,46,896,409,32,887,411,21,878,372,11,894,369,20,904,367,36,912,327,5,902,323,16,902,324,35,911,282,8,910,280,20,908,287,39,913,241,18,904,242,30,902,251,45,901,192,37,899,202,
43,894,218,55,888,284,116,934,279,130,939,277,142,941,245,104,928,239,116,934,235,124,940,217,90,920,209,101,924,203,107,930,189,78,895,180,80,906,174,81,907,183,72,887,173,73,898,167,71,901,184,68,883,171,63,895,163,59,901,192,59,883,173,54,
896,165,50,901,462,13,824,429,-8,847,381,-20,867,327,-28,887,272,-22,901,224,-8,903,167,27,912,481,110,867,498,105,843,502,100,814,503,97,790,504,85,787,498,73,789,484,35,811,365,151,939,316,160,951,413,135,915,455,121,892,268,156,949,225,143,948,
191,127,946,152,95,920,142,78,906,141,61,904,147,43,909,192,90,915,186,93,917,203,82,909,168,112,934,130,108,931,119,87,915,118,66,914,125,45,921,148,130,941,106,112,949,98,84,938,99,58,942,107,33,945,125,139,959,80,105,977,74,70,966,81,
35,983,89,6,982,97,139,985,66,-70,1069,52,98,987,49,63,986,55,22,1001,70,-21,1015,66,129,993,36,-63,1084,28,94,997,27,61,1000,31,24,1023,37,-15,1046,32,120,998,474,6,816,436,-15,839,382,-27,865,327,-34,888,263,-27,902,207,-13,901,144,26,
919,499,127,851,519,122,818,523,117,790,523,105,773,524,89,770,516,73,768,502,30,795,367,163,951,311,172,965,422,147,920,469,133,886,258,170,964,212,161,960,175,147,952,553,135,762,544,146,794,523,148,837,164,-179,959,66,-169,1134,35,-176,1162,152,160,972,
116,164,995,84,161,1010,41,148,1007,368,188,966,301,194,985,435,170,928,489,153,883,239,191,989,190,180,987,366,223,985,286,227,1012,447,205,937,510,182,882,210,222,1022,154,199,1018,121,-88,1002,458,-46,839,208,-219,926,551,115,740,552,91,740,540,68,742,585,
154,733,572,172,770,549,175,822,395,-61,867,420,-155,833,581,125,706,581,89,707,566,59,713,539,1,752,153,-212,969,97,-194,1112,76,-207,1159,52,-221,1190,114,-188,1059,184,-251,940,362,273,1000,271,278,1034,450,250,947,524,219,882,169,272,1051,113,211,1038,609,175,
702,594,204,746,566,211,810,484,-133,798,95,-78,1039,609,131,674,609,83,676,591,45,681,565,-27,724,526,-182,788,51,212,1036,364,325,995,272,335,1034,452,303,944,527,271,875,202,985,821,75,294,1059,367,380,988,273,391,1026,457,355,934,531,320,862,172,337,1054,
72,339,1056,173,396,1041,77,401,1041,428,643,902,319,677,959,528,599,817,602,536,704,197,580,1014,94,592,1018,453,780,817,332,836,881,560,709,724,628,621,596,206,704,987,98,718,992,627,190,673,610,232,724,577,250,796,628,135,642,634,77,645,621,29,652,602,
-62,700,640,200,644,619,255,700,580,288,777,643,134,609,680,236,408,657,349,479,644,448,588,695,121,358,717,11,343,715,-106,327,674,-334,358,672,389,374,664,512,473,675,550,404,89,-377,1166,85,-374,1185,95,-359,1198,109,-328,1195,111,-293,1183,108,-234,1143,128,-270,
1117,121,-224,1075,158,-264,990,152,-243,981,168,-284,957,94,-428,1017,145,-396,964,143,-334,1090,170,-366,921,86,-252,1192,53,-263,1215,80,-331,1223,43,-334,1240,68,-366,1224,32,-367,1242,64,-396,1166,59,-401,1179,56,-386,1211,27,-394,1225,47,-413,1141,38,-421,1147,41,-409,1185,
18,-418,1189,48,-420,1097,39,-435,1096,24,-429,1136,13,-436,1130,62,-428,1054,58,-456,1051,22,-445,1086,11,-452,1078,160,-364,968,160,-337,1019,137,-389,981,131,-359,1088,135,-349,1092,152,-352,1029,144,-362,1038,146,-374,998,154,-370,982,91,-379,1150,69,-393,1151,55,-403,1132,53,
-405,1095,68,-405,1055,88,-405,1021,124,-419,986,118,-402,993,120,-338,1154,164,-320,1006,168,-345,949,129,-300,1138,160,-281,999,169,-292,965,31,-469,1055,15,-475,1053,128,-384,1000,122,-360,1077,133,-361,1040,136,-377,1014,90,-379,1132,74,-387,1133,63,-393,1118,62,-390,1086,72,-385,
1052,88,-387,1025,111,-387,1005,77,-590,1031,47,-589,1035,19,-593,1038,154,-411,946,97,-456,1017,133,-446,989,286,-697,862,243,-632,930,111,-361,1143,109,-368,1131,105,-369,1115,116,-351,1153,263,-647,899,288,-683,862,196,-734,921,241,-724,892,219,-538,935,265,-714,871,210,-589,954,
211,-621,962,249,-575,915,243,-609,929,267,-636,895,302,-682,845,305,-701,837,116,-370,1019,110,-353,1069,120,-356,1042,127,-373,1023,91,-378,1118,80,-378,1115,70,-373,1106,69,-368,1079,76,-362,1050,88,-374,1029,101,-370,1021,99,-358,1101,95,-349,1066,105,-350,1041,87,-356,1095,82,
-352,1070,89,-350,1042,79,-358,1093,281,-732,855,254,-753,876,199,-775,910,280,-680,869,273,-693,868,256,-704,878,237,-711,900,197,-721,927,260,-652,900,239,-641,929,115,-611,1026,180,-623,991,211,-632,963,234,-648,926,208,-640,958,227,-652,921,204,-646,950,221,-658,910,199,-652,
934,216,-658,903,195,-655,926,212,-658,891,186,-657,915,272,-676,872,267,-688,871,254,-655,899,267,-675,873,264,-684,872,247,-659,897,257,-675,873,257,-682,872,237,-661,890,254,-673,869,256,-680,866,233,-662,882,255,-668,854,258,-677,850,229,-659,871,222,-661,880,221,-672,898,
226,-688,905,231,-698,903,249,-695,883,246,-690,883,239,-678,878,240,-671,867,244,-674,843,232,-663,853,178,-632,986,177,-639,977,176,-648,955,50,-607,1038,117,-622,1018,119,-634,1005,120,-644,980,23,-608,1042,82,-609,1034,87,-622,1026,87,-636,1012,92,-645,985,54,-623,1032,58,
-637,1018,62,-647,987,25,-624,1034,27,-636,1020,31,-649,988,172,-653,945,118,-650,962,92,-650,963,61,-652,965,31,-655,966,177,-660,913,183,-672,929,192,-690,935,195,-703,932,141,-797,920,148,-731,951,126,-670,949,130,-680,957,140,-698,962,145,-714,960,62,-818,920,79,-742,
965,61,-670,961,63,-679,967,72,-701,977,76,-718,976,202,-650,941,224,-656,915,241,-660,895,261,-674,874,260,-681,872,223,-680,904,242,-684,883,177,-644,965,120,-640,994,90,-643,1000,60,-644,1003,29,-645,1004,187,-681,936,133,-688,962,67,-687,974,91,-661,942,113,-660,941,
160,-656,930,61,-666,955,122,-663,948,171,-651,892,26,-668,930,54,-662,930,216,-649,879,177,-650,903,259,-661,834,273,-669,825,230,-653,858,259,-681,823,225,-675,837,89,-648,939,108,-644,935,156,-648,922,66,-666,939,111,-659,931,188,-663,858,24,-651,934,56,-649,931,233,
-614,872,183,-613,885,301,-642,814,313,-661,807,252,-618,850,278,-698,815,241,-702,824,70,-616,925,100,-617,919,152,-612,904,76,-694,926,126,-687,912,202,-692,841,21,-619,928,44,-617,926,237,-558,882,192,-551,908,302,-615,804,319,-657,792,259,-568,857,278,-735,809,236,-744,
820,66,-564,932,95,-560,931,155,-552,922,74,-738,916,134,-726,896,195,-737,842,18,-573,931,42,-570,930,245,-498,890,192,-497,923,308,-586,791,327,-646,767,268,-512,860,278,-757,794,234,-775,813,65,-512,948,91,-507,943,156,-498,938,68,-788,901,137,-774,878,191,-772,833,
16,-522,947,40,-516,946,246,-416,859,201,-406,898,328,-542,746,344,-631,721,273,-438,819,280,-777,738,236,-805,752,65,-425,928,94,-422,925,160,-407,912,52,-841,818,147,-818,792,190,-810,766,15,-445,929,35,-436,930,232,-343,813,187,-323,827,361,-487,705,388,-616,659,276,
-365,796,300,-783,671,251,-830,702,59,-315,871,91,-311,862,147,-316,838,70,-905,753,144,-858,733,199,-843,708,7,-340,874,33,-326,875,234,-245,688,197,-227,692,385,-433,619,402,-595,589,285,-266,678,326,-756,562,270,-792,557,66,-189,719,98,-186,715,161,-208,701,72,-929,
565,160,-887,565,222,-837,561,6,-222,721,36,-203,721,281,-181,475,246,-157,479,415,-392,434,425,-549,406,324,-217,468,343,-735,396,294,-781,380,89,-119,490,130,-113,489,205,-139,480,85,-947,387,173,-904,381,246,-858,378,8,-156,493,48,-133,491,284,-215,237,244,-189,241,
421,-386,194,408,-484,178,330,-250,228,346,-683,172,320,-760,141,92,-152,250,132,-150,249,206,-177,239,89,-1043,64,198,-900,14,281,-851,60,17,-177,264,54,-162,254,251,-298,23,210,-283,30,379,-407,-21,362,-465,-54,298,-320,11,249,-599,-82,240,-697,-94,80,-257,43,108,
-260,48,170,-282,49,74,-832,-91,131,-807,-101,193,-764,-95,18,-271,52,43,-262,46,175,-421,-96,163,-396,-97,265,-449,-113,246,-489,-115,193,-428,-99,193,-543,-114,174,-563,-112,60,-389,-95,85,-407,-93,132,-389,-97,51,-598,-116,95,-586,-109,143,-581,-119,20,-414,-76,36,-392,
-93,274,-617,889,338,-688,840,302,562,994,402,536,946,492,500,876,569,450,787,676,219,518,676,124,473,656,309,589,622,384,687,189,-819,885,140,-845,898,62,-863,911,332,-712,830,76,-1084,709,156,-1097,688,131,-894,889,295,-753,837,256,-781,863,70,-919,927,187,-853,849,
583,-679,472,613,-570,387,566,-810,432,619,-452,2,597,-675,110,573,-776,155,557,-866,212,516,-936,285,377,-1013,434,73,-1114,644,570,-748,-69,154,-1123,625,596,-681,-158,564,-855,-118,598,-798,-196,567,-985,-143,600,-928,-221,580,-1114,-184,627,-1056,-251,633,-1213,-223,660,-1155,-298,697,
-1291,-266,731,-1217,-346,798,-1341,-298,826,-1277,-382,528,-885,49,537,-816,-8,513,-982,19,535,-913,-56,509,-1086,-19,540,-1031,-87,517,-1203,-56,561,-1155,-125,543,-1329,-73,603,-1268,-153,647,-1418,-85,674,-1355,-178,782,-1411,-204,525,-961,123,482,-1247,30,494,-1376,13,578,-1487,12,74,-1226,
522,151,-1220,500,359,-1064,292,67,-1293,433,139,-1277,416,336,-1125,240,59,-1353,365,124,-1341,347,302,-1208,200,62,-1450,343,225,-1365,214,122,-1433,318,309,-1344,181,257,-1495,192,318,-1479,168,190,-1520,230,173,-1390,249,591,-739,-313,573,-870,-331,602,-1003,-348,662,-1091,-385,738,-1160,-428,
829,-1222,-464,547,-684,-415,557,-814,-418,587,-938,-432,635,-1044,-468,708,-1133,-500,788,-1202,-532,475,-647,-505,486,-774,-493,520,-894,-503,568,-1004,-525,644,-1104,-565,734,-1178,-600,390,-615,-572,402,-740,-562,434,-859,-566,478,-974,-585,553,-1084,-614,647,-1171,-658,309,-582,-635,319,-709,-622,344,
-834,-630,380,-957,-636,446,-1076,-668,534,-1181,-708,230,-551,-688,238,-678,-680,254,-810,-681,276,-942,-690,323,-1078,-710,400,-1192,-754,758,-110,139,794,379,-184,580,1057,-528,480,1142,-570,771,661,-287,744,784,-374,784,273,-155,724,-345,83,757,19,205,754,-99,189,720,-336,170,752,148,
230,690,251,317,782,310,-85,780,232,-222,763,157,-275,706,-51,-288,729,30,-299,671,995,-198,455,1232,-242,552,1155,-217,358,1201,339,636,-423,-85,599,-620,-277,559,-540,-418,480,-517,-530,397,-493,-602,313,-464,-660,233,-434,-716,377,-1001,513,501,-898,373,556,-833,310,587,-748,251,
619,-648,208,380,433,983,317,-796,814,263,-828,842,49,-309,1236,290,-529,892,533,-78,760,572,-119,743,502,-12,810,520,21,776,467,-87,820,514,-43,786,151,-97,963,407,-112,850,113,-7,952,638,-451,364,656,-494,97,655,-528,185,236,-1104,570,233,-1071,694,493,-865,475,303,
-1033,641,372,-984,585,159,-1084,738,77,-1076,757,315,-1065,503,235,-1087,641,307,-1046,579,311,-1129,366,285,-1190,311,204,-1219,334,222,-1163,404,511,-1009,188,437,-1286,109,449,-1432,96,686,-361,-3,641,-390,-180,683,-136,-336,659,-119,-523,585,-83,-660,499,-42,-798,392,-18,-899,292,-2,
-959,706,-55,-361,683,-11,-554,599,29,-687,515,78,-832,405,109,-921,307,126,-990,725,37,-373,688,124,-579,608,172,-710,518,221,-850,422,254,-947,326,274,-1015,759,210,-342,707,381,-555,637,467,-702,552,532,-836,464,574,-921,375,611,-980,787,328,-260,769,578,-418,698,696,-533,
623,798,-645,520,889,-738,427,970,-798,393,1243,91,513,1165,87,484,1128,326,637,672,523,626,1037,58,712,838,31,567,781,651,734,843,-173,757,707,-116,783,403,-92,460,873,749,334,939,797,206,876,908,94,898,916,678,818,196,595,1013,286,737,689,27,716,665,143,73,
-1158,588,153,-1164,564,629,-538,-190,233,-1120,468,319,-1088,431,370,-1030,354,617,-583,-93,598,-646,-12,570,-735,48,543,-896,147,520,-969,226,550,-818,94,618,-474,-301,682,-132,-432,703,-39,-466,721,84,-482,767,294,-438,782,440,-310,767,529,-111,582,933,456,658,777,337,698,634,
245,465,1060,531,89,1015,830,340,1130,555,116,-1224,-823,77,-492,-770,78,-626,-751,88,1184,593,184,1058,-848,139,657,-1060,77,-378,-815,135,1316,120,196,1320,-250,122,293,-1105,110,138,-1083,95,12,-1030,97,1266,382,76,-917,-766,78,-771,-752,87,-1085,-783,503,-1040,103,485,-1073,163,
474,-1136,72,445,-1163,136,254,-1275,273,182,-1295,280,155,-517,-730,195,-1081,-766,225,1249,361,156,-402,-770,200,9,-1008,161,-788,-728,255,-1205,-806,266,637,-1023,234,285,-1064,216,134,-1037,326,1030,-841,314,1293,-251,167,-929,-743,261,1289,109,156,-649,-719,204,1166,594,364,117,911,326,
122,921,398,108,895,425,103,877,443,97,861,450,92,853,454,87,847,455,84,843,454,80,841,451,77,844,440,71,852,420,61,866,398,51,879,366,43,894,324,41,896,288,44,899,254,51,884,233,60,874,283,117,919,247,105,911,232,95,901,225,83,891,219,76,
885,219,71,883,227,66,878,229,88,897,365,119,892,327,123,902,400,112,878,425,108,863,441,101,847,449,97,840,454,92,834,454,88,828,453,85,822,454,82,821,444,74,830,420,63,847,398,57,860,368,49,872,323,48,879,290,50,880,250,58,866,235,63,861,
281,118,899,246,108,891,230,102,881,226,87,877,221,80,872,220,76,871,225,71,867,230,94,878,365,162,907,322,169,917,403,147,890,432,131,871,450,118,855,461,107,840,467,98,831,471,88,826,473,80,823,472,72,823,458,49,832,438,29,846,411,7,861,371,
-6,875,314,-11,879,270,-3,876,239,9,871,206,30,862,273,160,915,235,142,904,208,123,889,186,92,862,184,78,855,185,65,853,191,50,856,193,106,875,366,208,876,318,213,883,410,188,862,440,165,844,459,144,829,471,127,816,476,113,806,477,100,797,480,88,
793,480,74,791,468,42,796,450,16,802,417,-11,815,373,-30,826,314,-38,833,263,-31,833,230,-18,828,192,16,823,265,203,884,220,178,872,192,151,860,171,101,838,169,82,833,170,64,828,178,42,823,176,125,846,365,235,839,313,240,843,406,213,829,438,189,814,
459,168,800,474,149,788,482,132,778,483,113,770,484,95,766,480,78,762,473,38,761,453,10,767,424,-23,775,376,-49,782,311,-58,786,260,-43,788,225,-27,787,188,8,789,261,233,842,214,202,835,182,171,825,160,111,806,159,89,800,161,67,795,170,40,792,168,
140,816,359,249,807,310,253,810,401,229,799,434,203,789,454,184,777,470,163,766,480,142,757,484,121,750,485,100,744,482,82,739,471,40,735,453,9,738,422,-21,741,375,-46,744,311,-58,750,258,-44,754,225,-28,756,187,9,761,258,243,810,214,215,804,182,185,
797,157,120,781,156,95,776,159,71,770,169,41,766,164,151,788,355,256,781,156,100,757,396,239,776,185,192,774,451,193,757,466,171,748,482,127,733,484,105,727,257,-38,728,467,42,717,450,13,716,420,-15,715,372,-40,717,309,-51,722,481,84,721,226,-24,734,
188,12,740,476,150,741,215,222,778,257,248,783,429,214,768,158,128,762,308,258,784,159,75,752,169,45,746,166,160,768,351,258,758,158,107,740,390,244,753,189,196,753,444,200,739,461,178,732,477,133,718,478,110,711,257,-30,706,462,50,698,445,22,695,415,
-7,693,368,-30,693,307,-42,699,476,88,705,226,-16,712,189,18,720,472,156,724,218,224,755,259,249,758,420,221,747,160,134,744,306,258,759,160,80,735,170,51,727,171,165,748,346,256,733,163,113,719,383,246,729,195,199,729,436,207,718,453,186,713,468,140,
698,470,117,692,258,-17,682,453,59,679,436,31,673,407,6,670,363,-16,669,305,-26,673,467,95,688,230,-5,689,192,27,699,463,164,706,223,225,730,261,247,733,413,227,724,168,139,722,304,256,733,165,86,714,175,59,707,177,170,726,342,247,701,176,119,691,
374,240,699,208,199,698,421,206,689,438,188,687,452,146,674,452,124,668,264,4,653,438,72,654,421,49,648,396,25,644,356,5,643,306,-4,647,451,104,664,236,14,662,203,42,671,448,167,682,233,221,700,267,239,700,400,224,695,181,146,693,305,247,701,178,
97,686,187,71,678,191,173,696,353,89,606,344,78,606,338,67,608,316,63,607,360,121,607,299,78,606,287,96,606,358,162,617,295,194,632,306,201,636,343,194,631,277,156,617,315,206,639,275,127,610,279,111,608,281,170,621,360,109,606,293,86,606,246,54,
630,416,101,631,222,174,655,217,90,641,209,112,645,309,229,664,214,151,652,380,211,659,282,222,661,256,208,660,417,168,648,231,68,633,260,45,627,419,114,634,310,33,621,347,39,620,375,54,620,396,71,624,408,89,628,279,38,624,420,131,637,420,150,642,
322,-1298,-845,152,-1317,-870,484,-1293,-792,634,-1269,-749,762,-1240,-692,826,-1244,-627,881,-1253,-560,943,-1284,-491,956,-1339,-404,938,-1404,-314,391,-1463,143,388,-1323,156,383,-1187,171,421,-1103,207,449,-1043,245,455,-1006,293,444,-974,358,435,-948,442,437,-928,528,350,-766,805,315,-733,826,298,
-720,839,266,-699,872,259,-693,876,255,-689,876,252,-685,876,249,-681,872,249,-677,862,252,-675,844,265,-678,826,297,-679,812,298,-696,801,302,-702,781,312,-707,734,347,-705,660,380,-676,575,383,-640,401,367,-578,175,304,-529,-76,219,-515,-114,230,-438,-106,338,-363,-4,375,-318,
211,368,-297,451,346,-333,648,320,-415,739,300,-489,784,286,-549,827,278,-591,830,276,-627,832,243,-655,845,241,-662,859,244,-667,872,248,-667,877,253,-665,880,259,-665,880,267,-664,880,275,-665,879,289,-659,866,307,-647,851,665,128,528,663,213,569,643,291,636,608,354,727,
556,410,823,478,453,903,390,484,967,291,504,1007,187,518,1026,87,529,1027,322,125,943,361,122,937,398,111,926,429,102,912,449,95,895,460,89,881,465,85,867,465,79,855,464,75,853,461,68,855,446,58,868,433,53,877,408,42,892,367,27,909,324,28,908,285,
31,911,248,40,900,209,50,891,281,122,937,242,110,929,215,95,922,186,79,907,178,74,894,178,67,888,181,59,890,196,86,913,162,44,903,234,132,944,201,115,937,406,129,916,471,107,874,485,99,855,491,92,834,493,87,814,493,78,816,469,42,830,487,69,
820,376,-5,877,419,6,859,329,-11,891,280,-7,904,182,31,906,237,5,905,449,23,840,179,101,925,157,58,902,165,85,914,158,72,903,275,147,942,363,145,935,319,152,945,446,118,897,351,-231,878,104,-346,1198,169,-320,931,36,-347,1244,75,-348,1225,163,-302,999,
172,-318,952,125,-321,1149,198,-128,919,278,-168,892,323,-138,859,220,-102,885,32,-123,1125,64,-121,1109,491,-270,801,548,-233,761,253,-275,926,284,-345,914,170,-272,950,84,-304,1217,19,-506,1040,101,-501,1017,40,-502,1040,231,-383,912,472,56,842,463,59,854,449,69,866,220,
38,893,231,50,891,215,28,895,193,10,908,492,59,799,173,8,912,510,56,775,161,-72,933,556,32,730,132,-195,1009,582,10,702,105,-42,989,616,-15,675,704,-213,332,138,-227,1018,144,-257,1041,146,-314,1079,146,-277,1060,745,-250,112,737,-225,176,534,48,755,131,-54,
955,446,74,848,239,56,877,449,78,825,240,61,860,466,62,827,221,18,867,476,61,793,210,-4,825,479,59,761,205,-12,789,480,61,736,205,-12,758,476,64,718,206,-9,736,470,69,701,207,-2,716,463,77,683,211,8,695,447,87,661,219,25,666,409,183,652,
397,198,655,236,191,658,359,223,662,208,130,649,337,229,665,456,63,862,226,46,891,482,54,824,205,19,902,149,-297,1067,157,-2,921,465,-213,825,141,-499,995,203,-413,892,179,-489,954,67,-500,1034,184,-315,909,390,-584,880,346,-510,897,365,-731,823,367,-698,837,338,
-641,841,294,-593,871,208,-306,937,293,-255,890,333,-333,882,323,-586,875,381,-296,867,508,-383,707,567,-330,663,534,-499,646,593,-424,598,378,-646,856,396,-706,831,73,-975,928,130,-954,891,188,-912,836,265,-873,806,329,-838,787,369,-795,774,394,-748,789,266,-950,744,201,-993,
781,132,-1020,825,71,-1039,855,419,-789,703,385,-843,694,320,-894,708,443,-653,795,444,-726,732,598,-161,718,615,-259,617,615,-320,541,628,-95,674,649,-185,577,650,-229,505,642,-41,642,670,-112,544,678,-147,478,645,11,618,673,-37,520,680,-65,452,657,69,610,682,43,517,
693,29,460,417,589,924,586,491,748,97,652,1005,203,640,999,676,119,410,311,619,975,515,554,851,678,227,457,656,331,530,640,415,641,693,-89,389,707,18,402,692,-181,400,665,-273,425,627,-387,451,618,-518,501,421,-715,788,568,-618,576,249,-47,898,265,-917,770,411,
-769,745,193,-963,809,70,-1018,894,129,-1001,862,381,-820,736,318,-862,740,413,-647,840,320,-60,892,74,-1053,824,142,-1042,799,215,-1021,758,279,-978,721,337,-925,684,402,-875,660,439,-816,658,451,-737,665,546,649,776,615,576,653,442,703,869,327,747,934,662,368,428,653,479,
532,722,-121,276,726,4,292,717,123,316,682,-374,275,682,243,361,590,-723,363,629,-626,312,654,-501,285,96,797,967,206,779,961,705,-249,277,126,15,934,195,-25,905,315,-93,879,235,-192,893,184,-149,940,132,-161,1001,142,-126,984,111,-155,1047,116,-121,1029,92,-161,1095,
90,-121,1079,263,-539,889,467,406,924,542,367,848,594,323,757,630,274,673,652,207,611,654,132,573,180,458,1041,85,-189,-951,173,-204,-907,260,-225,-840,348,-249,-768,435,-273,-678,510,-296,-579,593,-301,-477,647,-293,-392,654,-263,-282,647,-333,-245,631,-381,-370,493,-399,-557,411,
-381,-630,327,-355,-705,244,-328,-771,164,-301,-839,80,-281,-881,573,-403,-465,407,-474,858,420,-458,795,431,-572,829,446,-562,756,460,-657,713,75,-1067,792,152,-1066,771,227,-1049,731,295,-1010,689,363,-960,644,428,-900,606,472,-839,576,542,-760,576,540,-668,669,516,-549,723,491,-437,
773,232,-69,884,431,-285,838,396,-218,855,176,-40,916,141,-25,932,358,99,606,307,71,606,359,135,609,359,148,612,355,174,622,349,184,627,287,183,627,337,201,636,274,142,614,331,208,640,282,448,1028,83,467,1040,259,-470,901,314,-450,905,503,-321,761,558,-277,719,
611,-205,678,641,-136,634,658,-75,599,661,-11,574,671,58,567,233,-494,896,407,-370,834,378,-404,881,465,-358,822,110,-594,1025,142,-755,934,64,-775,936,276,-707,864,280,-665,875,180,-609,987,181,-566,981,20,-545,1034,44,-544,1034,72,-547,1023,107,-552,1020,114,-418,922,110,
-503,939,114,-557,922,116,-619,906,150,-625,1004,151,-635,993,149,-645,970,150,-615,1011,166,-166,247,168,-126,485,115,-189,711,107,-313,856,123,-648,928,130,-657,940,150,-640,982,145,-651,956,141,-560,997,147,-601,1005,104,-407,-95,139,-269,43,682,944,-449,780,496,-209,205,1224,
-603,339,1200,-603,775,193,-258,395,778,-939,481,745,-853,729,480,-493,775,275,-309,586,678,-761,659,585,-625,780,374,-383,162,856,-1002,288,818,-977,747,103,-293,696,264,-586,744,140,-374,442,411,-953,535,377,-862,620,326,-727,348,437,-1021,747,202,-470,131,469,-1097,248,457,-1066,
693,420,315,750,539,12,733,525,101,719,498,180,713,274,260,768,410,-17,754,396,47,741,366,131,761,152,167,782,318,-28,774,309,26,773,276,81,672,-363,-60,667,-333,-121,683,-128,-266,660,-246,-211,663,-289,-172,763,9,154,776,-134,53,872,224,-134,807,-309,-5,846,
184,-58,867,201,-196,862,120,-274,833,-62,-283,845,7,-301,831,-338,-43,776,-257,27,868,161,-244,858,71,-293,771,10,61,820,152,-22,798,117,11,785,89,34,825,-349,-89,818,-328,-122,817,-136,-257,825,-232,-194,824,-269,-156,769,-52,61,783,-131,21,896,188,-130,809,-281,
-24,869,152,-61,904,178,-187,917,93,-261,876,-70,-293,889,-12,-296,836,-314,-64,784,-227,11,915,133,-234,912,54,-277,775,-8,34,846,125,-27,823,90,-1,799,61,13,837,-334,-92,840,-316,-133,859,-145,-264,855,-232,-197,855,-259,-165,774,-59,34,793,-125,-3,871,145,-133,
799,-250,-29,850,123,-71,880,142,-184,882,83,-245,882,-78,-268,879,-17,-272,821,-270,-58,784,-211,-4,882,119,-221,880,46,-262,778,-23,17,837,99,-36,819,66,-11,804,41,2,842,-281,-93,855,-273,-132,878,-127,-251,864,-201,-195,864,-244,-152,777,-65,10,790,-109,-40,834,
121,-127,791,-209,-24,802,106,-74,848,119,-165,861,61,-209,880,-83,-230,880,-33,-226,828,-224,-46,763,-182,-13,856,94,-192,869,26,-219,772,-42,-6,808,74,-46,813,43,-24,804,21,-11,829,-231,-76,836,-206,-106,876,-105,-225,850,-157,-180,835,-188,-140,768,-74,-13,750,-91,
-33,815,42,-113,723,-184,-44,787,37,-87,836,39,-132,858,19,-162,857,-64,-191,860,-38,-189,788,-191,-62,719,-164,-31,849,33,-148,864,-5,-178,765,-53,-27,781,25,-65,791,8,-47,789,-11,-34,805,-180,-77,791,-171,-113,846,-90,-194,813,-135,-165,795,-158,-137,756,-70,-26,
767,-48,-54,767,-87,-171,788,-107,-181,774,-40,-40,750,-68,-39,753,-153,-151,773,-131,-170,801,-83,-187,733,-157,-131,723,-163,-107,785,-23,-47,784,-7,-56,783,8,-71,761,-57,-38,840,-17,-165,833,6,-140,708,-134,-46,715,-165,-86,827,-43,-180,815,-63,-187,840,-2,-151,823,
11,-125,90,-93,-1007,184,-104,-959,277,-117,-912,571,857,568,461,978,679,376,-135,-850,644,725,438,685,595,328,479,-162,-745,334,1041,695,84,1117,724,550,-193,-615,664,-216,-409,665,-198,-318,200,1089,716,619,-213,-488,705,463,248,728,332,188,768,227,125,671,-190,-239,774,59,
53,821,-181,-235,781,34,28,862,-176,-242,785,15,11,871,-166,-225,788,-9,-6,865,-137,-205,781,-32,-31,830,-111,-183,791,13,-87,708,-153,-59,811,13,-109,736,-83,-44,784,66,-82,760,-70,-20,764,-94,-33,849,-133,-163,832,-156,-126,799,25,-38,781,49,-61,733,-178,-21,
866,42,-181,875,10,-197,827,-178,-71,810,-190,-56,767,-49,-20,794,1,-25,854,64,-162,842,74,-143,883,-70,-207,881,-35,-207,885,-95,-205,827,-164,-99,740,-199,-30,821,78,-119,783,-25,-21,874,-116,-187,740,-104,-152,740,-75,-67,752,-43,-78,753,-31,-84,807,-3,-122,843,
-208,-143,771,-73,-6,844,139,-132,778,-9,-79,758,-59,-52,856,103,-211,807,29,-4,797,-116,-27,816,-245,-54,722,-133,-141,711,-142,-120,807,-23,-154,812,-7,-133,760,-36,-164,800,-1,-110,727,-84,-62,757,-43,-165,768,-20,-144,745,-70,-56,740,-123,-155,757,-106,-165,772,-68,
-176,771,-35,-61,773,-21,-69,759,-26,-155,782,-15,-130,727,-118,-144,718,-121,-130,862,-151,-218,793,2,2,712,-100,-69,708,-142,-87,795,-39,-171,715,-96,-81,708,-120,-105,784,-56,-179,812,-13,-144,784,-12,-118,754,-53,-69,756,-69,-162,784,-4,-90,706,-120,-74,783,-10,-108,
724,-86,-75,860,35,-249,824,86,-40,800,-227,-27,756,-54,-163,752,-88,-157,844,-234,-117,870,-30,-248,851,134,-181,779,-35,4,765,-19,-91,750,-65,-67,777,-10,-95,709,-108,-92,858,72,-235,834,-252,-87,871,-116,-236,872,-86,-245,814,50,-19,846,-181,-187,830,115,-74,773,
-195,-9,745,-25,-118,737,-55,-110,735,-41,-113,735,-74,-100,725,-89,-91,742,-64,-84,740,-47,-142,742,-62,-141,742,-30,-143,748,-79,-148,735,-98,-141,731,-81,-115,718,-98,-105,739,-38,-98,739,-49,-93,751,-23,-104,736,-78,-80,745,-26,-132,738,-60,-125,736,-44,-127,745,-34,
-153,749,-62,-153,747,-49,-153,736,-82,-132,719,-103,-118,763,-72,-17,837,-170,-131,787,67,-54,874,21,-208,832,-200,-52,800,10,-19,855,84,-179,885,-81,-220,881,-102,-217,781,90,-80,780,-104,-38,858,-143,-174,806,37,-30,754,-178,-15,863,57,-197,840,-195,-66,770,-46,-13,
845,105,-156,883,-37,-218,841,-183,-96,766,-201,-29,829,102,-125,786,-18,-14,871,-129,-197,818,18,-246,828,182,-176,814,186,-122,811,-60,-246,775,-136,72,767,-262,39,835,143,-218,833,115,-230,782,-329,14,794,-354,-35,788,-326,-106,785,-262,-129,771,-39,83,773,36,86,785,
-225,-160,794,152,19,783,126,49,829,77,-244,802,166,-21,809,173,-60,796,-352,-71,799,-129,-216,775,92,72,792,-174,-191,764,19,-250,766,168,-181,753,-57,-247,760,-124,100,771,118,-232,746,-326,30,736,-315,-86,771,78,115,782,213,22,770,215,-73,736,-130,-220,761,189,
-128,753,-259,66,767,144,-212,751,-356,-14,732,-263,-117,764,-17,113,730,-231,-166,778,185,62,768,78,-241,779,222,-23,744,-342,-52,776,144,94,732,-181,-193,323,121,932,363,115,924,456,84,856,453,89,865,447,94,875,427,100,892,398,106,909,283,118,929,207,68,886,
217,63,879,228,59,881,214,81,894,218,86,904,207,75,890,439,68,865,253,48,894,287,41,908,226,93,910,324,37,905,245,104,921,366,38,906,400,48,889,422,59,877,453,74,855,457,78,851,458,81,851,236,53,885,447,72,860,
],
];
