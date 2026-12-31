"""첫 화면을 바둑판으로 나눠 밝기와 빛깔의 비를 본다: python3 gridcmp.py d|n [가로 세로]"""
import sys, numpy as np
from PIL import Image
w=sys.argv[1]; nx,ny=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (14,7)
a=np.array(Image.open('/tmp/w/big_%s.png'%w).convert('RGB')).astype(float); r=np.array(Image.open('/mnt/project-files/rpg-3d/dot/reference/village-%s.png'%('day' if w=='d' else 'night')).convert('RGB')).astype(float)
H,W=r.shape[:2]; a=a[:H,:W]; lum=lambda q:(q@[.3,.59,.11])
print('밝기 비(복셀/그림)와 그림 밝기')
for j in range(ny):
    row=[]
    for i in range(nx):
        s=(slice(j*H//ny,(j+1)*H//ny),slice(i*W//nx,(i+1)*W//nx)); p,q=lum(r[s]).mean(),lum(a[s]).mean(); row.append('%4.2f(%3d)'%(q/p,p))
    print(' '.join(row))
m=lambda q:q.reshape(-1,3).mean(0)
print('전체 평균 그림',m(r).round(),'복셀',m(a).round(),'비',(m(a)/m(r)).round(2))
