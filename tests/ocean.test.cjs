// Reproduce a mobile WebGL implementation that validates every enabled array on draw.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({console,devicePixelRatio:2});
for(const name of ['acu-map','macae-map','anp-units','core','render'])
 vm.runInContext(fs.readFileSync(name+'.js','utf8'),c,{filename:name+'.js'});
const {S,Render,externalCamera,deckCamera}=vm.runInContext('({S:Offshore,Render,externalCamera,deckCamera})',c);
const enabled=new Set(),attributes=new Map();
let bound,program,frames=0,backgrounds=0,buffers=0;
const gl={
 TEXTURE0:100,TEXTURE1:101,NO_ERROR:0,getError:()=>0,
 getShaderPrecisionFormat:()=>({precision:23}),
 createShader:()=>({}),getShaderParameter:()=>true,getProgramParameter:()=>true,
 createProgram:()=>({locations:{aP:2,aN:0,aC:1}}),
 bindAttribLocation(p,i,name){p.locations[name]=i},
 useProgram(p){program=p},
 getAttribLocation:(p,n)=>p.locations[n],
 createBuffer(){buffers++;return {}},
 bindBuffer(_,b){bound=b},
 bufferData(_,data){bound.bytes=data.byteLength},
 deleteBuffer(b){
  b.deleted=true;
  if(bound===b)bound=null;
 },
 enableVertexAttribArray(i){enabled.add(i)},
 disableVertexAttribArray(i){enabled.delete(i)},
 vertexAttribPointer(i,size,type,normalized,stride,offset){
  attributes.set(i,{buffer:bound,size:size*4,stride:stride||size*4,offset});
 },
 drawArrays(_,first,count){
  const ocean=program===r.w;
  if(ocean)backgrounds++;
  for(const i of enabled){
   const {buffer,size,stride,offset}=attributes.get(i);
   assert.ok(buffer&&!buffer.deleted,'frame '+frames+' '+(ocean?'ocean':'mesh')+' attribute '+i+' references a deleted buffer');
   assert.ok(!count||offset+stride*(first+count-1)+size<=buffer.bytes);
  }
  if(ocean){
   assert.equal(count,6);
   assert.deepEqual([...enabled],[program.locations.aP]);
   assert.equal(attributes.get(program.locations.aP).buffer,r.wbuf);
  }
 }
};
for(const method of ['activeTexture','createTexture','bindTexture','texImage2D','texParameteri','generateMipmap','texSubImage2D','getUniformLocation','uniform1i','uniform1f','uniform3fv','uniformMatrix4fv','viewport','enable','disable','clear','clearColor','depthMask','blendColor','blendFunc','shaderSource','compileShader','attachShader','linkProgram'])
 gl[method]=()=>{};
const canvas={clientWidth:390,clientHeight:844,getContext:()=>gl},r=new Render(canvas);
const s={...S.fresh(),x:S.unitCenter('a').x-1800,z:S.unitCenter('a').z,h:0,stage:13,u:4.9,seconds:11.1*3600,sky:'temporal'};
s.stowage=S.generateService('full',()=>.14).stowage;
s.cargo.fill(0);S.setThrottle(s,65);
const start=s.z;
function draw(cam=0){
 frames++;
 const {eye,look}=cam===2?deckCamera(s,Math.PI,-.15):externalCamera(s,0,.14,98,canvas.clientWidth/canvas.clientHeight);
 r.frame(s,eye,look,frames/5,null,cam);
 assert.equal(backgrounds,frames);
}
draw();
const warm=buffers;
for(let i=0;i<125;i++){S.step(s,.2);draw()}
assert.equal(buffers,warm,'temporary geometry should reuse the stream buffer');
assert.ok(s.z-start>112);
for(const sky of ['calmo','chuva','variavel','temporal']){
 s.sky=sky;
 [canvas.clientWidth,canvas.clientHeight]=[canvas.clientHeight,canvas.clientWidth];
 for(const cam of [2,0,1,6,0])draw(cam);
}
// A changed manifest replaces the lashing buffer while the ship is underway.
s.stowage.pop();draw();draw();
const trip=S.newVoyage({},()=>.2);
for(const index of [0,1,2,5,6]){
 trip.voyage.index=index;trip.moored=index>=5;
 if(trip.moored){Object.assign(trip,S.ports.port);trip.h=S.dockHeading}
 const anim=S.pendingLift(trip).anim;
 assert.ok(anim);anim.start=40+index*24;
 for(const elapsed of [1,12,21]){
  const {eye,look}=externalCamera(trip,1,.35,86,1);
  r.frame(trip,eye,look,anim.start+elapsed,anim,0);
  assert.equal(backgrounds,++frames);
 }
}
r.frame(s,[s.x,.33,s.z-2],[s.x,0,s.z-9],190,null,10);assert.equal(backgrounds,++frames);
const interior=buffers;s.shutDoors={0:true};
r.frame(s,[s.x,.33,s.z-2],[s.x,0,s.z],191,null,10);assert.equal(backgrounds,++frames);
assert.equal(buffers,interior);assert.ok(r.machinery&&r.door);
r.frame(s,[s.x+3,-4,s.z-56],[s.x,-3,s.z-46],192,null,11);assert.equal(backgrounds,++frames);assert.ok(r.gear);
const night={...S.fresh(),x:-77311,z:-57467,h:1.02,seconds:15*3600,sky:'calmo'};
r.frame(night,[night.x+68,19,night.z-37],[night.x,4,night.z],193,null,0);assert.equal(backgrounds,++frames);
r.frame(night,[night.x+3,-3,night.z-56],[night.x,-3,night.z-46],194,null,11);assert.equal(backgrounds,++frames);
gl.getError=()=>0x502;
assert.throws(()=>r.frame(s,[s.x,18,s.z-90],[s.x,4,s.z],220,null,0),/WebGL/);
console.log('PASS — '+backgrounds+' frames, '+Math.round(s.z-start)+' m, 4 weather modes, deck and external cameras, '+buffers+' buffers allocated');
