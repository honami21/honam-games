// 모든 요소의 계산된 모습을 적어 둔다: OUT=파일 PAGES=field,paddy,village
const fs=require('fs');
module.exports=async T=>{const out={},phone=process.argv.join(' ').includes('phone');
for(const pg of (process.env.PAGES||'field,village').split(',')){await T.go(pg);
 for(const st of ['plain','inv','char','tree','quest','set','boss']){
  const o=await T.ev(async([st,pg])=>{const D=window.D,U=D.UI;U.closeAll?.();D.start();
   if(st==='boss'){if(!D.boss)return null;document.querySelector('#boss').classList.add('on');D.start();}
   else if(st==='set'){U.open('set')}else if(st!=='plain')U.open(st);
   await new Promise(r=>setTimeout(r,120));D.hp=D.full()*.2;D.step(1/60);D.draw(1/60);await new Promise(r=>setTimeout(r,60));
   const res={};let n=0;const path=e=>{let s='';for(;e&&e!==document.documentElement;e=e.parentElement){const i=e.parentElement?[...e.parentElement.children].indexOf(e):0;s='/'+e.tagName+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).join('.'):'')+'['+i+']'+s}return s};
   for(const e of document.body.querySelectorAll('*')){if(['SCRIPT','STYLE','CANVAS'].includes(e.tagName)&&e.id!=='c')continue;if(e.closest('#names')||e.closest('#log'))continue;const k=path(e);for(const ps of ['','::before','::after']){const c=getComputedStyle(e,ps||null);if(ps&&c.content==='none')continue;const v={};for(const p of c)if(!/^(transform|scale|opacity|perspective-origin|transform-origin|inline-size|block-size)$/.test(p)||ps===''&&/size/.test(p))v[p]=c.getPropertyValue(p);res[k+ps]=v;n++}}
   return res},[st,pg]);if(o)out[pg+':'+st]=o}
}
fs.writeFileSync(process.env.OUT,JSON.stringify(out));T.log(Object.entries(out).map(([k,v])=>k+' '+Object.keys(v).length).join(', '))};
