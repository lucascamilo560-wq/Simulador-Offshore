'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('../core');
const read=f=>fs.readFileSync(f,'utf8');
const render=vm.createContext({Offshore:S});
vm.runInContext(read('render.js'),render);
const R=vm.runInContext('({crewCycle,holdDeck,standDown,deckTracks})',render);
const fresh=()=>({...S.fresh(),stage:2,sky:'calmo',windKnots:5});
const atSlip=q=>({...fresh(),x:q.x,z:q.z,h:q.h,slipId:q.id,stage:13});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const posts=s=>S.crewRoutine(s).filter(m=>m.station==='approach');
for(const q of S.slips.filter(q=>!q.occupied)){
 const s=atSlip(q);
 assert.deepEqual(posts(s).map(m=>m.place),['Popa BB','Popa BE']);
 const crew=R.crewCycle(0,s);
 for(const [i,sign] of [[0,-1],[1,1]]){
  assert.ok(crew[i][0]*sign>7.6&&crew[i][1]<-46);
  close(crew[i][6],3.32);
  const same=R.crewCycle(3,s)[i];
  close(same[0],crew[i][0]);close(same[1],crew[i][1]);
 }
 const r=S.approachReports(s);
 close(r[0].end,3.77);close(r[1].end,3.77);
 close(r[q.side==='BB'?0:1].gap,.345);
 close(r[q.side==='BB'?1:0].gap,5.385);
 const a=.022,[bb,be]=S.approachReports({...s,h:q.h+a});
 close(bb.end-be.end,15.7*Math.sin(a));
 assert.notEqual(bb.gap,r[0].gap);
 const outside=S.approachReports({...s,...S.slipStart(q.id)});
 assert.ok(outside.every(p=>p.gap===null&&p.end>90));
 for(const mod of [{moored:true},{mooringOp:{mode:'tie'}},{anchor:'fundeado'},{sky:'temporal'},{liftActive:true},{rescue:{}},{balance:{loss:true}}]){
  assert.equal(S.approachReports({...s,...mod}).length,0);
 }
}
console.log('PASS — duas alhetas, cinco slips, entrada oblíqua e interrupções');
for(const side of ['BB','BE']){
 const s={...fresh(),...S.berthTarget('bport',side),berthId:'bport',berthSide:side,practiceNeighbours:true};
 assert.deepEqual(posts(s).map(m=>m.place),['Proa '+side,'Popa '+side]);
 const pair=R.crewCycle(1,s);
 assert.ok(pair[0][1]>30&&pair[0][6]>5.7&&pair[1][1]<-46);
 const [fore,aft]=S.approachReports(s);
 close(fore.gap,.08);close(aft.gap,.08);
 close(fore.contact.gap,3.64);close(aft.contact.gap,3.63);
 assert.equal(fore.contact.id,side==='BB'?'PSV Norte':'PSV Sul');
 const boat=(id,x,z)=>({id,x:s.x+x*Math.cos(s.h)+z*Math.sin(s.h),z:s.z-x*Math.sin(s.h)+z*Math.cos(s.h),h:s.h});
 const contacts=[boat('fora',30,83),boat('longe',0,120),boat('perto',0,87),boat('través',27,0)];
 const [f,a]=S.approachReports(s,S.approachWatch(s),contacts);
 close(f.contact.gap,18);assert.equal(f.contact.id,'perto');assert.equal(a.contact,null);
 const off=S.approachReports({...s,h:s.h+.03});
 assert.ok(Math.abs(off[0].gap-off[1].gap)>.4);
 S.step(s,.1);assert.equal(s.damage,0);
}
console.log('PASS — inversão do bordo, distâncias entre cascos, sem contato fictício');
{
 const s={...fresh(),...S.portEntry};
 assert.ok(posts(s).every(m=>m.bow));assert.equal(posts(s).length,2);
 R.crewCycle(0,s);
 Object.assign(s,atSlip(S.slipById(2)));
 let last;
 for(let i=1;i<=1400;i++){
  const pair=R.crewCycle(i/10,s);
  if(last)for(let j=0;j<2;j++){
   const delta=Math.hypot(...[0,1,6].map(k=>pair[j][k]-last[j][k]));
   assert.ok(delta<.2);
  }
  last=pair;
 }
 assert.ok(last.every(r=>r[1]<-46));
 s.seconds=7*3600;
 assert.deepEqual(posts(s).map(m=>m.id),[6,7]);
 Object.assign(s,{moored:true,stage:4});
 R.holdDeck(s,6,-3,-33,0,0,140);
 R.deckTracks.get(s).get(6).rigger=true;
 R.standDown(s);assert.equal(R.crewCycle(140.1,s).length,1);
 for(let i=2;i<=600;i++)R.crewCycle(140+i*.1,s);
 assert.equal(R.crewCycle(201,s).length,0);
}
console.log('PASS — barra, escada, troca de quarto e retorno da carga');
{
 const game=read('game.js'),calls=[];
 const c=vm.createContext({performance:{now:()=>c.now},now:1,document:{},radioSpeaking:false,
  audioCtx:{state:'running'},soundPrefs:{master:70,voices:60},$:()=>({}),
  window:{SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
   speechSynthesis:{getVoices:()=>[{lang:'pt-BR',localService:true}],speak:u=>calls.push(u.text),cancel(){}}}});
 vm.runInContext(game.slice(game.indexOf('let deckSpeech='),game.indexOf('function approachHUD')),c);
 assert.equal(c.estimateGap(3.12),3);assert.equal(c.estimateGap(2.98),3);
 assert.equal(c.estimateGap(3.55,3),3);assert.equal(c.estimateGap(3.72,3),4);
 assert.equal(c.spokenGap(c.estimateGap(.05)),'quase encostando');
 assert.equal(c.spokenGap(c.estimateGap(.52)),'meio metro');
 const rows=[{place:'Popa BB',gap:3,end:7},{place:'Popa BE',gap:1,end:7}];
 for(let i=0;i<4;i++){c.voiceReports(rows);c.now+=5000}
 assert.deepEqual(calls,['Popa bombordo. lateral uns 3 metros. fim do slip, uns 7 metros.','Popa boreste. lateral cerca de um metro. fim do slip, uns 7 metros.']);
 c.radioSpeaking=true;c.voiceReports([{...rows[0],gap:1},rows[1]]);assert.equal(calls.length,2);
}
console.log('PASS — estimativas de bordo, oscilação, alternância e prioridade VHF');
