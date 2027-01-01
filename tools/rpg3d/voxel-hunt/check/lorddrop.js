// 우두머리 무기가 떨어지는 장면: 튀어 오름, 꽂힘, 날아와 담김, 큰 글씨. W=무기 이름
module.exports=async T=>{const err=[];T.p.on('pageerror',e=>err.push('ERR '+e.message));T.p.on('response',r=>{if(r.status()>399)err.push(r.status()+' '+r.url().slice(-60))});
const k=process.env.KIND||'totem';await T.go('field','&hour='+(process.env.H||17.6)+'&go'+(process.env.Q||''));
await T.ev(k=>{D.start();D.many(0);run(.3);for(const e of document.querySelectorAll('#names,#task'))e.style.display='none';const me=D.me;Object.assign(me,{x:-3.2,z:-17.6,yaw:Math.PI,head:Math.PI});me.y=D.W.height(me.x,me.z);run(.5);D.view.d=D.view.td=7;
 const L=D.L,item=L.inscribe({g:'w',k,en:0},'boss'),q=(it,w)=>({item:L.inscribe({...it,en:0},w),rare:1}),two=q({g:'a',k:'helm1'},'gold'),one={item:{g:'a',k:'boots1',en:0,w:[['run',5]]},rare:1};for(const d of [two,one])d.tone=L.ink(d.item);
 D.loot.spill({x:me.x+.6,y:me.y,z:me.z-3.4,tall:2,boss:true},[{item,rare:1,tone:L.ink(item),lord:1},two,one,{item:{i:'wscroll',n:1},rare:1},{coin:20}])},k);
for(const [n,s] of [['a',.35],['b',.55],['c',1.2],['d',.9],['e',.45],['f',.5]]){await T.ev(s=>run(s),s);await T.shot('ld_'+k+'_'+n)}
T.log(err.join('\n')||'오류 없음')};
