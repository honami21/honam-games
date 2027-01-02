// 새로 온 사람이 직업을 골라 시작하기까지: REAL=1 node play.js newone.js 1280 720 1 '' '{"pick":1,"at":[2,6,11,16,21,27],"name":"nb"}' (pick 0 기사, 1 궁수, 2 마법사, 3 전사)
module.exports=async T=>{const o={pick:1,at:[2,6,11,16,21,27],name:'nb',...JSON.parse(T.rest[0]||'{}')},errs=[];T.p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,500)));T.p.on('console',m=>/404|rror/.test(m.text())&&errs.push(m.text().slice(0,200)));
 const run=s=>T.ev(([d])=>{for(let i=0;i<d*60;i++){D.step(1/60);D.draw(1/60)}},[s]),snap=async n=>{await T.ev(()=>{D.mute=false;D.step(1/600);D.draw(.001);D.mute=true});await T.snap(n)};
 const me=()=>T.ev(()=>({url:location.search,film:D.film?.constructor.name,cls:D.L.P.cls,name:D.L.P.name,lv:D.L.P.lv,pts:D.L.P.pts,left:D.L.left(),wpn:D.L.P.eq.weapon?.k,inv:D.L.P.inv.map(i=>i.k||i.i+'x'+i.n),coins:D.L.P.coins,real:D.L.P.real,body:document.body.className,data:{...document.body.dataset},chars:(JSON.parse(localStorage.getItem('rpg-voxel-save')||'{}').chars||[]).map(c=>c.cls+' '+c.lv)}));
 await T.go('village','&title');await run(3);T.log('첫 화면',await me(),await T.ev(()=>[...document.querySelectorAll('#title button')].map(b=>b.textContent)));
 await T.ev(()=>document.querySelector('#title [data-t="new"]').click());await run(2);for(let i=0;i<o.pick;i++){await T.ev(()=>document.querySelector('#title [data-t="1"]').click());await run(.6)}await run(1.2);await snap(o.name+'_pick');
 const go=T.ev(()=>document.querySelector('#title [data-t="start"]').click());
 await Promise.all([go.catch(()=>{}),T.p.waitForNavigation({timeout:8000}).catch(()=>T.log('쪽을 새로 열지 않음'))]);if(/[?&]new/.test(T.p.url()))await T.go('village','&new');T.log('시작',await me());
 let was=0,n=0;for(const s of o.at){await run(s-was);was=s;await snap(o.name+'_'+n++);if(!(await T.ev(()=>!!D.film)))break}
 T.log('장면 뒤',await me(),was);
 for(let i=0;i<40&&await T.ev(()=>!!D.film);i++)await run(1);await run(1.5);await snap(o.name+'_end');T.log('끝',await me(),errs)};
