# 옛 나무와 새 나무를 나란히 찍어 견준다: bash pairs.sh 쪽 '쿼리' [x,z,yaw,r …]
cd /tmp/w; m=$1; q=$2; shift 2
(ROOT=/tmp/w/old timeout 100 node oldnew.js old $m "$q" "$@" 2>&1 | grep -v KHR | cut -c1-120) & (timeout 100 node oldnew.js new $m "$q" "$@" 2>&1 | grep -v KHR | cut -c1-120) & wait
python3 - "$m" <<'PY'
import sys,glob
from PIL import Image
import numpy as np
m=sys.argv[1]
for f in sorted(glob.glob(f'/tmp/w/on_old_{m}_*.png')):
    a,b=[np.asarray(Image.open(g).convert('RGB')).astype(int) for g in (f,f.replace('on_old','on_new'))]; d=np.abs(a-b).max(2); print(f.split('/')[-1],'다른 점',(d>2).sum(),'크게 다른 점',(d>24).sum(),'모두',d.size)
PY
