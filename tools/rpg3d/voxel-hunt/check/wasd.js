// WASD 가 어떤 차례 뒤에 죽는지
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,500)));await T.go(process.env.PAGE||'field','&go&mute');await ev(()=>run(.5));
 const walk=async tag=>{const o=[];for(const k of ['KeyW','KeyA','KeyS','KeyD']){const a=await ev(()=>[D.me.x,D.me.z]);await p.keyboard.down(k);const on=await ev(k=>D.keys[k],k);await ev(()=>run(.35));await p.keyboard.up(k);const b=await ev(()=>[D.me.x,D.me.z]);o.push(k[3]+':'+on+'/'+Math.hypot(a[0]-b[0],a[1]-b[1]).toFixed(2));}log(tag,o.join(' '),JSON.stringify(await ev(()=>({list:D.UI.list,any:D.UI.any,still:D.UI.still,act:D.me.act&&D.me.act.move,foc:document.activeElement.tagName,talk:!!D.roll?.talking}))));if(errs.length){log('ERR',errs.splice(0))}};
 await ev(()=>{for(const f of D.foes)f.state='gone';D.swarm?.length});
 await walk('처음');
 await p.keyboard.press('KeyK');await T.wait(200);await walk('트리 연 채');await p.keyboard.press('KeyK');await T.wait(100);await walk('K 로 닫음');
 await p.keyboard.press('KeyK');await T.wait(200);await p.keyboard.press('Escape');await T.wait(100);await walk('Esc 로 닫음');
 await p.keyboard.press('KeyK');await T.wait(200);const x=await p.$('#tree .x, .win.tree .x, [data-close]');log('close btn',!!x);const bs=await p.$$eval('.win:not([hidden]) button',b=>b.map(q=>q.outerHTML.slice(0,90)));log(bs.join('\n').slice(0,1500));
 const cl=await p.$$('.win:not([hidden]) .x, .win:not([hidden]) .close');for(const c of cl){try{await c.click({timeout:800})}catch{}}await T.wait(150);await walk('X 로 닫음');
 log(errs)};
