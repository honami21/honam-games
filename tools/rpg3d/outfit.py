"""윗옷·깃·허리띠·매듭·늘어진 띠·저고리 자락. torso.png 에서 잰 숫자(원화 픽셀)로 만든다. x 는 캐릭터 왼쪽이 +, d 는 앞이 +."""
import numpy as np
from kit import *
from garment import tab,sell,P3,mirror,prune,frames,tube,rigid
from body import PX,z
I=np.interp
HX=tab([(184,90),(198,86),(212,82.5),(226,81.5),(242,82.5),(256,84.5),(268,86),(280,82),(294,77),(306,74.5),(316,74.5),(324,74),(332,71),(338,70)])
FR=tab([(152,4),(162,10),(172,19),(182,29),(192,38),(204,47),(224,58.5),(244,65),(264,67),(285,66),(300,64.5),(314,65),(324,65),(332,61),(338,60)])
BK=tab([(152,-34),(162,-37),(172,-41),(182,-46.5),(194,-53),(217,-61),(234,-64.5),(252,-64),(274,-59.5),(295,-52.5),(310,-48),(320,-46.5),(326,-45),(332,-42),(338,-41)])
AC,AR,AY,AH=-8.,35.,226.,42.      # 진동(팔 구멍): 가운데 깊이, 앞뒤 반폭, 가운데 높이, 반높이
def arm_d(y): return AR*np.sqrt(np.clip(1-((np.asarray(y,float)-AY)/AH)**2,0,1))
def ysh(x): x=np.abs(x); return I(x,[0,28,34,60,90],[160,160,161.5,171.5,186])
def dsh(x): x=np.abs(x); return I(x,[0,28,40,90],[-14,-14,-10,-8])
def G(t): t=np.clip(t,0,1); return (1-(1-t)**2)**.82
def chest(x,y):
    """앞판 겉면의 깊이"""
    x,y=np.broadcast_arrays(np.asarray(x,float),np.asarray(y,float)); u=np.clip(np.abs(x)/HX(y)[...,0],0,1); w=(1-u**2.7)**(1/2.3); e=AC+np.where(y<268,arm_d(y),0); f=FR(y)[...,0]; ys=ysh(x); up=dsh(x)+(67-dsh(x))*G((y-ys)/(264-ys)); k=ss(22,44,np.abs(x)); f=np.where(y<264,f*(1-k)+np.minimum(up,f+30*k)*k,f); return e*(1-w)+f*w
def spine(x,y):
    """뒤판 겉면의 깊이"""
    x,y=np.broadcast_arrays(np.asarray(x,float),np.asarray(y,float)); u=np.clip(np.abs(x)/HX(y)[...,0],0,1); w=(1-u**2.7)**(1/2.3); e=AC-np.where(y<268,arm_d(y),0); f=BK(y)[...,0]; ys=ysh(x); up=dsh(x)+(-64-dsh(x))*G((y-ys)/(246-ys)); k=ss(22,44,np.abs(x)); f=np.where(y<246,f*(1-k)+np.maximum(up,f-30*k)*k,f); return e*(1-w)+f*w
def nrm(fn,x,y,s):
    h=1.; fx=(fn(x+h,y)-fn(x-h,y))/(2*h); fy=(fn(x,y+h)-fn(x,y-h))/(2*h); return norm(np.stack([-fx*s,np.full_like(fx,1.)*s,-fy*s],-1))      # (x, d, y) 방향
