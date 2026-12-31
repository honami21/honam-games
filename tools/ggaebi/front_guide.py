# 깨비샘 앞모습·뒷모습 동작들의 자세 밑그림. 걷기는 반 바퀴(8장)만 그리고 나머지 반은 좌우로 뒤집어 쓴다.
# 쓰는 법: python3 front_guide.py guide폴더 out/   → out/front-walk.png, back-walk.png, hello.png, think.png(생각4+기다리기4), win.png, lose.png
import sys,os,math
import numpy as np
from PIL import Image,ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G
from run_guide import Fig,cr,SKIN,SKIN_D,CAPE,CAPE_D,NAVY,YEL,OUT
from faces import cut,head as cut_head
W,H,GX,GY=800,760,400,728
CW,CH,X0,Y0=549,732,126,30
NECK={'front':(214,322),'back':(210,322)}
SOLE=(20,34,70)
def R(a): return math.radians(a)
CUT_B=[(0,0),(427,0),(427,296),(310,297),(305,300),(300,299.5),(297.5,297),(293,303),(286,310),(278,314.5),(270,316.5),(262,318),(257,318),(252,320.5),(244,325),(237,327.8),(234,324.5),(231,319),(225,323.5),(216,329),(208.5,332.5),(201,328.5),(192,323.5),(184.5,319),(177,324.5),(171,327.5),(165,325),(157,320),(152,317),(144,311),(137,313),(127,313.5),(119,311.5),(116,308.5),(119,301),(117,295),(105,297),(0,297)]
def heads(d): return {'front':cut_head(d,'front'),'back':cut(Image.open(f'{d}/back.png'),CUT_B)}
def head_at(hd,view,N,roll):
    P=40; z=Image.new('RGBA',(hd.width+2*P,hd.height+2*P),(0,0,0,0)); z.paste(hd,(P,P)); n=NECK[view]; r=z.rotate(-roll,resample=Image.BICUBIC,center=(n[0]+P,n[1]+P)); x,y=round(N[0]-n[0])-P,round(N[1]-n[1])-P
    o=Image.new('RGBA',(W,H),(0,0,0,0)); o.alpha_composite(r.crop((max(0,-x),max(0,-y),min(r.width,W-x),min(r.height,H-y))),(max(0,x),max(0,y))); return o
def arm(f,S,s,a):
    """a=dict(A 윗팔, B 아래팔 각도: 0 아래, 90 바깥, 180 위, - 안쪽 / la,lb 길이 / hand)"""
    A,B=R(a['A']),R(a['B']); la,lb=60*a.get('la',1),52*a.get('lb',1); E=(S[0]+s*la*math.sin(A),S[1]+la*math.cos(A)); u=(s*math.sin(B),math.cos(B)); Wr=(E[0]+lb*u[0],E[1]+lb*u[1]); F=(Wr[0]+15*u[0],Wr[1]+15*u[1]); k=a.get('k',1)
    f.limb([S,E,Wr],[46,42,36],SKIN)
    if a.get('hand')=='open':
        t=math.atan2(u[0],u[1]); f.circ(F[0],F[1],20,SKIN)
        for q,l in ((-.60,25),(-.20,29),(.20,29),(.60,25),(1.45*s,22)):
            z=t+q; f.limb([(F[0]+10*math.sin(z),F[1]+10*math.cos(z)),(F[0]+(12+l)*math.sin(z),F[1]+(12+l)*math.cos(z))],[14,13],SKIN)
        f.circ(F[0],F[1],18,SKIN,0)
    else:
        f.circ(F[0],F[1],21*k,SKIN); t=math.atan2(u[0],u[1])
        for q in (-.5,.05,.6): z=t+q; f.line([(F[0]+11*k*math.sin(z),F[1]+11*k*math.cos(z)),(F[0]+19*k*math.sin(z),F[1]+19*k*math.cos(z))],SKIN_D,3)
    f.limb([S,E,Wr,F],[46,42,36,34],SKIN,0); return F
def shoe(f,A,s,k,kind,back):
    q=lambda p:[(A[0]+x*k,A[1]+y*k) for x,y in p]
    if kind=='sole':
        f.poly(q(cr([(-34,-20),(-36,14),(-24,38),(0,44),(24,38),(36,14),(34,-20),(20,-40),(0,-44),(-20,-40)])),NAVY); f.line(q(cr([(-20,16),(0,24),(20,16)],8,False)),SOLE,4); return
    up=14 if kind=='toe' else 0; f.poly(q(cr([(-31,-4),(-38,14),(-39,30-up),(-28,42-up*.6),(0,45-up*.6),(28,42-up*.6),(39,30-up),(38,14),(31,-4),(0,-8)])),NAVY)
    if kind=='toe': f.poly(q(cr([(-37,24),(-28,38),(0,44),(28,38),(37,24),(24,30),(0,34),(-24,30)])),SOLE,4)
    if not back: f.poly(q(cr([(-20,2),(0,-2),(20,2),(22,9),(0,13),(-22,9)])),YEL,3)
