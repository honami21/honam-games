# ChatGPT 가 그린 동작 원본(4칸x2줄, 초록 배경)을 게임용 낱장으로 만든다. 달리기는 build_run.py.
# 하는 일: 배경 지우기 → 칸 나누기 → 밑그림 자리에 맞추기 → 살색·노랑을 원본에 맞추기 → 머리를 원본(표정만 바꾼 것)으로 통일 → 머리카락이 움직임을 늦게 따라오게 → 공통 칸(448x512)
# 쓰는 법: python3 build.py guide폴더 raw폴더 out/ [동작 ...]      동작 구성은 아래 MOTION
import sys,os,math,json,shutil
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G, side_guide as SG, front_guide as FG, faces as FA
from key import key
from idle import ss,warp
from build_run import palette,tone
S=.70; CW,CH=448,512; PX,FY=250,488; K=549/384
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
        info=[]
        if view=='side': im=SG.side(M[q[0]][q[1]],hs['side'],info); x0,y0=SG.window(im); gx=SG.GX
        else: im=FG.figure(q,hs[view],view,info); x0,y0=FG.window(im); gx=FG.GX
        d=info[0]; to=lambda p:(PX+(p[0]-gx)*S,FY+(p[1]-728)*S); d['neck']=to(d['neck']); h=d['hand']; d['hand']=to(h) if view=='side' else {k:to(v) for k,v in h.items()}; d['x0'],d['y0'],d['gx']=x0,y0,gx; d['im']=im; o.append(d)
    return view,o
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
def swap(body,head,view,drawn=None,arm=None):
    """그려진 머리를 지우고 원본 머리를 얹는다. arm: 머리 앞으로 올라온 팔 자리"""
    a=body.copy(); m=head[...,3]>.5; near=nd.binary_dilation(m,iterations=15); low=np.where(m.any(1))[0].max(); keep=np.zeros_like(m); keep[low-(14 if view=='side' else 5):]=True
    if view!='side':                             # 귀와 머리카락 아래로 처진 부분은 옷깃보다 위에서만 지운다
        cx=np.where(m[low-3:low+1].any(0))[0].mean(); 
    a[(near&~keep)|nd.binary_erosion(m,iterations=2)]=0; o=over(a,head)
    if arm is not None:
        z=nd.binary_dilation(arm>.3,iterations=9); w=nd.gaussian_filter(z.astype(np.float32),2.5); d=np.abs(body-o).max(-1); q=nd.binary_closing(d>.10,iterations=2)&z; q=nd.gaussian_filter(nd.binary_dilation(q,iterations=1).astype(np.float32),.7)*np.clip(w*1.6,0,1); o=o*(1-q[...,None])+body*q[...,None]
    return o
def spring(neck,nod,view,fps,loop,start=0,k=17.,c=.32,g=1.0):
    """목이 움직이는 대로 머리카락 끝이 늦게 따라오는 정도(원본 크기 px)"""
    n=len(neck); P=np.array(neck,float)/S; A=np.radians(np.array(nod,float)); tip=P+np.stack([np.sin(A)*200,-np.cos(A)*200],-1); idx=list(range(n))+(list(range(start,n))*3 if loop else []); pos=np.zeros(2); vel=np.zeros(2); T=[tip[i] for i in idx]; out={}; last=T[0]; lv=np.zeros(2)
    for j,i in enumerate(idx):
        v=(T[j]-last)*fps; acc=(v-lv)*fps; last=T[j]; lv=v
        for _ in range(8): dt=1/fps/8; f=-k*k*pos-2*c*k*vel-acc*g; vel=vel+f*dt; pos=pos+vel*dt
        out[i]=np.clip(pos*.55,-11,11)
    return [out[i] for i in range(n)]
