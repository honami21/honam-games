"""팔·손·붕대(1024), 망토(1024, 구멍 있음), 대검(1024x512, 구멍 있음), 노끈(반복 무늬)."""
import numpy as np
from tex import *
# ================================================================ 팔
AS=1024
def frame(p,side,J):
    """팔 기준 좌표: S(0 어깨 1 팔꿈치 2 손목), 바깥·앞 방향의 각도와 거리"""
    sg=1 if side=='Left' else -1; A,E,H=(J[side+k]['head'] for k in('Arm','ForeArm','Hand')); V=p.V; L1=np.linalg.norm(E-A); L2=np.linalg.norm(H-E); d1=(E-A)/L1; d2=(H-E)/L2; t1=(V-A)@d1/L1; t2=(V-E)@d2/L2; k=ss(-.12,.12,((V-E)@norm(d1+d2))/((L1+L2)/2)); S=t1*(1-k)+(1+t2)*k; d=norm(d1+d2); front=norm(np.array([0,-1.,0])-d*(-d[1])); out=norm(np.cross(front,d)*sg); out=out*np.sign(out[0]*sg) if abs(out[0])>1e-6 else out
    c=np.where((S<1)[:,None],A+(E-A)*S[:,None],E+(H-E)*(S-1)[:,None]); q=V-c; a=q@out/PX; b=q@front/PX; return S,a,b
def armparts(side='Left'):
    """팔(손목까지)·손·붕대로 나눈다. UV 는 왼쪽·오른쪽이 같이 쓴다"""
    import arms
    p=arms.arm(side); J=arms.hero().J; S,a,b=frame(p,side,J); p.attr={'S':S,'a':a,'b':b}; F=p.F; fs=np.array([S[f].mean() for f in F]); hand=fs>1.93; keep=(fs<1.26)|hand; out=[]
    q=p.copy(); q.F=[f for f,k,h in zip(F,keep,hand) if k and not h]; out.append(cyl(prune_(q)))
    h=p.copy(); h.F=[f for f,k in zip(F,hand) if k]; h=prune_(h); out.append(handuv(h,side,J)); return out
def prune_(p):
    from garment import prune
    return prune(p)
def cyl(p):
    """원통 펼침: 뒤(각도 -90)에서 이음새. 면마다 이음새를 넘는 꼭짓점을 새로 만든다"""
    an=np.arctan2(p.attr['b'],p.attr['a']); u=np.mod((an+np.pi/2)/(2*np.pi),1); V=list(p.V); U=list(u); src=list(range(len(p.V))); F=[]; memo={}
    for f in p.F:
        w=np.array([u[i] for i in f])
        if w.max()-w.min()>.5:
            g=[]
            for i in f:
                if u[i]<.5:
                    if i not in memo: memo[i]=len(src); src.append(i); U.append(u[i]+1)
                    g.append(memo[i])
                else: g.append(i)
            F.append(g)
        else: F.append(f)
    src=np.array(src); q=Part(p.name,p.V[src],F,np.stack([np.array(U)/1.06,1-(p.attr['S'][src]+.45)/1.75],1),'arm',{k:w[src] for k,w in p.W.items()}); q.attr={k:x[src] for k,x in p.attr.items()}; q.attr['ang']=(np.array(U)*2*np.pi-np.pi/2); q.attr['kind']=np.zeros(len(src)); return q
