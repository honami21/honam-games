# 깨비샘 달리기 자세 안내 그림(16장 한 바퀴)을 만든다. 완성 그림이 아니라, 그림 모델이 자세를 따라 그리게 하는 밑그림이다.
# 쓰는 법: python3 run_guide.py side.png out/
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw
SS=3
OUT=(26,18,16); SKIN=(255,194,150); SKIN_D=(238,170,128); YEL=(253,210,48); NAVY=(27,46,92); CAPE=(48,48,48); CAPE_D=(34,34,34)
def dark(c,k=.80): return tuple(int(v*k) for v in c)
def pspline(keys):
    """주기 1 인 부드러운 곡선(카디널 스플라인)"""
    keys=sorted(keys); P=np.array([k[0] for k in keys]); V=np.array([k[1] for k in keys],float); n=len(P)
    V=V.reshape(n,-1)
    m=np.zeros_like(V)
    for i in range(n):
        a,b=(i-1)%n,(i+1)%n
        dt=(P[b]-P[a])%1 or 1
        m[i]=(V[b]-V[a])/dt
    def f(t):
        t%=1
        i=np.searchsorted(P,t,side='right')-1
        i%=n; j=(i+1)%n
        h=(P[j]-P[i])%1 or 1
        u=((t-P[i])%1)/h
        r=(2*u**3-3*u**2+1)*V[i]+(u**3-2*u**2+u)*h*m[i]+(-2*u**3+3*u**2)*V[j]+(u**3-u**2)*h*m[j]
        return r if len(r)>1 else float(r[0])
    return f
legL=pspline([(0,82),(.08,74),(.18,68),(.27,74),(.36,84),(.46,82),(.6,72),(.72,70),(.82,74),(.92,82)])   # 다리 길이: 뻗을 때 늘고 접을 때 준다(만화식 과장)
TO=.36                       # 발이 땅에서 떨어지는 때(한 바퀴 중)
FX0,FX1=84.,-98.             # 땅 딛는 동안 발목이 몸 기준으로 움직이는 거리(일정한 속도 → 발 미끄러짐 없음)
# 엉덩이 높이(땅에서): 한 걸음마다 한 번 출렁인다. 딛고 눌릴 때 낮고, 공중에서 높다.
def hip_h(p):
    q=(p*2)%1                # 한 걸음 안에서의 위치
    return 174+13*math.cos(2*math.pi*(q-.86))+1.5*math.cos(4*math.pi*(q-.9))
ankle_up=pspline([(0,50),(.05,46),(.12,44),(.20,44),(.28,53),(.36,70),(.99,50)])
foot=pspline([(0,14),(.05,3),(.10,0),(.20,0),(.28,-18),(.36,-46),(.45,-74),(.54,-86),(.63,-74),(.71,-46),(.79,-20),(.87,2),(.94,14)])
def leg(p,p_body):
    """발목 위치(엉덩이 기준, x 앞 / y 아래)와 발 각도"""
    p%=1; H=hip_h(p_body)
    if p<=TO:
        x=FX0+(FX1-FX0)*p/TO; y=H-ankle_up(p)
    else:
        # 떠 있는 동안: 땅 구간과 자연스럽게 이어지게 양끝을 땅 값으로 맞춘다
        y0=hip_h((p_body-(p-TO))%1)-ankle_up(TO); y1=hip_h((p_body+(1-p))%1)-ankle_up(0)
        K=[(TO,(FX1,y0)),(.45,(-120,108)),(.54,(-112,86)),(.63,(-78,78)),(.71,(-28,90)),(.79,(30,98)),(.87,(76,108)),(.94,(95,124)),(1.0,(FX0,y1))]
        v=(FX1-FX0)/TO
        x,y=herm(K,p,(v,60),(v,40))
    L1=L2=legL(p); d=math.hypot(x,y); m=(L1+L2)*.995
    if d>m: x,y=x*m/d,y*m/d
    return x,y,foot(p),L1
