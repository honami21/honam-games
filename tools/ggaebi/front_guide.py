# 깨비샘 앞모습·뒷모습 동작들의 자세 밑그림. 걷기와 달리기는 반 바퀴(8장)만 그리고 나머지 반은 좌우로 뒤집어 쓴다.
# 쓰는 법: python3 front_guide.py guide폴더 out/   → out/front-walk.png, back-walk.png, hello.png, think.png(생각4+기다리기4), win.png, lose.png, front-run.png, back-run.png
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
# ---- 달리기: 다리가 보는 사람 쪽(z>0)이나 반대쪽으로 뻗으므로 허벅지와 정강이를 앞뒤 순서대로 겹쳐 그린다 ----
def run_shoe(f,A,k,a,front):
    """a: 발끝이 들린 각도(+), 처진 각도(-)"""
    q=lambda P:[(A[0]+x*k,A[1]+y*k) for x,y in P]; sn=math.sin(R(a)); cs=math.cos(R(a))
    if a<-12 and front:                                             # 뒤로 찬 발을 앞에서 보면 발등이 보이고 발끝이 아래로
        b=44*cs-52*sn; f.poly(q(cr([(-29,-8),(-35,.35*b),(-31,.75*b),(-17,.97*b),(0,b),(17,.97*b),(31,.75*b),(35,.35*b),(29,-8),(0,-14)])),NAVY); f.line(q(cr([(-24,.62*b),(0,.72*b),(24,.62*b)],8,False)),SOLE,3); return
    if a<-12:                                                       # 뒤에서 보면 신발 바닥이 보인다
        g=-46*sn; c=44*cs-50*sn-g; w=34; f.poly(q(cr([(-28,-10),(-34,c*.4),(-35,c),(0,c+6),(35,c),(34,c*.4),(28,-10),(0,-14)])),NAVY); f.poly(q(cr([(-w*.80,c-g*.62),(-w,c),(-w*.86,c+g*.62),(0,c+g),(w*.86,c+g*.62),(w,c),(w*.80,c-g*.62),(0,c-g)])),(34,56,108))
        for z in (-.45,-.1,.25,.6): f.line([*q([(-w*.62,c+g*z),(w*.62,c+g*z)])],SOLE,3)
        return
    if not front: f.poly(q(cr([(-31,-4),(-36,14),(-37,30),(-27,42),(0,45),(27,42),(37,30),(36,14),(31,-4),(0,-8)])),NAVY); return
    t=max(0,sn)*52; f.poly(q(cr([(-31,-4),(-38,14),(-39,30),(-28,42),(0,45),(28,42),(39,30),(38,14),(31,-4),(0,-8)])),NAVY)
    if t>3: f.poly(q(cr([(-37,40-t),(-27,43-t*.55),(0,46-t*.5),(27,43-t*.55),(37,40-t),(28,43),(0,47),(-28,43)])),SOLE,4)
    f.poly(q(cr([(-20,2),(0,-2),(20,2),(22,9),(0,13),(-22,9)])),YEL,3)
def run_leg(T,s,d):
    """엉덩이 J, 무릎 K, 발목 A, 반바지 끝 M 의 화면 자리와 크기. d: dict(K,A: (가로, 땅에서 높이, z), pitch)"""
    J=T(s*37,0); K,A=[(GX+x,GY-v) for x,v,_ in (d['K'],d['A'])]; zk,za=d['K'][2],d['A'][2]; return dict(J=J,K=K,A=A,zk=zk,za=za,kk=1+.0012*zk,ka=1+.0012*za,M=(J[0]+(K[0]-J[0])*.94,J[1]+(K[1]-J[1])*.94),sn=abs(zk)/math.hypot(zk,abs(K[1]-J[1]) or 1),pitch=d['pitch'])
def shin(f,l,front):
    K,A,kk,ka=l['K'],l['A'],l['kk'],l['ka']; far=l['za']<l['zk']-18
    if far: run_shoe(f,A,ka,l['pitch'],front)
    f.limb([K,(A[0],A[1]+2)],[56*kk,48*ka],SKIN)
    if not far: run_shoe(f,A,ka,l['pitch'],front)
    if not far and (front or l['pitch']>-12): f.limb([K,(A[0]*.75+K[0]*.25,A[1]*.75+K[1]*.25)],[56*kk,49*ka],SKIN,0)
