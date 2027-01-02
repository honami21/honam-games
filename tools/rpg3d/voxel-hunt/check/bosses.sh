# 다섯 가지가 우두머리 하나를 잡는 시간: bash bosses.sh field|paddy 레벨 '{추가}' 씨앗…
# 궁수: CLS=bow LIMBS="rain pierce fan trap hawk" bash bosses.sh …
cd /tmp/w; page=$1; lv=$2; more=$3; shift 3
for s in "$@"; do for l in ${LIMBS:-whirl quake gust dash gore}; do echo "$l $s"; done; done | xargs -P ${PAR:-4} -L 1 bash -c 'timeout 100 node lordb.js '$page' $0 $1 '$lv' '"'$more'"' 2>&1 | grep win | sed "s/^/$1 /"' | python3 -c "
import sys,json,collections
r=collections.defaultdict(list)
for l in sys.stdin:
    s,j=l.split(' ',1); j=json.loads(j); r[j['who'].split(':')[0]].append(j)
ok=lambda v:[x['win'] for x in v if x['win']]
for k in r:
    v=r[k]; w=ok(v); print(f'{k:6} 잡는 초', w, '평균', round(sum(w)/len(w),1) if w else None, '못 잡음', sum(1 for x in v if not x['win']), '주력(닿음)', [str(x['casts'])+'('+str(x['landed'])+')' for x in v], '주력의 몫%', [x['skill'] for x in v], '잃은 HP%', [x['lost'] for x in v], '물약', [x['drank'] for x in v])
"
