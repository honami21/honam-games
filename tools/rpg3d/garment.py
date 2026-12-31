"""옷 조각: 원화에서 잰 윤곽(픽셀)으로 둥글게 이어 만든다. 왼쪽(+X)을 만들고 오른쪽은 뒤집는다.
윤곽 표: y 는 원화의 세로 픽셀, 폭은 몸 가운데에서 바깥쪽으로 잰 픽셀, 앞뒤는 몸 가운데(옆모습 x=655)에서 잰 픽셀."""
import numpy as np
from kit import *
from body import PX,z
def tab(T):
    """[(y, a, b, ...)] → y 로 매끄럽게 읽는 함수"""
    from scipy.interpolate import PchipInterpolator
    T=np.array(sorted(T),float); f=PchipInterpolator(T[:,0],T[:,1:],axis=0,extrapolate=False); lo,hi=T[0,0],T[-1,0]
    return lambda y: f(np.clip(y,lo,hi))
def sell(a,n):
    """초타원의 한 점 (cos, sin)"""
    c,s=np.cos(a),np.sin(a); return np.sign(c)*np.abs(c)**(2/n),np.sign(s)*np.abs(s)**(2/n)
def P3(x,d,y): return np.stack([np.asarray(x)*PX,-np.asarray(d)*PX,z(np.asarray(y))],-1)
def mirror(p,name=None):
    q=p.copy(); q.V[:,0]*=-1; q.F=[f[::-1] for f in q.F]; q.name=name or p.name
    q.W={(k.replace('Left','Right') if k.startswith('Left') else k.replace('Right','Left') if k.startswith('Right') else k):w for k,w in p.W.items()}; return q
def prune(p):
    """쓰지 않는 꼭짓점 없애기"""
    u=np.unique(np.concatenate([np.array(f) for f in p.F])); m=np.full(len(p.V),-1); m[u]=np.arange(len(u))
    p.V=p.V[u]; p.UV=p.UV[u]; p.F=[[int(m[i]) for i in f] for f in p.F]; p.W={k:w[u] for k,w in p.W.items()}; p.attr={k:np.asarray(a)[u] for k,a in p.attr.items()}; return p