def tube(f,l):
    """반바지 한쪽: 보는 사람 쪽으로 들린 허벅지는 짧고 둥글게 보인다"""
    J,M=l['J'],l['M']; n=24; o=range(n+1) if l['zk']>0 else range(n,-1,-1)
    def el(i,g,c): t=i/n; x,y=J[0]+(M[0]-J[0])*t,J[1]+(M[1]-J[1])*t; r=38+(41*l['kk']-38)*t; a,b=r+g,r*(.16+.70*l['sn'])+g; f.d.ellipse([(x-a)*G.SS,(y-b)*G.SS,(x+a)*G.SS,(y+b)*G.SS],fill=c)
    for i in o: el(i,5,OUT)
    for i in o: el(i,0,NAVY if n*.34<=i<n*.68 else YEL)
def pelvis(f,T):
    f.poly([T(-71,57)]+cr([T(-71,57),T(-75,30),T(-75,2),T(-37,-14),T(0,-12),T(37,-14),T(75,2),T(75,30),T(71,57)],6,False),YEL); q=lambda v,d:cr([T(-72-3*(57-v)/40,v),T(-36,v-d),T(0,v-d-1),T(36,v-d),T(72+3*(57-v)/40,v)],8,False); f.poly(q(34,3)+q(11,4)[::-1],NAVY,0); f.line([T(-71,57),T(71,57)],OUT,5)
def run_cape(T,D,front):
    """옆으로 벌어져 날리는 망토. 양쪽 끝이 그쪽 발걸음에 맞춰 오르내린다"""
    c=math.cos; lo,c0=(-34,-30) if front else (-20,-17)
    def side(s):
        a=2*math.pi*D['LR'[s>0]]['ph']; u,v=(186+9*c(2*a-.9)+5*c(a),16+15*c(2*a-2.3)+7*c(a+.5)) if front else (172+8*c(2*a-.9)+5*c(a),-6+13*c(2*a-2.3)+6*c(a+.5)); m=7*c(2*a-3.4)
        return [T(s*x,y) for x,y in ((50,172),(88,126),(112+.12*(u-170),74+.25*v),(u-26,v+28),(u-4,v+4),(u-2,v-16),(u-22,v-33),(u-46,v-32),(u-62,v-14+m*.6),(u-84,(v-26)*.6+lo*.4+m),(60,lo+1-m))]
    return cr(side(-1)+[T(0,c0)]+side(1)[::-1]+[T(0,178)],8)
def run_figure(P,hd,view,info):
    front=view=='front'; f=Fig(W,H); hx,hy=GX+P['hx'],GY-P['h']; r=R(P['roll']); T=lambda u,v:(hx+u*math.cos(r)+v*math.sin(r),hy+u*math.sin(r)-v*math.cos(r)); L=[run_leg(T,s,P['D'][k]) for s,k in ((-1,'L'),(1,'R'))]; cape=run_cape(T,P['D'],front); skip=P.get('skip',''); hand={}
    def arms(at):
        for s,k in ((-1,'L'),(1,'R')):
            if k not in skip and at in (None,P['a'+k]['at']): hand[k]=arm(f,T(s*62,136),s,P['a'+k])
    if front:
        if 'cape' not in skip: f.poly(cape,CAPE)
        arms('back'); b,g=sorted(L,key=lambda l:l['zk']); shin(f,b,True)
        f.poly(cr([T(-72,38),T(-65,80),T(-60,108),T(-66,136),T(-40,164),T(0,170),T(40,164),T(66,136),T(60,108),T(65,80),T(72,38)],8),SKIN); n=T(0,72); f.line([n,(n[0],n[1]+5)],(190,96,60),5); f.poly([T(-21,150),T(-21,196),T(21,196),T(21,150)],(242,146,96),4)
        tube(f,b); pelvis(f,T); tube(f,g); shin(f,g,True); arms('front')
        for s in (-1,1): f.poly(cr([T(0,176),T(s*24,194),T(s*58,184),T(s*86,150),T(s*94,122),T(s*74,128),T(s*50,146),T(s*22,152),T(0,152)],8),CAPE)
        c=T(0,165); f.d.ellipse([(c[0]-24)*G.SS,(c[1]-17)*G.SS,(c[0]+24)*G.SS,(c[1]+17)*G.SS],fill=OUT); f.d.ellipse([(c[0]-19)*G.SS,(c[1]-12)*G.SS,(c[0]+19)*G.SS,(c[1]+12)*G.SS],fill=(245,245,245))
    else:
        for j,l in enumerate(sorted(L,key=lambda l:l['za']+l['zk'])):
            if j: pelvis(f,T)
            if l['za']>l['zk']+34: tube(f,l); shin(f,l,False)       # 뒤로 찬 정강이는 허벅지보다 보는 사람 쪽에 있다
            else: shin(f,l,False); tube(f,l)
        f.poly(cape,CAPE); arms(None)
        f.poly(cr([T(-72,150),T(-82,70),T(-94,24),T(-92,-8),T(-60,-19),T(0,-16),T(60,-19),T(92,-8),T(94,24),T(82,70),T(72,150),T(0,160)],8),CAPE,0)
        for s in (-1,1): f.line([T(s*72,150),T(s*82,70),T(s*95,26)],OUT,5)
        f.poly(cr([T(-60,184),T(-92,160),T(-94,144),T(-50,134),T(0,122),T(50,134),T(94,144),T(92,160),T(60,184),T(0,192)],8),CAPE)
    N=T(0,190+P['dy']); nod=P['hroll']+P['roll']; im=f.im.resize((W,H),Image.LANCZOS); im.alpha_composite(head_at(hd,view,N,nod))
    if info is not None: info.append(dict(neck=N,nod=nod,top=None,hand=hand))
    return im
