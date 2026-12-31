"""팔과 손: MakeHuman 몸에서 어깨 끝부터 손끝까지만 떼어 낸다. 위 끝은 저고리 진동 안으로 숨는다. 아래팔 붕대는 따로."""
import numpy as np, herobody
from collections import defaultdict
from kit import *
from garment import P3,prune,frames
from body import PX,z
I=np.interp
_b=None
def hero():
    global _b
    if _b is None: _b=herobody.build()
    return _b
def arm(side='Left'):
    b=hero(); V=b.V; sg=1 if side=='Left' else -1; ni={n:i for i,n in enumerate(b.names)}; col=[i for n,i in ni.items() if n.startswith(side) and('Arm' in n or 'Hand' in n)]; w=b.W[:,col].sum(1)
    x=V[:,0]/PX*sg; y=990-V[:,2]/PX; s=x*.974-y*.23; CUT=35.; F=[b.m.F[i] for i in b.m.groups['body']]; F=[f for f in F if min(s[i] for i in f)>CUT-1 and min(w[i] for i in f)>.05]
    # 손까지 이어진 덩어리만
    par={}
    def find(i):
        while par.setdefault(i,i)!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for f in F:
        for i in f[1:]: par[find(i)]=find(f[0])
    tip=int(np.argmax(np.where(np.isin(np.arange(len(V)),np.unique(np.concatenate(F))),x,-1e9))); root=find(tip); F=[f for f in F if find(f[0])==root]
    p=Part('arm',V.copy(),F,np.zeros((len(V),2)),'skin'); names=[n for n in b.names if n.startswith(side) and('Arm' in n or 'Hand' in n or 'Shoulder' in n)]; p.W={n:b.W[:,ni[n]].copy() for n in names}; p.W['Spine2']=b.W[:,ni['Spine2']]+sum(b.W[:,ni[n]] for n in b.names if n not in names and n!='Spine2'); p=prune(p); return tunnel(p,sg)
def tunnel(p,sg):
    """잘린 어깨 끝을 진동(타원) 안으로 이어 넣어 틈이 보이지 않게 한다"""
    from outfit import HX,AC,AR,AY,AH
    ed=defaultdict(int); dr={}
    for f in p.F:
        for i in range(len(f)): a,b=f[i],f[(i+1)%len(f)]; ed[(min(a,b),max(a,b))]+=1; dr[(min(a,b),max(a,b))]=(a,b)
    nx={dr[e][0]:dr[e][1] for e,c in ed.items() if c==1}; i=next(iter(nx)); L=[i]
    while nx[L[-1]]!=i and len(L)<400: L.append(nx[L[-1]])
    x=p.V[:,0]/PX*sg; y=990-p.V[:,2]/PX; d=-p.V[:,1]/PX; L=np.array(L); n=len(L); bx,by,bd=[smooth(a[L],1.0,True) for a in (x,y,d)]; x[L],y[L],d[L]=bx,by,bd; p.V=P3(x*sg,d,y); th=np.arctan2(by-AY,bd-AC); r=np.hypot((bd-AC)/AR,(by-AY)/AH); R=[]
    for off,k,rm in ((4,.55,.99),(-3,1,.93),(-15,1,.86)):
        rr=r+(np.minimum(r,rm)-r)*k; q=rr/np.maximum(r,1e-6); ny=AY+(by-AY)*q; nd=AC+(bd-AC)*q; hx=HX(np.clip(ny,184,268))[:,0]; R.append(P3(np.minimum(bx,hx+off)*sg,nd,ny))
    o=len(p.V); p.V=np.r_[p.V,np.concatenate(R)]; p.UV=np.r_[p.UV,np.zeros((3*n,2))]; p.W={k:np.r_[w,np.tile(w[L],3)] for k,w in p.W.items()}; pr=L
    for j in range(3):
        c=o+j*n+np.arange(n)
        for i in range(n): a,b=pr[i],pr[(i+1)%n]; p.F.append([int(b),int(a),int(c[i]),int(c[(i+1)%n])])
        pr=c
    p.ring=L; return p
if __name__=='__main__':
    import view,outfit,sys
    b=hero(); J=b.J
    for k in ('Shoulder','Arm','ForeArm','Hand','HandMiddle1','HandThumb1','HandIndex1','HandPinky1'):
        h=J['Left'+k]['head']; print(k,(h[0]/PX).round(1),'d',(-h[1]/PX).round(1),'y',(990-h[2]/PX).round(1))
    view.reset(); 
    for s in('Left','Right'):
        p=arm(s); print(s,len(p.V),len(p.tris())); view.obj('arm',p.V,p.F)
    for p in (outfit.jacket(),outfit.collar(),outfit.sash()): view.obj(p.name,p.V,p.F,col=(.2,.2,.36,1) if p.name!='collar' else (.9,.85,.8,1))
    c=(0,0,z(300)); h=360*PX; c2=(170*PX,0,z(330)); h2=300*PX
    view.shots('/tmp/work/arms.png',[(0,0,c,1.25*h),(-90,0,c,h),(90,0,c,h),(35,12,c2,h2),(180,0,c2,h2),(0,0,c2,h2)],res=(640,560))
    from PIL import Image
    a=Image.open('/tmp/work/arms.png'); w,h=a.size; n=(w+4)//6; A=Image.new('RGB',(3*n,2*h)); A.paste(a.crop((0,0,3*n,h)),(0,0)); A.paste(a.crop((3*n,0,w,h)),(0,h)); A.save('/tmp/work/arms.png')