# ---------------------------------------------------------------- 바지
#  y  바깥 안쪽 앞  뒤
BAJI=tab([(392,64,0,58,48),(420,78,0,64,54),(445,92,0,69,58),(470,103,0,73,61),(500,114,0,77,62),(535,124,1,81,63),(565,128,4,82,64),(600,133,8,82,67),(640,140,11,82,74),(665,148,12.5,82,79),(685,155,13,82,85),(702,157,12,81,88),(718,155,12,78,89),(732,151,16,70,86),(743,142,26,61,78),(752,134,36,55,68),(760,129,43,50,58),(768,122,48,42,50),(780,117,52,36,46)])
YC=532.
def baji(no=20,ni=8):
    Y=np.array([396,418,440,462,484,508,YC,556,580,604,628,650,670,688,704,718,730,740,748,755,761,767,775.])
    jc=int(np.where(Y==YC)[0][0]); al=np.radians(24); N=no+ni; rows=[]
    half=ni//2
    for j,y in enumerate(Y):
        o,i_,f,b=BAJI(y)
        # 바깥쪽 기둥
        t=np.linspace(0,1,no+1); aD=-np.pi/2+t*np.pi; aF=-(np.pi/2+al)+t*(np.pi+2*al)
        c,s=sell(aD,2.25); xD=c*o; dD=-s*np.where(s<0,f,b)
        cx=(o+i_)/2; hx=(o-i_)/2; c,s=sell(aF,2.15); xF=cx+c*hx; dF=-s*np.where(s<0,f,b)
        k=ss(YC-26,YC+66,y); xo=xD*(1-k)+xF*k; do=dD*(1-k)+dF*k
        if y<=YC: xo[0]=xo[-1]=0
        # 안쪽 기둥 (앞 → 뒤)
        u=np.linspace(0,1,ni+1); aI=-(np.pi/2+al)-u*(np.pi-2*al); c,s=sell(aI,2.15); xI=cx+c*hx; dI=-s*np.where(s<0,f,b)
        dS=do[0]+(do[-1]-do[0])*u; k2=ss(YC,YC+70,y); xi=xI*k2+xo[0]*(1-k2)*0; di=dI*k2+dS*(1-k2); fade=1-ss(YC,YC+95,y); yi=y+34*np.sin(np.pi*u)*fade
        if j<=jc: xi=np.zeros(ni+1); di=dS; yi=(YC if j==jc else y)+34*np.sin(np.pi*u)*(j==jc)
        # 고리: 안쪽 가운데 → 앞 → 바깥 → 뒤 → 안쪽 가운데
        x=np.r_[xi[half::-1][:-1],xo,xi[ni-1:half-1:-1]]; d=np.r_[di[half::-1][:-1],do,di[ni-1:half-1:-1]]; yy=np.r_[np.broadcast_to(yi,(ni+1,))[half::-1][:-1],np.full(no+1,y),np.broadcast_to(yi,(ni+1,))[ni-1:half-1:-1]]
        rows.append(np.stack([x,d,yy],1))
    R=np.array(rows); M=len(Y); 
    # 주름: 무릎 아래 묶은 곳으로 모이는 굵은 골과 허벅지의 느슨한 세로 주름
    ang=np.linspace(0,2*np.pi,N+1); amp=1.2+3.2*ss(690,742,Y)*(1-ss(752,768,Y))+1.4*ss(560,640,Y)*(1-ss(690,720,Y)); w=np.cos(ang[None]*6+1.1+.012*(Y[:,None]-600))+.5*np.cos(ang[None]*9-.7-.02*(Y[:,None]-600))
    c=np.stack([(BAJI(Y)[:,0]+BAJI(Y)[:,1])/2,(BAJI(Y)[:,2]-BAJI(Y)[:,3])/2],1); dv=R[:,:,:2]-c[:,None]; n=dv/np.maximum(np.linalg.norm(dv,axis=2,keepdims=True),1e-6)
    k=(amp[:,None]*w)*(np.abs(R[:,:,0])>.5); R[:,:,:2]+=n*k[...,None]
    V=P3(R[:,:,0],R[:,:,1],R[:,:,2]).reshape(-1,3); F=[]
    for f in grid(N,M-1):
        j,i=divmod(f[0],N+1)
        if j<jc and (i<half or i>=half+no): continue
        F.append(f[::-1])
    U=np.stack(np.broadcast_arrays(np.linspace(0,1,N+1)[None],1-(Y[:,None]-Y[0])/(Y[-1]-Y[0])),-1).reshape(-1,2)
    p=Part('trousers',V,F,U); x=R[:,:,0].ravel(); y=R[:,:,2].ravel()
    # 가중치
    leg=ss(425,YC+36,y); knee=ss(668,768,y); side=.5+.5*np.clip(ss(-60,60,x)*2-1,0,1); inner=ss(YC,YC+70,y); side=side+(1-side)*inner
    p.W={'Hips':1-leg,'LeftUpLeg':leg*side*(1-knee),'RightUpLeg':leg*(1-side),'LeftLeg':leg*side*knee}; s=sum(p.W.values()); p.W={k:v/s for k,v in p.W.items()}
    return prune(p)
