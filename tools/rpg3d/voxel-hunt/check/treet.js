// 스킬트리 창을 진짜 마우스와 글쇠로 눌러 본다
const fs=require('fs'),port=8300+process.pid%1500,ff='/tmp/w/shot_t'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
require(ff)(`/rpg3d/voxel/field.html?still`,async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:90000});
const S=()=>p.evaluate(()=>{const L=DBG.L;return{tree:JSON.stringify(L.P.tree),left:L.left(),title:L.title(),main:L.main(),open:DBG.UI.list.join(),undo:document.querySelector('[data-tree=undo]')?.disabled,q:(document.querySelector('.art img').getAttribute('src')||'없음').split('/').pop(),nick:document.querySelector('.vital .nick').textContent}}),say=async n=>console.log(n,JSON.stringify(await S()));
const at=async id=>{const b=await p.locator(`[data-at="nd:${id}"]`).boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height*.55)};
await p.evaluate(()=>{DBG.L.P.tree={};delete DBG.L.P.main;DBG.L.tell.change()});await p.waitForTimeout(60);await say('빈 나무');
await p.keyboard.press('KeyK');await p.waitForTimeout(300);await say('K');
await at('quake.m');await p.mouse.down();await p.mouse.up();await p.waitForTimeout(80);await say('태산 한 번');
await p.mouse.down();await p.waitForTimeout(900);await p.mouse.up();await p.waitForTimeout(80);await say('태산 꾹');
await at('quake.1');await p.mouse.down();await p.waitForTimeout(1200);await p.mouse.up();await say('짓누르기 꾹');await at('quake.2');await p.mouse.down();await p.mouse.up();await p.waitForTimeout(60);await say('여진으로 옮김');
await at('quake.t');await p.mouse.down();await p.mouse.up();await p.waitForTimeout(60);await say('핵심(잠김)');
await at('gore.m');await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up();await p.waitForTimeout(60);await say('혈검');
const k=await p.locator('[data-wield=gore]').boundingBox();await p.mouse.click(k.x+k.width/2,k.y+k.height/2);await p.waitForTimeout(60);await say('Q 를 혈검으로');await p.mouse.move(700,60);await p.waitForTimeout(200);await p.screenshot({path:'/tmp/w/tt0.png'});
await p.click('[data-tree=undo]');await p.waitForTimeout(80);await say('되돌리기');await p.click('[data-fill=gust]');await p.waitForTimeout(80);await say('검풍 가득');await p.click('[data-fill=gust]');await p.waitForTimeout(80);await say('검풍 한 번 더');await p.click('[data-tree=prune]');await p.waitForTimeout(80);await say('모두 거두기');await p.click('[data-fill=dash]');await p.waitForTimeout(80);
await p.keyboard.press('KeyK');await p.waitForTimeout(400);await say('닫기');await p.screenshot({path:'/tmp/w/tt1.png'});
await p.keyboard.press('KeyK');await p.waitForTimeout(200);await p.mouse.click(20,400);await p.waitForTimeout(100);await say('바깥을 눌러 닫기');
await p.keyboard.press('KeyC');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/w/tt2.png'});
},{width:1463,height:823});
