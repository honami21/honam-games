# 팔 안쪽 주름 손질.
# fix: 팔을 든 자세의 겨드랑이. 가슴 위에 동그랗게 붙은 어깨 끝을 지워 가슴과 팔의 살을 잇고, 겨드랑이에는 짧은 주름 하나만 남긴다(만세 동작과 같은 모양).
import sys,os,math
import numpy as np
from scipy import ndimage as nd
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hands as HD
AT={'hello':{1:(286.5,305.5),2:(286,303.5),3:(285.5,302.5),4:(286,305.5),5:(286.5,305.5),6:(286.5,305.5),7:(287,305.5)}}      # 그림 번호마다 겨드랑이(몸 옆선과 팔 아랫선이 만나는 곳, 공통 칸)
SKIN=np.array([254,195,150],float); DEEP,PALE=np.array([44,14,4],float),np.array([176,84,40],float)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fix(a,tag,i,arm):
    """a: 한 장면(알파를 곱한 0~1, 공통 칸), arm: 밑그림에서 든 팔의 자리"""
    if i not in AT.get(tag,{}): return a
    J=AT[tag][i]; H,W=a.shape[:2]; n=4; al=a[...,3:]; c=np.where(al>1e-3,a[...,:3]/np.maximum(al,1e-3),0)*255; Y,X=np.mgrid[0:H,0:W].astype(float)
    # 주름: 겨드랑이에서 가슴 쪽 위로 가늘어지는 곡선
    P=[(J[0]+.5,J[1]+.5),(J[0]-6.2,J[1]-4.5),(J[0]-8.2,J[1]-15)]; t=np.linspace(0,1,60); q=np.stack([(1-t)**2*P[0][k]+2*t*(1-t)*P[1][k]+t*t*P[2][k] for k in (0,1)],-1)
    y0,x0=int(J[1])-32,int(J[0])-30; h,w=44,64; yy,xx=np.mgrid[0:h*n,0:w*n]; px,py=(xx+.5)/n-.5+x0,(yy+.5)/n-.5+y0; D=np.hypot(px[...,None]-q[:,0],py[...,None]-q[:,1]); k=D.argmin(-1); r=1.9*(1-t)**.8+.35; line=np.clip((r[k]-D.min(-1))*n+.5,0,1); col=DEEP+(PALE-DEEP)*ss(.05,.8,t)[k][...,None]; line=line.reshape(h,n,w,n).mean((1,3)); col=col.reshape(h,n,w,n,3).mean((1,3))
    # 어깨 끝의 동그란 갈색 테두리: 주름의 왼쪽과 위쪽에서 살색으로 바꾼다
    bx=np.interp(Y,[P[2][1],(P[2][1]+J[1])/2-1,J[1]],[P[2][0],q[34][0],J[0]]); left=(X<bx+.5)|(Y<P[2][1]); zone=(X>J[0]-24)&(X<J[0]+4)&(Y>J[1]-29)&(Y<J[1]+16)&left; dark=c.max(-1)<92; edge=nd.binary_dilation(nd.binary_opening(dark,iterations=1),iterations=1)&(Y<J[1]-20)
    m=zone&~dark&~edge&(al[...,0]>.9); soft=nd.gaussian_filter(m.astype(float),.6)*(al[...,0]>.9)*~dark*(1-ss(J[1]-1,J[1]+15,Y)); z=c*(1-soft[...,None])+SKIN*soft[...,None]
    # 팔 아래쪽의 진한 그늘은 다른 동작만큼 옅게
    s=nd.binary_dilation(arm>.3,iterations=8)*ss(168,205,z[...,0])*(al[...,0]>.9)*.55; z=z+(SKIN-z)*s[...,None]
    o=z.copy(); v=line[...,None]; o[y0:y0+h,x0:x0+w]=z[y0:y0+h,x0:x0+w]*(1-v)+col*v; return np.concatenate([(o/255).clip(0,1)*al,al],-1).astype(np.float32)
# 가슴 앞으로 올린 팔(앞으로 달리기). 그림 번호마다 (팔, 주름의 시작(손과 팔뚝이 만나는 모서리)·가운데·끝, 윗팔에서 내려오는 주름의 시작과 끝)
FOLD={'front-run':{0:('R',((289.8,294.2),(297,298),(303.5,301.2)),None),1:('R',((287.6,302.4),(294.5,306.2),(301.5,309.8)),None),2:('R',((283.2,311.2),(290,314.6),(297.2,317.4)),None),3:('R',((280,325),(288,325.2),(295.5,324.6)),((273.4,308),(280.6,323.2))),6:('L',((209.6,309.6),(201,309.8),(193,309.2)),((212.5,294),(206.4,308))),7:('L',((207.2,294.4),(200,298),(192.8,301.2)),None)}}
INK,NAVY,YEL,SHADE=(26,10,4),(27,46,92),(253,210,48),(253,180,131)
# 한두 점짜리 흠: (색, 처음 x y, 끝 x y, 굵기의 절반[, 1 이면 어두운 선은 두고 색만 바꾼다])
DOTS={'front-run':{0:((SKIN,197.6,345,197.6,345.6,1.5),(INK,200.8,322.5,203.4,330,1.3)),1:((SKIN,196.4,355,197.6,355,1.5),),2:((SKIN,194.8,363.4,194.8,364.4,1.5),),3:((SKIN,192.2,375.6,192.2,376.6,1.6),),4:((INK,212,348.4,219,349,1.3),(INK,280.8,319,282.8,323,1.5)),5:((INK,203.8,321.6,207.6,323.8,1.9),(INK,280.8,313,283.2,317,1.5)),6:(),7:()},
 'back-run':{0:((SHADE,310.2,309.4,310.9,312.6,1.7),),1:((SHADE,312.2,317.6,313.1,321,1.6),(YEL,240,390,244,393.4,2.6,1),(NAVY,246.6,391,247.6,399,2.4,1)),2:((SHADE,313.4,324.4,314.2,327.4,1.6),(YEL,240.4,392.4,243.6,397,2.2,1),(NAVY,246.6,393.6,248.4,405,2.6,1),(NAVY,197.4,399.6,195.6,407,2.4,1),(INK,195,410,195,412.4,1.6)),3:(),4:((YEL,235,394.8,241,396.4,2.4,1),),5:((INK,245,396.5,244.8,404.5,2.3),),6:((INK,243.8,391,243.6,404.5,2.3),),7:()}}
