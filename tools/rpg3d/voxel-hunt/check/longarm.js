// 긴 무기를 든 채 평상에 앉기, 당산제에서 절하기. K=totem|scythe|sword3|sword2
module.exports=async T=>{const err=[];T.p.on('pageerror',e=>err.push('ERR '+e.message));const k=process.env.K||'totem';
 await T.go('village','&go&mute&hour=21.5');
 const rested=await T.ev(k=>{D.start();run(.3);D.L.P.eq.weapon={g:'w',k,en:0,w:[]};run(1);const h=D.C.list.find(q=>q.id==='host');D.me.x=h.x+Math.sin(h.face)*1.9;D.me.z=h.z+Math.cos(h.face)*1.9;run(.3);D.call(h);run(1.6);document.querySelector('[data-say=shop]')?.click();run(1.6);const b=document.querySelector('[data-say^=rest]');b?.click();run(3);return[!!b,!!D.film]},k);
 T.log(k,'쉬기',rested);await T.shot('la_sit_'+k);await T.ev(()=>run(2.2));await T.shot('la_sit2_'+k);
 await T.ev(()=>run(6,()=>!D.film));
 await T.ev(()=>{run(1);D.UI.open('quest');run(.3)});for(const id of ['m1','m2','m3','m4']){await T.ev(id=>{document.querySelector(`[data-skip="${id}"]`)?.click();run(.3)},id);await T.wait(40)}
 await T.ev(()=>{D.UI.closeAll();D.lead('m5');run(30,()=>D.chat);run(1.5);for(let i=0;i<8&&!D.roll.offering;i++){D.roll.next(true);run(.2)}document.querySelector('#say [data-say=ok]').click();run(1.2)});
 await T.ev(()=>run(.6));await T.shot('la_r1_'+k);await T.ev(()=>run(3.2));await T.shot('la_r2_'+k);
 for(const n of [2,3,4]){await T.ev(()=>{D.film.next();run(1.1)});if(n==4){for(const t of [0,1.2,2.4]){await T.ev(t=>run(t?1.2:.1),t);await T.shot('la_r4_'+k+'_'+String(t).replace('.','_'))}}}
 T.log(k,err.join('\n')||'오류 없음')};
