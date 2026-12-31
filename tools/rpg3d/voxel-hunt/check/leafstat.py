"""그림과 첫 화면의 나뭇잎 빛깔 분포: python3 leafstat.py"""
from PIL import Image; import numpy as np
r=np.array(Image.open('/mnt/project-files/rpg-3d/dot/reference/village-day.png').convert('RGB')).astype(float); m=np.array(Image.open('/tmp/w/big_d.png').convert('RGB')).astype(float)
def st(A,b,f):
    p=A[b[1]:b[3],b[0]:b[2]].reshape(-1,3); p=p[f(p)]; l=p@[.3,.59,.11]; o=np.argsort(l); n=len(p); q=[p[o[int(n*a):int(n*b2)]].mean(0).round().astype(int).tolist() for a,b2 in ((0,.15),(.15,.4),(.4,.65),(.65,.88),(.88,1))]; return n,q
red=lambda p:(p[:,0]>p[:,1]*1.75)&(p[:,0]>p[:,2]*1.5)&(p[:,0]>70)
grn=lambda p:(p[:,1]>p[:,2]*1.02)&(p[:,1]>p[:,0]*.86)&(p[:,1]<175)
for n,b,f in (('단풍 오른쪽',(1880,0,2210,245),red),('단풍 왼아래',(0,900,300,1080),red),('소나무 위',(580,0,930,260),grn),('소나무 아래',(400,1020,700,1290),grn)):
    print(n); print('  그림',*st(r,b,f)); print('  복셀',*st(m,b,f))
