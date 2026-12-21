'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('../core.js');
// Catalog + selection state
assert.deepEqual(Object.keys(S.vessels),['psv','ahts-starnav']);
let s=S.fresh();assert.equal(s.vessel,'psv');assert.equal(S.vesselOf(s).kind,'PSV');
assert.equal(S.selectVessel(s,'ahts-starnav'),true);
assert.equal(S.vesselOf(s).name,'AHTS 180 · Damen');
assert.equal(S.vesselOf(s).loa,75);assert.equal(S.vesselOf(s).beam,19); // Damen AHTS 180
assert.equal(S.selectVessel(s,'inexistente'),false);assert.equal(s.vessel,'ahts-starnav');
// Saved games: valid choice survives migrate, invalid falls back to PSV
assert.equal(S.migrate({...S.fresh(),vessel:'ahts-starnav'}).vessel,'ahts-starnav');
assert.equal(S.migrate({...S.fresh(),vessel:'lixo'}).vessel,'psv');
assert.equal(S.migrate({...S.fresh(),vessel:undefined}).vessel,'psv');
// New campaign voyage keeps the chosen vessel
assert.equal(S.newVoyage({vessel:'ahts-starnav'},()=>0).vessel,'ahts-starnav');
// Rendered models differ: AHTS is the red Damen AHTS 180 of Lucas's references
const c=vm.createContext({Offshore:S,console});
vm.runInContext(fs.readFileSync('render.js','utf8'),c);
const ship=vm.runInContext('ship',c);
const psv=ship('psv'),ahts=ship('ahts-starnav');
assert.ok(psv.d.every(Number.isFinite)&&ahts.d.every(Number.isFinite));
assert.ok(Math.abs(ahts.d.length-psv.d.length)>psv.d.length*.05,'modelos distintos, não repintura');
const hasColor=(g,hex)=>{const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 for(let i=0;i<g.d.length;i+=9)if(rgb.every((v,j)=>Math.abs(g.d[i+6+j]-v)<.01))return true;return false};
assert.ok(hasColor(ahts,'#d63a1c'),'vermelho Damen presente');
assert.ok(!hasColor(ahts,'#14263f'),'sem azul-marinho Starnav');
assert.ok(hasColor(ahts,'#711b10'),'fundo vermelho escuro');
assert.ok(hasColor(ahts,'#9c7c55'),'madeira no convés de ré');
// Open stern: no bulwark band across the AHTS transom (Lucas correction).
const sternBand=g=>{let n=0;for(let i=0;i<g.d.length;i+=27){
 const cx=(g.d[i]+g.d[i+9]+g.d[i+18])/3,cy=(g.d[i+1]+g.d[i+10]+g.d[i+19])/3,
       cz=(g.d[i+2]+g.d[i+11]+g.d[i+20])/3;
 const navy=[0xd6,0x3a,0x1c].map(v=>v/255),orange=[0xb8,0x4b,0x2a].map(v=>v/255);
 const isBand=[navy,orange].some(rgb=>rgb.every((v,j)=>Math.abs(g.d[i+6+j]-v)<.01));
 if(isBand&&cz<-50&&cy>3.3&&cy<4.4&&Math.abs(cx)<7)n++}return n};
assert.ok(sternBand(psv)>0,'PSV keeps its transom bulwark');
assert.equal(sternBand(ahts),0,'AHTS stern is open onto the roller');
// Silhueta própria (Lucas: não é cópia do PSV) — referência Damen AHTS 180.
const verts=g=>{const v=[];for(let i=0;i<g.d.length;i+=9)v.push([g.d[i],g.d[i+1],g.d[i+2],
 g.d[i+6],g.d[i+7],g.d[i+8]]);return v};
const Vp=verts(psv),Va=verts(ahts);
const maxX=(V,f)=>Math.max(...V.filter(f).map(v=>Math.abs(v[0])));
// Boca maior amidships (19,0 m) que a do PSV (18,29 m).
assert.ok(maxX(Va,v=>v[2]>-20&&v[2]<0&&v[1]<3)>9.45,'AHTS boca 19 m');
assert.ok(maxX(Vp,v=>v[2]>-20&&v[2]<0&&v[1]<3)<9.3,'PSV mais estreito');
// Convés de ré baixo do AHTS (~2,5 m) vs convés de cargas do PSV (~3,25 m).
const deckY=(V,hex)=>{const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const ys=V.filter(v=>rgb.every((c,j)=>Math.abs(v[3+j]-c)<.01)&&v[2]<-25&&v[2]>-45).map(v=>v[1]);
 return Math.max(...ys)};
assert.ok(deckY(Va,'#3f4448')<2.75,'faixa central escura baixa');
assert.ok(!hasColor(ahts,'#4d4840'),'sem baias do PSV');
// Proa alta: sheer do AHTS sobe acima de 6 m a vante.
assert.ok(Math.max(...Va.filter(v=>v[2]>30).map(v=>v[1]))>6.2,'proa alta');
// Passadiço branco baixo e largo, casario vermelho integrado, mastro em torre.
assert.ok(hasColor(ahts,'#e9eae6')&&hasColor(ahts,'#17242c'),'passadiço branco/vidro');
for(const s of[-1,1])assert.ok(Va.some(v=>Math.sign(v[0])===s&&Math.abs(v[0])>9.4&&
 v[1]>10.4&&v[1]<13&&v[2]>8&&v[2]<21),'asa do passadiço bordo '+s);
assert.ok(Va.reduce((m,v)=>v[2]>10&&v[2]<19?Math.max(m,v[1]):m,0)>19.5,'mastro-torre alto');
// Hélices em tubulão sob a popa e rolo preto central.
for(const s of[-1,1])assert.ok(Va.some(v=>Math.sign(v[0])===s&&Math.abs(v[0])>2.5&&
 Math.abs(v[0])<6.5&&v[1]<-3.5&&v[2]<-47),'tubulão bordo '+s);
assert.ok(hasColor(ahts,'#14171a'),'rolo preto/faixas');
console.log('PASS — seleção PSV/AHTS 180 Damen, migração, popa aberta e referência vermelha');
