"""갈아입을 장비: 부위마다 모형과 그림을 만들어 rpg3d/models/gear-<벌>.glb 로 내보낸다.  python gear.py [벌 이름 …]
모형 이름은 부위 이름(helm armor cloak glove boots weapon)으로 시작한다. 뼈는 build.py 의 joints() 와 같다. 실행하는 쪽은 rpg3d/gear.js"""
import os
for k in('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS'): os.environ.setdefault(k,'1')
import sys,numpy as np
from kit import *; from paint import *; from body import PX,z; from garment import P3,mirror,tube
from tex import swatch,detail,onto,lum,HSW
OUT='/home/user/honam-games/rpg3d/models/gear-%s.glb'; T='/tmp/work/'
def rigid(p,b): p.W={b:np.ones(len(p.V))}; return p
def lathe(name,prof,n=48,mat='gear',turn=None):
    """옆 윤곽 prof [(반지름, 높이)] 를 돌려 만든 그릇. UV: u 둘레, v 윤곽 길이(위가 1)"""
    P=np.array(prof,float); q=np.linspace(0,2*np.pi,n+1); V=np.stack([P[:,None,0]*np.sin(q)[None],-P[:,None,0]*np.cos(q)[None],np.repeat(P[:,None,1],n+1,1)],-1).reshape(-1,3); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]/max(1e-9,np.linalg.norm(np.diff(P,axis=0),axis=1).sum())
    U=np.stack(np.broadcast_arrays((q/(2*np.pi))[None],1-d[:,None]),-1).reshape(-1,2); F=[f[::-1] for f in grid(n,len(P)-1)]; p=Part(name,V,F,U,mat); p.attr={'u':U[:,0].copy(),'v':1-U[:,1]}; return p
# ================================================================ 1단계: 떠돌이의 짚 삿갓
def satgat(im):
    """넓은 짚 삿갓. 두 뿔이 뚫고 나온다"""
    R,Hh=.335,.205; r=np.linspace(0,1,12)**.92; top=[(R*t,Hh*(1-t**.93)) for t in r]; rim_=[(R+.006,-.004),(R+.004,-.014),(R-.010,-.012)]; low=[(R*t,Hh*(1-t**.93)-.012) for t in r[::-1][1:]]; p=lathe('satgat',top+rim_+low,60); v=p.attr['v']; k=.5*(1+0*v); p.attr['ring']=np.repeat(np.arange(len(top)+len(rim_)+len(low)),61).astype(float); n1=len(top)
    q=p.attr['u']*2*np.pi; w=(p.attr['ring']<n1+3)*np.clip(p.attr['ring']/n1,0,1)**4; p.V[:,2]+=w*(.006*np.sin(q*7+.6)+.004*np.sin(q*17)); rr=np.hypot(p.V[:,0],p.V[:,1])/R
    p.attr['r']=np.clip(rr,0,1); p.attr['in']=(p.attr['ring']>=n1+2).astype(float); p.attr['sub']=np.zeros(len(p.V))
    def fn(a):
        u,r,i=a['u'],a['r'],a['in']; f=lum(swatch('horn',u*486*7,r*330+20)); f=(f-f.mean())*2.1; g=lum(detail('hair',u*486*5,r*300,7))*1.6; n=noise2(*u.shape,90,3); c=np.array([.86,.66,.36])*(1+f+g)[...,None]*(.80+.34*n[...,None]); c=c*(1-.18*r[...,None])
        for q0 in(.20,.42,.64,.85): d=np.abs(r-q0)/.010; c=c*(1-.62*np.exp(-d**2))[...,None]+(np.array([.96,.80,.50])*(.75+.5*(np.sin(u*2*np.pi*90)>0))[...,None])*(.35*np.exp(-((r-q0-.016)/.008)**2))[...,None]
        e=ss(.945,.965,r); b=swatch('leather',u*3000,r*400)*0+np.array([.62,.43,.22])*(1+.35*np.sin(u*2*np.pi*70+r*60))[...,None]; c=c*(1-e)[...,None]+b*e[...,None]; h=np.exp(-((r-.33)/.07)**2)*np.exp(-((np.abs((u+.5)%1-.5)-.105)/.022)**2); c=c*(1-.7*h)[...,None]; return c*(1-.58*i)[...,None]
    # 그림판: 둘레(u) x 반지름(r). 안쪽 면도 같은 자리를 어둡게 쓴다
    p.attr['uu']=p.attr['u']; p.UV=np.stack([p.attr['u'],np.where(p.attr['in']>0,.02+.34*(1-p.attr['r']),.40+.60*(1-p.attr['r']))],1); onto(im,p,[(0,0,im.shape[1],im.shape[0])],fn,('u','r','in')); p.attr={}
    t=np.radians(10); c,s=np.cos(t),np.sin(t); V=p.V; p.V=np.stack([V[:,0],V[:,1]*c+V[:,2]*s*1.,-V[:,1]*s+V[:,2]*c],1)+[0,.014,1.815]; return [rigid(p,'Head')]+[rigid(q,'Head') for q in chin(im)]
