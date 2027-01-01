// node tris.js "&night" : 첫 화면에서 무엇이 삼각형을 많이 쓰는지
const port=8300+process.pid%900,ff='/tmp/w/shot_t'+port+'.js',fs=require('fs');fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const page=process.argv[3]||'village';
require(ff)('/rpg3d/voxel/'+page+'.html?still'+(process.argv[2]||''),async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:60000});
const r=await p.evaluate(()=>{const D=DBG;D.start();D.view.k=1;D.mute=true;for(let i=0;i<10;i++){D.step(1/60);D.draw(.05)}D.mute=false;D.draw(.016);const T=D.T||{},S=D.S,cam=D.cam;const out={};let all=0;
 S.traverse(m=>{if(!m.isMesh)return;let v=m.visible,q=m.parent;while(q){v=v&&q.visible;q=q.parent}if(!v)return;const g=m.geometry,t=(g.drawRange.count===Infinity?(g.index?g.index.count:g.attributes.position.count):g.drawRange.count)/3*(m.isInstancedMesh?m.count:1);const n=(m.name||g.name||'?')+(m.castShadow?'*':'');out[n]=(out[n]||0)+t;all+=t});return {all,info:[D.R.info.render.triangles,D.R.info.render.calls],list:Object.entries(out).sort((a,b)=>b[1]-a[1]).slice(0,45)}});
console.log(r.all,r.info.join(' '));console.log(r.list.map(([n,t])=>n+' '+Math.round(t)).join(' | '))},{width:1500,height:760});
