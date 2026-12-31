"""원화 읽기: 배경 떼기, 앞·옆·뒤 나누기, 줄마다 왼쪽·오른쪽 윤곽."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D='/mnt/project-files/rpg-3d/concept/'
def load(p): return np.asarray(Image.open(p if p.startswith('/') else D+p).convert('RGB')).astype(np.float32)/255
def mask(im,t=.045,shadow=True):
    """바탕(밝은 회색)과 다른 곳. 바닥 그림자는 색이 없는 어두운 회색이라 채도로 가려 낸다."""
    h,w=im.shape[:2]; b=np.r_[im[:6].reshape(-1,3),im[:,:4].reshape(-1,3),im[:,-4:].reshape(-1,3)]; bg=np.median(b,0)
    d=np.abs(im-bg).max(2); m=d>t
    if shadow:
        sat=im.max(2)-im.min(2); lum=im.mean(2); base=bg.max()-bg.min()
        soft=(np.abs(sat-base)<.03)&(lum>bg.mean()*.62)&(lum<bg.mean())   # 연한 그림자
        gy=nd.gaussian_gradient_magnitude(lum,1.5); m&=~(soft&(gy<.012))
    lab,n=nd.label(~m); edge=set(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])-{0}; out=np.isin(lab,list(edge)); m=~out
    m=nd.binary_opening(m,iterations=1); return m
def views(m,minpx=4000):
    lab,n=nd.label(nd.binary_dilation(m,iterations=2)); L=[]
    for i,s in enumerate(nd.find_objects(lab),1):
        k=(lab[s]==i)&m[s]; a=k.sum()
        if a>minpx: L.append((s[1].start,s,i,a))
    L.sort(); out=[]
    for x,s,i,a in L:
        k=np.zeros_like(m); k[s]=(lab[s]==i)&m[s]; out.append(k)
    return out
def extent(k):
    """줄마다 (왼쪽,오른쪽), 없으면 nan"""
    h,w=k.shape; any_=k.any(1); L=np.where(any_,k.argmax(1),np.nan); R=np.where(any_,w-1-k[:,::-1].argmax(1),np.nan); return L,R
if __name__=='__main__':
    im=load('sheet-c.png'); m=mask(im); vs=views(m); print(len(vs))
    for v in vs:
        ys,xs=np.where(v); print(xs.min(),xs.max(),ys.min(),ys.max(),v.sum())
    o=im.copy(); o[~m]=(1,0,1); Image.fromarray((o*255).astype(np.uint8)).save('/tmp/work/ref/mask_c.png')
