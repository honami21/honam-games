// 여는 데 걸리는 시간
const fs=require('fs'),port=8300+process.pid%900,ff='/tmp/w/shot_ld'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
require(ff)('/rpg3d/voxel/hunt.html?still',async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:40000});
console.log(JSON.stringify(await p.evaluate(()=>({now:Math.round(performance.now()),res:performance.getEntriesByType('resource').map(r=>r.name.split('/').pop().slice(0,24)+' '+Math.round(r.startTime)+'-'+Math.round(r.responseEnd)+' '+Math.round(r.transferSize/1000)+'k'),long:performance.getEntriesByType('longtask').length}))))},{width:1280,height:640})
