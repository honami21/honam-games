// 첫 화면에서 이어하기를 누른 뒤의 순간들: {"at":[.25,.6,1,1.5,2.1,2.6],"name":"to"}
module.exports=async T=>{const o={at:[.25,.6,1,1.5,2.1,2.6],name:'to',pre:2.6,...JSON.parse(T.rest[0]||'{}')};const err=[];T.p.on('pageerror',e=>err.push(e.message));await T.go('village','&title&hour='+(o.hour||10));
 const go=async s=>{await T.ev(d=>{const D=DBG;for(let i=0;i<d*60;i++){D.step(1/60);D.draw(1/60)}},s)},snap=async n=>{await T.ev(()=>{D.mute=false;D.step(1/600);D.draw(.001);D.mute=true});await T.snap(n)};
 await go(o.pre);if(o.key)await T.ev(k=>{DBG.film.press(k)},o.key);if(o.key)await go(o.then||.5);await snap(o.name+'_0');await T.ev(()=>DBG.film.press('go'));let was=0,n=1;for(const s of o.at){await go(s-was);was=s;await snap(o.name+'_'+n++)}
 T.log(await T.ev(()=>JSON.stringify({film:!!DBG.film,hour:DBG.W.hour,body:document.body.className,me:[DBG.me.x,DBG.me.z,DBG.me.yaw,DBG.me.head],glow:DBG.F?.glow})),err)};
