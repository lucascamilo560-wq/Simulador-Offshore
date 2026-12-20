'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),S=require('../core.js');
const ctx=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),ctx);
const R=vm.runInContext('({containerColor,staging,stowageGeo,voyageCargo})',ctx);
function visible(g){
 assert.ok(g.d.length>=27);
 assert.ok(g.d.every(Number.isFinite));
}
for(const id of ['I1','1-I1','13-B10','B4','unmarked',null]){
 const item=S.packStowage([],'container','g','ida',id);
 visible(R.voyageCargo(item));
 visible(R.stowageGeo({stowage:[item]},null));
}
assert.equal(R.containerColor('1-I1'),R.containerColor('I1'));
assert.equal(R.containerColor('13-B10'),R.containerColor('B10'));
// OS 1, P-08. Exercise all three positions of a real rotation container:
// waiting on the pier, on the hook, then on deck through the next lift and reload.
let s=S.newRotation({role:11,sky:'manual',windKnots:26},()=>.43);
Object.assign(s,S.berthTarget('norte1','BE'),{berthId:'norte1',berthSide:'BE',moored:true,anchor:'pronto',mooringLines:[true,true,true,true]});
s.rotation.from='norte1';
Object.assign(s.voyage,{unit:'g',index:6,handled:0});
s.stowage=[];
const item=s.voyage.out[0];
assert.equal(item.type,'container');assert.equal(item.id,'1-I1');
const cache={};
let draws=0;
R.staging(cache,s,null,g=>{draws++;visible(g)});
assert.equal(draws,1);
for(let i=0;i<2;i++){
 const {anim}=S.pendingLift(s);
 visible(R.voyageCargo(anim.item));
 R.staging(cache,s,anim,visible);
 if(i)visible(R.stowageGeo(s,anim));
 assert.ok(S.completeLift(s,anim).ok);
 assert.ok(!S.completeLift(s,anim).ok);
 s=S.migrate(JSON.parse(JSON.stringify(s)));
 visible(R.stowageGeo(s,null));
 assert.equal(s.stowage.length,i+1);
 assert.ok(s.moored&&!s.balance?.loss&&!s.rescue);
}
console.log('PASS — OS 1 containers on the pier, on the hook, stowed and restored');
