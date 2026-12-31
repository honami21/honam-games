# 팔을 든 자세의 겨드랑이 손질: 가슴 위에 동그랗게 붙은 어깨 끝을 지워 가슴과 팔의 살을 잇고, 겨드랑이에는 짧은 주름 하나만 남긴다(만세 동작과 같은 모양).
import math
import numpy as np
from scipy import ndimage as nd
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
