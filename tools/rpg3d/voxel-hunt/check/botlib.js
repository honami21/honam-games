// 저절로 싸우는 손: window.mkbot({limb,turn,lv,en,flame,points}) 를 쪽 안에 심는다. bot.tick() 을 한 걸음마다 부른다
module.exports=p=>p.evaluate(()=>{window.mkbot=({limb='whirl',turn=0,lv=8,en=4,flame=null,points,seed=7,keep=0}={})=>{
const D=DBG,L=D.L,W=D.W,m=D.me,P=L.P;let s=seed;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;
P.lv=lv;P.str=10+Math.floor(lv/5)*2+3;P.dex=12;P.con=10+Math.floor(lv/5)*2;P.pts=0;P.eq.weapon.en=en;L.fill(limb,turn);if(points!==undefined){P.tree={[limb+'.m']:Math.min(15,points),...(points>15?{[limb+'.'+turn]:Math.min(5,points-15)}:{})};P.main=undefined;L.touch?.()}P.flame=flame;P.hp=L.maxHP();P.sp=60;if(P.inv.find(x=>x.i==='potion'))P.inv.find(x=>x.i==='potion').n=9999;
const foes=D.foes,on=f=>f.state==='on'&&f.hp>0&&f!==D.boss;let yaw=0,hold=false,force=null,hop=null,idle=0,i=0;const B={deaths:0,lost:0,low:1,drank:0,was:D.hp,down:0,limb};
const lane=(f,a,l,w)=>{const x=f.x-m.x,z=f.z-m.z,u=x*Math.sin(a)+z*Math.cos(a),v=Math.abs(x*Math.cos(a)-z*Math.sin(a));return u>-.3&&u<l&&v<w+f.r.more};
const F0=L.force(limb),fit={whirl:(f,a)=>D.close(f)<F0.reach-.2,quake:(f,a)=>Math.hypot(f.x-m.x-Math.sin(a)*1.9,f.z-m.z-Math.cos(a)*1.9)-f.r.more<F0.reach-.1,gust:(f,a)=>lane(f,a,F0.reach-1,F0.wide),dash:(f,a)=>lane(f,a,F0.reach+.2,F0.wide-.05),gore:(f,a)=>{const d=Math.hypot(f.x-m.x,f.z-m.z);let w=Math.atan2(f.x-m.x,f.z-m.z)-a;w=Math.abs(Math.atan2(Math.sin(w),Math.cos(w)));return d-f.r.more<3&&w<1.5}}[limb];
const see=()=>{if(limb==='whirl')return[yaw,foes.filter(f=>on(f)&&fit(f)).length];const near=foes.filter(f=>on(f)&&D.close(f)<9.5);let n=0,a0=yaw;for(const f of near){const a=Math.atan2(f.x-m.x,f.z-m.z),k=near.reduce((c,g)=>c+(fit(g,a)?1:0),0);if(k>n){n=k;a0=a}}return[a0,n]};
if(D.art)D.art.g.aim=()=>force??hop??(yaw=see()[0]);
B.tick=(stay)=>{i++;if(D.hp<B.was)B.lost+=B.was-D.hp;B.was=D.hp;B.low=Math.min(B.low,D.hp/L.maxHP());if(m.down&&!B.down)B.deaths++;B.down=m.down;if(m.down){D.skill(0,false);hold=false;return}
if(hop!==null&&!m.dash&&!m.act?.s)hop=null;if(D.hp<L.maxHP()*.4&&i%20===0){D.drink();B.drank++}if(i%8)return;if(!hold)D.target=null;
const live=foes.filter(on),[a0,n]=see();yaw=a0;let goal=null,top=0;for(const f of live){const d=Math.hypot(f.x-m.x,f.z-m.z);if(d>24||stay&&Math.hypot(f.x-stay.x,f.z-stay.z)>stay.r)continue;let c=0;for(const g of live)if(Math.hypot(g.x-f.x,g.z-f.z)<3)c++;const v=(c+.5)/(d+4);if(v>top){top=v;goal=f}}
const close3=live.filter(f=>D.close(f)<3).length,wide=live.filter(f=>D.close(f)<8.5).length,open=(x,z)=>{const d=Math.min(F0.reach,Math.hypot(x-m.x,z-m.z)),a=Math.atan2(x-m.x,z-m.z);for(let r=.4;r<d;r+=.4)if(W.blocked(m.x+Math.sin(a)*r,m.z+Math.cos(a)*r))return false;return true};
const leap=limb==='dash'&&n<2&&goal&&D.courage>35&&Math.hypot(goal.x-m.x,goal.z-m.z)>4&&open(goal.x,goal.z);if(leap&&!m.act?.s&&!m.dash){force=Math.atan2(goal.x-m.x,goal.z-m.z);D.skill(0,true);D.art.step(0,0);D.skill(0,false);hold=false;hop=yaw=force;force=null}
if(!stay&&D.cool[1]<=0&&goal&&!m.act?.s&&!m.dash&&wide-close3>=3&&n<4){force=Math.atan2(goal.x-m.x,goal.z-m.z);D.skill(1);force=null}if(D.cool[2]<=0&&close3>=4&&!m.act?.s&&!m.dash)D.skill(2);
idle=n?0:idle+1;const want=hold?idle<2&&(n>=2||close3>=1):n>=3||close3>=2&&wide<=close3+2||n>=1&&wide<3;if(want&&!hold){D.skill(0,true);hold=true}else if(!want&&hold){D.skill(0,false);hold=false}
if((!hold||limb==='whirl')&&goal){const q=W.near({x:goal.x,z:goal.z});D.rally(q)}else if(hold)D.goal.on=false;};
B.stop=()=>{D.skill(0,false);hold=false;D.goal.on=false;D.target=null};return B}});
