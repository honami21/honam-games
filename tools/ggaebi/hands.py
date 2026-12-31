# 깨비샘 손: 모든 동작의 손을 다섯 손가락(손가락 넷 + 엄지) 그림으로 통일한다. 몸과 팔은 그대로 두고 손목 아래만 바꿔 끼운다.
# 늘어뜨린 손은 원본 옆모습의 손이고, 나머지 다섯 가지는 밑그림(이 파일이 그린다)을 ChatGPT 가 다시 그린 raw/hands.png 에서 오려 쓴다.
# 밑그림 만들기: python3 hands.py guide폴더 guide/hands.png       바꿔 끼우기는 build.py, build_run.py 가 부른다
import sys,os,math
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd, optimize as op
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G
from run_guide import SKIN,OUT
S=.70; CW,CH=448,512
# ---- 밑그림: 여섯 손을 3칸x2줄(한 칸 512)에 크게. 원본 1px = 4.5px ----
Q=4.5; SS=3; C=512; LINE=(92,38,16)
CELL={'relaxed':((0,0),(57,42.7),3.4),'fist':((1,0),(46,60),90),'palm':((2,0),(46,60),90),'open':((0,1),(60,90),180),'think':((1,1),(62,88),180),'floor':((2,1),(38,50),8.5)}      # 칸, 손목 자리(원본 px), 팔뚝 방향(0 아래, 90 오른쪽, 180 위)
class Pen:
    def __init__(s): s.im=Image.new('RGBA',(C*SS,C*SS),(0,0,0,0)); s.d=ImageDraw.Draw(s.im)
    def cap(s,pts,rs,ol=5.6):
        for k,c in ((ol,OUT),(0,SKIN)) if ol else ((0,SKIN),):
            for (a,b),(ra,rb) in zip(zip(pts,pts[1:]),zip(rs,rs[1:])):
                for i in range(41): t=i/40; x=a[0]+(b[0]-a[0])*t; y=a[1]+(b[1]-a[1])*t; r=ra+(rb-ra)*t+k; s.d.ellipse([(x-r)*Q*SS,(y-r)*Q*SS,(x+r)*Q*SS,(y+r)*Q*SS],fill=c)
    def line(s,pts,w=3.6):
        q=[(x*Q*SS,y*Q*SS) for x,y in pts]; r=w*Q*SS/2; s.d.line(q,fill=LINE,width=round(2*r),joint='curve')
        for x,y in (q[0],q[-1]): s.d.ellipse([x-r,y-r,x+r,y+r],fill=LINE)
def axes(o,deg):
    """손 좌표(u 손끝 쪽, v 엄지 쪽) → 칸 좌표"""
    a=math.radians(deg); return lambda u,v:(o[0]+u*math.sin(a)+v*math.cos(a),o[1]+u*math.cos(a)-v*math.sin(a))
def draw(kind):
    f=Pen(); _,o,deg=CELL[kind]; T=axes(o,deg)
    if kind=='floor':                             # 바닥을 짚은 손: 팔은 위에서 내려오고 손은 오른쪽 바깥으로
        P=lambda x,y:(o[0]+x,o[1]+y); f.cap([P(-13,-80),P(-6,-40),P(0,0)],[22.5,20.5,18])
        for a,b,r in ((P(16,8),P(50,6),7.4),(P(16,14),P(53,17.5),7.6),(P(14,18),P(48,28.5),7.6),(P(8,20),P(36,37.5),7.4)): f.cap([a,b],[r+1,r])
        f.cap([P(-6,18),P(-9,37)],[9,7.8]); f.cap([P(0,8),P(14,15)],[19,16],0); f.cap([P(-3,-20),P(0,0),P(3,12)],[19,18,17],0); return f.im.resize((C,C),Image.LANCZOS)
    f.cap([T(-80,0),T(-40,0),T(0,0)],[22.5,20.5,18])
    if kind=='fist':                              # 손등 쪽에서 본 주먹: 손가락 네 마디가 끝에 나란히, 엄지는 위에
        f.cap([T(14,0),T(26,0)],[23,24])
        for u,v,r in ((38,17.5,8.6),(41.5,5.8,8.8),(41,-6,8.6),(37,-17,8.2)): f.cap([T(24,v),T(u,v)],[r,r])
        f.cap([T(-6,0),T(10,0),T(24,0)],[18,22,24.5],0)
        for v,a,b in ((11.6,34,50.5),(-.1,35,51.5),(-11.6,33,49.5)): f.line([T(a,v),T(b,v*1.02)])
        f.cap([T(10,20),T(22,26.5),T(36,27)],[8,8.4,7.6]); f.cap([T(4,12),T(12,17),T(17,21)],[10,9.5,8.4],0)
    if kind=='palm':                              # 손바닥 쪽에서 본 주먹: 말아 쥔 손가락 넷과 그 위를 감싼 엄지
        f.cap([T(14,0),T(26,0)],[23,23])
        for u,v,r in ((41,18.6,6.4),(45,6.8,6.8),(44.5,-5.4,6.8),(40.5,-17,6.6)): f.cap([T(28,v),T(u,v)],[r,r],4.6)
        f.cap([T(-6,0),T(10,0),T(16,-1)],[18,22,21.4],0); f.cap([T(10,17),T(22,19),T(29,8)],[8,8,7.4],4.6); f.cap([T(3,10),T(8,14),T(13,16.4)],[10,9.6,8.2],0)
    if kind=='open':                              # 펼친 손바닥
        R=lambda a,l:(24+l*math.cos(math.radians(a)),l*math.sin(math.radians(a))); f.cap([T(16,0),T(26,0)],[20,21.5])
        for a,l in ((-37,39),(-13,44),(11,44),(34,41)): f.cap([T(*R(a,14)),T(*R(a,l))],[7.6,7.2])
        f.cap([T(*R(88,10)),T(*R(76,38))],[8.6,7.8]); f.cap([T(-6,0),T(10,0),T(26,0)],[18,20,21.5],0)
    if kind=='think':                             # 턱을 받치는 손: 엄지와 검지로 V, 나머지 셋은 말아 쥠
        f.cap([T(14,0),T(26,-3)],[22.5,22])
        for u,v,r in ((40,-1.5,8.2),(38,-13,8),(32,-22.5,7.4)): f.cap([T(24,v*.8),T(u,v)],[r,r])
        f.cap([T(24,12),T(56,9)],[8,7.2]); f.cap([T(12,18),T(32,33)],[8.6,7.6]); f.cap([T(-6,0),T(10,0),T(24,-2)],[18,21.5,21.5],0); f.cap([T(12,8),T(24,10)],[12,8],0); f.cap([T(10,12),T(15,18)],[11,8.4],0)
        for (a,b),(c,d) in (((33,4),(46,4.2)),((32,-7.4),(46,-7.8)),((28,-17.5),(40,-19.6))): f.line([T(a,b),T(c,d)])
    return f.im.resize((C,C),Image.LANCZOS)
