// 기사로 하는 놀이가 앞 판과 똑같은지: 난수를 묶고 같은 누르기를 하며 0.25초마다 자리, HP, 용기, 경험치, 엽전을 적는다. [ROOT=옛 나무] node play.js same.js 500 300 1 '' '{"out":"new"}' → /tmp/w/same_new.json
module.exports=async T=>{const o={out:'new',page:'field',limbs:['whirl','quake','gust','dash','gore'],...JSON.parse(T.rest[0]||'{}')},errs=[],all={};T.p.on('pageerror',e=>errs.push(String(e).slice(0,400)));
 await T.p.addInitScript(()=>{let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;window.reseed=n=>{s=n}});
 for(const limb of o.limbs){await T.go(o.page,'&go&mute');
  const cuts=o.shots?[90,200,330,372,430,500,690]:[];
  all[limb]=await T.ev(({limb,cuts})=>{const pics=window.PICS=[];reseed(11);const D=DBG,L=D.L,me=D.me,out=[];const n=v=>+(+v).toFixed(3);
   L.fill(limb,0);D.start?.();
   const near=D.foes.filter(f=>f.state!=='gone').sort((a,b)=>a.i-b.i).slice(0,14);near.forEach((f,i)=>{const a=i/14*Math.PI*2,r=2+i%3;f.x=me.x+Math.cos(a)*r;f.z=me.z+Math.sin(a)*r});
   const snap=()=>out.push([n(me.x),n(me.z),n(D.hp),n(D.courage),L.P.exp,L.P.coins,near.map(f=>f.hp|0).join(','),near.map(f=>n(f.x)+n(f.z)).reduce((a,b)=>a+b,0).toFixed(2)].join('|'));
   for(let i=0;i<60*14;i++){if(i===30)D.skill(0,true);if(i===60*5)D.skill(0,false);if(i===60*6)D.skill(1);if(i===60*7)D.skill(2);if(i===60*8)D.skill(0,true);if(i===60*11)D.skill(0,false);if(i===60*11+20)D.skill(3);if(i%60===0)D.hp=D.full();D.step(1/60);D.draw(1/60);if(i%15===0)snap();if(cuts.includes(i)){D.mute=false;D.step(1/600);D.draw(.001);pics.push(document.querySelector('canvas').toDataURL('image/png'));D.mute=true}}
   return out},{limb,cuts});if(cuts.length){const l=await T.ev(()=>PICS);l.forEach((u,i)=>require('fs').writeFileSync(`/tmp/w/same_${o.out}_${limb}_${i}.png`,Buffer.from(u.split(',')[1],'base64')))}}
 require('fs').writeFileSync('/tmp/w/same_'+o.out+'.json',JSON.stringify(all));T.log(o.out,Object.fromEntries(Object.entries(all).map(([k,v])=>[k,v.length+' '+v.at(-1).slice(0,120)])),errs)}
