// 진짜로 돌아가는 화면에서 진짜 마우스와 글자판으로 퀘스트 받기: node livq.js
const fs=require('fs'),port=8300+process.pid%900,ff='/tmp/w/shot_l'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
let bad=0;const ok=(w,v,f=x=>!!x)=>{const y=f(v);if(!y)bad++;console.log(y?'  ':'틀림',w,JSON.stringify(v))};
require(ff)('/rpg3d/voxel/village.html?still',async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:90000});
const ev=(f,a)=>p.evaluate(f,a),until=async(f,ms=30000)=>{const T=Date.now();f=typeof f==='string'?f:'('+f+')()';while(Date.now()-T<ms){if(await ev(f=>{for(let i=0;i<20;i++)DBG.step(1/60);return !!eval(f)},f))return true;await p.waitForTimeout(40)}return false};/* 그래픽카드가 없어 느리므로 기다리는 동안 걸음을 더 밟는다 */
await p.mouse.click(300,220);ok('시작',await until('document.body.classList.contains("begun")'));await p.waitForTimeout(1500);
ok('하는 일',await ev(()=>document.querySelector('#guide').innerText.replace(/\n+/g,' ')),v=>/끊어진 금줄/.test(v));
await p.click('#guide [data-lead=m1]');ok('촌장에게 가서 말 걸기',await until('DBG.roll.talking'));
let n=0;while(n++<14&&await ev(()=>DBG.roll.talking&&!DBG.roll.offering)){await p.keyboard.press(n%2?'Space':'Enter');await p.waitForTimeout(160)}ok('맡을 것이 보임',await ev(()=>[DBG.roll.offering,document.querySelector('#say h5')?.innerText]),v=>v[0]&&v[1]==='끊어진 금줄');
await p.keyboard.press('Space');await p.waitForTimeout(700);ok('스페이스로 받음',await ev(()=>[DBG.Task.state('m1'),DBG.roll.talking]),v=>v[0]==='on'&&!v[1]);
await p.keyboard.press('KeyJ');await p.waitForTimeout(400);ok('J 로 퀘스트 창',await ev(()=>DBG.UI.list),v=>v.join()==='quest');
await p.click('.w-quest [data-lead=wash]');ok('창에서 부탁을 누르면 창이 닫히고 달려감',await until('DBG.roll.talking',60000));ok('빨래하는 이',await ev(()=>document.querySelector('#say').innerText.split('\n')[0]),v=>v==='빨래하는 이');
await p.mouse.click(5,300);await p.waitForTimeout(600);await p.keyboard.press('Escape');await p.waitForTimeout(500);
await p.keyboard.press('KeyJ');await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(300);ok('Esc 로 닫힘',await ev(()=>DBG.UI.list),v=>!v.length);
await p.keyboard.press('KeyJ');await p.waitForTimeout(300);await p.click('.w-quest [data-skip=m1]');await p.waitForTimeout(900);ok('건너뛰기',await ev(()=>DBG.Task.state('m1')),v=>v==='done');await p.keyboard.press('Escape');
ok('다음 이야기',await until(()=>/먼지 대왕/.test(document.querySelector('#guide').innerText),8000));
console.log(bad?'틀림 '+bad:'모두 맞음');},{width:900,height:560});
