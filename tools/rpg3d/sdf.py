"""쇠붙이 조각(도깨비 얼굴, 칼 장식)을 빚는 도구: 부피 함수를 섞어 모양을 만들고, 겉면을 떠서 면 수를 줄인 뒤 그림을 구워 낸다.
좌표는 원화 픽셀: x 보는 쪽에서 오른쪽, y 위, z 얼굴이 보는 쪽(앞). 값은 겉면까지의 거리(안쪽이 음수)."""
import numpy as np
from kit import Part,norm,ss,raster,pad
F=np.float32
def smin(a,b,k):
    """부드럽게 잇기. k 는 이음매가 번지는 폭"""
    if k<=0: return np.minimum(a,b)
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def ell(P,c,r,R=None):
    """타원 덩어리. R: 세 축(가로줄마다 하나)"""
    q=P-np.asarray(c,F); q=q@np.asarray(R,F).T if R is not None else q; r=np.asarray(r,F); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def line(P,A,r,flat=None,up=(0,0,1)):
    """꺾은선 A 를 따라 굵기 r 이 바뀌는 막대. flat: up 방향으로 눌린 비율"""
    A=np.asarray(A,F); r=np.broadcast_to(np.asarray(r,F),(len(A),)); Q=P; d=np.full(P.shape[:-1],1e9,F); u=np.asarray(up,F); u=u/np.linalg.norm(u)
    for i in range(len(A)-1):
        a,b=A[i],A[i+1]; ab=b-a; t=np.clip(((Q-a)@ab)/max(float(ab@ab),1e-9),0,1); q=Q-(a+t[...,None]*ab)
        if flat is not None: h=q@u; q=q+u*(h*(1/flat-1))[...,None]
        d=np.minimum(d,np.linalg.norm(q,axis=-1)-(r[i]+(r[i+1]-r[i])*t))
    return d
def box(P,c,h,r=0,R=None):
    q=P-np.asarray(c,F); q=q@np.asarray(R,F).T if R is not None else q; q=np.abs(q)-np.asarray(h,F)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def axes(z,up=(0,1,0)):
    z=norm(np.array(z,float)); x=norm(np.cross(np.array(up,float),z)); return np.array([x,np.cross(z,x),z])
def spiral(c,r0,turns,start,sg=1,n=22,lift=0,r1=.8,plane=None):
    """소용돌이 길: 가운데 c, 바깥 반지름 r0 에서 r1 로 말려 들어간다. start: 시작 각도(라디안), sg: 도는 방향, plane: (가로축, 세로축)"""
    t=np.linspace(0,1,n); r=r0+(r1-r0)*t**.85; a=start+sg*t*turns*2*np.pi; ex,ey=[np.array(v,float) for v in (plane or ((1,0,0),(0,1,0)))]; ez=np.cross(ex,ey); return np.array(c)+np.cos(a)[:,None]*r[:,None]*ex+np.sin(a)[:,None]*r[:,None]*ey+(t*lift)[:,None]*ez
def crom(P,n):
    from kit import catmull
    return catmull(P,n)
def grad(f,P,e=.35):
    """겉면의 방향(정확한 법선)"""
    k=np.array([[1,-1,-1],[-1,-1,1],[-1,1,-1],[1,1,1]],F); return norm(sum(k[i]*f(P+k[i]*e)[...,None] for i in range(4)))
def surface(f,lo,hi,step=1.):
    """부피 함수에서 겉면을 뜬다. 성기게 훑어 겉면 근처만 촘촘히 잰다"""
    from skimage.measure import marching_cubes
    lo=np.array(lo,float); hi=np.array(hi,float); m=4; n=(np.ceil((hi-lo)/(step*m)).astype(int)); cs=step*m; ax=[lo[i]+(np.arange(n[i])+.5)*cs for i in range(3)]; C=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(F); d=f(C.reshape(-1,3)).reshape(n); near=np.abs(d)<cs*1.35; N=n*m+1; D=np.repeat(np.repeat(np.repeat(d,m,0),m,1),m,2); D=np.pad(D,((0,1),)*3,mode='edge').astype(F)
    M=np.repeat(np.repeat(np.repeat(near,m,0),m,1),m,2); M=np.pad(M,((0,1),)*3,mode='edge'); M[1:]|=M[:-1].copy(); M[:,1:]|=M[:,:-1].copy(); M[:,:,1:]|=M[:,:,:-1].copy(); I=np.argwhere(M); X=(lo+I*step).astype(F); out=np.empty(len(X),F)
    for i in range(0,len(X),200000): out[i:i+200000]=f(X[i:i+200000])
    D[M]=out; V,T,_,_=marching_cubes(D,0.,spacing=(step,)*3); return V+lo,T[:,::-1]
