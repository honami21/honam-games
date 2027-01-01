# 두 묶음에서 이름이 같은 모형이 똑같은지: python3 packsame.py 앞.bin 뒤.bin
import gzip, json, struct, sys, numpy as np
def load(p):
    b=open(p,'rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); B=np.frombuffer(b,np.uint8)[4+n:]
    R=h['rects']; c=R['count']; r=B[R['at']:R['at']+R['bytes']]; lo=r[:3*c].reshape(3,c).astype(np.uint32); hi=r[3*c:6*c].reshape(3,c).astype(np.uint32); P=np.cumsum(lo|hi<<8,1)&65535; kwh=r[6*c:9*c].reshape(3,c)
    C=h['cells']; cells=B[C['at']:C['at']+C['bytes']].reshape(-1,C['count']); pal=B[h['pal']['at']:h['pal']['at']+h['pal']['bytes']].reshape(-1,3); return h,P,kwh,cells,pal,B
a,b=load(sys.argv[1]),load(sys.argv[2]); bad=[]; same=0
for n,v in b[0].items():
    if not isinstance(v,dict) or 'n' not in v: continue
    o=a[0].get(n)
    if not o: bad.append(n+' 없음'); continue
    f=lambda s,q:(s[1][:,q['at']:q['at']+q['n']],s[2][:,q['at']:q['at']+q['n']],s[3][:,q['base']:q['base']+q['cells']],s[4][q['pal']:q['pal']+q['cols']])
    ok=o['u']==v['u'] and all(x.shape==y.shape and (x==y).all() for x,y in zip(f(a,o),f(b,v)))
    if ok: same+=1
    else: bad.append(n)
print('같은 모형',same,'다른 모형',bad,'뺀 이름',len(set(a[0])-set(b[0])))
