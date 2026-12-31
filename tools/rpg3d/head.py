"""머리: head-bald.png(앞·옆)에서 잰 점들로 직접 짠 얼굴 면. 좌표는 머리 그림 픽셀 (X 옆, y 세로, D 앞뒤). H2W 가 모형 좌표로 바꾼다.
세로 기둥(각도 th)과 가로줄로 짠 통에 눈구멍을 내고 눈꺼풀 고리를 채운다."""
import numpy as np
from body import PX,z
from kit import *
HK=3.1; D0=798.; YC=612.; YS=146.; CD=788.      # 그림 3.1픽셀 = 원화 1픽셀, 턱끝 612 ↔ 146, 머리 중심축 D=788
def H2W(p): p=np.asarray(p,float); return np.stack([p[...,0]/HK*PX,-(p[...,2]-D0)/HK*PX,z(YS-(YC-p[...,1])/HK)],-1)
def W2H(v): return np.stack([v[...,0]/PX*HK,YC-(YS-(990-v[...,2]/PX))*HK,D0-v[...,1]/PX*HK],-1)
I=np.interp
# 옆모습 가운데 선 (y → D). 코는 따로 더한다
PROF=np.array([(245,790),(250,828),(255,840),(265,862),(277,880),(297,905),(320,925),(350,941),(373,952),(388,960),(394,962),(400,961),(408,957.5),(420,957),(440,969.5),(460,982),(471,990),(478,995.5),(481,996.5),(486,995),(492,990),(499,980),(502,973.5),(506,970.8),(513,970),(518.5,972.5),(521.5,974),(526,971),(528.5,966),(530,962.5),(532,963.5),(535,965.5),(540,967),(546,964),(553,961.5),(560,960),(570,962),(583,965),(594,963.5),(601,959.5),(606,953),(609,945)],float)
BACK=np.array([(245,790),(250,740),(263,700),(287,665),(312,640),(342,624),(375,615.5),(400,614),(425,617),(450,626),(475,640),(497,654),(515,662),(535,667),(560,670),(600,670),(640,667),(680,656),(720,640),(770,628),(820,622)],float)
WID=np.array([(245,0),(250,42),(262,78),(280,100),(300,115),(320,125),(340,131),(360,133.5),(380,133),(400,130)],float)
EC=np.array([57.,420.,897.]); ER=35.
UP=np.array([(29,429),(33,422.5),(38,417),(45,413),(54,411),(64,410.5),(76,411),(89,414)],float); LO=np.array([(89,414),(83,421),(75,427),(66,430.5),(57,431.8),(47,431.5),(38,430.5),(29,429)],float)
# 얼굴 바탕면을 정하는 점 (X,y,D). 코·입술은 빼고
BASE=[(0,394,962),(0,404,957),(0,420,953),(0,440,948),(0,462,948),(0,485,955),(0,505,967),(0,520,968),(0,540,965),(0,560,960),(0,583,965),(0,601,959),(0,609,945),
 (22,373,947),(22,394,956),(20,408,948),(18,425,940),(24,445,934),(30,465,938),(34,485,944),(36,503,950),(30,520,957),(30,540,957),(30,560,955),(30,583,957),(33,601,951),(34,609,941),
 (40,390,951),(40,404,943),(40,445,929),(48,465,932),(52,485,933),(55,503,932),(56,521,926),(55,540,933),(54,560,934),(52,580,928),(47,597,900),
 (57,373,936),(57,389,945),(60,402,937),(60,440,927),(66,460,927),(70,480,922),(74,500,914),(75,520,907),(75,540,904),(72,560,890),(41,603,920),(59,588,880),(72,578,860),(82,568,840),
 (84,366,908),(86,382,914),(88,397,906),(92,414,897),(88,432,905),(88,450,910),(90,470,902),(93,490,888),(94,510,874),(93,530,862),(89,548,850),
 (106,370,876),(108,386,868),(108,404,868),(107,424,872),(106,445,876),(106,465,868),(107,485,853),(107,505,842),(103,530,827),(96,553,812),
 (119,412,836),(118,435,842),(116,460,843),(114,485,832),(111,505,818),(107,528,806),
 (128,412,794),(124,435,797),(118,460,797),(114,485,797),(110,508,796),
 (120,440,730),(108,480,722),(100,512,724),(84,440,655),(75,480,668),(72,512,684),(42,440,628),(38,480,648),(36,512,664),(0,440,622),(0,480,643),(0,512,661)]
def tps(P,v,q,k=1e-3):
    from scipy.spatial.distance import cdist
    f=lambda d: np.where(d>0,d*d*np.log(np.maximum(d,1e-9)),0); n=len(P); A=np.zeros((n+3,n+3)); A[:n,:n]=f(cdist(P,P))+np.eye(n)*k; A[:n,n]=1; A[:n,n+1:]=P; A[n,:n]=1; A[n+1:,:n]=P.T; c=np.linalg.solve(A,np.r_[v,[0,0,0]])
    return f(cdist(q,P))@c[:n]+c[n]+q@c[n+1:]
