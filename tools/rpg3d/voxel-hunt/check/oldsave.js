// 옛 저장으로 새 판을 열기: 글이 없던 때(all: true), 직업이 하나이던 때(all: 2). 입은 것과 가방과 창고가 그대로인지, 본보기 장비가 직업마다 한 번만 들어오는지, 새 직업부터 앉는지
module.exports=async T=>{const err=[];let bad=0;T.p.on('pageerror',e=>err.push('ERR '+e.message));const ok=(n,v,m='')=>{if(!v)bad++;T.log((v?'ok   ':'FAIL ')+n,m)};
 const look=()=>T.ev(()=>({cls:D.L.P.cls,lv:D.L.P.lv,wpn:D.L.P.eq.weapon,inv:D.L.P.inv.map(i=>(i.i||i.k)+(i.en?'+'+i.en:'')+(i.w?'('+i.w.length+')':'')+(i.n>1?'x'+i.n:'')),store:D.L.STORE.items.map(i=>(i.i||i.k)+(i.en?'+'+i.en:'')+(i.w?'('+i.w.length+')':'')),all:D.L.STORE.all}));
 const again=async f=>{await T.ev(()=>{addEventListener('beforeunload',e=>e.stopImmediatePropagation(),true);addEventListener('pagehide',e=>e.stopImmediatePropagation(),true)});await T.ev(f=>{D.L.save(true);const k='rpg-voxel-save',d=JSON.parse(localStorage.getItem(k));const n=(new Function('return '+f))()(d);Storage.prototype.setItem.call(localStorage,k,JSON.stringify(n||d));D.L.P.__no=1;Storage.prototype.setItem=()=>{}},String(f));await T.p.reload();await T.ready();return look()};
 for(const all of ['true','2']){
  await T.go('village','&hour=10&go');await T.ev(()=>{D.start();D.L.save(true)});
  const a=await again(`d=>{const c={...d.chars[0],cls:'sword',lv:12,eq:{weapon:{g:'w',k:'sword2',en:3}},inv:[{i:'potion',n:12},{g:'a',k:'helm2',en:1}]};delete c.sample;delete c.real;d.chars=[c];d.at=0;d.store={items:[{g:'w',k:'sword3',en:0},{g:'a',k:'armor3',en:2,bl:1}],coins:7,all:${all}}}`);
  T.log('all: '+all,a);ok('새 직업부터 앉는다',a.cls==='bow');ok('궁수의 본보기 여섯',a.inv.filter(x=>x.includes('(')).length===6);ok('창고에 궁수의 셋이 더',a.store.length===5,a.store.length);ok('궁수도 들어왔다고 적음',a.all.bow===1&&typeof a.all==='object',a.all);
  const b=await again(`d=>{d.at=0}`);T.log('기사로',b);ok('기사의 레벨과 무기 그대로',b.cls==='sword'&&b.lv===12&&b.wpn.k==='sword2'&&b.wpn.en===3);
  ok('기사의 본보기는 받은 적이 없을 때만',b.inv.filter(x=>x.includes('(')).length===(all==='true'?6:0),b.inv.length);ok('창고',b.store.length===(all==='true'?8:5),b.store.length);
  const c=await again(`d=>{}`);ok('다시 열어도 한 번만',c.inv.length===b.inv.length&&c.store.length===b.store.length,[c.inv.length,c.store.length])}
 T.log(err.join('\n')||'오류 없음',bad?'틀림 '+bad:'모두 맞음')};
