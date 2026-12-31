from PIL import Image
import numpy as np, sys
r=np.asarray(Image.open('/mnt/project-files/rpg-3d/dot/reference/village-day.png').convert('RGB'),float); g=np.asarray(Image.open('/tmp/w/big_d.png').convert('RGB'),float)
def green(a): return (a[...,1]>=a[...,0]*.98)&(a[...,1]>a[...,2]*1.0)&(a.mean(-1)<190)
def red(a): return (a[...,0]>a[...,1]*1.9)&(a[...,0]>a[...,2]*1.8)&(a[...,0]>70)
def rock(a): return (a[...,2]>a[...,0]*1.02)&(a[...,2]>a[...,1]*1.02)&(a.mean(-1)<165)
def show(name,f,box,box2=None):
    out=[]
    for im,b in ((r,box),(g,box2 or box)):
        a=im[b[1]:b[3],b[0]:b[2]].reshape(-1,3); m=a[f(a)]; L=m@[.3,.59,.11]; o=np.argsort(L); n=len(o)
        out.append((n,' '.join('#%02x%02x%02x'%tuple(int(v) for v in m[o[int(n*p):int(n*p)+max(1,n//50)]].mean(0)) for p in (.03,.15,.3,.5,.7,.85,.95))))
    print(f'{name:8s} ref {out[0][0]:6d} {out[0][1]}\n{"":8s} me  {out[1][0]:6d} {out[1][1]}')
show('pine back',green,(600,0,920,260)); show('pine frnt',green,(340,860,700,1180)); show('maple R',red,(1820,0,2160,260)); show('maple L',red,(0,780,310,1100)); show('maple TL',red,(0,0,210,240))
show('cliff L',rock,(200,0,640,140)); show('cliff M',rock,(1000,0,1560,50)); show('cliff R',rock,(2100,0,2562,190)); show('cliff R1',rock,(1660,0,1860,160))
