// 몰이 의뢰를 저절로 돌려 견준다: node play.js gong.js 320 200 1 '' 쪽 '[["whirl",레벨,점수(null 이면 58),강화,체력 곱,씨앗],…]'
const bot=require('./botlib.js');
module.exports=async T=>{
  const page=T.rest[0]||'field',L=JSON.parse(T.rest[1]);await T.go(page,'&go');await bot(T.p);
  for(const [limb,lv,points,en,tough=1,seed=7,turn=0] of L){const r=await T.ev(([limb,lv,points,en,tough,seed,turn])=>{window.TOUGH=tough;D.start();D.view.k=1;const g=D.props.gong;D.me.down=0;const q=D.W.near({x:g.x+4,z:g.z-4});D.me.x=q.x;D.me.z=q.z;const B=mkbot({limb,lv,points:points??undefined,en,seed,turn});for(const f of D.foes)if(f!==D.boss&&f.state==='on'){f.hp=0;f.state='gone';f.t=0;f.back=0}for(let i=0;i<300;i++)D.step(1/60);D.hp=D.full();D.drive.begin();let down=0;for(let i=0;i<62*60;i++){D.step(1/60);if(D.drive.on)B.tick();if(D.me.down){down=i/60;break}if(!D.drive.on&&i>200)break}const n=D.drive.n,top=D.drive.top;B.stop();for(let i=0;i<120;i++)D.step(1/60);D.roll.drive.close();return{limb,lv,points,en,tough,n,top,down:+down.toFixed(1),low:Math.round(B.low*100),drank:B.drank,full:D.full(),lv1:D.my.lv}},[limb,lv,points,en,tough,seed,turn]);T.log(r)}
}