def handuv(p,side,J):
    """손: 손등과 손바닥을 각각 납작하게 비춘다"""
    H=J[side+'Hand']['head']; M=J[side+'HandMiddle1']['head']; I_=J[side+'HandIndex1']['head']; P_=J[side+'HandPinky1']['head']; f=norm(M-H); l=norm((I_-P_)-f*((I_-P_)@f)); n=np.cross(f,l); sg=1 if side=='Left' else -1
    # n 이 손바닥 쪽을 보게: 손바닥은 몸 안쪽·아래
    if n@np.array([-sg,0,-.4])<0: n=-n
    nn=p.normals(); fnp=np.array([nn[g].mean(0)@n for g in p.F]); from herobody import HS
    a=(p.V-H)@f/PX/HS; b=(p.V-H)@l/PX/HS; c=(p.V-H)@n/PX/HS; V=[];U=[];F=[];src=[];memo={}
    for g,d in zip(p.F,fnp):
        k=int(d>0); r=[]
        for i in g:
            if (k,i) not in memo: memo[(k,i)]=len(src); src.append(i); U.append((k,a[i],b[i]))
            r.append(memo[(k,i)])
        F.append(r)
    src=np.array(src); U=np.array(U); u=(U[:,2]+46)/92; v=1-(U[:,1]+14)/118; q=Part('hand',p.V[src],F,np.stack([u,v],1),'arm',{k:w[src] for k,w in p.W.items()}); q.attr={k:x[src] for k,x in p.attr.items()}; q.attr['ang']=np.zeros(len(src)); q.attr['kind']=1+U[:,0]; q.attr['ha']=a[src]; q.attr['hb']=b[src]; q.attr['hc']=c[src]; return q
BAN=[(1.17,34.5,32.5),(1.315,33.2,31.5),(1.43,31.4,29.8),(1.555,28.6,27.2),(1.68,25.4,24.2),(1.80,22.6,21.8),(1.905,20.6,19.7),(2.0,18.8,17.8)]
def bandage(side,n=16):
    import arms
    from garment import frames
    J=arms.hero().J; sg=1 if side=='Left' else -1; E,H=J[side+'ForeArm']['head'],J[side+'Hand']['head']; A=J[side+'Arm']['head']; d=norm(H-E); front=norm(np.array([0,-1.,0])+d*d[1]); out=norm(np.cross(front,d)); out*=np.sign(out[0]*sg); q=np.linspace(0,2*np.pi,n+1)-np.pi/2; R=[];S=[];K=[]
    def ring(s,ra,rb,tilt): t=s-1+tilt*np.cos(q*1+.8)*.022; return E+(H-E)*t[:,None]+out*(np.cos(q)*ra*PX)[:,None]+front*(np.sin(q)*rb*PX)[:,None]
    for i in range(len(BAN)-1):
        (s0,a0,b0),(s1,a1,b1)=BAN[i],BAN[i+1]; t=(-1)**i
        R+= [ring(s0,a0-.9,b0-.9,-t if i else 0),ring(s0+(s1-s0)*.5,(a0+a1)/2+1.5,(b0+b1)/2+1.5,0),ring(s1+.006,a1+1.6,b1+1.6,t if i<len(BAN)-2 else 0)]; S+=[s0,(s0+s1)/2,s1]
    R=np.array([ring(BAN[0][0]+.02,24,24,0)]+R+[ring(BAN[-1][0]-.02,13,12.5,0)]); S=[S[0]-.004]+S+[S[-1]+.004]; m=len(R); F=grid(n,m-1); V=R.reshape(-1,3); S=np.array(S); U=np.stack(np.broadcast_arrays(np.linspace(0,1,n+1)[None],1-((S-S[0])/(S[-1]-S[0]))[:,None]),-1).reshape(-1,2); p=Part('bandage',V,F,U,'arm'); nn=p.normals(); cc=E+(H-E)*((np.repeat(S,n+1)-1)[:,None])
    if (nn*(V-cc)).sum()<0: p.F=[f[::-1] for f in p.F]
    p.attr={'S':np.repeat(S,n+1),'a':np.zeros(len(V)),'b':np.zeros(len(V)),'ang':np.tile(q,m),'kind':np.full(len(V),3.)}; k=ss(1.8,2.05,p.attr['S'])*.5; p.W={side+'ForeArm':1-k,side+'Hand':k}; return p
