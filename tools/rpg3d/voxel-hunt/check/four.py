import sys
from PIL import Image
out,k,*n=sys.argv[1:]; ims=[Image.open(f'/tmp/w/{i}.png').convert('RGB') for i in n]; W,H=ims[0].size; c=2
o=Image.new('RGB',(W*c,H*((len(ims)+1)//2)))
for j,im in enumerate(ims): o.paste(im,((j%c)*W,(j//c)*H))
k=float(k); o.resize((int(o.width*k),int(o.height*k)),Image.LANCZOS).save(f'/tmp/w/{out}.png')
