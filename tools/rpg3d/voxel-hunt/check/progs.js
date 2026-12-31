// 놀이 도중에 새로 만들어지는 셰이더가 있는지: node progs.js
const fs=require('fs'),port=8300+process.pid%900,ff='/tmp/w/shot_pg'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
require(ff)('/rpg3d/voxel/hunt.html?still'+(process.argv[2]||''),async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:40000});
console.log(JSON.stringify(await p.evaluate(()=>{const D=DBG,R=D.R,o=[],n=()=>R.info.programs.length;const seen=new Set();const note=w=>{const k=R.info.programs.filter(p=>!seen.has(p.id));k.forEach(p=>seen.add(p.id));o.push(w+': '+n()+(k.length?' +'+k.map(p=>p.name||p.type||'?').join(','):''))};
note('처음');D.draw(.01);note('첫 화면');D.start();for(let i=0;i<150;i++){D.mute=i%30!==0;D.step(1/60);D.draw(1/60)}D.mute=false;D.draw(.001);note('등 뒤로');
const run=(k,e=30)=>{for(let i=0;i<k;i++){D.mute=i%e!==0;D.step(1/60);D.draw(1/60)}D.mute=false;D.draw(.001)};const press=t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t).click();press('모두 부르기');run(400,60);note('에워싸임');
for(let s=0;s<4;s++){D.courage=100;D.skill(s);run(90,9);note('스킬'+s)}
run(300,30);note('더 놀기');press('밤');run(200,40);note('밤');return o}),null,1))},{width:480,height:270})
