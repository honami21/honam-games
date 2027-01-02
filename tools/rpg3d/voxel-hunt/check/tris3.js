// node tris3.js 페이지 '[[x,z,각도],…]' : 이름마다 하나씩 숨겨 보며 정말로 그리는 삼각형(그림자까지)을 잰다
const port=8300+process.pid%900,ff='/tmp/w/shot_t'+port+'.js',fs=require('fs');fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,page,list]=process.argv;
require(ff)('/rpg3d/voxel/'+page+'.html?still&hour=12',async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:60000});
for(const [x,z,a] of JSON.parse(list)){const r=await p.evaluate(([x,z,a])=>{const D=DBG;D.start();Object.assign(D.me,{x,z,y:D.W.height(x,z),speed:0,safe:9,yaw:Math.PI-a*Math.PI/180});D.view.a=D.view.ta=-a*Math.PI/180;D.view.e=D.view.te=.2;D.view.d=D.view.td=10.5;D.mute=true;for(let i=0;i<20;i++){D.step(1/60);D.draw(.05)}D.mute=false;
 const S=D.S,R=D.R,cam=D.cam||D.W.cam||D.me.cam;const groups={};S.traverse(m=>{if(!m.isMesh||m.isInstancedMesh&&!m.count)return;let v=m.visible,q=m.parent;while(q){v=v&&q.visible;q=q.parent}if(!v)return;const n=(m.name||m.geometry.name||'?').replace(/[0-9]+$/,'');(groups[n]||=[]).push(m)});
 const C=D.cam||D.art?.g?.cam;const go=()=>{R.shadowMap.needsUpdate=true;R.render(S,C);return R.info.render.triangles};const all=go(),out={};for(const n in groups){for(const m of groups[n])m.visible=false;out[n]=all-go();for(const m of groups[n])m.visible=true}
 return {all,keys:Object.keys(D).join(' '),list:Object.entries(out).filter(e=>e[1]>6000).sort((a,b)=>b[1]-a[1]).slice(0,26)}},[x,z,a]);
console.log([x,z,a].join(','),r.all);console.log('   '+r.list.map(([n,t])=>n+' '+Math.round(t/1000)+'K').join(' | '))}},{width:640,height:360});
