#!/bin/bash
# arms.sh 초 체력곱 레벨 '씨앗들' '무기들' '가지들' '더할 것' → 무기마다 다섯 가지의 1분 처치 수와 데미지, 우두머리 무기의 몫(lShare %)을 견준다
cd /tmp/w; E="$7"; [ -z "$E" ] && E="{}"; B="$6"; [ -z "$B" ] && B="whirl quake gust dash gore"; O=/tmp/w/arms-$$.txt; python3 - "$1" "$2" "$3" "$4" "$5" "$B" "$E" > $O <<'PY'
import sys,json,subprocess
from concurrent.futures import ThreadPoolExecutor
sec,hp,lv,seeds,arms,limbs,more=sys.argv[1:]; more=json.loads(more); jobs=[(a,b,s) for s in seeds.split() for a in arms.split() for b in limbs.split()]
def go(j):
    a,b,s=j; k,_,en=a.partition('+'); o={**more,'wpn':k,**({'en':int(en)} if en else {})}
    t=subprocess.run(['node','builds.js',b,sec,hp,lv,s,json.dumps(o)],capture_output=True,text=True,timeout=150).stdout
    for l in t.splitlines():
        if l.startswith('{'): return json.dumps({'arm':a,**json.loads(l[:l.rindex('}')+1])})
with ThreadPoolExecutor(4) as p:
    for l in p.map(go,jobs):
        if l: print(l,flush=True)
PY
python3 - $O <<'PY'
import json,sys
from collections import defaultdict
g=defaultdict(list)
for l in open(sys.argv[1]): r=json.loads(l); g[r['arm'],r['who'].split(':')[0]].append(r)
L=['whirl','quake','gust','dash','gore']; A=list(dict.fromkeys(a for a,_ in g)); av=lambda a,b,k: sum(r[k] for r in g[a,b])/len(g[a,b]) if g[a,b] else 0
for k in ['kpm','dmg','lShare','lHit','lost']:
    print('%-7s'%k+''.join('%9s'%b for b in L)+'     mean  (x first)')
    for a in A:
        v=[av(a,b,k) for b in L]; m=sum(v)/len(v); w=[av(A[0],b,k) for b in L]; print('%-7s'%a[:7]+''.join('%9.1f'%x for x in v)+'%9.1f  '%m+(' '.join('%.2f'%(x/y) if y else '-' for x,y in zip(v,w)) if k in('kpm','dmg') else '')+('   from mean '+' '.join('%+.0f%%'%((x/m-1)*100) for x in v) if k in('kpm',) else ''))
PY
rm -f $O
