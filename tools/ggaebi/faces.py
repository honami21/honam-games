# 표정 그림을 부탁할 밑그림: 원본 머리를 3칸x2줄로 똑같이 늘어놓는다. ChatGPT 는 얼굴만 바꿔 그리고, 우리는 그 얼굴만 원본 머리에 옮긴다.
# 쓰는 법: python3 faces.py guide폴더 out/   → out/faces-front.png, out/faces-side.png
import sys,os
import numpy as np
from PIL import Image,ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import run_guide as G
CUT_F=[(0,0),(423,0),(423,312),(300,306),(286,308),(268,316),(252,320),(234,321.5),(214,322),(194,321.5),(176,320),(160,316),(142,308),(128,306),(0,312)]
def cut(im,poly):
    im=im.convert('RGBA'); W,H=im.size; m=Image.new('L',(W*4,H*4),0); ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in poly],fill=255); m=np.array(m.resize((W,H),Image.LANCZOS)); a=np.array(im); a[...,3]=(a[...,3].astype(int)*m//255).astype('uint8'); return Image.fromarray(a)
def head(d,view): return cut(Image.open(f'{d}/front.png'),CUT_F) if view=='front' else G.head_layer(f'{d}/side.png')
CELL=512; LAY={'front':(1.24,(214,168)),'side':(1.40,(184,172))}     # 확대, 칸 한가운데에 놓을 원본 자리
def place(view,i): k,(cx,cy)=LAY[view]; return k,i%3*CELL+CELL/2-cx*k,i//3*CELL+CELL/2-cy*k
if __name__=='__main__':
    d,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True)
    for v in ('front','side'):
        h=head(d,v); o=Image.new('RGB',(CELL*3,CELL*2),(0,255,0))
        for i in range(6): k,x,y=place(v,i); z=h.resize((round(h.width*k),round(h.height*k)),Image.LANCZOS); o.paste(z,(round(x),round(y)),z)
        o.save(f'{out}/faces-{v}.png')
