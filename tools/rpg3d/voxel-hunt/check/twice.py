import sys,glob,os,numpy as np
from PIL import Image
names=sys.argv[1:] or sorted({os.path.basename(f)[2:-6] for f in glob.glob('/tmp/w/c_*_b.png')})
tiles=[]
for n in names:
    a=np.asarray(Image.open(f'/tmp/w/c_{n}_a.png').convert('RGB')).astype(int);b=np.asarray(Image.open(f'/tmp/w/c_{n}_b.png').convert('RGB')).astype(int)
    d=np.abs(a-b).max(2);print(f'{n:5} >2:{(d>2).mean()*100:6.2f}%  >8:{(d>8).mean()*100:6.3f}%  >32:{(d>32).mean()*100:6.3f}%  max {d.max()}  mean {d.mean():.3f}  signed {(b-a).mean():+.3f}')
    h=np.clip(d*6,0,255).astype('uint8');t=Image.fromarray(h).resize((640,360));tiles.append((n,Image.fromarray(b.astype('uint8')).resize((640,360)),t))
W=Image.new('RGB',(1280,360*len(tiles)))
for i,(n,x,y) in enumerate(tiles): W.paste(x,(0,i*360)); W.paste(y.convert('RGB'),(640,i*360))
W.save('/tmp/w/c_diff.png')
