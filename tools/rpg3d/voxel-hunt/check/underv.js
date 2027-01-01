// 질풍으로 논둑을 넘을 때 몸이 땅에 얼마나 잠기는지: 둑마다 마주 보고 돌진
const P=L.P,me=D.me,W=D.W;D.mute=true;D.start();L.fill('dash',2);P.hp=L.maxHP();for(const f of D.foes){f.state='gone';f.t=-1e9}let worst=[],n=0;
for(let t=0;t<160;t++){const x0=-30+Math.random()*40,z0=-28+Math.random()*60,q=W.near({x:x0,z:z0});me.x=q.x;me.z=q.z;me.y=W.height(q.x,q.z);me.speed=0;me.act=null;me.dash=null;const a=Math.random()*6.283;D.art.g.aim=()=>a;D.courage=100;D.skill(0,true);D.step(1/60);D.skill(0,false);let low=0,at=null;for(let i=0;i<50;i++){D.step(1/60);const d=W.height(me.x,me.z)-me.y;if(d>low){low=d;at=[me.x,me.z,i]}}n++;if(low>.2)worst.push([+low.toFixed(2),...at.map(v=>+v.toFixed(1))])}
worst.sort((a,b)=>b[0]-a[0]);return n+'번 가운데 20cm 넘게 잠긴 것 '+worst.length+' / '+JSON.stringify(worst.slice(0,10))
