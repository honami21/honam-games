// 스페이스 동작을 게임 화면 그대로(또는 가까이서) 필름처럼: VIEW=game|near, DIR=동작의 방향(도, 보는 쪽 기준), AT=초 목록
module.exports=async T=>{const name=process.env.NAME||'hopv',view=process.env.VIEW||'game',at=(process.env.AT||'.03,.08,.13,.2,.3,.45').split(',').map(Number),dir=+(process.env.DIR||90),herd=+(process.env.HERD||0);
 await T.go(process.env.MAP||'field','&go&mute&hour=10');
 const urls=await T.ev(({view,at,dir,herd})=>{const D=window.D,me=D.me;let n=0;for(const f of D.foes){if(herd&&n<herd&&!f.r.boss){n++;continue}f.x+=500;f.z+=500;f.bx=f.x;f.bz=f.z}
  const [cx,cz]=D.W.L.center;me.x=cx-4;me.z=cz;me.y=D.W.height(me.x,me.z);me.yaw=me.head=D.view.ta+Math.PI;me.rolled=-9;
  const yaw=D.view.ta+Math.PI+dir*Math.PI/180;me.yaw=me.head=yaw;for(let i=0;i<50;i++){D.hp=D.full();D.step(1/60);D.draw(1/60)}
  if(herd){let i=0;for(const f of D.foes)if(f.x<400&&!f.r.boss&&i<herd){const a=i/herd*6.283;f.x=me.x+Math.sin(yaw)*2.4+Math.sin(a)*1.5;f.z=me.z+Math.cos(yaw)*2.4+Math.cos(a)*1.5;f.angry=f.awake=true;i++}}
  me.yaw=me.head=yaw;D.tumble();const out=[],e=D.R.domElement;let f=0;
  for(const t of at){while(f/60<t-1e-6){D.step(1/60);D.draw(1/60);f++}
   if(view==='near'){const c=D.cam,A=yaw+ +(window.NEARA??-.9),R=4.4,fov=c.fov;c.fov=30;c.updateProjectionMatrix();c.position.set(me.x+Math.sin(A)*R,me.y+1.5,me.z+Math.cos(A)*R);c.lookAt(me.x,me.y+.8,me.z);c.updateMatrixWorld();D.R.render(D.S,c);c.fov=fov;c.updateProjectionMatrix()}else D.R.render(D.S,D.cam);
   const c2=document.createElement('canvas');c2.width=640;c2.height=Math.round(640*e.height/e.width);const g=c2.getContext('2d');g.drawImage(e,0,0,c2.width,c2.height);g.fillStyle='#fff';g.font='22px sans-serif';g.fillText(t.toFixed(2),8,24);out.push(c2.toDataURL('image/jpeg',.9))}
  return out},{view,at,dir,herd});
 urls.forEach((u,i)=>require('fs').writeFileSync('/tmp/w/'+name+'_'+i+'.jpg',Buffer.from(u.split(',')[1],'base64')));T.log('ok',urls.length)};
