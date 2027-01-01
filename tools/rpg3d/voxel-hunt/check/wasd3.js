// WASD: 강화, 가방에서 끌어 놓기, 설정과 소리 막대, 상점과 창고, 말 걸기, 맵 옮기기 뒤
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,700)));await T.go('village','&go&mute');await ev(()=>run(.5));
 const walk=async(tag)=>{const o=[];for(const k of ['KeyW','KeyA','KeyS','KeyD']){const a=await ev(()=>[D.me.x,D.me.z]);await p.keyboard.down(k);const on=await ev(k=>D.keys[k],k);await ev(()=>run(.35));await p.keyboard.up(k);const b=await ev(()=>[D.me.x,D.me.z]);o.push(k[3]+':'+on+'/'+Math.hypot(a[0]-b[0],a[1]-b[1]).toFixed(2));}log(tag,o.join(' '),JSON.stringify(await ev(()=>({list:D.UI.list,any:D.UI.any,still:D.UI.still,chat:!!D.chat,film:!!D.film,foc:document.activeElement.tagName+(document.activeElement.type||'')}))));if(errs.length){log('ERR',errs.splice(0))}};
 await walk('마을 처음');
 await p.keyboard.press('Escape');await T.wait(150);const s=await p.$('input[type=range]');const bb=await s.boundingBox();await p.mouse.click(bb.x+bb.width*.6,bb.y+bb.height/2);await T.wait(100);await p.keyboard.press('Escape');await T.wait(150);await walk('설정에서 소리 막대 뒤 Esc');
 await p.keyboard.press('Escape');await T.wait(150);await p.mouse.click(bb.x+bb.width*.5,bb.y+bb.height/2);const x=await p.$$('.x');for(const c of x){try{if(await c.isVisible())await c.click({timeout:500})}catch{}}await T.wait(150);await walk('설정을 X 로');
 // 강화
 await p.keyboard.press('KeyI');await T.wait(200);const sc=await p.$$('.win .bag .slot');log('slots',sc.length);const ids=await ev(()=>[...document.querySelectorAll('.win .bag .slot')].map(s=>s.dataset.at+':'+(s.getAttribute('aria-label')||'')).slice(0,40));log(ids.join(' | ').slice(0,900));
 const give=await ev(()=>{const o=[];for(const q of D.L.P.bag||[])o.push(JSON.stringify(q));return o.join(' ').slice(0,900)});log(give);
 log(errs)};
