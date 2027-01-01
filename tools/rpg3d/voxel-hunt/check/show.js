// 보여 드릴 그림: node show.js village|field 이름 'js' 배율 [&쿼리]. 진짜 화면 배율로 찍어 글자가 또렷하다. js 안에서 D, L, UI, run(초)
const fs=require('fs'),port=8300+process.pid%1500,ff='/tmp/w/shot_s'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,page,name,js,dpr='2',q='']=process.argv;
require(ff)(`/rpg3d/voxel/${page}.html?still${q}`,async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:90000});await p.waitForTimeout(3200);
await p.evaluate(async js=>{const D=DBG,L=D.L,UI=D.UI,run=(s,f)=>{D.mute=true;for(let i=0;i<s*60;i++){D.step(1/60);D.draw(1/60);f&&f(i)}D.mute=false};await new (Object.getPrototypeOf(async()=>{}).constructor)('D','L','UI','run',js)(D,L,UI,run);D.draw(.001);D.draw(.001)},js);await p.waitForTimeout(700);await p.screenshot({path:`/tmp/w/${name}.png`,timeout:60000});console.log(name,'ok')},{width:1463,height:823},{dpr:+dpr});