# ---- 동작 구성 ----
def F(tag,i,face='base',roll=0,dx=0,dy=0,br=0,mir=False,eyes=None): return dict(tag=tag,i=i,face=face,roll=roll,dx=dx,dy=dy,br=br,mir=mir,eyes=eyes)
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
MOTION={
 'walk':dict(view='side',fps=20,loop=0,stride=round((SG.WX0-SG.WX1)/SG.WT*S,1),steps=[F('walk-a',i) for i in range(8)]+[F('walk-b',i) for i in range(8)]),
 'jump':dict(view='side',fps=24,air=[5,12],steps=[F('jump-a' if i<8 else 'jump-b',i%8,'happy' if 5<=i<=12 else 'base') for i in range(16)]),
 'swing':dict(view='side',fps=20,hit=6,grip=[150,238,272,287,292,140,82,52,47,70],steps=[F('swing',i,f) for i,f in ((0,'base'),(1,'effort'),(2,'effort'),(3,'effort'),(3,'effort'),(4,'shout'),(5,'shout'),(6,'shout'),(6,'shout'),(7,'base'))]),
 'hurt':dict(view='side',fps=14,steps=[F('hurt',i,'pain') for i in (0,1,1,2,2)]+[F('hurt',2,'half')]),
 'down':dict(view='side',fps=14,loop=6,steps=down()),
 'front-walk':dict(view='front',fps=20,loop=0,steps=[F('front-walk',i) for i in range(8)]+[F('front-walk',i,mir=True) for i in range(8)]),
 'back-walk':dict(view='back',fps=20,loop=0,steps=[F('back-walk',i) for i in range(8)]+[F('back-walk',i,mir=True) for i in range(8)]),
 'hello':dict(view='front',fps=16,loop=3,steps=[F('hello',i,'greet') for i in (0,1,2)]+[F('hello',i,'greet',roll=1.4*s1(k,10,.1)) for k,i in enumerate((5,6,7,7,6,5,4,3,3,4))]),
 'think':dict(view='front',fps=12,loop=3,steps=think()),'wait':dict(view='front',fps=12,loop=2,steps=wait()),
 'win':dict(view='front',fps=16,loop=0,steps=[F('win',i,'greet' if k<3 or k>10 else 'laugh') for k,i in enumerate((0,1,1,2,3,4,4,5,6,6,7,7,7,7))]),
 'lose':dict(view='front',fps=12,loop=9,steps=lose()),
}
_G={}
def init(d,raw): 
    global _G
    H=FA.load(d,raw,os.path.join(raw,'_faces')); _G=dict(H=H,d=d,raw=raw,want=palette([Image.open(f'{d}/side.png').convert('RGBA')],340))
def sheet(tag):
    """원본 한 장 → 공통 칸에 맞춘 몸 여덟 개와 밑그림 정보"""
    hs={'side':_G['H']['side']['base'],'front':_G['H']['front']['base'],'back':FG.cut(Image.open(f"{_G['d']}/back.png"),FG.CUT_B)}; view,gs=guides(tag,hs); from build_run import align,place; o=[]; note=[]
    for c,g in zip(cells(f"{_G['raw']}/{tag}.png"),gs):
        a=to_cell(c,g); ref=put_head(swayed(hs[view],view,0,0),view,g['neck'],g['nod'],OFF[view]); r=un(ref); low=int(np.where(ref[...,3].max(1)>.5)[0].max()); e,sc,dx,dy=align(a,r,low)
        if abs(sc-1)>.001 or abs(dx)+abs(dy)>=2: a=place(a,sc,dx,dy)
        note.append((round(float(e)),round(float(sc),2),int(dx),int(dy))); o.append(a)
    have=palette(o,300); o=[tone(a,have,_G['want']) for a in o]; print(tag,'맞춤(차이,크기,이동):',note,'색',[(w-h).round().astype(int).tolist() for h,w in zip(have,_G['want'])]); return view,[pm(a) for a in o],[dict(neck=g['neck'],nod=g['nod'],hand=g['hand'],deg=g.get('hand_deg'),top=(np.asarray(layer(g['top'],g['gx']))[...,3]/255. if g['top'] is not None else None)) for g in gs]
OFF={'side':4*S,'front':0.,'back':0.}      # 밑그림에서 머리를 목보다 살짝 내려 놓은 만큼
def flip(a): z=np.zeros_like(a); f=a[:,::-1]; q=2*PX-(CW-1); z[:,q:]=f[:,:CW-q]; return z
def motion(name,out):
    m=MOTION[name]; view=m['view']; os.makedirs(out,exist_ok=True); SH={t:sheet(t) for t in dict.fromkeys(s['tag'] for s in m['steps'])}; hd=_G['H'][view] if view!='back' else {'base':FG.cut(Image.open(f"{_G['d']}/back.png"),FG.CUT_B)}; pose=[]
    for s in m['steps']:
        _,B,I=SH[s['tag']]; g=I[s['i']]; n=g['neck']; nod=g['nod']
        if s['mir']: n=(2*PX-n[0],n[1]); nod=-nod
        pose.append(((n[0]+s['dx'],n[1]+s['dy']-3.2*s['br']),nod+s['roll']))
    sw=spring([p[0] for p in pose],[p[1] for p in pose],view,m['fps'],'loop' in m,m.get('loop',0)); hands=[]
    for k,s in enumerate(m['steps']):
        _,B,I=SH[s['tag']]; g=I[s['i']]; b=B[s['i']]; arm=g['top']
        if s['mir']: b=flip(b)
        if s['br']: Y,X=np.mgrid[0:CH,0:CW].astype(np.float32); w=1-ss(g['neck'][1]+34,FY-58,Y); b=warp(b,np.zeros_like(w),-3.2*s['br']*w).astype(np.float32); arm=nd.shift(arm,(-3.2*s['br'],0),order=1) if arm is not None else None
        h=hd.get(s['face'],hd['base'])
        if s['eyes'] and s['eyes'] in hd: h=FA.eyes_of(h,hd[s['eyes']],view)
        top=swap(b,put_head(swayed(h,view,*sw[k]),view,*pose[k],OFF[view]),view,arm=arm); un(top).save(f'{out}/{name}-{k:02d}.png')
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