ARECT=[(0,0,640,600),(650,0,370,475),(650,485,370,475),(0,610,640,410)]
SKIN=lambda a:(a[...,0]-a[...,2]>.17)&(a[...,0]>.42)
def arms_atlas():
    im=np.full((AS,AS,3),.5,np.float32); em=np.zeros((AS,AS,3),np.float32); r=ref('arm'); L=[]
    # 무늬(파랑)와 붕대를 지운 살색, 붕대만 남긴 그림
    v=[fill(r,SKIN,b,3,300) for b in((120,10,400,1010),(620,10,880,1010),(1135,10,1390,1010))]; LIN=lambda a:(a[...,0]-a[...,2]<.17)&(a[...,0]-a[...,2]>.055)&(lum(a)>.42); w=[fill(r,LIN,b,3,300) for b in((170,488,365,748),(665,488,860,748),(1148,496,1332,746))]
    m=np.abs(r-np.median(r[:8].reshape(-1,3),0)).max(2)>.08; ys=np.arange(24,746); ed=[]
    for x0,x1 in((120,400),(620,880),(1135,1390)): ed.append((smooth(np.array([x0+np.argmax(m[y,x0:x1]) for y in ys],float),3),smooth(np.array([x1-1-np.argmax(m[y,x0:x1][::-1]) for y in ys],float),3)))
    ya=lambda S: np.where(S<1,98+337*S,435+310*(S-1)); base=np.array([.875,.575,.405]); mark=np.asarray(Image.open(REF+'fire-mark.png').convert('RGB')).astype(np.float32)/255
    def view(src,k,t,S,cl=.86):
        """t -1(왼쪽 가장자리)~1"""
        y=np.clip(ya(S),26,744); l,q=I(y,ys,ed[k][0]),I(y,ys,ed[k][1]); return sample(src[k],(l+q)/2+np.clip(t,-cl,cl)*(q-l)/2,y)
    def fn(a):
        S,an,k=a['S'],a['ang'],np.round(a['kind']); ca,sa=np.cos(an),np.sin(an); wl=np.clip(ca,0,1)**1.5; wf=np.clip(sa,0,1)**1.5; wm=np.clip(-ca,0,1)**1.5; wb=np.clip(-sa,0,1)**1.5*.8
        def mix(src): return (view(src,0,-sa,S)*wl[...,None]+view(src,1,ca,S)*wf[...,None]+view(src,2,sa,S)*wm[...,None]+(view(src,0,np.full_like(ca,.55),S)*ss(-.5,.5,ca)[...,None]+view(src,2,np.full_like(ca,-.55),S)*(1-ss(-.5,.5,ca))[...,None])*wb[...,None])/(wl+wf+wm+wb+1e-6)[...,None]
        A=mix(v); A=A*.86+base*.14; A=A+detail('skin',an*110,S*240,10)*.5; W=mix(w); W=W+detail('linen',an*90,S*260,7)*.7
        # 손
        ha,hb,hc=a['ha'],a['hb'],a['hc']; C=np.broadcast_to(base*1.0,A.shape).copy(); C=C+detail('skin',hb*3,ha*3,12)*.6; kn=np.exp(-((ha-41)/5.5)**2)*.10*(k==1); C=C*(1-.10*ss(46,84,ha)+.02)[...,None]; C[...,1]-=kn*.55; C[...,2]-=kn*.6
        return np.where((k==0)[...,None],A,np.where((k==3)[...,None],W,C))
    from kit import Part as _P
    for side in('Left','Right'):
        a,h=armparts(side); b=bandage(side)
        for q in(a,h,b):
            for k in('ha','hb','hc'): q.attr.setdefault(k,np.zeros(len(q.V)))
        q=join('arm_'+side,[a,h,b],'arm')
        # 손은 등/바닥 두 자리: sub 를 다시 매긴다
        sub=np.where(q.attr['kind']<.5,0,np.where(q.attr['kind']<1.5,1,np.where(q.attr['kind']<2.5,2,3))); q.attr['sub']=sub
        if side=='Left': onto(im,q,ARECT,fn,('S','ang','kind','ha','hb','hc'),sub)
        else: place(q,ARECT,(AS,AS),sub)
        L.append(q)
    # 도깨비불 무늬: 어깨 바깥 앞쪽
    x0,y0,w_,h_=ARECT[0]; X,Y=np.meshgrid(np.arange(w_),np.arange(h_)); u=(X+.5-1.5)/(w_-3)*1.06; S=(Y+.5-1.5)/(h_-3)*1.75-.45; an=u*2*np.pi-np.pi/2; R=31.; dx=(an-np.radians(27))*R; dy=(S-.36)*132; sc=80/880.; cx,cy=1111.,496.     # 그림 오른쪽 것이 왼팔
    # 왼팔을 바깥에서 보면 앞이 화면 왼쪽: 각도가 커질수록(앞으로) 화면 왼쪽
    M=sample(mark,cx-dx/sc,cy+dy/sc); inside=(np.abs(dx/sc)<230)&(np.abs(dy/sc)<470); M=M*inside[...,None]; g=np.clip(lum(M)*1.6,0,1)[...,None]; a=im[y0:y0+h_,x0:x0+w_]; core=ss(.28,.5,lum(M))[...,None]; halo=nd.gaussian_filter(core[...,0],9)[...,None]; a[:]=a*(1-.35*halo*(1-core)); d=nd.distance_transform_edt(core[...,0]>.5); inn=ss(1.5,7.5,nd.gaussian_filter(d,1.2))[...,None]; wide=nd.gaussian_filter(core[...,0],22)[...,None]; a[:]=a*(1-core)+(np.array([.10,.36,.66])*(1-inn)+np.array([.30,.62,.80])*inn)*core
    em[y0:y0+h_,x0:x0+w_]=np.clip(core*(np.array([.05,.40,.86])*(1-inn)+np.array([.34,.80,1.0])*inn)+(1-core)*(halo*np.array([.02,.20,.52])*1.0+wide*np.array([.01,.10,.30])*.9),0,1)
    return im,em,L
