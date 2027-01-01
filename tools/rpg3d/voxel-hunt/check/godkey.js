// 오방신을 진짜 글쇠로: R, 불 바꾸기, 쓰는 동안 죽기와 순간이동, 마을에서, 담은 불이 없을 때
module.exports=async T=>{const {p,log,ev}=T,page=process.env.PAGE||'field';const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));await T.go(page,'&go&mute');await ev(()=>run(.5));
 const st=()=>ev(()=>({busy:D.art.spirit.busy,cool:+D.cool[3].toFixed(1),act:D.me.act?.move,flame:D.L.P.flame,out:D.five.out,down:D.me.down,mode:D.me.act?.art?.god}));
 log('start',await st());
 for(const k of ['fire','wood','earth','metal','water']){await ev(k=>{D.L.hold(k);D.cool[3]=0;},k);await p.keyboard.press('KeyR');await ev(()=>run(.1));const a=await st();await ev(()=>run(3.2));const b=await st();await p.keyboard.press('KeyR');await ev(()=>run(.1));const c=await st();log(k,JSON.stringify([a,b,c]))}
 // 부르는 사이에 불을 바꾸기(F)
 await ev(()=>{D.L.hold('fire');D.cool[3]=0});await p.keyboard.press('KeyR');await ev(()=>run(.5));await p.keyboard.press('KeyF');await ev(()=>run(.2));log('swap while out',JSON.stringify(await st()));await ev(()=>run(3));log('after',JSON.stringify(await st()));
 // 부르는 사이에 구르기
 await ev(()=>{D.L.hold('earth');D.cool[3]=0});await p.keyboard.press('KeyR');await ev(()=>run(.15));await p.keyboard.press('Space');await ev(()=>run(.3));log('roll during invoke',JSON.stringify(await st()));await ev(()=>run(3));log('after',JSON.stringify(await st()));
 // 부르는 사이에 쓰러지기
 if(page!=='village'){for(const k of ['fire','wood','earth','metal','water']){await ev(k=>{D.L.hold(k);D.cool[3]=0;},k);await p.keyboard.press('KeyR');await ev(()=>run(.45));await ev(()=>D.hurt(9999,0));await ev(()=>run(.2));const a=await st();await ev(()=>run(6));log('die '+k,JSON.stringify([a,await st()]))}}
 // 담은 불이 없으면
 await ev(()=>{D.L.P.flame=null;D.cool[3]=0});await ev(()=>run(.2));await p.keyboard.press('KeyR');await ev(()=>run(.2));log('no flame',JSON.stringify(await st()));await T.snap('w25_'+page);
 log(errs)};
