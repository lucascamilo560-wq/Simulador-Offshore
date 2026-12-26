'use strict';
const S=require('../core'),assert=require('node:assert/strict');
function tick(s,n){for(let i=0;i<n*2;i++)S.step(s,.5)}
function installed(s){
 if(s.boom?.phase==='deploy')tick(s,S.boomDuration);
}
function clear(s){
 installed(s);
 for(const [phase,seconds] of [['secured',S.boomDuration],['stopped',7],['running',10]]){
  assert.equal(S.portTask(s)?.phase,phase);
  const a=S.portCommand(s);assert.ok(a.ok,a.msg);
  tick(s,seconds);
  if(s.boom.phase==='yard')return;
 }
 assert.equal(s.boom.phase,'cleared');
}
module.exports={installed,clear,tick};
