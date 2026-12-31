// node real.js 이름 쿼리 "프레임,프레임,..." : 큰 창(1920x945)에서 처음부터 노는 장면을 그 프레임마다 한 장씩
const fs=require('fs'),port=8300+process.pid%900,ff='/tmp/w/shot_r'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,out,q='',at='1,150,240,330']=process.argv,L=at.split(',').map(Number);
require(ff)('/rpg3d/voxel/hunt.html?still'+q,async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:25000});
await p.evaluate(()=>{const D=DBG;window.F=0;window.go=n=>{D.mute=true;for(let i=0;i<n;i++){F++;const me=D.me,near=D.foes.filter(f=>f.hp>0&&f.state!=='gone').sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0],d=near?Math.hypot(near.x-me.x,near.z-me.z):99;
if(F===40)D.start();if(F>150){const want=Math.atan2(-(near.x-me.x),-(near.z-me.z));let w=want-D.view.ta;w=Math.atan2(Math.sin(w),Math.cos(w));D.view.ta+=w*.05;const run=d>2.2&&!D.target;D.keys.w=D.keys.KeyW=run;if(d<3.2&&!D.target&&F%7===0)D.target=near;if(F===420||F===620)D.skill(0);if(F===500)D.skill(1);if(F===560)D.skill(2);if(F===680){D.courage=100;D.skill(3)}}
D.step(1/60);D.draw(1/60)}D.mute=false;D.draw(.0001);return [F,D.me.x.toFixed(1),D.me.z.toFixed(1),D.me.act&&D.me.act.move,D.hp,D.fell]}});
for(const [i,f] of L.entries()){const s=await p.evaluate(n=>go(n),f-(i?L[i-1]:0));await p.screenshot({path:'/tmp/w/'+out+i+'.png'});console.log(s.join(' '))}},{width:1920,height:945})
