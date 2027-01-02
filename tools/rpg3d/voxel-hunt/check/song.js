// 곡: 마을, 필드, 떼, 우두머리, 다시 필드. 내보내는 소리를 붙들어 크기를 잰다
module.exports=async T=>{const {p,log,ev}=T,errs=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,500)));p.on('requestfailed',r=>errs.push('fail '+r.url().slice(-60)));const pg=process.env.PAGE||'field';await T.go(pg,'&go');
 await p.mouse.click(700,300);await T.wait(200);
 // 실제 시간으로 돌린다
 await ev(()=>{D.mute=true;let last=performance.now();window.tickT=setInterval(()=>{const n=performance.now(),dt=Math.min(.1,(n-last)/1000);last=n;D.step(dt);D.draw(dt)},50)});
 const t0=Date.now();let st;for(let i=0;i<60;i++){st=await ev(()=>({live:D.T&&1,now:D.band?.now?.name,want:D.band?.want,ctx:D.air?.ctx.state}));if(st.now)break;await T.wait(200)}log('첫 곡',st,(Date.now()-t0)/1000);
 await ev(()=>{const c=D.air.ctx,a=c.createAnalyser();a.fftSize=32768;window.tap=a;D.band.out.connect(a);const b=c.createAnalyser();b.fftSize=32768;window.tap2=b;D.air.out.connect(b);window.db=q=>{const d=new Float32Array(q.fftSize);q.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return +(10*Math.log10(s/d.length+1e-12)).toFixed(1)}});
 const look=async(tag,n=4)=>{for(let i=0;i<n;i++){await T.wait(700);log(tag,await ev(()=>({now:D.band.now?.name,bgm:db(tap),air:db(tap2),drum:+(D.band.now?.mix[1]?.gain.value??-1).toFixed(2),at:+(D.air.ctx.currentTime-(D.band.now?.from??0)).toFixed(1)})))}};
 await look('조용',4);if(pg==='village'||pg==='daesup'){log(errs);return ev(()=>clearInterval(tickT))}
 await ev(()=>{D.band.herd(true)});await look('떼',4);await ev(()=>{D.band.herd(false)});await look('흩어짐',4);
 const t1=Date.now();await ev(()=>{D.band.play('boss',.9)});for(let i=0;i<40;i++){if(await ev(()=>D.band.now?.name==='boss'))break;await T.wait(100)}log('우두머리까지',(Date.now()-t1)/1000);await look('우두머리',4);await ev(()=>{D.band.play('field',2.4)});await look('돌아옴',5);
 await ev(()=>clearInterval(tickT));log(await ev(()=>({vol:localStorage['rpg-voxel-bgm'],mem:performance.memory?.usedJSHeapSize/1e6|0})));log(errs)};