UF=np.array([-1,-.965,-.89,-.78,-.64,-.5,-.37,-.24,-.12,0,.12,.24,.37,.5,.64,.78,.89,.965,1]); VB=208.
def vtop(x): x=np.abs(x); return np.where(x<28,VB-x*(46/28.),ysh(x))
def jacket():
    parts=[]; YB=np.array([268,279,291,303,313,322,330,337.])
    for fn,s in ((chest,1),(spine,-1)):
        R=[]; T=np.linspace(0,1,9)
        for t in T:
            x0=UF*HX(268)[...,0]; y=np.full(len(UF),268.)
            for _ in range(12): x=UF*HX(y)[...,0]; yt=vtop(x) if s>0 else np.where(np.abs(x)<30,160,ysh(x)); y=268+(yt-268)*t
            R.append(np.stack([x,fn(x,y),y],1))
        R=R[::-1]                                   # 위 → 아래
        for y in YB[1:]: x=UF*HX(y)[0]; R.append(np.stack([x,fn(x,np.full(len(x),y)),np.full(len(x),y)],1))
        R=np.array(R); m,n=R.shape[:2]; V=P3(R[...,0],R[...,1],R[...,2]).reshape(-1,3); F=grid(n-1,m-1); F=[f[::-1] for f in F] if s>0 else F
        U=np.stack(np.broadcast_arrays((UF+1)/2,1-np.arange(m)[:,None]/(m-1)),-1).reshape(-1,2); U=arcuv(V,m,n); p=Part('jacket',V,F,U,'navy'); p.attr={'X':R[...,0].ravel(),'D':R[...,1].ravel(),'Y':R[...,2].ravel(),'side':np.full(m*n,float(s))}; parts.append(p)
    # 진동 둘레의 안쪽 접힘
    for sx in (1,-1):
        q=np.linspace(0,2*np.pi,21); y=AY-AH*np.cos(q)*.998; d=AC+np.sin(q)*AR; x=HX(np.clip(y,184,268))[...,0]; out=np.stack([x*sx,d,y],1); c=np.array([0,AC,AY]); b=out.copy(); b[:,0]-=sx*7; b[:,1:]=c[1:]+(b[:,1:]-c[1:])*.90; R=np.array([out,b]); V=P3(R[...,0],R[...,1],R[...,2]).reshape(-1,3); F=grid(20,1); F=F if sx<0 else [f[::-1] for f in F]
        p=Part('jacket',V,F,np.tile(np.c_[np.linspace(0,1,21),np.full(21,.5)],(2,1)),'navy'); p.attr={'X':R[...,0].ravel(),'D':R[...,1].ravel(),'Y':R[...,2].ravel(),'side':np.full(42,3.)}; n=p.normals(); 
        if ((p.V-P3(sx*80,AC,AY))*n)[:21,1:].sum()>0: p.F=[f[::-1] for f in p.F]
        parts.append(p)
    p=join('jacket',parts); torsow(p); return p
def torsow(p,k=1.):
    """몸통 가중치: 높이로 Hips-Spine-Spine1-Spine2, 어깨 끝은 Shoulder/Arm 조금"""
    x=p.V[:,0]/PX; y=990-p.V[:,2]/PX; a=[(462,'Hips'),(400,'Spine'),(340,'Spine1'),(268,'Spine2')]; W={}; ys=np.array([462,408,346,276.]); nm=['Hips','Spine','Spine1','Spine2']
    for i,n in enumerate(nm):
        lo=ys[i+1] if i<3 else -1e9; hi=ys[i-1] if i>0 else 1e9; W[n]=np.where(y>=ys[i],1-(ss(ys[i],hi,y) if i>0 else 0),1-(ss(ys[i],lo,y) if i<3 else 0))
    s=sum(W.values()); W={n:w/s for n,w in W.items()}
    t=ss(34,92,np.abs(x))*(1-ss(216,262,y))
    for side,sg in (('Left',1),('Right',-1)):
        m=t*(x*sg>0); W[side+'Shoulder']=m*.62; W[side+'Arm']=m*.16*ss(66,92,np.abs(x))
    r=1-sum(W[k] for k in W if 'Shoulder' in k or k.endswith('Arm'))
    for n in nm: W[n]=W[n]*r
    p.W={n:w for n,w in W.items() if w.max()>1e-4}; return p
def ribbon(name,P,N,w,th,mat='cloth',taper=None,closed=False,side=None):
    """길 P(픽셀 x,d,y)와 겉 방향 N 을 따라 폭 w, 두께 th 인 띠. 단면: 겉면 셋, 안쪽 둘"""
    P=np.asarray(P,float); N=norm(np.asarray(N,float)); T=norm(np.gradient(P,axis=0)); N=norm(N-T*(N*T).sum(1,keepdims=True)); A=np.cross(T,N) if side is None else side; w=np.broadcast_to(w,(len(P),))[:,None]; th=np.broadcast_to(th,(len(P),))[:,None]
    c=[P-A*w/2-N*th*.5,P-A*w/2+N*th*.86,P+N*th,P+A*w/2+N*th*.86,P+A*w/2-N*th*.5]; R=np.stack(c,1); m,n=R.shape[:2]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; V=P3(R[...,0],R[...,1],R[...,2]).reshape(-1,3); U=np.stack(np.broadcast_arrays(np.array([0,.12,.5,.88,1.])[None],(d/d[-1])[:,None]),-1).reshape(-1,2); F=grid(n-1,m-1); p=Part(name,V,F,U,mat)
    nn=p.normals().reshape(m,n,3)[:,2]; NN=P3(N[:,0],N[:,1],-N[:,2])-P3(0,0,0); NN=np.stack([N[:,0],-N[:,1],-N[:,2]],1)
    if (nn*NN).sum()<0: p.F=[f[::-1] for f in p.F]
    p.attr={'X':R[...,0].ravel(),'D':R[...,1].ravel(),'Y':R[...,2].ravel(),'along':np.repeat(d/d[-1],n),'len':np.full(m*n,d[-1])}; return p
