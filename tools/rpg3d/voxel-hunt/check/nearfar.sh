# bash reedcmp.sh 묶음 나올이름 : 억새 가까운 것과 먼 것을 멀리 있는 크기(1m=72점)와 크게(1m=300점) 나란히
P=$1; O=$2
timeout 60 node thing.js rc1.png "pack=$P&n=reed_a,reed_b,reed_c,reed_a_far,reed_b_far,reed_c_far&angs=0,.9&px=300&w=2000&h=420&pitch=.42&low=.2&sh=1.2" >/dev/null 2>&1 &
timeout 60 node thing.js rc2.png "pack=$P&n=reed_a,reed_b,reed_c,reed_a_far,reed_b_far,reed_c_far&angs=0,.9&px=60&w=400&h=84&pitch=.30&low=.2&sh=1.2" >/dev/null 2>&1 & wait
python3 -c "
from PIL import Image
a=Image.open('/tmp/w/rc1.png').convert('RGB'); b=Image.open('/tmp/w/rc2.png').convert('RGB'); b=b.resize((b.width*5,b.height*5),0)
o=Image.new('RGB',(2000,a.height+b.height)); o.paste(a,(0,0)); o.paste(b,(0,a.height)); o.save('/tmp/w/$O.png')"
