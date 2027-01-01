// 진짜 자판으로 Q 를 누르고 있기: 이어지는지, 떼면 멎는지, 창을 벗어나면 풀리는지. node holdq.js 가지
const port=8300+process.pid%1500,ff='/tmp/w/shot_q'+port+'.js',fs=require('fs');fs.writeFileSync(ff,fs.readFileSync(__dirname+'/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const limb=process.argv[2]||'whirl';
require(ff)('/rpg3d/voxel/field.html',async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:60000});
await p.mouse.click(160,100);await p.waitForTimeout(300);
await p.evaluate(k=>{const D=DBG,q=D.W.near({x:-3,z:-17});D.mute=true;D.L.fill(k,0);D.L.P.lv=30;D.hp=D.full();D.me.x=q.x;D.me.z=q.z;for(const f of D.foes)if(!f.r.boss&&Math.hypot(f.x-q.x,f.z-q.z)<9){f.full=f.hp=9999;f.angry=true}D.goal.on=false;window.N=0;const c=D.art.cast.bind(D.art);D.art.cast=()=>{const r=c();if(r==='ok')window.N++;return r};D.courage=100},limb);
await p.waitForTimeout(1200);const read=()=>p.evaluate(()=>({n:N,hold:DBG.art.hold,sp:Math.round(DBG.courage),t:performance.now()|0,move:DBG.me.act?.move,near:DBG.foes.filter(f=>f.state==='on'&&DBG.close(f)<3).length}));
console.log('앞',JSON.stringify(await read()));await p.keyboard.down('q');await p.waitForTimeout(4000);console.log('누르는 중',JSON.stringify(await read()));await p.keyboard.up('q');await p.waitForTimeout(700);const a=await read();await p.waitForTimeout(1200);const b=await read();console.log('뗀 뒤',JSON.stringify(a),JSON.stringify(b),a.n===b.n?'멎음':'안 멎음');
await p.evaluate(()=>{DBG.courage=100});await p.keyboard.down('q');await p.waitForTimeout(900);await p.evaluate(()=>dispatchEvent(new Event('blur')));await p.waitForTimeout(700);const c=await read();await p.waitForTimeout(900);const d=await read();console.log('창을 벗어남',JSON.stringify(c),JSON.stringify(d),c.n===d.n&&!d.hold?'멎음':'안 멎음');await p.keyboard.up('q');
/* 짧게 한 번 */await p.evaluate(()=>{DBG.courage=100});const e=await read();await p.keyboard.press('q');await p.waitForTimeout(1500);const f=await read();console.log('짧게 한 번',f.n-e.n);
},{width:320,height:200});
