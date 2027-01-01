#!/bin/bash
# lordarm.sh 쪽(field|paddy) 레벨 '씨앗들' '무기들' '더할 것' → 무기마다 다섯 가지가 우두머리를 쓰러뜨리는 데 걸린 초와 우두머리 무기의 몫(lShare %)
cd /tmp/w; python3 - "$1" "$2" "$3" "$4" "${5:-{\}}" <<'PY'
import sys,json,subprocess
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
page,lv,seeds,arms,more=sys.argv[1:]; more=json.loads(more); L=['whirl','quake','gust','dash','gore']; jobs=[(a,b,s) for s in seeds.split() for a in arms.split() for b in L]
def go(j):
    a,b,s=j; k,_,en=a.partition('+'); o={**more,'wpn':k,**({'en':int(en)} if en else {})}
    t=subprocess.run(['node','lordb.js',page,b,s,lv,json.dumps(o)],capture_output=True,text=True,timeout=150).stdout
    return next(((a,b,json.loads(l)) for l in t.splitlines() if l.startswith('{')),None)
g=defaultdict(list)
with ThreadPoolExecutor(4) as p:
    for r in p.map(go,jobs):
        if r: g[r[0],r[1]].append(r[2])
A=arms.split()
for k in ['win','lShare','lost','deaths']:
    print('%-9s'%k+''.join('%9s'%b for b in L)+'     mean')
    for a in A:
        v=[sum((r[k] if r[k] is not None else 999) for r in g[a,b])/max(1,len(g[a,b])) for b in L]; w=[sum((r[k] if r[k] is not None else 999) for r in g[A[0],b])/max(1,len(g[A[0],b])) for b in L]
        print('%-9s'%a[:9]+''.join('%9.1f'%x for x in v)+'%9.1f  '%(sum(v)/5)+(' '.join('%.2f'%(x/y) if y else '-' for x,y in zip(v,w)) if k=='win' else ''))
PY
