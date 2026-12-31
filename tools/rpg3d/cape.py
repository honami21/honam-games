"""망토(몸판), 어깨 두건 주름, 흰 브로치와 노끈 술."""
import numpy as np
from kit import *
from garment import P3,tab,tube,rigid,prune
from body import PX,z
I=np.interp
# ---------------------------------------------------------------- 두건 주름: 줄마다 앞(브로치) → 어깨 → 뒤 가운데의 자리 (x,y,d)
COWL=[
 [(6,186,56),(22,171,36),(34,160,3),(37,157,-16),(30,155,-33),(15,155,-41),(0,155,-43)],
 [(8,184,61),(31,164,40),(47,151,6),(51,147,-19),(40,146,-43),(20,146,-54),(0,146,-57)],
 [(9,188,62),(39,172,44),(61,160,9),(67,156,-19),(52,158,-52),(26,162,-66),(0,164,-70)],
 [(10,189,67),(46,176,53),(77,164,15),(87,160,-15),(69,167,-61),(35,178,-81),(0,186,-87)],
 [(11,193,65),(51,184,54),(88,173,17),(103,169,-14),(84,184,-66),(43,204,-86),(0,215,-90)],
 [(12,194,70),(58,188,63),(101,177,24),(122,176,-10),(103,200,-72),(54,230,-97),(0,247,-103)],
 [(13,198,68),(62,196,61),(108,188,23),(134,191,-12),(114,220,-71),(59,254,-94),(0,275,-99)],
 [(13,200,72),(66,200,68),(116,196,28),(144,205,-12),(127,240,-76),(67,281,-102),(0,309,-108)],
 [(13,203,69),(65,205,62),(114,204,23),(140,213,-12),(121,247,-69),(64,288,-95),(0,317,-100)]]
