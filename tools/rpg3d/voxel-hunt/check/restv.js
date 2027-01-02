// 쉬는 장면만 몇 순간: HOUR, AT=0.6,2.5,4 NAME. 휴대폰이면 탭으로 건너뛰기도
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,600)));
 const nm=process.env.NAME||'nap',at=(process.env.AT||'.7,2.6,3.9').split(',').map(Number);await T.go(process.env.MAP||'village','&go&mute&hour='+(process.env.HOUR||21.5));
 await ev(()=>{run(1);const h=D.C.list.find(q=>q.id==='host'||q.id==='ricecook');D.me.x=h.x+Math.sin(h.face)*1.9;D.me.z=h.z+Math.cos(h.face)*1.9;run(.3);D.call(h);run(1.6);document.querySelector('[data-say=shop]')?.click();run(1.6)});await T.shot(nm+'-say');
 log(await ev(()=>{const b=document.querySelector('#say').getBoundingClientRect();return[b.x,b.y,b.width,b.height,innerWidth,innerHeight]}));
 await ev(()=>{document.querySelector('[data-say^=rest]').click();run(.5)});let t=0;for(const a of at){await ev(s=>run(s),a-t);t=a;await T.shot(nm+'-'+String(a).replace('.','_'))}
 if(process.env.SKIP){await ev(()=>document.querySelector('#film').click());await ev(()=>run(.6));log('건너뜀',await ev(()=>[!!D.film,D.W.hour,document.querySelector('#film').hidden]));}
 else {await ev(()=>run(4));log('끝',await ev(()=>[!!D.film,D.W.hour]))}await ev(()=>run(1));await T.shot(nm+'-end');log('errs',errs)};
