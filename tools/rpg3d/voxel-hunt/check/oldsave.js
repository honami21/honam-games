// 글이 없던 때에 저장한 살림으로 새 판을 열기: 본보기 장비가 한 번만 들어오고, 입은 것과 가방과 창고가 그대로인지
module.exports=async T=>{const err=[];let bad=0;T.p.on('pageerror',e=>err.push('ERR '+e.message));const ok=(n,v,m='')=>{if(!v)bad++;T.log((v?'ok   ':'FAIL ')+n,m)};
 await T.go('village','&hour=10&go');
 const key=await T.ev(()=>{const L=D.L;D.start();L.P.lv=12;L.P.eq.weapon={g:'w',k:'sword2',en:3};L.P.inv=[{i:'potion',n:12},{g:'a',k:'helm2',en:1},{g:'c',k:Object.keys(ACCS)[0]}];L.STORE.items=[{g:'w',k:'sword3',en:0},{g:'a',k:'armor3',en:2,bl:1}];L.STORE.all=true;L.save(true);window.__k=Object.keys(localStorage);return __k});T.log(key);
 const look=()=>T.ev(()=>({lv:D.L.P.lv,wpn:D.L.P.eq.weapon,inv:D.L.P.inv.map(i=>(i.i||i.k)+(i.en?'+'+i.en:'')+(i.w?'('+i.w.length+')':'')+(i.n>1?'x'+i.n:'')),store:D.L.STORE.items.map(i=>(i.i||i.k)+(i.en?'+'+i.en:'')+(i.w?'('+i.w.length+')':'')),all:D.L.STORE.all}));
 await T.ev(()=>{addEventListener('beforeunload',e=>e.stopImmediatePropagation(),true)});
 await T.p.reload();await T.ready();const a=await look();T.log(a);ok('레벨과 무기 그대로',a.lv===12&&a.wpn.k==='sword2'&&a.wpn.en===3);ok('본보기 여섯이 가방에',a.inv.length===9,a.inv.length);ok('창고에 셋 더',a.store.length===5,a.store.length);
 await T.ev(()=>D.L.save(true));await T.p.reload();await T.ready();const b=await look();ok('다시 열어도 한 번만',b.inv.length===9&&b.store.length===5,[b.inv.length,b.store.length]);T.log(err.join('\n')||'오류 없음',bad?'틀림 '+bad:'모두 맞음')};
