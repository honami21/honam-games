// 건너뛰기로 당산제까지 가서 장면 넷을 찍는다: node play.js rite.js 1463 823 1
module.exports=async T=>{
  await T.go('village','&back');
  T.log(await T.ev(()=>{D.start();D.view.k=1;run(1);D.UI.open('quest');run(.3);return document.querySelector('.w-quest, #w-quest')?.innerText?.slice(0,400)}));
  await T.shot('b1');
  for(const id of ['m1','m2','m3','m4']){T.log(await T.ev(id=>{const b=document.querySelector(`[data-skip="${id}"]`),r=[id,!!b,D.Task.state(id)];b?.click();run(.3);return r},id));await T.wait(50)}
  await T.shot('b2');
  T.log(await T.ev(()=>{D.UI.closeAll();D.lead('m5');const t=run(30,()=>D.chat);run(1.5);for(let i=0;i<8&&!D.roll.offering;i++){D.roll.next(true);run(.2)}return {t,chat:D.chat?.id,off:D.roll.offering,left:D.C.list.find(p=>p.id==='traveler').away}}));
  await T.shot('b3');
  T.log(await T.ev(()=>{document.querySelector('#say [data-say=ok]').click();run(1.2);return {film:!!D.film,n:D.film?.n}}));
  await T.ev(()=>run(.6));await T.shot('f1');await T.ev(()=>run(3.4));await T.shot('f1b');
  for(const n of [2,3,4]){await T.ev(()=>{D.film.next();run(1.1)});await T.shot('f'+n);await T.ev(n=>run(n==3?4.2:3.2),n);await T.shot('f'+n+'b')}
  T.log(await T.ev(()=>{const t=run(12,()=>!D.film);run(.8);return {t,film:!!D.film,st:D.Task.state('m5'),me:[D.me.x,D.me.z],log:document.querySelector('#note')?.innerText,pts:D.my.extra}}));
  await T.shot('f5');
  T.log(await T.ev(()=>{run(3);D.UI.open('quest');run(.2);return 1}));await T.shot('f6');
}
