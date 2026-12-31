# bash plants.sh 묶음 나올이름 [_far]
cd /tmp/w; P=$1; O=$2; T=$3; A="grass_a$T,grass_b$T,grass_c$T,daisy_a$T,daisy_b$T"; B="reed_a$T,reed_b$T,reed_c$T,bush_a$T,bush_b$T"
timeout 60 node thing.js pl1.png "pack=$P&n=$A&angs=0&px=400&w=2000&h=260&pitch=.326&low=.12&sh=1.2" & 
timeout 60 node thing.js pl2.png "pack=$P&n=$A&angs=.8&px=400&w=2000&h=260&pitch=.62&low=.2&sh=1.2" &
timeout 60 node thing.js pl3.png "pack=$P&n=$B&angs=0&px=400&w=2000&h=460&pitch=.326&low=.12&sh=1.2" &
timeout 60 node thing.js pl4.png "pack=$P&n=$B&angs=.8&px=400&w=2000&h=460&pitch=.62&low=.2&sh=1.2" & wait
python3 -c "
from PIL import Image
L=[Image.open(f'/tmp/w/pl{i}.png').convert('RGB') for i in (1,2,3,4)]
o=Image.new('RGB',(2000,sum(m.height for m in L)));y=0
for m in L: o.paste(m,(0,y)); y+=m.height
o.save('/tmp/w/$O.png')"
