// node gob.js stand|walk|cut 나올이름 방향들 "장들" : 도트 도깨비 위, 복셀 도깨비 아래(같은 크기)
const fs=require('fs'),port=8300+process.pid%900,ff='/tmp/w/shot_g'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,kind,out,ds,fr]=process.argv,dirs=ds.split(','),frames=(fr||'0').split(',').map(Number),A={s:0,se:.785,e:1.571,ne:2.356,n:3.1416,nw:-2.356,w:-1.571,sw:-.785},K=5,N=100;
require(ff)('/rpg3d/voxel/hunt.html?still',async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:25000});await p.addStyleTag({content:'body>*:not(canvas):not(#loading){display:none!important}'});
await p.evaluate(()=>{const D=DBG;D.start();D.view.k=1;D.many(0);D.mute=true;for(let i=0;i<30;i++)D.step(1/60);D.draw(.001);const keep=new Set();for(const p in D.M.sets)for(const m of D.M.sets[p])keep.add(m);for(const o of D.S.children)if(!keep.has(o)&&!o.isLight&&!o.isLightTarget)o.visible=false;});
const list=[];for(const n of frames)for(const d of dirs){await p.evaluate(([a,kind,n,N])=>{const D=DBG,y0=D.W.height(0,9),f={x:0,y:y0,z:9,yaw:a,size:1,squash:0,phase:kind==='walk'?n/8:.1,pace:kind==='walk'?1:0,flinch:0,swing:kind==='cut'?[.2,.36,.5,.6,.8][n]:0,boast:0,id:1,tone:[1,1,1],fade:0,flash:0};D.M.begin();D.M.add(f,1,5,true,true);D.M.end();
const c=D.cam,r=124,e=.326,h=N*.025;D.S.background=new D.T.Color(0xd68f65);D.S.fog=null;c.fov=Math.atan(h/2/r)*360/Math.PI;c.near=90;c.updateProjectionMatrix();const y=y0+(N/2-6)*.025/Math.cos(e);c.position.set(0,y+Math.sin(e)*r,9+Math.cos(e)*r);c.lookAt(0,y,9);c.updateMatrixWorld();D.R.render(D.S,c)},[A[d],kind,n,N]);const f='/tmp/w/g'+port+'_'+list.length+'.png';await p.screenshot({path:f});list.push([n,d,f])}
fs.writeFileSync('/tmp/w/g'+port+'.json',JSON.stringify(list));require('child_process').execFileSync('python3',['-c',`
import zipfile,io,json
from PIL import Image
z=zipfile.ZipFile('/mnt/project-files/rpg-3d/dot/village/work.zip');K,N=${K},${N};L=json.load(open('/tmp/w/g${port}.json'));c=len(L)
o=Image.new('RGB',(N*K*c,N*K*2),(214,143,101))
for i,(n,d,f) in enumerate(L):
    m=Image.open(io.BytesIO(z.read('figures/%s/frames/%s_%s_%d.png'%('goblincut' if '${kind}'=='cut' else 'goblin','stand' if '${kind}'=='stand' else 'walk',d,n)))).convert('RGBA');foot=78 if m.height==82 else m.height*.95;m2=m.resize((m.width*K,m.height*K),0);o.paste(m2,(i*N*K+(N-m.width)//2*K,int((N-6-foot)*K)),m2);o.paste(Image.open(f).convert('RGB'),(i*N*K,N*K))
o.save('/tmp/w/${out}.png')`]);for(const x of list)fs.unlinkSync(x[2]);fs.unlinkSync('/tmp/w/g'+port+'.json')},{width:N*K,height:N*K})
