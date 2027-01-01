// 오방신: 스킬트리의 등불과 풀이, 단축키의 그림
module.exports=async T=>{const {p,log,ev}=T,n='w24';const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,300)));await T.go('field','&go&mute');await ev(()=>run(.5));
 log('belt',await ev(()=>[D.L.belt(),D.L.arts().map(s=>s.name),D.L.P.flame,D.L.spent(),D.L.left(),JSON.stringify(D.L.P.tree)]));
 await p.keyboard.press('KeyK');await T.wait(500);await T.snap(n+'_a');
 const c=async(at,o)=>{const e=await p.$(`[data-at="${at}"]`),b=await e.boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await T.wait(160);if(o)await p.mouse.click(b.x+b.width/2,b.y+b.height/2,o)};
 await c('nd:gods');await T.snap(n+'_b');await c('nd:gods',{button:'left'});await T.wait(200);await T.snap(n+'_c');
 await p.keyboard.press('KeyK');await T.wait(300);await c('art:3');await T.wait(200);await T.snap(n+'_d');
 for(const k of ['fire','wood','earth','metal','water']){await ev(k=>{D.L.P.flames[k]=2;D.L.hold(k)},k);await T.wait(120);log(k,await ev(()=>[document.querySelector('[data-at="art:3"] img').src.split('/').pop(),document.querySelector('#about').innerText.replace(/\n/g,' / ')]));await c('art:2');await c('art:3');log(await ev(()=>document.querySelector('#about').innerText.replace(/\n/g,' / ')))}
 log(errs)};
