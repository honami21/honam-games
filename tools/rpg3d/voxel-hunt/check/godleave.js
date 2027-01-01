// 오방신이 나와 있는 동안 쓰러지기, 순간이동, 귀환, 창 열기
module.exports=async T=>{const {p,log,ev}=T,page=process.env.PAGE||'field';const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
 const st=()=>ev(()=>({busy:D.art.spirit.busy,cool:+D.cool[3].toFixed(1),act:D.me.act?.move,flame:D.L.P.flame,out:D.five.out,down:+D.me.down.toFixed(1),x:+D.me.x.toFixed(1),z:+D.me.z.toFixed(1)}));
 for(const k of (process.env.K||'fire,wood,earth,metal,water').split(',')){await T.go(page,'&go&mute');await ev(()=>run(.5));await ev(k=>{D.L.hold(k);D.cool[3]=0;},k);
  await p.keyboard.press('KeyR');await ev(()=>run(.7));const a=await st();await p.keyboard.press('Digit3');await ev(()=>run(.1));const q=await st();await ev(()=>run(2.5));const b=await st();
  await ev(()=>{D.cool[3]=0});await p.keyboard.press('KeyR');await ev(()=>run(.7));await ev(()=>D.hurt(99999,0));await ev(()=>run(.05));const c=await st();await T.shot('/tmp/w/w26_'+k+'.png');await ev(()=>run(.5));const d=await st();log(k,JSON.stringify([a,q,b,c,d]))}
 log(errs)};