R0=150.
class Face:
    def __init__(s):
        a=np.radians(np.r_[62:181:9.]); C=[]
        for y in (376,388,398):
            r=s.cap(a,np.full_like(a,y)); C+=[(r_*np.sin(t),y,CD+r_*np.cos(t)) for r_,t in zip(r,a)]
        B=np.r_[np.array(BASE,float),np.array(C)]; th=np.arctan2(B[:,0],B[:,2]-CD); r=np.hypot(B[:,0],B[:,2]-CD); m=th>1e-6; m2=m&(th<np.pi-1e-6)
        P=np.c_[th,B[:,1]]; P=np.r_[P,np.c_[-th[m2],B[m2,1]]]; v=np.r_[r,r[m2]]; b=P[:,0]>2.2; c=P[:,0]<-2.2; P=np.r_[P,P[b]-[2*np.pi,0],P[c]+[2*np.pi,0]]; v=np.r_[v,v[b],v[c]]; s.P=P*[R0,1]; s.v=v
    def cap(s,th,y):
        """이마 위 머리통: 앞모습 폭과 옆모습 앞뒤로 만든 타원"""
        W=I(y,WID[:,0],WID[:,1]); f=I(y,PROF[:,0],PROF[:,1]); b=I(y,BACK[:,0],BACK[:,1]); c=(f+b)/2; h=np.maximum((f-b)/2,1e-3); W=np.maximum(W,1e-3); n=2.25; e=c-CD    # 축에서 th 방향으로 쏜 빛과 타원의 만남
        sx,cd=np.sin(th),np.cos(th); lo=np.zeros_like(th); hi=np.full_like(th,400.)
        for _ in range(30):
            m=(lo+hi)/2; g=np.abs(m*sx/W)**n+np.abs((m*cd-e)/h)**n; lo=np.where(g<1,m,lo); hi=np.where(g<1,hi,m)
        return (lo+hi)/2
    def r(s,th,y):
        th=np.asarray(th,float); y=np.asarray(y,float); sh=np.broadcast(th,y).shape; th,y=[np.broadcast_to(a,sh).ravel() for a in(th,y)]; low=tps(s.P,s.v,np.c_[th*R0,y]); k=ss(366,398,y); up=s.cap(th,np.minimum(y,400)); return (up*(1-k)+low*k).reshape(sh)
    NX=[0,5,9,13,17,21,25,29,32,36]
    NT={420:[957,955.5,951,944.5,941,0,0,0,0,0],440:[969.5,968,963,953,943,936.5,0,0,0,0],460:[982,980.5,975,964,951,943,939,0,0,0],470:[989,987.5,982,971,957.5,949,944,941,0,0],478:[995.5,994,988,977,966,958.5,953,946,0,0],484:[996,994.5,989.5,980,971.5,967.5,964,955.5,947,0],490:[991.5,990,985.5,978,971.5,969,965.5,957,947.5,0],495:[985,984,980.5,975,970,967,961.5,951.5,947,0],499:[980,979,975.5,970.5,965.5,960.5,954,948.5,0,0],503:[973,972,970,966,960.5,955,951,0,0,0]}
    def nose(s,X,y,base):
        """코: 표에 적은 앞뒤 자리까지 바탕면 위로 더할 높이. 0 은 바탕면 그대로"""
        x=np.abs(X); ys=sorted(s.NT); T=np.array([s.NT[k] for k in ys],float); th=np.arctan2(np.array(s.NX,float)[None],np.array([I(k,PROF[:,0],PROF[:,1]) for k in ys])[:,None]-CD-6)
        if not hasattr(s,'NH'):
            from scipy.interpolate import RectBivariateSpline
            bx=np.array([[s.at(xx,k) for xx in s.NX] for k in ys]); H=np.where(T>0,np.maximum(T-bx,0),0); yy=np.r_[405,412,ys,508,512]; HH=np.r_[np.zeros((1,10)),H[:1]*.25,H,H[-1:]*.12,np.zeros((1,10))]; s.NH=RectBivariateSpline(yy,s.NX,HH,kx=2,ky=2,s=6)
        h=s.NH(np.clip(y,405,512).ravel(),np.clip(x,0,36).ravel(),grid=False).reshape(np.shape(x)); return np.maximum(h,0)*(x<36)*(ss(405,410,y)*(1-ss(508,512,y)))
    def at(s,X,y):
        """바탕면에서 옆 X, 높이 y 인 곳의 D"""
        th=np.arctan2(X,155.)
        for _ in range(8): th=np.arcsin(np.clip(X/float(s.r(th,float(y))),-1,1))
        return CD+float(s.r(th,float(y)))*np.cos(th)
    def lips(s,X,y):
        """입술: 가운데 옆선에서 바탕을 뺀 높낮이를 입꼬리로 갈수록 줄인다"""
        x=np.abs(X); c=np.clip(x/55,0,1); my=I(c,[0,.5,.8,.94,1],[529.7,529,527,523.5,520.5])-529.7; yy=y-my; yy=529.7+(yy-529.7)/(1-.35*c**2); h=I(yy,PROF[:,0],PROF[:,1])-I(yy,[505,520,540,560],[971,969,965.5,960]); return h*(1-c**2.2)*(ss(506,514,yy)*(1-ss(552,560,yy)))
    def pos(s,th,y):
        """(각도, 높이) → (X,y,D)"""
        r=s.r(th,y); X=r*np.sin(th); D=CD+r*np.cos(th); yb=np.broadcast_to(y,X.shape).astype(float); k=(np.cos(th)>.5); D=D+np.where(k,s.nose(X,yb,D)+s.lips(X,yb),0); return np.stack([X,np.broadcast_to(y,X.shape),D],-1)