def cowl(h=13,sub=2):
    C=np.array(COWL,float); H=np.stack([catmull(r,h+1) for r in C]); m=len(C); from scipy.interpolate import PchipInterpolator,CubicSpline
    q=np.linspace(0,m-1,(m-1)*sub+1); H=CubicSpline(np.arange(m),H,axis=0)(q); L=H.copy(); R=H[:,::-1][:,1:]*[-1,1,1]; A=np.concatenate([L,R],1); M,n=A.shape[:2]
    # 골과 마루를 더 또렷하게: 마루 줄(홀수)은 밖으로, 골은 안으로
    e=np.cos(np.pi*q); k=np.minimum(ss(.6,1.4,q),1-ss(6.7,7.4,q))*e*-1.; c0=np.array([0,190.,-10.]); dv=A-c0; dv=dv/np.linalg.norm(dv,axis=2,keepdims=True); side_=1-ss(0,30,np.abs(A[...,0]))*0; A=A+dv*(k*3.2)[:,None,None]*(ss(8,45,np.hypot(A[...,0],A[...,2]-70)))[...,None]
    V=P3(A[...,0],A[...,2],A[...,1]).reshape(-1,3); U=np.stack(np.broadcast_arrays(np.linspace(0,1,n)[None],1-(q/(m-1))[:,None]),-1).reshape(-1,2); U=arcuv(V,M,n); p=Part('cowl',V,grid(n-1,M-1),U,'cape'); p.attr={'X':A[...,0].ravel(),'D':A[...,2].ravel(),'Y':A[...,1].ravel(),'row':np.repeat(q,n)}; nn=p.normals()
    if (nn*(p.V-P3(0,-10,190)))[n*(M//2):].sum()<0: p.F=[f[::-1] for f in p.F]
    x=p.attr['X']; y=p.attr['Y']; ax=np.abs(x); sh=ss(40,110,ax)*(1-ss(235,300,y)); ar=ss(92,138,ax)*(1-ss(225,280,y))*.34; W={'LeftShoulder':sh*(x>0)*(1-ar)*.7,'RightShoulder':sh*(x<0)*(1-ar)*.7,'LeftArm':ar*(x>0),'RightArm':ar*(x<0)}; r=1-sum(W.values()); nk=(1-ss(148,176,y))*.30*(1-ss(40,70,ax)); W['Neck']=r*nk; W['Spine2']=r*(1-nk); p.W=W; return p
# ---------------------------------------------------------------- 몸판
#   y : [(x,d) 뒤 가운데 → 옆 → 앞 가장자리]
BACK={206:[(0,-84),(40,-80),(76,-64),(100,-40),(114,-14)],260:[(0,-93),(48,-90),(90,-74),(116,-52),(128,-32)],330:[(0,-101),(56,-98),(104,-84),(132,-62),(141,-42)],420:[(0,-107),(64,-106),(120,-93),(152,-68),(162,-44)],520:[(0,-114),(72,-114),(136,-101),(172,-72),(184,-42)],620:[(0,-121),(80,-121),(151,-107),(192,-74),(206,-40)],740:[(0,-126),(88,-127),(166,-112),(212,-76),(228,-38)]}
HEM=[(-1,612),(-.93,690),(-.88,640),(-.80,752),(-.72,668),(-.66,650),(-.58,706),(-.50,652),(-.42,664),(-.34,716),(-.26,652),(-.18,644),(-.10,600),(-.02,566),(.06,590),(.14,640),(.24,668),(.32,622),(.42,690),(.52,712),(.60,655),(.68,690),(.76,664),(.84,758),(.90,650),(.95,672),(1,600)]
CB_Y=[232,322,424,530,640]; CB_U=[-.92,-.46,0,.46,.92]      # 망토 뼈: 다섯 줄, 마디 높이
def capeP(u,y):
    """망토 겉면의 자리. u -1(캐릭터 오른쪽 가장자리) ~ 1, y 높이"""
    ys=np.array(sorted(BACK)); T=np.linspace(0,1,41); K=np.array([catmull(BACK[k],41) for k in ys]); from scipy.interpolate import PchipInterpolator
    f=PchipInterpolator(ys,K,axis=0,extrapolate=True); u,y=np.broadcast_arrays(np.asarray(u,float),np.asarray(y,float)); P=f(y); a=np.abs(u); i=np.clip(a*40,0,39.999); j=i.astype(int); w=(i-j)[...,None]; idx=np.indices(u.shape); Q=P[(*idx,j)]*(1-w)+P[(*idx,j+1)]*w; x=Q[...,0]*np.sign(np.where(u==0,1,u)); d=Q[...,1]
    amp=ss(225,470,y)*(7.5+3.5*np.sin(u*3.1+1)); wv=np.cos(u*np.pi*4.6+.5+.0016*(y-230)*np.sin(u*5))+.42*np.cos(u*np.pi*8.7-1.1); nx=np.sin(u*1.25); nd=-np.cos(u*1.25); return x+nx*wv*amp*.8,d+nd*wv*amp
def body(nu=34,nv=13):
    u=np.linspace(-1,1,nu+1); v=np.linspace(0,1,nv+1)**1.02; Y=204+(766-204)*v; U_,Yg=np.meshgrid(u,Y); x,d=capeP(U_,Yg); y=Yg+0*x; V=P3(x,d,y).reshape(-1,3); UV=np.stack([(U_+1)/2,1-np.broadcast_to(v[:,None],U_.shape)],-1).reshape(-1,2); p=Part('cape',V,grid(nu,nv),UV,'cape'); n=p.normals()
    if n[:,1].sum()<0: p.F=[f[::-1] for f in p.F]
    p.attr={'X':x.ravel(),'D':d.ravel(),'Y':y.ravel(),'u':U_.ravel()}; w=(ss(222,262,y)).ravel(); uu=U_.ravel(); yy=y.ravel(); W={}; ax=np.abs(p.attr['X']); sh=ss(60,118,ax)*.55; W['Spine2']=(1-w)*(1-sh); W['LeftShoulder']=(1-w)*sh*(uu>0); W['RightShoulder']=(1-w)*sh*(uu<=0)
    # 가로: 이웃한 두 줄, 세로: 이웃한 두 마디
    for c in range(5):
        wc=np.clip(1-np.abs(uu-CB_U[c])/.46,0,1); 
        if c==0: wc=np.where(uu<CB_U[0],1,wc)
        if c==4: wc=np.where(uu>CB_U[4],1,wc)
        for r in range(4):
            m0,m1=CB_Y[r],CB_Y[r+1]; mid=(m0+m1)/2; k=np.interp(yy,[ (CB_Y[r-1]+m0)/2 if r else -1, mid, (m1+CB_Y[r+2])/2 if r<3 else 9999, 10000],[0 if r else 1,1,0 if r<3 else 1,0 if r<3 else 1]); W[f'Cape{c}{r}']=w*wc*k
    s=sum(W.values()); p.W={k:a/s for k,a in W.items()}; return p
def bones():
    J={}
    for c in range(5):
        for r in range(4):
            a=capeP(np.array([CB_U[c]]),np.array([float(CB_Y[r])])); b=capeP(np.array([CB_U[c]]),np.array([float(CB_Y[r+1])])); J[f'Cape{c}{r}']=dict(head=P3(a[0][0],a[1][0],CB_Y[r]),tail=P3(b[0][0],b[1][0],CB_Y[r+1]),parent=(f'Cape{c}{r-1}' if r else 'Spine2'))
    return J
def hem(u): h=np.array(HEM); return np.interp(u,h[:,0],h[:,1])
# ---------------------------------------------------------------- 브로치와 노끈
def brooch():
    from outfit import blob
    q=blob('brooch',(0,74,192),(13.5,7.5,13.5),nu=18,nv=9); r=tube('rim',P3(14*np.cos(np.linspace(0,2*np.pi,22)[:-1]),np.full(21,71.5),192+14*np.sin(np.linspace(0,2*np.pi,22)[:-1])),1.6*PX,5,True); r.attr={}; q.attr={}; return rigid(q,{'Spine2':1}),rigid(r,{'Spine2':1})
def cords():
    out=[]; k=lambda *a: P3(*np.array(a,float).T)
    for s in (1,-1):
        out.append(tube('rope',catmull(k((s*8,70,200),(s*24,69,204),(s*44,64,202),(s*62,56,197)),9),np.array([4.6,5,5,5,5,5,4.6,4,2.5])*PX,6))
        x=s*1.; a=catmull(k((s*3,72,203),(s*8,75,212),(s*15,75,222)),5); out.append(tube('rope',a,4.7*PX,6))
    return rigid(join('rope',out),{'Spine2':1})
def tassel(s):
    """술: 매듭 고리 + 벌어진 술"""
    k=lambda *a: P3(*np.array(a,float).T); c=(s*15,75,222); d=np.array([s*7.5,1,30]); t=np.linspace(0,1,8); P=np.array(c)+d*t[:,None]; r=np.array([4.8,6.6,7.0,5.0,6.4,8.6,10.4,11.3]); p=tube('tassel',k(*P),r*PX,9); p.name='tassel'; return rigid(p,{('LeftTassel' if s>0 else 'RightTassel'):1})
def all_():
    b,r=brooch(); return [cowl(),body(),b,r,cords(),tassel(1),tassel(-1)]
if __name__=='__main__':
    import view,outfit,garment,arms
    C={'navy':(.17,.16,.30,1),'yellow':(.88,.58,.12,1),'linen':(.86,.78,.72,1),'cloth':(.36,.32,.36,1),'cape':(.27,.23,.26,1),'rope':(.8,.62,.36,1),'brooch':(.95,.92,.9,1)}; view.reset(); tot=0
    for p in all_():
        t=len(p.tris()); tot+=t; print(p.name,len(p.V),t); view.obj(p.name,p.V,p.F,col=C.get('brooch' if p.name=='brooch' else p.mat,(.5,.5,.5,1)))
    for p in outfit.all_(): view.obj(p.name,p.V,p.F,col=C[p.mat])
    for p in (garment.baji(),mirror(garment.baji())) if False else [garment.baji(),garment.mirror(garment.baji())]: view.obj('b',p.V,p.F,col=C['cloth'])
    for s in('Left','Right'): p=arms.arm(s); view.obj('arm',p.V,p.F)
    print('tris',tot); c=(0,0,z(440)); h=640*PX; view.shots('/tmp/work/cape.png',[(0,0,c,h),(-90,0,c,h),(180,0,c,h),(-35,10,c,h),(-150,14,c,h),(0,8,(0,0,z(215)),220*PX)],res=(640,640))
    from PIL import Image
    a=Image.open('/tmp/work/cape.png'); w,h=a.size; n=(w+4)//6; A=Image.new('RGB',(3*n,2*h)); A.paste(a.crop((0,0,3*n,h)),(0,0)); A.paste(a.crop((3*n,0,w,h)),(0,h)); A.save('/tmp/work/cape.png')
