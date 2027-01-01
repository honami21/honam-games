#!/usr/bin/env python3
# 같은 사냥을 낮과 밤에 시켜 견준다. nightday.py 초 레벨 씨앗,씨앗 '가지 가지' ['{"page":"paddy","at":[0,-12]}']
import json,os,subprocess,sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
here=os.path.dirname(os.path.abspath(__file__)); sec,lv,seeds,limbs=sys.argv[1:5]; more=json.loads(sys.argv[5]) if len(sys.argv)>5 else {}
def run(job):
    b,s,h=job; x={**more,'hour':h}
    if 'only' in x: x['tree']={b.split(':')[0]+'.m':x.pop('only')}
    o=subprocess.run(['node',here+'/builds.js',b,sec,str(x.pop('hpk',1)),lv,s,json.dumps(x)],capture_output=True,text=True,timeout=115).stdout
    return h,next((json.loads(l[:l.rindex('}')+1]) for l in o.splitlines() if l.startswith('{')),None)
g=defaultdict(list)
with ThreadPoolExecutor(4) as pool:
    for h,r in pool.map(run,[(b,s,h) for b in limbs.split() for s in seeds.split(',') for h in (9,20.1)]):
        if r is None: print('실패',h); continue
        for w in (r['who'],'모두'): g[(w,'밤' if h>12 else '낮')].append(r)
k=['kpm','per','dry','hold','dmg','lost','low','deaths','drank','near','exp','coin','full']; print('%-10s%3s'%('','n')+''.join('%8s'%x for x in k))
for w in sorted(g): print('%-8s%s%3d'%(w[0],w[1],len(g[w]))+''.join('%8s'%round(sum(r[x] for r in g[w])/len(g[w]),1) for x in k))
