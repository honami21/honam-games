"""python3 seqsheet.py 이름 [열] [장수] [처음ms 끝ms] : 찍은 장면에서 바뀌는 곳만 골라 한 장에"""
import glob,sys
from PIL import Image,ImageDraw,ImageFont
n=sys.argv[1]; cols=int(sys.argv[2]) if len(sys.argv)>2 else 5; most=int(sys.argv[3]) if len(sys.argv)>3 else 25
lo,hi=(int(sys.argv[4]),int(sys.argv[5])) if len(sys.argv)>5 else (0,10**9)
F=[(int(f[-9:-4]),f) for f in sorted(glob.glob(f'/tmp/w/{n}_*.jpg'))]; F=[f for f in F if lo<=f[0]<=hi]
T=[]; prev=None; acc=0; pick=[]
S=[(t,f,list(Image.open(f).convert('RGB').resize((48,27),Image.BILINEAR).tobytes())) for t,f in F]
d=[0]+[sum(abs(a-b) for a,b in zip(S[i][2],S[i-1][2]))/len(S[i][2]) for i in range(1,len(S))]
tot=sum(d); step=tot/(most-1) if most>1 else tot; acc=step
for i,(t,f,_) in enumerate(S):
    acc+=d[i]
    if acc>=step: pick.append((t,f)); acc=0
if pick[-1][1]!=S[-1][1]: pick.append((S[-1][0],S[-1][1]))
im=Image.open(pick[0][1]); w=384; h=round(w*im.height/im.width); R=(len(pick)+cols-1)//cols
W=Image.new('RGB',(cols*(w+6)+6,R*(h+6)+6),(20,16,24)); D=ImageDraw.Draw(W)
for i,(t,f) in enumerate(pick):
    x=6+(i%cols)*(w+6); y=6+(i//cols)*(h+6); W.paste(Image.open(f).resize((w,h),Image.LANCZOS),(x,y)); D.rectangle((x,y,x+46,y+13),fill=(0,0,0)); D.text((x+3,y+1),str(t),fill=(255,255,120))
W.save(f'/tmp/w/{n}-sheet.jpg',quality=88); print(len(S),'장에서',len(pick),W.size)
big=sorted(((round(v,1),S[i][0]) for i,v in enumerate(d)),reverse=True)[:12]; print('크게 바뀐 때',big)
