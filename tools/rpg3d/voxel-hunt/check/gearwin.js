// 가방, 풀이, 가게, 스킬트리, 떨어진 우두머리 무기를 찍는다
module.exports=async T=>{const err=[];T.p.on('pageerror',e=>err.push('ERR '+e.message));T.p.on('requestfailed',r=>err.push('404 '+r.url().slice(-60)));T.p.on('response',r=>{if(r.status()>399)err.push(r.status()+' '+r.url().slice(-60))});
await T.go('field','&hour=10&go');
await T.ev(()=>{D.start();D.many(0);run(.3);for(const e of document.querySelectorAll('#names,#log,#banner,#task'))e.style.display='none'});
await T.ev(()=>{D.UI.open('inv');run(.2)});await T.wait(900);await T.shot('gw_inv');
const hov=async(sel,name)=>{const b=await T.p.locator(sel).first().boundingBox();if(!b){T.log('없음',sel);return}await T.p.mouse.move(b.x+b.width/2,b.y+b.height/2);await T.wait(120);await T.snap(name)};
const inv=await T.ev(()=>D.L.P.inv.map((it,i)=>[i,it.g?D.L.itemName(it)+' '+JSON.stringify(it.w||''):it.i]));T.log(inv.map(x=>x.join(' ')).join('\n'));
const pick=await T.ev(()=>{const I=D.L.P.inv,f=q=>I.findIndex(q);return {lord:f(it=>it.g==='w'&&D.L.grade(it)===4),three:f(it=>it.g&&D.L.grade(it)===3),two:f(it=>it.g==='a'&&D.L.grade(it)===2),acc:f(it=>it.g==='c'&&it.w)}});T.log(pick);
for(const k in pick)if(pick[k]>=0)await hov(`.w-inv [data-at="inv:${pick[k]}"]`,'gw_'+k);
await T.p.mouse.move(5,5);
T.log(err.join('\n')||'오류 없음')};