# ---------------------------------------------------------------- 관·끈
def frames(P,up=(0,0,1),closed=False):
    """길을 따라 비틀림이 적은 옆·위 방향"""
    P=np.asarray(P,float); n=len(P); T=np.roll(P,-1,0)-np.roll(P,1,0) if closed else np.gradient(P,axis=0); T=norm(T); u=np.asarray(up,float); a=np.zeros((n,3)); v=u-T[0]*(u@T[0])
    if np.linalg.norm(v)<1e-3: v=np.array([1,0,0])-T[0]*T[0][0]
    a[0]=norm(v)
    for i in range(1,n):
        v=a[i-1]-T[i]*(a[i-1]@T[i]); a[i]=norm(v)
    if closed:   # 한 바퀴 돌아 어긋난 만큼 고르게 되돌린다
        v=a[-1]-T[0]*(a[-1]@T[0]); v=norm(v); th=np.arctan2(np.cross(v,a[0])@T[0],v@a[0]); k=np.linspace(0,th,n)[:,None]; b=np.cross(T,a); a=a*np.cos(k)+b*np.sin(k)
    return T,a,np.cross(T,a)
def tube(name,P,r,sides=6,closed=False,up=(0,0,1),vlen=None,cap=True,flat=1.,mat='rope'):
    """길 P 를 따라 두께 r 인 관. UV: u 한 바퀴, v 는 길이/vlen(기본: 둘레만큼에 1)"""
    P=np.asarray(P,float); r=np.broadcast_to(np.asarray(r,float),(len(P),)); T,a,b=frames(P,up,closed); 
    if closed: P=np.r_[P,P[:1]]; r=np.r_[r,r[:1]]; a=np.r_[a,a[:1]]; b=np.r_[b,b[:1]]
    n=len(P); q=np.linspace(0,2*np.pi,sides+1); V=(P[:,None]+(a[:,None]*np.cos(q)[None,:,None]*flat+b[:,None]*np.sin(q)[None,:,None])*r[:,None,None]).reshape(-1,3)
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; vlen=vlen or 2*np.pi*r.max(); U=np.stack(np.broadcast_arrays(np.linspace(0,1,sides+1)[None],(d/vlen)[:,None]),-1).reshape(-1,2); F=[f[::-1] for f in grid(sides,n-1)]
    p=Part(name,V,F,U,mat); nn=p.normals()      # 관의 겉이 밖을 보도록
    if (nn*(V-np.repeat(P,sides+1,0))).sum()<0: p.F=[f[::-1] for f in p.F]
    if not closed and cap:
        for j,s_ in ((0,1),(n-1,-1)):
            c=len(p.V); p.V=np.r_[p.V,P[j:j+1]]; p.UV=np.r_[p.UV,[[.5,d[j]/vlen]]]
            for i in range(sides):
                e=[j*(sides+1)+i,j*(sides+1)+i+1,c]; a_,b_,c_=p.V[e]; p.F.append(e if (np.cross(b_-a_,c_-a_)@T[j])*s_<0 else e[::-1])
    return p
def rigid(p,W): p.W={k:np.full(len(p.V),float(v)) for k,v in W.items()}; return p
# ---------------------------------------------------------------- 종아리 감은 천과 신발(왼쪽)
CX=lambda y: np.interp(y,[755,870,990],[90,98,99]); CD=lambda y: np.interp(y,[755,800,870],[-10,-14,-20])
def shin(n=18):
    T=[(752,33,36),(759,38,41),(764,41,45),(776,40.5,45.5),(788,42,46),(798,41,44.5),(804,38,41),(807,33,38),(820,31.5,37.5),(836,29.5,35.5),(849,26,33.5),(850.5,28.5,35),(858,29,35.5),(867,26.5,33),(878,17,22)]
    q=np.linspace(0,2*np.pi,n+1); V=[]
    for y,hx,hd in T:
        c,s=sell(q+np.pi,2.2); V.append(P3(CX(y)+c*hx,CD(y)+s*hd,np.full(n+1,y)))      # 안쪽에서 이음새
    V=np.array(V); m=len(T); Y=np.array([t[0] for t in T]); U=np.stack(np.broadcast_arrays(np.linspace(0,1,n+1)[None],1-(Y[:,None]-Y[0])/(Y[-1]-Y[0])),-1).reshape(-1,2)
    p=Part('shin',V.reshape(-1,3),grid(n,m-1),U); y=np.repeat(Y,n+1); p.W={'LeftLeg':np.ones(len(y))}; return p
