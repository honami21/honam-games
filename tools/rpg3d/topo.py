import numpy as np
from collections import defaultdict
class Topo:
    def __init__(s,F):
        s.F=F; s.vf=defaultdict(list); s.ef=defaultdict(list)
        for k,f in enumerate(F):
            for i,v in enumerate(f):
                s.vf[v].append(k); w=f[(i+1)%len(f)]; s.ef[(min(v,w),max(v,w))].append(k)
        s.nb=defaultdict(set)
        for a,b in s.ef: s.nb[a].add(b); s.nb[b].add(a)
    def next(s,a,b):
        """모서리 a->b 를 곧게 이어 가는 다음 꼭짓점(꼭짓점 b 에 면 4개일 때)"""
        fs=set(s.ef[(min(a,b),max(a,b))]); c=[w for w in s.nb[b] if w!=a and not (set(s.ef[(min(b,w),max(b,w))])&fs)]
        return c[0] if len(c)==1 and len(s.nb[b])==4 else None
    def loop(s,a,b,n=400):
        L=[a,b]
        while len(L)<n:
            c=s.next(L[-2],L[-1])
            if c is None or c==L[0]: break
            L.append(c)
        return L,(c is not None and c==L[0])
