// 마을 부탁 여섯을 맡고 마쳐 보상을 받고, 가게 사람의 단추를 눌러 본다: node play.js asks.js 1280 720 1
module.exports=async T=>{
  await T.go('village','&back');
  const r=await T.ev(()=>{D.start();D.view.k=1;run(.3);const Q=D.Task,P=D.L.P,out=[];
    for(const id of ['iron','doll','rice','wash','acorn','gong']){
      const q=Q.tale(id),g=D.C.list.find(p=>p.id===q.by);const t0=D.L.P.exp,c0=P.coins,lv0=P.lv,inv0=Object.fromEntries(P.inv.filter(x=>x.i).map(x=>[x.i,x.n])),acc0=P.inv.filter(x=>x.g==='c').length;
      D.call(g);const s=run(40,()=>D.roll.talking);let k=0;const first=document.querySelector('#say').innerText.replace(/\n+/g,' | ');while(D.roll.talking&&k++<20){D.roll.next(true);run(.1)}
      const st=Q.state(id);P.quest.on[id]&&(P.quest.on[id].n=q.goals.map(d=>d.n));D.props.dress();run(.5);const sign=Q.state(id);
      D.call(g);run(4,()=>D.roll.talking);k=0;let txt='';while(D.roll.talking&&k++<20){if(D.roll.offering)txt=document.querySelector('#say').innerText.replace(/\n+/g,' | ');D.roll.next(true);run(.1)}
      const bag=P.inv.filter(x=>x.i&&x.n!==(inv0[x.i]||0)).map(x=>x.i+'+'+(x.n-(inv0[x.i]||0)));
      out.push([id,'걸어간 초 '+s.toFixed(1),st,sign,Q.state(id),'Lv '+lv0+'→'+P.lv,'엽전 +'+(P.coins-c0),bag.join(),'장신구 +'+(P.inv.filter(x=>x.g==='c').length-acc0),txt].join(' / '));}
    return out.join('\n')});
  T.log(r);
  /* 가게 단추: 첫마디에서 바로, 그리고 부탁이 보일 때 */
  T.log(await T.ev(()=>{const Q=D.Task;const out=[];for(const id of ['granny','smithy','keeper']){for(const k of ['acorn','iron','gong']){delete D.L.P.quest.done[k]}D.props.dress();D.UI.closeAll();const g=D.C.list.find(p=>p.id===id);D.call(g);run(40,()=>D.roll.talking);run(.1);const b=document.querySelector('#say.on [data-say=shop]');out.push([id,b&&b.innerText,(b?.click(),run(.3),D.UI.list.join()),'말하는 중 '+D.roll.talking]);D.UI.closeAll();D.roll.hush();}return out}));
}