def collar():
    """흰 깃: 캐릭터 왼쪽 앞판이 위로 여며진다(오른쪽 허리로 내려감)"""
    out=[]
    for s,lift,end in ((-1,2.2,1),(1,4.6,0)):
        # s: 목 어느 쪽에서 내려오는가
        nk=np.array([(33.5,8,154.5),(36.5,-6,154),(33,-22,154.5),(22,-34,155.5),(0,-39.5,156)],float); nN=np.array([(.75,.55,-.35),(1,0,-.35),(.85,-.5,-.35),(.5,-.85,-.35),(0,-1,-.35)],float); nk[:,0]*=s; nN[:,0]*=s
        ys=np.array([330,312,290,268,246,226,208,192,177,165.]) if s>0 else np.array([222,208,192,177,165.]); x=(208-ys)*(28/46.)*s; x=np.where(ys>208,(208-ys)*.5*s,x) if s>0 else (208-ys)*(28/46.)*s
        d=chest(x,ys); n=nrm(chest,x,ys,1); C=np.stack([x,d,ys],1)+n*[1,1,1]*lift*.55; P=np.r_[C,nk]; N=np.r_[n,nN]; N[len(C)-2:len(C)]=norm(N[len(C)-2:len(C)]+np.array([s*.35,0,-.2])); q=np.linspace(0,1,len(P)); Q=catmull(np.c_[P,N*30],30 if s>0 else 20); w=I(np.linspace(0,1,len(Q)),[0,.45,.7,1],[12.5,12.5,12.5,14])
        out.append(ribbon('collar',Q[:,:3],Q[:,3:],w,lift,'linen'))
    p=join('collar',out); torsow(p); return p
# ---------------------------------------------------------------- 허리띠
BND=[ # 각도(뒤 0, 캐릭터 왼쪽 90, 앞 180, 오른쪽 270)마다 띠 경계 높이
 ('yellow',[331,330.5,337,329.5,331],[354,353,354,349,354]),('navy',[354,353,354,349,354],[373.4,372,363,372.5,373.4]),('yellow',[373.4,372,363,372.5,373.4],[394.5,393,378,392,394.5]),('navy',[394.5,393,378,392,394.5],[402,402,396,399,402])]
def around(a,hx,f,b,n=2.35):
    """a: 뒤 0, 캐릭터 왼쪽(+x) 90도, 앞 180"""
    s,c=np.sin(a),np.cos(a); e=2/n; x=np.sign(s)*np.abs(s)**e*hx; d=-np.sign(c)*np.abs(c)**e*np.where(c<0,f,b); return x,d
def sash(n=32):
    a=np.linspace(0,2*np.pi,n+1); q=np.linspace(0,1,5); out=[]
    for k,(c,t,b) in enumerate(BND):
        yt=I(a,np.arange(5)*np.pi/2,t); yb=I(a,np.arange(5)*np.pi/2,b); yt=smooth(yt[:-1],1.5,True); yt=np.r_[yt,yt[:1]]; yb=smooth(yb[:-1],1.5,True); yb=np.r_[yb,yb[:1]]; navy=c=='navy'; J=5 if not navy else (7 if k==1 else 4); v=np.linspace(0,1,J); H=np.abs(np.sin(np.pi*v))**.55*(4.2 if not navy else 2.2)
        if k==1: H=np.abs(np.sin(2*np.pi*v))**.6*2.4
        R=[]
        for vv,h in zip(v,H):
            y=yt+(yb-yt)*vv; f=I(y,[330,360,400],[62.5,63,64]); b_=I(y,[330,360,400],[42,41.5,44]); hx=I(y,[330,345,372,400],[71.5,71,71.5,73.5]); x,d=around(a,hx+h,f+h,b_+h); R.append(np.stack([x,d,y],1))
        R=np.array(R); m=len(R); V=P3(R[...,0],R[...,1],R[...,2]).reshape(-1,3); U=np.stack(np.broadcast_arrays((a/(2*np.pi))[None],(1-(k+v)/4)[:,None]),-1).reshape(-1,2); U=arcuv(V,m,n+1); p=Part('sash',V,grid(n,m-1),U,c); p.attr={'X':R[...,0].ravel(),'D':R[...,1].ravel(),'Y':R[...,2].ravel(),'yel':np.full(m*(n+1),0. if navy else 1.)}
        nn=p.normals(); 
        if (nn*(p.V-P3(0,0,365))).sum()<0: p.F=[f[::-1] for f in p.F]
        out.append(p)
    p=join('sash',out); torsow(p); return p
