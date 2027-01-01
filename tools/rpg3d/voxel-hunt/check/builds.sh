#!/bin/bash
# builds.sh 초 체력곱 레벨 씨앗 '더할것' → 열다섯 가지를 넷씩 나란히 돌려 표로
cd /tmp/w; E="$5"; [ -z "$E" ] && E="{}"; for b in whirl:0 whirl:1 whirl:2 quake:0 quake:1 quake:2 gust:0 gust:1 gust:2 dash:0 dash:1 dash:2 gore:0 gore:1 gore:2; do echo $b; done | xargs -P4 -I@@ timeout 100 node builds.js @@ "$1" "$2" "$3" "$4" "$E" 2>&1 | grep '^{' > "/tmp/w/b-$2-$3-$4.txt"
python3 - "$2-$3-$4" <<'PY'
import json,sys
rows=[json.loads(l[:l.rindex('}')+1]) for l in open(f'/tmp/w/b-{sys.argv[1]}.txt')]; rows.sort(key=lambda r:['whirl','quake','gust','dash','gore'].index(r['who'].split(':')[0])*9+int(r['who'][-1]))
k=['kpm','per','cast','dry','hold','dmg','lost','low','deaths','drank','rush','near']; print('%-8s'%sys.argv[1]+''.join('%8s'%x for x in k))
for r in rows: print('%-8s'%r['who']+''.join('%8s'%r[x] for x in k))
m=sum(r['kpm'] for r in rows)/max(1,len(rows)); print('mean',round(m,1),{g:round(sum(r['kpm'] for r in rows if r['who'].startswith(g))/3/m,2) for g in ['whirl','quake','gust','dash','gore']})
PY
