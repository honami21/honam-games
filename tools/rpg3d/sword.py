"""나무와 쇠가 반반인 대검. sword.png 맨 윗줄(날이 위)에서 잰 숫자. 자체 좌표: x 칼끝 쪽, y 날 쪽, z 두께 (m). 원점은 원화의 손잡이 한가운데."""
import numpy as np
from kit import *
from garment import tube,prune
from body import PX
K=1.773; OX,OY=256.,205.       # 그림에서 손잡이 가운데
HX0,HX1,LONG=128.,345.,1.22      # 손잡이가 시작하고 끝나는 자리, 두 손(원화 크기)이 들어가게 늘인 배율
def LX(x): x=np.asarray(x,float); return np.where(x>=HX1,x,np.where(x>=HX0,HX1-(HX1-x)*LONG,x-(HX1-HX0)*(LONG-1)))
def W3(x,y,z_): return np.stack([(LX(x)-OX)/K*PX,-(np.asarray(y,float)-OY)/K*PX,np.asarray(z_,float)/K*PX],-1)
#  x   날끝 쇠·나무 경계 등   나무 두께(반) 쇠 두께(반)
B=np.array([(366,168,176,252,17,0),(380,140,152,275,24,0),(396,104,118,300,28,0),(420,97,112,306,29,0),(470,97,112,307,29,0),(512,98,114,307,29,0),(520,105,137,307,29,12),(560,104,139,308,29,12),(640,103,141,308,29,12),(690,104,151,308,29,12),(740,105,150,308,29,12),(800,105,148,308,29,12),(880,106,155,306,28.5,12),(941,106,158,306,28,12),(960,105,140,305,27.5,12),(1050,107,153,304,26.5,12),(1112,105,157,301,25.5,12),(1132,107,155,301,25,12),(1200,109,170,299,23,12),(1240,110,176,295,22,12),(1252,111,159,294,21.5,12),(1300,114,177,294,20,12),(1350,132,199,292,18,12),(1395,151,230,290,15.5,11),(1440,180,246,288,12,10),(1480,225,271,286,8,7),(1512,281,283,284.5,1,.6)],float)
def blade():
    r=np.random.RandomState(4); rows=[];pic=[]
    for i,(x,t,b,s,tw,ti) in enumerate(B):
        iron=ti>0; n=lambda a: (r.rand()-.5)*2*a*(tw/29)
        if iron: P=[(t,0),(b-1.5,ti),(b+.5,max(tw*.72,ti)),(b+(s-b)*.18,tw+n(1.6)),(b+(s-b)*.48,tw+n(2.4)),(b+(s-b)*.80,tw*.96+n(1.8)),(s-1.5,tw*.55),(s,0)]
        else: P=[(t,0),(t+3,tw*.55),(b,tw*.93),(b+(s-b)*.18,tw+n(1.4)),(b+(s-b)*.48,tw+n(1.8)),(b+(s-b)*.80,tw*.97),(s-2,tw*.55),(s,0)]
        P=np.array(P); q=np.r_[P,P[-2:0:-1]*[1,-1]]; q=np.r_[q,q[:1]]; rows.append(np.c_[np.full(len(q),x),q]); pic.append(np.c_[np.full(len(q),x),q[:,0]])
    R=np.array(rows); m,n=R.shape[:2]; V=W3(R[...,0],R[...,1],R[...,2]).reshape(-1,3); F=grid(n-1,m-1); q=np.array(pic).reshape(-1,2); p=Part('blade',V,F,np.zeros((len(V),2)),'sword'); p.attr={'px':q[:,0],'py':q[:,1]}
    c=len(p.V); p.V=np.r_[p.V,W3([366],[210],[0])]; p.attr={k:np.r_[a,[v]] for (k,a),v in zip(p.attr.items(),(366,210))}; p.UV=np.zeros((c+1,2)); p.F+=[[c,i+1,i] for i in range(n-1)]
    nn=p.normals(); 
    if (nn*(p.V-p.V.mean(0))*[0,1,1]).sum()<0: p.F=[f[::-1] for f in p.F]
    # 쇠 날은 모서리가 살아 있게: 날 줄의 면을 나눈다
    return p
HANDLE=[(37,14),(42,30),(52,41),(70,47),(92,47),(108,41),(120,31),(128,27),(168,25),(172,24.5),(210,23.5),(256,23.5),(300,23.5),(340,24.5),(345,28),(368,34)]
def handle(n=16):
    q=np.linspace(0,2*np.pi,n+1); R=[];pic=[]
    for x,r in HANDLE:
        rib=(1+.05*np.cos(q*8)) if x<125 else 1; rr=r*rib; R.append(W3(np.full(n+1,x),210+rr*np.cos(q)*(1 if x<345 else 1.15),rr*np.sin(q)*(1 if x<345 else .8))); h=np.interp(x,[37,42,52,70,92,108,120,128,168,342,368],[20,42,60,69,69,60,46,42,37,37,44]); pic.append(np.c_[np.full(n+1,x),213+h*np.cos(q)*.96])
    V=np.array(R).reshape(-1,3); F=grid(n,len(HANDLE)-1); a=np.array(pic).reshape(-1,2); p=Part('handle',V,F,np.zeros((len(V),2)),'sword'); c=len(V); p.V=np.r_[p.V,W3([36],[210],[0])]; p.UV=np.zeros((c+1,2)); p.attr={'px':np.r_[a[:,0],46],'py':np.r_[a[:,1],213]}; p.F+=[[c,i+1,i] for i in range(n)]
    nn=p.normals(); 
    if (nn*(p.V-p.V.mean(0))*[0,1,1]).sum()<0: p.F=[f[::-1] for f in p.F]
    return p
