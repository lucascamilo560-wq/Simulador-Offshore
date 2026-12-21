'use strict';
// Interior access regression: a player on foot must be able to leave every
// compartment and reach the others (engine room, accommodation, bridge,
// galley, laundry, cabins, open deck) without snagging on door frames,
// handrails or furniture placed in the doorway lane.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('../core.js');
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const R=vm.runInContext('({ship,walkStep,walkDeckAt,walkCollision,walkLevels,roomDoors,changeDoor})',c);
R.ship();
const s=S.fresh();s.cargo=s.cargo.map(()=>0);
const L=R.walkLevels;

// One flood fill over the walkable grid from the accommodation entrance.
const cache=new Map();
function free(x,z,y){
 const k=Math.round(x*20)+','+Math.round(z*20)+','+Math.round(y*20);
 if(cache.has(k))return cache.get(k);
 const d=R.walkDeckAt(x,z,y);
 const v=d&&!R.walkCollision(d,x,z,s)?d.y:null;
 cache.set(k,v);return v;
}
const reached=[];
{
 const key=(x,z,y)=>Math.round(x*6.67)+','+Math.round(z*6.67)+','+Math.round(y*4);
 const start=[0,2.65,L[0]],q=[start],seen=new Set([key(...start)]);
 for(let head=0;head<q.length;head++){
  const [x,z,y]=q[head];reached.push([x,z,y]);
  for(const [dx,dz] of [[.15,0],[-.15,0],[0,.15],[0,-.15]]){
   const X=x+dx,Z=z+dz;if(X<-10||X>10||Z<-46||Z>34)continue;
   const Y=free(X,Z,y);if(Y===null)continue;
   const k=key(X,Z,Y);if(seen.has(k))continue;seen.add(k);q.push([X,Z,Y]);
  }
 }
}
const places={
 'praça de máquinas':[0,-1.55,L[-1]],'centro de controle':[-3.35,12.15,L[-1]],
 'quadro elétrico':[4.37,12.15,L[-1]],'bow thruster':[0,18.76,L[-1]],
 'praça de leme':[0,-42,L[-1]],'convés de cargas':[0,-10,L[0]],
 'corredor externo BB':[-7.85,15,L[0]],'corredor externo BE':[7.85,15,L[0]],
 'cozinha':[4.95,11.95,L[0]],'refeitório':[-5.96,8.12,L[0]],
 'academia':[-2.5,14.94,L[0]],'banheiro':[-2.5,19.92,L[0]],
 'sala de convivência':[4.6,16.33,L[0]],'lavanderia':[4.6,19.93,L[0]],
 'camarote tripulação BB':[-2.5,9.6,L[1]],'camarote tripulação BE':[4.6,9.6,L[1]],
 'camarote BB 3':[-5.62,20.33,L[1]],'proa':[0,26,L[1]],
 'camarote do comandante':[-3,10.3,L[2]],'banheiro do comandante':[-5.8,13.3,L[2]],
 'camarote oficial BB':[-3,17.6,L[2]],'camarote oficial BE':[4.6,10.1,L[2]],
 'enfermaria':[4.6,14.8,L[2]],'passadiço':[0,13.55,L[3]],
 'asa BE':[8.3,10.6,L[3]],'asa BB':[-8.3,15,L[3]],
};
for(const [name,[x,z,y]] of Object.entries(places))
 assert.ok(reached.some(([a,b,d])=>Math.hypot(a-x,b-z)<.35&&Math.abs(d-y)<.45),
  'sem rota caminhável até '+name);
console.log('PASS — rota a pé da entrada da casaria a todos os compartimentos principais');

// Every room door crosses both ways, off-centre included (human aim).
for(const d of R.roomDoors)for(const dir of [1,-1])for(const off of [-.45,-.3,0,.3,.45]){
 const p={x:d.x-dir*1.1*d.side,z:d.z+off,y:L[d.level],level:d.level,yaw:dir*d.side*Math.PI/2};
 for(let i=0;i<80;i++)R.walkStep(p,1,0,.05,s);
 assert.ok(dir*d.side*(p.x-d.x)>.5,'porta '+d.id+' bloqueada dir '+dir+' off '+off+' em '+p.x.toFixed(2)+','+p.z.toFixed(2));
}
console.log('PASS — todas as portas de compartimento atravessam nos dois sentidos');

