"""그림과 복셀 첫 화면의 같은 자리를 나란히 크게: python3 zoomat.py 나올파일 n|d 배율 x0,y0,x1,y1 ..."""
import sys
from PIL import Image
out,w,k=sys.argv[1],sys.argv[2],float(sys.argv[3]); R=[tuple(map(int,a.split(','))) for a in sys.argv[4:]]
a=Image.open('/tmp/w/big_%s.png'%w).convert('RGB'); r=Image.open('/mnt/project-files/rpg-3d/dot/reference/village-%s.png'%('day' if w=='d' else 'night')).convert('RGB')
W=max(int((b[2]-b[0])*k) for b in R); H=sum(int((b[3]-b[1])*k)+8 for b in R); o=Image.new('RGB',(W*2+10,H),(30,30,30)); y=0
for b in R:
    s=(int((b[2]-b[0])*k),int((b[3]-b[1])*k)); o.paste(r.crop(b).resize(s,0),(0,y)); o.paste(a.crop(b).resize(s,0),(W+10,y)); y+=s[1]+8
o.save(out)
