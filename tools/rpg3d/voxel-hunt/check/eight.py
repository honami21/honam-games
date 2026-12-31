import zipfile,io,sys
from PIL import Image
z=zipfile.ZipFile('/mnt/project-files/rpg-3d/dot/step2/figures.zip'); K=5
def sheet(kind,frame,shots,out,dirs,W=100,H=100):
    o=Image.new('RGB',(W*K*len(dirs),H*K*2),(214,143,101))
    for i,d in enumerate(dirs):
        m=Image.open(io.BytesIO(z.read('figures/hero/frames/%s_%s_%d.png'%(kind,d,frame)))).convert('RGBA'); m=m.resize((m.width*K,m.height*K),0); o.paste(m,(i*W*K-K,(H-m.height//K)*K//1),m)
        s=Image.open(shots%d).convert('RGB'); o.paste(s.resize((W*K,H*K),0),(i*W*K,H*K))
    o.save(out)
sheet(sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4],sys.argv[5].split(','))
