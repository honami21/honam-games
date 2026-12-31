# ChatGPT 가 그린 달리기 원본(4칸x2줄, 한 가지 색 배경) 두 장을 게임용 16장으로 만든다.
# 하는 일: 칸별로 나누기 → 안내 그림에 맞춰 크기·자리 맞추기 → 두 장의 색을 원본에 맞추기
#         → 머리를 원본 그림으로 통일(깜빡임 방지, 머리카락 끝만 몸보다 한 박자 늦게 출렁임) → 공통 칸(448x512)에 놓기
# 쓰는 법: python3 build_run.py side.png a.png b.png out/ [--no-head]
import sys,os,math
import numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G, hands as HD
from key import key
from idle import ss,warp,img
S=.70; CW,CH=448,512; PX,FY=250,488          # 공통 칸: 몸 가운데 x, 발바닥 y
GX,GY=370,728                                 # 안내 그림에서 엉덩이 x, 땅 y
WIN=(56,30,56+549,30+732)
def cells(path):
    im=Image.open(path); im=key(im)[0] if im.mode!='RGBA' or im.getextrema()[3][0]>0 else im
    if im.size!=(1536,1024):                    # 투명한 곳의 색이 번지지 않게 알파를 곱한 채로 줄인다
        z=np.asarray(im).astype(float)/255; z[...,:3]*=z[...,3:]; z=np.stack([np.asarray(Image.fromarray(z[...,k].astype('float32')).resize((1536,1024),Image.LANCZOS)) for k in range(4)],-1).clip(0,1)
        z[...,:3]/=np.maximum(z[...,3:],1e-3); im=Image.fromarray((z.clip(0,1)*255+.5).astype('uint8'))
    a=np.array(im); lab,n=nd.label(a[...,3]>40,structure=np.ones((3,3))); out=[]
    own=np.full(n+1,-1); com=nd.center_of_mass(np.ones(lab.shape),lab,range(1,n+1)); size=np.bincount(lab.ravel(),minlength=n+1)
    for k in range(1,n+1): own[k]=int(com[k-1][0]//512)*4+int(com[k-1][1]//384)
    grow=nd.grey_dilation(lab,size=(5,5))     # 반투명 테두리도 가까운 덩어리에 붙인다
    L=np.where(lab>0,lab,grow)
    for i in range(8):
        m=np.isin(L,[k for k in range(1,n+1) if own[k]==i and size[k]>60]); b=a.copy(); b[~m]=0
        c=Image.new('RGBA',(384+240,512+160),(0,0,0,0)); x0=i%4*384-120; y0=i//4*512-80
        src=Image.fromarray(b); c.paste(src.crop((max(0,x0),max(0,y0),min(1536,x0+624),min(1024,y0+672))),(max(0,-x0),max(0,-y0))); out.append(c)
    return out                                 # 칸 왼쪽 위 = (120,80)
HP=30                                          # 머리 그림 둘레 여백(흔들린 머리카락이 잘리지 않게)
def sway(hd,p):
    """머리카락 끝이 몸이 오르내리는 것을 늦게 따라온다. 얼굴과 귀는 그대로"""
    c=Image.new('RGBA',(hd.width+2*HP,hd.height+2*HP),(0,0,0,0)); c.paste(hd,(HP,HP)); a=np.asarray(c).astype(float)/255; a[...,:3]*=a[...,3:]
    Y,X=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(float); x,y=X-HP,Y-HP; r=np.hypot(x-226,y-214)
    tip=ss(92,196,r)*(1-ss(300,330,y))*(1-ss(228,262,x)*ss(120,160,y)); up=lambda q: G.hip_h(q)-G.hip_h(q-.10)
    uy=.50*up(p-.03)*tip*(.7+.3*ss(170,250,r)); ux=-.28*up(p-.09)*tip*np.where(y<150,1,.6); return img(warp(a,ux,uy))
def guide_head(i,hd,move=False):
    """안내 그림 i 번의 머리만(원본 해상도 620x760 자리)"""
    p=i/16; W,H=620,760; h=G.hip_h(p); hx,hy=GX,GY-h; lean=math.radians(13+1.5*math.sin(4*math.pi*p)); N=(hx+170*math.sin(lean),hy-170*math.cos(lean))
    nod=math.radians(3+1.6*math.sin(4*math.pi*(p-.05))); z=sway(hd,p) if move else Image.new('RGBA',(hd.width+2*HP,hd.height+2*HP),(0,0,0,0)); z.paste(hd,(HP,HP)) if not move else None
    r=z.rotate(-math.degrees(nod),resample=Image.BICUBIC,center=(G.NECK[0]+HP,G.NECK[1]+HP)); x,y=round(N[0]-G.NECK[0])-HP,round(N[1]-G.NECK[1]+4)-HP
    o=Image.new('RGBA',(W,H),(0,0,0,0)); o.alpha_composite(r.crop((max(0,-x),max(0,-y),min(r.width,W-x),min(r.height,H-y))),(max(0,x),max(0,y))); return o
def to_cell(im):
    """안내 그림 자리(620x760) → 공통 칸"""
    w,h=im.size; r=im.resize((round(w*S),round(h*S)),Image.LANCZOS); o=Image.new('RGBA',(CW,CH),(0,0,0,0)); x,y=round(PX-GX*S),round(FY-GY*S)
    o.paste(r.crop((max(0,-x),max(0,-y),min(r.width,CW-x),min(r.height,CH-y))),(max(0,x),max(0,y))); return o
def raw_cell(c):
    """원본 칸(384 폭 = 안내 549) → 공통 칸"""
    k=549/384*S; r=c.resize((round(c.width*k),round(c.height*k)),Image.LANCZOS); o=Image.new('RGBA',(CW,CH),(0,0,0,0))
    x,y=round(PX-GX*S+WIN[0]*S-120*k),round(FY-GY*S+WIN[1]*S-80*k); o.alpha_composite(r.crop((max(0,-x),max(0,-y),r.width,r.height)),(max(0,x),max(0,y))) if x<CW else None; return o
def align(a,ref,top,rng=26):
    """머리 부분(어두운 정도+모양)이 안내와 가장 잘 겹치는 크기와 자리"""
    def feat(im):
        z=np.asarray(im.resize((CW//2,CH//2),Image.BILINEAR)).astype(float)/255; return np.stack([z[...,3],z[...,3]*z[...,:3].mean(-1)],-1)
    R=feat(ref)[:top//2]; best=(1e9,)
    for sc in np.arange(.90,1.121,.02):
        w,h=round(CW*sc),round(CH*sc); z=a.resize((w,h),Image.BILINEAR); base=Image.new('RGBA',(CW,CH),(0,0,0,0)); ox,oy=round(PX*(1-sc)),round(FY*(1-sc)); base.paste(z.crop((max(0,-ox),max(0,-oy),min(w,CW-ox),min(h,CH-oy))),(max(0,ox),max(0,oy)))
        F=feat(base); f=[np.fft.rfft2(F[:top//2+20,:,k]*1.,(400,400)) for k in (0,1)]; g=[np.fft.rfft2(R[...,k],(400,400)) for k in (0,1)]
        cc=sum(np.fft.irfft2(g[k]*np.conj(f[k]),(400,400)) for k in (0,1)); cc=np.roll(cc,(rng//2,rng//2),(0,1))[:rng+1,:rng+1]; j=np.unravel_index(cc.argmax(),cc.shape); dy,dx=(j[0]-rng//2)*2,(j[1]-rng//2)*2
        m=nd.shift(F,(dy/2,dx/2,0),order=1)[:top//2]; e=((m-R)**2).sum()
        if e<best[0]: best=(e,sc,dx,dy)
    return best
def place(a,sc,dx,dy):
    w,h=round(CW*sc),round(CH*sc); z=a.resize((w,h),Image.LANCZOS); ox,oy=round(PX*(1-sc))+dx,round(FY*(1-sc))+dy; o=Image.new('RGBA',(CW,CH),(0,0,0,0)); o.paste(z.crop((max(0,-ox),max(0,-oy),min(w,CW-ox),min(h,CH-oy))),(max(0,ox),max(0,oy))); return o
TONES=((254,195,150),(253,210,54))                 # 살색, 노랑(남색과 망토는 이미 원본과 같다)
def palette(ims,y0):
    z=np.concatenate([np.asarray(i)[y0:].reshape(-1,4) for i in ims]).astype(float); z=z[z[:,3]>250][:,:3]; return [np.median(z[np.abs(z-c).max(1)<30],0) for c in np.array(TONES,float)]
def tone(im,have,want):
    """살색·노랑을 원본과 같은 색으로 살짝 옮긴다(명암은 그대로)"""
    a=np.array(im).astype(float); c=a[...,:3]; d=sum(np.exp(-((c-h)**2).sum(-1)/(2*32**2))[...,None]*(w-h) for h,w in zip(have,want)); a[...,:3]=np.clip(c+d,0,255); return Image.fromarray((a+.5).astype('uint8'))
def swap_head(fr,hd_cell):
    """그려진 머리를 지우고 원본 머리를 같은 자리에 얹는다"""
    a=np.array(fr).astype(float); h=np.array(hd_cell); m=h[...,3]>128; near=nd.binary_dilation(m,iterations=16)
    ys=np.where(m.any(1))[0]; low=ys.max()
    keep=np.zeros_like(m); keep[low-14:]=True                 # 목 아래(깃·브로치·어깨)는 그린 그림을 그대로 둔다
    core=nd.binary_erosion(m,iterations=2); er=near&~keep|core; a[er]=0
    return Image.alpha_composite(Image.fromarray(a.astype('uint8')),hd_cell)
def wrists(i):
    """밑그림 i 번의 두 손목 자리와 팔 방향(공통 칸)"""
    p=i/16; l=math.radians(13+1.5*math.sin(4*math.pi*p)); hx,hy=GX,GY-G.hip_h(p); up=lambda d,s:(hx+d*math.sin(l)+s*math.cos(l),hy-d*math.cos(l)+s*math.sin(l)); o={}
    for k,a,q in (('near',up(136,-6),p),('far',up(134,10),p+.5)):
        u=math.radians(-15-44*math.cos(2*math.pi*(q-.02))); g=u+math.radians(82-9*math.cos(2*math.pi*(q-.10))); x,y=a[0]+60*math.sin(u)+(68-HD.BACK)*math.sin(g),a[1]+60*math.cos(u)+(68-HD.BACK)*math.cos(g); o[k]=((PX+(x-GX)*S,FY+(y-GY)*S),math.degrees(g))
    return o
def five(i,f,hd,H,rec=None):
    """두 손을 다섯 손가락 손으로 바꿔 끼운다"""
    a=HD.pm(f); w=wrists(i); cell=lambda skip: HD.pm(to_cell(G.frame(i/16,hd,skip=skip)))
    for k,kind,mir in HD.kinds('run',i):
        if k=='far': a,_,r=HD.swap(a,H,*w[k],kind,mir,cell('far')[...,3]); hid='near far' if r['see']<.25 else 'near'
        else: a,_,r=HD.swap(a,H,*w[k],kind,mir,under=cell(hid))      # 먼 손이 다 가려졌으면 그것도 뺀 밑그림으로 메운다
        rec is None or rec.append((i,k,kind,r))
    return HD.un(a)
def main():
    side,A,B,out=sys.argv[1:5]; lock='--no-head' not in sys.argv; os.makedirs(out,exist_ok=True); hd=G.head_layer(side); raw=cells(A)+cells(B); res=[]; want=palette([Image.open(side).convert('RGBA')],340)
    for i,c in enumerate(raw):
        ref=to_cell(guide_head(i,hd)); a=raw_cell(c); top=int(np.where(np.array(ref)[...,3].any(1))[0].max()); e,sc,dx,dy=align(a,ref,top); print(i,'오차 %.0f 크기 %.2f 이동 %d,%d'%(e,sc,dx,dy)); res.append(place(a,sc,dx,dy))
    for k in (0,8):
        have=palette(res[k:k+8],250); print('색 차이',[(w-h).round().astype(int).tolist() for h,w in zip(have,want)]); res[k:k+8]=[tone(f,have,want) for f in res[k:k+8]]
    if '--no-hands' not in sys.argv: H=HD.load(os.path.dirname(side),os.path.dirname(A)); res=[five(i,f,hd,H) for i,f in enumerate(res)]
    for i,f in enumerate(res): (swap_head(f,to_cell(guide_head(i,hd,True))) if lock else f).save(f'{out}/run-{i:02d}.png')
    import json; json.dump(dict(view='side',fps=25,n=16,loop=0,stride=round(182/.36*S,1)),open(f'{out}/info.json','w'))      # stride: 한 바퀴에 땅이 지나가는 거리
if __name__=='__main__': main()
