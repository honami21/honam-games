// 사람이 주인공 앞을 가릴 때: node fade.js 이름 → 이름1..4.png
const a=process.argv[2];
require('child_process').execFileSync('node',['g.js','village','1463','823',`
window.put=(ko,back,side,da,e,d)=>{const k=D.C.list.find(p=>p.ko.includes(ko)); const A=Math.atan2(k.x-D.me.x,k.z-D.me.z); const q=window.dir??0; D.me.x=k.x-Math.sin(q)*back+Math.cos(q)*side; D.me.z=k.z-Math.cos(q)*back-Math.sin(q)*side; D.goal.on=false; D.view.a=D.view.ta=q+da; D.view.e=D.view.te=e; D.view.d=D.view.td=d; return k};
const k=put('막둥',.95,.1,0,.34,7); run(1.2); return [D.C.list.map(p=>p.ko+':'+p.fade.toFixed(2)+':'+p.size.toFixed(2)).join(' ')] @@${a}1
put('막둥',.95,.45,0,.34,7); run(1.2); return [D.C.list.map(p=>p.ko+':'+p.fade.toFixed(2)).filter(s=>!s.endsWith('0.00')).join(' ')] @@${a}2
window.dir=.5; put('꽃분',1.3,.1,0,.3,7); run(1.2); return [D.C.list.map(p=>p.ko+':'+p.fade.toFixed(2)).filter(s=>!s.endsWith('0.00')).join(' ')] @@${a}3
window.dir=0; put('촌장',1.3,.1,0,.3,7); run(1.2); return [D.C.list.map(p=>p.ko+':'+p.fade.toFixed(2)).filter(s=>!s.endsWith('0.00')).join(' ')] @@${a}4`],{stdio:'inherit'});
