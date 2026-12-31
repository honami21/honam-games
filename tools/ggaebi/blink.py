# ChatGPT 가 그린 감은 눈 그림에서 눈 부분만 가져와 원본 옆모습에 붙인다. 눈 말고는 원본 그대로다.
# 쓰는 법: python3 blink.py side.png 감은눈.png out.png
import sys,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd, optimize as op
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from key import key
EYE=(244,198,292,260)          # 원본에서 눈이 있는 자리
FACE=(196,120,336,322)         # 맞춰 볼 얼굴 자리
def pm(im): a=np.asarray(im.convert('RGBA')).astype(float)/255; a[...,:3]*=a[...,3:]; return a
def white(a): return a[...,:3]+(1-a[...,3:])        # 흰 바탕에 놓은 모습
def sample(b,s,sy,dx,dy,X,Y): return np.stack([nd.map_coordinates(b[...,k],[(Y-dy)/sy,(X-dx)/s],order=1,mode='nearest') for k in range(3)],-1)
def fit(side,art):
    """눈을 뺀 얼굴이 원본과 가장 잘 겹치는 크기와 자리"""
    A=white(pm(side)); aw=np.array(art); ay,ax=np.where(aw[...,3]>128); sy,sx=np.where(np.array(side)[...,3]>128); s0=(sy.max()-sy.min())/(ay.max()-ay.min())
    k=max(1,int(round(1/s0/1.0))); B=white(pm(art)); B=np.stack([nd.gaussian_filter(B[...,c],.45/s0) for c in range(3)],-1)     # 줄여 읽을 때 거칠지 않게
    Y,X=np.mgrid[FACE[1]:FACE[3],FACE[0]:FACE[2]].astype(float); w=np.ones(Y.shape); w[(X>EYE[0]-3)&(X<EYE[2]+3)&(Y>EYE[1]-3)&(Y<EYE[3]+3)]=0; R=A[FACE[1]:FACE[3],FACE[0]:FACE[2]]
    def err(v,sig=0):
        z=sample(B,v[0],v[1],v[2],v[3],X,Y); return (np.abs(z-R).mean(-1)*w).sum()/w.sum()
    best=None
    for ds in np.arange(.94,1.061,.02):
        s=s0*ds; dx0=sx.min()-ax.min()*s; dy0=sy.max()-ay.max()*s
        for dx in range(-14,15,4):
            for dy in range(-14,15,4):
                e=err((s,s,dx0+dx,dy0+dy)); best=(e,(s,s,dx0+dx,dy0+dy)) if best is None or e<best[0] else best
    v=op.minimize(err,best[1],method='Nelder-Mead',options=dict(initial_simplex=[best[1]]+[tuple(np.array(best[1])+d) for d in ([.01,0,-2,0],[0,.01,0,-2],[0,0,2,0],[0,0,0,2])],xatol=1e-4,fatol=1e-6,maxiter=600)); return v.x,v.fun,B
def patch(side,art):
    side=side.convert('RGBA'); art=key(art)[0] if art.mode!='RGBA' or art.getextrema()[3][0]>0 else art
    v,e,B=fit(side,art); print('크기 %.4f %.4f 이동 %.1f %.1f 얼굴 차이 %.4f'%(*v,e)); H,W=side.height,side.width; Y,X=np.mgrid[0:H,0:W].astype(float); N=sample(B,*v,X,Y); O=np.asarray(side).astype(float)/255
    box=np.zeros((H,W),bool); box[EYE[1]-4:EYE[3]+4,EYE[0]-6:EYE[2]+5]=True
    skin=lambda z: (np.abs(z-np.array([254,195,151])/255).max(-1)<.13)
    ring=box&skin(O[...,:3])&skin(N); off=(O[...,:3]-N)[ring]; off=np.median(off,0); N=np.clip(N+off,0,1); print('살색 차이',(off*255).round(1))
    old=box&~skin(O[...,:3]); new=box&~skin(N)
    lab,n=nd.label(old); keep=np.zeros_like(old)                    # 눈에 이어진 것만(머리카락·눈썹 제외)
    for z in (old,new):
        lab,n=nd.label(z); 
        for i in range(1,n+1):
            ys,xs=np.where(lab==i); 
            if len(ys)>6 and EYE[0]-2<=xs.mean()<=EYE[2]+2 and EYE[1]<=ys.mean()<=EYE[3] and ys.min()>EYE[1]-4 and xs.max()<EYE[2]+4: keep|=lab==i
    m=nd.binary_dilation(nd.binary_fill_holes(keep),iterations=3); m=nd.gaussian_filter(m.astype(float),1.0)[...,None]
    R=O.copy(); R[...,:3]=O[...,:3]*(1-m)+N*m; return Image.fromarray((R*255+.5).astype('uint8'))
if __name__=='__main__': patch(Image.open(sys.argv[1]),Image.open(sys.argv[2])).save(sys.argv[3])
