# 깨비샘 옆모습 동작들의 자세 밑그림(걷기 16, 점프 16, 휘두르기 8, 맞기 3 + 쓰러지기 5). 달리기는 run_guide.py.
# 쓰는 법: python3 side_guide.py side.png out/     → out/walk-a.png, walk-b.png, jump-a.png, jump-b.png, act.png(휘두르기), hurt.png(맞기+쓰러지기)
import sys,os,math
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G
from run_guide import Fig,cr,SKIN,SKIN_D,CAPE,CAPE_D,herm
W,H,GX,GY=800,760,470,728                     # 밑그림 크기, 몸 가운데 x, 땅 y
CW,CH,X0,Y0=549,732,156,30                    # 한 칸에 담는 범위(원본 크기 기준)와 기본 왼쪽 위
R=math.radians
def lerp(a,b,t): return a+(b-a)*t
def arm(f,S,a,near):
    """a=(어깨 각도, 팔꿈치 굽힘): 0 아래, + 앞쪽"""
    up,el=R(a[0]),R(a[1]); g=up+el; E=(S[0]+60*math.sin(up),S[1]+60*math.cos(up)); Wr=(E[0]+50*math.sin(g),E[1]+50*math.cos(g)); F=(Wr[0]+18*math.sin(g),Wr[1]+18*math.cos(g))
    f.limb([S,E,Wr],[46,42,36],SKIN); f.circ(F[0],F[1],22,SKIN); f.limb([S,E,Wr,F],[46,42,36,36],SKIN,0)
    for q in (-.5,.15,.8): z=g+q; f.line([(F[0]+12*math.sin(z),F[1]+12*math.cos(z)),(F[0]+20*math.sin(z),F[1]+20*math.cos(z))],SKIN_D,3)
    return F,math.degrees(g)
def cape(f,N,A,c):
    """c=(뿌리 각도, 끝 각도, 흔들림, 박자): 0 뒤로 수평, 90 아래, - 위로"""
    a0,a1,amp,q=c; n=16; L=236.; x,y=(N[0]+A[0])/2,(N[1]+A[1])/2; top=[];bot=[]
    for i in range(n+1):
        s=i/n; a=R(a0+(a1-a0)*min(1,s*1.25)+amp*(.3+s)*math.sin(2*math.pi*(q-.55*s)))
        if i: x-=L/n*math.cos(a); y+=L/n*math.sin(a)
        w=(64+84*s**.85)/2; nx,ny=math.sin(a),math.cos(a); top.append((x-nx*w,y-ny*w)); bot.append((x+nx*w,y+ny*w))
    T,B=top[-1],bot[-1]; mid=((T[0]+B[0])/2,(T[1]+B[1])/2); k,s_=math.cos(a),math.sin(a); tT=(T[0]-24*k,T[1]+24*s_); tB=(B[0]-26*k,B[1]+26*s_)
    hem=cr([T,tT,(T[0]*.72+B[0]*.28+6*k,T[1]*.72+B[1]*.28-6*s_),mid,(T[0]*.28+B[0]*.72+6*k,T[1]*.28+B[1]*.72-6*s_),tB,B],8,False)
    f.poly(top+hem+bot[::-1],CAPE)
    for u in (.36,.66): f.line([(top[i][0]*(1-u)+bot[i][0]*u,top[i][1]*(1-u)+bot[i][1]*u) for i in range(3,n)],CAPE_D,4)
def leg(hx,hy,t):
    """t=(발목 x, 땅에서 발목 높이, 발 각도[, 다리 길이]). 길이를 안 주면 거의 편 다리"""
    x,y=GX+t[0]-hx,GY-t[1]-hy; d=math.hypot(x,y); L=t[3] if len(t)>3 else max(60,min(90,d/1.975)); m=2*L*.995
    if d>m: x,y=x*m/d,y*m/d
    kx,ky,ta=G.knee(x,y,L); return (hx,hy),(hx+kx,hy+ky),(hx+x,hy+y),t[2],ta
