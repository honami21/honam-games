// 낫의 풀이(다른 가지의 글), 팔기 창, 강화 창, 스킬트리의 단계, 창고
module.exports=async T=>{const err=[];T.p.on('pageerror',e=>err.push('ERR '+e.message));T.p.on('response',r=>{if(r.status()>399)err.push(r.status()+' '+r.url().slice(-60))});
await T.go('village','&hour=10&go');await T.ev(()=>{D.start?.();run(.3);for(const e of document.querySelectorAll('#names,#log,#banner,#task'))e.style.display='none'});
const hov=async(sel,name)=>{const b=await T.p.locator(sel).first().boundingBox();if(!b){T.log('없음',sel);return}await T.p.mouse.move(b.x+b.width/2,b.y+b.height/2);await T.wait(150);await T.snap(name)};
await T.ev(()=>{D.L.wear(D.L.P.inv.findIndex(it=>it.k==='totem'));D.UI.open('inv');run(.2)});await T.wait(700);
await hov('.w-inv [data-at="inv:'+await T.ev(()=>D.L.P.inv.findIndex(it=>it.k==='scythe'))+'"]','g2_scythe');
await hov('.w-inv [data-at="eq:weapon"]','g2_worn');await T.p.mouse.move(5,5);
await T.ev(()=>{D.UI.closeAll();D.UI.open('shop','smith');document.querySelector('[data-tab=sell]').click();run(.2)});await T.wait(500);await hov('.w-shop .list [data-at="sell:8"]','g2_sell');
await T.p.mouse.move(5,5);await T.ev(()=>{D.UI.closeAll();D.UI.open('store');run(.2)});await T.wait(500);await hov('.w-store [data-at="st:1"]','g2_store');await T.p.mouse.move(5,5);
await T.ev(()=>{D.UI.closeAll();D.L.fill('whirl',0);D.UI.open('tree');run(.2)});await T.wait(900);await hov('[data-at="nd:whirl.m"]','g2_tree');
T.log(err.join('\n')||'오류 없음')};
