# 다섯 갈래를 나란히: ./tb5.sh '{더할 것}' 씨앗…
x="$1"; shift; seeds=$(echo "$@" | tr ' ' ','); i=0
for l in whirl quake gust dash gore; do (REAL=1 timeout 280 node play.js trialbot.js 400 240 1 '' "{\"who\":\"whirl\",\"limb\":\"$l\",\"seeds\":[$seeds]${x:+,$x}}" 2>&1 | grep -v KHR | python3 -c "
import sys,json
for l in sys.stdin:
    try: d=json.loads(l)
    except Exception: print('$l',l.strip()[:300]); continue
    print('$l', '통과' if d['pass'] else '쓰러짐 %d초'%d['at'],'잡은 수',d['kills'],'가장 낮은 HP',str(d['low'])+'%','받은 아픔',d['took'],'(%.1f배)'%(d['took']/d['full']),'물약',d['drank'])
") & i=$((i+1)); done; wait
