// 작은 하늘: 시각마다 구석만 크게, 그리고 풀이
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,500)));
 const pg=process.env.PAGE||'village',nm=process.env.NAME||'dial',W=+process.env.W||420,H=+process.env.H||190;
 await T.go(pg,'&go&mute');await ev(()=>run(1));const vw=await ev(()=>innerWidth);
 for(const h of [4.6,6.2,9,12.2,17.6,18.9,21,0,3.4]){await ev(h=>{D.W.hour=D.my.hour=h;D.W.paint();run(.12);show()},h);await p.screenshot({path:`/tmp/w/${nm}-${String(h).replace('.','_')}.png`,clip:{x:vw-W,y:0,width:W,height:H}})}
 const r=await ev(()=>{const b=document.querySelector('#dial').getBoundingClientRect();return[b.x,b.y,b.width,b.height,[...document.querySelectorAll('.q')].map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height]})]});log(r);
 for(const [h,n] of [[21.2,'night'],[9,'day'],[3.9,'late'],[18.6,'dusk']]){await ev(h=>{D.W.hour=D.my.hour=h;D.W.paint();run(.12)},h);if(process.env.TAP)await p.touchscreen.tap(r[0]+r[2]/2,r[1]+r[3]/2);else{await p.mouse.move(600,500);await p.mouse.move(r[0]+r[2]/2,r[1]+r[3]/2)}await p.waitForTimeout(120);log(n,await ev(()=>{const a=document.querySelector('#about'),b=a.getBoundingClientRect();return[a.hidden,a.innerText,b.x,b.y,b.width,b.height]}));await ev(()=>show());await p.screenshot({path:`/tmp/w/${nm}-tip-${n}.png`,clip:{x:Math.max(0,vw-W-120),y:0,width:Math.min(vw,W+120),height:H+40}});if(process.env.TAP)await p.waitForTimeout(2700)}
 log('errs',errs)};
