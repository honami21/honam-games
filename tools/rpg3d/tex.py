"""옷·망토·팔·대검 그림판: 원화(앞·옆·뒤)와 천 견본을 모형에 비춰서 만든다."""
import numpy as np
from scipy import ndimage as nd
from kit import *
from paint import *
from body import PX
I=np.interp
lum=lambda a: a@np.array([.3,.59,.11],np.float32)
def fill(im,test,box=None,er=2,mn=60,soft=2.):
    """조건에 맞는 색만 남기고 나머지는 가장 가까운 맞는 색으로 채운다"""
    im=im.copy(); x0,y0,x1,y1=box or (0,0,im.shape[1],im.shape[0]); a=im[y0:y1,x0:x1]; m=test(a); m=nd.binary_opening(m); lab,n=nd.label(m)
    if n: sz=nd.sum(m,lab,range(1,n+1)); m=np.isin(lab,1+np.where(sz>mn)[0])
    m=nd.binary_erosion(m,iterations=er); d,i=nd.distance_transform_edt(~m,return_indices=True); b=a[i[0],i[1]]; s=nd.gaussian_filter(b,(soft,soft,0)); f=np.clip(d/6,0,1)[...,None]; im[y0:y1,x0:x1]=b*(1-f)+s*f; return im
SW={'cape':(18,145,425,627),'coal':(425,145,828,627),'navy':(828,145,1236,627),'yellow':(18,627,425,1108),'linen':(425,627,828,1108),'skin':(828,627,1236,1108)}
HSW={'wood':(23,20,513,504),'iron':(528,20,1009,504),'leather':(1024,20,1513,504),'hair':(23,518,513,1002),'horn':(528,518,1009,1002)}
def swatch(n,x,y):
    """천 견본을 거울처럼 이어 붙여 읽는다 (픽셀 좌표)"""
    s=SW if n in SW else HSW; im=ref('cloth-swatches' if n in SW else 'hard-swatches'); x0,y0,x1,y1=s[n]; x0+=5;y0+=5;x1-=5;y1-=5; w,h=x1-x0,y1-y0; f=lambda a,L: L-np.abs(np.mod(a,2*L)-L); return sample(im,x0+f(np.asarray(x,float),w-1),y0+f(np.asarray(y,float),h-1))
def detail(n,x,y,sig=10):
    """견본에서 큰 얼룩을 뺀 붓결만"""
    k=('hp',n,sig)
    if k not in _c2:
        s=SW if n in SW else HSW; im=ref('cloth-swatches' if n in SW else 'hard-swatches'); x0,y0,x1,y1=s[n]; a=im[y0+5:y1-5,x0+5:x1-5]; _c2[k]=a-nd.gaussian_filter(a,(sig,sig,0),mode='reflect')
    a=_c2[k]; h,w=a.shape[:2]; f=lambda q,L: L-np.abs(np.mod(q,2*L)-L); return sample(a,f(np.asarray(x,float),w-1),f(np.asarray(y,float),h-1))
_c2={}
def place(p,rects,S,subs=None):
    """조각(sub)마다 0~1 UV 를 그림판 네모(x,y,w,h)로 옮긴다. S=(W,H)"""
    W,H=S; U=p.UV.copy(); sub=p.attr['sub'] if subs is None else subs
    for k,(x,y,w,h) in enumerate(rects): m=sub==k; U[m,0]=(x+1.5+p.UV[m,0]*(w-3))/W; U[m,1]=1-(y+1.5+(1-p.UV[m,1])*(h-3))/H
    p.UV=U; return p
def attrs(p,S,extra=(),win=None):
    n=p.normals(); A,c=raster(p,S,[p.V/PX,n]+[p.attr[k] for k in extra],win); d=dict(X=A[...,0],D=-A[...,1],Y=990-A[...,2],nx=A[...,3],nd=-A[...,4],nu=A[...,5],cov=c)
    for i,k in enumerate(extra): d[k]=A[...,6+i]
    return d
def put(im,C,cov,rects,win):
    """덮인 곳만 옮기고 가장자리는 번지게"""
    x0,y0,x1,y1=win
    for x,y,w,h in rects:
        X0,Y0,X1,Y1=max(x-2,x0),max(y-2,y0),min(x+w+2,x1),min(y+h+2,y1); a=slice(Y0-y0,Y1-y0),slice(X0-x0,X1-x0); c=cov[a]
        if c.any(): im[Y0:Y1,X0:X1]=pad(C[a],c,0)
    return im
