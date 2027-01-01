// 논둑 횃불 넷을 저절로 지키기: node play.js torch.js 900 520 1 '' '["whirl",레벨,점수,강화,그림]' [몇 개]
const bot=require('./botlib.js');
module.exports=async T=>{
  const [limb,lv,points,en,pic]=JSON.parse(T.rest[0]||'["whirl",6,5,2,1]');await T.go('paddy','&go');await bot(T.p);
  T.log(await T.ev(([limb,lv,points,en])=>{D.start();D.view.k=1;for(const k of ['m1','m2'])D.Task.skip(k);for(const k of ['m3','rice','acorn'])D.Task.accept(k);D.props.dress();run(.3);window.B=mkbot({limb,lv,points,en});D.hp=D.full();return {torches:D.props.torches.map(q=>[q.s.state,q.on]),guide:document.querySelector('#guide').innerText.replace(/\n+/g,' | ')}},[limb,lv,points,en]));
  for(let k=0;k<(T.rest[1]||4);k++){
    const r=await T.ev(k=>{B.low=1;const d0=B.drank,x0=B.deaths;D.lead('m3');const t=run(40,()=>{if(D.me.down)return true;return D.props.trial});const q=D.props.trial?.q;const near=q?[q.x,q.z]:0;run(.1);return {go:+t.toFixed(1),near,hp:D.hp}},k);
    if(pic&&k===0){await T.ev(()=>{const q=D.props.trial.q;run(4,()=>{B.tick({x:q.x,z:q.z,r:5.2})})});await T.shot('p1')}
    const r2=await T.ev(()=>{const q=D.props.trial?.q;if(!q)return 'no trial';const n0=D.fell,t=run(60,()=>{B.tick({x:q.x,z:q.z,r:5.2});return !D.props.trial});B.stop();run(.2);const near=D.foes.filter(f=>f.state==='on'&&Math.hypot(f.x-D.me.x,f.z-D.me.z)<12).length;const o={t:+t.toFixed(1),on:q.on,low:Math.round(B.low*100),drank:B.drank,deaths:B.deaths,kills:D.fell-n0,near,have:D.Task.goals('m3')[0].have};run(6,()=>{B.tick()});B.stop();run(1);return o});
    if(pic&&k===0)await T.shot('p2');T.log(r,r2);
  }
  T.log(await T.ev(()=>({st:D.Task.state('m3'),rice:D.Task.goals('rice')[0].have,nut:D.Task.goals('acorn')[0].have,guide:document.querySelector('#guide').innerText.replace(/\n+/g,' | ')})));
  /* 벼 베기 */
  T.log(await T.ev(()=>{const a=D.Task.goals('rice')[0].have;D.lead('rice');const t=run(20,()=>!D.goal.on);return {t,me:[+D.me.x.toFixed(1),+D.me.z.toFixed(1)],ripe:(r=>r&&[+r.x.toFixed(1),+r.z.toFixed(1)])(D.W.ripe(D.me.x,D.me.z)),a}}));
}
