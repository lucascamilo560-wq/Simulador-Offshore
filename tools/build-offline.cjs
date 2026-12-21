'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const index=read('index.html'),sw=read('sw.js');
let count=0;
const html=index.replace('<link rel="manifest" href="manifest.webmanifest">','')
 .replace(/<script src="([a-z-]+\.js)(\?v=\d+)"><\/script>/g,(_,file,revision)=>{
  if(!sw.includes("'"+file+revision+"'"))throw Error('Not cached: '+file);
  const code=read(file);new vm.Script(code,{filename:file});
  count++;return '<script>\n'+code.replace(/<\/script/ig,'<\\/script')+'\n</script>';
 });
if(count!==9||html.includes('<script src='))throw Error('Invalid offline bundle');
fs.writeFileSync(path.join(root,'offshore-offline.html'),html);
console.log('Offline · '+count+' scripts · '+Buffer.byteLength(html)+' bytes');
