#!/bin/bash
# 직업의 갈래마다 1분에 잡는 수의 평균: [CLS=bow|mage] [PAR=4] bash limbs.sh "갈래:변형 …" "씨앗 …" 초 레벨 '{"page":"paddy"}'
limbs="$1"; seeds="$2"; sec="${3:-60}"; lv="${4:-8}"; more="${5:-{\"page\":\"paddy\"\}}"; out=/tmp/w/limbs_$$.txt; : > $out
for s in $seeds; do for l in $limbs; do echo "$l $s"; done; done | xargs -P${PAR:-4} -L1 bash -c 'CLS=${CLS:-bow} timeout 100 node /tmp/w/builds.js $0 '"$sec"' 1 '"$lv"' $1 '"'$more'"' 2>&1 | grep "^{\|ERR\|rror" | cut -c1-420 >> '"$out"
python3 - "$out" <<'PY'
import sys,json,re,collections
d=collections.OrderedDict(); bad=[]
for l in open(sys.argv[1]):
    m=re.match(r'(\{.*?\})\s',l)
    try: j=json.loads(l[:l.rindex('}')+1])
    except Exception: bad.append(l[:200]); continue
    if 'kpm' not in j: bad.append(l[:200]); continue
    d.setdefault(j['who'],[]).append(j)
for k in sorted(d):
    v=d[k]; n=len(v); a=lambda x:sum(j[x] for j in v)/n
    print(f"{k:10s} n{n} kpm {a('kpm'):6.1f} ({min(j['kpm'] for j in v):.0f}~{max(j['kpm'] for j in v):.0f}) per {a('per'):4.1f} cast {a('cast'):4.0f} dry {a('dry'):5.0f} hold {a('hold'):3.0f} dmg {a('dmg'):6.0f} lost {a('lost'):4.0f} low {a('low'):3.0f} dead {a('deaths'):.1f} call {a('rush'):.1f} rope {a('rope'):.1f} gods {a('gods'):.1f} near {a('near'):.1f} exp {a('exp'):.0f} coin {a('coin'):.0f}")
for b in bad[:5]: print('BAD',b)
PY