def un(a): al=a[...,3:]; return Image.fromarray((np.clip(np.concatenate([np.where(al>1e-4,a[...,:3]/np.maximum(al,1e-4),0),al],-1),0,1)*255+.5).astype('uint8'))
def original(d):
    """원본 옆모습에서 오려 낸 늘어뜨린 손(오른손 손등, 5배)"""
    q=5; b=(130,420,270,560); a=np.asarray(Image.open(d+'/side.png').convert('RGB').crop(b).resize((140*q,140*q),Image.LANCZOS)).astype(np.float32); r,g,k=a[...,0],a[...,1],a[...,2]
    lab,_=nd.label((r>190)&(g>110)&(k>70)&(r-k>40)&~((g-k)>110)); m=lab==lab[(485-b[1])*q,(195-b[0])*q]; f=nd.binary_closing(np.pad(m,60),nd.generate_binary_structure(2,1),iterations=14)[60:-60,60:-60]|m      # 손가락 사이 금도 손 안쪽
    e=nd.distance_transform_edt(~f); al=np.clip((5.2*q-e)/q+.5,0,1); w=np.clip((a.mean(-1)-55)/40,0,1)*(e>0); w=np.where(nd.binary_dilation(m,iterations=5),0,w)[...,None]; a=a*(1-w)+np.array([26,14,8],np.float32)*w      # 테두리에 묻은 반바지 색을 뺀다
    return dict(im=np.concatenate([a/255*al[...,None],al[...,None]],-1).astype(np.float32),o=(313.,213.),ax=3.4,q=q)
def guide(d):
    o=Image.new('RGB',(3*C,2*C),(0,255,0))
    for k,((x,y),p,_) in CELL.items():
        if k=='relaxed': h=original(d); im=un(h['im']); z=Q/h['q']; im=im.resize((round(im.width*z),round(im.height*z)),Image.LANCZOS); c=Image.new('RGBA',(C,C),(0,0,0,0)); c.alpha_composite(im.crop((0,0,min(im.width,C),min(im.height,C))),(max(0,round(p[0]*Q-h['o'][0]*z)),0))
        else: c=draw(k)
        o.paste(c,(x*C,y*C),c)
    return o
# ---- 바꿔 끼우기 ----
def pm(im): a=np.asarray(im.convert('RGBA')).astype(np.float32)/255; a[...,:3]*=a[...,3:]; return a
def tune(h):
    """팔뚝의 가운데 선과 가장 잘록한 곳(손목)을 재서 원점과 방향을 고친다"""
    v=np.arange(-34,34.1,.25); U=np.arange(-26,4.1,1.); m=[]; w=[]
    for u in U:
        z=sample(h,np.full_like(v,u),v,False,1.); s=(z[...,3]>.9)&(z[...,0]>.62); a=b=len(v)//2
        while a>0 and s[a-1]: a-=1
        while b<len(v)-1 and s[b+1]: b+=1
        m.append((v[a]+v[b])/2); w.append(v[b]-v[a])
    m,w=np.array(m),nd.uniform_filter1d(np.array(w),3); k=(U>=-20)&(U<=-6); t,c=np.polyfit(U[k],m[k],1); j=int(np.argmin(np.where(U>-9,w,99))); u0=U[j]; r=math.radians(h['ax']); v0=t*u0+c
    h['o']=(h['o'][0]+(u0*math.sin(r)+v0*math.cos(r))*h['q'],h['o'][1]+(u0*math.cos(r)-v0*math.sin(r))*h['q']); h['ax']+=math.degrees(math.atan(t)); h['wrist']=float(w[j]); h.pop('blur',None); return h
