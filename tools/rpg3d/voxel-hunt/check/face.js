// 창에 쓰는 얼굴 그림: 주인공과 우두머리만 남기고 검은 바탕, 흰 바탕에 한 번씩 찍어 바탕이 투명한 그림을 만든다. node face.js hero|king|kscare|tanuki2|general 나올파일 [방향 기울기 거리 높이 시야각]
const fs=require('fs'),{execFileSync}=require('child_process'),port=8300+process.pid%1500,ff='/tmp/w/shot_g'+port+'.js';fs.writeFileSync(ff,fs.readFileSync('/tmp/w/shot.js','utf8').replaceAll('8123',port));process.on('exit',()=>{try{fs.unlinkSync(ff)}catch{}});
const [,,who,out,az='25',el='6',dist='4.2',high='.92',fov='26',w='512',h='640']=process.argv;
require(ff)(`/rpg3d/voxel/${({kscare:'paddy',tanuki2:'bamboo',general:'deep'})[who]||'field'}.html?still`,async p=>{await p.waitForFunction('window.DBG&&document.body.classList.contains("ready")',null,{timeout:90000});
const r=await p.evaluate(([who,az,el,dist,high,fov,w,h])=>{const D=DBG,{R,S,cam,H,M}=D,T=D.T,b=D.boss;D.mute=true;const at=who!=='hero'?{x:b.x,y:b.y,z:b.z,yaw:0}:{x:D.me.x,y:D.me.y,z:D.me.z,yaw:0};
if(who!=='hero'){b.mode=null;b.yaw=0;b.k=0;for(const f of D.foes)if(f!==b)f.state='gone';D.me.x=b.x+30}else{D.me.yaw=0;H.root.rotation.y=0}
for(let i=0;i<50;i++){if(who==='hero')H.step(1/60,0,0);D.draw(1/60)}
if(who!=='hero'){const g=M.of[who];for(let i=0;i<60;i++){g.begin();g.add(b,1.6+i/60,5,true,true);g.end()}}
const keep=new Set();S.traverse(o=>{if(o.isLight)keep.add(o)});if(who==='hero'){H.root.traverse(o=>keep.add(o));if(H.who!=='hero')for(const c of H.cloths)keep.add(c.mesh)}else for(const s of M.of[who].sets)for(const m of s.m)m&&keep.add(m);
for(const c of S.children){let on=false;c.traverse(o=>{if(keep.has(o))on=true});if(!on)c.visible=false;if(c.target)c.target.visible=true}S.fog&&(S.fog=null);S.background=null;
R.setPixelRatio(1);R.setSize(+w,+h,false);const c2=new T.PerspectiveCamera(+fov,w/h,.1,100),a=az*Math.PI/180,e=el*Math.PI/180;c2.position.set(at.x+Math.sin(a)*Math.cos(e)*dist,at.y+ +high+Math.sin(e)*dist,at.z+Math.cos(a)*Math.cos(e)*dist);c2.lookAt(at.x,at.y+ +high,at.z);c2.updateMatrixWorld();R.shadowMap.needsUpdate=true;
return [0x000000,0xffffff].map(k=>{R.setClearColor(k,1);R.render(S,c2);R.shadowMap.needsUpdate=true;R.render(S,c2);return R.domElement.toDataURL('image/png').split(',')[1]})},[who,az,el,dist,high,fov,w,h]);
r.forEach((b,i)=>fs.writeFileSync(`${out}.${i}.png`,Buffer.from(b,'base64')));
execFileSync('python3',['-c',`
import numpy as np
from PIL import Image
a,b=[np.asarray(Image.open('${out}.%d.png'%i).convert('RGB')).astype(float) for i in (0,1)]
al=np.clip(1-(b-a).mean(2)/255,0,1); rgb=np.where(al[...,None]>.01,a/np.maximum(al[...,None],.01),0)
im=Image.fromarray(np.dstack([np.clip(rgb,0,255),al*255]).round().astype('uint8'),'RGBA'); box=im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox(); print('칸',im.size,box)
im=im.crop(box); k=300/im.height; im=im.resize((round(im.width*k),300),Image.LANCZOS); im.save('${out}',optimize=True); print(im.size)
`],{stdio:'inherit'});for(const i of [0,1])fs.unlinkSync(`${out}.${i}.png`)},{width:640,height:700})
