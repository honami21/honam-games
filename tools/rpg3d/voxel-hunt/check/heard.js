// 걷고 싸우는 동안 어떤 소리가 몇 번 불리는지, 없는 이름을 부르지 않는지: node play.js heard.js 400 240 1 '&go' '{"map":"field","sec":30,"lv":5}'
const bot=require('./botlib.js'),fs=require('fs');
module.exports=async T=>{const o={map:'field',sec:30,lv:5,...JSON.parse(T.rest[0]||'{}')};T.p.on('pageerror',e=>T.log('pageerror',String(e).slice(0,500)));await T.go(o.map,'');await bot(T.p);
const have=new Set([...fs.readFileSync('/home/user/honam-games/rpg3d/voxel/hunt/sound.js','utf8').matchAll(/(?:^|[\s,{/])'?([\w-]+)'?: (?:s|\(\)) => /g)].map(m=>m[1]));
const r=await T.ev(async o=>{const {Ear}=await import('/rpg3d/voxel/hunt/sound.js'),n={};Ear.play=(k,s,l)=>{n[k]=(n[k]||0)+1};D.start();run(.5);const W=D.W,g={};for(let i=0;i<4000;i++){const x=(Math.random()-.5)*80,z=(Math.random()-.5)*100;if(W.blocked(x,z))continue;const k=W.sole(x,z);g[k]=(g[k]||0)+1}
 if(o.map==='village'){const pts=o.pts||[[1.2,11.6],[1.9,-21],[0,0],[-4.4,-6],[1.3,20],[8,-30]];g.at=pts.map(([x,z])=>[x,z,W.sole(x,z)]);for(const [x,z] of pts){const q=W.near({x,z});D.rally(q);run(8,()=>!D.goal.on)}}
 else{if(o.trial){D.L.P.hp=9e5;D.trial.begin();D.trial.t=100}const B=mkbot({limb:'whirl',lv:o.lv,seed:3});for(let i=0;i<o.sec;i++){D.hp=9e5;run(1,()=>{B.tick()})}B.stop()}return {n,g}},o);
T.log(r.g);T.log(Object.entries(r.n).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(', '));T.log('없는 이름:',Object.keys(r.n).filter(k=>!have.has(k)));};
