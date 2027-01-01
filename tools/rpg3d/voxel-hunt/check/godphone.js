// 휴대폰: 아래 단추 줄과 스킬 창, 오방신 부르기
module.exports=async T=>{const {p,log,ev}=T,n='w27_'+(process.env.NAME||'a');const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));await T.go('field','&go&mute');await ev(()=>run(.5));
 await ev(()=>{D.L.hold('earth');const s=D.W.near({x:-3,z:-17});D.me.x=s.x;D.me.z=s.z;run(1.5)});await T.snap(n+'_0');
 const at=await ev(()=>[...document.querySelectorAll('.arts .key')].map(b=>{const r=b.getBoundingClientRect();return[b.dataset.at,b.hidden,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}));log('keys',JSON.stringify(at));
 const b=at.find(a=>a[0]==='art:3');await p.touchscreen.tap(b[2]+b[4]/2,b[3]+b[5]/2);await ev(()=>run(.62));await T.snap(n+'_1');log(await ev(()=>({busy:D.art.spirit.busy,cool:D.cool[3]})));
 await ev(()=>run(3));await ev(()=>D.UI.open('tree'));await T.wait(500);await T.snap(n+'_2');const e=await p.$('[data-at="nd:gods"]');const r=await e.boundingBox();log('lamp',JSON.stringify(r));await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await T.wait(400);await T.snap(n+'_3');log(errs)};
