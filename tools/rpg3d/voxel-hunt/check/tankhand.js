// 전사의 손: window.mktank({limb,turn}) 를 쪽 안에 심는다. bot.tick() 을 한 걸음마다 부르면 사람처럼 사냥한다
// 호통(Q)과 오랏줄(E)로 떼를 불러 한가운데에 서서 주력을 누르고 있는다. 들이받기는 가장 많이 걸리는 쪽으로, 방패 던지기는 떼 쪽으로, 깃발은 가장 짙은 자리에. prey 를 주면 그 하나만 노린다
module.exports=p=>p.evaluate(()=>{window.mktank=({limb='thorn',turn=0,gods=false,call=true,rope=true,need=3,gather=6}={})=>{
const D=DBG,L=D.L,W=D.W,m=D.me,on=f=>f.state==='on'&&f.hp>0&&f!==D.boss,near=(f,x,z)=>Math.hypot(f.x-x,f.z-z),F0={...TREES.tank.limbs[limb],...L.force(limb)},B={deaths:0,lost:0,low:1,drank:0,was:D.hp,down:0,limb,call:0,rope:0,n:0,hold:0};
let i=0,hold=false,yaw=0,idle=0,force=null,point=null,since=0,mode='gather';const foes=()=>D.foes.filter(f=>B.prey?f===B.prey&&f.hp>0:on(f)),slot=id=>L.arts().findIndex(s=>s.id===id),free=()=>!m.act?.s&&!m.dash;
const lane=(f,a,l,w)=>{const x=f.x-m.x,z=f.z-m.z,u=x*Math.sin(a)+z*Math.cos(a),v=Math.abs(x*Math.cos(a)-z*Math.sin(a));return u>-.3&&u<l&&v<w+f.r.more*.7};
/* 지금 쓰면 몇 마리가 맞는지, 어느 쪽으로, 어느 자리에 */
const see=()=>{const l=foes();if(limb==='thorn'||limb==='stomp')return[yaw,l.filter(f=>D.close(f)<F0.reach-.15).length];
if(limb==='ram'){let n=0,a0=yaw;const c=l.filter(f=>D.close(f)<9);for(const f of c){const a=Math.atan2(f.x-m.x,f.z-m.z),k=c.reduce((s,g)=>s+(lane(g,a,F0.reach+F0.end*.9,F0.wide-.1)?1:0),0);if(k>n){n=k;a0=a}}return[a0,n]}
const far=limb==='disc'?F0.far-1.5:F0.far,c=l.filter(f=>D.close(f)<far&&(D.close(f)<2.4||W.clear(m.x,m.z,f.x,f.z))),r=limb==='disc'?F0.reach*.8:F0.reach+.8;let n=0,q=null;for(const f of c){const k=c.reduce((s,g)=>s+(near(g,f.x,f.z)<r?1:0),0)-near(f,m.x,m.z)*.05;if(k>n){n=k;q=f}}if(q){if(limb==='flag'){const s=c.filter(g=>near(g,q.x,q.z)<r);point={x:s.reduce((v,g)=>v+g.x,0)/s.length,z:s.reduce((v,g)=>v+g.z,0)/s.length}}else{const s=c.filter(g=>near(g,q.x,q.z)<r).sort((a,b)=>D.close(a)-D.close(b))[0];q=s||q}return[Math.atan2(q.x-m.x,q.z-m.z),Math.ceil(n)]}point=null;return[yaw,0]};
const herd=r=>{let b=null,top=0;for(const f of foes()){if(near(f,m.x,m.z)>r+2)continue;const c=foes().reduce((s,g)=>s+(near(g,f.x,f.z)<4?1:0),0);if(c>top){top=c;b=f}}return b&&{x:b.x,z:b.z,n:top}},clip=(p,r)=>{const a=p.x-m.x,b=p.z-m.z,d=Math.hypot(a,b)||1,k=Math.min(1,r/d);return{x:m.x+a*k,z:m.z+b*k}},spot0=D.art.g.spot,aim0=D.art.g.aim;
D.art.g.aim=()=>B.prey?Math.atan2(B.prey.x-m.x,B.prey.z-m.z):force??(yaw=see()[0]);D.art.g.spot=r=>{if(B.prey)return clip(B.prey,r);if(r===F0.far&&point)return clip(point,r);const h=herd(r);return h?clip(h,r):spot0(r)};
const press=v=>{if(v===hold)return;D.skill(0,v);hold=v},use=id=>{const k=slot(id);if(k<1||D.cool[k]>0||!free())return false;press(false);D.skill(k);return D.cool[k]>0};
B.tick=stay=>{i++;if(hold)B.hold++;if(D.hp<B.was)B.lost+=B.was-D.hp;B.was=D.hp;B.low=Math.min(B.low,D.hp/L.maxHP());if(m.down&&!B.down)B.deaths++;B.down=m.down;if(m.down)return press(false);if(D.hp<L.maxHP()*.4&&i%20===0){D.drink();B.drank++}if(i%6)return;if(!hold)D.target=null;
if(stay&&near(m,stay.x,stay.z)>stay.r&&free()){press(false);D.rally(W.near({x:stay.x,z:stay.z}));return}
if(!L.main()){press(false);if(!D.target||D.target.hp<=0){const f=foes().filter(f=>!stay||near(f,stay.x,stay.z)<stay.r+8).sort((a,b)=>D.close(a)-D.close(b))[0];if(f)D.target=f}return}
const live=foes(),[a0,n]=see();yaw=a0;B.n+=n;if(B.prey){const d=D.close(B.prey),l={thorn:F0.reach-.4,stomp:F0.reach-.4,ram:3.4,disc:8,flag:6}[limb];press(d<l);if(!hold)D.rally(W.near({x:B.prey.x,z:B.prey.z}));else D.goal.on=false;return}
const pack=live.filter(f=>(f.angry||f.called)&&D.close(f)<10),close3=live.filter(f=>D.close(f)<3).length,wide=live.filter(f=>D.close(f)<8.5).length;
/* 다음 떼: 아직 나를 못 본 몬스터가 많이 모인 곳 */let goal=null,top=0;for(const f of live){const d=near(f,m.x,m.z);if(d>26||d<3||stay&&near(f,stay.x,stay.z)>stay.r)continue;let c=0;for(const g of live)if(near(g,f.x,f.z)<4&&!(g.angry&&D.close(g)<9))c++;const v=(c+.5)/(d+4);if(v>top){top=v;goal=f}}
if(gods&&slot('gods')>0&&D.cool[slot('gods')]<=0&&herd(9)?.n>=6&&use('gods'))return;
if(call&&live.filter(f=>D.close(f)<9.5&&D.close(f)>3&&!f.called).length>=4&&use('roar')){B.call++;mode='fight';since=i;return}
if(mode==='gather'&&(pack.length>=gather||pack.length>=3&&(i-since>240||!goal)||n>=4||stay&&pack.length)){mode='fight';since=i}else if(mode==='fight'&&pack.length<2&&n<2&&!(stay&&pack.length)){mode='gather';since=i}
if(mode==='gather'&&n<3){press(false);if(goal)D.rally(W.near({x:goal.x,z:goal.z}));return}
if(rope&&pack.length>=6&&pack.length-close3>=3&&i-since>50&&use('rope')){B.rope++;return}
idle=n?0:idle+1;const coming=pack.length-close3,want=hold?idle<3&&n>=(coming>3?2:1):n>=Math.min(need,Math.max(1,Math.ceil(pack.length*.5)));press(want);
/* 떼가 오는 중이면 선 채로 기다리고, 오지 않는 것(멀리서 던지는 몬스터)에게는 다가간다 */if(!hold){const f=pack.sort((a,b)=>D.close(a)-D.close(b))[0];if(f&&i-since>90&&D.close(f)>1.6)D.rally(W.near({x:f.x,z:f.z}));else D.goal.on=false}else D.goal.on=false};
B.stop=()=>{press(false);D.goal.on=false;D.target=null};B.free=()=>{D.art.g.spot=spot0;D.art.g.aim=aim0};return B}});
