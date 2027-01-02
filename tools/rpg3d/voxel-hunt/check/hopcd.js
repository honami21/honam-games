// 스페이스를 다시 쓸 때까지의 기다림: 진짜 글쇠로 누르고, 기다리는 동안은 거절, 끝날 즈음에 누른 것은 기억, 단추의 초와 그림(hopcd_<직업>.png). CLS=sword|bow|mage|tank
module.exports=async T=>{const {p,log,ev}=T,cls=process.env.CLS||'sword',errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,400)));let bad=0;const ok=(n,v,a)=>{if(!v)bad++;log(v?'ok  ':'FAIL',n,a??'')};
 await T.go(process.env.PAGE||'field','&go&mute&hour=10');await ev(()=>{for(const f of D.foes){f.state='gone'}const [cx,cz]=D.W.L.center;D.me.x=cx;D.me.z=cz;run(1);window.no=0;const Ear=D.art.g.Ear,play=Ear.play.bind(Ear);Ear.play=(n,...a)=>{if(n==='no')no++;return play(n,...a)}});
 const st=()=>ev(()=>{const b=document.querySelector('.rolls .key');return {cool:+D.cool[4].toFixed(2),num:b.children[3].textContent,sweep:parseFloat(b.children[2].style.height)||0,x:D.me.x,z:D.me.z,dash:!!D.me.dash,no,shy:b.classList.contains('shy'),back:b.classList.contains('back')}}),far=(a,b)=>+Math.hypot(a.x-b.x,a.z-b.z).toFixed(2),hit=s=>p.keyboard.press('Space').then(()=>ev(s=>run(s),s));
 const a=await st();await hit(.9);const b=await st(),want=await ev(()=>CLASSES[D.my.cls].hop);ok('첫 번째는 나간다',far(a,b)>want.far*.9,[want.name,far(a,b),'m']);ok('기다림이 선다',b.cool>want.cd-1&&b.cool<want.cd,[b.cool,b.num,b.sweep]);
 await hit(.5);const c=await st();ok('기다리는 동안은 거절(소리와 흔들림)',far(b,c)<.05&&c.no===1&&c.shy,[far(b,c),c.no,c.num]);
 const nums=[];for(let i=0;i<4;i++){nums.push((await st()).num);await ev(()=>run(.5))}log('단추의 초',nums.join(' '));
 await ev(()=>{while(D.cool[4]>.2)run(1/60)});const d=await st();await hit(.1);await ev(()=>run(.8));const e=await st();ok('끝나기 바로 앞에 누르면 기억했다가 나간다',far(d,e)>want.far*.9&&e.no===1,[d.cool,far(d,e)]);
 await ev(()=>{while(D.cool[4]>0)run(1/60);run(1/60)});const f=await st();ok('다 기다리면 단추가 비고 번쩍인다',f.num===''&&f.sweep===0&&f.back&&!f.shy,f);
 const t=await ev(()=>{D.tumble();run(.1);let n=0;while(D.cool[4]>0){run(1/60);n++}return n/60+.1});ok('다시 쓰기까지',Math.abs(t-want.cd)<.1,t.toFixed(2)+'초');
 await ev(()=>{const c=D.cool;c[1]=4.2;c[2]=7;D.tumble();run(1.4)});await ev(()=>show());await T.snap('hopcd_'+cls+(process.env.TAG||''));
 const r=await ev(()=>{const r=document.querySelector('.rolls .key').getBoundingClientRect();return [r.x,r.y,r.width,r.height]});await p.mouse.move(r[0]+r[2]/2,r[1]+r[3]/2);await p.waitForTimeout(150);log('풀이',await ev(()=>document.querySelector('.note')?.innerText.replace(/\n/g,' / ')));await T.snap('hopcd_tip_'+cls+(process.env.TAG||''));
 log(errs.length?errs:'오류 없음',bad?'FAIL '+bad:'모두 통과')};
