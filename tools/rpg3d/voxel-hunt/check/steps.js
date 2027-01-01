// 계산 시간: 몰이 의뢰 1분과 그냥 사냥 1분을 한 걸음씩 재어 견준다. node play.js steps.js 1463 823 1 '' field|paddy
const bot=require('./botlib.js');
module.exports=async T=>{const page=T.rest[0]||'field';await T.go(page,'&go');await bot(T.p);
  const r=await T.ev(page=>{D.start();D.view.k=1;const out={};const sum=a=>{a.sort((x,y)=>x-y);const n=a.length;return{평균:+(a.reduce((x,y)=>x+y,0)/n).toFixed(2),p50:+a[n>>1].toFixed(2),p95:+a[n*.95|0].toFixed(2),p99:+a[n*.99|0].toFixed(2),최대:+a[n-1].toFixed(1)}};
    const go=(n,each)=>{const a=[],b=[];let near=0,most=0;for(let i=0;i<n;i++){each();const t=performance.now();D.step(1/60);a.push(performance.now()-t);if(i%30===0){const c=D.foes.filter(f=>f.state==='on'&&Math.hypot(f.x-D.me.x,f.z-D.me.z)<22).length;near+=c;most=Math.max(most,c)}}return{걸음:sum(a),곁:Math.round(near/(n/30)),가장많이:most}};
    const B=mkbot({limb:'whirl',lv:10,en:4,seed:3});const g=D.props.gong,q=D.W.near({x:g.x+4,z:g.z-4});D.me.x=q.x;D.me.z=q.z;for(let i=0;i<120;i++)D.step(1/60);
    out.사냥=go(1800,()=>{B.tick();D.hp=D.full()});D.me.x=q.x;D.me.z=q.z;D.me.down=0;D.drive.begin();out.몰이=go(3600,()=>{if(D.drive.on)B.tick();D.hp=D.full()});out.n=D.drive.n;return out},page);T.log(page,r)}
