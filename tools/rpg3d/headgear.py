"""귀·뿔·눈·송곳니: 모양과 그림. 머리 그림판 아래쪽 빈 띠(818~1022)를 쓴다."""
import numpy as np, head, hair
from scipy import ndimage as nd
from kit import *
from paint import *
S=1024; T0=820
def rect(p,x0,w,h,y0=T0):
    """0~1 UV 를 그림판의 네모 자리로"""
    p.UV=np.stack([(x0+p.UV[:,0]*w)/S,1-(y0+(1-p.UV[:,1])*h)/S],1); return p
def fillskin(im,box,test,er=2):
    x0,y0,x1,y1=box; a=im[y0:y1,x0:x1].copy(); m=test(a); lab,n=nd.label(m); sz=nd.sum(m,lab,range(1,n+1)); m=lab==1+int(np.argmax(sz)); m=nd.binary_erosion(m,iterations=er); d,i=nd.distance_transform_edt(~m,return_indices=True); return a[i[0],i[1]]
def ears(im):
    b=ref('head'); x0,y0,x1,y1=683,388,811,520; a=fillskin(b,(x0,y0,x1,y1),lambda a:(a[...,0]-a[...,2]>.2)&(a[...,0]>.45)); w=192; h=int(w*(y1-y0)/(x1-x0)); X,Y=np.meshgrid(np.linspace(0,x1-x0-1,w),np.linspace(0,y1-y0-1,h)); im[T0-2:T0+h+2,2:w+6]=np.pad(sample(a,X,Y),((2,2),(2,2),(0,0)),'edge')
    out=[]
    for m in (False,True):
        p=hair.ear(); p.UV=np.stack([np.clip((p.V[:,2]-x0)/(x1-x0),.01,.99),1-np.clip((p.V[:,1]-y0)/(y1-y0),.01,.99)],1); rect(p,4,w,h); d=p.attr['depth']; p.attr={'col':np.repeat(np.interp(d,[-14,-10.01,-10,0,5],[.62,.62,.90,.97,1.])[:,None],3,1)}; out.append(hair.world(p,m))
    return out
def horns(im):
    p=hair.horn(9,10); w,h=196,200; q=Part('horn',p.V,p.F,p.UV*[w/S,h/S]); n=p.normals(); A,cov=raster(q,S,[p.V,n]); X,y,D=A[...,0],A[...,1],A[...,2]; nx,nd_=A[...,3],A[...,5]
    b=ref('head'); t=lambda a:(a@np.array([.3,.59,.11],np.float32)>.60)&(a[...,0]-a[...,2]>.06); f=fillskin(b,(120,150,210,305),t); s=fillskin(b,(835,150,925,305),t); k=fillskin(b,(1110,150,1200,305),t)
    cf=sample(f,278-X-120,y-150); cs_=sample(s,D-835,y-150); ck=sample(k,1261-X-1110,y-150); wf=np.clip(nd_,0,1)**2; ws=nx**2; wk=np.clip(-nd_,0,1)**2; z=wf+ws+wk+1e-6; C=(cf*wf[...,None]+cs_*ws[...,None]+ck*wk[...,None])/z[...,None]; g_=np.clip((304-y)/150,0,1)[...,None]; C=np.clip(C*1.10,0,1)*.62+(np.array([.90,.78,.64])*(1-g_)+np.array([1.,.965,.89])*g_)*.40; C=pad(C,cov,6); im[T0-2:T0+h+2,210:210+w+4]=C[S-h-2-0:S+2,0:w+4] if False else np.pad(C[S-h:S,0:w],((2,2),(2,2),(0,0)),'edge')
    out=[]
    for m in (False,True):
        q=p.copy(); rect(q,212,w,h); q.attr={'col':np.repeat(np.interp(p.attr['along'],[0,.12,.3,1],[.72,.92,1,1])[:,None],3,1)}; out.append(hair.world(q,m))
    return out
