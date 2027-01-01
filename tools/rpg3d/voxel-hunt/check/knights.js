// 첫 화면: 기사 여럿, 설정 창, 지우기 물음. 인자 {"name":…}
module.exports=async T=>{const o=JSON.parse(T.rest[0]||'{}'),{p}=T;const run=async(s)=>{await T.ev(s=>{for(let i=0;i<s*60;i++){DBG.step(1/60);DBG.draw(1/60)}},s)},snap=async n=>{await T.ev(()=>{DBG.mute=false;DBG.step(1/600);DBG.draw(.001);DBG.mute=true});await T.snap(n)};
 await T.go('village','&title');
 await T.ev(()=>{const L=DBG.L;L.enlist();L.enlist();L.sit(0);const K=Object.keys(localStorage).find(k=>{try{return JSON.parse(localStorage[k]).chars}catch{return 0}}),d=JSON.parse(localStorage[K]);d.chars[1].lv=7;d.chars[1].eq.weapon.k='sword2';d.chars[1].hour=13;d.chars[2].lv=3;localStorage[K]=JSON.stringify(d);DBG.L.save=()=>{};DBG.L.write=()=>{};window.__k=K;window.__d=localStorage[K]});
 T.log(await T.ev(()=>JSON.stringify(JSON.parse(window.__d).chars.map(c=>[c.lv,c.real,c.eq.weapon.k]))));
 const keep=await T.ev(()=>[window.__k,window.__d]);await p.addInitScript(([k,d])=>{if(!sessionStorage.once){sessionStorage.once=1;localStorage[k]=d}},keep);
 await T.go('village','&title');T.log(await T.ev(()=>document.querySelector('#title .knight p').textContent));await run(3);await snap(o.name+'_0');
 await p.keyboard.press('ArrowRight');T.log(await T.ev(()=>document.querySelector('#title .knight p').textContent));await run(.3);await snap(o.name+'_1');
 await T.ev(()=>document.querySelector('#title .knight .x').click());await run(.2);await snap(o.name+'_2');await p.keyboard.press('Escape');
 await T.ev(()=>document.querySelector('#title [data-t=set]').click());await run(.2);await snap(o.name+'_3');await p.keyboard.press('Escape');T.log('창',await T.ev(()=>DBG.UI.busy));
 T.log('오류',JSON.stringify(T.errors||[]))};
