"""MakeHuman(CC0) 기본 몸을 numpy 로 읽고 형태 조절값을 섞는다."""
import numpy as np, gzip, os, json, re
R='/tmp/pk/anny/anny/data/mpfb2/'
class MH:
    def __init__(s):
        V=[];UV=[];F=[];FT=[];G=[];g=None;groups={}
        for l in open(R+'3dobjs/base.obj'):
            if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
            elif l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
            elif l.startswith('g '): g=l.split()[1]; groups.setdefault(g,[])
            elif l.startswith('f '):
                a=[p.split('/') for p in l.split()[1:]]
                groups[g].append(len(F))
                F.append([int(p[0])-1 for p in a]); FT.append([int(p[1])-1 for p in a])
        s.V0=np.array(V); s.UV=np.array(UV); s.F=F; s.FT=FT; s.groups=groups; s.cache={}
    def target(s,name):
        if name in s.cache: return s.cache[name]
        p=None
        for q in (R+'targets/'+name+'.target.gz',R+'targets/'+name+'.target'):
            if os.path.exists(q): p=q
        if p is None: raise KeyError(name)
        op=gzip.open if p.endswith('.gz') else open
        I=[];D=[]
        with op(p,'rt') as f:
            for l in f:
                if l[0]=='#' or not l.strip(): continue
                a=l.split(); I.append(int(a[0])); D.append([float(x) for x in a[1:4]])
        s.cache[name]=(np.array(I,int),np.array(D).reshape(-1,3)); return s.cache[name]
    def mix(s,w,V=None):
        V=(s.V0 if V is None else V).copy()
        for k,a in w.items():
            if not a: continue
            I,D=s.target(k); V[I]+=a*D
        return V
    def names(s):
        out=[]
        for r,d,f in os.walk(R+'targets'):
            for x in f:
                if x.endswith('.target.gz') or x.endswith('.target'):
                    out.append(os.path.relpath(os.path.join(r,x),R+'targets').replace('.target.gz','').replace('.target',''))
        return sorted(out)
