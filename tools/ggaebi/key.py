# 한 가지 색 배경(초록·자홍)을 투명하게 지운다. 테두리에서만 배경색을 덜어내고 안쪽 색(노랑 줄무늬 등)은 그대로 둔다.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def key(im,rim=4.0):
    a=np.asarray(im.convert('RGB')).astype(float)
    b=np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3),a[:,:6].reshape(-1,3),a[:,-6:].reshape(-1,3)]); K=np.median(b,0)
    green=K[1]>K[0]
    f=(lambda z: z[...,1]-np.maximum(z[...,0],z[...,2])) if green else (lambda z: np.minimum(z[...,0],z[...,2])-z[...,1])
    al=1-np.clip(f(a)/(f(K)*.97),0,1)                       # 배경색이 섞인 만큼 투명하게
    d=nd.distance_transform_edt(al>.12); al[(d>rim)&(f(a)<f(K)*.12)]=1          # 안쪽은 건드리지 않는다(좁은 틈에 낀 배경색은 지운다)
    al=np.clip((al-.06)/.90,0,1); A=al[...,None]
    c=np.where(A>=.999,a,np.clip((a-(1-A)*K)/np.maximum(A,.05),0,255))
    solid=(al>=.999)&(d>1.5); _,(iy,ix)=nd.distance_transform_edt(~solid,return_indices=True); t=np.clip(A*2.5-.5,0,1); c=c*t+a[iy,ix]*(1-t)   # 아주 옅은 테두리는 가까운 안쪽 색
    o=np.concatenate([c,A*255],-1); o[al<=0]=0
    return Image.fromarray((o+.5).clip(0,255).astype('uint8')),tuple(int(x) for x in K)
if __name__=='__main__':
    im,K=key(Image.open(sys.argv[1])); im.save(sys.argv[2]); print('배경색',K)