def side(P,head,info=None):
    f=Fig(W,H); hx,hy=GX+P.get('hx',0),GY-P['h']; lean=R(P['lean']); up=lambda d,s=0:(hx+d*math.sin(lean)+s*math.cos(lean),hy-d*math.cos(lean)+s*math.sin(lean)); N=up(170); Wst=up(38)
    def one(l):
        Hp,K,A,a,ta=l; f.limb([Hp,K,A],[60,54,46],SKIN); G.shoe(f,A,a); f.limb([K,(A[0]*.8+K[0]*.2,A[1]*.8+K[1]*.2)],[54,47],SKIN,0); G.shorts(f,Wst,Hp,max(-1.3,min(1.5,ta))*.85,lean*.7)
    fF=arm(f,up(134,10),P['af'],False) if P.get('skip')!='far' else None
    cape(f,up(150,-24),up(104,-44),P['cape']); one(leg(hx,hy,P['far']))
    f.poly(cr([up(30,-52),up(70,-56),up(112,-50),up(146,-34),up(158,0),up(146,30),up(108,44),up(70,52),up(30,55)],8),SKIN); one(leg(hx,hy,P['near']))
    b=up(62,48); f.line([b,(b[0]+1,b[1]+5)],(190,96,60),4); top=P.get('top'); F=arm(f,up(136,-6),P['an'],True) if not top and P.get('skip')!='near' else None
    f.poly(cr([up(120,-60),up(150,-52),up(172,-30),up(178,4),up(166,36),up(146,44),up(140,26),up(143,2),up(128,-26),up(112,-46)],8),CAPE); B=up(151,46); f.circ(B[0],B[1],11,(245,245,245),4)
    im=f.im.resize((W,H),Image.LANCZOS); im.alpha_composite(head_at(head,N,P['nod']))
    tl=None
    if top and P.get('skip')!='near': g=Fig(W,H); F=arm(g,up(136,-6),P['an'],True); tl=g.im.resize((W,H),Image.LANCZOS); im.alpha_composite(tl)      # 가까운 팔이 머리 앞으로 올라오는 자세
    if info is not None: info.append(dict(neck=N,nod=P['nod'],hand=F[0],hand_deg=F[1],far=fF,top=tl))
    return im
HP=30
def head_at(head,N,nod):
    z=Image.new('RGBA',(head.width+2*HP,head.height+2*HP),(0,0,0,0)); z.paste(head,(HP,HP)); r=z.rotate(-nod,resample=Image.BICUBIC,center=(G.NECK[0]+HP,G.NECK[1]+HP)); x,y=round(N[0]-G.NECK[0])-HP,round(N[1]-G.NECK[1]+4)-HP
    o=Image.new('RGBA',(W,H),(0,0,0,0)); o.alpha_composite(r.crop((max(0,-x),max(0,-y),min(r.width,W-x),min(r.height,H-y))),(max(0,x),max(0,y))); return o
# ---- 걷기: 발이 땅에 있는 동안 일정한 속도로 뒤로 간다 ----
WT,WX0,WX1=.60,58.,-60.
def walk_leg(p):
    p%=1
    if p<=WT:
        t=p/WT; y=np.interp(p,[0,.07,.14,.40,.50,.60],[49,45,44,44,51,66]); a=np.interp(p,[0,.07,.14,.38,.50,.60],[17,5,0,0,-15,-37]); return (lerp(WX0,WX1,t),float(y),float(a))
    v=(WX1-WX0)/WT; x,y=herm([(WT,(WX1,66)),(.70,(-46,78)),(.80,(2,70)),(.90,(46,56)),(1.,(WX0,49))],p,(v,60),(v,-40)); return (float(x),float(y),float(np.interp(p,[.60,.70,.80,.90,1.],[-37,-44,-18,10,17])),71)
def walk(i,n=16):
    p=i/n; c=math.cos(2*math.pi*p); return dict(h=172-4.5*math.cos(4*math.pi*(p-.03)),lean=3.5+1*math.sin(4*math.pi*p),nod=1+1.3*math.sin(4*math.pi*(p-.1)),near=walk_leg(p),far=walk_leg(p+.5),an=(-3-25*c,17-8*math.cos(2*math.pi*(p-.06))),af=(-3+25*c,17+8*math.cos(2*math.pi*(p-.06))),cape=(80,71,4.5,2*p))
# ---- 점프 16 ----
S0,S1=(-4,44,0),(22,44,0)
def J(h,lean,an,cp,near=S0,far=S1,nod=None,hx=0,af=None): return dict(h=h,lean=lean,nod=lean*.35 if nod is None else nod,an=an,af=af or (an[0]+10,an[1]),near=near,far=far,cape=cp,hx=hx)
JUMP=[J(165,5,(-12,20),(80,72,2,0)),J(145,13,(-36,24),(78,70,2,.1)),J(124,20,(-60,28),(66,54,2,.2)),J(115,23,(-72,32),(60,44,2,.3)),
 J(146,14,(-32,42),(76,74,2,.4),(-6,56,-22),(20,56,-22),af=(40,40)),J(190,6,(-44,42),(84,86,2,.5),(-10,74,-54),(16,74,-54),af=(88,16)),J(206,2,(-48,46),(86,88,3,.6),(-30,92,-62),(-4,96,-58),af=(103,10)),J(208,2,(-46,52),(78,76,3,.7),(28,112,-20,70),(-34,98,-60,72),af=(105,10)),
 J(207,3,(-38,58),(60,46,4,.8),(36,120,-8,70),(-26,114,-50,70),af=(100,15)),J(206,4,(-24,58),(40,20,4,.9),(32,112,-6,70),(-16,104,-40,70),af=(95,18)),J(204,4,(4,52),(24,-4,4,0),(24,90,-14,72),(-8,84,-28,72),af=(91,18)),J(200,4,(32,42),(16,-14,4,.1),(14,62,2),(-12,60,-6),af=(88,18)),
 J(158,11,(44,38),(22,-8,4,.2),(10,44,0),(-14,44,0),af=(70,26)),J(118,21,(16,46),(44,18,4,.3),(4,44,0),(-10,44,0)),J(138,13,(-14,32),(68,52,3,.4),(0,44,0),(6,44,0)),J(163,5,(-8,20),(80,70,2,.5))]