def figure(P,hd,view='front',info=None):
    back=view=='back'; f=Fig(W,H); hx,hy=GX+P.get('hx',0),GY-P['h']; r=R(P.get('roll',0)); T=lambda u,v:(hx+u*math.cos(r)+v*math.sin(r),hy+u*math.sin(r)-v*math.cos(r)); sd=P.get('sd',0); cs,cf,cl=P.get('cape',(0,1,0))
    sh={s:T(s*62,138-sd) for s in (-1,1)}; ft={}
    for s,k in ((-1,'L'),(1,'R')):
        x,v,*z=P['f'+k]; ft[s]=((GX+x,GY-v),z[0] if z else 1.,z[1] if len(z)>1 else '')
    B=lambda u,v,w=1.:T(u*(1+(cf-1)*w)+cs*w,v+cl*w)               # 망토 아래쪽은 흔들림을 받는다
    capeP=cr([T(-50,172),T(-92,120),B(-140,30,.6),B(-172,-43),B(-160,-72),B(-130,-85),B(-118,-58),B(-70,-60),B(0,-58),B(70,-60),B(118,-58),B(130,-85),B(160,-72),B(172,-43),B(140,30,.6),T(92,120),T(50,172),T(0,178)],8)
    def leg(s,front=False):
        A,k,kind=ft[s]; J=T(s*(46 if front else 37),14 if front else 0); d=math.hypot(A[0]-J[0],A[1]-J[1]) or 1; n=((A[0]-J[0])/d,(A[1]-J[1])/d); l=min(58,.55*d); Hm=(J[0]+n[0]*l,J[1]+n[1]*l); f.limb([J,(A[0],A[1]+4)],[56*k,50*k],SKIN); shoe(f,A,s,k,kind,back); f.limb([J,(A[0]*.75+J[0]*.25,A[1]*.75+J[1]*.25)],[56*k,51*k],SKIN,0); return Hm,n,k
    def shorts(s,Hm,n,k):
        I0,O0,C=T(0,57),T(s*70,57),T(0,-10); w=39*k; nx,ny=(-n[1],n[0]); sg=1 if nx*s>0 else -1; Oh=(Hm[0]+nx*w*sg,Hm[1]+ny*w*sg); Ih=(Hm[0]-nx*w*sg,Hm[1]-ny*w*sg)
        inn=[(I0[0]+(C[0]-I0[0])*t/.6,I0[1]+(C[1]-I0[1])*t/.6) if t<.6 else (C[0]+(Ih[0]-C[0])*(t-.6)/.4,C[1]+(Ih[1]-C[1])*(t-.6)/.4) for t in np.linspace(0,1,31)]; Q=T(s*76,10); out=[((1-t)**2*O0[0]+2*t*(1-t)*Q[0]+t*t*Oh[0],(1-t)**2*O0[1]+2*t*(1-t)*Q[1]+t*t*Oh[1]) for t in np.linspace(0,1,31)]
        for b,c in enumerate((YEL,NAVY,YEL,NAVY,YEL)): i,j=b*6,(b+1)*6; f.poly(inn[i:j+1]+out[i:j+1][::-1],c,0)
        f.line(out,OUT,5); f.line([out[-1],inn[-1]],OUT,5); f.line(inn[17:],OUT,5); f.line([inn[0],out[0]],OUT,5)
    arms=[(s,P['a'+k]) for s,k in ((-1,'L'),(1,'R')) if k not in P.get('skip','')]; hand={}
    order=sorted((-1,1),key=lambda s:(ft[s][1]))                    # 뒤로 간 발부터
    if not back:
        if 'cape' not in P.get('skip',''): f.poly(capeP,CAPE)
        for s,a in arms:
            if a.get('at')=='back': hand[s]=arm(f,sh[s],s,a)
        hm={s:leg(s) for s in order}; f.poly(cr([T(-72,38),T(-65,80),T(-60,108),T(-66,136-sd),T(-40,164),T(0,170),T(40,164),T(66,136-sd),T(60,108),T(65,80),T(72,38)],8),SKIN); b=T(0,72); f.line([b,(b[0],b[1]+5)],(190,96,60),5)
        f.poly([T(-21,150),T(-21,196),T(21,196),T(21,150)],(242,146,96),4)              # 목
        sit=any(ft[s][2]=='sole' for s in ft)
        for s in order: shorts(s,*hm[s])
        for s,a in arms:
            if a.get('at','front')=='front': hand[s]=arm(f,sh[s],s,a)
        if sit:                                                     # 앉으면 앞으로 뻗은 다리와 신발 바닥이 맨 앞
            for s in order: leg(s,True)
        for s in (-1,1): f.poly(cr([T(0,176),T(s*24,194),T(s*58,184),T(s*86,150-sd),T(s*94,122-sd),T(s*74,128-sd),T(s*50,146),T(s*22,152),T(0,152)],8),CAPE)
        c=T(0,165); f.d.ellipse([(c[0]-24)*G.SS,(c[1]-17)*G.SS,(c[0]+24)*G.SS,(c[1]+17)*G.SS],fill=OUT); f.d.ellipse([(c[0]-19)*G.SS,(c[1]-12)*G.SS,(c[0]+19)*G.SS,(c[1]+12)*G.SS],fill=(245,245,245))
    else:
        hm={s:leg(s) for s in order[::-1]}; f.poly([T(-70,57),T(70,57),T(70,0),T(-70,0)],YEL,0)
        for s in order[::-1]: shorts(s,*hm[s])
        f.poly(capeP,CAPE)
        for s,a in arms: hand[s]=arm(f,sh[s],s,a)
        f.poly(cr([T(-72,150),B(-80,60,.4),B(-98,-20,.8),B(-104,-52),B(-60,-60),B(0,-58),B(60,-60),B(104,-52),B(98,-20,.8),B(80,60,.4),T(72,150),T(0,160)],8),CAPE,0)
        for s in (-1,1): f.line([T(s*72,150),B(s*80,60,.4),B(s*97,-10,.8)],OUT,5)
        for u in (-34,30): f.line([T(u*.8,110),B(u*1.1,40,.5),B(u*1.4,-40)],CAPE_D,4)
        f.poly(cr([T(-60,184),T(-92,160),T(-94,144),T(-50,134),T(0,122),T(50,134),T(94,144),T(92,160),T(60,184),T(0,192)],8),CAPE)
    im=f.im.resize((W,H),Image.LANCZOS); N=T(0,190+P.get('dy',0)); im.alpha_composite(head_at(hd,view,N,P.get('hroll',0)+P.get('roll',0)))
    top=[(s,a) for s,a in arms if a.get('at')=='top']
    tl=None
    if top and not back:
        g=Fig(W,H)
        for s,a in top: hand[s]=arm(g,sh[s],s,a)
        tl=g.im.resize((W,H),Image.LANCZOS); im.alpha_composite(tl)
    if info is not None: info.append(dict(neck=N,nod=P.get('hroll',0)+P.get('roll',0),top=tl,hand={('L','R')[s>0]:hand[s] for s in hand}))
    return im
