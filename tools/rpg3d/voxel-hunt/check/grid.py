# 그림 여러 장을 한 장에: python3 grid.py 나올파일 칸수 그림들
import sys; from PIL import Image
out,n=sys.argv[1],int(sys.argv[2]); ims=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; w,h=ims[0].size; r=-(-len(ims)//n); o=Image.new('RGB',(w*n,h*r))
for i,m in enumerate(ims): o.paste(m,((i%n)*w,(i//n)*h))
if o.size[0]>2000: o=o.resize((2000,int(o.size[1]*2000/o.size[0])),Image.LANCZOS)
o.save(out,quality=88); print(o.size)
