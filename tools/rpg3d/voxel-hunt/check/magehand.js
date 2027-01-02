// 마법사의 손: window.mkmage({limb,turn}) 를 쪽 안에 심는다. bot.tick() 을 한 걸음마다 부르면 사람처럼 사냥한다
// 달려가며 떼를 뒤에 달고(gather 마리), 가장 짙은 자리에 주력을 쓴다. 에워싸이면 축지로 빠져나와(제웅이 떼를 붙든다) 제웅에 몰린 떼를 치고, 축지가 없으면 kite 초 물러났다가 돌아선다. 별똥은 다 모일 때까지 누르고 있는다. prey 를 주면 그 하나만 노린다
module.exports=p=>p.evaluate(()=>{window.mkmage=({limb='bolt',turn=0,gather={star:9,ice:8}[limb]||7,kite=.7,need=3,gods=false,blink=true}={})=>{
const D=DBG,L=D.L,W=D.W,m=D.me,on=f=>f.state==='on'&&f.hp>0&&f!==D.boss,near=(f,x,z)=>Math.hypot(f.x-x,f.z-z),F=()=>({...TREES.mage.limbs[limb],...L.force(limb)}),WIDE={bolt:2.6,soul:2.4}[limb],LEAD={star:.55,soul:.5}[limb]||.3,B={deaths:0,lost:0,low:1,drank:0,was:D.hp,down:0,limb,call:0,rope:0,n:0,hold:0};
let i=0,hold=false,lure=null,lureT=0,mode='gather',since=0,flee=0,fled=-999,best={n:0,p:null};const foes=()=>D.foes.filter(f=>B.prey?f===B.prey&&f.hp>0:on(f)),clip=(p,r)=>{const a=p.x-m.x,b=p.z-m.z,d=Math.hypot(a,b)||1,k=Math.min(1,r/d);return{x:m.x+a*k,z:m.z+b*k}},slot=id=>L.arts().findIndex(s=>s.id===id);
/* 지금 쓰면 가장 많이 맞는 자리(p)와 그때 맞는 수(n) */
const see=()=>{const f0=F(),r=WIDE||f0.reach-.15,c=foes().filter(f=>D.close(f)<f0.far-.3);let n=0,q=null;for(const f of c){const k=c.reduce((s,g)=>s+(near(g,f.x,f.z)-g.r.more<r?1:0),0)-near(f,m.x,m.z)*.02;if(k>n){n=k;q=f}}if(q){const s=c.filter(g=>near(g,q.x,q.z)-g.r.more<r);q={x:s.reduce((v,g)=>v+g.x+(g.ice>0?0:(g.vx||0)*LEAD),0)/s.length,z:s.reduce((v,g)=>v+g.z+(g.ice>0?0:(g.vz||0)*LEAD),0)/s.length}}return best={n:Math.ceil(n),p:q}};
const herd=r=>{let b=null,top=0;for(const f of foes()){if(near(f,m.x,m.z)>r+2)continue;const c=foes().reduce((s,g)=>s+(near(g,f.x,f.z)<4?1:0),0);if(c>top){top=c;b=f}}return b&&{x:b.x,z:b.z,n:top}},spot0=D.art.g.spot,aim0=D.art.g.aim,mark=r=>{if(lure)return clip(lure,r);if(B.prey)return clip(B.prey,r);see();if(best.p)return clip(best.p,r);const h=herd(r);return h?clip(h,r):null};
D.art.g.spot=r=>mark(r)||spot0(r);D.art.g.aim=()=>{const q=mark(12);return q?Math.atan2(q.x-m.x,q.z-m.z):aim0()};
const press=v=>{if(v===hold)return;D.skill(0,v);hold=v},free=()=>!m.act?.s&&!m.dash,use=(id,now)=>{const k=slot(id);if(k<1||D.cool[k]>0||!(free()||now&&!m.dash))return false;press(false);D.skill(k);return D.cool[k]>0},run=q=>D.rally(W.near({x:q.x,z:q.z}));
B.tick=stay=>{i++;if(hold)B.hold++;if(D.hp<B.was)B.lost+=B.was-D.hp;B.was=D.hp;B.low=Math.min(B.low,D.hp/L.maxHP());if(m.down&&!B.down)B.deaths++;B.down=m.down;if(m.down)return press(false);if(D.hp<L.maxHP()*.4&&i%20===0){D.drink();B.drank++}if(lure&&i>lureT)lure=null;if(i%6)return;
if(!L.main()){press(false);if(!D.target||D.target.hp<=0){const f=foes().filter(f=>!stay||near(f,stay.x,stay.z)<stay.r+8).sort((a,b)=>D.close(a)-D.close(b))[0];if(f)D.target=f}return}
if(flee>i||D.art.charge&&hold)return;D.target=null;const live=foes(),pack=live.filter(f=>(f.angry||f.called)&&D.close(f)<10),close3=live.filter(f=>D.close(f)<2.4&&!(f.ice>0)).length,wide=live.filter(f=>D.close(f)<8.5).length;see();B.n+=best.n;
if(stay&&near(m,stay.x,stay.z)>stay.r&&free()){press(false);run(stay);return}
let goal=null,top=0;for(const f of live){const d=near(f,m.x,m.z);if(d>26||d<4||stay&&near(f,stay.x,stay.z)>stay.r)continue;let c=0;for(const g of live)if(near(g,f.x,f.z)<4&&!(g.angry&&D.close(g)<9))c++;const v=(c+.5)/(d+4);if(v>top){top=v;goal=f}}
if(B.prey){press(D.close(B.prey)<8.6);if(!hold)run(B.prey);else D.goal.on=false;return}
if(mode==='gather'&&(pack.length>=gather||pack.length>=3&&(i-since>240||!goal)||best.n>=6||stay&&pack.length)){mode='shoot';since=i}else if(mode==='shoot'&&pack.length<2&&best.n<3&&!(stay&&pack.length)){mode='gather';since=i}
if(gods&&slot('gods')>0&&D.cool[slot('gods')]<=0&&herd(9)?.n>=6&&use('gods'))return;
if(mode==='shoot'){
/* 빠져나갈 쪽: 떼의 반대쪽, 될 수 있으면 다음 떼가 있는 쪽. 막히지 않은 데로 */
const out=far=>{let x=0,z=0;for(const f of live)if(D.close(f)<4){x+=f.x-m.x;z+=f.z-m.z}const b=Math.atan2(-x,-z),g=goal?Math.atan2(goal.x-m.x,goal.z-m.z):b,a0=Math.abs(Math.atan2(Math.sin(g-b),Math.cos(g-b)))<1.3?g:b;for(const e of[0,.5,-.5,1,-1,1.5,-1.5]){const q={x:m.x+Math.sin(a0+e)*far,z:m.z+Math.cos(a0+e)*far};if(!W.blocked(q.x,q.z)&&W.edge(q.x,q.z)<.9&&W.clear(m.x,m.z,q.x,q.z)&&!(stay&&near(q,stay.x,stay.z)>stay.r))return q}return null};
if(blink&&slot('blink')>0&&D.cool[slot('blink')]<=0&&!m.dash&&!(m.act?.move==='blink')&&(close3>=3&&pack.length>=4||pack.length>=6&&best.n<pack.length*.6)){const q=out(6);if(q){lure=q;lureT=i+14;if(use('blink',true)){B.call++;flee=i+10;return}lure=null}}
if(wide>=6&&wide-close3>=3&&best.n<wide*.7&&use('rope')){B.rope++;return}
if(kite&&close3>=4&&i-fled>130&&free()){const q=out(7);if(q){press(false);run(q);flee=i+kite*60;fled=flee;return}}}
const want=mode==='shoot'&&best.n>=Math.max(1,Math.min(need,pack.length))||best.n>=4;press(want);if(!want&&goal)run(goal);else if(want)D.goal.on=false};
B.stop=()=>{press(false);D.goal.on=false;D.target=null};B.free=()=>{D.art.g.spot=spot0;D.art.g.aim=aim0};return B}});
