// 달리다가 구르는 것을 실제로 움직이며 옆에서: 한 칸에 1/30초. ROLLV=side|back|q3
module.exports=async T=>{const views=(process.env.ROLLV||'side').split(','),name=process.env.NAME||'rollw',N=+(process.env.N||21),step=+(process.env.STEP||2);
 await T.go('field','&go&mute');
 for(const v of views){const url=await T.ev(({v,N,step})=>{const D=window.D,me=D.me;for(const f of D.foes){f.x+=500;f.z+=500;f.bx=f.x;f.bz=f.z}
  const [cx,cz]=D.W.L.center;me.x=cx-4;me.z=cz;me.y=D.W.height(me.x,me.z);me.yaw=me.head=Math.PI/2;D.view.ta=D.view.a=Math.PI/2;me.rolled=-9;
  D.keys.KeyW=1;for(let i=0;i<40;i++){D.hp=D.full();D.step(1/60);D.draw(1/60)}
  const x0=me.x,z0=me.z,yaw=me.yaw,c=document.createElement('canvas'),W=460,H=250,cols=3,rows=Math.ceil(N/cols);c.width=W*cols;c.height=H*rows;const g=c.getContext('2d');D.tumble();let f=0;const out=[];
  for(let k=0;k<N;k++){if(k)for(let i=0;i<step;i++){D.step(1/60);D.draw(1/60);f++}
   const d=Math.hypot(me.x-x0,me.z-z0);out.push([+(f/60).toFixed(3),+d.toFixed(2)]);
   const cam=D.cam,mx=x0+Math.sin(yaw)*2.6,mz=z0+Math.cos(yaw)*2.6,y=D.W.height(mx,mz),a={side:Math.PI/2,back:Math.PI,q3:Math.PI*.75}[v],A=yaw+a,R=v==='side'?9:6.5;const fov=cam.fov,as=cam.aspect;cam.fov=v==='side'?22:34;cam.aspect=W/H;cam.updateProjectionMatrix();
   const tx=v==='side'?mx:me.x,tz=v==='side'?mz:me.z;cam.position.set(tx+Math.sin(A)*R,y+(v==='side'?1.5:2.6),tz+Math.cos(A)*R);cam.lookAt(tx,y+.7,tz);cam.updateMatrixWorld();D.R.render(D.S,cam);
   const e=D.R.domElement,s=Math.min(e.width/W,e.height/H);g.drawImage(e,0,0,e.width,e.height,(k%cols)*W,(k/cols|0)*H,W,H);
   cam.fov=fov;cam.aspect=as;cam.updateProjectionMatrix();g.fillStyle='#fff';g.font='20px sans-serif';g.fillText((f/60).toFixed(3)+'  '+d.toFixed(2)+'m',(k%cols)*W+8,(k/cols|0)*H+22)}
  D.keys.KeyW=0;window.OUT=out;return c.toDataURL('image/jpeg',.9)},{v,N,step});
  require('fs').writeFileSync('/tmp/w/'+name+'_'+v+'.jpg',Buffer.from(url.split(',')[1],'base64'));T.log(v,await T.ev(()=>OUT))}};
