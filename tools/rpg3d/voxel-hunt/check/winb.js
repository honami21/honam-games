// 창들을 그 직업으로 열어 본다: CLS=bow node play.js winb.js W H dpr '' '{"wins":["skill","char","bag"],"name":"wb"}'
module.exports=async T=>{const o={wins:['tree','char','inv'],name:'wb',map:'field',...JSON.parse(T.rest[0]||'{}')};T.p.on('pageerror',e=>T.log('pageerror',String(e).slice(0,500)));await T.go(o.map,'&go');
await T.ev(()=>{const D=DBG;D.start();D.mute=true;for(let i=0;i<60;i++)D.step(1/60);D.mute=false;D.step(1/600);D.draw(.001);D.mute=true});await T.shot(o.name+'_0');
for(const w of o.wins){await T.ev(w=>{DBG.UI.open(w)},w);await T.p.waitForTimeout(400);if(o.tap)await T.ev(s=>document.querySelector(s)?.click(),o.tap);await T.shot(o.name+'_'+w);await T.ev(()=>DBG.UI.closeAll?.())}
T.log(await T.ev(()=>JSON.stringify({wins:[...document.querySelectorAll('.win')].map(e=>e.id+':'+!e.hidden)})))};