# 턱 모서리 선: 각도 → y (귀 뒤로는 목덜미로 이어진다)
JAW=np.radians([0,9,12.5,17.3,22.8,32.7,45,57.6,69,76,83,92,110,140,180]); JY=np.array([609.5,609.3,608.5,603,597,588,578,568,559,551,535,518,512,512,512.])
def build():
    f=Face(); TH=np.r_[np.arctan([0,.036,.08,.13,.185,.245,.31,.38,.455,.535,.625,.735]),np.radians([43,50,57,64.5,72,80,90,103,120,140,160,180])]; nc=len(TH); t=np.r_[-TH[::-1][:-1],TH]; N=len(t); mid=nc-1
    # 위쪽 줄: 정수리 → 눈썹 → 눈 → 코 → 입 → 턱선
    Y0=[246.5,250,257,268,284,304,326,348,368,383,392]; Y1=[400,409,418,427,436,446]; Y2=[457,467,475,481,486,491,496,500.5,505,512,518,522,526,529.5,533,539,546,554,564,575,587,598]
    jaw=lambda th: I(np.abs(th),JAW,JY); rows=[]; tag=[]
    for y in Y0+Y1+Y2:
        # 아래로 갈수록 가로줄이 턱선을 따라 기운다
        k=ss(440,609,y); yy=y+(jaw(t)-609)*np.clip((y-446)/(609-446),0,1)**1.25; rows.append(f.pos(t,yy)); tag.append(y)
    rows.append(f.pos(t,jaw(t))); tag.append(609)
    A=np.array(rows); nA=len(A)
    # 턱 밑과 목
    W=lambda y: I(y,[560,600,650,680,700,720,745,770,800,822],[99,98,98,99,104,122,160,196,222,232]); Fd=lambda y: I(y,[600,622,641,663,686,705,730,760,790,822],[887,885,884,881,873,871,879,905,930,948]); Bd=lambda y: I(y,BACK[:,0],BACK[:,1])
    def neck(th,y,n=2.15):
        w,fr,b=W(y),Fd(y),Bd(y); c=(fr+b)/2; h=(fr-b)/2; s_,c_=np.sin(th),np.cos(th); q=(np.abs(s_/w)**n+np.abs(c_/h)**n)**(-1/n); return np.stack(np.broadcast_arrays(q*s_,y,c+q*c_),-1)
    e=A[-1]; jy=jaw(t); low=[]; 
    for m,k in ((.30,.42),(.72,.86)):       # 턱 밑 면
        y=jy+I(m,[0,1],[0,1])*(I(np.abs(np.degrees(t)),[0,40,76,95],[13,20,34,14])); nk=neck(t,np.maximum(y,560)); q=e*(1-k)+nk*k; q[:,1]=e[:,1]*(1-m)+y*m if False else jy+(I(np.abs(np.degrees(t)),[0,40,76,95],[2.5,8,16,8]) if m<.5 else I(np.abs(np.degrees(t)),[0,40,76,95],[8,18,32,20])); low.append(q)
    for j,y in enumerate((626,645,663,682,700,718,738,760,785,812)):
        s_=ss(626,700,y); yy=np.maximum(y+(jy-609)*(1-s_)*.72,jy+12); p=neck(t,yy); low.append(p)
    V=np.concatenate([A,np.array(low)]); M=len(V); Vg=V.reshape(-1,3); F=grid(N-1,M-1); tagr=np.array(tag+[700]*(M-nA))
    # 눈구멍: 칸 묶음을 비우고 고리로 채운다
    ja,jb=tag.index(400),tag.index(446); cols=[(mid+2,mid+12),(mid-12,mid-2)]; hole=set(); extra=[]; EF=[]; o=len(Vg); EU=[]
    for sgn,(ca,cb) in zip((1,-1),cols):
        for j in range(ja,jb):
            for i in range(ca,cb): hole.add((j,i))
        ring=[(ja,i) for i in range(ca,cb)]+[(j,cb) for j in range(ja,jb)]+[(jb,i) for i in range(cb,ca,-1)]+[(j,ca) for j in range(jb,ja,-1)]      # 위(왼→오), 오른, 아래, 왼
        ids=[j*N+i for j,i in ring]; B=Vg[ids]; n=len(ids)
        # 눈꺼풀 가장자리 점: 안쪽 구석과 바깥 구석을 옆변 가운데에 맞춘다
        up=UP.copy(); lo=LO[::-1].copy()                   # 둘 다 안쪽 → 바깥쪽
        cx=np.abs(B[:,0]); per=cb-ca; side=jb-ja; h2=side//2
        inner0=(2*per+side+side-h2)%n if sgn>0 else (per+h2)      # 안쪽 변의 가운데 번호
        outer0=(per+h2) if sgn>0 else (2*per+side+side-h2)%n
        def seq(a,b): 
            r=[a]; 
            while r[-1]!=b: r.append((r[-1]+1)%n)
            return r
        s1=seq(inner0,outer0); s2=seq(outer0,inner0); top1=B[s1[len(s1)//2],1]<EC[1]; E=np.zeros((n,2))
        c1=arcn(up if top1 else lo,len(s1)); c2=arcn((lo if top1 else up)[::-1],len(s2)); E[s1]=c1; E[s2]=c2
        X2=np.c_[np.abs(B[:,0]),B[:,1]]; prev=ids
        def lid(P,o_):
            th=np.arctan2(P[:,0],150.); 
            for _ in range(6): r=f.r(th,P[:,1]); th=np.arcsin(np.clip(P[:,0]/r,-1,1))
            r=f.r(th,P[:,1]); base=CD+r*np.cos(th)+f.nose(P[:,0],P[:,1],0); d2=(ER+o_)**2-((P-EC[:2])**2).sum(1); ball=np.where(d2>0,EC[2]+np.sqrt(np.maximum(d2,0)),0); k=5.; m=np.maximum(base,ball); return np.where(np.abs(base-ball)<k,m+(k-np.abs(base-ball))**2/(4*k),m),ball
        for t_ in (.30,.55,.75,.90,1.0):
            P=X2*(1-t_)+E*t_; D,ball=lid(P,2.2); 
            if t_==1.0: D=np.maximum(ball,EC[2]+6)
            q=np.c_[P[:,0]*sgn,P[:,1],D]; cur=list(range(o,o+n)); extra.append(q); o+=n
            for i in range(n): EF.append([prev[i],prev[(i+1)%n],cur[(i+1)%n],cur[i]])
            prev=cur
        # 눈꺼풀 두께: 눈알 쪽으로 살짝 들어간 고리
        cE=E.mean(0); P=E+(E-cE)*.03; D,ball=lid(P,-1.5); q=np.c_[P[:,0]*sgn,P[:,1],np.maximum(ball,EC[2]+2)-2]; cur=list(range(o,o+n)); extra.append(q); o+=n
        for i in range(n): EF.append([prev[i],prev[(i+1)%n],cur[(i+1)%n],cur[i]])
    F=[q for q in F if (q[0]//N,q[0]%N) not in hole]; Vall=np.concatenate([Vg]+extra)
    return dict(V=Vall,F=F+EF,N=N,M=M,t=t,face=f,nA=nA,tag=tag)
def arcn(P,n):
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s=np.linspace(0,d[-1],n); return np.stack([np.interp(s,d,P[:,i]) for i in range(P.shape[1])],1)
if __name__=='__main__':
    import view,bpy
    h=build(); print(len(h['V']),len(h['F'])); view.reset(); W=H2W(h['V']); view.obj('head',W,[q[::-1] for q in h['F']],col=(.86,.6,.45,1))
    for s in (1,-1):
        c=H2W(EC*[s,1,1]); bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=ER/HK*PX,location=c.tolist()); bpy.context.object.color=(.95,.92,.85,1); bpy.ops.object.shade_smooth()
    c=H2W(np.array([0,500,790.])); hh=640/HK*PX; view.shots('/tmp/work/face.png',[(0,0,c,hh),(-90,0,c,hh),(180,0,c,hh),(-38,4,c,hh)],res=(560,640))
    c=H2W(np.array([0,480,900.])); hh=300/HK*PX; view.shots('/tmp/work/face2.png',[(0,0,c,hh),(-90,0,c,hh),(-35,0,c,hh)],res=(720,720))
