// 고치기 앞뒤의 같은 순간을 찍는다: ROOT=… TAG=a node play.js twice.js 1280 720 1 '' 장면[,장면]. three 가 쓰는 난수는 따로 세어, 물건 수가 달라도 떼가 같은 자리에 선다
const bot=require('./botlib.js'),tag=process.env.TAG||'a';
module.exports=async T=>{
  await T.p.addInitScript(()=>{let s=7,u=99;window.__seed=v=>{s=v;window.__plain=true};Math.random=()=>{if(!window.__plain&&/three\.module/.test(new Error().stack.split('\n')[2]||''))return(u=(u*16807)%2147483647)/2147483647;return(s=(s*16807)%2147483647)/2147483647};Storage.prototype.setItem=function(){}});
  const go0=T.go;T.go=async(...x)=>{await go0(...x);await T.ev(()=>__seed(7))};
  const snap=async n=>{await T.ev(()=>show());await T.snap(`c_${n}_${tag}`);T.log(n)};
  const S={
    async v1(){await T.go('village','&go');await T.ev(()=>{D.start();D.view.k=1;run(1)});await snap('v1');await T.ev(()=>{D.view.a=D.view.ta+=1.9;run(.5)});await snap('v1b')},
    async v2(){await T.go('village','&go&night');await T.ev(()=>{D.start();D.view.k=1;D.W.nightTo=1;run(8)});await snap('v2');await T.ev(()=>{D.view.a=D.view.ta-=1.6;run(.5)});await snap('v2b')},
    async v3(){await T.go('village','&go');await T.ev(()=>{D.start();D.view.k=1;run(.3);const w=D.W.L.house?.smithy||D.W.L.house?.home||{x:6,z:6};D.me.x=w.x-5;D.me.z=w.z+1;run(.6);D.view.a=D.view.ta=Math.atan2(w.x-D.me.x,w.z-D.me.z)+Math.PI;run(1.2)});await snap('v3')},
    async v4(){await T.go('village','&go');await T.ev(()=>{D.start();D.view.k=1;run(1);D.H.melt=.42});await snap('v4')},
    async v5(){await T.go('village','&go');const k=await T.ev(()=>{D.start();D.view.k=1;run(.3);const L=D.W.L.house,all=Object.entries(L).filter(([k,o])=>o.x!==undefined).map(([k,o])=>[k,o.x,o.z,o.face]);const [k,x,z]=all.find(a=>/inn|shop|store|chief|home/.test(a[0]))||all[0];const q=D.W.near({x:x-1,z:z-4.5});D.me.x=q.x;D.me.z=q.z;D.view.a=D.view.ta=Math.atan2(x-q.x,z-q.z);run(1.6);return[k,x,z,q,all.map(a=>a[0])]});T.log(k);await snap('v5')},
    async v6(){await T.go('village','&go');await T.ev(()=>{D.start();D.view.k=1;run(.3);const p=D.C.list?.[2]||Object.values(D.C.of||{})[2];if(p){const q=D.W.near({x:p.x+Math.sin(p.yaw||0)*1.2,z:p.z+Math.cos(p.yaw||0)*1.2});D.me.x=q.x;D.me.z=q.z;D.view.a=D.view.ta=Math.atan2(p.x-q.x,p.z-q.z)+.1}run(1.6)});await snap('v6')},
    async f4(){await T.go('field','&go');await T.ev(()=>{D.start();D.view.k=1;run(.3);const c=Object.entries(D.W.L.put).find(([k])=>k.startsWith('cliff'))[1].slice().sort((a,b)=>Math.hypot(a[0]-D.me.x,a[1]-D.me.z)-Math.hypot(b[0]-D.me.x,b[1]-D.me.z))[0];const q=D.W.near({x:c[0]*.86,z:c[1]*.86});D.me.x=q.x;D.me.z=q.z;D.view.a=D.view.ta=Math.atan2(c[0]-q.x,c[1]-q.z);run(1.6)});await snap('f4')},
    async f1(){await T.go('field','&go');await T.ev(()=>{D.start();D.view.k=1;run(1)});await snap('f1');await T.ev(()=>{D.view.a=D.view.ta+=2.4;run(.6)});await snap('f1b')},
    async f2(){await T.go('field','&go');await bot(T.p);await T.ev(()=>{D.start();D.view.k=1;const g=D.props.gong,q=D.W.near({x:g.x+4,z:g.z-4});D.me.x=q.x;D.me.z=q.z;window.B=mkbot({limb:'whirl',lv:12,en:4,seed:5});D.hp=D.full();run(.6);D.drive.begin();run(18,()=>{B.tick();D.hp=D.full()})});await snap('f2');await T.ev(()=>run(2.3,()=>{B.tick();D.hp=D.full()}));await snap('f2b')},
    async f3(){await T.go('field','&go');await T.ev(()=>{D.start();D.view.k=1;const b=D.boss,q=D.W.near({x:b.x-4.5,z:b.z+3});D.me.x=q.x;D.me.z=q.z;run(.5);D.view.a=D.view.ta=Math.atan2(b.x-D.me.x,b.z-D.me.z)+Math.PI;run(3.4,()=>{D.hp=D.full()})});await snap('f3')},
    async p1(){await T.go('paddy','&go');await T.ev(()=>{D.start();D.view.k=1;run(1)});await snap('p1');await T.ev(()=>{D.view.a=D.view.ta+=2.2;run(.6)});await snap('p1b')},
    async p2(){await T.go('paddy','&go');await bot(T.p);await T.ev(()=>{D.start();D.view.k=1;const g=D.props.gong,q=D.W.near({x:g.x+4,z:g.z-4});D.me.x=q.x;D.me.z=q.z;window.B=mkbot({limb:'quake',lv:12,en:4,seed:5});D.hp=D.full();run(.6);D.drive.begin();run(20,()=>{B.tick();D.hp=D.full()})});await snap('p2')},
    async p3(){await T.go('paddy','&go&night');await T.ev(()=>{D.start();D.view.k=1;D.W.nightTo=1;const b=D.boss,q=D.W.near({x:b.x-5,z:b.z+3});D.me.x=q.x;D.me.z=q.z;run(.5);D.view.a=D.view.ta=Math.atan2(b.x-D.me.x,b.z-D.me.z)+Math.PI;run(6,()=>{D.hp=D.full()})});await snap('p3')},
    async h1(){await T.go('hunt','');await T.ev(()=>{run(.2)});await snap('h1')},
    async h2(){await T.go('hunt','&go');await T.ev(()=>{D.start();D.view.k=1;run(6,()=>{D.hp=100})});await snap('h2')},
  };
  for(const n of T.rest[0].split(','))await S[n]();
}