def herm(K,t,d0,d1):
    P=[k[0] for k in K]; V=np.array([k[1] for k in K],float); n=len(P); M=np.zeros_like(V)
    for i in range(1,n-1): M[i]=(V[i+1]-V[i-1])/(P[i+1]-P[i-1])
    M[0]=d0; M[-1]=d1
    i=max(0,min(n-2,int(np.searchsorted(P,t,side='right'))-1)); h=P[i+1]-P[i]; u=(t-P[i])/h
    return (2*u**3-3*u**2+1)*V[i]+(u**3-2*u**2+u)*h*M[i]+(-2*u**3+3*u**2)*V[i+1]+(u**3-u**2)*h*M[i+1]
def knee(x,y,L1):
    L2=L1; d=min(math.hypot(x,y),L1+L2-.01); a=math.atan2(x,y); o=math.acos(max(-1,min(1,(d*d+L1*L1-L2*L2)/(2*d*L1))))
    t=a+o; return L1*math.sin(t),L1*math.cos(t),t
class Fig:
    def __init__(s,W,H): s.im=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); s.d=ImageDraw.Draw(s.im)
    def poly(s,pts,fill,ol=5):
        q=[(x*SS,y*SS) for x,y in pts]
        s.d.polygon(q,fill=fill)
        if ol: s.line(pts+[pts[0]],OUT,ol)
    def line(s,pts,c,w):
        q=[(x*SS,y*SS) for x,y in pts]; r=w*SS/2
        s.d.line(q,fill=c,width=int(round(w*SS)),joint='curve')
        for x,y in (q[0],q[-1]): s.d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    def limb(s,pts,ws,fill,ol=5):
        """두께가 변하는 팔다리: 어두운 테두리를 먼저, 살을 위에"""
        for k,c in ((ol,OUT),(0,fill)):
            for (a,b),(wa,wb) in zip(zip(pts,pts[1:]),zip(ws,ws[1:])):
                n=26
                for i in range(n+1):
                    t=i/n; x=a[0]+(b[0]-a[0])*t; y=a[1]+(b[1]-a[1])*t; r=(wa+(wb-wa)*t)/2+k
                    s.d.ellipse(((x-r)*SS,(y-r)*SS,(x+r)*SS,(y+r)*SS),fill=c)
    def circ(s,x,y,r,fill,ol=5):
        s.d.ellipse(((x-r-ol)*SS,(y-r-ol)*SS,(x+r+ol)*SS,(y+r+ol)*SS),fill=OUT); s.d.ellipse(((x-r)*SS,(y-r)*SS,(x+r)*SS,(y+r)*SS),fill=fill)
def cr(pts,n=10,closed=True):
    P=np.array(pts,float); N=len(P); o=[]
    for i in range(N if closed else N-1):
        p0,p1,p2,p3=P[(i-1)%N] if closed or i>0 else P[i],P[i],P[(i+1)%N],P[(i+2)%N] if closed or i<N-2 else P[i+1]
        for k in range(n):
            t=k/n; o.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3)))
    if not closed: o.append(tuple(P[-1]))
    return o
