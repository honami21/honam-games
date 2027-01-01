#!/bin/bash
# scenes.sh 목록 나올그림 칸너비: 목록의 장면을 넷씩 찍어 한 장으로
cd /tmp/w; xargs -P4 -d '\n' -I@@ bash -c 'IFS="|" read -r a b c d <<< "$1"; timeout 90 node artv.js "$a" "$b" "$c" "$d" 2>&1 | grep -v KHR | sed "s/^/$a /"' _ @@ < "$1"
python3 - "$1" "$2" "${3:-560}" <<'PY'
import sys,json,glob
from PIL import Image
L=[l.split('|') for l in open(sys.argv[1]).read().strip().split('\n')]; F=[f'/tmp/w/{a}{i}.png' for a,_,o,*_ in L for i in range(len(json.loads(o).get('at',[1,2,3])))]
W=int(sys.argv[3]); ims=[Image.open(f).convert('RGB') for f in F]; H=round(W*ims[0].height/ims[0].width); s=Image.new('RGB',(W*2,H*((len(ims)+1)//2)))
for i,m in enumerate(ims): s.paste(m.resize((W,H),Image.LANCZOS),((i%2)*W,(i//2)*H))
s.save(sys.argv[2],quality=88); print(s.size)
PY