def AR(A,B,**k): return dict(A=A,B=B,**k)
T0=.60
def step(ph):
    """앞뒤 자리 z(1 앞, -1 뒤)와 발을 든 높이"""
    ph%=1
    if ph<=T0: return 1-2*ph/T0,0.
    t=(ph-T0)/(1-T0); e=t*t*(3-2*t); return -1+2*e,34*math.sin(math.pi*t)**1.1
def walk(i,view='front',n=16):
    p=i/n; w=2*math.pi; o={}; sg=1 if view=='front' else -1
    for s,k,ph in ((-1,'L',p),(1,'R',p+.5)): z,l=step(ph); o['f'+k]=(s*(35-3*(l/34)),42+l-7*z*sg,1+.07*z*sg)
    for s,k,c in ((-1,'L',-math.cos(w*p)),(1,'R',math.cos(w*p))):
        o['a'+k]=AR(14-2*c,(-6-22*c) if view=='front' else 10+4*c*0,la=.96,lb=.94-.08*abs(c) if view=='front' else .95-.10*c,k=1+.06*c*sg,at='front' if c>-.25 else 'back')
    o.update(h=150-3.5*math.cos(2*w*p),hx=-5*math.sin(w*(p-.05)),roll=-1.6*math.sin(w*(p-.05)),hroll=1.4*math.sin(w*(p-.10)),cape=(9*math.sin(w*(p-.18)),1.,2.5*math.cos(2*w*(p-.1)))); return o
