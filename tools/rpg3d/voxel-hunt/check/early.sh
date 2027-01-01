#!/bin/bash
# early.sh 초 체력곱 레벨 씨앗 점수: 주력에만 점수를 찍은 처음의 모습
cd /tmp/w; for k in whirl quake gust dash gore; do echo $k; done | xargs -P4 -I@@ timeout 100 node builds.js @@ "$1" "$2" "$3" "$4" "{\"tree\":{\"@@.m\":$5},\"en\":0}" 2>&1 | grep '^{' | python3 -c "
import json,sys
k=['kpm','per','cast','dry','hold','dmg','lost','low','deaths','drank','rush','near']; print('%-8s'%'early'+''.join('%8s'%x for x in k))
for l in sorted(sys.stdin): r=json.loads(l[:l.rindex('}')+1]); print('%-8s'%r['who']+''.join('%8s'%r[x] for x in k))"
