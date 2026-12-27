# the Lord's voice out of the dry lines: lower, doubled an octave down, a little torn, in a huge room. Writes wet stems (48k stereo) and len.json
import json,subprocess,numpy as np,soundfile as sf
from scipy import signal
R=48000; rng=np.random.default_rng(4)
def sh(f,p):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',f,'-af',f'aresample={R},rubberband=pitch={p}:formant=shifted:pitchq=quality','-ac','1','-ar',str(R),'-f','f32le','-']),np.float32).astype(float)
def bp(x,a,b,o=2): return signal.sosfilt(signal.butter(o,(a,b),'bandpass',fs=R,output='sos'),x)
n=int(2.6*R); t=np.arange(n)/R; IR=[bp(rng.normal(size=n),140,4200)*np.exp(-t*2.6)*np.clip(t/.05,0,1) for _ in (0,1)]; IR=[i/np.sqrt((i**2).sum()) for i in IR]
ANGRY={'creation':1,'against':1,'rip':.7,'rid':.55,'go':.8,'need':.5}
D=json.load(open('dur.json')); O={}
for k in D:
    f=f'dry_{k}.wav'; a=sh(f,.84); b=sh(f,.815); c=sh(f,.42); m=max(map(len,(a,b,c)))+2000; g=ANGRY.get(k,0); x=np.zeros(m)
    x[:len(a)]+=a; x[900:900+len(b)]+=.30*b; x[300:300+len(c)]+=.38*signal.sosfilt(signal.butter(2,1100,fs=R,output='sos'),c)
    env=np.convolve(np.abs(a),np.ones(960)/960,'same'); br=bp(rng.normal(size=len(a)),1800,6500)*env; x[:len(a)]+=(.35+.3*g)*br # breath under the words
    x/=np.abs(x).max(); x=np.tanh(x*(1.2+2.0*g))/np.tanh(1.2+2.0*g); x=x+.35*signal.sosfilt(signal.butter(1,170,fs=R,output='sos'),x)
    x/=np.sqrt((x[np.abs(x)>.05]**2).mean())/.16; x*=1+.28*g
    L=m+n; o=np.zeros((L,2)); o[:m]+=x[:,None]
    for ch in (0,1): w=signal.fftconvolve(x,IR[ch])[:L]; o[:len(w),ch]+=(.27+.10*g)*w
    O[k]=m/R; sf.write(f'lord_{k}.wav',o.astype(np.float32),R)
json.dump(O,open('len.json','w'))
