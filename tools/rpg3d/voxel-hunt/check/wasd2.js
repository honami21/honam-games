// WASD: 스킬을 다 비운 기사, 오른쪽 단추, 강화, 물약, 마우스로 달리던 중
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,600)));await T.go(process.env.PAGE||'field','&go&mute');await ev(()=>run(.5));
 const walk=async(tag,keep)=>{const o=[];for(const k of ['KeyW','KeyA','KeyS','KeyD']){const a=await ev(()=>[D.me.x,D.me.z]);await p.keyboard.down(k);const on=await ev(k=>D.keys[k],k);await ev(()=>run(.35));await p.keyboard.up(k);const b=await ev(()=>[D.me.x,D.me.z]);o.push(k[3]+':'+on+'/'+Math.hypot(a[0]-b[0],a[1]-b[1]).toFixed(2));}log(tag,o.join(' '),JSON.stringify(await ev(()=>({list:D.UI.list,any:D.UI.any,still:D.UI.still,act:D.me.act&&D.me.act.move,fire:D.fire,spell:D.spell,main:D.L.main()}))));if(errs.length){log('ERR',errs.splice(0))}};
 if(process.env.EMPTY!=='0')await ev(()=>{for(const f of D.foes)f.state='gone'});
 log('tree fns',await ev(()=>Object.keys(D.L).join(' ')));
 await ev(()=>{D.L.prune()});log(await ev(()=>[D.L.title(),D.L.main(),D.L.spent()]));
 await walk('비운 뒤');
 await p.mouse.move(800,300);await p.mouse.down({button:'right'});await ev(()=>run(.3));await walk('오른쪽 누른 채');await p.mouse.up({button:'right'});await walk('오른쪽 놓은 뒤');
 await p.mouse.down();await ev(()=>run(.3));await walk('왼쪽 누른 채');await p.mouse.up();await walk('왼쪽 놓은 뒤');
 await p.mouse.click(1000,250);await walk('한 번 찍은 뒤');
 for(const k of ['Digit1','Digit2','Digit3','Space','KeyQ','KeyE','KeyG','KeyF']){await p.keyboard.press(k);await ev(()=>run(.2));await walk(k+' 바로 뒤');}
 await p.keyboard.down('Control');await p.mouse.down();await p.mouse.move(900,300,{steps:5});await walk('Ctrl+왼쪽 누른 채');await p.mouse.up();await p.keyboard.up('Control');await walk('Ctrl 놓은 뒤');
 log(errs)};