TOE=np.radians(18)
def footP(f,s,y):
    """신발 자리: f 앞으로, s 바깥으로(픽셀), y 세로. 발끝이 바깥으로 벌어진 방향"""
    f,s,y=np.broadcast_arrays(np.asarray(f,float),np.asarray(s,float),np.asarray(y,float)); return P3(CX(930)+s*np.cos(TOE)+f*np.sin(TOE),-20+f*np.cos(TOE)-s*np.sin(TOE),y)
def boot(n=18):
    R=[((45,864),(-45,879),37,2.2),((37,884),(-41,893),32.5,2.2),((35,896),(-37,904),30.5,2.2),((41,904),(-39,911),32,2.2),((44,913),(-37,920),31,2.2),((54,923),(-41,932),32,2.2),((64,932),(-44,950),33,2.2),((76,938),(-45,972),34,2.3),
       ((88,940),(-20,985),35.5,2.4),((101,939),(40,985),38.5,2.5),((112,942),(80,985),39.5,2.6),((120,950),(104,985),37,2.6),((125,962),(117,985),29,2.4),((126.5,972),(123,985),16,2.2)]
    q=np.linspace(0,2*np.pi,n+1)+np.pi/2; V=[]      # 뒤·바닥에서 이음새
    for (tf,ty),(bf,by),w,e in R:
        c,s=sell(q,e); k=(1-s)/2; V.append(footP(tf+(bf-tf)*(1-k),c*w,ty+(by-ty)*(1-k)))
    V=np.array(V); m=len(R); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(V[:,n//2],axis=0),axis=1))]; U=np.stack(np.broadcast_arrays(np.linspace(0,1,n+1)[None],1-(d/d[-1])[:,None]),-1).reshape(-1,2); F=grid(n,m-1); V=V.reshape(-1,3)
    c=len(V); V=np.r_[V,[V[-(n+1):].mean(0)]]; U=np.r_[U,[[.5,0]]]; F+=[[c-n-1+i,c-n+i,c] for i in range(n)]
    # 목 안쪽(어두운 면)
    top=V[:n+1]; ce=top.mean(0); a=ce+(top-ce)*.86+[0,0,-.004]; b_=ce+(top-ce)*.60+[0,0,-.048]; o=len(V); V=np.r_[V,a,b_]; uu=np.linspace(0,1,n+1); U=np.r_[U,np.c_[uu,np.full(n+1,.985)],np.c_[uu,np.full(n+1,.97)]]
    for i in range(n): F+= [[i+1,i,o+i,o+i+1],[o+i+1,o+i,o+n+1+i,o+n+2+i]]
    p=Part('boot',V,[f[::-1] for f in F],U,'leather'); return bootw(p)
def bootw(p):
    y=990-p.V[:,2]/PX; x=p.V[:,0]/PX-CX(930); d=-p.V[:,1]/PX+20; f=x*np.sin(TOE)+d*np.cos(TOE); leg=1-ss(885,935,y); t=ss(58,92,f)*(1-leg); p.W={'LeftLeg':leg,'LeftToeBase':t,'LeftFoot':1-leg-t}; return p
def sole():
    f=np.array([-50,-48,-40,-22,4,8,26,34,60,84,104,118,126,129.]); w=np.array([10,24,32,35.5,35,34.5,34,35,40,42.5,41,34,22,8.]); lo=np.array([990,990,990,990,990,982,982,990,990,990,990,990,990,990.]); hi=np.array([969,969,969,969.5,971,972,974,975,977,977.5,977,976,975,975.])
    n=len(f); V=np.concatenate([footP(f,-w,hi),footP(f,w,hi),footP(f,-w,lo),footP(f,w,lo)]); F=[]
    for i in range(n-1): F+=[[i,i+1,2*n+i+1,2*n+i],[n+i+1,n+i,3*n+i,3*n+i+1],[2*n+i,2*n+i+1,3*n+i+1,3*n+i],[i+1,i,n+i,n+i+1]]
    F+=[[0,2*n,3*n,n],[n-1,2*n-1,4*n-1,3*n-1]]
    F=[g[::-1] for g in F]; U=np.zeros((4*n,2)); u=(f-f[0])/(f[-1]-f[0]); U[:n]=np.c_[u,np.full(n,.98)]; U[n:2*n]=np.c_[u,np.full(n,.52)]; U[2*n:3*n]=np.c_[u,np.full(n,.7)]; U[3*n:]=np.c_[u,np.full(n,.8)]
    p=Part('sole',V,F,U,'leather'); return bootw(p)
def ropes(r=5.2,sides=6):
    """무릎 아래를 묶은 새끼줄: 비스듬한 고리 셋, 바깥쪽 매듭, 늘어진 술 둘"""
    out=[]
    def ring(yo,yi,off,n=26):
        q=np.linspace(0,2*np.pi,n,endpoint=False); y=(yo+yi)/2+(yo-yi)/2*np.cos(q); c,s=np.cos(q),np.sin(q)
        hx=np.interp(y,[770,800,806,812,836,850],[42,42,36,33,31,30]); hd=np.interp(y,[770,800,806,812,836,850],[46,45.5,41,39,37,36]); return P3(CX(y)+c*(hx+off),CD(y)+s*(hd+off),y)
    for yo,yi,o in ((786,773,3.2),(790,807,3.6),(795,846,3.)): out.append(tube('rope',ring(yo,yi,o),r*PX,sides,True))
    k=lambda *a: P3(*np.array(a,float).T)
    x=CX(788)+46; d=CD(788)
    # 고리 둘, 매듭, 늘어진 끝 둘 (x 바깥, d 앞뒤, y 세로)
    out.append(tube('rope',catmull(k((x+2,d+2,788),(x+8,d+14,780),(x+12,d+26,782),(x+11,d+27,792),(x+6,d+14,793),(x+2,d+2,790)),14),r*.95*PX,sides))
    out.append(tube('rope',catmull(k((x+2,d-2,788),(x+8,d-14,781),(x+12,d-25,785),(x+11,d-25,795),(x+6,d-13,794),(x+2,d-2,790)),14),r*.95*PX,sides))
    s=np.linspace(0,1,6); out.append(tube('rope',k(*np.c_[x+3+5*np.sin(s*np.pi),d-8+16*s,np.full(6,788)]),np.array([3,7.5,8.6,8.6,7.5,3])*PX,sides))
    for a,b in ((-9,-12),(8,10)):
        P=catmull(k((x+4,d+a*.4,790),(x+8,d+a,806),(x+9,d+b,826),(x+10,d+b*1.15,850)),9); out.append(tube('rope',P,np.array([5,5.2,5.2,5.2,5.0,4.6,6.2,7.4,8.2])*PX,sides))
    return rigid(join('rope',out),{'LeftLeg':1})
if __name__=='__main__':
    import view,sys
    view.reset(); C={'trousers':(.42,.38,.42,1),'shin':(.8,.75,.68,1),'boot':(.36,.25,.22,1),'sole':(.3,.2,.18,1),'rope':(.75,.58,.35,1)}
    tot=0
    for f in (baji,shin,boot,sole,ropes):
        p=f(); tot+=len(p.tris())*2; print(p.name,len(p.V),len(p.tris()))
        for a in (p,mirror(p)): view.obj(a.name,a.V,a.F,col=C[p.name])
    print('tris',tot); c=(0,0,z(730)); h=560*PX; view.shots('/tmp/work/legs.png',[(0,0,c,h),(-90,0,c,h),(180,0,c,h),(-40,12,c,h)],res=(480,700))