def figure(P,hd,view='front',info=None):
    if 'D' in P: return run_figure(P,hd,view,info)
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
def run(i,view='front',n=16):
    """옆모습 달리기(run_guide)의 다리와 팔을 앞이나 뒤에서 본 자리로 옮긴다. 0번 칸에서 앞에 있는 발도 옆모습과 같은 발이라, 방향을 바꿔도 다리가 이어진다"""
    p=i/n; w=2*math.pi; front=view=='front'; sg=1 if front else -1; top=G.hip_h(p); D={}; o={}; up01=lambda a,b,x:min(1,max(0,(x-a)/(b-a)))
    low=lambda v:v-24*up01(44,top,v)                                # 옆모습은 엉덩이가 24 높다
    tl=lambda z:((.15 if front else .07) if z>0 else .22)*z         # 가까운 것은 아래로, 먼 것은 위로 보인다
    for s,k,ph in ((-1,'L',p if front else p+.5),(1,'R',p+.5 if front else p)):
        ph%=1; x,y,a,l=G.leg(ph,p); kx,ky,_=G.knee(x,y,l); za,zk=sg*x,sg*kx; up=top-y; lift=up01(46,82,up); kick=0 if front else 22*up01(28,78,-a)      # 뒤에서 볼 때는 뒤로 찬 발을 더 들어 신발 바닥이 잘 보이게
        hump=lambda a,b:max(0,math.sin(math.pi*up01(a,b,ph)))**1.2  # 앞으로 가져오는 발과 무릎도 조금 더 든다
        D[k]=dict(ph=ph,K=(s*(37+2*lift),low(top-ky)-tl(zk)+15*hump(.60,1.06),zk),A=(s*(24+13*lift),low(up)-2-tl(za)+kick+26*hump(.50,.98),za),pitch=a)
        u=R(-15-46*math.cos(w*(ph-.02))); g=u+R(84-9*math.cos(w*(ph-.10))); ef,ed=60*math.sin(u),60*math.cos(u); wf,wd=ef+52*math.sin(g),ed+52*math.cos(g); fw,bk=up01(0,70,wf),up01(0,50,-ef)      # 다리가 앞이면 팔은 뒤. ef, wf: 팔꿈치와 손목이 앞으로 나온 거리
        E=(14+22*bk,ed+tl(sg*ef)+8*bk); q=((14+8*bk-34*fw if front else 12+10*bk-20*fw)-E[0],wd+tl(sg*wf)+6*bk-E[1])
        o['a'+k]=dict(A=math.degrees(math.atan2(*E)),la=math.hypot(*E)/60,B=math.degrees(math.atan2(*q)),lb=math.hypot(*q)/52,k=1+.0016*sg*wf,at='front' if sg*wf>12 else 'back')
    o.update(D=D,h=top-24,hx=-4*math.sin(w*(p-.05))*sg,roll=-2.4*math.sin(w*(p-.05))*sg,hroll=2*math.sin(w*(p-.10))*sg,dy=-5 if front else -2); return o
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
SHEETS=[('front-walk','front',[walk(i) for i in range(8)]),('back-walk','back',[walk(i,'back') for i in range(8)]),('hello','front',HELLO),('think','front',THINK),('win','front',WIN),('lose','front',LOSE),('front-run','front',[run(i) for i in range(8)]),('back-run','back',[run(i,'back') for i in range(8)])]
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
