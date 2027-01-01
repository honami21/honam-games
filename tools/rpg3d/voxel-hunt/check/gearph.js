// 휴대폰: 가방에서 장비를 꾹 누르면 풀이가 화면 안에 들어오고, 손을 떼어도 다음에 누를 때까지 남는지. 끌리거나 입지 않는지
module.exports=async T=>{const err=[];T.p.on('pageerror',e=>err.push('ERR '+e.message));const tag=process.env.TAG||'gp',c=await T.p.context().newCDPSession(T.p);let bad=0;
 await T.go('village','&hour=10&go');await T.ev(()=>{D.start?.();run(.3);D.UI.open('inv');run(.2)});await T.wait(500);
 const n=await T.ev(()=>D.L.P.inv.map((it,i)=>it.g&&it.w?.length?i:-1).filter(i=>i>=0)),eq=()=>T.ev(()=>JSON.stringify([D.L.P.eq.weapon,D.L.P.inv.length])),e0=await eq();
 const look=()=>T.ev(()=>{const r=e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom].map(Math.round)};const o=[...document.querySelectorAll('.note')].filter(e=>e.offsetWidth).map(r);return{notes:o,in:o.length&&o.every(b=>b[0]>=0&&b[1]>=0&&b[2]<=innerWidth&&b[3]<=innerHeight)}});
 const hold=async(x,y)=>{await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await T.wait(620);const a=await look();await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});return a};
 let k=0;for(const at of [...n.map(i=>'inv:'+i),'eq:weapon']){const s='.w-inv [data-at="'+at+'"]',b=await T.p.locator(s).first().boundingBox();const a=await hold(b.x+b.width/2,b.y+b.height/2);k++;if(k<=3||at==='eq:weapon')await T.snap(tag+k);if(!a.in)bad++;T.log(at,a)}
 await T.wait(3300);const l=await look();if(!l.notes.length)bad++;T.log('손을 떼고 3.3초 뒤',l);if(await eq()!==e0)bad++;T.log('입은 것 그대로',await eq()===e0);
 await T.p.touchscreen.tap(8,T.p.viewportSize().height-8);await T.wait(150);const z=await look();if(z.notes.length)bad++;T.log('다른 데를 누르면',z.notes.length);T.log(err.join('\n')||'오류 없음',bad?'틀림 '+bad:'모두 맞음')};
