// 휴대폰으로 스킬트리 창을 눌러 본다
const fs=require('fs'),port=8300+process.pid%1500,ff='/tmp/w/shot_u'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,w=390,h=844,name='tu']=process.argv;
require(ff)(`/rpg3d/voxel/field.html?still`,async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:90000});
const S=()=>p.evaluate(()=>{const L=DBG.L;return{tree:JSON.stringify(L.P.tree),left:L.left(),title:L.title(),main:L.main(),open:DBG.UI.list.join(),about:document.querySelector('#about').hidden?'':document.querySelector('#about').innerText}}),say=async n=>console.log(n,JSON.stringify(await S()));
const mid=async q=>{const b=await p.locator(q).boundingBox();return[b.x+b.width/2,b.y+b.height/2]},tap=async q=>{const[x,y]=await mid(q);await p.touchscreen.tap(x,y);await p.waitForTimeout(150)};
await p.evaluate(()=>{DBG.L.P.tree={};delete DBG.L.P.main;DBG.L.tell.change()});await p.waitForTimeout(60);await p.screenshot({path:`/tmp/w/${name}0.png`});
await tap('[data-open=tree]');await say('열기');await tap('[data-pick=gore]');await say('혈검 가지');for(let i=0;i<6;i++)await tap('[data-at="nd:gore.m"]');await say('여섯 번');await tap('[data-at="nd:gore.1"]');await say('터뜨리기');await p.screenshot({path:`/tmp/w/${name}1.png`});await tap('[data-at="nd:crit"]');await tap('[data-fill]');await say('가득');await tap('[data-pick=quake]');await tap('[data-at="nd:quake.m"]');await say('점수 없음');await p.waitForTimeout(600);await p.screenshot({path:`/tmp/w/${name}2.png`});await tap('[data-tree=prune]');await say('거두기');await tap('.w-tree .x');await say('닫기');
},{width:+w,height:+h},{hasTouch:true,isMobile:true,deviceScaleFactor:2});
