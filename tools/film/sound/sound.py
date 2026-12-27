"""PARAXITICAL / Three Tolls. Stereo effects built from the game's CC0 bank (first mix: Astra; this one follows the new shots).
Run with Python 3, NumPy, SciPy, and ffmpeg on PATH; writes tolls.wav. No score or speech.
"""
import subprocess
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write

R=48000
length=16.9
n=round(length*R)
rng=np.random.default_rng(127)
dry=np.zeros((2,n))
room=np.zeros(n)
timer=np.arange(n)/R
def ramp(start,end,t):
    x=np.clip((t-start)/(end-start),0,1)
    return x*x*(3-2*x)
def filt(x,band,order=2):
    return signal.sosfilt(signal.butter(order,band,fs=R,btype='bandpass',output='sos'),x)
def peak(x):
    return x/(np.max(np.abs(x))+1.e-10)
def place(x,time,gain,pan=0,send=.45,band=(39,11800)):
    start=round(time*R)
    v=peak(filt(x,band))[:max(0,n-start)]*gain
    sl=slice(start,start+len(v))
    dry[0,sl]+=v*np.sqrt(1-pan)
    dry[1,sl]+=v*np.sqrt(1+pan)
    room[sl]+=v*send

@lru_cache(None)
def sample(key):
    path=Path(__file__).parents[3]/'assets'/'sfx'/(key+'.ogg')
    return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-nostdin','-i',str(path),'-ar',str(R),'-ac','1','-f','f32le','-']),np.float32)
def fx(key,time,gain,rate=1,pan=0,send=.45,band=(39,11800),reverse=False):
    src=sample(key)
    if reverse: src=src[::-1]
    out=np.interp(np.arange(0,len(src),rate),np.arange(len(src)),src)
    out[-400:]*=np.linspace(1,0,400)
    place(out,time,gain,pan,send,band)

# A gust through the belfry, low distant thunder and a wet opening eyelid.
for ch in (0,1):
    air=peak(filt(rng.normal(size=n),(110,870),2))
    hiss=peak(filt(rng.normal(size=n),(1300,7000),2))
    wind=peak(filt(rng.normal(size=n),(34,122),3))
    dry[ch]+=(.65+.17*np.cos(timer*1.7+ch)+.16*np.sin(timer*2.52))*(.086*air+.014*hiss+.16*wind)
fx('thunder_0',.03,.23,.54,-.12,.83,(33,1650))
fx('gooey_1',.58,.12,.44,.1,.35,(87,3100))
fx('shade_13',.11,.069,.37,-.1,1.16,(110,1260),True)
fx('creak_1',1.8,.048,.5,.49,.82)
# The Mother: a breath through wet hair, her hooks rise, all come down at once.
fx('shade_4',2.42,.13,.52,.22,1.1,(130,2600))
fx('gooey_1',2.62,.07,.5,.3,.5,(90,2600))
fx('chain_0',2.48,.15,.58,.3,.6)
fx('chain_1',3.35,.15,.74,.35,.6)
fx('creak_1',3.55,.07,.7,.4,.7)
fx('chain_4',3.86,.14,.62,-.35,.4)
fx('swing_1',4.36,.27,.53,.22,.4)
fx('swish_8',4.42,.22,.6,.1,.5)
fx('chain_2',4.37,.17,.78,.24,.66)
# The mouths on the Colossus answer each other.
fx('giant_0',6.47,.18,.54,-.4,.79,(130,2300))
fx('giant_4',6.52,.095,.67,-.12,1.15,(100,2000))
fx('giant_3',6.73,.11,.6,-.5,1.1,(87,1800))
# The organ pipes in his back: a sour chord that swells until the blow.
T0,T1=6.42,8.92
tt=np.arange(round((T1-T0)*R))/R
organ=np.zeros(len(tt))
for f,g in [(73.4,1),(110,.7),(146.8,.75),(174.6,.5),(207.7,.42),(293.7,.22)]:
    wob=1+.0016*np.sin(2*np.pi*4.7*tt+f)
    for h,a in [(1,1),(2,.55),(3,.34),(4,.22),(6,.10),(8,.06)]:
        organ+=g*a*np.sin(2*np.pi*f*h*np.cumsum(wob)/R+h*f)
