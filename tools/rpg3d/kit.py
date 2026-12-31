"""모형 조각(Part)과 그림 입히기 도구. 좌표: m, Z 위, -Y 앞."""
import numpy as np
from scipy import ndimage as nd
def norm(v,ax=-1): return v/np.maximum(np.linalg.norm(v,axis=ax,keepdims=True),1e-12)
class Part:
    def __init__(s,name,V,F,UV,mat='cloth',W=None,**k):
        s.name=name; s.V=np.asarray(V,float); s.F=[list(map(int,f)) for f in F]; s.UV=np.asarray(UV,float); s.mat=mat; s.W=W if W is not None else {}; s.attr={}; s.__dict__.update(k)
    def tris(s):
        T=[]
        for f in s.F:
            for i in range(1,len(f)-1): T.append((f[0],f[i],f[i+1]))
        return np.array(T,int).reshape(-1,3)
    def weld(s,eps=1e-5):
        k=np.round(s.V/eps).astype(np.int64); _,inv=np.unique(k,axis=0,return_inverse=True); return inv.reshape(-1)
    def normals(s):
        """이음새(같은 자리의 꼭짓점)를 합쳐 계산한 부드러운 법선"""
        inv=s.weld(); n=np.zeros((inv.max()+1,3)); V=s.V
        for f in s.F:
            p=V[f]; a=np.zeros(3)
            for i in range(1,len(f)-1): a+=np.cross(p[i]-p[0],p[i+1]-p[0])
            for i in f: n[inv[i]]+=a
        return norm(n)[inv]
    def copy(s):
        import copy; return copy.deepcopy(s)
def join(name,parts,mat=None):
    V=[];F=[];U=[];W={};o=0;A={}
    n=sum(len(p.V) for p in parts)
    for p in parts:
        V.append(p.V); U.append(p.UV); F+=[[i+o for i in f] for f in p.F]
        for b,w in p.W.items(): W.setdefault(b,np.zeros(n))[o:o+len(p.V)]=w
        for a,x in p.attr.items(): 
            x=np.asarray(x); A.setdefault(a,np.zeros((n,)+x.shape[1:]))[o:o+len(p.V)]=x
        o+=len(p.V)
    q=Part(name,np.concatenate(V),F,np.concatenate(U),mat or parts[0].mat,W); A['sub']=np.repeat(np.arange(len(parts)),[len(p.V) for p in parts]); q.attr=A; return q
def grid(nu,nv,close_u=False):
    """(nv+1) x (nu+1) 격자 면. close_u 여도 이음새 꼭짓점은 따로 둔다(그림 좌표 때문에)."""
    F=[]; w=nu+1
    for j in range(nv):
        for i in range(nu): a=j*w+i; F.append([a,a+1,a+w+1,a+w])
    return F
def catmull(P,n,closed=False):
    """점들을 지나는 곡선을 길이 고르게 n 개로"""
    P=np.asarray(P,float); m=len(P)
    if closed: Q=np.r_[P[-1:],P,P[:2]]; k=m
    else: Q=np.r_[2*P[:1]-P[1:2],P,2*P[-1:]-P[-2:-1]]; k=m-1
    out=[]
    for i in range(k):
        p0,p1,p2,p3=Q[i],Q[i+1],Q[i+2],Q[i+3]; t=np.linspace(0,1,24,endpoint=False)[:,None]
        out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t**2+(-p0+3*p1-3*p2+p3)*t**3))
    out=np.concatenate(out+([P[:1]] if closed else [P[-1:]])); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(out[:,:min(3,out.shape[1])],axis=0),axis=1))]
    s=np.linspace(0,d[-1],n+1 if closed else n); r=np.stack([np.interp(s,d,out[:,i]) for i in range(out.shape[1])],1); return r[:-1] if closed else r