def ropes(r=12.5,sides=7):
    out=[]; rm=r/K*PX; sec=lambda x: [np.interp(x,B[:,0],B[:,j]) for j in (1,3,4)]
    def loop(top,bot,nz=0,bx=None):
        """칼날을 한 바퀴 도는 고리. top/bot: 날 쪽·등 쪽에서의 x"""
        pts=[]; bx=bx or (top,bot)
        for y01,zz,(a,b) in ((0,1,(top,bot)),(.33,1,(top,bot)),(.67,1,(top,bot)),(1,1,(top,bot)),(1.05,0,(top,bot)),(1,-1,bx),(.67,-1,bx),(.33,-1,bx),(0,-1,bx),(-.05,0,bx)):
            x=a+(b-a)*np.clip(y01,0,1); t,s,tw=sec(x); y=t+(s-t)*np.clip(y01,0.03,.97); yy=t-r*.75 if y01<0 else s+r*.75 if y01>1 else y; zz_=zz*(tw+r*.62)*(1 if .1<y01<.9 else .72); pts.append((x,yy,zz_))
        P=catmull(W3(*np.array(pts).T),22,True); return tube('rope',P,rm,sides,True)
    out+=[loop(384,382),loop(409,407),loop(434,452,bx=(436,440))]
    # 앞뒤의 V 자
    for zs in (1,-1):
        tw=29+r*.62; k=lambda *a: W3(*np.array(a,float).T); out.append(tube('rope',catmull(k((428,262,zs*tw),(446,212,zs*(tw+3)),(470,150,zs*tw),(488,104,zs*tw*.8),(496,86,zs*8),(504,104,zs*tw*.82),(524,150,zs*tw),(552,204,zs*tw),(580,254,zs*tw),(592,276,zs*(tw-9))),15),rm,sides))
        s=np.linspace(0,1,7); out.append(tube('rope',k(*np.c_[np.full(7,402)+3*np.sin(s*6),206+44*s,np.full(7,zs*(tw+7))]),np.array([5,12,15,16,15,12,5])/K*PX,sides))
    out+=[loop(762,890),loop(797,925)]
    # 손잡이 끝의 노끈
    q=np.linspace(0,2*np.pi,15)[:-1]
    for x in (136,155): out.append(tube('rope',W3(np.full(14,x),210+30*np.cos(q),30*np.sin(q)),10.5/K*PX,6,True))
    return join('rope',out)
def rag(side=1,nx=9,ny=3):
    """너덜너덜한 천 조각: 그림에서 오려 낸다"""
    u=np.linspace(0,1,nx+1); v=np.linspace(0,1,ny+1); X,Y=np.meshgrid(428+392*u,228+136*v); tw=np.interp(X,B[:,0],B[:,4]); s=ss(280,340,Y); zz=(tw+5+10*np.sin(u[None]*np.pi*.9)+3*np.sin(u[None]*9+v[:,None]*4)*u[None])*(1)-s*10*u[None]; V=W3(X,Y,zz*side).reshape(-1,3); p=Part('rag',V,grid(nx,ny),np.zeros((len(V),2)),'sword'); p.attr={'px':X.ravel(),'py':Y.ravel()}; n=p.normals()
    if n[:,2].sum()*side<0: p.F=[f[::-1] for f in p.F]
    return p
if __name__=='__main__':
    import view
    C={'blade':(.45,.35,.32,1),'handle':(.75,.66,.58,1),'rope':(.8,.62,.36,1),'rag':(.86,.78,.72,1)}; view.reset(); tot=0
    for p in (blade(),handle(),ropes(),rag(1),rag(-1)): t=len(p.tris()); tot+=t; print(p.name,len(p.V),t); view.obj(p.name,p.V,p.F,col=C[p.name])
    print('tris',tot); c=(.62,0,0); view.shots('/tmp/work/sword.png',[(0,90,c,.5),(0,0,c,.5),(40,35,c,.5)],res=(1000,280))
    from PIL import Image
    a=Image.open('/tmp/work/sword.png'); w,h=a.size; n=(w+4)//3; A=Image.new('RGB',(n,3*h))
    for i in range(3): A.paste(a.crop((i*n,0,i*n+n-4,h)),(0,i*h))
    A.save('/tmp/work/sword.png')
