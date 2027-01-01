// 새 글쇠: 1 2 3 4 물건, Tab 불, Q E R 스킬, F 말 걸기, 글쇠 이름이 빈 기기, 왼쪽 단추를 누른 채 달리기
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,500)));await T.go(process.env.PAGE||'field','&go&mute');await ev(()=>run(.5));
 if(process.env.PAGE!=='village'){await ev(()=>{for(const f of D.foes)f.state='gone';D.hp=20;window.used=[];const u=D.use;});
  const inv=()=>ev(()=>({keys:D.L.keys(),n:D.L.keys().map(k=>k&&D.L.count(k)),hp:D.hp,haste:+(D.my.haste||0).toFixed(0),cool:[...D.cool].map(v=>+v.toFixed(1)),flame:D.my.flame,gone:!!D.gone}));
  log('처음',await inv());await p.keyboard.press('Digit1');await ev(()=>run(.1));log('1',await inv());await p.keyboard.press('Digit2');await ev(()=>run(.1));log('2',await inv());
  await p.keyboard.press('KeyQ');await ev(()=>run(.8));log('Q',await inv());await p.keyboard.press('KeyE');await ev(()=>run(.8));log('E',await inv());await p.keyboard.press('KeyR');await ev(()=>run(.2));log('R',await inv());await p.keyboard.press('Tab');await ev(()=>run(.2));log('Tab',await inv());
  // 왼쪽 단추를 누른 채 D
  await ev(()=>run(1));await p.mouse.move(900,250);await p.mouse.down();await ev(()=>run(.3));const a=await ev(()=>[D.me.x,D.me.z]);await p.keyboard.down('KeyD');const o=await ev(()=>{const r=[];for(let i=0;i<6;i++){run(.1);r.push(D.me.act?D.me.act.move:'-')}return r});const b=await ev(()=>[D.me.x,D.me.z]);log('왼쪽+D',Math.hypot(a[0]-b[0],a[1]-b[1]).toFixed(2),o.join(''));await p.keyboard.up('KeyD');await ev(()=>run(.3));log('놓으면 커서로',await ev(()=>D.goal.on));await p.mouse.up();
  const syn=async(tag,init,c)=>{const r=await ev(([init,c])=>{const a=[D.me.x,D.me.z];const d=new KeyboardEvent('keydown',{...init,bubbles:true,cancelable:true});Object.defineProperty(d,'keyCode',{value:c});document.body.dispatchEvent(d);run(.35);const u=new KeyboardEvent('keyup',{...init,bubbles:true});Object.defineProperty(u,'keyCode',{value:c});document.body.dispatchEvent(u);run(.3);return [Math.hypot(a[0]-D.me.x,a[1]-D.me.z).toFixed(2),Object.entries(D.keys).filter(q=>q[1]).join()]},[init,c]);log(tag,r)};
  await syn('빈 이름 w',{code:'',key:'w'},87);await syn('빈 이름 ㅁ',{code:'',key:'ㅁ'},229);await syn('빈 이름 번호만',{code:'',key:'Process'},83);
  await p.keyboard.down('Control');await p.keyboard.press('KeyE');await p.keyboard.up('Control');
  // 진짜 몬스터 곁에서 왼쪽+글자판은 벤다
  await T.shot('w22_dock');}
 else{const near=await ev(()=>{const f=D.C.list.find(c=>c.rol!==undefined)||D.C.list[0];D.me.x=f.x+.9;D.me.z=f.z+.9;run(.3);return f.ko||f.name||f.id});await T.shot('w22_talk');await p.keyboard.press('KeyF');await ev(()=>run(.6));log('F 말 걸기',near,await ev(()=>({chat:!!D.chat,list:D.UI.list})));await p.keyboard.press('Escape');await ev(()=>run(.2));await p.keyboard.press('KeyK');await T.wait(200);await T.snap('w22_tree');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await T.wait(100);await p.click('[data-set=help]');await T.wait(150);await T.snap('w22_help')}
 log(errs)};
