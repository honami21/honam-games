"""그림을 모형에 입힌다: 앞·옆·뒤 그림을 각 방향에서 비추어 UV 그림판에 옮긴다."""
import numpy as np
from PIL import Image
from kit import *
REF='/tmp/work/r/'
_c={}
def ref(n):
    if n not in _c: _c[n]=np.asarray(Image.open(REF+n+'.png').convert('RGB')).astype(np.float32)/255
    return _c[n]
def save(im,path,q=None): Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8)).save(path,**({'quality':q} if q else {}))
def ink(im,x0,x1,bg=None,t=.05,y0=0,y1=None):
    """바탕(회색)이 아닌 곳을 가장자리 색으로 채워 넣어, 윤곽 밖을 찍어도 회색이 묻지 않게 한다"""
    from scipy import ndimage as nd
    a=im[y0:y1,x0:x1].copy(); b=np.median(np.r_[a[:4].reshape(-1,3),a[:,:3].reshape(-1,3),a[:,-3:].reshape(-1,3)],0) if bg is None else np.array(bg); m=np.abs(a-b).max(2)>t; lab,n=nd.label(~m); e=set(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])-{0}; m=~np.isin(lab,list(e)); m=nd.binary_opening(m,iterations=2); m=nd.binary_erosion(m,iterations=3); d,i=nd.distance_transform_edt(~m,return_indices=True); a=a[i[0],i[1]]; return a,m
