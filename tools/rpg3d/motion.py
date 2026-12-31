"""동작 옮기기: Mixamo 대검 팩(FBX)과 고지전 soldier-rig.bin 의 동작을 우리 뼈대로 옮겨 rpg3d/models/motion.bin 으로 묶는다.
쓰는 법: python motion.py [팩.zip]   (모형을 새로 만들면 이것도 다시 돌린다. 기본 자세를 GLB 에서 읽는다)
좌표는 three.js 와 같다(x 캐릭터 왼쪽, y 위, z 앞). 회전은 '십자로 선 자세에서 얼마나 돌았나'(세계 기준)로 옮기므로 뼈의 축이 달라도 된다."""
import os
for k in('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS'): os.environ.setdefault(k,'1')
import sys,json,struct,pickle,zipfile,tempfile,re,numpy as np
from scipy.spatial.transform import Rotation as Ro
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); GLB=ROOT+'/rpg3d/models/swordsman.glb'; OUT=ROOT+'/rpg3d/models/motion.bin'; FPS=30
SIDE=('Left','Right'); FING=[f'Hand{f}{i}' for f in('Thumb','Index','Middle','Ring','Pinky') for i in(1,2,3)]
BODY=['Hips','Spine','Spine1','Spine2','Neck','Head']+[s+b for s in SIDE for b in('Shoulder','Arm','ForeArm','Hand')]+[s+b for s in SIDE for b in('UpLeg','Leg','Foot','ToeBase')]
BONES=BODY+[s+f for s in SIDE for f in FING]
nrm=lambda v: v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def minrot(a,b):
    a,b=nrm(np.asarray(a,float)),nrm(np.asarray(b,float)); c=np.cross(a,b); s=np.linalg.norm(c); d=float(a@b); return Ro.identity() if s<1e-9 else Ro.from_rotvec(c/s*np.arctan2(s,d))
