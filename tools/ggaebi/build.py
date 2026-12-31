# ChatGPT 가 그린 동작 원본(4칸x2줄, 초록 배경)을 게임용 낱장으로 만든다. 달리기는 build_run.py.
# 하는 일: 배경 지우기 → 칸 나누기 → 밑그림 자리에 맞추기 → 살색·노랑을 원본에 맞추기 → 머리를 원본(표정만 바꾼 것)으로 통일 → 머리카락이 움직임을 늦게 따라오게 → 공통 칸(448x512)
# 쓰는 법: python3 build.py guide폴더 raw폴더 out/ [동작 ...]      동작 구성은 아래 MOTION
import sys,os,math,json,shutil
import numpy as np
from PIL import Image
from scipy import ndimage as nd, optimize as op
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G, side_guide as SG, front_guide as FG, faces as FA, hands as HD, armpit as AP
from key import key
from idle import ss,warp
from build_run import palette,tone
S=.70; CW,CH=448,512; PX,FY=250,488; K=549/384; WORK=os.environ.get('GGAEBI_WORK','/tmp/ggaebi-build')      # 중간 결과를 두는 곳
SRC={'side':(G.NECK,212),'front':((214,322),214),'back':((210,322),210)}
SHEET={'walk-a':('side',[('walk',i) for i in range(8)]),'walk-b':('side',[('walk',i) for i in range(8,16)]),'jump-a':('side',[('jump',i) for i in range(8)]),'jump-b':('side',[('jump',i) for i in range(8,16)]),'swing':('side',[('swing',i) for i in range(8)]),'hurt':('side',[('hurt',i) for i in range(8)])}
for t,v,f in FG.SHEETS: SHEET[t]=(v,f)
def pm(im): a=np.asarray(im.convert('RGBA')).astype(np.float32)/255; a[...,:3]*=a[...,3:]; return a
def un(a): al=a[...,3:]; return Image.fromarray((np.clip(np.concatenate([np.where(al>1e-4,a[...,:3]/np.maximum(al,1e-4),0),al],-1),0,1)*255+.5).astype('uint8'))
def over(b,t): return t+b*(1-t[...,3:])
# ---- 원본 읽기 ----
def cells(path):
    im=Image.open(path); im=key(im)[0] if im.mode!='RGBA' or im.getextrema()[3][0]>0 else im
    if im.size!=(1536,1024): a=pm(im); a=np.stack([np.asarray(Image.fromarray(a[...,k]).resize((1536,1024),Image.LANCZOS)) for k in range(4)],-1).clip(0,1); im=un(a)
    a=np.array(im); lab,n=nd.label(a[...,3]>40,structure=np.ones((3,3))); com=nd.center_of_mass(np.ones(lab.shape),lab,range(1,n+1)); size=np.bincount(lab.ravel(),minlength=n+1); L=np.where(lab>0,lab,nd.grey_dilation(lab,size=(5,5))); out=[]
    own=[-1]+[int(c[0]//512)*4+int(c[1]//384) for c in com]
    for i in range(8):
        m=np.isin(L,[k for k in range(1,n+1) if own[k]==i and size[k]>60]); b=a.copy(); b[~m]=0; o=Image.new('RGBA',(384+240,512+160),(0,0,0,0)); x0=i%4*384-120; y0=i//4*512-80
        o.paste(Image.fromarray(b).crop((max(0,x0),max(0,y0),min(1536,x0+624),min(1024,y0+672))),(max(0,-x0),max(0,-y0))); out.append(o)
    return out                                  # 칸 왼쪽 위 = (120,80)
def guides(tag,hs):
    """밑그림 한 장의 여덟 자세: 목 자리, 고개 각도, 머리 앞 팔, 칸을 자른 자리"""
    view,fr=SHEET[tag]; o=[]; M=SG.motions() if view=='side' else None
    for q in fr:
        info=[]; P_=M[q[0]][q[1]] if view=='side' else q
        if view=='side': im=SG.side(P_,hs['side'],info); x0,y0=SG.window(im); gx=SG.GX
        else: im=FG.figure(q,hs[view],view,info); x0,y0=FG.window(im); gx=FG.GX
        d=info[0]; to=lambda p:(PX+(p[0]-gx)*S,FY+(p[1]-728)*S); d['neck']=to(d['neck']); h=d['hand']; d['hand']=to(h) if view=='side' else {k:to(v) for k,v in h.items()}; d['x0'],d['y0'],d['gx']=x0,y0,gx; d['im']=im; none=Image.new('RGBA',hs[view].size,(0,0,0,0)); d['body']=SG.side(P_,none) if view=='side' else FG.figure(q,none,view); d['bare']=None if d['top'] is None else SG.side(dict(P_,skip='near'),none) if view=='side' else FG.figure(dict(q,skip=[k for k in 'LR' if q['a'+k].get('at')=='top']),none,view); d['arms'],d['occ'],d['under']=arms(view,P_,to,h,d.get('hand_deg'),d.get('far'),hs[view],gx); o.append(d)
    return view,o
def arms(view,P,to,F,deg,far,hd,gx):
    """두 팔의 손목 자리와 방향(공통 칸), 그 팔보다 앞에 그려지는 것(없으면 None), 그 팔을 뺀 밑그림(앞에 있는 팔만)"""
    w=lambda p,g,b:(to((p[0]-b*math.sin(math.radians(g)),p[1]-b*math.cos(math.radians(g)))),g); cell=lambda im:pm(layer(im,gx))
    if view=='side': return dict(near=w(F,deg,HD.BACK),far=w(*far,HD.BACK)),dict(near=None,far=cell(SG.side(dict(P,skip='far'),hd))[...,3]),dict(near=cell(SG.side(dict(P,skip='near'),hd)),far=None)
    if view=='back': return {},{},{}
    a={k:w(F[k],s*P['a'+k]['B'],HD.BACK) for s,k in ((-1,'L'),(1,'R'))}; b={k:P['a'+k].get('at')=='back' for k in a}; return a,{k:cell(FG.figure(dict(P,skip=('cape',k)),hd,view))[...,3] if b[k] else None for k in a},{k:None if b[k] else cell(FG.figure(dict(P,skip=(k,)),hd,view)) for k in a}
def to_cell(c,d,dx=0,dy=0):
    """원본 칸 → 공통 칸. 크기가 같아서 옮기기만 한다"""
    x,y=round(PX+(d['x0']-d['gx'])*S-120+dx),round(FY+(d['y0']-728)*S-80+dy); o=Image.new('RGBA',(CW,CH),(0,0,0,0)); o.paste(c.crop((max(0,-x),max(0,-y),min(c.width,CW-x),min(c.height,CH-y))),(max(0,x),max(0,y))); return o
def layer(im,gx):
    w,h=im.size; r=im.resize((round(w*S),round(h*S)),Image.LANCZOS); o=Image.new('RGBA',(CW,CH),(0,0,0,0)); x,y=round(PX-gx*S),round(FY-728*S); o.paste(r.crop((max(0,-x),max(0,-y),min(r.width,CW-x),min(r.height,CH-y))),(max(0,x),max(0,y))); return o
# ---- 머리 ----
HP=36
def swayed(hd,view,sx,sy):
    """머리카락 끝을 (sx,sy) 만큼 민다. 얼굴과 귀는 그대로"""
    c=Image.new('RGBA',(hd.width+2*HP,hd.height+2*HP),(0,0,0,0)); c.paste(hd,(HP,HP)); a=pm(c)
    if abs(sx)+abs(sy)<.05: return a
    Y,X=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(np.float32); x,y=X-HP,Y-HP
    if view=='side': r=np.hypot(x-226,y-214); t=ss(92,196,r)*(1-ss(300,330,y))*(1-ss(228,262,x)*ss(120,160,y))*(.7+.3*ss(170,250,r))
    else: cx=SRC[view][1]; r=np.hypot(x-cx,y-196); t=ss(100,196,r)*(1-ss(222,254,y))
    return warp(a,sx*t,sy*t).astype(np.float32)
def put_head(a,view,neck,nod,off=1.0):
    """머리(원본 크기)를 공통 칸의 목 자리에 돌려 놓는다. 두 배로 그린 뒤 줄여 매끈하게"""
    n=SRC[view][0]; Q=2; Y,X=np.mgrid[0:CH*Q,0:CW*Q].astype(np.float32); x=((X+.5)/Q-.5-neck[0])/S; y=((Y+.5)/Q-.5-neck[1]-off)/S; c,s=math.cos(math.radians(nod)),math.sin(math.radians(nod)); u=c*x+s*y+n[0]+HP; v=-s*x+c*y+n[1]+HP
    o=np.stack([nd.map_coordinates(a[...,k],[v,u],order=1,mode='constant') for k in range(4)],-1); return o.reshape(CH,Q,CW,Q,4).mean((1,3))
def put(im,neck,nod,view,shift=(0,0)): return put_head(im,view,(neck[0]-shift[0],neck[1]-shift[1]),nod,OFF[view])
def locate(a,ref,mask,rng=8):
    """a 를 얼마나 옮기면 ref 에 맞는지(소수점까지)와 그때의 차이"""
    y,x=np.where(mask); k=max(1,len(y)//5000); y,x=y[::k].astype(float),x[::k].astype(float); R=ref[y.astype(int),x.astype(int)]; A=[nd.gaussian_filter(a[...,c],.7) for c in range(4)]
    f=lambda v:np.abs(np.stack([nd.map_coordinates(q,[y-v[1],x-v[0]],order=1) for q in A],-1)-R).mean(); g=min(((f((dx,dy)),(dx,dy)) for dx in range(-rng,rng+1,2) for dy in range(-rng,rng+1,2)),key=lambda q:q[0])[1]
    r=op.minimize(f,g,method='Nelder-Mead',options=dict(initial_simplex=[g,(g[0]+1.2,g[1]),(g[0],g[1]+1.2)],xatol=.05,fatol=1e-6)); return r.x,float(r.fun)
DISK=np.hypot(*np.mgrid[-2:3,-2:3])<2.3
def split(a,ref,arm,neck,gb):
    """그림 한 칸을 몸과 '머리 앞에 있는 팔'로 나눈다. ref: 그려진 머리 자리에 놓은 원본 머리, gb: 밑그림에서 머리를 뺀 몸 자리"""
    al=a[...,3]; m=ref[...,3]>.5; cut=nd.binary_dilation(m,iterations=2); near=nd.binary_dilation(m,iterations=12); Y=np.mgrid[0:CH,0:CW][0]
    small=nd.binary_fill_holes(al>.5)&(al<.95)&near; lab,n=nd.label(small); size=np.bincount(lab.ravel()); small=np.isin(lab,[k for k in range(1,n+1) if size[k]<40])      # 머리카락과 옷깃 사이에 낀 바늘구멍은 메운다
    if small.any(): j=nd.distance_transform_edt((al<.99)|small,return_indices=True)[1]; a=a.copy(); a[small]=a[j[0],j[1]][small]; al=a[...,3]
    rest=(al>.5)&~cut&(~near|nd.binary_dilation(gb>.5,iterations=5)); core=np.where(near,nd.binary_opening(rest,DISK),rest); lab,n=nd.label(core); big=np.bincount(lab[(Y>neck[1]+26)&(lab>0)],minlength=n+1)>150; big[0]=False; K=big[lab]
    d,(iy,ix)=nd.distance_transform_edt(~K,return_indices=True); fill=cut&(d<10)&(al>.5)&nd.binary_dilation(gb>.5,iterations=5); M=K|fill; M=np.where(near,nd.binary_opening(M,DISK),M)       # 머리에 가려 있던 옷깃과 망토를 조금 늘려 둔다(머리가 움직여도 틈이 안 보이게)
    src=nd.distance_transform_edt(~(K&(nd.binary_erosion(K,iterations=1)|~near)),return_indices=True)[1]; b=np.where((cut&M)[...,None],a[src[0],src[1]],a); edge=near&(nd.distance_transform_edt(~cut)<3); soft=np.where(edge,nd.gaussian_filter(M.astype(np.float32),.8),nd.binary_dilation(M,iterations=2)&~(cut&~M)); b=b*soft[...,None].clip(0,1)
    if arm is None: return b,None
    z=nd.binary_dilation(arm>.3,iterations=9); q=nd.binary_closing(np.abs(a-ref).max(-1)>.10,iterations=2)&z; q=nd.binary_fill_holes(q|(K&nd.binary_dilation(z,iterations=3)))&z&(al>.12); q=nd.binary_opening(q,iterations=2); lab,n=nd.label(q); size=np.bincount(lab.ravel()); q=np.isin(lab,[k for k in range(1,n+1) if size[k]>250]); c=HD.plain(a); lab,n=nd.label((al>.5)&(c[...,0]>165)&(c[...,0]-c[...,2]>38)&(c[...,1]-c[...,2]<78)); hit=np.bincount(lab[nd.binary_erosion(arm>.5,iterations=7)],minlength=n+1); hit[0]=0; q&=nd.distance_transform_edt(~((hit>25)[lab]&z))<4.7      # 팔의 살과 그 테두리만. 둘레의 귀와 머리카락은 머리 그림이 맡는다
    w=np.clip(nd.gaussian_filter(nd.binary_dilation(q,iterations=1).astype(np.float32),.7),0,1); return b,a*w[...,None]
def grey(im):
    """초록 배경에서 묻어 온 초록 기운을 망토와 테두리 같은 어두운 무채색에서 뺀다(남색과 갈색은 그대로)"""
    a=np.array(im).astype(np.float32); c=a[...,:3]; e=c[...,1]-(c[...,0]+c[...,2])/2; w=(1-ss(12,26,np.abs(c[...,0]-c[...,2])))*(1-ss(110,150,c.max(-1))); e=np.clip(e,0,None)*w; c[...,1]-=e*2/3; c[...,0]+=e/3; c[...,2]+=e/3; a[...,:3]=c; return Image.fromarray((a+.5).clip(0,255).astype('uint8'))
def plug(o,y):
    """머리카락 끝과 옷깃 사이에 뚫린 바늘구멍을 메운다(y: 목 높이)"""
    al=o[...,3]; Y=np.mgrid[0:CH,0:CW][0]; h=nd.binary_fill_holes(al>.5)&(al<.97)&(np.abs(Y-y)<44); lab,n=nd.label(h,structure=np.ones((3,3)))
    size=np.bincount(lab.ravel(),minlength=n+1); h=(size<46)[lab]&(lab>0); gap,n=nd.label(nd.binary_fill_holes(al>.5)&(al<=.5)); size=np.bincount(gap.ravel(),minlength=n+1); low=np.array(nd.minimum(al,gap,range(n+1))); h|=(al<.97)&(nd.distance_transform_edt((al>.5)|(((size<46)&(low>.15))[gap]&(gap>0)))>2.5)      # 몸 안쪽에서 반쯤 비치는 곳도. 하늘이 다 보이는 틈은 그대로 둔다
    if h.any(): j=nd.distance_transform_edt((al<.99)|h,return_indices=True)[1]; o=o.copy(); o[h]=o[j[0],j[1]][h]
    return o
def bend(a,neck,top,foot):
    """목 위는 top 만큼, 발은 foot 만큼, 그 사이는 고르게 옮긴다(머리와 발이 모두 밑그림 자리에 오게)"""
    Y=np.mgrid[0:CH,0:CW][0].astype(np.float32); t=np.clip((Y-neck[1]-8)/(FY-44-neck[1]-8),0,1); return warp(a,top[0]+(foot[0]-top[0])*t,top[1]+(foot[1]-top[1])*t).astype(np.float32)
def spring(neck,nod,view,fps,loop,start=0,k=17.,c=.32,g=1.0):
    """목이 움직이는 대로 머리카락 끝이 늦게 따라오는 정도(원본 크기 px)"""
    n=len(neck); P=np.array(neck,float)/S; A=np.radians(np.array(nod,float)); tip=P+np.stack([np.sin(A)*200,-np.cos(A)*200],-1); idx=list(range(n))+(list(range(start,n))*3 if loop else []); pos=np.zeros(2); vel=np.zeros(2); T=[tip[i] for i in idx]; out={}; last=T[0]; lv=np.zeros(2)
    for j,i in enumerate(idx):
        v=(T[j]-last)*fps; acc=(v-lv)*fps; last=T[j]; lv=v
        for _ in range(8): dt=1/fps/8; f=-k*k*pos-2*c*k*vel-acc*g; vel=vel+f*dt; pos=pos+vel*dt
        out[i]=np.clip(pos*.55,-11,11)
    return [out[i] for i in range(n)]
# ---- 동작 구성 ----
def F(tag,i,face='base',roll=0,dx=0,dy=0,br=0,mir=False,eyes=None,to=None): return dict(tag=tag,i=i,face=face,roll=roll,dx=dx,dy=dy,br=br,mir=mir,eyes=eyes,to=to)      # to: 몸은 i 번 그림, 머리 자리는 to=(칸, 뒤집기) 번 밑그림
s1=lambda k,n,ph=0:math.sin(2*math.pi*(k/n+ph))
def br(k,n): t=k/n%1; return .5-.5*math.cos(math.pi*t/.42) if t<.42 else .5+.5*math.cos(math.pi*(t-.42)/.58)
def think():
    n=36; tap={9,10,14,15}; return [F('think',0),F('think',1,'think'),F('think',2,'think')]+[F('think',3 if k in tap else 2,'think',roll=1.8*s1(k,n),br=br(k,n),eyes='half' if k in(25,28) else 'closed' if k in(26,27) else None) for k in range(n)]
def wait():
    n=40; ft=[5]*8+[6,7,7,6,5,5]*4+[5]*8; return [F('think',4),F('think',5)]+[F('think',ft[k],'base' if k<6 or k>34 else 'half',roll=-1.6*s1(k,n,-.1),br=br(k,n),eyes='closed' if k in(5,35) else None) for k in range(n)]
def lose():
    n=30; up={5,6,10,11,15,16}; return [F('lose',i,'sad') for i in (0,0,1,1,2,3,4,5,5)]+[F('lose',7 if k in up else 6,'sad',roll=1.2*s1(k,n),br=.6*br(k,n)) for k in range(n)]
def down():
    n=24; return [F('hurt',3,'pain'),F('hurt',4,'pain'),F('hurt',5,'pain'),F('hurt',6,'pain'),F('hurt',6,'dizzy'),F('hurt',7,'dizzy')]+[F('hurt',7,'dizzy',roll=6*s1(k,n),dx=3.4*s1(k,n),dy=1.2*s1(k,n/2,.25)) for k in range(n)]
RUN=round((G.FX0-G.FX1)/G.TO*S,1)      # 달리기 한 바퀴에 땅이 지나가는 거리(build_run.py 와 같은 값)
MOTION={
 'walk':dict(view='side',fps=20,loop=0,stride=round((SG.WX0-SG.WX1)/SG.WT*S,1),steps=[F('walk-a',i) for i in range(8)]+[F('walk-b',i) for i in range(8)]),
 'jump':dict(view='side',fps=24,air=[5,12],steps=[F('jump-a' if i<8 else 'jump-b',i%8,'happy' if 5<=i<=12 else 'base') for i in range(16)]),
 'swing':dict(view='side',fps=20,hit=6,grip=[150,238,272,287,292,140,82,52,47,70],steps=[F('swing',i,f) for i,f in ((0,'base'),(1,'effort'),(2,'effort'),(3,'effort'),(3,'effort'),(4,'shout'),(5,'shout'),(6,'shout'),(6,'shout'),(7,'base'))]),
 'hurt':dict(view='side',fps=14,steps=[F('hurt',i,'pain') for i in (0,1,1,2,2)]+[F('hurt',2)]),
 'down':dict(view='side',fps=14,loop=6,steps=down()),
 'front-walk':dict(view='front',fps=20,loop=0,steps=[F('front-walk',i) for i in range(8)]+[F('front-walk',i,mir=True) for i in range(8)]),
 # 뒷모습 걷기: 그림에서 뒤꿈치를 든 발(0~2번)이 밑그림과 반대쪽이라 뒤집어 넣고, 발이 한 번만 올라갔다 내려오게 순서를 다시 잡았다
 'back-walk':dict(view='back',fps=20,loop=0,steps=[F('back-walk',i,mir=(i<3)^(h>0),to=(k,h>0)) for h in (0,1) for k,i in enumerate((2,0,1,4,5,6,7,3))]),
 # 앞·뒤로 달리기는 옆모습 달리기와 한 바퀴의 칸 수, 빠르기, 발 순서가 같다
 'front-run':dict(view='front',fps=25,loop=0,stride=RUN,steps=[F('front-run',i) for i in range(8)]+[F('front-run',i,mir=True) for i in range(8)]),
 'back-run':dict(view='back',fps=25,loop=0,stride=RUN,steps=[F('back-run',i) for i in range(8)]+[F('back-run',i,mir=True) for i in range(8)]),
 'hello':dict(view='front',fps=16,loop=3,steps=[F('hello',i,'greet') for i in (0,1,2)]+[F('hello',i,'greet',roll=1.4*s1(k,10,.1)) for k,i in enumerate((5,6,7,7,6,5,4,3,3,4))]),
 'think':dict(view='front',fps=12,loop=3,steps=think()),'wait':dict(view='front',fps=12,loop=2,steps=wait()),
 'win':dict(view='front',fps=16,loop=3,steps=[F('win',i,'greet') for i in (0,1,1)]+[F('win',i,'laugh',roll=2.2*s1(k,14,.25)) for k,i in enumerate((2,3,4,4,5,6,6,7,7,7,7,7,6,6))]),
 'lose':dict(view='front',fps=12,loop=9,steps=lose()),
}
_G={}
def init(d,raw): 
    global _G
    H=FA.load(d,raw,WORK+'/_faces'); _G=dict(H=H,hands=HD.load(d,raw),d=d,raw=raw,back=FG.cut(Image.open(f'{d}/back.png'),FG.CUT_B),want=palette([Image.open(f'{d}/side.png').convert('RGBA')],340))
def sheet(tag,hands=True,rec=None):
    """원본 한 장 → 머리를 뺀 몸 여덟 개(공통 칸)와 밑그림 정보"""
    hs={'side':_G['H']['side']['base'],'front':_G['H']['front']['base'],'back':_G['back']}; view,gs=guides(tag,hs); raw=[to_cell(c,g) for c,g in zip(cells(f"{_G['raw']}/{tag}.png"),gs)]; have=palette(raw,300); raw=[pm(grey(tone(a,have,_G['want']))) for a in raw]; hd=swayed(hs[view],view,0,0); o=[]; note=[]; rec=[] if rec is None else rec
    for i,(a,g) in enumerate(zip(raw,gs)):
        neck,nod=g['neck'],g['nod']; arm=np.asarray(layer(g['top'],g['gx']))[...,3]/255. if g['top'] is not None else None; a=AP.fix(a,tag,i,arm); ref=put(hd,neck,nod,view); m=nd.binary_dilation(ref[...,3]>.5,iterations=3); m[np.where(m.any(1))[0].max()-12:]=0
        if arm is not None: m&=~nd.binary_dilation(arm>.1,iterations=10)
        top,e=locate(a,ref,m); gd=pm(layer(g['im'],g['gx'])); al=gd[...,3]>.5; f=nd.binary_dilation(al,iterations=4); f[:np.where(al.any(1))[0].max()-34]=0
        if tag[:4]=='walk':                      # 걷기는 땅을 딛고 있는 발로 잰다
            w=SG.walk(SHEET[tag][1][i][1]); x=PX+(w['near' if (SHEET[tag][1][i][1]/16-.05)%1<.5 else 'far'][0]+8)*S; f[:,:int(x-34)]=0; f[:,int(x+34):]=0
        foot,e2=locate(a,gd,f)
        if e2>.095 or np.hypot(*(foot-top))>9: foot=top                  # 공중에 떴거나 앉은 자세
        t=lambda y:np.clip((y-neck[1]-8)/(FY-44-neck[1]-8),0,1); hd0=put(hd,neck,nod,view,top); P_=SHEET[tag][1][i]; tops=[]
        for k,kind,mir in HD.kinds(tag,i) if hands else ():          # 손을 다섯 손가락 손으로 바꿔 끼운다
            (x,y),deg=g['arms'][k]; q=top+(foot-top)*t(y); oc=g['occ'][k]; un_=g['under'][k]; mv=lambda z:nd.shift(z,(-q[1],-q[0])+(0,)*(z.ndim-2),order=1) if z is not None else None; ontop=view!='side' and P_['a'+k].get('at')=='top' or view=='side' and k=='near' and g['top'] is not None
            a,new,r=HD.swap(a,_G['hands'],(x-q[0],y-q[1]),deg,kind,mir,mv(oc),view!='side',hd0 if ontop else None,mv(un_)); a=AP.fold(a,new,tag,i,k,r); rec.append((tag,i,k,kind,r))
            if view=='side' and k=='near': z=math.radians(r['g']); f=23*r['sc']*S; g['hand']=(r['W'][0]+q[0]+f*math.sin(z),r['W'][1]+q[1]+f*math.cos(z))      # 무기를 놓을 주먹 가운데
            if ontop: arm=np.maximum(arm,nd.shift(new[...,3],(top[1],top[0]),order=1)); u,v=HD.local(r['W'],r['g'],1.); tops.append(((u>-13)&(u<100)&(np.abs(v)<80),new))
        a=AP.dots(a,tag,i) if hands else a
        b,fr=split(a,hd0,nd.shift(arm,(-top[1],-top[0]),order=1) if arm is not None else None,(neck[0]-top[0],neck[1]-top[1]),nd.shift(np.asarray(layer(g['body'],g['gx']))[...,3]/255.,(-top[1],-top[0]),order=1)); n0=(neck[0]-top[0],neck[1]-top[1])
        if tops: bare=nd.binary_dilation(nd.shift(np.asarray(layer(g['bare'],g['gx']))[...,3]/255.,(-top[1],-top[0]),order=1)>.5,iterations=4)
        for z,new in tops: fr=np.where(z[...,None],new,fr); b=np.where((z&~bare)[...,None],0,b)      # 머리 앞에 있는 손은 새 손만 남긴다(머리는 따로 움직이므로 둘레에 묻은 귀와 머리카락 조각은 버린다)
        lab,n=nd.label(b[...,3]>.25,np.ones((3,3))); size=np.bincount(lab.ravel(),minlength=n+1); b[nd.binary_dilation((size<150)[lab]&(lab>0),iterations=2)]=0      # 몸에서 떨어진 작은 조각
        o.append((bend(b,n0,top,foot),bend(fr,n0,top,foot) if fr is not None else None)); note.append(f"{top[0]:+.1f},{top[1]:+.1f}/{foot[0]:+.1f},{foot[1]:+.1f}")
    print(tag,'머리/발을 옮긴 만큼:',' '.join(note),flush=True); return view,o,[dict(neck=g['neck'],nod=g['nod'],hand=g['hand'],deg=g.get('hand_deg')) for g in gs]
OFF={'side':4*S,'front':0.,'back':0.}      # 밑그림에서 머리를 목보다 살짝 내려 놓은 만큼
def flip(a): z=np.zeros_like(a); f=a[:,::-1]; q=2*PX-(CW-1); z[:,q:]=f[:,:CW-q]; return z
def motion(name,out):
    m=MOTION[name]; view=m['view']; os.makedirs(out,exist_ok=True); SH={t:sheet(t) for t in dict.fromkeys(s['tag'] for s in m['steps'])}; hd=_G['H'][view] if view!='back' else {'base':_G['back']}; pose=[]
    for s in m['steps']:
        i,mir=s['to'] or (s['i'],s['mir']); g=SH[s['tag']][2][i]; n=g['neck']; nod=g['nod']
        if mir: n=(2*PX-n[0],n[1]); nod=-nod
        pose.append(((n[0]+s['dx'],n[1]+s['dy']-3.2*s['br']),nod+s['roll']))
    sw=spring([p[0] for p in pose],[p[1] for p in pose],view,m['fps'],'loop' in m,m.get('loop',0)); hands=[]
    for k,s in enumerate(m['steps']):
        _,B,I=SH[s['tag']]; g=I[s['i']]; L=B[s['i']]
        if s['mir']: L=[flip(b) if b is not None else None for b in L]
        if s['to']: n0=g['neck']; n0=(2*PX-n0[0],n0[1]) if s['mir'] else n0; L=[bend(b,n0,(pose[k][0][0]-n0[0],pose[k][0][1]-n0[1]),(0,0)) if b is not None else None for b in L]
        if s['br']: Y=np.mgrid[0:CH,0:CW][0].astype(np.float32); w=1-ss(g['neck'][1]+34,FY-58,Y); L=[warp(b,np.zeros_like(w),-3.2*s['br']*w).astype(np.float32) if b is not None else None for b in L]
        h=hd.get(s['face'],hd['base'])
        if s['eyes'] and s['eyes'] in hd: h=FA.eyes_of(h,hd[s['eyes']],view)
        o=over(L[0],put(swayed(h,view,*sw[k]),*pose[k],view)); o=over(o,L[1]) if L[1] is not None else o; un(plug(o,pose[k][0][1])).save(f'{out}/{name}-{k:02d}.png')
        if view=='side': hands.append([round(g['hand'][0]-PX,1),round(g['hand'][1]-FY,1),m['grip'][k] if 'grip' in m else round(g['deg'],1)])
    info={q:m[q] for q in ('view','fps','loop','stride','air','hit') if q in m}; info['n']=len(m['steps'])
    if name=='swing': info['hand']=hands
    json.dump(info,open(f'{out}/info.json','w')); return name
def _run(a): return motion(*a)
if __name__=='__main__':
    from multiprocessing import Pool
    d,raw,out=sys.argv[1:4]; names=sys.argv[4:] or list(MOTION); init(d,raw)
    with Pool(min(4,os.cpu_count() or 1)) as p:
        for n in p.imap_unordered(_run,[(n,f'{out}/{n}') for n in names]): print('완료',n,flush=True)