def stroke(o,q,r,col,n=4):
    """점 q 를 잇는 선. r: 점마다 굵기의 절반"""
    x0,y0=(q.min(0)-6).astype(int); x1,y1=(q.max(0)+7).astype(int); yy,xx=np.mgrid[0:(y1-y0)*n,0:(x1-x0)*n]; D=np.hypot(((xx+.5)/n-.5+x0)[...,None]-q[:,0],((yy+.5)/n-.5+y0)[...,None]-q[:,1]); m=np.clip((r-D).max(-1)*n+.5,0,1).reshape(y1-y0,n,x1-x0,n).mean((1,3))[...,None]; b=slice(y0,y1),slice(x0,x1); o=o.copy(); o[b]=np.concatenate([o[b][...,:3]*(1-m)+np.array(col)/255*o[b][...,3:]*m,o[b][...,3:]],-1); return o
LINE=lambda p,q,n=60:np.linspace(p,q,n)
def fold(a,new,tag,i,k,rec):
    """바꿔 끼운 손의 팔뚝 선이 살 위에서 뭉툭하게 끊긴 것을 지우고, 끝이 가늘어지는 주름으로 다시 그린다. new: 새 손만, rec: 손의 자리"""
    if FOLD.get(tag,{}).get(i,' ')[0]!=k: return a
    _,L,C=FOLD[tag][i]; Y,X=np.mgrid[0:a.shape[0],0:a.shape[1]].astype(float); L=np.array(L); z=1 if L[2,0]>L[0,0] else -1
    def near(p,q): d=(q[0]-p[0],q[1]-p[1]); t=np.clip(((X-p[0])*d[0]+(Y-p[1])*d[1])/(d[0]**2+d[1]**2),0,1); return np.hypot(X-p[0]-t*d[0],Y-p[1]-t*d[1])
    hole=near(L[0],L[2]+.1*(L[2]-L[0]))<5.6
    if C: C=np.array(C); q=C[0]*.4+C[1]*.6; hole|=(near(q,C[1])<5.5)|(near(C[0]+(4.5*z,-1),q+(6*z,0))<2.6)|(near(C[1],(L[0,0]*.3+L[2,0]*.7,L[2,1]-5))<6)
    c=np.where(a[...,3:]>1e-3,a[...,:3]/np.maximum(a[...,3:],1e-3),0)*255; skin=(a[...,3]>.99)&(np.abs(c-SKIN).max(-1)<16); o=HD.inpaint(a,hole,nd.binary_erosion(skin)&~hole,4,20)
    if C is not None: o=stroke(o,LINE(*C),1.9,INK)
    t=np.linspace(0,1,80)[:,None]; m=2*L[1]-(L[0]+L[2])/2; o=stroke(o,(1-t)**2*L[0]+2*t*(1-t)*m+t*t*L[2],.35+1.6*(1-t[:,0]**1.6),INK); n=new*HD.smooth(-13,-9,HD.local(rec['W'],rec['g'],1.)[0])[...,None]; return (n+o*(1-n[...,3:])).astype(np.float32)
def dots(a,tag,i):
    if i not in DOTS.get(tag,{}): return a
    al=a[...,3:]; c=np.where(al>1e-3,a[...,:3]/np.maximum(al,1e-3),0)*255; lab=nd.label(al[...,0]<.999,np.ones((3,3)))[0]; al=np.where((lab>0)&~np.isin(lab,np.unique(lab[al[...,0]<.5])),1,al[...,0])[...,None]      # 그림 안쪽의 반투명한 점은 메운다
    r,g,b=c[...,0],c[...,1],c[...,2]; m=(b>r+15)&(r<70); c[...,1]=np.where(m,np.minimum(g,(r+b)/2-8),g); a=np.concatenate([c/255*al,al],-1)      # 남색에 묻어 온 초록 기운
    for col,x0,y0,x1,y1,w,*tint in DOTS[tag][i]:
        o=stroke(a,LINE((x0,y0),(x1,y1),30),w,(255,255,255) if tint else col)
        if tint: k=np.clip((stroke(np.concatenate([a[...,:3]*0,a[...,3:]],-1),LINE((x0,y0),(x1,y1),30),w,(255,255,255))[...,:1])/np.maximum(a[...,3:],1e-3),0,1); t=np.clip((c.max(-1,keepdims=True)-45)/60,0,1); o=np.concatenate([a[...,:3]*(1-k)+((1-t)*np.array(INK)+t*np.array(col))/255*a[...,3:]*k,a[...,3:]],-1)
        a=o
    return a.astype(np.float32)