# ---------------------------------------------------------------- 우리 뼈대(GLB)
def target(path=GLB):
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; N=json.loads(b[20:20+n])['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}; memo={}
    def W(i):
        if i in memo: return memo[i]
        x=N[i]; r=Ro.from_quat(x.get('rotation',[0,0,0,1])); t=np.array(x.get('translation',[0,0,0]),float)
        if i in par: pr,pt=W(par[i]); r,t=pr*r,pt+pr.apply(t)
        memo[i]=(r,t); return memo[i]
    R={}
    for i,x in enumerate(N):
        if x['name'] in BONES: r,t=W(i); R[x['name']]=dict(r=r,p=t,parent=N[par[i]]['name'],pr=W(par[i])[0])
    return R
# ---------------------------------------------------------------- 읽기
def fbx(path):
    """T 자세의 자리(머리점)와, 프레임마다 T 자세에서 돈 만큼(세계 기준), 골반 자리"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.fbx_import(filepath=path); a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; C=np.array([[1,0,0],[0,0,1],[0,-1,0.]]); M=np.array(a.matrix_world); S=np.linalg.norm(M[:3,0]); A=M[:3,:3]/S; sc=bpy.context.scene; act=a.animation_data.action; f0,f1=map(int,np.round(act.frame_range)); nm={b.name.split(':')[-1].replace('mixamorig',''):b.name for b in a.data.bones}; K=[b for b in BONES if b in nm]; pos=lambda v: C@(M[:3,:3]@np.array(v)+M[:3,3])
    T={b:pos(a.data.bones[nm[b]].head_local) for b in K}; tail={s:pos(a.data.bones[nm[s+'ToeBase']].tail_local) for s in SIDE}; R0={b:Ro.from_matrix(C@A@np.array(a.data.bones[nm[b]].matrix_local.to_3x3().normalized())) for b in K}; Q={b:[] for b in K}; H=[]; fps=sc.render.fps/sc.render.fps_base
    for f in range(f0,f1+1):
        sc.frame_set(f); bpy.context.view_layer.update()
        for b in K: Q[b].append((Ro.from_matrix(C@A@np.array(a.pose.bones[nm[b]].matrix.to_3x3().normalized()))*R0[b].inv()).as_quat())
        H.append(pos(a.pose.bones[nm['Hips']].matrix.translation))
    k=100. if np.linalg.norm(T['Head']-T['Hips'])<.05 else 1.     # 센티미터로 읽힌 파일
    return dict(T={b:v*k for b,v in T.items()},D={b:np.array(v) for b,v in Q.items()},hips=np.array(H)*k,fps=fps,file=os.path.basename(path))
def skl(path=ROOT+'/sniper/soldier-rig.bin'):
    b=open(path,'rb').read(); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n; P={x['name']:x for x in h['parts']}; B=h['bones']; order=[]
    while len(order)<len(B): order+=[i for i,x in enumerate(B) if i not in order and (x['p']<0 or x['p'] in order)]
    out={}
    for c in h['clips']:
        x=P['c_'+c['key']]; a=np.frombuffer(b,'<i2',x['n'],o+x['off']); L={i:np.tile(B[i]['q'],(c['nf'],1)) for i in range(len(B))}; hp=np.tile(B[0]['t'],(c['nf'],1)).astype(float); k=0
        for bi,sz,m in c['tr']:
            v=a[k:k+m*sz].reshape(m,sz).astype(float); k+=m*sz; v=np.repeat(v,c['nf'],0) if m==1 else v
            if sz==4: L[bi]=v/32767
            else: hp=v/4000
        W={}
        for i in order: r=Ro.from_quat(L[i]); W[i]=r if B[i]['p']<0 else W[B[i]['p']]*r
        out[c['key']]=dict(W={B[i]['n']:W[i] for i in W},hips=hp,loop=c['loop'],dur=c['dur'])
    return out
def soldier(ref_fbx,key):
    """soldier-rig.bin 의 모든 동작을 T 자세 기준으로. 같은 동작의 FBX 하나로 T 자세의 뼈 축을 알아낸다"""
    S=skl(); f=fbx(ref_fbx); w=S[key]; n=min(len(f['hips']),len(w['hips'])); E={}
    for b in f['D']:
        if b in w['W']: d=(Ro.from_quat(f['D'][b][:n]).inv()*w['W'][b][:n]); m=d.mean(); E[b]=(m,np.degrees((m.inv()*d).magnitude().max()))
    print('T 자세 축의 흔들림(도)',{b:round(float(e),2) for b,(m,e) in E.items() if e>.6}); T0={b:m for b,(m,e) in E.items()}
    k=np.linalg.norm(w['hips'][:n].ptp(0) if hasattr(w['hips'],'ptp') else np.ptp(w['hips'][:n],0))/max(1e-6,np.linalg.norm(np.ptp(f['hips'][:n],0)))
    print('골반 크기 비',round(float(k),3)); off=(w['hips'][:n]-f['hips'][:n]*1.).mean(0); print('골반 차이',np.round(off,3),np.round((w['hips'][:n]-f['hips'][:n]).std(0),4))
    return {c:dict(T=f['T'],D={b:(v['W'][b]*T0[b].inv()).as_quat() for b in T0},hips=v['hips']-off,fps=30.,file='soldier:'+c) for c,v in S.items()}
# ---------------------------------------------------------------- 옮기기
def basis(f,l): y=nrm(f); x=nrm(l-y*(l@y)); return Ro.from_matrix(np.stack([x,y,np.cross(x,y)],1))
def align(T,X):
    """우리 기본 자세(팔을 내린 A 자세)를 원본의 T 자세로 돌리는 회전, 뼈마다"""
    t=lambda a,b: X[b]['p']-X[a]['p']; s=lambda a,b: T[b]-T[a]; A={b:Ro.identity() for b in BONES}
    for S in SIDE:
        for a,b in(('Arm','ForeArm'),('ForeArm','Hand'),('UpLeg','Leg'),('Leg','Foot')): A[S+a]=minrot(t(S+a,S+b),s(S+a,S+b))
        h=S+'Hand'; A[h]=basis(s(h,h+'Middle1'),s(h+'Pinky1',h+'Index1'))*basis(t(h,h+'Middle1'),t(h+'Pinky1',h+'Index1')).inv()
        for f in('Thumb','Index','Middle','Ring','Pinky'):
            for i in(1,2,3):
                k=f'{h}{f}{i}'; n=f'{h}{f}{i+1}'
                if i<3: A[k]=minrot(A[h].apply(t(k,n)),s(k,n))*A[h]
                else: A[k]=A[f'{h}{f}2']
        a,b=t(S+'Foot',S+'ToeBase'),s(S+'Foot',S+'ToeBase'); y=np.arctan2(b[0],b[2])-np.arctan2(a[0],a[2]); A[S+'Foot']=A[S+'ToeBase']=Ro.from_euler('y',y)
    return A
SOLE={'heel':np.array([.166,0,-.136]),'ball':np.array([.235,0,.074]),'tip':np.array([.277,0,.206])}
def fk(X,R,hips):
    """R: 기본 자세에서 돈 만큼(세계). 관절 자리"""
    P={'Hips':hips}
    for b in BONES[1:]:
        p=X[b]['parent']; P[b]=P[p]+R[p].apply(X[b]['p']-X[p]['p'])
    return P
def soles(X,R,P):
    o={}
    for S,sg in(('Left',1),('Right',-1)):
        for k,v in SOLE.items(): v=v*[sg,1,1]; b=S+('Foot' if k!='tip' else 'ToeBase'); o[S+k]=P[b]+R[b].apply(v-X[b]['p'])
    return o
def retarget(c,X,ground='loop',a=0,b=None,edit=None):
    """ground: loop 은 발이 닿는 높이를 맞추고, first 는 첫 자세로만 맞춘다"""
    A=align(c['T'],X); sl=slice(a,b); R={k:Ro.from_quat(c['D'][k][sl])*A[k] for k in BONES}; leg=lambda G: np.linalg.norm(G('LeftLeg')-G('LeftUpLeg'))+np.linalg.norm(G('LeftFoot')-G('LeftLeg')); k=leg(lambda n:X[n]['p'])/leg(lambda n:c['T'][n]); h=(c['hips'][sl]-c['T']['Hips'])*k+X['Hips']['p']
    if edit: R,h=edit(R,h,X)
    q=soles(X,R,fk(X,R,h)); low=np.min([v[:,1] for v in q.values()],0); y=np.percentile(low,12) if ground=='loop' else low[0]; h=h-[0,y,0]; return dict(R=R,h=h,X=X)
def speed(m):
    """제자리걸음 동작의 걸음 빠르기: 땅에 닿은 발이 뒤로 밀리는 빠르기"""
    q=soles(m['X'],m['R'],fk(m['X'],m['R'],m['h'])); v=[]
    for k in('Leftball','Rightball'): p=q[k]; d=np.gradient(p,axis=0)*FPS; g=p[:,1]<p[:,1].min()+.03; v.append(d[g][:,[0,2]])
    return -np.median(np.concatenate(v),0)
def pack(clips,X,out=OUT):
    """뼈마다 부모 기준 회전으로 바꿔 정수로 담는다. 손가락은 담지 않는다(hero.js 가 쥔 정도로 만든다).
    tk: 프레임마다 값이 바뀌는 것들(root 발밑 자리 x·z m, two 왼손이 손잡이를 잡은 정도, reach 오른손이 등의 칼로 가는 정도, armed 칼이 손에 있는 정도)"""
    H=dict(fps=FPS,bones=BODY,clips=[]); D=[]; o=0
    for name,m in clips.items():
        R=m['R']; n=len(m['h']); tr=[]; st=o
        for b in BODY:
            p=X[b]['parent']; w=R[b]*X[b]['r']; W=(R[p]*X[p]['r']) if p in R else X[b]['pr']; q=(W.inv()*w).as_quat()
            for f in range(1,n):
                if q[f]@q[f-1]<0: q[f]*=-1
            k=1 if np.abs(q-q[0]).max()<6e-4 else n; D.append(np.round(q[:k]*32767).astype('<i2').ravel()); tr.append(k); o+=k*4
        D.append(np.round((m['h']-X['Hips']['p'])*8000).clip(-32767,32767).astype('<i2').ravel()); o+=n*3; tk={}
        for k,v in m.get('tk',{}).items(): v=np.asarray(v,float).reshape(n,-1); D.append(np.round(v*(4000 if k=='root' else 32767)).clip(-32767,32767).astype('<i2').ravel()); tk[k]=[o,v.shape[1]]; o+=v.size
        H['clips'].append(dict(name=name,n=n,tr=tr,off=st,tk=tk,**{k:m[k] for k in('loop','speed','hit','rate','fin','fout','end','phase') if k in m}))
    j=json.dumps(H,separators=(',',':'),default=float).encode(); j+=b' '*(-(len(j)+8)%4); a=np.concatenate(D); open(out,'wb').write(b'MOT1'+struct.pack('<I',len(j))+j+a.tobytes()); return len(j)+8+a.nbytes
# ---------------------------------------------------------------- 칼을 등에 멘 걸음: 다리는 그대로 두고 윗몸과 팔을 맨손 걸음으로 바꾼다
rx=lambda a: Ro.from_euler('x',np.atleast_1d(np.asarray(a,float))[:,None],degrees=True)
ry=lambda a: Ro.from_euler('y',np.atleast_1d(np.asarray(a,float))[:,None],degrees=True)
rz=lambda a: Ro.from_euler('z',np.atleast_1d(np.asarray(a,float))[:,None],degrees=True)
def slerp(a,b,k): return a*Ro.from_rotvec((a.inv()*b).as_rotvec()*k)
def curls(R,X,S,deg,thumb=(14,18,16)):
    """손가락을 손 기준으로 굽힌다. deg: 검지~새끼 마디 각도"""
    h=S+'Hand'; f=nrm(X[h+'Middle1']['p']-X[h]['p']); l=nrm(X[h+'Index1']['p']-X[h+'Pinky1']['p']); n=nrm(np.cross(f,l)); sg=1 if S=='Left' else -1
    if n@np.array([-sg,-.4,0])<0: n=-n
    for i,k in enumerate(('Thumb','Index','Middle','Ring','Pinky')):
        ds=[X[f'{h}{k}{j+1}']['p']-X[f'{h}{k}{j}']['p'] for j in(1,2)]; ds.append(ds[1]); a=0
        for j in(1,2,3): d=nrm(ds[j-1]); ax=nrm(np.cross(d,n)); a+=(thumb if i==0 else deg[i-1])[j-1]; R[f'{h}{k}{j}']=R[h]*Ro.from_rotvec(ax*np.radians(a))*(Ro.from_rotvec(nrm(np.cross(d,f))*np.radians(16)) if i==0 else Ro.identity())
def swing(amp,bias,elbow,eamp,lean,chest,ab=9,inw=14,hipyaw=1.,grip=(30,38,24)):
    def edit(R,h,X):
        n=len(h); fl=lambda S: np.arctan2(*(lambda d:(d[:,2],-d[:,1]))(R[S+'UpLeg'].apply(X[S+'Leg']['p']-X[S+'UpLeg']['p']))); p=(fl('Left')-fl('Right'))/2; c=np.fft.rfft(p[:-1])[1]; w=np.arange(n)/(n-1)*2*np.pi; s=np.cos(w+np.angle(c))       # 1 이면 왼다리가 앞
        e=R['Hips'].as_euler('YXZ',degrees=True); e[:,0]=(e[:,0]-e[:,0].mean())*hipyaw; R['Hips']=Ro.from_euler('YXZ',e,degrees=True); C=ry(chest*s)*rx(np.full(n,lean))*rz(-1.6*s); R['Spine2']=C; R['Spine']=slerp(R['Hips'],C,.36); R['Spine1']=slerp(R['Hips'],C,.70); R['Head']=ry(chest*.10*s)*rx(np.full(n,lean*.22)); R['Neck']=slerp(C,R['Head'],.5)
        for S,sg in(('Left',1),('Right',-1)):
            fw=-s*sg; d=np.array([0,-1.,0]); B=lambda a,b: minrot(X[S+b]['p']-X[S+a]['p'],d); R[S+'Shoulder']=C*ry(sg*-5*fw)*rz(sg*-2.); U=C*rx(-(bias+amp*fw))*rz(np.full(n,sg*ab)); R[S+'Arm']=U*B('Arm','ForeArm'); F=U*ry(-sg*inw*(.6+.4*fw))*rx(-(elbow+eamp*fw)); R[S+'ForeArm']=F*B('ForeArm','Hand'); R[S+'Hand']=F*ry(np.full(n,-sg*22.))*rx(np.full(n,-6.))*B('Hand','HandMiddle1'); curls(R,X,S,[grip,tuple(g*1.12 for g in grip),tuple(g*1.2 for g in grip),tuple(g*1.26 for g in grip)])
        return R,h
    return edit
def air(ab=(10,38),fw=(4,22),el=(24,52)):
    """맨손으로 뛸 때: 떠 있는 동안 팔을 벌리고 굽힌다"""
    def edit(R,h,X):
        n=len(h); u=h[:,1]-h[0,1]; k=np.clip(u/max(u.max(),1e-6),0,1); k=k*k*(3-2*k); C=R['Spine2']; m=lambda p: p[0]+(p[1]-p[0])*k
        for S,sg in(('Left',1),('Right',-1)):
            d=np.array([0,-1.,0]); B=lambda a,b: minrot(X[S+b]['p']-X[S+a]['p'],d); R[S+'Shoulder']=C*rz(sg*6*k); U=C*rx(-m(fw)*(1 if sg>0 else .5))*rz(sg*m(ab)); R[S+'Arm']=U*B('Arm','ForeArm'); F=U*ry(np.full(n,-sg*20.))*rx(-m(el)); R[S+'ForeArm']=F*B('ForeArm','Hand'); R[S+'Hand']=F*ry(np.full(n,-sg*20.))*B('Hand','HandMiddle1')
        return R,h
    return edit
WALK=swing(24,-2,20,12,3,5.5,ab=9,inw=8,grip=(20,27,17)); RUN=swing(44,-16,84,20,13,11,ab=13,inw=24,grip=(48,58,36))
# ---------------------------------------------------------------- 대검 팩
PACK='/mnt/project-files/rpg-3d/mixamo/great-sword-pack.zip'; CACHE=os.path.join(tempfile.gettempdir(),'rpg3d-pack')
def packclip(name,zp=PACK):
    """팩의 동작 하나. 한 번 읽은 것은 임시 폴더에 둔다"""
    os.makedirs(CACHE,exist_ok=True); p=os.path.join(CACHE,re.sub(r'\W+','_',name)+'.pkl')
    if not os.path.exists(p):
        with tempfile.TemporaryDirectory() as t:
            f=os.path.join(t,'a.fbx'); open(f,'wb').write(zipfile.ZipFile(zp).read(name+'.fbx')); pickle.dump(fbx(f),open(p+f'.{os.getpid()}','wb')); os.replace(p+f'.{os.getpid()}',p)
    return pickle.load(open(p,'rb'))
def gauss(v,s):
    r=int(s*3+1); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); v=np.asarray(v,float); q=v.reshape(len(v),-1); q=np.pad(q,((r,r),(0,0)),'edge'); return np.stack([np.convolve(q[:,i],k,'valid') for i in range(q.shape[1])],1).reshape(v.shape)
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def hands(c,sl=slice(None)):
    """원본에서 두 손이 손잡이를 함께 쥔 정도(0~1)"""
    T=c['T']; R={k:Ro.from_quat(v[sl]) for k,v in c['D'].items()}; P={'Hips':c['hips'][sl]}; par=dict(zip(BONES[1:],[None]*99)); X=TG
    for b in BONES[1:]: q=X[b]['parent']; P[b]=P[q]+R[q].apply(T[b]-T[q])
    d=np.linalg.norm(P['LeftHandMiddle1']-P['RightHandMiddle1'],axis=1); return np.clip(gauss(ss(.34,.25,d),1.4),0,1)
def cut(m,a,b):
    m=dict(m); m['R']={k:v[a:b] for k,v in m['R'].items()}; m['h']=m['h'][a:b]
    if 'tk' in m: m['tk']={k:np.asarray(v)[a:b] for k,v in m['tk'].items()}
    return m
def loop(m,X):
    """제자리 걸음으로: 나아간 만큼 빼고, 왼발이 땅에 닿는 순간을 첫 장으로 돌린다"""
    n=len(m['h']); d=m['h'][-1]-m['h'][0]; t=np.arange(n)/(n-1); m['h']=m['h']-np.outer(t,[d[0],0,d[2]]); m['speed']=[round(float(d[0])/(n-1)*FPS,3),round(float(d[2])/(n-1)*FPS,3)]
    m['h']-=[m['h'][:-1,0].mean(),0,m['h'][:-1,2].mean()]; v=np.array(m['speed']); q=soles(X,m['R'],fk(X,m['R'],m['h'])); u=v/(np.linalg.norm(v)+1e-9); f=(q['Leftball'][:-1][:,[0,2]]@u); k=int(np.argmax(f-q['Leftball'][:-1,1]*2)); ix=np.r_[(np.arange(n-1)+k)%(n-1),k]
    m['R']={b:r[ix] for b,r in m['R'].items()}; m['h']=m['h'][ix]; m['loop']=True; return m
def travel(m,keep=1.,s=7):
    """골반이 나아간 길을 부드럽게 다듬어 발밑 자리(root)로 떼어 낸다. keep: 실제로 나아갈 비율"""
    h=m['h']; p=h[:,[0,2]]-h[0,[0,2]]; q=gauss(p,s); t=np.linspace(0,1,len(h))[:,None]; q=q-(q[:1]*(1-t)+(q[-1:]-p[-1:])*t); q[:,0]=t[:,0]*p[-1,0]; m['h']=h-np.stack([q[:,0],0*q[:,0],q[:,1]],1)
    if keep: m.setdefault('tk',{})['root']=q*keep
    return m
def minrots(a,b):
    a,b=nrm(a),nrm(b); c=np.cross(a,b); s=np.linalg.norm(c,axis=1); return Ro.from_rotvec(c/np.maximum(s,1e-9)[:,None]*np.arctan2(s,(a*b).sum(1))[:,None])
def legs(m,X,rise=0.,to=None):
    """골반을 rise 만큼 올리거나 내려도 발은 그 자리에: 허벅지와 정강이를 다시 굽힌다. to: 발목 자리를 바꿀 때"""
    R=dict(m['R']); P0=fk(X,R,m['h']); h=m['h']+np.stack([0*np.zeros(len(m['h'])),np.broadcast_to(rise,len(m['h'])),0*np.zeros(len(m['h']))],1); P=fk(X,R,h)
    for S in SIDE:
        U,L,F=S+'UpLeg',S+'Leg',S+'Foot'; a,k,e=P[U],P[L],P[F]; t=(to or P0)[F]; l1=np.linalg.norm(X[L]['p']-X[U]['p']); l2=np.linalg.norm(X[F]['p']-X[L]['p']); d=t-a; D=np.minimum(np.linalg.norm(d,axis=1),(l1+l2)*.9992); d=nrm(d); v=k-a; n=nrm(v-d*(v*d).sum(1)[:,None]); c=np.clip((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1); k2=a+d*(l1*c)[:,None]+n*(l1*np.sqrt(1-c*c))[:,None]; e2=a+d*D[:,None]; R[U]=minrots(k-a,k2-a)*R[U]; R[L]=minrots(e-k,e2-k2)*R[L]
    return dict(m,R=R,h=h)
def skin(path=GLB):
    """몸 모형의 점과 뼈 무게(망토와 머리카락은 뺀다). 바닥에 파묻히는지 재는 데 쓴다"""
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]; Y={5121:'<u1',5123:'<u2',5125:'<u4',5126:'<f4',5120:'<i1',5122:'<i2'}; Z={'VEC3':3,'VEC4':4}; out=[]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t=np.dtype(Y[a['componentType']]); c=Z[a['type']]; x=np.ndarray((a['count'],c),t,B,v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',0) or t.itemsize*c,t.itemsize)).astype(float); return x/np.iinfo(t).max if a.get('normalized') else x
    for d in j['nodes']:
        if 'mesh' in d and 'skin' in d and d['name'] not in('cape','hair'):
            nm=[j['nodes'][k]['name'] for k in j['skins'][d['skin']]['joints']]; ix=np.array([BONES.index(k) if k in BONES else -1 for k in nm])
            for p in j['meshes'][d['mesh']]['primitives']: a=p['attributes']; J=ix[acc(a['JOINTS_0']).astype(int)]; w=acc(a['WEIGHTS_0']); ok=((J>=0)|(w<1e-4)).all(1); out.append((acc(a['POSITION'])[ok],np.maximum(J,0)[ok],w[ok]))
    return [np.concatenate(k) for k in zip(*out)]
def lowest(m,X,soft=.045):
    """프레임마다 몸의 가장 낮은 곳. 헐렁한 바지는 soft 만큼 눌려도 괜찮다"""
    V,J,W=skin(); P=fk(X,m['R'],m['h']); M=np.stack([m['R'][b].as_matrix()[:,1] for b in BONES],1); Y=np.stack([P[b][:,1] for b in BONES],1); X0=np.stack([X[b]['p'] for b in BONES]); y=sum(W[:,i]*(Y[:,J[:,i]]+np.einsum('fvk,vk->fv',M[:,J[:,i]],V-X0[J[:,i]])) for i in range(4)); d=J[np.arange(len(J)),W.argmax(1)]; return (y+soft*np.isin(d,[BONES.index(s+b) for s in SIDE for b in('UpLeg','Leg')])).min(1)
def lie(m,X):
    """쓰러진 몸이 바닥에 파묻히지 않게 들어 올린다"""
    m=dict(m,h=m['h'].copy()); u=np.maximum(0,-lowest(m,X)); m['h'][:,1]+=np.maximum(u,gauss(u,2)); return m
def floor(m,X):
    """발바닥이 땅속으로 들어간 만큼 발목을 올린다"""
    P=fk(X,m['R'],m['h']); q=soles(X,m['R'],P); P={k:v.copy() for k,v in P.items()}
    for S in SIDE: u=np.maximum(0,-np.min([q[S+k][:,1] for k in SOLE],0)); P[S+'Foot'][:,1]+=np.maximum(u,gauss(u,1.5))
    return legs(m,X,0.,P)
TG=None
def build(zp=PACK):
    global TG
    X=TG=target(); C={}; gs='great sword '
    def G(n,a=0,b=None,ground='first'): c=packclip(n if n[:4] in('draw','two ') else gs+n,zp); m=retarget(c,X,ground,a,b); w=hands(c,slice(a,b)); m['tk']={} if w.min()>.98 else {'two':w}; return m
    f=lambda *k: [round(v/FPS,3) for v in k]
    # 칼을 든 채: 서 있기와 걸음
    C['guard']=loop(G('idle'),X); C['guard'].pop('speed'); C['look']=G('idle (4)')
    for k,n in dict(walk='walk',walkb='walk (2)',walkl='strafe',walkr='strafe (2)',run='run (2)',runb='run',runl='strafe (3)',runr='strafe (4)').items(): C[k]=loop(G(n,ground='loop'),X)
    # 평타 둘: 내려베기, 가로베기(웅크린 동작을 일으켜 세운다)
    C['a1']=dict(travel(G('slash'),0),hit=f(20),end=f(31)[0],fin=.10,fout=.24)
    m=G('slash (5)'); m=legs(m,X,.33); C['a2']=dict(travel(m,0),hit=f(14),end=f(27)[0],fin=.14,fout=.30)
    # 스킬: 힘껏 베기, 돌려 베기, 기합, 용기 폭발
    C['s1']=dict(travel(G('slash (3)'),0),hit=f(25),end=f(46)[0],fin=.10,fout=.28,rate=1.15)
    C['s2']=dict(travel(G('high spin attack',ground='loop'),.12),hit=f(12,21,33),end=f(44)[0],fin=.08,fout=.30,rate=1.15)
    C['s3']=dict(travel(G('power up'),0),hit=f(50),end=f(82)[0],fin=.12,fout=.30,rate=1.35)
    C['s4']=dict(travel(G('jump attack',ground='loop'),1.),hit=f(35),end=f(53)[0],fin=.08,fout=.30,rate=1.1)
    # 맞기, 쓰러지기, 뛰기
    C['hit']=dict(travel(G('impact (3)'),0),end=f(26)[0],fin=.05,fout=.25,rate=1.2); C['hit2']=dict(travel(G('impact (2)'),0),end=f(24)[0],fin=.06,fout=.25,rate=1.2)
    C['death']=dict(lie(G('two handed sword death'),X),fin=.10); C['death2']=dict(lie(G('two handed sword death (2)'),X),fin=.10)
    C['jump']=dict(G('jump (2)'),end=f(22)[0],fin=.06,fout=.18); C['jumpr']=dict(travel(G('jump',ground='loop'),0),end=f(18)[0],fin=.08,fout=.12)
    # 칼 뽑기: 등으로 손을 보내고(15장), 앞으로 휘둘러 겨눈다(24장)
    a,b=G('draw a great sword 1'),G('draw a great sword 2'); n=len(a['h'])-1; m=dict(R={k:Ro.concatenate([a['R'][k][:n],b['R'][k]]) for k in BONES},h=np.r_[a['h'][:n],b['h']+a['h'][-1]-b['h'][0]]); N=len(m['h']); t=np.arange(N); m['tk']=dict(two=np.r_[np.zeros(n),hands(packclip('draw a great sword 2',zp))],reach=ss(3,12,t)*(1-ss(n+1,n+6,t)),armed=ss(n-1,n+3,t)); C['draw']=dict(travel(m,0),end=f(N-6)[0],fin=.12,fout=.20,rate=1.25)
    # 칼을 등에 멘 걸음(고지전 병사의 다리에 맨손 팔)
    S=soldier(SOLDIER,'rlr')
    for k,n,e in(('swalk','walk',WALK),('srun','run',RUN),('swalkb','back',WALK)): C[k]=loop(retarget(S[n],X,edit=e),X); v=speed(retarget(S[n],X)); C[k]['speed']=[round(float(x),3) for x in v]
    C['sjump']=dict(retarget(packclip(gs+'jump (2)',zp),X,'first',edit=air()),end=f(22)[0],fin=.06,fout=.18); C['sjumpr']=dict(travel(retarget(packclip(gs+'jump',zp),X,'loop',edit=air((16,46),(-10,18),(50,70))),0),end=f(18)[0],fin=.08,fout=.12)
    for k in C:
        if k[:5]!='death': C[k]=floor(C[k],X)
    return C,X
SOLDIER='/mnt/project-files/Reload(run).fbx'
if __name__=='__main__':
    C,X=build(sys.argv[1] if len(sys.argv)>1 else PACK)
    for k,m in C.items(): print(f"{k:8s} {len(m['h']):4d}장 빠르기 {m.get('speed','')} {list(m.get('tk',{}))}")
    print('크기',pack(C,X))
