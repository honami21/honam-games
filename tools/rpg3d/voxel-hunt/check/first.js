// 정말 처음부터(REAL=1 로): 아무 도움 없이 1장을 사람처럼 해 보며, 언제 무엇이 생기는지 적는다. REAL=1 node play.js first.js 500 300 1 '' '{"limb":"whirl","seed":7,"asks":1,"max":1800}'
// 궁수로: '{"cls":"bow","limb":"rain"}', 마법사로: '{"cls":"mage","limb":"bolt"}'
// 사람의 굼뜸: 말풍선 한 장에 1.6초, 창에서 한 번 누르는 데 0.7초를 시계에 더한다
const bot=require('./botlib.js');
module.exports=async T=>{
  const o={limb:'whirl',seed:7,asks:0,max:1800,...JSON.parse(T.rest[0]||'{}')},t0=Date.now();let map='village',clock=0;const err=[],log=[];T.p.on('pageerror',e=>err.push(e.message));
  const at=()=>`${String(Math.floor(clock/60)).padStart(2)}:${String(Math.floor(clock%60)).padStart(2,'0')}`,say=(...a)=>{T.log(at(),map,...a)};
  const plant=async()=>{await bot(T.p);await T.ev(o=>{const D=DBG,L=D.L,P=L.P;window.Ev=[];window.C0=0;const tell=L.tell,lv0=tell.level;
    window.grow=()=>{let c=0;const k=o.limb,want=()=>{if(L.pt(k+'.m')<5)return k+'.m';for(const s of Object.keys(TREE.side))if(!L.pt(s)&&!L.bar(s))return s;if(L.turnOf(k)<0&&!L.bar(k+'.'+(o.turn||0)))return k+'.'+(o.turn||0);if(L.turnOf(k)>=0&&L.pt(k+'.'+L.turnOf(k))<5&&!L.bar(k+'.'+L.turnOf(k)))return k+'.'+L.turnOf(k);return k+'.m'};
      let g=0;while(L.left()>0&&g++<60){const id=want();if(!L.learn(id)){const q=['crit','cdmg','hp'].find(q=>!L.bar(q));if(!q||!L.learn(q))break;Ev.push(['점수',q]);c+=.7;continue}Ev.push(['점수',id]);c+=.7}
      while(P.pts>0){L.raise(P.pts%2?'str':'con');c+=.5}
      for(let i=P.inv.length;i--;){const it=P.inv[i];if(it?.g&&L.better(it)){Ev.push(['입음',L.itemName(it)+(it.w?' '+JSON.stringify(it.w):'')]);L.wear(i);c+=1.2;i=P.inv.length}}
      for(const [sc,ok] of [['wscroll',['weapon']],['ascroll',['armor','helm','cloak','glove','boots']]])while(L.count(sc)){const s=ok.filter(s=>P.eq[s]?.g&&P.eq[s].en<(sc==='wscroll'?6:4)).sort((a,b)=>P.eq[a].en-P.eq[b].en)[0];if(!s)break;const r=L.charm(P.eq[s],sc);if(!r)break;r.done();Ev.push(['강화',s+' +'+(P.eq[s]?.en??'깨짐')]);c+=1.6}
      if(c)c+=1.2;C0+=c;return c};
    const g0=L.give;},o)};
  const open=async(m,q)=>{map=m;await T.go(m,q);await plant();await T.ev(()=>{D.start()});clock+=3};
  const ev=async()=>{const [l,c]=await T.ev(()=>{const r=[Ev.splice(0),C0];C0=0;return r});clock+=c;if(l.length){const sum={};for(const [k,v] of l)(sum[k]||=[]).push(v);say(sum)}};
  const talk=async()=>{const r=await T.ev(()=>{let n=0,t=0;while(D.roll.talking&&n++<40){if(D.roll.offering){const b=document.querySelector('#say [data-say=ok]');b.click();t+=run(.3)+1.6;continue}D.roll.next(true);t+=run(.35)+1.6}return {t,film:!!D.film}});clock+=r.t;return r};
  const go=async id=>{const r=await T.ev(id=>{D.lead(id);let n=0;const t=run(70,()=>(n++%30===0&&D.hp<D.full()*.5&&D.potions&&!D.me.down&&D.drink(),0)||document.querySelector('#veil').classList.contains('on')&&D.gone||D.chat||D.me.down||!D.visit&&!D.goal.on);return {t,gone:D.gone,chat:D.chat?.id}},id);clock+=r.t;
    if(r.gone){const url=await T.ev(()=>document.body.dataset.map==='village'?(D.me.z<0?'field':'paddy'):'village');await T.ev(()=>D.L.save(true));const back={field:'&from=n',paddy:'&from=s'}[map];await open(url,url==='village'?back:'&go');await T.wait(600);const r2=await T.ev(()=>{const t=run(70,()=>D.chat||D.me.down||!D.visit&&!D.goal.on);return {t,chat:D.chat?.id}});clock+=r2.t;return r2}return r};
  const fell=async()=>{clock+=await T.ev(()=>run(12,()=>!D.me.down||D.gone)).catch(()=>0);await T.wait(2500);say('쓰러짐');await open('village','')};
  const st=id=>T.ev(id=>D.Task.state(id),id),me=()=>T.ev(()=>({lv:D.my.lv,exp:D.my.exp,hp:D.hp+'/'+D.full(),coins:D.my.coins,potion:D.L.count('potion'),kills:D.my.kills,deaths:D.my.deaths,wpn:D.L.itemName(D.my.eq.weapon),ac:D.L.armor(),bag:D.my.inv.filter(i=>i.g).length,tree:JSON.stringify(D.my.tree),flame:D.my.flame}));
  /* 싸우기: 그 레벨이 될 때까지, 또는 sec 초 */
  const fight=async(sec,lv,stay)=>{const t1=clock;for(let left=sec;left>0;){const r=await T.ev(([sec,lv,stay,o])=>{const P=D.my;window.B||=mkbot({limb:o.limb,raw:1,seed:o.seed});const l0=P.lv,p0=P.pts,i0=P.inv.filter(i=>i.g).length,t=run(sec,i=>{B.tick(stay);return P.lv!==l0||P.lv>=lv||P.inv.filter(i=>i.g).length!==i0&&i%30===0||D.L.left()>0&&i>60});const k=grow();return {t,lv:P.lv,up:P.lv-l0,low:Math.round(B.low*100),deaths:B.deaths}},[Math.min(left,20),lv||99,stay||null,o]);clock+=r.t;left-=Math.max(.5,r.t);if(r.up)say('Lv '+r.lv,'가장 낮은 HP '+r.low+'%','쓰러짐 '+r.deaths);await ev();if(lv&&r.lv>=lv)break}await T.ev(()=>{B.stop();run(.3)});return Math.round(clock-t1)};
  const shopping=async()=>{const r=await T.ev(()=>{const L=D.L,P=L.P,got=[];const need=15-L.count('potion');const junk=P.inv.filter(it=>it.g&&!L.better(it)&&!it.en&&L.grade(it)<4);if(junk.length)L.sellAll(junk),got.push('판 것 '+junk.length);if(need>0){const n=Math.min(need,Math.floor(P.coins*.6/15));if(n>0&&L.buy({i:'potion'},n))got.push('물약 '+n)}for(const k of Object.keys(ARMORS).filter(k=>ARMORS[k].tier===1&&ARMORS[k].slot!=='shield'&&(!!ARMORS[k].cloth===!!CLASSES[P.cls].cloth||ARMORS[k].slot in ANY_SLOT)).sort((a,b)=>ARMORS[a].price-ARMORS[b].price)){const s=ARMORS[k].slot;if(!P.eq[s]&&P.coins>=ARMORS[k].price&&L.buy({g:'a',k},1))got.push(ARMORS[k].name)}grow();return {got,coins:P.coins}});clock+=r.got.length*6;if(r.got.length)say('가게',r);await ev()};
  if(o.cls){await T.go('village','&go');await T.ev(c=>{DBG.L.recast(c)},o.cls)}await open('village','');say('시작',await me());await T.ev(()=>grow());await ev();
  const stop=()=>clock>o.max;
  const asks=async where=>{};
  if(o.asks)for(const id of ['wash','iron','doll']){if(await st(id)==='open'){const r=await go(id);await talk();say('부탁 맡음',id)}}
  for(const id of ['m1','m2','m3','m4','m5']){if(stop())break;
    const lv=await T.ev(id=>TALE.quests[id].lv,id);if((await me()).lv<lv){const m=id==='m4'||id==='m5'?'paddy':'field';if(map!==m){await T.ev(()=>{D.L.save(true)});await open(m,'&go')}const n=await fight(900,lv);say('레벨 채우기',lv,n+'초',await me())}
    let r=await go(id);let d=await talk();say('맡음',id);if(d.film){clock+=await T.ev(()=>run(40,()=>!D.film));say('당산제 끝',await me());break}await shopping();
    for(let k=0;k<40&&!stop();k++){const s=await st(id);if(s==='full'){r=await go(id);d=await talk();say('마침',id,await me());await T.ev(()=>grow());await ev();await shopping();break}if(s==='done')break;
      r=await go(id);if(await T.ev(()=>!!D.me.down)){await fell();continue}
      if(id==='m1'){await fight(7)}
      else if(id==='m2'||id==='m4'){const g=await T.ev(id=>D.Task.goals(id).map(d=>d.have),id);if(g[0]===0){if(map==='village')continue;await fight(1);const b=await T.ev(()=>{D.king.wake(D.boss);const b=D.boss;let t=0,low=1,drank=0;B.prey=b;t+=run(240,i=>{low=Math.min(low,D.hp/D.full());if(i%8===0&&b.state==='on'){if(!D.L.main())D.target=b;else if(D.close(b)<(D.my.cls==='sword'?2.2:7.5)){D.target=b;if(D.courage>20)D.skill(0,true);else D.skill(0,false)}else{D.skill(0,false);D.target=b}}if(D.hp<D.full()*.5&&i%20===0&&D.potions){D.drink();drank++}return b.state==='gone'||D.me.down});B.prey=null;D.skill(0,false);D.target=null;run(3);return {t,left:Math.round(b.hp/b.full*100),low:Math.round(low*100),drank,down:!!D.me.down,hp:D.hp}});clock+=b.t;say('우두머리',b);if(b.down){await fell();await shopping();if(b.left>30){await open(id==='m4'?'paddy':'field','&go')}if(b.left>30){const n=await fight(60);say('더 키움',await me())}}await T.ev(()=>grow());await ev()}else{clock+=await T.ev(()=>run(4.5));say('항아리에 켬',id)}}
      else if(id==='m3'){const f=await T.ev(()=>{const q=D.props.trial?.q;return q&&{x:q.x,z:q.z,r:5.2}});if(f){const x=await T.ev(([f,o])=>{window.B||=mkbot({limb:o.limb,raw:1,seed:o.seed});const t=run(60,()=>{B.tick(f);return !D.props.trial||D.me.down});B.stop();return {t,low:Math.round(B.low*100),down:!!D.me.down,have:D.Task.goals('m3')[0].have}},[f,o]);clock+=x.t;say('횃불',x);if(x.down){await fell();await shopping();continue}await T.ev(()=>grow());await ev()}}}
  }
  if(!stop()&&(await me()).lv<10){await T.ev(()=>{D.L.save(true)});await open('paddy','&go');const n=await fight(900,10);say('레벨 10까지',n+'초')}
  if(o.dump){await T.ev(()=>{D.L.save(true)});require('fs').writeFileSync('/tmp/w/knight_'+o.dump+'.json',await T.ev(()=>JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))))}
  say('끝',await me(),'오류',err,'걸린 '+Math.round((Date.now()-t0)/1000)+'s');
};
