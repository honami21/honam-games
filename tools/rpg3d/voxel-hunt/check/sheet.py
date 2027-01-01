import sys
from PIL import Image
out,cols,*n=sys.argv[1:]; cols=int(cols); ims=[Image.open(f'/tmp/w/{a}.png').convert('RGB') for a in n]; w,h=ims[0].size; rows=-(-len(ims)//cols); W=Image.new('RGB',(w*cols,h*rows))
for i,m in enumerate(ims): W.paste(m,((i%cols)*w,(i//cols)*h))
W.save(f'/tmp/w/{out}.png'); print(W.size)