# ================================================================ 망토
CS=1024; CR=[(24,0,630,1020),(700,0,320,1020)]
def cape_atlas():
    import cape
    im=np.full((CS,CS,3),.18,np.float32); al=np.zeros((CS,CS),np.float32); al[:,684:]=1; r=ref('cape'); bg=np.median(r[:8].reshape(-1,3),0); m=np.abs(r-bg).max(2)>.12; C=nd.binary_erosion(m,iterations=3); d,i=nd.distance_transform_edt(~C,return_indices=True); f=r[i[0],i[1]]; ms=nd.gaussian_filter(m.astype(np.float32),.8)
    b=cape.body(); b.attr['sub']=np.zeros(len(b.V)); b.attr['v']=1-b.UV[:,1]; keep={}
    def pos(a):
        y=85+(a['Y']-147)*1.364; l=1050-(y-260)*.153; q=1421+(y-260)*.149; return (l+q)/2-a['u']*(q-l)/2*.995,y      # 뒤에서 보면 캐릭터 왼쪽이 화면 왼쪽
    def fn(a):
        x,y=pos(a); yy=np.where(y<486,486+(486-y)*.55,y); top=1-ss(470,560,y); P=sample(f,x,np.clip(yy,0,930)); Q=swatch('cape',a['u']*330+500,a['Y']*1.9); C=P*(1-.7*top[...,None])+Q*.7*top[...,None]; keep['p']=(x,y); return (C+detail('cape',a['u']*380,a['Y']*2.0,9)*.9)*1.12
    onto(im,b,[CR[0]],fn,('u','v')); x,y=keep['p']; A=sample(ms[...,None],x,y)[...,0]
    from PIL import ImageDraw
    h=Image.new('L',(1536,1024),0); D=ImageDraw.Draw(h)
    for g in([(1077,716),(1087,690),(1100,673),(1097,703),(1085,733)],[(1387,622),(1398,636),(1407,656),(1405,676),(1392,656)],[(1215,752),(1222,735),(1241,718),(1262,737),(1262,800),(1240,800),(1215,800)]): D.polygon(g,fill=255)
    H=np.asarray(h).astype(np.float32)/255; A=A*(1-sample(H[...,None],x,y)[...,0]); wx,wy,wX,wY=b.win; al[wy:wY,wx:wX]=np.where(y<560,1,A)
    # 떨어져 나온 점은 지운다
    q=al[:,:672]>.4; lab,n=nd.label(q); sz=nd.sum(q,lab,range(1,n+1)); al[:,:672]*=nd.binary_dilation(lab==1+int(np.argmax(sz)),iterations=2)
    c=cape.cowl(); c.attr['sub']=np.zeros(len(c.V)); c.attr['uu']=c.UV[:,0].copy(); c.UV=np.stack([c.UV[:,1],c.UV[:,0]],1)
    def fc(a):
        r_=a['row']; e=np.cos(np.pi*r_); e=np.where((r_>.6)&(r_<7.6),-e,0); C=.75*swatch('cape',r_*70,a['uu']*900)+.25*np.array([.235,.200,.215]); C=C*(1+.34*np.clip(e,0,1)**2-.52*np.clip(-e,0,1)**1.5)[...,None]; C=C+np.array([.10,.075,.075])*(np.exp(-((r_-7.12)/.16)**2)*.9+np.exp(-((r_-5.05)/.13)**2)*.35+np.exp(-((r_-3.05)/.13)**2)*.35+np.exp(-((r_-1.05)/.13)**2)*.3)[...,None]; return C*(1-.45*ss(7.35,8,r_)-.35*(1-ss(0,.7,r_)))[...,None]*1.1
    onto(im,c,[CR[1]],fc,('row','uu')); return np.dstack([im*np.array([.84,.86,.96],np.float32),al]),[b,c]
