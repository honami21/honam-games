// 국밥 배달을 가장 짧은 길로: 사람마다 걸린 초와 남은 초. node play.js soup.js 900 520 1
module.exports=async T=>{
  await T.go('village','&back');
  T.log(await T.ev(()=>{D.start();D.view.k=1;run(.5);D.lead('soup');const t=run(40,()=>D.chat);run(1);for(let i=0;i<8&&!D.roll.offering;i++){D.roll.next(true);run(.2)}document.querySelector('#say [data-say=ok]').click();run(.6);return {t,left:D.Task.left('soup'),trays:D.props.trays.length}}));
  await T.shot('s1');
  const out=await T.ev(()=>{const o=[];for(let k=0;k<3;k++){D.lead('soup');const v=D.visit?.id;const t=run(40,()=>D.chat&&D.chat.id===v);o.push([v,+t.toFixed(1),+(D.Task.left('soup')||0).toFixed(1),document.querySelector('#say').innerText.replace(/\n+/g,' ')]);if(k===0)window.k1=1;run(.3)}return o});T.log(out);
  await T.ev(()=>run(.5));await T.shot('s2');
  T.log(await T.ev(()=>{D.lead('soup');const t=run(40,()=>D.chat&&D.chat.id==='host');run(1);for(let i=0;i<8&&!D.roll.offering;i++){D.roll.next(true);run(.2)}return {t,st:D.Task.state('soup')}}));
  await T.shot('s3');
  T.log(await T.ev(()=>{document.querySelector('#say [data-say=ok]').click();run(.3);return D.Task.state('soup')}));
}