def face():
    """머리 겉면의 점(m)"""
    global _f
    if _f is None: import build; _f=head_world(build.run('head')[1][1])
    return _f
_f=None
def head_world(h): import head; return head.H2W(h.V)
def chin(im):
    """귀 앞을 지나 턱 밑에서 묶은 끈. 그림은 삿갓 테두리 자리를 쓴다"""
    V=face(); C=np.array([0,-.005,1.745]); L=[]
    for a in np.linspace(-1,1,25):      # -1 오른쪽 관자놀이, 0 턱 밑, 1 왼쪽
        t=a*np.radians(128); d=np.array([np.sin(t),-.30*np.cos(t)**2-.10,-np.cos(t)]); d/=np.linalg.norm(d); o=V-C; r=np.linalg.norm(o,axis=1); k=(o@d)/np.maximum(r,1e-9)>.985; L.append(C+d*(np.percentile(r[k],90)+.006))
    L=catmull(smooth(np.array(L),1.0),44); k=tube('cord',L,.0052,6,vlen=.05); m=L[len(L)//2]; T=[k]
    for sg in(1,-1): q=np.linspace(0,1,8)[:,None]; T.append(tube('cord',m+q*[sg*.022,-.012,-.062]+np.sin(q*np.pi)*[sg*.010,-.006,0],.0048*(1+.25*q[:,0]),6,vlen=.05))
    b=np.linspace(0,2*np.pi,9)[:-1]; T.append(tube('cord',m+np.stack([np.cos(b)*.007,np.sin(b)*.004-.004,np.sin(b)*.009],1),.0062,6,closed=True,vlen=.05))
    for q in T: q.UV=np.stack([(q.UV[:,1]*.06)%1,.415+.012*q.UV[:,0]],1); q.attr={}
    return T
def wander():
    im=np.full((512,1024,3),.3,np.float32); return dict(helm=satgat(im)),im,None
SETS=dict(wander=wander)
def make(name):
    import bpy,build,view,export
    G,im,em=SETS[name](); J=build.joints(); view.reset(); arm=export.armature(J,'swordsman'); save(im,T+f'g_{name}.png'); e=None
    if em is not None: save(em,T+f'g_{name}_e.png'); e=T+f'g_{name}_e.png'
    m=export.material('gear-'+name,tex=T+f'g_{name}.png',rough=.78,double=True,vcol=True,alpha=im.shape[2]==4,emit=e,emit_k=1.); O=[]
    for k,L in G.items():
        p=join(k,L); p.attr={'col':np.ones((len(p.V),3))}; O.append(export.mesh(p,m,arm if k!='weapon' else None)); print(name,k,len(p.V),len(p.tris()))
    build.ao(O,64); export.glb(OUT%name,[arm]+O,img='WEBP',q=90); print(name,round(os.path.getsize(OUT%name)/1e6,2),'MB')
if __name__=='__main__':
    for n in sys.argv[1:] or SETS: make(n)