# ---- 휘두르기 8: 가까운 손에 방망이를 든다(방망이는 게임이 따로 그린다) ----
def A(h,lean,nod,an,af,near,far,cp,hx=0,top=False): return dict(h=h,lean=lean,nod=nod,an=an,af=af,near=near,far=far,cape=cp,hx=hx,top=top)
SWING=[A(160,7,3,(6,74),(24,36),(-10,44,0),(26,44,0),(80,72,2,0)),A(169,-6,-3,(204,22),(48,40),(-18,44,0),(34,46,4),(80,74,2,.1),-4,True),A(164,-12,-6,(211,44),(66,36),(-24,44,0),(42,52,14),(82,78,2,.2),-10,True),A(160,-16,-8,(217,54),(74,34),(-26,44,0),(48,58,20),(84,82,2,.3),-14,True),
 A(156,8,2,(86,10),(20,40),(-32,46,-6),(58,45,4),(60,46,3,.4),4),A(146,22,8,(56,6),(-46,40),(-40,52,-18),(62,44,0),(46,30,3,.5),12),A(144,25,10,(24,10),(-58,38),(-42,54,-22),(62,44,0),(44,28,3,.6),14),A(156,13,5,(16,34),(-24,30),(-28,46,-8),(48,44,0),(64,54,3,.7),8)]
# ---- 맞기 3 + 쓰러지기 5 ----
HURT=[A(168,-13,-9,(46,34),(64,30),(8,44,0),(32,50,18),(66,60,3,0),-2),A(166,-20,-15,(72,18),(88,14),(-6,44,0),(54,66,30),(60,52,3,.2),-10),A(158,-7,5,(32,50),(46,44),(-4,44,0),(28,44,0),(74,66,3,.4),-6),
 A(132,-23,-12,(78,18),(92,12),(40,48,14),(66,52,24),(60,48,3,.1),-14),A(94,-25,-8,(-30,14),(-20,20),(74,46,18,72),(102,50,28,72),(64,38,3,.2),-14),A(54,-16,8,(-34,6),(-26,10),(108,36,48,72),(130,38,54,72),(66,2,2,.3),-14),A(60,-9,12,(-22,18),(-10,24),(108,37,52,72),(130,39,58,72),(68,2,2,.4),-14),A(52,3,15,(6,34),(16,34),(110,36,50,72),(132,38,56,72),(70,2,2,.5),-14)]
def motions(): return dict(walk=[walk(i) for i in range(16)],jump=JUMP,swing=SWING,hurt=HURT)
SHEETS=[('walk-a','walk',0),('walk-b','walk',8),('jump-a','jump',0),('jump-b','jump',8),('swing','swing',0),('hurt','hurt',0)]
def window(im,gap=20):
    """그림이 칸 가장자리에 닿지 않게 칸을 좌우로 조금 옮긴 자리(왼쪽 위)"""
    a=np.where(np.asarray(im)[...,3].max(0)>10)[0]; l,r=a.min(),a.max()+1; x=X0
    if l-x<gap: x=l-gap
    if x+CW-r<gap: x=r+gap-CW
    if l-x<gap and x+CW-r<gap or l-x<4: x=(l+r-CW)//2
    return int(x),Y0
if __name__=='__main__':
    src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); hd=G.head_layer(src); M=motions()
    for tag,name,i in SHEETS:
        o=Image.new('RGB',(1536,1024),G.GREEN)
        for k,p in enumerate(M[name][i:i+8]): im=side(p,hd); x,y=window(im); a=im.crop((x,y,x+CW,y+CH)).resize((384,512),Image.LANCZOS); o.paste(a,(k%4*384,k//4*512),a)
        o.save(f'{out}/{tag}.png')
