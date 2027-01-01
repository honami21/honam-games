// 들판에서 저절로 싸워 보기. node bot.js hunt|boss|dodge 씨앗 초
const port=8300+process.pid%900,ff='/tmp/w/shot_t'+port+'.js',fs=require('fs');fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,how,seed,sec]=process.argv;
require(ff)('/rpg3d/voxel/field.html?still',async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:60000});
console.log(how,seed,JSON.stringify(await p.evaluate(([how,seed,sec])=>{const D=DBG,W=D.W,m=D.me;let s=seed;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;D.mute=true;D.start();for(let i=0;i<60;i++)D.step(1/60);
const out={deaths:0,potions:0,fell:0,modes:{},bossDead:null,awake:null,hurt:0,log:[]};let was=D.hp,down=0,last='',t=0,kinds={};const b=D.boss;if(how!=='hunt'){const q=W.near({x:2,z:-31});m.x=q.x;m.z=q.z}
for(let i=0;i<sec*60;i++){t=i/60;D.step(1/60);if(D.hp<was)out.hurt+=was-D.hp;was=D.hp;if(m.down&&!down)out.deaths++;down=m.down;if((b.mode||'')!==last){last=b.mode||'';out.modes[last]=(out.modes[last]||0)+1}
if(out.awake===null&&b.mode!=='nap')out.awake=+t.toFixed(1);if(b.state==='gone'&&out.bossDead===null){out.bossDead=+t.toFixed(1);if(how!=='hunt')break}
if(m.down)continue;if(D.hp<35&&i%40===0&&D.potions>0&&how!=='naive'){D.drink();out.potions++}
if(how==='hunt'){if(!D.target||D.target.state!=='on'){const f=D.foes.filter(f=>f.state==='on'&&f!==b).sort((x,y)=>D.close(x)-D.close(y))[0];D.target=f}}
else{const red=b.mode==='wind'&&Math.hypot(m.x-b.x,m.z-b.z)<3.6,gold=(b.mode==='crouch'||b.mode==='air')&&Math.hypot(m.x-b.tx,m.z-b.tz)<2.4;if(how==='dodge'&&(red||gold)){const cx=red?b.x:b.tx,cz=red?b.z:b.tz,a=Math.atan2(m.x-cx,m.z-cz)+(gold?.6:0);if(i%6===0){D.target=null;D.rally({x:cx+Math.sin(a)*4.6,z:cz+Math.cos(a)*4.6})}}else if(!D.target||D.target.state!=='on'){const g=D.foes.filter(f=>f.guest&&f.state==='on'&&D.close(f)<3)[0];D.goal.on=false;D.target=g||(b.state==='on'?b:null)}}
}
out.fell=D.fell;out.hp=D.hp;out.boss=b.hp;out.t=+t.toFixed(1);return out},[how,+seed||7,+sec||60])))},{width:400,height:220})
