# 묶음 속 칸의 그늘을 세어, 빛이 거의 안 드는(안 보일) 칸이 얼마나 되는지: python3 packstat.py 묶음
import sys,gzip,json,struct,numpy as np
b=gzip.open(sys.argv[1]).read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); base=4+n; c=h['cells']; N=c['count']; a=np.frombuffer(b,np.uint8,c['bytes'],base+c['at']).reshape(8,N)
c0=a[3]&127; nx=np.append(c0[1:],0); ends=np.zeros(N,bool)
ms=[(k,v) for k,v in h.items() if isinstance(v,dict) and 'cells' in v and 'n' in v]
for k,v in ms: ends[v['base']+v['cells']-1]=True
n0=np.where(ends,0,nx); d=(a[5]+c0)&255; c3n=np.append(a[5][1:],0); n3=np.where(ends,0,(c3n+n0)&255); c1=(a[4]+n0)&255; c2=(a[6]+n3)&255
top=np.maximum.reduce([c0,c1,c2,d]); mean=(c0.astype(int)+c1+c2+d)/4
print('칸',N,'모두 0',(top==0).mean().round(3),'1 이하',(top<=1).mean().round(3),'2 이하',(top<=2).mean().round(3),'3 이하',(top<=3).mean().round(3))
hist=np.bincount(top,minlength=18)/N; print(' '.join(f'{i}:{x:.3f}' for i,x in enumerate(hist)))
rows=sorted(((v['cells'],k,(top[v['base']:v['base']+v['cells']]<=2).mean()) for k,v in ms),reverse=True)[:16]
for r in rows: print('  %-18s %8d 어두운 몫 %.2f'%(r[1],r[0],r[2]))