def smooth(x,sig,wrap=False,ax=0): return nd.gaussian_filter1d(x,sig,axis=ax,mode='wrap' if wrap else 'nearest')
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# ---- 그림판 ----
def raster(part,size,attrs,win=None):
    """UV 삼각형을 칠판에 펴서 꼭짓점 값을 칸마다 섞는다. 돌려주는 것: (H,W,k) 값, 덮임"""
    H=W=size if np.isscalar(size) else None
    if H is None: W,H=size
    A=np.concatenate([np.asarray(a,float).reshape(len(part.V),-1) for a in attrs],1); k=A.shape[1]
    P=part.UV*[W,H]-.5; P=np.c_[P[:,0],H-1-P[:,1]]
    if win: P=P-[win[0],win[1]]; W,H=win[2]-win[0],win[3]-win[1]       # 그림판의 일부만
    out=np.zeros((H,W,k),np.float32); cov=np.zeros((H,W),bool)
    for a,b,c in part.tris():
        p,q,r=P[a],P[b],P[c]; x0,y0=np.floor(np.minimum(np.minimum(p,q),r)).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(p,q),r)).astype(int)
        x0=max(x0,0);y0=max(y0,0);x1=min(x1,W-1);y1=min(y1,H-1)
        if x1<x0 or y1<y0: continue
        d=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1])
        if abs(d)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
        w1=((X-p[0])*(r[1]-p[1])-(r[0]-p[0])*(Y-p[1]))/d; w2=((q[0]-p[0])*(Y-p[1])-(X-p[0])*(q[1]-p[1]))/d; w0=1-w1-w2
        e=-.51/max(abs(d)**.5,1); k_=(w0>=e)&(w1>=e)&(w2>=e)
        if not k_.any(): continue
        w0,w1,w2=w0[k_][:,None],w1[k_][:,None],w2[k_][:,None]; out[Y[k_],X[k_]]=w0*A[a]+w1*A[b]+w2*A[c]; cov[Y[k_],X[k_]]=True
    return out,cov
def pad(img,cov,n=16):
    d,i=nd.distance_transform_edt(~cov,return_indices=True); r=img[i[0],i[1]]
    if n: r[d>n]=img[cov].mean(0) if cov.any() else 0
    return r
def sample(im,x,y):
    """이중선형 표본. im (H,W,3), x,y 픽셀 좌표"""
    h,w=im.shape[:2]; x=np.clip(x,0,w-1.001); y=np.clip(y,0,h-1.001); x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[...,None]; fy=(y-y0)[...,None]
    return (im[y0,x0]*(1-fx)+im[y0,x0+1]*fx)*(1-fy)+(im[y0+1,x0]*(1-fx)+im[y0+1,x0+1]*fx)*fy
def noise2(h,w,scale,seed=0,oct=4):
    r=np.random.RandomState(seed); o=np.zeros((h,w)); a=1
    for i in range(oct):
        n=max(2,int(round(max(h,w)/scale*2**i))); g=r.rand(n,n); g=np.pad(g,1,mode='wrap'); z=nd.zoom(g,(h/n*1.0,w/n*1.0),order=1,mode='grid-wrap',grid_mode=True)[:h,:w] if False else nd.map_coordinates(r.rand(n,n),np.meshgrid(np.linspace(0,n,h,endpoint=False),np.linspace(0,n,w,endpoint=False),indexing='ij'),order=1,mode='grid-wrap')
        o+=a*z; a*=.5
    o-=o.min(); return o/o.max()

def arcuv(V,m,n):
    """m x n 격자 꼭짓점의 UV 를 실제 길이에 맞춰 고르게"""
    P=np.asarray(V)[:m*n].reshape(m,n,3); a=np.linalg.norm(np.diff(P,axis=1),axis=2); b=np.linalg.norm(np.diff(P,axis=0),axis=2); u=np.r_[0,np.cumsum(a.mean(0))]; v=np.r_[0,np.cumsum(b.mean(1))]
    return np.stack(np.broadcast_arrays((u/max(u[-1],1e-9))[None],1-(v/max(v[-1],1e-9))[:,None]),-1).reshape(-1,2)