// Stair flights: aft flights, internal trunk and escape flight, off-centre.
const flights=[
 [[3.85,2.2,L[0]],[6.7,L[1]]],[[5.17,6.7,L[1]],[2.0,L[2]]],[[6.49,2.0,L[2]],[6.7,L[3]]],
 [[1.78,8.0,L[-1]],[15.55,L[0]]],[[-2.15,.6,L[-1]],[6.97,L[0]]],
];
for(const [[x,z,y],[tz,ty]] of flights)for(const off of [-.45,0,.45]){
 const p={x:x+off,z,y,level:0,yaw:tz>z?0:Math.PI};
 for(let i=0;i<180;i++)R.walkStep(p,1,0,.05,s);
 assert.ok(Math.abs(p.y-ty)<.05&&(tz>z?p.z>tz-.6:p.z<tz+.6),
  'escada em x='+x+' off '+off+' travou em '+p.x.toFixed(2)+','+p.z.toFixed(2)+','+p.y.toFixed(2));
}
// Down the internal trunk, back into the engine room.
for(const off of [-.45,0,.45]){
 const p={x:1.78+off,z:15.55,y:L[0],level:0,yaw:Math.PI};
 for(let i=0;i<180;i++)R.walkStep(p,1,0,.05,s);
 assert.ok(Math.abs(p.y-L[-1])<.05&&p.z<8.4,'descida da escada interna off '+off+' travou em '+p.z.toFixed(2));
}
console.log('PASS — escadarias de ré, interna e de fuga sobem e descem fora do centro');

// Corridors run fore-aft on both sides of the internal stair trunk.
for(const level of [0,1,2])for(const x of [-.5,0,1,3]){
 const p={x,z:8.0,y:L[level],level,yaw:0};
 for(let i=0;i<200;i++)R.walkStep(p,1,0,.05,s);
 assert.ok(p.z>21&&Math.abs(p.y-L[level])<.05,'corredor deck '+level+' x='+x+' travou em z='+p.z.toFixed(2));
}
console.log('PASS — corredores longitudinais livres nos decks 0, 1 e 2');

// Bridge wing doors on both sides.
for(const side of [-1,1]){
 const p={x:side*8.3,z:10.55,y:L[3],level:3,yaw:-side*Math.PI/2};
 for(let i=0;i<120;i++)R.walkStep(p,1,0,.05,s);
 assert.ok(side*p.x<6.2,'porta do passadiço '+(side<0?'BB':'BE')+' bloqueada em x='+p.x.toFixed(2));
}
console.log('PASS — portas do passadiço a BB e a BE');

// Legitimate walls and shut doors still block.
{
 const d=R.roomDoors[0]; // partition away from the doorway
 const p={x:d.x-1.1*d.side,z:d.z+2.2,y:L[d.level],level:d.level,yaw:d.side*Math.PI/2};
 for(let i=0;i<80;i++)R.walkStep(p,1,0,.05,s);
 assert.ok(d.side*(p.x-d.x)<0,'parede do compartimento deixou de bloquear');
 const shut=S.fresh();shut.cargo=shut.cargo.map(()=>0);
 assert.ok(R.changeDoor(shut,{level:d.level,x:d.x-1.1*d.side,z:d.z}));
 const q={x:d.x-1.1*d.side,z:d.z,y:L[d.level],level:d.level,yaw:d.side*Math.PI/2};
 for(let i=0;i<80;i++)R.walkStep(q,1,0,.05,shut);
 assert.ok(d.side*(q.x-d.x)<0,'porta fechada deixou de bloquear');
}
console.log('PASS — paredes e portas fechadas continuam bloqueando');
