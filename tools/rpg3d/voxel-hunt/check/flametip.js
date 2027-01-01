// 도깨비불의 풀이(play.js 로): 칸에 올렸을 때, 마우스로 고를 때, 못 얻은 불, Tab, 창을 열 때. 풀이는 다섯 불의 옆에 뜨고 3.2초 뒤 함께 사라진다
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,400)));
 await T.go('field','&go&mute');await ev(()=>{run(1);D.L.P.flames.fire=0;D.L.P.flame='metal'});
 const st=()=>ev(()=>{const a=document.querySelector('#about'),f=document.querySelector('#five'),r=a.getBoundingClientRect(),q=f.getBoundingClientRect();return {flame:D.L.P.flame,ring:!f.hidden,tip:a.hidden?null:a.innerText.replace(/\n/g,' / '),at:[r.left,r.top,r.right,r.bottom].map(Math.round),five:[q.left,q.top,q.right,q.bottom].map(Math.round)}});
 const mid=s=>ev(s=>{const r=[...document.querySelectorAll(s)].find(b=>b.getBoundingClientRect().width>0).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},s);
 let m=await mid('[data-at^="held"]');await p.mouse.move(...m);await T.wait(80);log('칸에 올림',JSON.stringify(await st()));await T.shot('w32a');
 await p.mouse.down();await p.mouse.up();await T.wait(250);log('누름',JSON.stringify(await st()));
 m=await mid('[data-at="five:fire"]');await p.mouse.move(...m);await T.wait(80);log('못 얻은 불',JSON.stringify(await st()));await T.shot('w32b');await p.mouse.down();await p.mouse.up();await T.wait(80);log('눌러도',JSON.stringify(await st()));
 m=await mid('[data-at="five:earth"]');await p.mouse.move(...m);await T.wait(80);log('흙에 올림',JSON.stringify(await st()));await p.mouse.down();await p.mouse.up();await T.wait(80);log('고름',JSON.stringify(await st()));
 await p.mouse.move(700,300);await p.keyboard.press('Tab');await T.wait(100);log('Tab(불은 건너뜀?)',JSON.stringify(await st()));await p.keyboard.press('Tab');await T.wait(60);log('Tab',(await st()).flame);
 await p.keyboard.press('KeyI');await T.wait(200);await T.shot('w32c');log('가방을 열면',JSON.stringify(await st()));await p.keyboard.press('Escape');await T.wait(60);log('Esc',JSON.stringify(await st()));await p.keyboard.press('Escape');await T.wait(60);log('Esc 둘',await ev(()=>[...document.querySelectorAll('.win')].filter(w=>!w.hidden).length));
 log('errs',errs)};
