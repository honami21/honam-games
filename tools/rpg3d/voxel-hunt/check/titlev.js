// 첫 화면과 여는 장면의 그림. 인자: {"new":1} 이면 여는 장면
module.exports=async T=>{const o=JSON.parse(T.rest[0]||'{}');await T.go('village',o.new?'&new':'&title');
 const at=o.at||[3,6];let n=0,was=0;for(const s of at){await T.ev(([d])=>{const D=DBG;for(let i=0;i<d*60;i++){D.step(1/60);D.draw(1/60)}},[s-was]);was=s;await T.ev(()=>{D.mute=false;D.step(1/600);D.draw(.001);D.mute=true});await T.snap((o.name||'ti')+'_'+n++)}
 T.log(await T.ev(()=>JSON.stringify({film:DBG.film&&DBG.film.constructor.name,n:DBG.film&&DBG.film.n,hour:DBG.W.hour,body:document.body.className,me:[DBG.me.x,DBG.me.z]})))};