def disk(r): n=int(math.ceil(r)); y,x=np.mgrid[-n:n+1,-n:n+1]; return np.hypot(x,y)<=r
def bold(a,inn=.55,out=1.0):
    """선을 몸의 테두리만큼 굵게: 안쪽으로 inn, 바깥으로 out(원본 px)"""
    lab,n=nd.label(a[...,3]>.3); a=a*nd.binary_dilation(lab==1+int(np.argmax(np.bincount(lab.ravel())[1:])),iterations=3)[...,None]; al=a[...,3]; c=np.where(al[...,None]>.02,a[...,:3]/np.maximum(al[...,None],.02),1.); j=nd.distance_transform_edt(al<.9,return_indices=True)[1]; c=c[j[0],j[1]]; c=np.stack([nd.grey_erosion(c[...,k],footprint=disk(inn*Q)) for k in range(3)],-1); al=nd.grey_dilation(al,footprint=disk(out*Q)); return np.concatenate([c*al[...,None],al[...,None]],-1).astype(np.float32)
def load(d,raw):
    """손 그림 여섯 개. raw/hands.png 가 없으면 밑그림을 그대로 쓴다(시험용)"""
    from key import key
    from build_run import palette,tone
    f=raw+'/hands.png'; im=Image.open(f) if os.path.exists(f) else guide(d); im=im.convert('RGB'); im=im.resize((3*C,2*C),Image.LANCZOS) if im.size!=(3*C,2*C) else im; im=key(im)[0]; z=np.asarray(im).reshape(-1,4).astype(float); z=z[z[:,3]>250][:,:3]; skin=np.median(z[np.abs(z-(254,195,150)).max(1)<30],0); want=palette([Image.open(d+'/side.png').convert('RGBA')],340)[0]; im=tone(im,[skin],[want])
    return {k:tune(dict(im=bold(pm(im.crop((x*C,y*C,x*C+C,y*C+C)))),o=(p[0]*Q,p[1]*Q),ax=ax,q=Q)) for k,((x,y),p,ax) in CELL.items()}
WRIST=34.6      # 그림 속 팔목의 살 폭(원본 px). 손 크기는 팔목이 이만하게 맞춘다
def kinds(tag,i):
    """어느 팔에 어떤 손을 끼울지: [(팔, 손, 뒤집기)]. 옆모습 near/far, 앞모습 L/R(그림의 왼쪽/오른쪽)"""
    n=tag.split('-')[0]
    if n=='walk': return [('far','relaxed',0),('near','relaxed',0)]
    if n in ('run','jump','swing'): return [('far','palm',0),('near','fist',0)]
    if tag=='hurt': return [('far','relaxed',0),('near','relaxed',0)] if i<4 else [('near','relaxed',0)] if i==7 else []
    if tag=='front-walk': return [('L','relaxed',0),('R','relaxed',1)]
    if tag=='front-run': return [('L','fist',0),('R','fist',1)]
    if tag=='hello': return [('L','relaxed',0),('R','open',0)]
    if tag=='think': return [('L','fist',0),('R','fist',1)] if i<2 else [('L','relaxed',0),('R','think' if i<4 else 'relaxed',1)]
    if tag=='win': return [('L','fist',0),('R','fist',1)] if i<2 else [('L','palm',1),('R','palm',0)]
    if tag=='lose': return [('L','relaxed',0),('R','relaxed',1)] if i<4 else [('L','floor',1),('R','floor',0)]
    return []
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def sample(h,u,v,mir,b):
    """손 그림에서 손 좌표(원본 px) 자리의 색. b: 줄일 때 뭉개는 정도"""
    z=h.setdefault('blur',{}); b=round(b,2)
    if b not in z: z[b]=np.stack([nd.gaussian_filter(h['im'][...,i],b) for i in range(4)],-1)
    r=math.radians(h['ax']); w=-v if mir else v; c=[h['o'][1]+(u*math.cos(r)-w*math.sin(r))*h['q'],h['o'][0]+(u*math.sin(r)+w*math.cos(r))*h['q']]; return np.stack([nd.map_coordinates(z[b][...,i],c,order=1,mode='constant') for i in range(4)],-1)
def local(W,g,sc,n=1,S=S,size=(CH,CW)):
    Y,X=np.mgrid[0:size[0]*n,0:size[1]*n].astype(np.float32); x=((X+.5)/n-.5-W[0])/S/sc; y=((Y+.5)/n-.5-W[1])/S/sc; r=math.radians(g); return x*math.sin(r)+y*math.cos(r),x*math.cos(r)-y*math.sin(r)