def onto(im,p,rects,fn,extra=(),subs=None):
    H,W=im.shape[:2]; place(p,rects,(W,H),subs); r=np.array(rects); win=(max(r[:,0].min()-2,0),max(r[:,1].min()-2,0),min((r[:,0]+r[:,2]).max()+2,W),min((r[:,1]+r[:,3]).max()+2,H)); a=attrs(p,(W,H),extra,win); p.win=win; put(im,np.clip(fn(a),0,1).astype(np.float32),a['cov'],rects,win); return p
def rim(u,w=.04): return np.exp(-(np.minimum(u,1-u)/w)**2)
# ================================================================ 옷 (2048)
OS=2048
NAVY=lambda a:(lum(a)<.36)&(a[...,2]-a[...,0]>.012)
YEL=lambda a:(a[...,0]-a[...,2]>.35)&(a[...,0]>.55)
yr=lambda Y: I(Y,[120,152,186,268,328,360,396,487,503,640],[-35,30,103,268,360,428,500,695,710,993])
def jacket(im,p):
    t=ref('torso'); f=fill(t,NAVY,(90,25,560,360),3,400); s=fill(t,NAVY,(600,20,900,362),4,400); b=fill(t,NAVY,(1035,45,1455,372),3,400)
    def fn(a):
        y=yr(a['Y']); F=sample(f,308+a['X']*2.03,np.clip(y,60,352)); S=sample(s,np.clip(745+a['D']*2.03,625,872),np.clip(y,70,352)); B=sample(b,1245-a['X']*2.03,np.clip(y,60,360)); wf=np.clip(a['nd'],0,1)**1.6; wb=np.clip(-a['nd'],0,1)**1.6; ws=np.abs(a['nx'])**3+.02; z=wf+wb+ws; C=(F*wf[...,None]+B*wb[...,None]+S*ws[...,None])/z[...,None]
        return C*(1-.55*(a['sub']>1.5))[...,None]*1.04
    return onto(im,p,[(910,0,560,440),(1480,0,560,440),(1810,1160,200,40),(1810,1205,200,40)],fn,('sub',))
def collar(im,p):
    p.attr['cu']=p.UV[:,0].copy(); p.UV=np.stack([p.UV[:,1],p.UV[:,0]],1)
    def fn(a):
        u=a['cu']; al=a['along']*a['len']; C=.35*swatch('linen',al*2.2,u*60+a['sub']*150)+.65*np.array([.885,.815,.755]); C=C+detail('linen',al*3,u*70,8)*.6; return C*(1-.10*ss(.40,.0,u)-.02+.05*np.exp(-((u-.13)/.03)**2)+.05*np.exp(-((u-.87)/.03)**2)-.22*(u<.04)-.22*(u>.96))[...,None]
    return onto(im,p,[(630,1400,560,42),(630,1446,560,42)],fn,('sub','cu','along','len'))
def sash(im,p):
    t=ref('torso'); y1=fill(t,YEL,(1100,364,1392,420),2,200); y2=fill(t,YEL,(1092,446,1395,500),2,200); nv=fill(t,NAVY,(1104,408,1390,456),2,100); p.attr['su']=p.UV[:,0].copy(); p.attr['sv']=1-p.UV[:,1]
    def fn(a):
        q=a['su']*3.25; x=1-np.abs(np.mod(q,2)-1); v=a['sv']; k=np.round(a['sub']); A=sample(y1,1112+x*268,369+v*45); B=sample(y2,1104+x*280,453+v*42); N=sample(nv,1112+x*268,413+v*40); C=np.where((k==0)[...,None],A,np.where((k==2)[...,None],B,N)); e=np.minimum(v,1-v); return C*(1-.45*np.exp(-(e/.07)**2))[...,None]
    return onto(im,p,[(630,890,1080,52),(630,946,1080,48),(630,998,1080,50),(630,1052,1080,26)],fn,('sub','su','sv'))
def knot(im,p):
    p.attr['q']=p.UV[:,0].copy(); p.attr['v']=1-p.UV[:,1]
    def fn(a):
        q,v,k=a['q'],a['v'],np.round(a['sub']); Y=swatch('yellow',q*520,v*200); N=swatch('navy',q*520+60,v*200)*1.05; ph=(8*q*2*np.pi+.4)/(2*np.pi); i=np.round(ph); e=np.abs(ph-i); big=k==2; yel=np.where(big,np.mod(i,2)==0,k==1); C=np.where(yel[...,None],Y,N); g=np.where(big,1-.62*ss(.34,.5,e)*ss(0,.1,v),1-.25*ss(.55,1,v)); f=1-.35*(1-ss(0,.22,v)); s=1+.16*np.exp(-((e-.08)/.16)**2)*big; return C*(g*f*s)[...,None]
    return onto(im,p,[(1720,1000,90,85),(1815,1000,100,85),(1720,890,322,106)],fn,('sub','q','v'))
