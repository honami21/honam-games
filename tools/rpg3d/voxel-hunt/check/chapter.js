// 1장을 처음부터 끝까지 사람처럼: 퀘스트 글을 눌러 달려가고, 저절로 싸우고, 말풍선을 넘긴다. node play.js chapter.js 1000 600 1 '' '{"lv":..}'
const bot=require('./botlib.js');
module.exports=async T=>{
  const o=JSON.parse(T.rest[0]||'{}'),t0=Date.now();let map='village',clock=0;const err=[];T.p.on('pageerror',e=>err.push(e.message));
  const open=async(m,q)=>{map=m;await T.go(m,q);await T.ev(o=>{D.start();D.view.k=1},o)};await open('village','');
  const talk=()=>T.ev(()=>{let n=0,t=0;while(D.roll.talking&&n++<40){if(D.roll.offering){const b=document.querySelector('#say [data-say=ok]');b.click();t+=run(.3);return {deal:1,t,film:!!D.film}}D.roll.next(true);t+=run(.35)}return {deal:0,t}});
  const say=(...a)=>T.log(`${String(Math.floor(clock/60)).padStart(2)}:${String(Math.floor(clock%60)).padStart(2,'0')}`,map,...a);
  const go=async id=>{/* 누르고, 닿거나 맵을 떠날 때까지 */
    const r=await T.ev(id=>{D.lead(id);const t=run(70,()=>document.querySelector('#veil').classList.contains('on')&&D.gone||D.chat||D.me.down||!D.visit&&!D.goal.on);return {t,gone:D.gone,chat:D.chat?.id,led:sessionStorage['rpg-voxel-lead']||null,pos:[+D.me.x.toFixed(1),+D.me.z.toFixed(1)]}},id);clock+=r.t;
    if(r.gone){const url=await T.ev(()=>document.body.dataset.map==='village'?(D.me.z<0?'field':'paddy'):'village');await T.ev(()=>D.L.save(true));const back={field:'&from=n',paddy:'&from=s'}[map];await open(url,url==='village'?back:'&go');await T.wait(900);clock+=2;const r2=await T.ev(()=>{const t=run(70,()=>D.chat||D.me.down||!D.visit&&!D.goal.on);return {t,chat:D.chat?.id,pos:[+D.me.x.toFixed(1),+D.me.z.toFixed(1)]}});clock+=r2.t;return r2}return r};
  const state=()=>T.ev(()=>Object.fromEntries(D.Task.mains().map(id=>[id,D.Task.state(id)+(D.Task.goals(id).map(d=>' '+d.have+'/'+d.n).join(''))])));
  const fight=async(sec,stopjs,lv)=>{await bot(T.p);const r=await T.ev(([sec,stopjs,o])=>{const keep={tree:{...D.L.P.tree},lv:D.my.lv};window.B=mkbot({limb:o.limb||'whirl',lv:Math.max(o.lv||8,D.my.lv),en:o.en??3});const stop=new Function('return '+stopjs);const t=run(sec,i=>{B.tick();return i%10===0&&stop()});B.stop();D.skill(0,false);run(.3);return {t,hp:D.hp,low:Math.round(B.low*100),deaths:B.deaths,done:!!stop()}},[sec,stopjs,o]);clock+=r.t;return r};
  for(const id of ['m1','m2','m3','m4','m5']){
    let r=await go(id);say(id,'맡기',r);let d=await talk();clock+=d.t;if(d.film){clock+=await T.ev(()=>run(40,()=>!D.film));say(id,'당산제 끝',await state());break}
    for(let k=0;k<30;k++){const st=await T.ev(id=>D.Task.state(id),id);if(st==='full'){r=await go(id);say(id,'돌아오기',r);d=await talk();clock+=d.t;break}
      if(st==='done')break;r=await go(id);if(id==='m1'){const f=await fight(6,'false');say(id,'줍기',r,f)}
      else if(id==='m2'||id==='m4'){const g=await T.ev(id=>D.Task.goals(id).map(d=>d.have),id);if(g[0]===0){const f=await fight(1,'false');const b=await T.ev(id=>{D.king.wake(D.boss);const B2=window.B;const b=D.boss;let t=0;t+=run(200,i=>{if(i%8===0&&b.state==='on'){D.target=b;}if(D.hp<D.full()*.5&&i%20===0)D.drink();if(i%40===0)D.skill(0,true);return b.state==='gone'||D.me.down});D.skill(0,false);D.target=null;run(3);return {t,hp:D.hp,down:!!D.me.down,boss:b.state,goals:D.Task.goals(id).map(d=>[d.on,d.have])}},id);clock+=b.t;say(id,'대왕',b);if(b.down){await T.ev(()=>run(8))}}else{await T.ev(()=>run(4.5));say(id,'항아리',r,await state())}}
      else if(id==='m3'){const f=await T.ev(()=>{const q=D.props.trial?.q;return q&&{x:q.x,z:q.z,r:5.2}});if(f){await bot(T.p);const x=await T.ev(([f,o])=>{window.B=mkbot({limb:o.limb||'whirl',lv:Math.max(8,D.my.lv),en:3});const t=run(50,()=>{B.tick(f);return !D.props.trial});B.stop();return {t,low:Math.round(B.low*100),have:D.Task.goals('m3')[0].have}},[f,o]);clock+=x.t;say(id,'횃불',x)}}}
  }
  say('끝',await state(),'오류',err,'걸린',Math.round((Date.now()-t0)/1000)+'s');await T.shot('end');
}