DN=AR(14,11)
ST=dict(fL=(-35,42),fR=(35,42))
def P(h,aL,aR,**k): d=dict(h=h,aL=aL,aR=aR,**ST); d.update(k); return d
O=dict(hand='open',at='top')
HELLO=[P(149,DN,AR(36,66,hand='open'),roll=-.6),P(150,DN,AR(76,116,**O),roll=-1.4,hroll=-1),P(151,DN,AR(104,146,**O),roll=-2,hroll=-2),P(150,DN,AR(110,126,**O),roll=-2.4,hroll=-3),P(150,DN,AR(110,138,**O),roll=-2.2,hroll=-2.5),P(151,DN,AR(110,151,**O),roll=-2,hroll=-2),P(150,DN,AR(110,164,**O),roll=-1.8,hroll=-1.5),P(150,DN,AR(110,177,**O),roll=-1.6,hroll=-1)]
CH1=AR(8,-78,lb=1.35); HP=AR(48,-50); 
THINK=[P(149,AR(12,-28),AR(18,-58),roll=.6),P(149,AR(10,-58,lb=1.2),AR(20,-92,lb=1.1),roll=1.2,hroll=2),P(148,CH1,AR(30,-146,la=.76,lb=1.32,at='top'),roll=1.6,hroll=5,dy=-6),P(148,CH1,AR(30,-139,la=.76,lb=1.26,at='top'),roll=1.6,hroll=6,dy=-7),
 P(149,AR(32,-6),AR(32,-6)),P(150,HP,HP),P(150,HP,HP,fR=(37,42,1.,'toe'),roll=-1),P(151,HP,HP,fR=(38,48,1.04,'toe'),roll=-1.6)]
U=lambda A,B:AR(A,B,at='top')
WIN=[P(112,AR(34,24),AR(34,24),fL=(-40,42),fR=(40,42),cape=(0,1,4)),P(97,AR(44,40),AR(44,40),fL=(-42,42),fR=(42,42),cape=(0,1,8)),P(160,U(112,158),U(112,158),fL=(-34,58,.96),fR=(34,58,.96),cape=(0,.94,-6)),P(178,U(134,166),U(134,166),fL=(-40,84,.95),fR=(42,100,.95),cape=(0,.92,-4)),
 P(182,U(138,168),U(138,168),fL=(-64,92,.95),fR=(64,92,.95),cape=(0,1.12,34)),P(174,U(126,160),U(126,160),fL=(-50,66,.97),fR=(50,66,.97),cape=(0,1.2,62)),P(108,U(98,146),U(98,146),fL=(-42,42),fR=(42,42),cape=(0,1.14,44)),P(147,U(114,158),U(114,158),fL=(-37,42),fR=(37,42),cape=(0,1.02,10))]
LOSE=[P(147,AR(9,3),AR(9,3),dy=-7,sd=3),P(137,AR(7,-4),AR(7,-4),fL=(-38,42),fR=(38,42),dy=-13,sd=7),P(114,AR(13,6),AR(13,6),fL=(-44,41,1.04),fR=(44,41,1.04),dy=-15,sd=7,cape=(0,1.02,16)),P(80,AR(28,18),AR(28,18),fL=(-54,40,1.1),fR=(54,40,1.1),dy=-13,sd=5,cape=(0,1.04,40)),
 P(50,AR(40,16),AR(40,16),fL=(-50,44,1.12,'sole'),fR=(50,44,1.12,'sole'),dy=-14,sd=5,cape=(0,1.06,64)),P(56,AR(36,12),AR(36,12),fL=(-49,44,1.12,'sole'),fR=(49,44,1.12,'sole'),dy=-8,sd=3,cape=(0,1.04,58)),P(50,AR(34,12),AR(34,12),fL=(-49,44,1.12,'sole'),fR=(49,44,1.12,'sole'),dy=-20,sd=8,cape=(0,1.02,62)),P(51,AR(35,12),AR(35,12),fL=(-49,44,1.12,'sole'),fR=(49,44,1.12,'sole'),dy=-14,sd=1,cape=(0,1.02,61))]
SHEETS=[('front-walk','front',[walk(i) for i in range(8)]),('back-walk','back',[walk(i,'back') for i in range(8)]),('hello','front',HELLO),('think','front',THINK),('win','front',WIN),('lose','front',LOSE)]
def window(im,gap=20):
    a=np.where(np.asarray(im)[...,3].max(0)>10)[0]; l,r=a.min(),a.max()+1; x=X0
    if l-x<gap or x+CW-r<gap: x=(l+r-CW)//2
    return int(x),Y0
if __name__=='__main__':
    d,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); hs=heads(d)
    for tag,view,fr in SHEETS:
        o=Image.new('RGB',(1536,1024),G.GREEN)
        for k,p in enumerate(fr): im=figure(p,hs[view],view); x,y=window(im); a=im.crop((x,y,x+CW,y+CH)).resize((384,512),Image.LANCZOS); o.paste(a,(k%4*384,k//4*512),a)
        o.save(f'{out}/{tag}.png')
