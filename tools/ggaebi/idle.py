# 깨비샘 서 있기: 원본 그림 한 장을 숨쉬기·머리카락·망토 흔들림으로 부드럽게 움직인다. 그림은 새로 그리지 않고 원본을 휘기만 한다.
# 쓰는 법: python3 idle.py side.png out/ [장수] [--view=front|back] [--blink=20:반쯤감은그림:감은그림]   (결과는 공통 칸 448x512)
# --blink: 20번째 장부터 네 장을 눈만 바꿔 한 벌 더 만든다(반쯤, 감음, 감음, 반쯤). 뒤에 이어 붙는다.
import sys,math,os,json
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
PAD=24
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def breath(t,inh=.42):
    """0(쉼)→1(들숨 끝)→0. 들숨은 조금 빠르고 날숨은 느리게"""
    t%=1; return .5-.5*math.cos(math.pi*t/inh) if t<inh else .5+.5*math.cos(math.pi*(t-inh)/(1-inh))
def load(p):
    im=Image.open(p).convert('RGBA'); c=Image.new('RGBA',(im.width+2*PAD,im.height+PAD),(0,0,0,0)); c.paste(im,(PAD,PAD)); a=np.asarray(c).astype(float)/255; a[...,:3]*=a[...,3:]; return a
def warp(a,ux,uy):
    H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype(float)
    # 앞으로 가는 이동량을 거꾸로 읽는 자리로 바꾼다(몇 번 되풀이하면 맞아떨어진다)
    bx,by=X.copy(),Y.copy()
    for _ in range(4):
        dx=map_coordinates(ux,[by,bx],order=1,mode='nearest'); dy=map_coordinates(uy,[by,bx],order=1,mode='nearest'); bx=X-dx; by=Y-dy
    o=np.stack([map_coordinates(a[...,k],[by,bx],order=3,mode='constant',prefilter=True) for k in range(4)],-1)
    return np.clip(o,0,1)
def fields(H,W,t):
    Y,X=np.mgrid[0:H,0:W].astype(float); x,y=X-PAD,Y-PAD          # 원본 좌표
    b=breath(t); bh=breath(t-.05); hang=math.sin(2*math.pi*(t-.18)); hang2=math.sin(2*math.pi*(t-.30))
    body=1-ss(392,604,y)                                          # 발은 붙어 있고 가슴부터 위는 함께 오른다
    head=1-ss(306,346,y)
    uy=-(7.0*(b*(1-head)+bh*head))*body
    ux=np.zeros_like(uy)
    # 가슴이 앞으로 부푼다
    ux+=4.2*b*np.exp(-((x-262)/46)**2-((y-404)/52)**2)
    ux-=1.6*b*np.exp(-((x-176)/40)**2-((y-392)/60)**2)
    # 고개가 아주 살짝 앞뒤로
    ang=math.radians(.55)*math.sin(2*math.pi*(t-.12))*head; ux+=-ang*(y-318); uy+=ang*(x-212)
    # 머리카락 끝이 한 박자 늦게 따라온다. 얼굴·귀는 그대로
    r=np.hypot(x-226,y-214); tip=ss(96,190,r)*(1-ss(300,330,y))*(1-ss(228,262,x)*ss(120,160,y))
    uy+=3.6*hang*tip; ux+=2.4*hang2*tip*np.where(x<226,-1,.6)
    # 망토 자락이 늦게 흔들린다
    c=ss(352,600,y)*(1-ss(140,172,x)); ux+=-7.5*c*math.sin(2*math.pi*(t-.34)); uy+=2.0*c*math.sin(2*math.pi*(t-.20))
    return ux,uy