def blob(name,c,r,fn=None,nu=14,nv=8,mat='yellow',up=(0,0,1)):
    q=np.linspace(0,2*np.pi,nu+1); f=np.linspace(0,np.pi,nv+1); X=np.sin(f)[:,None]*np.cos(q)[None]; Y=np.sin(f)[:,None]*np.sin(q)[None]; Z=np.cos(f)[:,None]*np.ones(nu+1)[None]; S=np.stack([X,Y,Z],-1); k=np.ones(X.shape) if fn is None else fn(q[None],f[:,None]); S=S*k[...,None]*np.array(r); P=S+np.array(c)     # (x,d,y위가 -)
    V=P3(P[...,0],P[...,1],P[...,2]).reshape(-1,3); U=np.stack(np.broadcast_arrays((q/(2*np.pi))[None],(1-f/np.pi)[:,None]),-1).reshape(-1,2); p=Part(name,V,grid(nu,nv),U,mat); n=p.normals(); 
    if (n*(p.V-P3(*c))).sum()<0: p.F=[g[::-1] for g in p.F]
    p.attr={'X':P[...,0].ravel(),'D':P[...,1].ravel(),'Y':P[...,2].ravel()}; return p
def knot():
    """앞 왼쪽의 매듭: 가운데 조임, 위 고리, 아래로 처진 네 갈래 주머니"""
    a=blob('knot',(47,72,341),(11.5,10,12.5),nu=10,nv=6); b=blob('knot',(60,71,342),(13.5,9,13),lambda q,f:1+.10*np.cos(q*4),nu=12,nv=6)
    # 아래 주머니: 위가 좁고 아래가 둥근 네 갈래
    def g(q,f): return (1+.085*np.cos(q*8+.4)*np.sin(f)**1.2)*(1-.34*(np.cos(f)<0)*np.cos(f)**2)
    c=blob('knot',(55,78,383),(31.5,21,34),g,nu=32,nv=10); y=c.attr['Y']; k=(383-y)/34; x=c.attr['X']; nx=x+np.where(k>0,-k*9,k*-2); c.attr['X']=nx; c.V=P3(nx,c.attr['D'],y)
    p=join('knot',[a,b,c]); return rigid(p,{'Hips':.35,'Spine':.65})
TAIL=[ # 이름, 위 (x0,x1,y,d), 아래 (x0,x1,y0,y1,d), 색
 ('navyA',(13,29,398,75),(-8,18,551,558,93),'navy'),('yellowB2',(34,58,470,80),(22,58,611,615,91),'yellow'),('navyC',(50,69,404,80),(60,99,664,670,108),'navy'),('yellowB',(28,51,404,83),(18,62.5,556,566,100),'yellow'),('yellowD',(66,79,410,82),(93,118,573,565,114),'yellow')]
def tails():
    out=[]
    for i,(n,(a0,a1,ay,ad),(b0,b1,by0,by1,bd),c) in enumerate(TAIL):
        m=9; t=np.linspace(0,1,m); w=np.linspace(0,1,4); R=[]
        for tt in t:
            x0=a0+(b0-a0)*tt; x1=a1+(b1-a1)*tt; x=x0+(x1-x0)*w; ye=by0+(by1-by0)*w; y=ay+(ye-ay)*tt; d=ad+(bd-ad)*tt**1.0+3.0*np.sin(np.pi*tt*1.6+i)*tt+np.array([-1.5,1.2,1.2,-1.5])*(1-.4*tt); R.append(np.stack([x,d,y],1))
        R=np.array(R); V=P3(R[...,0],R[...,1],R[...,2]).reshape(-1,3); U=np.stack(np.broadcast_arrays(w[None],1-t[:,None]),-1).reshape(-1,2); F=[f[::-1] for f in grid(3,m-1)]; p=Part('tail_'+n,V,F,U,c); p.attr={'X':R[...,0].ravel(),'D':R[...,1].ravel(),'Y':R[...,2].ravel(),'along':np.repeat(t,4),'idx':np.full(m*4,float(i))}; out.append(p)
    return out
