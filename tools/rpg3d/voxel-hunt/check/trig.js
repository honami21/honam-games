// 걸을 수 있는 곳을 돌며 한 장에 그리는 삼각형과 묶음 수의 큰 것부터
const me=D.me,W=D.W,out=[];D.mute=true;D.start();D.view.k=1;for(let i=0;i<20;i++)D.step(1/60);
for(let x=-32;x<=36;x+=11)for(let z=-30;z<=44;z+=11){const q=W.near({x,z});if(Math.hypot(q.x-x,q.z-z)>3)continue;me.safe=99;Object.assign(me,{x:q.x,z:q.z});me.y=W.height(q.x,q.z);for(const a of [0,1.57,3.14,4.71]){Object.assign(D.view,{a,ta:a,e:.42,te:.42,d:8.5,td:8.5});for(let i=0;i<4;i++)D.draw(.2);D.mute=false;D.draw(.01);D.mute=true;const r=D.R.info.render;out.push([r.triangles,r.calls,+q.x.toFixed(0),+q.z.toFixed(0),a])}}
out.sort((a,b)=>b[0]-a[0]);const m=out.map(o=>o[0]);return JSON.stringify({n:out.length,mid:m[m.length>>1],top:out.slice(0,10)})