def fields_front(H,W,t,cx,back):
    Y,X=np.mgrid[0:H,0:W].astype(float); x,y=X-PAD-cx,Y-PAD; b=breath(t); bh=breath(t-.05); hang=math.sin(2*math.pi*(t-.18)); hang2=math.sin(2*math.pi*(t-.30)); s=np.tanh(x/40)
    body=1-ss(392,604,y); head=1-ss(306,346,y); uy=-(7.0*(b*(1-head)+bh*head))*body; ux=2.4*b*s*np.exp(-((y-412)/56)**2)      # 숨: 가슴과 팔이 양옆으로 조금
    ang=math.radians(.5)*math.sin(2*math.pi*(t-.12))*head; ux+=-ang*(y-318); uy+=ang*x                                          # 고개
    r=np.hypot(x,y-196); tip=ss(104,196,r)*(1-ss(222,252,y)); uy+=3.6*hang*tip; ux+=2.4*hang2*tip*np.where(x<0,-1,1)            # 머리카락 끝(귀와 얼굴은 그대로)
    side=ss(84,150,np.abs(x)); c=ss(380,585,y)*(1-ss(604,622,y))*(side if not back else .30+.70*ss(58,125,np.abs(x))); ux+=c*(-5.0*math.sin(2*math.pi*(t-.34))+1.8*s*math.sin(2*math.pi*(t-.05))); uy+=1.8*c*math.sin(2*math.pi*(t-.20))
    return ux,uy
VIEW={'side':(212,None),'front':(214,False),'back':(210,True)}      # 몸 가운데 x, 뒷모습인가
def render(a,t,view='side'):
    cx,back=VIEW[view]; ux,uy=fields(a.shape[0],a.shape[1],t) if back is None else fields_front(a.shape[0],a.shape[1],t,cx,back); return warp(a,ux,uy)
def cell(a,S=.70,CW=448,CH=512,ax=212,fy=662,PX=250,FY=488):
    """원본 크기 → 공통 칸(몸 가운데와 발바닥 자리를 맞춘다). 알파를 곱한 채로 줄여 테두리가 깨끗하다"""
    H,W=a.shape[:2]; w,h=round(W*S),round(H*S); z=np.stack([np.asarray(Image.fromarray(a[...,k].astype('float32')).resize((w,h),Image.LANCZOS)) for k in range(4)],-1).clip(0,1)
    o=np.zeros((CH,CW,4)); x,y=round(PX-(ax+PAD)*S),round(FY-(fy+PAD)*S); x0,y0=max(0,x),max(0,y); x1,y1=min(CW,x+w),min(CH,y+h); o[y0:y1,x0:x1]=z[y0-y:y1-y,x0-x:x1-x]; return o
def img(a):
    al=a[...,3:]; rgb=np.where(al>1e-4,a[...,:3]/np.maximum(al,1e-4),0); return Image.fromarray((np.clip(np.concatenate([rgb,al],-1),0,1)*255+.5).astype('uint8'))
def one(j): a,t,f,v=j; img(cell(render(a,t,v),ax=VIEW[v][0])).save(f)
if __name__=='__main__':
    from multiprocessing import Pool
    arg=[x for x in sys.argv[1:] if not x.startswith('--')]; src,out=arg[:2]; n=int(arg[2]) if len(arg)>2 else 32; os.makedirs(out,exist_ok=True); a=load(src); view=([x[7:] for x in sys.argv if x.startswith('--view=')]+['side'])[0]; job=[(a,i/n,f'{out}/idle-{i:02d}.png',view) for i in range(n)]
    info=dict(view=view,fps=16,n=n,loop=0)
    for x in sys.argv[1:]:
        if x.startswith('--blink='): at,h,c=x[8:].split(':'); h,c=load(h),load(c); job+=[(e,(int(at)+k)/n,f'{out}/idle-{n+k:02d}.png',view) for k,e in enumerate((h,c,c,h))]; info['blink']=dict(at=int(at),n=4,every=2)
    json.dump(info,open(f'{out}/info.json','w'))
    with Pool(min(4,os.cpu_count() or 1)) as p: p.map(one,job)
