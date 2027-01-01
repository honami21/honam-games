// 첫 화면에서 이어하기, 여는 장면에서 건너뛰기, 기사 고르기를 눌러 본다
module.exports=async T=>{const o=JSON.parse(T.rest[0]||'{}'),{p}=T;const st=()=>T.ev(()=>JSON.stringify({film:DBG.film&&DBG.film.constructor.name,out:DBG.film&&DBG.film.out,hour:+DBG.W.hour.toFixed(2),body:document.body.className,me:[+DBG.me.x.toFixed(2),+DBG.me.z.toFixed(2)],veil:document.querySelector('#veil').className}));
 const run=async(s)=>{await T.ev(s=>{for(let i=0;i<s*60;i++){DBG.step(1/60);DBG.draw(1/60)}},s)},snap=async n=>{await T.ev(()=>{DBG.mute=false;DBG.step(1/600);DBG.draw(.001);DBG.mute=true});await T.snap(n)};
 if(o.go){await T.go('village','&title');await run(3);await p.keyboard.press('Enter');T.log('누름',await st());let i=0;for(const s of [.5,.5,.6,.6]){await run(s);await snap('go_'+i++)}T.log(await st());await p.keyboard.press('KeyI');T.log('창',await T.ev(()=>DBG.UI.list.join()))}
 if(o.skip){await T.go('village','&new');await run(o.skip);await p.keyboard.press('Escape');T.log('건너뜀',await st());await run(.3);T.log(await st());await run(.5);T.log(await st());await snap('sk_0')}
 if(o.nexts){await T.go('village','&new');await run(1.2);for(let i=0;i<7;i++){await p.keyboard.press('Space');await run(.7);T.log(i,await st(),await T.ev(()=>DBG.film?.n))}await snap('nx_0')}
 T.log('오류',JSON.stringify(T.errors||[]))};
