"""원화 비율의 몸: MakeHuman 남성 → 뼈마다 늘이고 줄여서 원화의 관절 자리로 옮긴다. 단위 m, Z 위, -Y 앞."""
import sys,json,numpy as np
sys.path.insert(0,__file__.rsplit('/',1)[0])
import mh
PX=1.93/960          # 원화 1픽셀 = 몇 m (머리끝 30 ~ 발끝 990)
FOOT=990.
def z(y): return (FOOT-y)*PX
def male(mus=.75,wei=-.25,ideal=1,height=.3,asian=.5):
    w={'macrodetails/asian-male-young':asian,'macrodetails/caucasian-male-young':1-asian}
    for a,x in (('minmuscle',max(0,-mus)),('averagemuscle',1-abs(mus)),('maxmuscle',max(0,mus))):
        for b,y in (('minweight',max(0,-wei)),('averageweight',1-abs(wei)),('maxweight',max(0,wei))):
            if x*y:
                w[f'macrodetails/universal-male-young-{a}-{b}']=x*y
                w[f'macrodetails/proportions/male-young-{a}-{b}-idealproportions']=x*y*ideal
                if height>0: w[f'macrodetails/height/male-young-{a}-{b}-maxheight']=x*y*height
    return w
def toB(V): return np.c_[V[:,0],-V[:,2],V[:,1]]*.1
class Body: pass
def rig(m,V):
    """MH 좌표의 V 에서 mixamo 관절 자리(블렌더 좌표)와 가중치를 읽는다."""
    r=json.load(open(mh.R+'rigs/standard/rig.mixamo.json'))['bones']; B=toB(V)
    def pt(s):
        if s['strategy']=='CUBE':
            ids=np.unique([i for f in m.groups[s['cube_name']] for i in m.F[f]]); return B[ids].mean(0)
        if s['strategy']=='MEAN': return B[s['vertex_indices']].mean(0)
        if s['strategy']=='VERTEX': return B[s['vertex_index']]
        raise KeyError(s['strategy'])
    J={}
    for k,b in r.items(): J[k.split(':')[1]]=dict(head=pt(b['head']),tail=pt(b['tail']),parent=(b['parent'].split(':')[1] if b['parent'] else None),roll=b['roll'])
    w=json.load(open(mh.R+'rigs/standard/weights.mixamo.json'))['weights']
    names=list(J); W=np.zeros((len(V),len(names)))
    for k,l in w.items():
        i=names.index(k.split(':')[1])
        for a,x in l: W[a,i]=x
    s=W.sum(1,keepdims=True); W=np.divide(W,s,where=s>0,out=W)
    return J,names,W
def rot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b
    if c>.999999: return np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def rbf(P,Q):
    """P->Q 를 지나는 매끄러운 공간 휨(biharmonic)."""
    from scipy.spatial.distance import cdist
    n=len(P); K=cdist(P,P); A=np.zeros((n+4,n+4)); A[:n,:n]=K+np.eye(n)*1e-6; A[:n,n]=1; A[:n,n+1:]=P; A[n,:n]=1; A[n+1:,:n]=P.T
    c=np.linalg.solve(A,np.r_[Q-P,np.zeros((4,3))])
    def f(X):
        out=np.zeros_like(X)
        for i in range(0,len(X),4000):
            x=X[i:i+4000]; out[i:i+4000]=x+cdist(x,P)@c[:n]+c[n]+x@c[n+1:]
        return out
    return f
