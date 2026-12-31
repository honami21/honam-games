"""검사 C 의 몸: 원화에서 잰 팔·몸통 굵기에 맞춘다."""
import numpy as np, body
from body import PX,z
from kit import *
MUS={'torso/torso-muscle-pectoral-incr':.7,'torso/torso-muscle-dorsi-incr':.5,'torso/torso-vshape-incr':.4}
for s in 'lr': MUS.update({f'arms/{s}-upperarm-muscle-incr':.8,f'arms/{s}-upperarm-shoulder-muscle-incr':.8,f'arms/{s}-lowerarm-muscle-incr':.7})
def prof(s,v,w,bins,lo=2,hi=98):
    """구간마다 v 의 아래·위 끝"""
    L=[];H=[]
    for i in range(len(bins)):
        k=np.exp(-((s-bins[i])/(bins[1]-bins[0]))**2*1.2)*w>.35; L.append(np.percentile(v[k],lo) if k.sum()>6 else np.nan); H.append(np.percentile(v[k],hi) if k.sum()>6 else np.nan)
    f=lambda a: np.interp(bins,bins[~np.isnan(a)],a[~np.isnan(a)]); return f(np.array(L)),f(np.array(H))
def fit_arm(b,V,side,T):
    """T: [(s, 앞에서 본 굵기, 옆에서 본 굵기)] s 0 어깨 1 팔꿈치 2 손목 (픽셀)"""
    J=b.J; ni={n:i for i,n in enumerate(b.names)}; A,E,H=(J[side+k]['head'] for k in('Arm','ForeArm','Hand')); w=b.W[:,ni[side+'Arm']]+b.W[:,ni[side+'ForeArm']]
    T=np.array(T,float); L1=np.linalg.norm(E-A); L2=np.linalg.norm(H-E); d1=(E-A)/L1; d2=(H-E)/L2; t1=(V-A)@d1/L1; t2=(V-E)@d2/L2
    mid=ss(-.16,.16,((V-E)@norm(d1+d2))/((L1+L2)/2)); S=t1*(1-mid)+(1+t2)*mid; bins=np.linspace(0,2.05,28); m=w>.6; tx=np.interp(bins,T[:,0],T[:,1])*PX; ty=np.interp(bins,T[:,0],T[:,2])*PX; out=np.zeros_like(V); info={}
    fade=ss(.35,.85,w)*ss(-.12,.22,S)*(1-ss(1.85,2.1,S))
    for P,d,q in ((A,d1,1-mid),(E,d2,mid)):      # 위팔 기준과 아래팔 기준으로 따로 맞춘 뒤 팔꿈치에서 섞는다
        e2=norm(np.array([0,1.,0])-d*d[1]); e1=np.cross(d,e2); o=V-P; x=o@e1; y=o@e2; k=m&(q>.3); xl,xh=prof(S[k],x[k],w[k],bins); yl,yh=prof(S[k],y[k],w[k],bins)
        rx=smooth(tx/(xh-xl),1); ry=smooth(ty/(yh-yl),1); cx=smooth((xh+xl)/2,1.2); cy=smooth((yh+yl)/2,1.2); f=lambda a: np.interp(S,bins,a)
        out+=(q*fade)[:,None]*(e1*((x-f(cx))*(f(rx)-1))[:,None]+e2*((y-f(cy))*(f(ry)-1))[:,None]); info=dict(bins=bins,x=(xh-xl)/PX,y=(yh-yl)/PX,rx=rx,ry=ry)
    return V+out,info
def fit_torso(b,V,T):
    """T: [(y, 옆 반폭, 앞, 뒤)] 가로로 자른 몸통과 목의 굵기 (픽셀)"""
    ni={n:i for i,n in enumerate(b.names)}; w=b.W[:,[ni[n] for n in('Hips','Spine','Spine1','Spine2','Neck')]].sum(1); arm=b.W[:,[i for n,i in ni.items() if 'Arm' in n or 'Hand' in n]].sum(1); w=w+.5*b.W[:,[ni['LeftShoulder'],ni['RightShoulder']]].sum(1)
    y=990-V[:,2]/PX; x=V[:,0]/PX; d=-V[:,1]/PX; m=np.arange(len(V))<13380; T=np.array(sorted(T),float); bins=np.arange(T[0,0],T[-1,0]+1,8.); k=m&(arm<.12)&(w>.5)
    _,xh=prof(y[k],np.abs(x[k]),w[k],bins,2,99); dl,dh=prof(y[k],d[k],w[k],bins,1,99); g=lambda c: np.interp(bins,T[:,0],T[:,c]); f=lambda a: np.interp(y,bins,a)
    rx=smooth(g(1)/xh,1.2); c0=smooth((dl+dh)/2,2); c1=(g(2)-g(3))/2; c1=smooth(c1,1); rd=smooth((g(2)+g(3))/(dh-dl),1.2); k=np.clip(w,0,1)*(1-ss(.1,.6,arm))*ss(T[0,0],T[0,0]+14,y)*(1-ss(T[-1,0]-24,T[-1,0],y)); k=k*(b.W[:,ni['Head']]<.5)
    nx=x*f(rx); nd=f(c1)+(d-f(c0))*f(rd); out=V.copy(); out[:,0]+=(k*(nx-x))*PX; out[:,1]-=(k*(nd-d))*PX; b.tinfo=np.c_[bins,xh,g(1),dh,g(2),-dl,g(3)]; return out