def place_mask(R):
    x,y,w,h=R; return slice(y,y+h),slice(x,x+w)
# ================================================================ 대검
SW_,SH_=1024,512
def sword_atlas():
    import sword
    r=ref('sword'); im=np.zeros((SH_,SW_,3),np.float32)+.25; em=np.zeros_like(im); al=np.ones((SH_,SW_),np.float32); bg=np.median(r[:8].reshape(-1,3),0); m=np.abs(r-bg).max(2)>.09; e=nd.binary_erosion(m,iterations=2); d,i=nd.distance_transform_edt(~e,return_indices=True); f=r[i[0],i[1]]
    LINEN=lambda a:(lum(a)>.50)&(a[...,0]-a[...,2]>.06)&(a[...,0]-a[...,2]<.22); cl=fill(r,LINEN,(428,228,822,366),2,300)
    NR=lambda a:~((a[...,0]-a[...,2]>.20)&(lum(a)>.33))&~((lum(a)>.55)&(a[...,0]-a[...,2]>.07)); g=f.copy(); g[80:330,360:1514]=fill(f,NR,(360,80,1514,330),4,300)[80:330,360:1514]; hd=fill(f,NR,(340,140,480,300),3,200)
    # 자리: 칼날(0,0,1024,212) 손잡이(0,216,342,150) 천(350,216,392,136)
    R=dict(blade=((362,84,1514,316),(0,0,1024,212)),handle=((30,136,372,290),(0,216,342,154)),rag=((428,228,820,364),(350,216,392,136)))
    def blit(src,box,rc,dst):
        x0,y0,x1,y1=box; x,y,w,h=rc; X,Y=np.meshgrid(x0+(np.arange(w)+.5)/w*(x1-x0)-.5,y0+(np.arange(h)+.5)/h*(y1-y0)-.5); v=sample(src if src.ndim==3 else src[...,None],X,Y); dst[y:y+h,x:x+w]=v if dst.ndim==3 else v[...,0]
    blit(g,*R['blade'],im); blit(f,*R['handle'],im); blit(cl,*R['rag'],im); a=nd.gaussian_filter((m&(LINEN(r)|LINEN(nd.gaussian_filter(r,(1.5,1.5,0))))).astype(np.float32),.7); lab,n=nd.label(a>.3); sz=nd.sum(a>.3,lab,range(1,n+1)); a=a*np.isin(lab,1+np.where(sz>900)[0]); blit(a,*R['rag'],al)
    B=im[...,2]-im[...,0]; k=ss(.12,.42,B); k[212:]=0; em[:]=np.clip(im*k[...,None]*1.15,0,1); im[:212]=np.clip(im[:212]*1.12,0,1); P=[]
    def uv(p,n): (x0,y0,x1,y1),(x,y,w,h)=R[n]; p.UV=np.stack([(x+(np.clip(p.attr['px'],x0+1,x1-1)-x0)/(x1-x0)*w)/SW_,1-(y+(np.clip(p.attr['py'],y0+1,y1-1)-y0)/(y1-y0)*h)/SH_],1); return p
    P=[uv(sword.blade(),'blade'),uv(sword.handle(),'handle'),uv(sword.rag(1),'rag'),uv(sword.rag(-1),'rag')]
    for p in P: p.attr={}
    return np.dstack([im,al]),em,P,sword.ropes()
