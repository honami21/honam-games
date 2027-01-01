// 긴 무기를 든 채 쓰러지기: 앞 옆에서. 그리고 화면에 남은 흰 물방울이 무엇인지
module.exports=async T=>{const err=[];T.p.on('pageerror',e=>err.push('ERR '+e.message));const k=process.env.K||'totem';
 await T.go('field','&go&mute&hour=12');
 await T.ev(k=>{D.start();D.many(0);run(.2);for(const e of document.querySelectorAll('#names,#log,#task,#dock,#menu,#dial'))e.style.display='none';D.L.P.eq.weapon={g:'w',k,en:0,w:[]};const me=D.me;Object.assign(me,{x:-3.2,z:-17.6,yaw:Math.PI,head:Math.PI});me.y=D.W.height(me.x,me.z);run(1);D.view.d=D.view.td=3.6;D.view.a=D.view.ta=2.2;D.view.e=D.view.te=.2;run(.3)},k);
 T.log(await T.ev(()=>{const o=[];for(const [x,y] of [[590,430],[588,436],[590,425]]){const e=document.elementFromPoint(x,y);o.push(e&&(e.id||e.className||e.tagName)+' < '+(e.parentElement?.id||e.parentElement?.className))}for(const e of document.body.querySelectorAll('*')){const b=e.getBoundingClientRect();if(b.width>20&&b.width<140&&b.height>20&&b.left<590&&b.right>590&&b.top<430&&b.bottom>430)o.push(e.tagName+'#'+e.id+'.'+e.className+' '+[b.left,b.top,b.width,b.height].map(Math.round))}return o}));
 for(const [i,t] of [[0,.14],[1,.16],[2,.30],[3,1.4]]){if(!i)await T.ev(()=>{D.H.act('fall')});await T.ev(t=>run(t),t);await T.shot('fs_'+k+'_'+i)}
 T.log(k,err.join('\n')||'오류 없음')};