ARM=[(0,58,72),(.3,58,74),(.45,62,76),(.6,59,74),(.75,56,64),(.9,56,58),(1,57,57),(1.15,58,57),(1.3,55,52),(1.5,45,43),(1.7,37,37),(1.85,32,36),(2,30,35)]
TORSO=[(140,29,27,33),(152,29.5,27,34),(164,34,28,37),(178,46,34,42),(192,62,48,48),(205,72,62,53),(222,78,72,56),(240,81,79,58),(262,81,82,58),(280,77,82,56),(300,71,78,52),(330,63,72,45),(365,60,68,41),(400,65,66,45),(440,78,68,54),(470,87,69,60),(500,92,68,60)]
def straighten(b,V,side,tgt):
    """굽은 팔꿈치를 펴서 앞모습 평면에 놓는다. tgt: 아래팔이 볼 방향(블렌더 좌표)"""
    J=b.J; ni={n:i for i,n in enumerate(b.names)}; E=J[side+'ForeArm']['head'].copy(); H=J[side+'Hand']['head']; a=norm(H-E); t=norm(np.array(tgt,float)); ax=np.cross(a,t); s_=np.linalg.norm(ax); th=np.arctan2(s_,a@t); ax=ax/max(s_,1e-9)
    w=b.W[:,[i for n,i in ni.items() if n==side+'ForeArm' or n.startswith(side+'Hand')]].sum(1); w=ss(0,1,w)
    def rot(P,k):
        q=P-E; c=np.cos(th*k)[:,None]; s=np.sin(th*k)[:,None]; return E+q*c+np.cross(np.broadcast_to(ax,q.shape),q)*s+ax*(q@ax)[:,None]*(1-c)
    V=rot(V,w)
    for n in b.names:
        if n==side+'ForeArm': J[n]['tail']=rot(J[n]['tail'][None],np.ones(1))[0]
        elif n.startswith(side+'Hand'):
            for k in('head','tail'): J[n][k]=rot(np.asarray(J[n][k])[None],np.ones(1))[0]
    return V
HS=1.30     # 손 크기: 원화(붕대 끝에서 손끝까지 101픽셀)에 맞춘 배율
def bighand(b,V,side):
    """손목부터 손끝까지를 손목 관절을 중심으로 키운다. 손목에서는 부드럽게 이어진다"""
    J=b.J; ni={n:i for i,n in enumerate(b.names)}; H=J[side+'Hand']['head'].copy(); f=norm(J[side+'HandMiddle1']['head']-H); w=b.W[:,[i for n,i in ni.items() if n.startswith(side+'Hand') or n==side+'ForeArm']].sum(1); t=(V-H)@f; k=ss(-.012,.050,t)*ss(.3,.7,w)*(HS-1); V=H+(V-H)*(1+k)[:,None]
    for n in b.names:
        if n.startswith(side+'Hand'):
            for q in('head','tail'):
                p=np.asarray(J[n][q]); J[n][q]=H+(p-H)*(1+(HS-1)*float(ss(-.012,.050,(p-H)@f)))
    return V
def build():
    b=body.build(extra=MUS,mus=1.,wei=0.); V=b.V
    for s,x in (('Left',1),('Right',-1)): V=straighten(b,V,s,(.69*x,-.06,-.72))
    for s in('Left','Right'): V,i=fit_arm(b,V,s,ARM)
    for s in('Left','Right'): V=bighand(b,V,s)
    V=fit_torso(b,V,TORSO); b.V=V; b.info=i; return b
if __name__=='__main__':
    import view
    b=build(); print(b.tinfo.round(0)[::3])
    F=[b.m.F[i] for i in b.m.groups['body']]; view.reset(); view.obj('body',b.V[:13380],F); c=(0,0,z(330)); h=.95
    view.shots('/tmp/work/hb.png',[(0,0,c,h),(-90,0,c,h),(180,0,c,h),(-35,8,c,h)],res=(560,560))
