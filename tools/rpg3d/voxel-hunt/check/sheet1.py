# 그림 여러 장을 한 장에 늘어놓기: python3 sheet1.py 나올파일 칸 너비 이름…
import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open('/tmp/w/%s.png'%n).convert('RGB') for n in sys.argv[4:]]
h=int(ims[0].height*w/ims[0].width); rows=(len(ims)+cols-1)//cols; S=Image.new('RGB',(cols*w,rows*h))
for i,m in enumerate(ims): S.paste(m.resize((w,h),Image.LANCZOS),(i%cols*w,i//cols*h))
S.save('/tmp/w/'+out)
