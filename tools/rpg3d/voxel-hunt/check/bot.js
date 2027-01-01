// 들판에서 저절로 싸워 보기(살림까지). node bot.js hunt|boss|dodge 씨앗 초 [시작 레벨] : 1분에 몇 마리, 경험치, 엽전, 떨어진 것, 쓰러진 수
const fs=require('fs'),port=8300+process.pid%1500,ff='/tmp/w/shot_t'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,how,seed,sec,lv]=process.argv;
require(ff)('/rpg3d/voxel/field.html?still',async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:60000});
console.log(how,seed,JSON.stringify(await p.evaluate(([how,seed,sec,lv])=>{const D=DBG,W=D.W,m=D.me,L=D.L,P=L.P;let s=seed;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;D.mute=true;D.start();
/* 레벨을 올려 놓고 시작하면 점수는 힘과 체력에 나누어 준다 */
while(P.lv<lv)L.gainExp(needExp(P.lv)-P.exp);while(P.pts>0)L.raise(P.pts%2?'str':'con');P.hp=L.maxHP();const c0=P.coins,inv0=JSON.stringify(P.inv),got={};const give=L.give;for(let i=0;i<60;i++)D.step(1/60);
const out={lv0:P.lv,hp0:P.hp,potions:0,modes:{},bossDead:null,hurt:0,gone:0,lvAt:[]};let was=D.hp,down=0,last='',t=0,lvl=P.lv;const b=D.boss;if(how!=='hunt'){const q=W.near({x:2,z:-31});m.x=q.x;m.z=q.z}
for(let i=0;i<sec*60;i++){t=i/60;D.step(1/60);if(D.hp<was)out.hurt+=was-D.hp;was=D.hp;if(P.lv!==lvl){lvl=P.lv;out.lvAt.push([lvl,+t.toFixed(0)]);while(P.pts>0)L.raise(P.pts%2?'str':'con')}if(D.gone){out.gone=+t.toFixed(1);break}if((b.mode||'')!==last){last=b.mode||'';out.modes[last]=(out.modes[last]||0)+1}
if(b.state==='gone'&&out.bossDead===null){out.bossDead=+t.toFixed(1)}if(out.bossDead!==null&&how!=='hunt'&&t>out.bossDead+4)break;
if(m.down)continue;if(D.hp<D.full()*.4&&i%40===0&&D.potions>0){D.drink();out.potions++}
if(how==='hunt'){if(!D.target||D.target.state!=='on'){const f=D.foes.filter(f=>f.state==='on'&&f!==b).sort((x,y)=>D.close(x)-D.close(y))[0];D.target=f}}
else{const red=b.mode==='wind'&&Math.hypot(m.x-b.x,m.z-b.z)<3.6,gold=(b.mode==='crouch'||b.mode==='air')&&Math.hypot(m.x-b.tx,m.z-b.tz)<2.4;if(how==='dodge'&&(red||gold)){const cx=red?b.x:b.tx,cz=red?b.z:b.tz,a=Math.atan2(m.x-cx,m.z-cz)+(gold?.6:0);if(i%6===0){D.target=null;D.rally({x:cx+Math.sin(a)*4.6,z:cz+Math.cos(a)*4.6})}}else if(!D.target||D.target.state!=='on'){const g=D.foes.filter(f=>f.guest&&f.state==='on'&&D.close(f)<3)[0];D.goal.on=false;D.target=g||(b.state==='on'?b:null)}}}
Object.assign(out,{fell:D.fell,kills:P.kills,lv:P.lv,exp:P.exp,coins:P.coins-c0,inv:P.inv.map(x=>(x.i||x.k)+(x.n>1?'x'+x.n:'')).join(' '),hp:D.hp,max:L.maxHP(),boss:b.hp,t:+t.toFixed(1),left:D.loot.list.length,bounty:P.bounty&&P.bounty.done});return out},[how,+seed||7,+sec||60,+lv||1])))},{width:400,height:220})
