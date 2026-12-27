# the film's sound: the Lord's voice over effects from the game's own bank; no bells. Writes sons.wav
import json,pathlib,subprocess,numpy as np,soundfile as sf
from functools import lru_cache
from scipy import signal
BANK=pathlib.Path(__file__).resolve().parents[3]/'assets'/'sfx'
R=48000; W=json.load(open('warp.json')); DUR=W['end']; n=int(DUR*R); rng=np.random.default_rng(9); t=np.arange(n)/R; dry=np.zeros((2,n)); room=np.zeros(n)
SEG=W['seg']
def N(o): # the film's own time to the time on the screen
    for a,b,c,d in SEG:
        if o<d: return a+max(0,o-c)/(d-c)*(b-a)
    return DUR+o-SEG[-1][3]
def ramp(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def bp(x,a,b,o=2): return signal.sosfilt(signal.butter(o,(a,b),'bandpass',fs=R,output='sos'),x)
def place(x,at,g,pan=0,send=.45,band=(36,11500)):
    i=int(at*R); v=bp(x,*band); v=v/(np.abs(v).max()+1e-9); v=v[:max(0,n-i)]*g; s=slice(i,i+len(v)); dry[0,s]+=v*np.sqrt(1-pan); dry[1,s]+=v*np.sqrt(1+pan); room[s]+=v*send
@lru_cache(None)
def smp(k): return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-nostdin','-i',f'{BANK}/{k}.ogg','-ar',str(R),'-ac','1','-f','f32le','-']),np.float32)
def fx(k,at,g,rate=1,pan=0,send=.45,band=(36,11500),rev=False,raw=False):
    s=smp(k); s=s[::-1] if rev else s; o=np.interp(np.arange(0,len(s),rate),np.arange(len(s)),s); o[-400:]*=np.linspace(1,0,400); place(o,at if raw else N(at),g,pan,send,band)
def tone(at,dur,fs,g,a=.4,r=.6,band=(30,2500),pan=0,trem=0): # a dark chord that swells
    a0=N(at); dur=N(at+dur)-a0; at=a0; q=np.arange(int(dur*R))/R; x=np.zeros(len(q))
    for f,k in fs:
        for d in (-.35,0,.42):
            for h,m in ((1,1),(2,.45),(3,.24),(4,.1)): x+=k*m*np.sin(2*np.pi*(f*h+d*h)*q+rng.random()*6)
    x*=ramp(0,a,q)*(1-ramp(dur-r,dur,q))*(1-trem*(.5+.5*np.sin(2*np.pi*5.5*q))); place(x,at,g,pan,.6,band)
# the air: wind, and a floor of low sound that follows the story
lev=np.interp(t,[N(o) for o in [0,3,11,15,15.2,22,23,31.6,31.9,34,34.3,40.5,41,53,53.4,58,59,63,66,67.8]],[.5,.8,.6,.8,1.3,1.4,.6,.4,.05,.05,.8,.9,.6,.7,1.4,1.4,.8,.9,1,.3])
for c in (0,1): dry[c]+=lev*(.055*bp(rng.normal(size=n),110,800)*3+.09*bp(rng.normal(size=n),32,110,3)*6*(1+.2*np.sin(t*1.7+c))+.008*bp(rng.normal(size=n),1500,6500)*3)*.5
tone(.2,11.3,[(55,1),(82.4,.5),(65.4,.4)],.16,2.5,1.5); tone(11.7,3.5,[(55,1),(58.3,.5),(110,.5),(164.8,.3)],.2,3,.1); tone(15.1,7.4,[(41.2,1),(43.7,.7),(82.4,.6),(123.5,.4),(87.3,.4)],.32,.05,.5,(30,3200),0,.25)
tone(22.4,5.1,[(49,1),(51.9,.4),(98,.3)],.17,.5,.8); tone(27.4,4.4,[(55,1),(82.4,.4)],.15,.4,2.4); tone(40.6,9.2,[(55,1),(82.4,.7),(110,.5),(130.8,.35),(164.8,.3)],.2,3,.5)
tone(49.7,3.5,[(46.2,1),(49,.6),(92.5,.5)],.24,.1,.1,(30,2600),0,.3); tone(53.1,5.2,[(41.2,1),(61.7,.7),(82.4,.8),(98,.6),(123.5,.5)],.33,.05,.6,(30,3600)); tone(58.2,8.0,[(55,1),(82.4,.8),(110,.7),(130.8,.6),(164.8,.5),(220,.3)],.27,2,1.2,(30,4200))
# the Eye wakes, wet and tired; it wanes
fx('thunder_0',.05,.2,.5,-.1,.8,(33,1500)); fx('gooey_1',.75,.17,.42,0,.4,(80,3000)); fx('gooey_0',2.3,.09,.45,.1,.4,(80,2600)); fx('shade_13',.2,.08,.37,0,1.1,(110,1200),True)
fx('gooey_1',6.2,.07,.38,0,.5,(70,2200)); fx('shade_4',8.7,.1,.42,.2,1.1,(100,1800)); fx('gooey_1',10.4,.09,.36,0,.5,(70,2200))
# threads: drawn tight, then torn one after another, and the sky burns
for i,p in enumerate((-.5,.05,.5)): fx('swish_8',11.8+i*.25,.13,.42,p,.7); fx('creak_1',13.2+i*.45,.09,.6-.05*i,p,.6); a=15.1+i*.06; fx(['splat_0','splat_3','splat_5'][i],a,.38,.62,p,.5); fx('chop_0',a,.2,.8,p,.5); fx('slice_1',a+.02,.2,.6,p,.6)
fx('swish_6',14.6,.22,.4,0,.5,(39,7000),True); fx('boom_0',15.12,.6,.75,0,.6,(28,1600)); fx('thunder_0',15.2,.42,.62,-.1,.7,(33,2200)); fx('ogre_2',15.25,.17,.42,0,1.2,(50,1500)); fx('gooey_1',16.1,.13,.5,0,.4,(80,2800))
fx('shade_3',18.4,.18,.4,0,1,(90,2200),True); fx('boom_1',19.32,.75,.7,0,.6,(26,1700)); fx('braam_0',19.3,.42,.8,0,.6); fx('thunder_0',19.4,.4,.75,.15,.7,(33,3000)); fx('boom_0',20.95,.5,.8,0,.5,(28,1500))
# hearts: two knocks, 75 in a minute (js/film/sons.js: beat)
def heart(a,b,g):
    k=int(a*1.25)
    while k/1.25<b:
        for o,m in ((.08,1),(.30,.65)):
            at=(k+o)/1.25
            if a<=at<b: q=np.arange(int(.32*R))/R; place(np.sin(2*np.pi*(44*q+9*(1-np.exp(-q*28))/2.8))*np.exp(-q*13),N(at),g*m,0,.35,(28,400)); fx('gooey_0',at,g*.13*m,.55,0,.3,(80,1800))
        k+=1
heart(22.4,27.4,.55); heart(49.7,53.1,.95)
for at,p in ((22.42,.2),(24.02,-.2),(25.62,.2)): fx('swish_6',at-.05,.16,.4,p,.6); fx('squish_2',at+.35,.12,.6,p,.5)
fx('shade_4',27.6,.12,.36,0,1.2,(90,1600)); fx('gooey_1',30.7,.12,.34,0,.6,(60,1900)); fx('shade_13',29.5,.12,.34,0,1.2,(90,1300))
# the three, one blow of light each
for at,p,L in ((34.2,.25,[('chain_0',.18,.6),('chain_2',.16,.75),('shade_4',.2,.5)]),(36.3,-.25,[('giant_0',.26,.5),('giant_3',.18,.55),('giant_4',.14,.62)]),(38.4,.25,[('metalHeavy_0',.24,.6),('chain_4',.16,.55),('ogre_0',.16,.5)])):
    fx('boom_0',at,.7,.8,p*.3,.6,(28,1800)); fx('metalHeavy_4',at,.2,.5,p,.8,(60,5000)); [fx(k,at+.05+.12*i,g,r,p,.6) for i,(k,g,r) in enumerate(L)]; fx('swish_6',at-.35,.2,.45,p,.5,(39,8000),True)
# the worm listens, and grows
for at in (41.4,42.9,44.6,46.2,47.1): fx('mud_%d'%(int(at*10)%9),at,.09,.6,-.2,.3); 
fx('gooey_1',40.8,.12,.36,0,.5,(70,2200)); fx('gooey_0',47.9,.24,.6,.1,.4); fx('bone_1',48.15,.16,.6,.1,.4); fx('squish_4',48.4,.24,.6,.1,.4); fx('bone_2',48.75,.14,.7,.1,.4); fx('boom_1',47.85,.35,.8,0,.5,(28,900))
for at in (49.72,50.82,51.92): fx('splat_2',at,.26,.55,0,.4); fx('boom_1',at,.4,.9,0,.4,(28,900))
fx('swish_6',52.5,.3,.36,0,.5,(39,9000),True); fx('boom_1',53.1,.85,.62,0,.6,(25,1700)); fx('braam_0',53.1,.5,.72,0,.6); fx('thunder_0',53.3,.4,.6,.1,.7,(33,2600)); fx('thunder_0',56.2,.25,.7,-.3,.7,(33,2200))
# the tear: it swells, falls and bursts
fx('gooey_1',63.25,.18,.45,-.2,.5,(80,3000)); fx('bubble_1',64.1,.14,.5,-.2,.5); fx('swish_6',64.7,.42,.33,-.1,.5); fx('swish_8',65.1,.26,.4,0,.5); fx('boom_0',65.95,.7,.72,0,.6,(26,2200)); fx('gush_1',65.95,.42,.75,0,.5); fx('splat_4',65.96,.4,.6,0,.5)
m=int(3.2*R); q=np.arange(m)/R
for c in (0,1): ir=bp(rng.normal(size=m),110,5200)*np.exp(-q*2.2)*ramp(.02,.09,q); ir/=np.sqrt((ir**2).sum()); dry[c]+=signal.fftconvolve(room,ir)[:n]*.6
# the voice on top; everything under it steps back while he speaks
key=np.zeros(n); C=json.load(open('cues.json')); D=W['voice']
v=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-nostdin','-i','voice.mp3','-ar',str(R),'-ac','1','-f','f32le','-']),np.float32).astype(float); v=v/np.sqrt((v[np.abs(v)>.02]**2).mean())*.17
v=v[:n-int(D*R)]; one=np.zeros(n); one[int(D*R):int(D*R)+len(v)]=v; vo=np.stack([one,one]); m2=int(2.2*R); q=np.arange(m2)/R # his voice as he recorded it, with only a little of the room round it
for c in (0,1): ir=bp(rng.normal(size=m2),160,4200)*np.exp(-q*2.8)*ramp(.02,.07,q); ir/=np.sqrt((ir**2).sum()); vo[c]+=.13*signal.fftconvolve(one,ir)[:n]
for c in C: key[int((c[1]+D)*R):int((c[2]+D)*R)]=1
w=int(.18*R); key=np.clip(signal.fftconvolve(key,np.hanning(2*w)/np.hanning(2*w).sum(),'same'),0,1)
bed=np.tanh(dry*1.1)*(1-.50*key); mix=bed*.8+vo*1.0; mix*=ramp(0,.5,t)*(1-ramp(DUR-1.3,DUR-.05,t)); mix=np.tanh(mix*1.15)/np.tanh(1.15)*.92; print('peak',np.abs(mix).max().round(2))
sp=key>.9; print('voice over bed, dB',round(20*np.log10(np.sqrt((vo[:,sp]**2).mean())/np.sqrt(((bed[:,sp]*.8)**2).mean())),1)); sf.write('sons.wav',mix.T.astype(np.float32),R)
