# 들판을 바로 위에서 본 그림: python3 fieldplan.py (땅만 20초)
import sys, time; t=time.time(); sys.path.insert(0,'/home/user/honam-games/tools/rpg3d/voxel-hunt')
import meadow as M, numpy as np
from PIL import Image
M.place(); print('place', round(time.time()-t,1)); X,Z,h,walk,field,wall,d,w,house,e,rice=M.ground(); print('ground', round(time.time()-t,1), h.min(), h.max())
img=np.zeros(h.shape+(3,)); img[:]=[190,150,90]; img[field[1]>128]=[170,90,60]; img[rice<0]=[110,80,60]; img[d<0]=[215,165,120]; img[w<0]=[90,150,190]; img*= (0.7+0.3*np.clip((h[...,None]+1)/4,0,1)); img[wall<0]*=.55
g=np.gradient(h); img*= np.clip(1+(-g[0]-g[1])[...,None]*3,.6,1.4)
Image.fromarray(np.clip(img,0,255).astype(np.uint8).transpose(1,0,2)).save('/tmp/w/plan.png')
