// 오랏줄을 실제로 움직이며: LIMB=whirl N=12 STEP=4 NAME=ropev. 게임 시점 그대로(VIEW=game) 또는 옆에서(side)
module.exports=async T=>{const limb=process.env.LIMB||'whirl',name=process.env.NAME||'ropev',N=+(process.env.N||12),step=+(process.env.STEP||4),many=+(process.env.MANY||26),view=process.env.VIEW||'game';
 const errs=[];T.p.on('pageerror',e=>errs.push(String(e).slice(0,300)));await T.go(process.env.PAGE||'field','&go&mute');
 const url=await T.ev(({limb,N,step,many,view})=>{const D=window.D,me=D.me,L=D.L;L.fill(limb,0);const live=D.foes.filter(f=>f!==D.boss);let n=0;
  const at=D.W.near({x:+(window.PX??-3),z:+(window.PZ??-17)});me.x=at.x;me.z=at.z;me.y=D.W.height(me.x,me.z);me.yaw=me.head=Math.PI;D.view.ta=D.view.a=0;
  for(let i=0;i<30;i++){D.hp=D.full();D.step(1/60);D.draw(1/60)}
  for(const f of live){if(n<many&&f.state==='on'){for(let t=0;t<40;t++){const a=Math.random()*6.283,r=2.2+Math.random()*6.2,x=me.x+Math.sin(a)*r,z=me.z+Math.cos(a)*r;if(!D.W.blocked(x,z)&&D.W.clear(me.x,me.z,x,z)){f.x=f.hx=x;f.z=f.hz=z;f.y=D.W.height(x,z);f.full=f.hp=400;break}}n++}else{f.x+=500;f.hx=f.x}}
  for(let i=0;i<6;i++){D.hp=D.full();D.step(1/60);D.draw(1/60)}
  const e0=D.R.domElement,W=view==='side'?480:Math.round(e0.width*.38),H=view==='side'?270:Math.round(e0.height*.38),cols=3,rows=Math.ceil(N/cols),c=document.createElement('canvas');c.width=W*cols;c.height=H*rows;const g=c.getContext('2d');
  const slot=L.arts().findIndex(s=>s.id==='rope');D.art.g.aim=()=>Math.PI;D.skill(slot);const out=[slot,L.arts().map(s=>s.id||s.k)];let f=0;
  for(let k=0;k<N;k++){if(k)for(let i=0;i<step;i++){D.hp=D.full();D.step(1/60);D.draw(1/60);f++}
   const cam=D.cam,fov=cam.fov,as=cam.aspect;if(view==='side'){cam.fov=34;cam.aspect=W/H;cam.updateProjectionMatrix();const A=me.yaw+Math.PI*.42,R=5.2;cam.position.set(me.x+Math.sin(A)*R,me.y+1.7,me.z+Math.cos(A)*R);cam.lookAt(me.x+Math.sin(me.yaw)*.9,me.y+.85,me.z+Math.cos(me.yaw)*.9);cam.updateMatrixWorld();D.R.render(D.S,cam)}else{D.mute=false;D.draw(.0001);D.mute=true}
   const e=D.R.domElement,s=Math.min(e.width/W,e.height/H),sw=W*s,sh=H*s;g.drawImage(e,(e.width-sw)/2,(e.height-sh)/2,sw,sh,(k%cols)*W,(k/cols|0)*H,W,H);if(view==='side'){cam.fov=fov;cam.aspect=as;cam.updateProjectionMatrix()}
   g.fillStyle='#fff';g.font='18px sans-serif';g.fillText((f/60).toFixed(3),(k%cols)*W+8,(k/cols|0)*H+22)}
  const seat=D.foes.filter(f=>D.alive?D.alive(f):f.state==='on').map(f=>Math.hypot(f.x-me.x,f.z-me.z)).filter(d=>d<12).sort((a,b)=>a-b);window.OUT={out,near3:seat.filter(d=>d<3).length,near8:seat.length,cool:[...D.cool],stun:D.foes.filter(f=>f.stun>0).length,far:seat.at(-1)};return c.toDataURL('image/jpeg',.9)},{limb,N,step,many,view});
 require('fs').writeFileSync('/tmp/w/'+name+'.jpg',Buffer.from(url.split(',')[1],'base64'));T.log(await T.ev(()=>OUT),errs)};