def thin(V,T,tris):
    """면 수 줄이기(블렌더)"""
    import bpy
    me=bpy.data.meshes.new('s'); me.from_pydata(V.tolist(),[],T.tolist()); me.update(); o=bpy.data.objects.new('s',me); bpy.context.collection.objects.link(o); md=o.modifiers.new('d','DECIMATE'); md.ratio=min(1,tris/len(T)); md.use_collapse_triangulate=True; dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg).to_mesh(); v=np.array([x.co[:] for x in e.vertices]); t=np.array([p.vertices[:] for p in e.polygons]); bpy.data.objects.remove(o); return v,t
def unwrap(V,T,angle=60,margin=.006):
    """면마다 겹치지 않는 그림 자리(블렌더 smart project). 꼭짓점을 이음새에서 나눈다"""
    import bpy
    me=bpy.data.meshes.new('u'); me.from_pydata(V.tolist(),[],T.tolist()); me.update(); o=bpy.data.objects.new('u',me); bpy.context.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(angle),island_margin=margin,area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    uv=np.zeros(len(me.loops)*2,np.float32); me.uv_layers.active.uv.foreach_get('vector',uv); uv=uv.reshape(-1,2); li=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',li); ls=np.array([p.loop_start for p in me.polygons]); bpy.data.objects.remove(o); K=np.c_[li,np.round(uv*1e5)].astype(np.int64); q,ix,inv=np.unique(K,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); return V[li[ix]],uv[ix],np.stack([inv[ls],inv[ls+1],inv[ls+2]],1)
def snap(f,V,n=3):
    """줄인 면의 꼭짓점을 겉면에 다시 붙인다"""
    V=V.astype(F)
    for _ in range(n): V=V-grad(f,V)*np.clip(f(V),-1.5,1.5)[:,None]
    return V
def shade(f,P,N,reach=(1.5,3.5,7,13)):
    """겉면 점마다: 구석 그늘(0 어두움 ~ 1), 볼록한 모서리(0~1), 파인 골(0~1)"""
    ao=np.zeros(len(P),F); w=0; 
    for r in reach: k=1/r**.35; ao+=k*np.clip(1-f(P+N*r)/r,0,1.4); w+=k
    e=2.2; T1=np.cross(N,[.31,.87,.38]); T1=norm(T1); T2=np.cross(N,T1); c=(f(P+T1*e)+f(P-T1*e)+f(P+T2*e)+f(P-T2*e))/(4*e); c2=0; e=5.; c2=(f(P+T1*e)+f(P-T1*e)+f(P+T2*e)+f(P-T2*e))/(4*e)
    return np.clip(1-ao/w*1.05,0,1),np.clip(c*3.4,0,1),np.clip(-c*3.4,0,1),np.clip(c2*2.4,-1,1)
def bake(f,V,UV,T,size,paint,ss_=1):
    """그림 자리의 점마다 색을 칠한다. paint(P,N,ao,edge,dent,form) -> 색"""
    W,H=size; p=Part('b',V,T.tolist(),UV); A,c=raster(p,(W,H),[V]); X=A[...,:3][c].astype(F); N=np.empty_like(X); C=np.empty((len(X),3),F)
    for i in range(0,len(X),60000):
        x=X[i:i+60000]; n=grad(f,x); d=f(x); x=x-n*np.clip(d,-2,2)[:,None]; n=grad(f,x); C[i:i+60000]=paint(x,n,*shade(f,x,n))
    im=np.zeros((H,W,3),F); im[c]=np.clip(C,0,1); return pad(im,c,0)
def sculpt(name,f,lo,hi,tris,size,paint,step=1.,angle=60,log=False):
    """부피 함수 → Part(UV 0~1)와 그림"""
    V,T=surface(f,lo,hi,step); n0=len(T); V,T=thin(V,T,tris); V=snap(f,V); V,U,T=unwrap(V,T,angle); im=bake(f,V,U,T,size,paint); p=Part(name,V,T.tolist(),U); p.N=grad(f,V.astype(F)).astype(float); 
    if log: print(name,'tris',n0,'->',len(T),'verts',len(V))
    return p,im
