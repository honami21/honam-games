// 달리는 동안 강화한 무기의 불길: LIST='sword2:7:fire,…' H=시각 K=KeyD(옆모습) 또는 KeyW(뒷모습)
module.exports=async T=>{const err=[];T.p.on('pageerror',e=>err.push('ERR '+e.message));const L=(process.env.LIST||'sword2:7:fire').split(','),K=process.env.K||'KeyD';
 await T.go('field','&go&mute&hour='+(process.env.H||17.8));
 await T.ev(()=>{D.start();D.many(0);run(.2);for(const e of document.querySelectorAll('#names,#log,#task,#dock,#menu,#dial,#exp,#side'))e.style.display='none'});
 for(const s of L){const [k,en,f]=s.split(':');await T.ev(([k,en,f,K])=>{D.L.P.eq.weapon={g:'w',k,en:+en,w:[]};D.swap(f);const me=D.me;D.keys[K]=0;Object.assign(me,{x:-6,z:-14,yaw:Math.PI/2,head:Math.PI/2});me.y=D.W.height(me.x,me.z);run(.4);D.view.d=D.view.td=4.2;D.view.a=D.view.ta=0;D.view.e=D.view.te=.28;D.keys[K]=1;run(1.15)},[k,en,f,K]);await T.shot('bz_'+k+en+f)}
 T.log(err.join('\n')||'오류 없음')};
