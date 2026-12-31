# 표정 그림을 부탁할 밑그림: 원본 머리를 3칸x2줄로 똑같이 늘어놓는다. ChatGPT 는 얼굴만 바꿔 그리고, 우리는 그 얼굴만 원본 머리에 옮긴다.
# 쓰는 법: python3 faces.py guide폴더 out/   → out/faces-front.png, out/faces-side.png
import sys,os
import numpy as np
from PIL import Image,ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G
CUT_F=[(0,0),(423,0),(423,312),(300,306),(286,308),(268,316),(252,320),(234,321.5),(214,322),(194,321.5),(176,320),(160,316),(142,308),(128,306),(0,312)]
def cut(im,poly):
    im=im.convert('RGBA'); W,H=im.size; m=Image.new('L',(W*4,H*4),0); ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in poly],fill=255); m=np.array(m.resize((W,H),Image.LANCZOS)); a=np.array(im); a[...,3]=(a[...,3].astype(int)*m//255).astype('uint8'); return Image.fromarray(a)
def head(d,view): return cut(Image.open(f'{d}/front.png'),CUT_F) if view=='front' else G.head_layer(f'{d}/side.png')
CELL=512; LAY={'front':(1.24,(214,168)),'side':(1.40,(184,172))}     # 확대, 칸 한가운데에 놓을 원본 자리
def place(view,i): k,(cx,cy)=LAY[view]; return k,i%3*CELL+CELL/2-cx*k,i//3*CELL+CELL/2-cy*k
# ---- 돌아온 표정 그림에서 얼굴만 원본 머리에 옮기기 ----
NAMES={'front':('half','closed','laugh','sad','think','greet'),'side':('pain','dizzy','effort','shout','happy','surprise')}
IN={'front':[(134,196),(146,176),(166,160),(196,158),(222,222),(252,158),(276,164),(290,182),(299,210),(298,262),(290,288),(268,306),(240,315),(214,317.5),(188,315),(160,306),(138,288),(131,262),(130,214)],
    'side':[(236,176),(262,160),(284,170),(296,204),(312,204),(312,236),(328,240),(330,262),(327,288),(312,306),(290,318),(262,322),(236,318),(226,300),(228,262),(232,214)]}
def poly(size,pts,q=4): m=Image.new('L',(size[0]*q,size[1]*q),0); ImageDraw.Draw(m).polygon([(x*q,y*q) for x,y in pts],fill=255); return np.asarray(m.resize(size,Image.LANCZOS)).astype(float)/255
def pm(im): a=np.asarray(im.convert('RGBA')).astype(float)/255; a[...,:3]*=a[...,3:]; return a
def transplant(base,cell,view,i):
    """cell: 초록을 지운 한 칸(RGBA). 머리카락·귀·얼굴 테두리가 원본과 겹치게 맞춘 뒤, 달라진 얼굴 부분만 옮긴다"""
    from scipy import ndimage as nd, optimize as op
    k,x0,y0=place(view,i); x0-=i%3*CELL; y0-=i//3*CELL; O=pm(base); B=pm(cell); B=np.stack([nd.gaussian_filter(B[...,c],.38*k) for c in range(4)],-1); H,W=O.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype(float); inside=poly((W,H),IN[view]); fit=(O[...,3]>.5)&(nd.binary_dilation(inside>.5,iterations=3)==0); fit=nd.binary_dilation(fit,iterations=4)&(inside<.5)
    fy,fx=np.where(fit); fy,fx=fy[::7].astype(float),fx[::7].astype(float); R=O[fy.astype(int),fx.astype(int)]
    def at(v,y,x): return np.stack([nd.map_coordinates(B[...,c],[y*v[1]+v[3],x*v[0]+v[2]],order=1,mode='constant') for c in range(4)],-1)
    err=lambda v:np.abs(at(v,fy,fx)-R).mean(); best=min(((err((k*z,k*z,x0+dx+(1-z)*k*W/2,y0+dy+(1-z)*k*170)),(k*z,k*z,x0+dx+(1-z)*k*W/2,y0+dy+(1-z)*k*170)) for z in (.97,.985,1.,1.015,1.03) for dx in range(-12,13,4) for dy in range(-12,13,4)),key=lambda q:q[0]); v=op.minimize(err,best[1],method='Nelder-Mead',options=dict(initial_simplex=[best[1]]+[tuple(np.array(best[1])+d) for d in ([.012,0,-2,0],[0,.012,0,-2],[0,0,2.5,0],[0,0,0,2.5])],maxiter=500,xatol=1e-4,fatol=1e-7)); v,e=v.x,v.fun
    N=at(v,Y.ravel(),X.ravel()).reshape(H,W,4); skin=lambda z:np.abs(z[...,:3]-np.array([254,195,151])/255).max(-1)<.12; ring=(inside>.9)&skin(O)&skin(N); off=np.median((O-N)[ring],0)[:3] if ring.sum()>50 else np.zeros(3)
    N[...,:3]=np.clip(N[...,:3]+off*np.exp(-(np.abs(N[...,:3]-np.array([254,195,151])/255).max(-1)/.22)**2)[...,None],0,1); d=np.abs(N-O).max(-1)>.10; m=nd.binary_opening(d&(inside>.5),iterations=1); m=nd.binary_fill_holes(nd.binary_dilation(m,iterations=4)); m=np.minimum(nd.gaussian_filter(m.astype(float),1.1),np.clip(nd.gaussian_filter(inside,1.2)*1.3-.15,0,1))[...,None]
    o=O*(1-m)+N*m; al=o[...,3:]; return Image.fromarray((np.clip(np.concatenate([np.where(al>1e-4,o[...,:3]/np.maximum(al,1e-4),0),al],-1),0,1)*255+.5).astype('uint8')),v,e
def load(d,raw,cache=None):
    """{보는 쪽:{표정:머리 그림}}. raw 폴더의 faces-front.png, faces-side.png, eye-half.png, eye-closed.png 를 쓴다"""
    from key import key
    from concurrent.futures import ProcessPoolExecutor
    import blink,glob
    src=glob.glob(raw+'/faces-*.png')+glob.glob(raw+'/eye-*.png'); old=glob.glob(cache+'/*.png') if cache else []
    if old and min(map(os.path.getmtime,old))>max(map(os.path.getmtime,src+[__file__])):                 # 이미 만들어 둔 것
        H={}
        for f in old: v,n=os.path.basename(f)[:-4].split('-'); H.setdefault(v,{})[n]=Image.open(f).convert('RGBA')
        return H
    H={'front':{'base':head(d,'front')},'side':{'base':head(d,'side')}}
    for v in H:
        f=f'{raw}/faces-{v}.png'
        if not os.path.exists(f): continue
        im=key(Image.open(f))[0]
        if im.size!=(CELL*3,CELL*2): im=im.resize((CELL*3,CELL*2),Image.LANCZOS)
        with ProcessPoolExecutor(min(4,os.cpu_count() or 1)) as ex: R=list(ex.map(transplant,[H[v]['base']]*6,[im.crop((i%3*CELL,i//3*CELL,(i%3+1)*CELL,(i//3+1)*CELL)) for i in range(6)],[v]*6,range(6)))
        for n,(z,q,e) in zip(NAMES[v],R): H[v][n]=z; print(f'표정 {v} {n}: 크기 {q[0]/LAY[v][0]:.3f} {q[1]/LAY[v][0]:.3f} 차이 {e:.4f}')
    side=Image.open(f'{d}/side.png').convert('RGBA')
    for n in ('half','closed'):
        if os.path.exists(f'{raw}/eye-{n}.png'): blink.patch(side,Image.open(f'{raw}/eye-{n}.png')).save(f'/tmp/_eye.png'); H['side'][n]=G.head_layer('/tmp/_eye.png')
    if cache:
        os.makedirs(cache,exist_ok=True)
        for v in H:
            for n,im in H[v].items(): im.save(f'{cache}/{v}-{n}.png')
    return H
def eyes_of(a,b,view):
    """a 의 얼굴에서 눈만 b 의 눈으로(눈 깜박일 때 입이 바뀌지 않게)"""
    W,H=a.size; y=np.arange(H)[:,None]; cut_=264 if view=='front' else 262; m=(np.clip((cut_-y)/5+.5,0,1)[...,None]*255).astype('uint8'); m=Image.fromarray(np.repeat(m[...,0],W,1)); return Image.composite(b,a,m)
def eyes_on(full,base,h):
    """온몸 그림에 표정 머리(h)의 눈만 옮긴다(앞모습 눈 깜박임)"""
    a=np.array(full.convert('RGBA')); b=np.array(base); h=np.array(eyes_of(base,h,'front')); d=np.abs(h.astype(int)-b.astype(int)).max(-1)>2; a[d]=h[d]; return Image.fromarray(a)
if __name__=='__main__':
    d,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True)
    for v in ('front','side'):
        h=head(d,v); o=Image.new('RGB',(CELL*3,CELL*2),(0,255,0))
        for i in range(6): k,x,y=place(v,i); z=h.resize((round(h.width*k),round(h.height*k)),Image.LANCZOS); o.paste(z,(round(x),round(y)),z)
        o.save(f'{out}/faces-{v}.png')