# ---------------------------------------------------------------- 저고리 자락
FLAP=[ # 위 각도(시작,끝), 아래 각도, 아래 높이(시작,끝), 겹침 높이, 색  (각도: 뒤 0, 왼쪽 90, 앞 180, 오른쪽 270)
 ((36,112),(30,106),(488,484),0,'navy'),((-112,-36),(-106,-30),(484,488),0,'navy'),((-42,42),(-37,37),(499,499),2.6,'navy'),
 ((96,168),(92,158),(483,489),1.2,'navy'),((214,262),(222,264),(487,482),1.2,'navy'),((176,222),(188,228),(500,494),3.4,'navy'),((166,184),(173,194),(498,497),4.8,'linen')]
def skirt():
    out=[]
    for (a0,a1),(b0,b1),(h0,h1),off,c in FLAP:
        n=max(3,int(abs(a1-a0)/11)); m=6; u=np.linspace(0,1,n+1); v=np.linspace(0,1,m); R=[]
        for vv in v:
            a=np.radians((a0+(a1-a0)*u)*(1-vv)+(b0+(b1-b0)*u)*vv); hy=h0+(h1-h0)*u; y=392+(hy-392)*vv; hx=I(y,[392,410,440,470,500],[72.5,79.5,92.5,104.5,116]); f=I(y,[392,410,440,470,500],[62,67,74,79.5,84]); b_=I(y,[392,410,440,470,500],[43,48,57,64.5,71]); x,d=around(a,hx+off,f+off,b_+off,2.2); wv=1.7*np.sin(u*np.pi*2.0+off)*vv; r=np.maximum(np.hypot(x,d),1); x=x*(1+wv/r); d=d*(1+wv/r); R.append(np.stack([x,d,y],1))
        R=np.array(R); V=P3(R[...,0],R[...,1],R[...,2]).reshape(-1,3); U=np.stack(np.broadcast_arrays(u[None],1-v[:,None]),-1).reshape(-1,2); U=arcuv(V,m,n+1); p=Part('skirt',V,grid(n,m-1),U,c); nn=p.normals()
        if (nn*(p.V-P3(0,0,440))*[1,1,0]).sum()<0: p.F=[f_[::-1] for f_ in p.F]
        p.attr={'X':R[...,0].ravel(),'D':R[...,1].ravel(),'Y':R[...,2].ravel(),'along':np.repeat(v,n+1),'lin':np.full(m*(n+1),1. if c=='linen' else 0.)}; out.append(p)
    p=join('skirt',out); x=p.attr['X']; y=p.attr['Y']; k=ss(405,500,y)*.62; l=ss(-45,45,x); p.W={'Hips':(1-k)*ss(385,420,y),'Spine':(1-k)*(1-ss(385,420,y)),'LeftUpLeg':k*l,'RightUpLeg':k*(1-l)}; return p
def all_(): return [jacket(),collar(),sash(),knot(),skirt()]+tails()
if __name__=='__main__':
    import view,garment
    C={'navy':(.17,.16,.30,1),'yellow':(.88,.58,.12,1),'linen':(.86,.78,.72,1),'cloth':(.4,.36,.4,1)}; view.reset(); tot=0
    for p in all_():
        t=len(p.tris()); tot+=t; print(p.name,len(p.V),t); 
        if p.name in('sash','knot','skirt'):
            pass
        view.obj(p.name,p.V,p.F,col=C.get(p.mat,(.5,.5,.5,1)))
    for f in (garment.baji,):
        q=f(); view.obj('b',q.V,q.F,col=C['cloth']); q=mirror(q); view.obj('b',q.V,q.F,col=C['cloth'])
    print('tris',tot); c=(0,0,z(400)); h=560*PX; view.shots('/tmp/work/outfit.png',[(0,0,c,h),(-90,0,c,h),(180,0,c,h),(35,12,c,h)],res=(560,640))
