# 곡마다 어느 음이 많이 울리는지(음이름 열둘): python3 chroma.py 파일…
import sys,subprocess,numpy as np
N=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
for f in sys.argv[1:]:
    x=np.frombuffer(subprocess.run(['/usr/local/bin/ffmpeg','-v','error','-i',f,'-ac','1','-ar','11025','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(float)/32768
    w=8192; c=np.zeros(12); lo=np.zeros(12); win=np.hanning(w); fr=np.fft.rfftfreq(w,1/11025); ok=(fr>55)&(fr<1800); m=np.zeros(len(fr),int); m[ok]=np.round(12*np.log2(fr[ok]/261.6256)).astype(int)%12; cents=np.zeros(len(fr)); cents[ok]=(12*np.log2(fr[ok]/261.6256)+.5)%1-.5
    off=[]
    for i in range(0,len(x)-w,w//2):
        S=np.abs(np.fft.rfft(x[i:i+w]*win)); S[~ok]=0
        pk=np.where((S[1:-1]>S[:-2])&(S[1:-1]>S[2:])&(S[1:-1]>S.max()*.12))[0]+1
        for k in pk: c[m[k]]+=S[k]; off.append((cents[k],S[k]))
        for k in pk:
            if fr[k]<260: lo[m[k]]+=S[k]
    c/=c.max(); lo/=lo.max() or 1
    print(f.split('/')[-1],' '.join(f'{n}{v:.2f}' for n,v in zip(N,c)),'| 낮은 음',' '.join(f'{n}{v:.2f}' for n,v in sorted(zip(N,lo),key=lambda q:-q[1])[:4]))
