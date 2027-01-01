// 스킬트리 창에서 마디에 커서를 올려 풀이를 본다: node hov.js 이름 마디,마디 'js' [가로 세로] [dpr]
const fs=require('fs'),port=8300+process.pid%1500,ff='/tmp/w/shot_h'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,name,ids,js='',w=1463,h=823,dpr=1]=process.argv;
require(ff)(`/rpg3d/voxel/field.html?still`,async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:90000});
await p.evaluate(async js=>{const D=DBG,L=D.L,UI=D.UI;UI.open('tree');await new (Object.getPrototypeOf(async()=>{}).constructor)('D','L','UI',js)(D,L,UI)},js);await p.waitForTimeout(700);
let i=0;for(const id of ids.split(',').filter(Boolean)){const b=await p.locator(`[data-at="nd:${id}"]`).boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(200);console.log(id,JSON.stringify(await p.evaluate(()=>document.querySelector('#about').innerText)));await p.screenshot({path:`/tmp/w/${name}${i++}.png`})}
},{width:+w,height:+h},{deviceScaleFactor:+dpr});
