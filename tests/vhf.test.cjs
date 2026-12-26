'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
const {clips,radioPlayer,preferences}=vm.runInNewContext(
 read('vhf.js')+'\n'+read('sound.js').replace('return {preferences,listener','return {radioPlayer,preferences,listener')+
 '\n({clips:VhfAudio,radioPlayer:ShipSound.radioPlayer,preferences:ShipSound.preferences})',{atob});
assert.equal(preferences({voices:-50}).voices,0);
assert.equal(preferences({voices:135}).voices,100);
assert.ok(preferences({master:65}).voices>0);
assert.equal(Object.keys(clips).length,132);
assert.equal(new Set(Object.values(clips).map(c=>c.role)).size,8);
for(const c of Object.values(clips)){
 assert.ok(c.text.length>5);
 const bytes=Buffer.from(c.audio,'base64');
 assert.ok(bytes.length>4000);assert.equal(bytes.subarray(0,3).toString(),'ID3');
}
const choose=vm.runInNewContext(read('game.js').match(/function clearanceVoice\([\s\S]*?\n}/)[0]+'\nclearanceVoice');
for(const side of ['BB','BE'])for(const crane of ['vante','ré']){
 const clip=clips[choose(null,{side,crane})];
 assert.ok(clip.text.includes(side==='BB'?'bombordo':'boreste'));
 assert.ok(clip.text.includes('de '+crane));
}
assert.match(clips[choose({station:'Macaé · Imbetiba'})].text,/Imbetiba/);
assert.match(clips[choose({station:'Açu VTS'})].text,/Açu/);
const track=[],events=[],ambient={gain:{setTargetAtTime(v){track.push(v)}}};
const started=[];
const ctx={
 currentTime:1,
 createGain(){return {gain:{setTargetAtTime(){}},connect(){}}},
 createBufferSource(){return {
  connect(){},disconnect(){},start(t){this.t=t;started.push(this)},stop(){this.stopped=true}
 }},
 async decodeAudioData(){return {duration:2}}
};
(async()=>{
 const radio=radioPlayer(ctx,{},ambient);
 const notify=id=>events.push(id);
 assert.equal(await radio.speak(['demo'],0,notify),false);
 const old=radio.speak(['drift','standby'],80,notify);
 radio.stop();
 assert.equal(await old,false);assert.equal(started.length,0);
 assert.ok(await radio.speak(['demo','copy'],85,notify));
 assert.equal(started.length,2);
 assert.ok(started[1].t>started[0].t+2);
 assert.ok(track.at(-1)<1);
 started[0].onended();
 started[1].onended();
 assert.deepEqual(events,['demo','copy',null]);assert.equal(track.at(-1),1);
 await radio.speak(['report','unitCheck'],90,notify);
 await radio.speak(['recall'],90,notify);
 assert.ok(started[2].stopped&&started[3].stopped);
 assert.equal(events.at(-1),'recall');
 radio.stop();assert.equal(track.at(-1),1);
 assert.equal(await radio.speak(['missing'],90,notify),false);
 assert.equal(track.at(-1),1);
 console.log('PASS — vozes VHF, autorização, volume, respostas, prioridade e cancelamento');
})().catch(e=>{console.error(e);process.exitCode=1});
