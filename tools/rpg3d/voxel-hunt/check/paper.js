// node play.js paper.js 가로 세로 배율 ['&phone'] 이름. 화면 크기마다: 하는 일, 말풍선과 맡을 것, 퀘스트 창, 몰이 의뢰 물음과 재는 막대, 성적표
module.exports=async T=>{
  const tag=T.rest[0]||'a';
  await T.go('village','&back');
  await T.ev(()=>{D.start();D.view.k=1;run(.5);D.lead('m1');run(30,()=>D.chat);run(1);for(let i=0;i<8&&!D.roll.offering;i++){D.roll.next(true);run(.2)}});await T.shot(tag+'1');
  await T.ev(()=>{document.querySelector('#say [data-say=ok]').click();run(.2);for(const k of ['wash','doll','iron','gong','soup'])D.Task.accept(k);D.props.dress();D.part();run(.6)});await T.ev(()=>{D.UI.open('quest');run(.3)});await T.wait(60);await T.shot(tag+'2');
  await T.ev(()=>{D.UI.closeAll();D.lead('wash');});
  await T.go('field','&go');
  await T.ev(()=>{D.start();D.view.k=1;run(.4);const g=D.props.gong;const q=D.W.near({x:g.x+2,z:g.z-2});D.me.x=q.x;D.me.z=q.z;run(.5);D.call(g);run(5);});await T.wait(60);await T.shot(tag+'3');
  await T.ev(()=>{D.UI.closeAll?.();const b=[...document.querySelectorAll('button')].find(b=>/징 치기/.test(b.textContent)&&b.offsetParent);b?.click()});await T.wait(350);await T.ev(()=>{run(12,()=>{D.hp=90;D.skill(0,true)});D.skill(0,false)});await T.shot(tag+'4');
  await T.ev(()=>{D.hp=90;D.drive.t=59.8;run(3.2,()=>{D.hp=90})});await T.shot(tag+'5');
}
