// 달리는 몸짓을 한 장에: node play.js runv.js 420 420 1  (VIEWS=front,side,back SPEED=4.5 WAY=0 N=8 NAME=run)
module.exports=async T=>{
  const views=(process.env.VIEWS||'front,side').split(','),name=process.env.NAME||'run',sp=+(process.env.SPEED||4.5),way=+(process.env.WAY||0),N=+(process.env.N||8);
  await T.go(process.env.PAGE||'village','&go&mute');
  const url=await T.ev(({views,sp,way,N})=>{
    const D=window.D,me=D.me,c=document.createElement('canvas'),W=300,H=330;c.width=W*N;c.height=H*views.length;const g=c.getContext('2d');for(const f of D.foes){f.x+=500;f.z+=500}
    for(let i=0;i<40;i++){D.step(1/60);D.draw(1/60)}const H0=D.H,long=(1.35+.85)/sp,yaw=me.yaw;for(let i=0;i<90;i++)H0.step(1/60,sp,way);
    views.forEach((v,r)=>{const a={side:Math.PI/2,back:Math.PI,front:0,q3:Math.PI*.72,top:0}[v];H0.ph=0;for(let i=0;i<60;i++)H0.step(long/60,sp,way);
      for(let k=0;k<N;k++){if(k)for(let i=0;i<6;i++)H0.step(long/N/6,sp,way);D.draw(.0001);const A=yaw+a,cam=D.cam,x=me.x,z=me.z,y=D.H.root.position.y,fov=cam.fov;cam.fov=30;cam.aspect=W/H;cam.updateProjectionMatrix();cam.position.set(x+Math.sin(A)*4.1,y+(v==='front'?1.9:1.2),z+Math.cos(A)*4.1);cam.lookAt(x,y+.86,z);cam.updateMatrixWorld();D.R.render(D.S,cam);const e=D.R.domElement,s=Math.min(e.width/W,e.height/H);g.drawImage(e,(e.width-W*s)/2,(e.height-H*s)/2,W*s,H*s,k*W,r*H,W,H);cam.fov=fov;cam.updateProjectionMatrix();g.fillStyle='#fff';g.font='18px sans-serif';g.fillText(v+' '+(k/N).toFixed(2),k*W+8,r*H+22)}});
    return c.toDataURL('image/jpeg',.9)},{views,sp,way,N});
  require('fs').writeFileSync('/tmp/w/'+name+'.jpg',Buffer.from(url.split(',')[1],'base64'));
};
