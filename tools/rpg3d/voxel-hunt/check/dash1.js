// 질풍 한 번에 얼마나 나아가고 몇을 맞히는지
const P=L.P;let s=5;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;D.mute=true;D.start();L.fill('dash',0);P.hp=L.maxHP();const me=D.me,out=[];const foes=D.foes.filter(f=>f!==D.boss);
let seen=0;const sm=D.art.smite.bind(D.art);D.art.smite=(c,l,m,o={})=>{const n=c.seen.size,d=sm(c,l,m,o);seen+=c.seen.size-n;return d};
const q=D.W.near({x:AT[0],z:AT[1]});me.x=q.x;me.z=q.z;for(let i=0;i<60;i++)D.step(1/60);
for(let k=0;k<26;k++){D.courage=100;D.hp=L.maxHP();const live=foes.filter(f=>f.state==='on'&&f.hp>0);live.sort((a,b)=>D.close(a)-D.close(b));const f=live[0];if(!f)break;const a=Math.atan2(f.x-me.x,f.z-me.z);D.art.g.aim=()=>a;const x=me.x,z=me.z,near=live.filter(f=>D.close(f)<5).length,h0=seen;D.skill(0,true);D.step(1/60);D.skill(0,false);for(let i=0;i<34;i++)D.step(1/60);out.push([+Math.hypot(me.x-x,me.z-z).toFixed(1),near,seen-h0,+D.close(f).toFixed(1)].join('/'))}
return out.join(' ')