def eyes(im):
    w=196; r=head.ER; g=(np.arange(w)+.5)/w*2-1; X,Y=np.meshgrid(g*r,g*r); ix,iy=1.5,-3.0; R=np.hypot(X-ix,Y-iy); ri=15.5; aa=lambda e: np.clip(e*w/(2*r)+.5,0,1)
    C=np.empty((w,w,3),np.float32); C[:]=np.array([.955,.875,.79]); C*=(1-.10*ss(8,30,np.hypot(X,Y*1.2)))[...,None]
    C*=(1-.42*(1-ss(-14,-4,Y)))[...,None]; C[...,2]*=1-.05*(1-ss(-14,-2,Y))                                    # 윗눈꺼풀 그늘
    t=np.clip((Y-iy+ri)/(2*ri),0,1); a=np.array([.42,.20,.05]); b=np.array([.80,.46,.10]); c=np.array([.97,.70,.22]); I=np.where(t[...,None]<.5,a+(b-a)*(t[...,None]*2),b+(c-b)*(t[...,None]*2-1)); ang=np.arctan2(Y-iy,X-ix); st=.5+.5*np.sin(ang*23+np.sin(ang*7)*1.4); I=I*(1+.10*(st-.5)*ss(5,10,R))[...,None]; I=I*(1-.35*ss(ri-4.5,ri-1.2,R))[...,None]
    m=aa(ri-R)[...,None]; C=C*(1-m)+I*m; ring=aa(ri+.5-R)*aa(R-(ri-1.9)); C=C*(1-ring[...,None])+np.array([.16,.08,.05])*ring[...,None]
    pu=aa(6.4-R)[...,None]; C=C*(1-pu)+np.array([.07,.035,.03])*pu; hl=aa(3.3-np.hypot(X-ix-5.2,(Y-iy+5.6)*1.05))[...,None]; C=C*(1-hl)+np.array([1.,.96,.88])*hl; h2=aa(1.6-np.hypot(X-ix+5.0,Y-iy-6))[...,None]*.6; C=C*(1-h2)+np.array([1.,.85,.5])*h2
    im[T0-2:T0+w+2,418:418+w+4]=np.pad(C,((2,2),(2,2),(0,0)),'edge'); out=[]
    # 앞 반쪽 공
    nr,ns=7,20; V=[(0,0,1.)];F=[]
    for i in range(1,nr+1):
        a=np.radians(88)*i/nr
        for j in range(ns): q=2*np.pi*j/ns; V.append((np.sin(a)*np.cos(q),np.sin(a)*np.sin(q),np.cos(a)))
    for j in range(ns): F.append([0,1+(j+1)%ns,1+j])
    for i in range(nr-1):
        for j in range(ns): a,b=1+i*ns+j,1+i*ns+(j+1)%ns; F.append([a,b,b+ns,a+ns])
    V=np.array(V)
    for s in (1,-1):
        U=np.stack([V[:,0]*.5*.985+.5,.5-V[:,1]*.5*.985],1); p=Part('eye',V*r*[1,1,1]+head.EC*[s,1,1],[f[::-1] for f in F],U,'skin'); rect(p,420,w,w); p.attr={'col':np.ones((len(V),3))}; p.V=head.H2W(p.V)
        n=p.normals(); c=head.H2W(head.EC*[s,1,1]); 
        if ((p.V-c)*n).sum()<0: p.F=[f[::-1] for f in p.F]
        out.append(p)
    return out
def fang(im):
    im[T0-2:T0+34,620:660]=np.array([.97,.90,.78]); c=np.array([45.5,526.,941.]); k=7; V=[];F=[]; prof=[(0,4.6),(4,4.3),(8,2.9),(11.5,.0)]
    for y,r in prof:
        for j in range(k): q=2*np.pi*j/k; V.append(c+[r*np.cos(q),y,r*.8*np.sin(q)])
    for i in range(len(prof)-1):
        for j in range(k): a,b=i*k+j,i*k+(j+1)%k; F.append([a,b,b+k,a+k])
    p=Part('fang',np.array(V),F,np.full((len(V),2),.5),'skin'); rect(p,630,20,20); p.V=head.H2W(p.V); n=p.normals(); d=((p.V-p.V.mean(0))*n)[:,:2].sum()
    if d<0: p.F=[f[::-1] for f in p.F]
    p.attr={'col':np.ones((len(V),3))*np.interp(np.repeat([0,4,8,11.5],k),[0,4,11.5],[.75,.95,1])[:,None]}; return [p]
def build(im): return ears(im)+horns(im)+eyes(im)+fang(im)
if __name__=='__main__':
    import headtex,hairtex,view,export,bpy,sys
    from PIL import Image
    p=headtex.headpart(); im=headtex.paint(p); G=build(im); save(im,'/tmp/work/head_tex.png'); p.V=head.H2W(p.V); p.attr={}; view.reset(); mt=export.material('skin',tex='/tmp/work/head_tex.png')
    for q in [p]+G: export.mesh(q,mt)
    save(hairtex.atlas(),'/tmp/work/hair_tex.png'); J=hair.world(join('hair',[hairtex.assign(q) for q in hair.parts()])); export.mesh(J,export.material('hair',tex='/tmp/work/hair_tex.png'))
    c=head.H2W(np.array([0,430,780.])); hh=600/head.HK*head.PX; e=head.H2W(np.array([0,440,900.])); h2=230/head.HK*head.PX
    view.shots('/tmp/work/hair.png',[(0,0,e,h2),(-90,0,c,hh),(180,0,c,hh),(-35,3,e,h2*1.3),(-60,5,c,hh),(25,-4,e,h2*1.3)],res=(640,640),color='TEXTURE',cavity=False,shadow=False)
    a=Image.open('/tmp/work/hair.png'); w,h=a.size; n=(w+4)//6; A=Image.new('RGB',(3*n,2*h)); A.paste(a.crop((0,0,3*n,h)),(0,0)); A.paste(a.crop((3*n,0,w,h)),(0,h)); A.save('/tmp/work/hair.png')