FADE=(-23,-13)
def edges(f,us):
    """팔뚝 살의 양쪽 끝 v. f(u,v) → RGBA. 가운데에서 바깥으로 테두리를 만날 때까지"""
    v=np.arange(-34,34.1,.25); o=[]
    for u in us:
        z=f(np.full_like(v,u),v); s=(z[...,3]>.9)&(z[...,0]>.62*z[...,3]); a=b=len(v)//2
        while a>0 and s[a-1]: a-=1
        while b<len(v)-1 and s[b+1]: b+=1
        o.append((v[a],v[b]) if s[len(v)//2] and v[a]>-33 and v[b]<33 else (np.nan,np.nan))
    return np.array(o)
def taper(A,h,W,g,sc,mir,vis):
    """새 손의 팔뚝 양쪽 테두리가 그림 속 팔뚝과 어긋난 만큼(손 쪽으로 가면서 0 이 된다)"""
    r=math.radians(g); us=np.arange(-27,-14.9,1.5); at=lambda u,v:(W[1]+(u*math.cos(r)-v*math.sin(r))*S,W[0]+(u*math.sin(r)+v*math.cos(r))*S)
    E=edges(lambda u,v:np.stack([nd.map_coordinates(q,at(u,v),order=1) for q in A],-1),us); H=edges(lambda u,v:sample(h,u/sc,v/sc,mir,1.5),us)
    if vis is not None:                          # 몸에 가려 잘린 쪽은 팔의 진짜 가장자리가 아니다
        for k,s in ((0,-3),(1,3)): E[nd.map_coordinates(vis,at(us,np.nan_to_num(E[:,k])+s),order=1)<.6,k]=np.nan
    D=np.where(np.abs(E-H)<9,E-H,np.nan); d=[float(np.nanmedian(D[:,k])) if np.isfinite(D[:,k]).sum()>2 else None for k in (0,1)]; d=[x if x is not None else (d[1-k] or 0.) for k,x in enumerate(d)]; return float(np.nanmean(H[:,0]))*1.,float(np.nanmean(H[:,1])),*d
def place(h,W,g,sc,mir,tp=None,S=S,size=(CH,CW)):
    """손 그림을 공통 칸의 손목 자리 W, 방향 g(0 아래, 90 오른쪽)로. 팔뚝 쪽은 FADE 구간에서 스며든다 → (손, 스며들기 전의 알파)"""
    u,v=local(W,g,1.,2,S,size)
    if tp: v=v-(tp[2]+(tp[3]-tp[2])*np.clip((v-tp[0]-tp[2])/(tp[1]+tp[3]-tp[0]-tp[2]),0,1))*(1-smooth(-12,8,u))
    o=sample(h,np.maximum(u/sc,-22),v/sc,mir,h['q']/S/2/sc*.45); half=lambda z:z.reshape(size[0],2,size[1],2,-1).mean((1,3)).astype(np.float32); n=half(o[...,3:])[...,0]; return half(o*smooth(*FADE,u)[...,None]),n
SK,DK=np.array([254,195,150,255],np.float32)/255,np.array([26,14,8,255],np.float32)/255
BACK=17         # 주먹 가운데에서 손목까지
def where(A,W0,g0,vis,rng=8):
    """그려져 있던 주먹(밑그림에서는 반지름 22 의 동그라미)이 밑그림보다 얼마나 옮겨 그려졌는지"""
    t=np.radians(np.arange(0,360,10)); R,T=[],[]; g=math.radians(g0); F=(W0[0]+BACK*S*math.sin(g),W0[1]+BACK*S*math.cos(g))
    for r in (4,9,14,18): R+=[(r*math.sin(q),r*math.cos(q),0) for q in t]
    for r in (23.8,25.6): R+=[(r*math.sin(g+q),r*math.cos(g+q),1) for q in t if abs(math.atan2(math.sin(q),math.cos(q)))<2.2]
    R=np.array(R); C=np.where(R[:,2:]>0,DK,SK); w=np.where(R[:,2]>0,1.6,1.)
    def f(dx,dy):
        x,y=F[0]+dx+R[:,0]*S,F[1]+dy+R[:,1]*S; k=w if vis is None else w*(.12+.88*nd.map_coordinates(vis,[y,x],order=1)); return float((np.minimum(np.abs(np.stack([nd.map_coordinates(q,[y,x],order=1) for q in A],-1)-C).mean(-1),.22)*k).sum()/max(k.sum(),1e-3))+.002*math.hypot(dx,dy),k.sum()/w.sum()
    b=min(((f(x,y)[0],x,y) for x in range(-rng,rng+1) for y in range(-rng,rng+1))); return b[1],b[2],f(b[1],b[2])[1]
def fit(a,h,W0,g0,mir,sc,vis=None):
    """그림 속 팔에 손 그림을 맞춘다: 주먹이 있던 자리를 찾고, 팔뚝 테두리에 맞게 옆으로 밀고 돌린다 → 손목 자리, 방향, 기록"""
    A=[nd.gaussian_filter(a[...,c],.6) for c in range(4)]; dx,dy,see=where(A,W0,g0,vis); 
    if see<.25: dx=dy=0
    W=(W0[0]+dx,W0[1]+dy); u,v=np.mgrid[-38:-9.9:1.5,-34:34.1:1.5]; z=sample(h,u,v,mir,3.); m=z[...,3]>.97; u,v,z=u[m]*sc*S,v[m]*sc*S,z[m]
    def f(p,full=False):
        r=math.radians(g0+p[2]); x=u*math.sin(r)+v*math.cos(r)+W[0]+p[0]; y=u*math.cos(r)-v*math.sin(r)+W[1]+p[1]; e=np.abs(np.stack([nd.map_coordinates(q,[y,x],order=1) for q in A],-1)-z).mean(-1); w=np.ones(len(x)) if vis is None else nd.map_coordinates(vis,[y,x],order=1); e=float((e*w).sum()/max(1.,w.sum())); along=p[0]*math.sin(r)+p[1]*math.cos(r); side=p[0]*math.cos(r)-p[1]*math.sin(r); return (e,w.mean()) if full else e+.006*abs(along)+.001*abs(side)+.0006*abs(p[2])
    t=np.arange(-5,5.1,1.25); g=math.radians(g0); b=min(((f((x*math.cos(g),-x*math.sin(g),d)),(x*math.cos(g),-x*math.sin(g),d)) for x in t for d in (-10,-5,0,5,10)),key=lambda q:q[0])[1]
    r=op.minimize(f,b,method='Nelder-Mead',options=dict(initial_simplex=[b,(b[0]+1.5,b[1],b[2]),(b[0],b[1]+1.5,b[2]),(b[0],b[1],b[2]+4)],xatol=.03,fatol=1e-6,maxiter=300)).x; e,w=f(r,True)
    if w<.3 or e>.16: r=(0,0,0)
    return (W[0]+r[0],W[1]+r[1]),g0+r[2],dict(e=e,w=w,see=see,d=(W[0]+r[0]-W0[0],W[1]+r[1]-W0[1],r[2]))
AREA={'open':(24,0,66),'floor':(16,-18,52)}      # 옛 손을 찾는 범위: 손목에서 떨어진 거리(손끝 쪽, 엄지 쪽)와 반지름. 다른 손은 주먹이라 17, 0, 34
def plain(a): return np.where(a[...,3:]>1e-3,a[...,:3]/np.maximum(a[...,3:],1e-3),0)*255
def old(a,W,g,occ,behind,kind,mir):
    """그려져 있던 손을 찾는다. occ: 밑그림에서 그 팔보다 앞에 있는 것들, behind: 망토가 뒤에 있는 앞모습인가 → 지울 곳, 팔뚝 테두리에서 (꼭 깎을 곳, 하늘 쪽에서 새 손의 테두리보다 튀어나왔으면 깎을 곳), 메울 때 쓰지 않을 곳, 앞을 가리는 것"""
    al=a[...,3]; c=plain(a); r,gg,b=c[...,0],c[...,1],c[...,2]; op_=al>.5; skin=op_&(r>165)&(r-b>38)&(gg-b<78); u,v=local(W,g,1.); v=-v if mir else v; far,side,rad=AREA.get(kind,(BACK,0,34)); disc=(np.hypot(u-far,v-side)<rad)&(u>-19); lab,n=nd.label(skin); M=np.zeros_like(skin); arm=np.zeros_like(skin); at=lambda k:(int(np.clip(round(W[1]-k*S*math.cos(math.radians(g))),0,CH-1)),int(np.clip(round(W[0]-k*S*math.sin(math.radians(g))),0,CW-1)))
    if n:
        size=np.bincount(lab.ravel(),minlength=n+1); ins=np.bincount(lab[disc],minlength=n+1); mv,mu=nd.mean(v,lab,range(n+1)),nd.mean(u,lab,range(n+1)); mine={int(lab[at(k)]) for k in (4,9,14,20) if occ is None or occ[at(k)]<.5}-{0}
        for j in range(1,n+1):
            if ins[j] and j not in mine and ins[j]>.6*size[j] and mu[j]>8 and not (kind=='floor' and mv[j]>14): M|=(lab==j)&disc
            if j in mine: arm|=lab==j
        near,_=nd.label(arm&disc); M|=np.isin(near,[int(near[at(k)]) for k in (-24,-17,-9,4,9,14) if near[at(k)] and (occ is None or occ[at(k)]<.5)])      # 어깨로 이어진 배와 가슴은 손이 아니다
    M=nd.binary_closing(M,nd.generate_binary_structure(2,1),iterations=3)&(M|(op_&disc)); M=nd.binary_fill_holes(M); arm=nd.binary_dilation(M,nd.generate_binary_structure(2,1),iterations=20,mask=(arm|M)&((np.abs(v)<24)|(u>-6))) if M.any() else M; F=None; air=(al<.985)&nd.binary_dilation(al<.3,iterations=3)
    if occ is not None:
        dark=c.max(-1)<62; grey=(c.max(-1)-c.min(-1)<16)&(c.max(-1)<120); f=op_&~arm&~dark&nd.binary_dilation(occ>.5,iterations=6); f&=~grey if behind else True; lab,n=nd.label(f); size=np.bincount(lab.ravel(),minlength=n+1); size[0]=0; f=size[lab]>12; q=nd.distance_transform_edt(~f); F=op_&~arm&(q<=5.4)&(u>-60); q=nd.gaussian_filter(q,1.)
    sky=nd.distance_transform_edt(al>.3)<5.5; other=op_&~nd.binary_dilation(arm,iterations=2)&(c.max(-1)>84); lab,n=nd.label(other); size=np.bincount(lab.ravel(),minlength=n+1); size[0]=0; da=nd.distance_transform_edt(~arm); body=sky&(da>4.5)&(nd.distance_transform_edt(~(size[lab]>25))<da)
    def line(m):                                 # 살 둘레의 테두리(번진 가장자리까지). 줄무늬나 배처럼 색이 있는 곳은 건드리지 않는다
        d=nd.distance_transform_edt(~m); k=(c.max(-1)<84)&op_&((d<5.6)|sky&(d<8.6)); k=(nd.binary_dilation(k)&((d<6.6)|sky&(d<9))|air&(d<10))&~body; return k&~F if F is not None else k
    L=line(arm); ring=L&(np.abs(v)<34)&(u>-40)&(u<=-17)&~nd.binary_dilation(op_&(c.max(-1)<84)&(da>8),iterations=5); q=nd.gaussian_filter(da,.8); return (M|line(M))&(u>-17),(np.clip(q-(6.2-2.6*smooth(-40,-17,u))+.5,0,1)*ring,np.clip(q-3.1,0,1)*(ring&sky)),arm|L,F,u
def inpaint(a,hole,src,R=4,deep=16):
    """hole 을 둘레 src 의 색으로 바깥에서 안쪽으로 한 겹씩 메운다"""
    if not hole.any(): return a
    y,x=np.where(hole); y0,y1,x0,x1=max(0,y.min()-12),min(CH,y.max()+13),max(0,x.min()-12),min(CW,x.max()+13); z=a[y0:y1,x0:x1].copy(); k=src[y0:y1,x0:x1]; T,ix=nd.distance_transform_edt(~k,return_indices=True); z=z[ix[0],ix[1]]; gy,gx=np.gradient(nd.gaussian_filter(T,.8)); h,w=T.shape; off=[(i,j) for i in range(-R,R+1) for j in range(-R,R+1) if 0<i*i+j*j<=R*R]; P=lambda q:np.pad(q,((R,R),(R,R))+((0,0),)*(q.ndim-2),mode='edge')
    for t in range(1,min(deep,int(T[hole[y0:y1,x0:x1]].max())+1)+1):
        now=(T>t-1)&(T<=t); 
        if not now.any(): continue
        i,j=np.where(now); zz,TT=P(z),P(T); s=np.zeros((len(i),4)); sw=np.zeros(len(i))+1e-9
        for di,dj in off:
            q=TT[i+R+di,j+R+dj]; d=math.hypot(di,dj); wt=(np.abs(di*gy[i,j]+dj*gx[i,j])/d+.02)/d**2/(1+np.abs(q-T[i,j]))*(q<=t-1); s+=zz[i+R+di,j+R+dj]*wt[:,None]; sw+=wt
        z[i,j]=np.where((sw>1e-6)[:,None],s/sw[:,None],z[i,j])
    o=a.copy(); o[y0:y1,x0:x1]=np.where(hole[y0:y1,x0:x1,None],z,a[y0:y1,x0:x1]); return o
HUES=np.array([(26,18,16),(255,194,150),(253,210,48),(27,46,92),(48,48,48),(245,245,245)],float)      # 밑그림에 쓴 색
def name(c,al): return np.where(al<.5,len(HUES),np.abs(c[...,None,:]-HUES).sum(-1).argmin(-1))
def tidy(fill,a,hole,no,full):
    """메운 곳에서 바깥 그림과 이어지지 않는 작은 색 조각을 둘레의 색으로 바꾼다"""
    see=hole&(full<.9); y,x=np.where(see)
    if not len(y): return fill
    b=slice(max(0,y.min()-6),y.max()+7),slice(max(0,x.min()-6),x.max()+7); f,see,out,w=fill[b].copy(),see[b],~(hole|no)[b]&(full[b]<.5),a[b]; k,K=name(plain(f),f[...,3]),name(plain(w),w[...,3]); bad=np.zeros_like(see)
    for q,most in ((1,120),(2,120),(3,120),(5,120),(6,30)):
        lab,n=nd.label(see&(k==q),np.ones((3,3))); near=nd.binary_dilation(out&(K==q),np.ones((3,3)),iterations=2)
        for j in range(1,n+1): m=lab==j; bad|=m if m.sum()<most and not (m&near).any() else False
    if bad.any() and ((see&~bad)|out).any(): i=nd.distance_transform_edt(~((see&~bad)|out),return_indices=True)[1]; z=np.where(see[...,None],f,w); f[bad]=z[i[0],i[1]][bad]
    o=fill.copy(); o[b]=f; return o
def behind_arm(a,ref,hole,no,full,u):
    """팔을 뺀 밑그림 ref 를 손 둘레의 그림에 맞게 휘고 색도 맞춘다 → (메울 그림, 점마다 어긋난 정도)"""
    d=nd.distance_transform_edt(~hole); ok=~nd.binary_dilation(no,iterations=2); k=(d<26)&ok&((a[...,3]>.5)|(ref[...,3]>.5)); y,x=np.where(k); hy,hx=np.where(hole)
    if len(y)<150: return None,None
    j=slice(None,None,max(1,len(y)//3000)); y,x=y[j].astype(float),x[j].astype(float); A=a[y.astype(int),x.astype(int)]; R=[nd.gaussian_filter(ref[...,c],.5) for c in range(4)]
    def best(w,c,rng,pull):                      # 무게 w 로 본 차이가 가장 작은 옮김
        i=w>w.max()*.02; yy,xx,AA,ww=y[i],x[i],A[i],w[i]/w[i].sum(); f=lambda p:float((np.minimum(np.abs(np.stack([nd.map_coordinates(q,[yy-p[1],xx-p[0]],order=1) for q in R],-1)-AA).mean(-1),.3)*ww).sum())+pull*math.hypot(p[0]-c[0],p[1]-c[1])
        g=min(((f((c[0]+i,c[1]+j)),(c[0]+i,c[1]+j)) for i in range(-rng,rng+1) for j in range(-rng,rng+1)),key=lambda q:q[0])[1]; r=op.minimize(f,g,method='Nelder-Mead',options=dict(initial_simplex=[g,(g[0]+.8,g[1]),(g[0],g[1]+.8)],xatol=.05,fatol=1e-5,maxiter=50)); return r.x,float(r.fun)
    g0,_=best(1/(6+d[y.astype(int),x.astype(int)]),(0,0),5,.0012); cy,cx=hy.mean(),hx.mean(); sec=((np.degrees(np.arctan2(hy-cy,hx-cx))+360)//36).astype(int); P=[]
    for q in range(10):                          # 손 둘레를 열 방향으로 나누어 따로 맞춘다
        m=sec==q
        if m.sum()<5: continue
        c=(hy[m].mean(),hx[m].mean()); w=np.exp(-((y-c[0])**2+(x-c[1])**2)/(2*9.**2))
        if (w>.3).sum()<25: continue
        P.append((c,*best(w,g0,3,.004)))
    if not P: return None,None
    Y,X=np.mgrid[0:CH,0:CW]; O=np.stack([np.exp(-((Y-c[0])**2+(X-c[1])**2)/(2*7.**2)) for c,_,_ in P])+1e-9; O/=O.sum(0); D=[sum(o*p[1][k] for o,p in zip(O,P)) for k in (0,1)]; E=sum(o*p[2] for o,p in zip(O,P)); z=np.stack([nd.map_coordinates(ref[...,c],[Y-D[1],X-D[0]],order=1) for c in range(4)],-1); c=plain(z); A=plain(a); near=(d<14)&ok; T=0; have=name(A,a[...,3])
    for k,q in enumerate(HUES):
        m=near&(np.abs(c-q).max(-1)<14)&(have==k)&(np.abs(A-q).max(-1)<60)
        if m.sum()>12: T=T+np.exp(-((c-q)**2).sum(-1)/(2*30**2))[...,None]*(np.median(A[m],0)-q)
    z=np.concatenate([(c+T).clip(0,255)/255*z[...,3:],z[...,3:]],-1).astype(np.float32); o=z.copy(); same=lambda q:np.where(q==4,0,q); lab,n=nd.label(hole&(full<.9),np.ones((3,3))); E=np.full(hole.shape,9.)
    for j in range(1,n+1):                       # 보이는 조각마다: 팔을 따라 9점씩 나누어 바로 바깥의 그림과 이어지게 한 번 더 옮기고, 그래도 색이 다르면 믿지 않는다
        M=lab==j; B=[]; at=lambda y,x,dx,dy:np.stack([nd.map_coordinates(z[...,k],[y-dy,x-dx],order=1) for k in range(4)],-1); q0=u[M].min()
        for q in np.unique((u[M]-q0)//9):
            m=M&((u-q0)//9==q); ring=nd.binary_dilation(m,np.ones((3,3)),iterations=8)&ok&~hole; yy,xx=np.where(ring)
            if len(yy)<12: continue
            wt=np.exp(-nd.distance_transform_edt(~m)[ring]/2.5); wt/=wt.sum(); cost=lambda x,y:float((np.minimum(np.abs(at(yy,xx,x,y)-a[yy,xx]).mean(-1),.35)*wt).sum())+.0012*math.hypot(x,y); b=min((cost(x,y),x,y) for x in range(-5,6) for y in range(-5,6)); b=min((cost(b[1]+x,b[2]+y),b[1]+x,b[2]+y) for x in (-.5,0,.5) for y in (-.5,0,.5)); B.append((float(u[m].mean()),b[1],b[2]))
            f=at(yy,xx,*b[1:]); p,q=same(name(plain(f),f[:,3])),same(have[ring]); t=(p>0)&(q>0); E[m]=np.mean(p[t]!=q[t]) if t.sum()>7 else 9.      # 테두리는 한두 점 어긋나기 쉬우니 빼고 본다
        if B: my,mx=np.where(M); B=np.array(sorted(B)); o[my,mx]=at(my,mx,np.interp(u[M],B[:,0],B[:,1]),np.interp(u[M],B[:,0],B[:,2]))
    return o,E
def swap(a,H,W0,g0,kind,mir,occ=None,behind=False,head=None,under=None,keep=False):
    """한 손을 바꾼다. occ 가 있으면 몸이나 다리에 가려지는 손, under 는 그 팔을 뺀 밑그림. → 바뀐 그림, 새 손만, 기록"""
    h=H[kind]; sc=WRIST/h['wrist']; vis=None if occ is None else 1-nd.binary_dilation(occ>.5,iterations=2).astype(np.float32); W,g,r=fit(a,h,W0,g0,mir,sc,vis)
    if occ is not None and r['see']<.25: return a,np.zeros_like(a),dict(W=W0,g=g0,sc=sc,**r)      # 몸에 다 가려진 손
    if kind=='floor':                            # 바닥에 닿는 높이는 옛 손과 같게
        low=lambda m:np.where(m.sum(1)>2)[0].max(); d=low(old(a,W,g,occ,behind,kind,mir)[0])-low(place(h,W,g,sc,mir)[1]>.5); W=(W[0]+d*math.tan(math.radians(g)),W[1]+d); r['floor']=float(d)
    tp=taper([a[...,k] for k in range(4)],h,W,g,sc,mir,vis); r['tp']=tp; X,cut,no,F,u=old(a,W,g,occ,behind,kind,mir); new,full=place(h,W,g,sc,mir,tp); q=nd.gaussian_filter(nd.distance_transform_edt(full<.5),.6); cut=np.maximum(cut[0],cut[1]*np.clip(q-4.5*(1-smooth(-40,-17,u))+.5,0,1)); hole=X&(full<.99)|(cut>0); fill=np.zeros_like(a); r['bg']=0.
    if occ is None or behind:                    # 옆모습의 먼 팔 뒤에는 아무것도 없다
        fill=inpaint(a,hole,~nd.binary_dilation(no)&(True if F is None else ~F)); z,e=behind_arm(a,under,hole,no,full,u) if under is not None and hole.any() else (None,None)
        if z is not None: gray=lambda q:(plain(q).max(-1)<110)&(np.ptp(plain(q),axis=-1)<22)&(q[...,3]>.5); w=np.where(nd.binary_opening(gray(fill)&gray(z),disk(3)),0,(e<.42)&(u>-17))[...,None].astype(np.float32); w=np.maximum(nd.gaussian_filter(w,(.5,.5,0)),w); fill=z*w+fill*(1-w); r['bg']=float(np.minimum(e[hole],1).mean())
        fill=tidy(fill,a,hole,no,full)
    if kind=='floor': low=full>.5; low=np.maximum(np.where(low.any(0),CH-1-np.argmax(low[::-1],0),CH),np.where(low.any(1))[0].max()-22); v=local(W,g,1.)[1]*(-1 if mir else 1); fill=np.where((hole&(np.arange(CH)[:,None]>low)&(v>-2))[...,None],0,fill)      # 바닥을 짚은 손가락 밑으로는 망토가 보이지 않는다
    if head is not None: fill=np.where((hole&(head[...,3]>.5))[...,None],head,fill)
    cut=cut*((fill[...,3]<.5)|(plain(fill).max(-1)>110)); lab,n=nd.label(cut>.05,np.ones((3,3))); cut=cut*(np.bincount(lab.ravel(),minlength=n+1)>7)[lab]; X&=full<.99; m=np.maximum(np.maximum(nd.gaussian_filter(X.astype(np.float32),.5)*(u>-17),X),cut)[...,None]; o=a*(1-m)+fill*m; o=new+o*(1-new[...,3:])
    if F is not None: f=nd.gaussian_filter(F.astype(np.float32),.5)[...,None]; o=o*(1-f)+a*f; new=new*(1-f)
    z=nd.binary_dilation(X|(cut>0),iterations=2)&(new[...,3]<.05)&(F is None or ~F)&~nd.binary_dilation(nd.binary_opening(o[...,3]>.4,disk(1.5))); o[z]=0      # 하늘 쪽으로 삐져나온 가는 부스러기
    if keep: r['fill']=m,fill
    return o,new,dict(W=W,g=g,sc=sc,**r)
def standing(d,H):
    """원본 앞모습의 두 손(옆에서 본 손이라 손가락이 셋만 보인다)도 다섯 손가락 손으로 바꾼 온몸 그림. 앞모습 서 있기가 쓴다"""
    im=Image.open(d+'/front.png').convert('RGBA'); A=pm(im); h,w=A.shape[:2]; kw,kh=round(w*S),round(h*S); ox,oy=100,25; size=lambda z,w,h:np.stack([np.asarray(Image.fromarray(z[...,c].astype(np.float32)).resize((w,h),Image.LANCZOS)) for c in range(z.shape[-1])],-1).clip(0,1); a=np.zeros((CH,CW,4),np.float32); a[oy:oy+kh,ox:ox+kw]=size(A,kw,kh)      # 공통 칸에서 손을 찾고 뒤를 메운 다음, 원본 크기로 되돌려 끼운다
    import front_guide as FG
    P=dict((t,fr) for t,_,fr in FG.SHEETS)['think'][4]; hd=FG.heads(d)['front']
    for k,x,g,mir in (('L',187,-4,0),('R',312.5,4,1)):
        z=pm(FG.figure(dict(P,skip=(k,)),hd,'front')); z=size(z,round(z.shape[1]*S),round(z.shape[0]*S)); under=np.zeros_like(a); X,Y=round(FG.GX*S)-250,round(728*S)-488; q=z[max(0,Y):Y+CH,max(0,X):X+CW]; under[max(0,-Y):max(0,-Y)+q.shape[0],max(0,-X):max(0,-X)+q.shape[1]]=q[:CH,:CW]      # 그 팔을 뺀 밑그림
        a,_,r=swap(a,H,(x,341),g,'relaxed',mir,None,True,None,under,True); t=list(r['tp']); t[2+mir]+=(-1.3,1.3)[mir]; r['tp']=t; M,F=(size(z[oy:oy+kh,ox:ox+kw],w,h) for z in r['fill']); n,_=place(H['relaxed'],((r['W'][0]-ox+.5)*w/kw-.5,(r['W'][1]-oy+.5)*h/kh-.5),r['g'],r['sc'],mir,r['tp'],1.,(h,w)); A=A*(1-M)+F*M; A=n+A*(1-n[...,3:])
    return un(A)
if __name__=='__main__': guide(sys.argv[1]).save(sys.argv[2])