# ================================================================ 노끈(반복)
def rope_tile(W=128,H=256):
    s=ref('hard-swatches'); x0,x1=1323,1411; c=s[522:1000,x0:x1]; g=lum(c)-lum(c).mean(); ac=[(g[:-k]*g[k:]).mean() for k in range(60,240)]; per=60+int(np.argmax(ac)); X,Y=np.meshgrid(np.abs(np.linspace(-1,1,W,endpoint=False)),(np.arange(H)+.5)/H*per); half=X*0
    # 한 바퀴에 땋은 줄이 두 번: 앞면 가운데가 굵은 부분
    u=np.linspace(0,2,W,endpoint=False)%1; X=np.broadcast_to(3+u*(x1-x0-7),(H,W)); a=sample(c,X,Y); b=sample(c,X,Y+per); w=ss(.75,1,Y/per)[...,None]; b2=sample(c,X,np.maximum(Y-per,0)); return np.clip((a*(1-w)+b2*w if False else a)*1.06,0,1),per
if __name__=='__main__':
    import view,export,bpy,sys,sword,cape
    from garment import mirror
    A,E,PA=arms_atlas(); save(A,'/tmp/work/arm_tex.png'); save(E,'/tmp/work/arm_em.png'); C,PC=cape_atlas(); Image.fromarray((np.clip(C,0,1)*255+.5).astype(np.uint8)).save('/tmp/work/cape_tex.png'); S,SE,PS,RS=sword_atlas(); Image.fromarray((np.clip(S,0,1)*255+.5).astype(np.uint8)).save('/tmp/work/sword_tex.png'); save(SE,'/tmp/work/sword_em.png'); T,per=rope_tile(); save(T,'/tmp/work/rope_tex.png'); print('rope period',per)
    view.reset(); m={k:export.material(k,tex=f'/tmp/work/{k}_tex.png',double=True,alpha=k in('cape','sword')) for k in('arm','cape','sword','rope')}
    for p in PA+PC: q=p.copy(); q.attr={}; export.mesh(q,m['cape' if p in PC else 'arm'])
    for q in cape.all_()[2:]:
        if q.name in('rope','tassel'): export.mesh(q,m['rope'])
    for p,k in [(q,'sword') for q in PS]+[(RS,'rope')]: q=p.copy(); q.V=q.V@np.array([[0,0,1.],[0,1,0],[-1,0,0]]).T+[1.1,0,1.5]; export.mesh(q,m[k])
    c=(.25,0,(990-520)*PX); h=760*PX; view.shots('/tmp/work/tex2.png',[(0,0,c,h),(180,0,c,h),(60,8,c,h)],res=(820,780),color='TEXTURE',cavity=False,shadow=False)
