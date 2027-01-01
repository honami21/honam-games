// F 말 걸기, Tab 도깨비불: 진짜 글쇠로
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,400)));
 const fl=()=>ev(()=>[D.L.P.flame,document.activeElement.tagName,document.activeElement.className]);
 await T.go('village','&go&mute');await ev(()=>{run(.5);for(const k in FLAMES)D.L.P.flames[k]=2});
 log('처음',await fl());for(let i=0;i<6;i++){await p.keyboard.press('Tab');await ev(()=>run(.15));log('Tab',await fl())}
 /* 누르고 있기(되풀이) */ await p.keyboard.down('Tab');for(let i=0;i<4;i++)await p.keyboard.down('Tab');await p.keyboard.up('Tab');log('누르고 있기',await fl());
 /* 단추를 누른 뒤에도 */ await p.keyboard.press('KeyI');await ev(()=>run(.3));log('가방 연 채',await fl(),await ev(()=>D.UI.list.join()));await p.keyboard.press('Tab');log('가방에서 Tab',await fl());await p.keyboard.press('KeyI');
 await p.keyboard.press('KeyK');await p.keyboard.press('Tab');log('스킬 창에서 Tab',await fl());await p.keyboard.press('KeyK');
 await p.keyboard.press('Escape');await ev(()=>run(.2));log('설정',await ev(()=>!!document.querySelector('#w-set:not([hidden]),.set:not([hidden])')));await p.keyboard.press('Tab');log('설정에서 Tab',await fl());await p.keyboard.press('Escape');
 /* 말 걸기 */ const who=await ev(()=>{const f=D.C.list[0];const q=D.W.near({x:f.x+1,z:f.z+1});D.me.x=q.x;D.me.z=q.z;run(.6);return [f.id,f.ko]});await T.shot('w29a');await p.keyboard.press('KeyF');await ev(()=>run(1));log('F',who,await ev(()=>[D.chat?.id||null,D.roll.talking]));await T.shot('w29b');
 await p.keyboard.press('KeyF');await ev(()=>run(.5));log('F 또',await ev(()=>[D.chat?.id||null,D.roll.talking]));const f0=await fl();await p.keyboard.press('Tab');log('말하는 중 Tab',f0,await fl());
 await p.keyboard.press('KeyG');log('G 는 아무 일 없음',await ev(()=>[D.chat?.id||null,D.roll.talking]));
 log('errs',errs)};
