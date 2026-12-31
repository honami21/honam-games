# bash trees.sh 나올이름 : 단풍나무와 소나무를 첫 화면 각도와 놀이 각도에서 (위 줄은 그림)
cd /tmp/w; O=$1; P=/w/pt/people.bin
timeout 60 node thing.js tr1.png "pack=$P&n=maple%2Bmaple_leaf,pine%2Bpine_leaf&angs=0&px=118&w=1200&h=640&pitch=.326&low=.1&sh=2.4" &
timeout 60 node thing.js tr2.png "pack=$P&n=maple%2Bmaple_leaf,pine%2Bpine_leaf&angs=.9&px=118&w=1200&h=640&pitch=.62&low=.1&sh=2.4" & wait
python3 - <<P
from PIL import Image
r=Image.open('/mnt/project-files/rpg-3d/dot/reference/village-day.png').convert('RGB')
o=Image.new('RGB',(1900,1280)); a=r.crop((0,770,330,1290)); o.paste(a.resize((406,640),0),(1200,0)); b=r.crop((340,860,700,1290)); o.paste(b.resize((536,640),0),(1300,640))
for i in (1,2): o.paste(Image.open(f'/tmp/w/tr{i}.png').convert('RGB'),(0,(i-1)*640))
o.save('/tmp/w/$O.png')
P