def skirt(im,p):
    t=ref('torso'); f=fill(t,NAVY,(88,500,530,712),3,500); b=fill(t,NAVY,(1035,510,1455,716),3,500); p.attr['su']=p.UV[:,0].copy(); p.attr['sv']=1-p.UV[:,1]
    def fn(a):
        y=np.clip(yr(a['Y']),512,704); F=sample(f,308+a['X']*1.88,y); B=sample(b,1245-a['X']*1.88,y); w=ss(-.35,.35,a['nd'])[...,None]; C=B*(1-w)+F*w; L=.4*swatch('linen',a['X']*2+200,a['Y']*2)+.6*np.array([.86,.785,.725]); C=np.where((a['lin']>.5)[...,None],L,C); u,v=a['su'],a['sv']; C=C*(1-.30*(1-ss(0,.16,v))+.16*np.exp(-((v-.975)/.012)**2)-.18*np.exp(-((v-.935)/.012)**2)+.10*np.exp(-(u/.02)**2)+.10*np.exp(-((1-u)/.02)**2))[...,None]; return C*1.05
    R=[(910+(i%4)*283,450+(i//4)*216,278,212) for i in range(7)]; return onto(im,p,R,fn,('sub','lin','su','sv'))
def tails(im,T):
    for i,p in enumerate(T):
        c=p.mat; p.attr['sub']=np.zeros(len(p.V)); p.attr['u']=p.UV[:,0].copy()
        def fn(a):
            u,v=a['u'],a['along']; C=swatch(c,a['X']*2.3+i*97,a['Y']*2.3+i*131); f=1+.10*np.sin(u*np.pi*2.2+i+v*2)-.36*(1-ss(0,.14,v))+.12*rim(u,.03)-.16*np.exp(-((np.minimum(u,1-u)-.085)/.022)**2)+.12*np.exp(-((v-.985)/.008)**2)-.14*np.exp(-((v-.955)/.010)**2); return C*f[...,None]
        onto(im,p,[(i*124,890,120,640)],fn,('u','along'))
    return T
def trousers(im,p):
    from garment import BAJI
    b=ref('body'); H,W=b.shape[:2]; g=lum(b); COAL=lambda a:(lum(a)<.40)&(a[...,0]-a[...,2]>-.005)&(a[...,0]-a[...,2]<.12); Fm=fill(b,COAL,(228,506,392,752),3,800); Bm=fill(b,COAL,(1141,500,1302,752),3,800); m=np.abs(b-np.median(b[:8].reshape(-1,3),0)).max(2)>.09
    ys=np.arange(500,756); Lf=np.array([np.argmax(m[y,200:397])+200 for y in ys],float); Rb=np.array([1320-np.argmax(m[y,1139:1320][::-1])-1 for y in ys],float); inF=np.array([next((x for x in range(396,250,-1) if m[y,x]),396) for y in ys],float); inB=np.array([next((x for x in range(1140,1290) if m[y,x]),1140) for y in ys],float)
    Lf,Rb,inF,inB=[smooth(a,2) for a in(Lf,Rb,inF,inB)]
    def fn(a):
        y=a['Y']; yp=np.where(y<508,508+(508-y)*.35,y); yp=np.clip(yp-I(y,[508,640,780],[0,0,22]),506,750); o,i_=[BAJI(np.clip(y,392,780).ravel())[:,k].reshape(y.shape) for k in(0,1)]; t=np.clip((a['X']-i_)/np.maximum(o-i_,1),.06,.94); fl=lambda q: I(yp,ys,q); F=sample(Fm,fl(inF)+(fl(Lf)-fl(inF))*t,yp); B=sample(Bm,fl(inB)+(fl(Rb)-fl(inB))*t,yp); w=ss(-.4,.4,a['nd'])[...,None]; C=B*(1-w)+F*w; ang=np.arctan2(a['D'],a['X']-90); return C+detail('coal',ang*150,y*2.2,9)*1.1
    p.attr['sub']=np.zeros(len(p.V)); return onto(im,p,[(0,0,900,880)],fn)
def lower(im,sh,bo,so):
    """정강이 천·신발: leg.png (오른쪽 다리라 바깥이 화면 왼쪽)"""
    from garment import CX,CD,TOE
    l=ref('leg'); NOT=lambda a:(np.abs(a-np.array([.74,.73,.75])).max(2)>.07)&~((a[...,0]-a[...,2]>.21)&(lum(a)>.36)); f=fill(l,NOT,(90,284,470,606),3,120); s=fill(l,NOT,(545,284,810,604),3,120); b=fill(l,NOT,(1105,284,1440,604),3,120)
    def fn(a):
        y=I(a['Y'],[752,760,804,849,866,886],[290,294,428,546,600,602]); x=(a['X']-CX(a['Y']))*2.45; d=(a['D']-CD(a['Y'])); F=sample(f,265-np.clip(x,-92,92),y); S=sample(s,672+np.clip(d*2.2,-90,92),y); B=sample(b,1258+np.clip(x,-92,92),y); wf=np.clip(a['nd'],0,1)**2; wb=np.clip(-a['nd'],0,1)**2; ws=a['nx']**2; return (F*wf[...,None]+B*wb[...,None]+S*ws[...,None])/(wf+wb+ws+1e-6)[...,None]
    sh.attr['sub']=np.zeros(len(sh.V)); onto(im,sh,[(630,1090,560,300)],fn)
    LEA=lambda a:(lum(a)<.42)&(a[...,0]-a[...,2]>.04); f2=fill(l,LEA,(150,602,385,964),3,500); s2=fill(l,LEA,(550,602,1000,964),3,500); b2=fill(l,LEA,(1140,600,1380,964),3,500)
    def fb(a):
        x=a['X']-CX(930); d=a['D']+20; sd=x*np.cos(TOE)-d*np.sin(TOE); fw=x*np.sin(TOE)+d*np.cos(TOE); nf=a['nx']*np.sin(TOE)+a['nd']*np.cos(TOE); ns=a['nx']*np.cos(TOE)-a['nd']*np.sin(TOE); y=I(a['Y'],[864,985,992],[606,905,955]); xs=I(fw,[-50,-30,40,80,129],[560,590,745,850,985]); F=sample(f2,265-np.clip(sd*2.6,-100,100),y); S=sample(s2,xs,y); B=sample(b2,1258+np.clip(sd*2.6,-96,96),y); T=sample(f2,265-np.clip(sd*2.55,-98,98),I(fw,[30,129],[700,895])); wf=np.clip(nf,0,1)**2*1.2; wb=np.clip(-nf,0,1)**2*1.2; ws=ns**2; wt=np.clip(a['nu'],0,1)**2*ss(30,60,fw)*1.5; C=(F*wf[...,None]+B*wb[...,None]+S*ws[...,None]+T*wt[...,None])/(wf+wb+ws+wt+1e-6)[...,None]; q=a['uv']; return C*np.where(q<.0,1,1)[...,None]*(1.06-.0*q)[...,None]
    bo.attr['sub']=np.zeros(len(bo.V)); bo.attr['uv']=bo.UV[:,1].copy(); onto(im,bo,[(1200,1090,600,440)],fb,('uv',))
    def fs(a):
        x=a['X']-CX(930); d=a['D']+20; fw=x*np.sin(TOE)+d*np.cos(TOE); xs=I(fw,[-50,129],[556,992]); y=I(a['Y'],[969,990],[906,957]); return sample(s2,xs,y)*.95
    so.attr['sub']=np.zeros(len(so.V)); return onto(im,so,[(1810,1090,230,60)],fs)
def outfit_atlas():
    import outfit,garment
    im=np.full((OS,OS,3),.2,np.float32); J=jacket(im,outfit.jacket()); C=collar(im,outfit.collar()); S=sash(im,outfit.sash()); K=knot(im,outfit.knot()); Q=skirt(im,outfit.skirt()); T=tails(im,outfit.tails()); B=trousers(im,garment.baji()); sh,bo,so=garment.shin(),garment.boot(),garment.sole(); lower(im,sh,bo,so); L=[J,C,S,K,Q]+T+[B,sh,bo,so]; m=garment.mirror; return im,L+[m(q) for q in (B,sh,bo,so)]
if __name__=='__main__':
    import view,export,bpy,time
    t=time.time(); im,P=outfit_atlas(); save(im,'/tmp/work/outfit_tex.png'); print('atlas',round(time.time()-t,1)); view.reset(); m=export.material('outfit',tex='/tmp/work/outfit_tex.png',double=True)
    for p in P: p.attr={}; export.mesh(p,m)
    c=(0,0,z(560)) if False else (0,0,(990-575)*PX); h=870*PX; view.shots('/tmp/work/tex.png',[(0,0,c,h),(-90,0,c,h),(180,0,c,h),(-35,8,c,h)],res=(520,900),color='TEXTURE',cavity=False,shadow=False)