organ+=.5*filt(rng.normal(size=len(tt)),(900,3600))*np.sqrt(np.mean(organ**2))
organ*=(.12+.88*ramp(0,1.85,tt))*(1-.75*ramp(1.98,2.2,tt))*(1-ramp(2.3,2.49,tt))
place(organ,T0,.185,-.3,.95,(60,3400))
fx('chain_0',7.07,.14,.68,-.3,.46)
fx('chain_4',7.61,.19,.52,.25,.58)
fx('swish_6',8.16,.39,.47,-.1,.43)
# Cloth and a wooden beam under tension.
# The Abbot: small bells on his chains, then the heavy cope.
for q,(at,g,p) in enumerate([(10.22,.050,.2),(10.55,.036,.35),(11.02,.044,.25),(11.62,.05,.4)]):
    fx('bell_1',at,g,[1.9,2.2,2.05,1.75][q],p,.8,(700,9000))
fx('cloth_3',10.17,.15,.61,.3,.37)
fx('creak_1',10.61,.09,.5,-.3,.77)
fx('chain_1',11.23,.13,.53,.3,.55)
fx('cloth_3',11.7,.17,.55,.4,.4)
fx('thunder_0',11.12,.159,.64,-.2,.68,(34,530))
fx('swish_8',12.40,.41,.48,.13,.62)
fx('swing_0',12.55,.20,.66,.31,.36)

# Pendulum strikes. The sharper sample defines contact. A slower sample of
# the same metal and an inharmonic tail carry the toll into the sky cut.
for i,(at,key,rate) in enumerate([(4.60,'bell_0',.58),(8.40,'bell_2',.67),(12.70,'bell_1',.46)]):
    side=[-.30,.33,-.30][i]
    gain=[.84,.93,1][i]
    fx(key,at,.77*gain,rate,side,.63)
    fx('bell_1',at+.007,.47*gain,[.84,.62,.86][i],-.2*side,.64)
    fx(['metalHeavy_0','metalHeavy_4','metalHeavy_1'][i],at,.41,.77,side,.65,(85,11600))
    fx(['boom_0','boom_1','boom_0'][i],at+.006,.45*gain,.87,side*.34,.52,(30,1590))
    fx('chain_2',at+.19,.103,.60,side,.56)
    # Damped bronze resonances relative to the strongest recorded mode.
    tt=np.arange(round(4.0*R))/R
    ring=np.zeros(len(tt))
    for ratio,level,decay in [(.51,.5,1.2),(1,.62,1.12),(1.21,.38,1.05),(1.52,.24,1.22),(2.05,.24,.96),(2.72,.23,.65),(3.94,.14,.6),(6.11,.1,.26),(8.74,.05,.22)]:
        f=[380,226,240][i]*rate*ratio
        ring+=level*(np.sin(2*np.pi*f*tt)+.77*np.sin(2*np.pi*(f+.82)*tt))*np.exp(-tt/decay)
    place(ring*ramp(0,.019,tt),at,.43*gain,.15*side,.8,(43,10500))
    # Pressure and a short strained breath as the lid shuts.
    fx('swish_6',at+.33,.165,.43,.03,.45)
    fx('gooey_1',at+.55,.116,.58,-.06,.49,(92,2600))
    fx(['shade_4','shade_3','shade_13'][i],at+.5,.184,.51-.055*i,-.04,1.04,(96,1630))
    fx('boom_1',at+.50,.23,.81,0,.44,(32,320))
# Thunder in the red sky.
for at,g in [(5.13,.20),(8.93,.24),(13.23,.30)]:
    fx('thunder_0',at,g,.6,.1,.6,(33,1500))
# The Eye opens again, and fills. The tear itself is the game's (js/tutorial/tear.js), and so is its sound.
fx('gooey_1',13.86,.13,.40,-.05,.55,(60,2300))
fx('gooey_1',15.62,.07,.36,.05,.7,(60,1700))
for ch in (0,1):
    t=np.arange(round(3.5*R))/R
    impulse=filt(rng.normal(size=len(t)),(125,5600))*np.exp(-t*2.48)*ramp(.027,.093,t)
    impulse/=np.sqrt(np.sum(impulse**2))
    for delay,gain in [(.053,.24),(.082,.36),(.138,.26),(.256,.16)]:
        impulse[round((delay+ch*.006)*R)]+=gain
    dry[ch]+=signal.fftconvolve(room,impulse)[:n]*.69
gain=ramp(.00,.44,timer)*(1-ramp(16.1,16.88,timer))
# Preserve the strike transients while taming the sharpest spikes.
mix=.83*np.tanh(dry*1.23)*gain
write('tolls.wav',R,(mix.T*32767).astype(np.int16))
