#!/bin/bash
# some.sh 초 체력곱 레벨 '씨앗들' '가지들' '더할것' → 고른 것만 넷씩 나란히 돌려 평균을 낸다
cd /tmp/w; E="$6"; [ -z "$E" ] && E="{}"; O=/tmp/w/some-$$.txt; for s in $4; do for b in $5; do echo "$b $s"; done; done | xargs -P4 -L1 bash -c 'timeout 100 node builds.js "$5" "$1" "$2" "$3" "$6" "$4"' _ "$1" "$2" "$3" "$E" 2>&1 | grep '^{' > $O
python3 - $O <<'PY'
import json,sys
from collections import defaultdict
g=defaultdict(list)
for l in open(sys.argv[1]): r=json.loads(l[:l.rindex('}')+1]); g[r['who']].append(r)
k=['kpm','per','cast','dry','hold','dmg','lost','low','deaths','drank','rush','near']; print('%-8s%3s'%('','n')+''.join('%8s'%x for x in k))
for w in sorted(g,key=lambda r:['whirl','quake','gust','dash','gore'].index(r.split(':')[0])*9+int(r[-1])): print('%-8s%3d'%(w,len(g[w]))+''.join('%8s'%round(sum(r[x] for r in g[w])/len(g[w]),1) for x in k))
b=defaultdict(list)
for w in g: b[w.split(':')[0]]+=[r['kpm'] for r in g[w]]
print({x:round(sum(v)/len(v),1) for x,v in b.items()})
PY
rm -f $O