def rot(p,a): c,s=math.cos(a),math.sin(a); return p[0]*c-p[1]*s,p[0]*s+p[1]*c
def head_layer(side):
    im=Image.open(side).convert('RGBA'); W,H=im.size
    m=Image.new('L',(W*4,H*4),0)
    cut=[(0,0),(W,0),(W,332),(300,330),(247,321),(238,322),(222,317),(206,313),(190,312),(174,315),(158,321),(120,332),(0,332)]
    ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in cut],fill=255); m=m.resize((W,H),Image.LANCZOS)
    a=np.array(im); a[...,3]=(a[...,3].astype(int)*np.array(m)//255).astype('uint8'); return Image.fromarray(a)
NECK=(208,318)               # side.png 에서 목이 몸에 붙는 자리
def shoe(f,ank,pitch,k=1.):
    a=-math.radians(pitch)
    S=[(-33,4),(-36,22),(-32,38),(-18,43),(20,44),(52,43),(66,36),(67,24),(56,13),(36,5),(22,8),(4,14),(-14,10),(-26,2)]
    pts=[(ank[0]+rot(p,a)[0],ank[1]+rot(p,a)[1]) for p in cr(S)]
    f.poly(pts,NAVY if k==1 else dark(NAVY,k))
    Y=[(16,10),(36,5),(54,12),(44,18),(26,17)]
    f.poly([(ank[0]+rot(p,a)[0],ank[1]+rot(p,a)[1]) for p in cr(Y)],YEL if k==1 else dark(YEL,k),3)
def shorts(f,W,Hp,ta,lean,k=1.,front=True):
    """허리에서 허벅지를 따라 휘는 반바지 한쪽. 가로줄 5칸(노랑·남색·노랑·남색·노랑)"""
    E=(Hp[0]+76*math.sin(ta),Hp[1]+76*math.cos(ta)); n=30; L=[];R=[]
    for i in range(n+1):
        t=i/n; x=(1-t)**2*W[0]+2*t*(1-t)*Hp[0]+t*t*E[0]; y=(1-t)**2*W[1]+2*t*(1-t)*Hp[1]+t*t*E[1]
        v=max(0,min(1,(t-.36)/.28)); v=v*v*(3-2*v); g=(-lean)*(1-v)+ta*v   # 허리 쪽 두 줄은 몸통, 아래 두 줄은 허벅지 방향. 굽는 곳은 가운데 노란 줄
        w=(112*(1-t)+88*t)/2
        nx,ny=math.cos(g),-math.sin(g); L.append((x-nx*w,y-ny*w)); R.append((x+nx*w,y+ny*w))
    f.poly(L+R[::-1],YEL if k==1 else dark(YEL,k),5)
    for b,c in enumerate((YEL,NAVY,YEL,NAVY,YEL)):
        i,j=b*n//5,(b+1)*n//5; f.poly(L[i:j+1]+R[i:j+1][::-1],c if k==1 else dark(c,k),0)
    f.line(L+R[::-1]+[L[0]],OUT,5)
def arm(f,S,p,k,near):
    """p: 같은 쪽 다리의 위치. 다리가 앞이면 팔은 뒤"""
    up=math.radians(-15-44*math.cos(2*math.pi*(p-.02))); el=math.radians(82-9*math.cos(2*math.pi*(p-.10)))
    E=(S[0]+60*math.sin(up),S[1]+60*math.cos(up)); g=up+el; Wr=(E[0]+50*math.sin(g),E[1]+50*math.cos(g))
    c=SKIN if k==1 else dark(SKIN,k)
    f.limb([S,E,Wr],[46,42,36],c); F=(Wr[0]+18*math.sin(g),Wr[1]+18*math.cos(g)); f.circ(F[0],F[1],22,c)
    f.limb([S,E,Wr,F],[46,42,36,36],c,0)
    # 손가락 자국(엄지 빼고 셋)
    for q in (-.5,.15,.8):
        a=g+q; f.line([(F[0]+12*math.sin(a),F[1]+12*math.cos(a)),(F[0]+20*math.sin(a),F[1]+20*math.cos(a))],SKIN_D if k==1 else dark(SKIN_D,k),3)
def cape(f,N,A,p):
    """N: 목 뒤, A: 겨드랑이 쪽. 뒤로 흩날리며 물결이 끝으로 흘러간다"""
    n=16; q=2*p; L=238.; x,y=(N[0]+A[0])/2,(N[1]+A[1])/2; top=[];bot=[]
    for i in range(n+1):
        s=i/n
        a=math.radians(47-24*s+ (4+15*s)*math.sin(2*math.pi*(q-.62*s-.05)) )
        if i: x-=L/n*math.cos(a); y+=L/n*math.sin(a)
        w=(66+92*s**.85)/2*(1+.05*math.sin(2*math.pi*(q-.62*s+.2)))
        nx,ny=math.sin(a),math.cos(a); top.append((x-nx*w,y-ny*w)); bot.append((x+nx*w,y+ny*w))
    a_end=a; T,B=top[-1],bot[-1]; mid=((T[0]+B[0])/2,(T[1]+B[1])/2)
    c,s_=math.cos(a_end),math.sin(a_end)
    tipT=(T[0]-26*c,T[1]+26*s_-10); tipB=(B[0]-30*c,B[1]+30*s_-6)
    hem=cr([T,tipT,(T[0]*.72+B[0]*.28+6*c,T[1]*.72+B[1]*.28-6*s_),mid,(T[0]*.28+B[0]*.72+6*c,T[1]*.28+B[1]*.72-6*s_),tipB,B],8,False)
    f.poly(top+hem+bot[::-1],CAPE)
    for u in (.36,.66):
        f.line([(top[i][0]*(1-u)+bot[i][0]*u,top[i][1]*(1-u)+bot[i][1]*u) for i in range(3,n)],CAPE_D,4)
def frame(p,head,W=620,H=760,gx=370,gy=728,skip=''):
    """skip: 'far', 'near', 'near far' 를 주면 그 팔을 빼고 그린다(손을 바꿔 끼울 때 뒤를 메우려고)"""
    f=Fig(W,H); h=hip_h(p); hx,hy=gx,gy-h; lean=math.radians(13+1.5*math.sin(4*math.pi*p))
    up=lambda d,side=0:(hx+d*math.sin(lean)+side*math.cos(lean),hy-d*math.cos(lean)+side*math.sin(lean))
    N=up(170); Wst=up(38); Sh=up(136,-6); ShF=up(134,10)
    legs=[]
    for k,pp in ((1.,(p+.5)%1),(1.,p)):
        x,y,a,ll=leg(pp,p); kx,ky,ta=knee(x,y,ll); legs.append((k,(hx,hy),(hx+kx,hy+ky),(hx+x,hy+y),a,ta))
    if 'far' not in skip: arm(f,ShF,(p+.5)%1,1.,False)
    def one(l,only=None):
        k,Hp,K,A,a,ta=l
        f.limb([Hp,K,A],[60,54,46],SKIN if k==1 else dark(SKIN,k)); shoe(f,A,a,k); f.limb([K,(A[0]*.8+K[0]*.2,A[1]*.8+K[1]*.2)],[54,47],SKIN if k==1 else dark(SKIN,k),0)
        shorts(f,Wst,Hp,ta*.85,lean*.7,k)
    cape(f,up(150,-24),up(104,-44),p)
    one(legs[0])
    # 몸통
    T=[up(30,-52),up(70,-56),up(112,-50),up(146,-34),up(158,0),up(146,30),up(108,44),up(70,52),up(30,55)]
    f.poly(cr(T,8),SKIN)
    one(legs[1])
    b=up(62,48); f.line([b,(b[0]+1,b[1]+5)],(190,96,60),4)
    if 'near' not in skip: arm(f,Sh,p,1.,True)
    # 망토 깃과 브로치
    C=[up(120,-60),up(150,-52),up(172,-30),up(178,4),up(166,36),up(146,44),up(140,26),up(143,2),up(128,-26),up(112,-46)]
    f.poly(cr(C,8),CAPE); B=up(151,46); f.circ(B[0],B[1],11,(245,245,245),4)
    # 머리: 원본 그림 그대로
    im=f.im.resize((W,H),Image.LANCZOS); nod=math.radians(3+1.6*math.sin(4*math.pi*(p-.05)))
    hd=head.rotate(-math.degrees(nod),resample=Image.BICUBIC,center=NECK,expand=False)
    pad=Image.new('RGBA',(W,H),(0,0,0,0)); pad.alpha_composite(hd,(max(0,int(round(N[0]-NECK[0]))),max(0,int(round(N[1]-NECK[1]+4))))); im.alpha_composite(pad)
    return im
GREEN=(0,255,0)
def sheet(fr,cols,rows,cw,ch,win):
    """여러 자세를 칸 수에 맞춰 한 장에 놓는다. win: 한 자세에서 잘라 올 범위"""
    o=Image.new('RGB',(cols*cw,rows*ch),GREEN)
    for i,f in enumerate(fr):
        a=f.crop(win).resize((cw,ch),Image.LANCZOS); o.paste(a,(i%cols*cw,i//cols*ch),a)
    return o
if __name__=='__main__':
    side,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); hd=head_layer(side); fr=[frame(i/16,hd) for i in range(16)]
    for i,im in enumerate(fr): im.save(f'{out}/run-guide-{i:02d}.png')
    win=(56,30,56+549,30+732)
    sheet(fr[:8],4,2,384,512,win).save(f'{out}/run-guide-a.png'); sheet(fr[8:],4,2,384,512,win).save(f'{out}/run-guide-b.png')
    s=Image.open(side).convert('RGBA'); g=Image.new('RGB',(s.width+120,s.height+60),GREEN); g.paste(s,(60,30),s); g.resize((g.width*3//2,g.height*3//2),Image.LANCZOS).save(f'{out}/anchor-side.png')