HS=.742; HH=.86; FS=1.06
def build(extra={},**mk):
    m=mh.MH(); w=male(**mk); w.update(extra); V=m.mix(w); J,names,W=rig(m,V); B=toB(V)
    T={}
    side=lambda n,x,y,d: T.__setitem__(n,np.array([x*PX*(1 if n.startswith('Left') else -1),-d*PX,z(y)]))
    T['Hips']=np.array([0,0,z(462)]); T['Spine']=np.array([0,.002,z(415)]); T['Spine1']=np.array([0,.010,z(352)]); T['Spine2']=np.array([0,.020,z(284)])
    T['Neck']=np.array([0,.022,z(172)]); T['Head']=np.array([0,.004,z(131)])
    for s in ('Left','Right'):
        side(s+'UpLeg',45,474,0); side(s+'Leg',78,712,6); side(s+'Foot',102,940,-12)
        T[s+'ToeBase']=T[s+'Foot']+(J[s+'ToeBase']['head']-J[s+'Foot']['head'])*FS
        dz=T[s+'Foot'][2]-(J[s+'Foot']['head'][2]-B[:13380,2].min())*FS-.022; T[s+'Foot'][2]-=dz; T[s+'ToeBase'][2]-=dz
        side(s+'Shoulder',18,196,-6); side(s+'Arm',102,221,-10)
    L={'Arm':132*PX,'ForeArm':116*PX}
    for s in ('Left','Right'):
        d=J[s+'ForeArm']['head']-J[s+'Arm']['head']; T[s+'ForeArm']=T[s+'Arm']+d/np.linalg.norm(d)*L['Arm']
        d=J[s+'Hand']['head']-J[s+'ForeArm']['head']; T[s+'Hand']=T[s+'ForeArm']+d/np.linalg.norm(d)*L['ForeArm']
        for n in names:
            if n.startswith(s+'Hand') and n!=s+'Hand': T[n]=T[s+'Hand']+(J[n]['head']-J[s+'Hand']['head'])*HH
    nxt={'Hips':'Spine','Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','Neck':'Head'}
    for s in ('Left','Right'): nxt.update({s+'Shoulder':s+'Arm',s+'Arm':s+'ForeArm',s+'ForeArm':s+'Hand',s+'UpLeg':s+'Leg',s+'Leg':s+'Foot',s+'Foot':s+'ToeBase'})
    # (옆폭, 앞뒤폭) 배율과 표본 반지름
    th={'Hips':(.97,.95,.13),'Spine':(.93,.93,.12),'Spine1':(.98,.96,.13),'Spine2':(1.08,1.0,.14),'Neck':(.86,.86,.06),'Shoulder':(1.,1.,.05),'Arm':(1.02,1.02,.05),'ForeArm':(.98,.98,.04),
        'UpLeg':(.98,.98,.08),'Leg':(.98,.98,.055),'Foot':(FS,FS,.05)}
    P=[];Q=[];M={}
    for n in names:
        h=J[n]['head']; key=n.replace('Left','').replace('Right','')
        if n=='Head': M[n]=(h,np.eye(3)*HS,T[n]); continue
        if 'Hand' in n: M[n]=(h,np.eye(3)*HH,T[n]); continue
        if key in('ToeBase','Foot'): M[n]=(h,np.eye(3)*FS,T[n]); continue
        c=nxt[n]; a=J[c]['head']-h; b=T[c]-T[n]; la,lb=np.linalg.norm(a),np.linalg.norm(b); u=a/la
        px,py,r=th[key]; R=rot(a,b)
        S=np.diag([px,py,(px+py)/2]) if key in('Hips','Spine','Spine1','Spine2','Neck') else np.eye(3)*px
        S=S@(np.eye(3)-np.outer(u,u))+np.outer(u,u)*lb/la
        M[n]=(h,R@S,T[n])
        e1=np.cross(u,[0,1,0] if abs(u[1])<.8 else [1,0,0]); e1/=np.linalg.norm(e1); e2=np.cross(u,e1)
        for t in ((.3,.7) if key not in('Shoulder','Neck') else (.5,)):
            P.append(h+a*t)
            for k in range(6):
                q=k*np.pi/3; P.append(h+a*t+(e1*np.cos(q)+e2*np.sin(q))*r)
        A=M[n][1]; Q+= [T[n]+A@(p-h) for p in P[len(Q):]]
    def cloud(n,ids,k):
        h,A,t=M[n]; rr=np.random.RandomState(1); s=ids[rr.permutation(len(ids))[:k]]
        for i in s: P.append(B[i]); Q.append(t+A@(B[i]-h))
    ni={n:i for i,n in enumerate(names)}
    head=np.where((W[:,ni['Head']]>.95)&(np.arange(len(B))<13380))[0]; cloud('Head',head,110)
    hw={}
    for s in ('Left','Right'):
        hw[s]=W[:,[ni[n] for n in names if n.startswith(s+'Hand')]].sum(1); cloud(s+'Hand',np.where(hw[s]>.98)[0],40)
        cloud(s+'Foot',np.where(W[:,ni[s+'Foot']]+W[:,ni[s+'ToeBase']]>.98)[0],40)
    f=rbf(np.array(P),np.array(Q)); out=f(B)
    sm=lambda x: np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
    for n,w in (('Head',W[:,ni['Head']]),('LeftHand',hw['Left']),('RightHand',hw['Right']),('LeftFoot',W[:,ni['LeftFoot']]+W[:,ni['LeftToeBase']]),('RightFoot',W[:,ni['RightFoot']]+W[:,ni['RightToeBase']])):
        h,A,t=M[n]; k=sm((w-.55)/.45)[:,None]; out=out*(1-k)+(t+(B-h)@A.T)*k
    h,A,t=M['Head']; k=W.sum(1)<.5; k[:13380]=False; out[k]=t+(B[k]-h)@A.T
    o=Body(); o.m=m; o.V=out; o.W=W; o.names=names; o.J={n:dict(head=T[n],parent=J[n]['parent']) for n in names}; o.V0=V; o.B0=B; o.warp=f; o.M=M
    for n in names: h,A,t=M[n]; o.J[n]['tail']=t+A@(J[n]['tail']-h) if n not in nxt or n=='Hips' else T[nxt[n]]
    return o
if __name__=='__main__':
    import view,time
    t=time.time(); b=build(); print('build',round(time.time()-t,1))
    V=b.V; F=[b.m.F[i] for i in b.m.groups['body']]; view.reset(); view.obj('body',V[:13380],F)
    c=(0,0,.97); view.shots('/tmp/work/body1.png',[(0,0,c,2.1),(-90,0,c,2.1),(180,0,c,2.1)],res=(700,980))
    hc=(0,-.02,1.80); view.shots('/tmp/work/body1h.png',[(0,0,hc,.34),(-90,0,hc,.34),(-35,5,hc,.34)],res=(660,660))
