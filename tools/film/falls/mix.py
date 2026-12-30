# the sound of the three falls: python3 mix.py <mother|colossus|abbot|win> <the Lord's voice, a file> <out.wav>
# ("-" for the voice: none)
# His voice as it was recorded, LEAD seconds into the film; under it the great one's own song from the game, low, and effects from the game's own bank
import pathlib,subprocess,sys,numpy as np,soundfile as sf
from functools import lru_cache
from scipy import signal
WHO,VOICE,OUT=sys.argv[1:4]; ROOT=pathlib.Path(__file__).resolve().parents[3]; BANK=ROOT/'assets'/'sfx'; LEAD=.5 if WHO=='win' else .6; R=48000
DUR={'mother':21.6,'colossus':22.4,'abbot':21.7,'tower':18.35,'win':57.0}[WHO]; n=int(DUR*R); rng=np.random.default_rng(9); t=np.arange(n)/R; dry=np.zeros((2,n)); room=np.zeros(n)
def ramp(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def bp(x,a,b,o=2): return signal.sosfilt(signal.butter(o,(a,b),'bandpass',fs=R,output='sos'),x)
def load(f,ch=1): return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-nostdin','-i',str(f),'-ar',str(R),'-ac',str(ch),'-f','f32le','-']),np.float32).astype(float)
def place(x,at,g,pan=0,send=.45,band=(36,11500)):
    i=int(at*R); v=bp(x,*band); v=v/(np.abs(v).max()+1e-9); v=v[:max(0,n-i)]*g; s=slice(i,i+len(v)); dry[0,s]+=v*np.sqrt(1-pan); dry[1,s]+=v*np.sqrt(1+pan); room[s]+=v*send
@lru_cache(None)
def smp(k): return load(BANK/f'{k}.ogg')
def fx(k,at,g,rate=1,pan=0,send=.45,band=(36,11500),rev=False):
    s=smp(k); s=s[::-1] if rev else s; o=np.interp(np.arange(0,len(s),rate),np.arange(len(s)),s); e=min(400,len(o)); o[-e:]*=np.linspace(1,0,e); place(o,max(0,at),g,pan,send,band)
def tone(at,dur,fs,g,a=.4,r=.6,band=(30,2500),pan=0,trem=0): # a dark chord that swells
    q=np.arange(int(dur*R))/R; x=np.zeros(len(q))
    for f,k in fs:
        for d in (-.35,0,.42):
            for h,m in ((1,1),(2,.45),(3,.24),(4,.1)): x+=k*m*np.sin(2*np.pi*(f*h+d*h)*q+rng.random()*6)
    x*=ramp(0,a,q)*(1-ramp(dur-r,dur,q))*(1-trem*(.5+.5*np.sin(2*np.pi*5.5*q))); place(x,at,g,pan,.6,band)
def air(keys,a,b,g,wob=1.7): # a bed of noise between two pitches, louder and softer by keys [(t, level)]
    lev=np.interp(t,[k[0] for k in keys],[k[1] for k in keys])
    for c in (0,1): x=bp(rng.normal(size=n),a,b); dry[c]+=lev*g*x/np.sqrt((x**2).mean())*(1+.3*np.sin(t*wob+c*1.3)*np.sin(t*wob*.37))
def fire(a,b,g): # brands and candles: a soft roar and small cracks
    air([(0,0),(a-.01,0),(a+.2,1),(b-.1,1),(b,0)],120,900,g*.35,7)
    for at in np.cumsum(rng.exponential(.055,int((b-a)/.055))): 
        if at<b-a: q=np.arange(int(.012*R))/R; place(rng.normal(size=len(q))*np.exp(-q*420),a+at,g*(.25+rng.random()**3*2),rng.random()*1.2-.6,.2,(900,9000))
def heart(a,b,g,per=.8):
    k=a
    while k<b:
        for o,m in ((0,1),(.2,.6)): q=np.arange(int(.32*R))/R; place(np.sin(2*np.pi*(44*q+9*(1-np.exp(-q*28))/2.8))*np.exp(-q*13),k+o*per,g*m,0,.35,(28,400)); fx('gooey_0',k+o*per,g*.12*m,.55,0,.3,(80,1800))
        k+=per
def steps(a,b,per,ks,g,rate=1,spread=.6,band=(40,7000)):
    k=a; i=0
    while k<b: fx(ks[i%len(ks)],k+rng.random()*.03,g*(.75+.5*rng.random()),rate*(.92+.16*rng.random()),(rng.random()*2-1)*spread,.5,band); k+=per; i+=1
def voices(a,b,ks,g,rate=(.8,1.2),gap=.16): # a crowd out of single throats
    k=a
    while k<b: fx(ks[rng.integers(len(ks))],k,g*(.5+.6*rng.random()),rate[0]+(rate[1]-rate[0])*rng.random(),rng.random()*1.4-.7,.8,(140,4200)); k+=gap*(.5+rng.random())

if WHO=='mother':
    air([(0,.5),(6.7,.8),(7.6,1.2),(8.85,.4),(8.95,0),(12.65,0),(12.8,1.3),(15,.9),(21.6,1.1)],90,700,.03); air([(0,.7),(4.6,.5),(6.7,1),(8.85,.6),(8.95,0),(12.6,0),(12.75,1.5),(16.9,.9),(21.6,.8)],350,2600,.012,1.1); fire(.2,6.75,.035)
    fx('chain_0',.35,.17,.7,-.3,.6); fx('chain_2',1.5,.12,.65,.3,.6); fx('creak_1',.9,.08,.5,.4,.7); heart(2.55,4.6,.42,.72); fx('gooey_1',2.7,.12,.5,0,.4,(80,2800)); fx('shade_13',2.9,.09,.5,0,1,(110,1600),True); fx('gooey_0',3.9,.08,.5)
    voices(4.55,6.75,['ogre_0','ogre_1','ogre_3','ogre_4','giant_3','giant_4'],.085,(1.15,1.75),.11)
    for i in range(4): a=4.62+i*.606; fx(['chain_1','chain_3','chain_4','chain_0'][i],a,.24,.85+.05*i,.1,.5); fx('creak_%d'%(i%3),a+.08,.13,.7,-.2,.6); fx('boom_1',a,.12,1.2,0,.4,(30,900))
    fx('chain_3',6.72,.26,1.2); fx('swish_6',6.8,.24,.42,.1,.5,(39,7000)); fx('swish_8',7.0,.16,.5,-.1,.5); fx('gush_1',7.62,.5,.8,0,.6); fx('gush_0',7.68,.36,.6,.15,.6); fx('boom_0',7.62,.55,.85,0,.5,(28,1600)); fx('bubble_1',8.3,.12,.6,-.1,.5)
    air([(0,0),(8.85,0),(9.0,1),(12.55,1.2),(12.7,0),(21.6,0)],28,190,.085,.9); air([(0,0),(8.85,0),(9.1,1),(12.5,.7),(12.7,0),(21.6,0)],200,620,.012,2.1)
    for k in np.arange(9.0,12.4,.33): fx('bubble_%d'%rng.integers(3),k,.07+.05*rng.random(),.45+.5*rng.random(),rng.random()-.5,.8,(90,2200))
    heart(9.4,12.6,.6,.66); tone(10.2,2.5,[(41.2,1),(43.7,.8),(82.4,.6),(123.5,.4)],.24,1.6,.1,(30,2200),0,.3)
    for i,a in enumerate((10.72,10.95,11.2,11.42,11.7)): fx('bone_%d'%(i%4),a,.24,.6,(-.4,.4)[i%2],.6,(60,3800)); fx('squish_%d'%(i+1),a+.05,.18,.5,(-.4,.4)[i%2],.5,(60,2600))
    fx('shade_3',11.4,.2,.42,0,1.1,(90,2200),True); fx('boom_1',12.78,.7,.65,0,.6,(25,1700)); fx('gush_1',12.8,.55,.65,0,.6); fx('gush_0',12.95,.42,.55,.2,.6); fx('beast_4',13.45,.34,.62,0,.9,(50,4200)); fx('braam_0',13.35,.4,.8,0,.6); fx('chain_4',13.9,.16,.55,.3,.7)
    for a,p in ((15.1,-.5),(15.35,.5),(15.6,-.3),(15.95,.4)): fx('gush_0',a,.13,1.1,p,.6); fx('slime_%d'%int(a*10%9),a+.1,.12,.6,p,.5)
    fx('shade_4',15.2,.14,.45,0,1.2,(100,1800)); fx('thunder_0',16.95,.4,.65,-.1,.7,(33,2400)); fx('boom_0',16.95,.4,.75,0,.6,(28,1500)); steps(17.0,21.0,.17,['mud_0','mud_3','mud_5','mud_7','gush_0'],.12,.75); steps(17.2,21.0,.55,['chain_0','chain_1','chain_2','chain_4'],.13,.7)
    voices(17.3,20.8,['beast_1','beast_3','beast_6','ogre_2','beast_9'],.11,(.55,.85),.42); tone(17.0,4.4,[(41.2,1),(61.7,.7),(82.4,.7),(98,.5)],.22,1.2,.3,(30,2800),0,.2); fx('swish_6',20.45,.26,.4,0,.5,(39,8000),True); fx('beast_7',20.75,.5,.7,0,.6,(50,5500)); fx('boom_0',21.2,.6,.7,0,.6,(26,1600)); fx('gush_1',21.2,.3,.8)
elif WHO=='colossus':
    air([(0,.6),(8.6,.6),(12.4,1),(17.5,.8),(17.6,1.4),(22.4,1.2)],60,420,.022,.8); fire(.2,17.5,.018); tone(.2,8.3,[(110,1),(164.8,.6),(220,.35),(277.2,.2)],.09,2.5,.6,(80,1800))
    for a in (.5,1.05,1.7,2.3,2.8,3.2,3.6): fx('slime_%d'%int(a*10%9),a,.10,.8,.2,.35,(120,5000))
    for i,a in enumerate((3.25,3.78,4.3)): fx('stepStone_%d'%i,a,.12+.07*i,.75,-.1,.8)
    fx('cloth_2',4.8,.17,.7); fx('cloth_4',5.2,.12,.6); fx('leather_1',5.3,.08,.6); fx('slime_3',4.4,.08,1.1)
    for a in (6.05,6.3,6.55,6.8): fx('squish_%d'%int(a*10%8),a,.13,1.0,0,.35)
    fx('splat_2',7.05,.4,.7,0,.5); fx('boom_1',7.05,.5,.7,0,.6,(26,1500)); fx('shade_9',7.1,.22,.6,0,1,(110,3000)); fx('gooey_0',7.3,.16,.5); heart(7.4,12.3,.45,.82)
    tone(8.6,3.9,[(55,1),(58.3,.5),(82.4,.7),(110,.6),(164.8,.4)],.28,3.2,.12,(30,3000),0,.25); voices(9.0,12.2,['shade_1','shade_5','shade_7','shade_10'],.07,(.5,.75),.3); fx('braam_0',10.9,.3,.7,0,.7); fx('leather_2',10.4,.13,.5); fx('creak_1',11.3,.1,.5); fx('swish_6',11.75,.3,.36,0,.5,(39,9000),True)
    fx('boom_0',12.42,.6,.7,0,.6,(26,1600)); fx('beast_10',12.45,.3,.55,0,.8,(50,3500)); steps(12.5,16.2,.21,['stepStone_0','stepStone_1','stepStone_2','stepStone_3'],.09,.8)
    for i,e in enumerate((.85,1.35,1.95,2.4,2.95,3.35,3.8,4.2)):
        a=12.4+e; p=.4*(-1)**i; fx('swish_%d'%(i%8),a-.35,.12,.6,p,.5); fx('ogre_%d'%(i%5),a-.3,.12,1.4+.06*(i%4),p,.8,(200,4200)); fx('bite_%d'%(i%3),a,.3,.6,p,.5); fx('splat_%d'%(i%8),a+.02,.28,.6,p*.6,.5); fx('bone_%d'%(i%4),a+.06,.2,.65,p*.5,.5); fx('squish_%d'%i,a+.16,.17,.5,0,.4); fx('boom_1',a,.3+.03*i,.9-.03*i,0,.5,(26,1200))
    fx('swish_6',17.0,.3,.36,0,.5,(39,9000),True); fx('boom_1',17.6,.8,.62,0,.6,(25,1700)); fx('beast_12',17.6,.5,.55,0,.8,(45,4800)); fx('giant_1',17.65,.3,.55,0,.8); fx('thunder_0',17.7,.3,.6,.1,.7,(33,2300))
    for a in np.arange(17.7,19.6,.21): fx('gush_%d'%rng.integers(2),a,.13,.7+.5*rng.random(),rng.random()-.5,.4); fx('splat_%d'%rng.integers(8),a+.1,.12,.7+.4*rng.random(),rng.random()*1.2-.6,.4)
    for a in 18.0+np.cumsum(rng.exponential(.018,230)): fx('tick_%d'%rng.integers(3),min(a,22.2),.03+.05*rng.random(),1.3+1.6*rng.random(),rng.random()*1.8-.9,.15,(900,11000))
    steps(19.0,22.0,.19,['step_0','step_2','stepStone_1','stepStone_4','mud_2'],.12,.75); voices(18.6,21.6,['beast_0','beast_2','beast_5','ogre_1','beast_11'],.11,(.6,.95),.36); tone(17.7,4.5,[(41.2,1),(43.7,.5),(82.4,.8),(98,.5),(123.5,.4)],.25,.6,.3,(30,3000),0,.25)
    fx('swish_6',21.1,.26,.4,0,.5,(39,8000),True); fx('beast_8',21.35,.5,.75,0,.6,(60,6000)); fx('boom_0',21.95,.6,.7,0,.6,(26,1600)); fx('bite_1',21.95,.35,.6)
elif WHO=='tower': # no voice; the film runs 1.15 times faster than its shots are written
    T=lambda x:x/1.15
    air([(0,1),(T(2.7),.5),(T(12.8),.5),(T(12.9),1),(T(15.8),1),(T(15.9),.6),(DUR,1.1)],70,480,.02,.8); fire(.1,T(12.8),.014); fire(T(15.9),DUR-.2,.02)
    steps(.1,T(2.7),.30,['stepStone_0','stepStone_1','stepStone_2'],.1,.95); fx('horn_0',.15,.13,.6,.2,.9)
    def kill(a,big): fx('swing_0',T(a-.16),.3,.9,.1); fx('slice_0',T(a),.5*big,.9,-.1); fx('splat_%d'%(int(a)%8),T(a)+.02,.3*big,.9,-.1); fx('beast_%d'%(int(a)%8),T(a)+.04,.26*big,1.0,-.2,.6); fx('bodyfall_0',T(a+.6),.4*big,.9,-.3); fx('boom_1',T(a+.6),.2*big,1.1,-.2,.4,(30,1200))
    def fill(a,big): fx('shade_13',T(a-.8),.12*big,1.3,-.2,.9,(300,6000),True); tone(T(a),1.3,[(440,1),(554.4,.7),(659.3,.7),(880,.5*big)],.15*big,.03,1.2,(200,6500)); fx('coins_0',T(a),.16*big,1.1,0,.6)
    kill(3.65,1); fill(4.9,.8); steps(T(5.8),T(7.8),.16,['stepStone_1','stepStone_3','stepStone_0','stepStone_4'],.16,1.05); kill(8.25,1.15); fill(9.2,1.25)
    tone(T(10.6),1.2,[(220,1),(277.2,.8),(329.6,.8),(440,.4)],.17,.15,.8,(120,4500),.4); tone(T(11.6),1.2,[(55,1),(58.3,.8),(82.4,.6),(110,.5)],.3,.2,.6,(35,2500),-.3,.3); fx('braam_0',T(11.65),.24,.8,-.2,.7); heart(T(11.0),T(12.9),.35,.62)
    steps(T(12.9),T(15.8),.33,['stepStone_0','stepStone_2','step_0','step_2'],.13,1); tone(T(14.4),1.35,[(220,1),(277.2,.8),(329.6,.8),(440,.7),(659.3,.4)],.24,.12,.9,(120,6000)); fx('coins_0',T(14.4),.2,1); fx('bell_0',T(14.4),.16,1.2,.2,.9)
    steps(T(15.9),T(17.8),.17,['stepStone_1','stepStone_3','stepStone_0'],.16,.95); heart(T(16.9),T(18.6),.5,.5); tone(T(16.9),1.5,[(41.2,1),(43.7,.8),(82.4,.6)],.26,1.2,.1,(30,2200),0,.3); fx('metalHeavy_1',T(17.9),.3,.7,-.4,.7); fx('giant_1',T(18.1),.36,.7,-.4,.8)
    fx('swish_6',T(18.35),.36,.6,-.2,.5); fx('slice_0',T(18.65),.6,.75); fx('splat_2',T(18.67),.5,.7); fx('boom_0',T(18.65),.65,.8,0,.6,(27,1800)); fx('ogre_1',T(18.75),.24,1.25,.2,.7)
    for i in range(46): q=np.arange(int(.3*R))/R; f=1900+4200*rng.random(); place(np.sin(2*np.pi*f*q)*np.exp(-q*(14+22*rng.random())),T(19.22)+rng.exponential(.07),.05+.08*rng.random(),rng.random()*1.2-.6,.5,(900,12000)) # glass
    fx('click_0',T(19.22),.5,.9,.2); fx('bodyfall_1',T(19.3),.5,.85,.3); fx('boom_1',T(19.25),.6,.7,0,.6,(26,1500)); fx('shade_3',T(19.4),.24,.6,.1,1.1,(110,3000)); fx('braam_0',T(19.35),.42,.62,0,.8); tone(T(19.3),1.4,[(41.2,1),(43.7,.7),(61.7,.6),(82.4,.6)],.32,.05,.8,(30,2600))
elif WHO=='win': # the shots of tools/film/js/film/win.js, and the times they start at
    H=[14.45,15.3,16.05]; G=[21.1,21.85,22.75] # (HIT and HOME there)
    # done: the last worm in his raised hand, and the Eye wakes over him
    air([(0,.7),(5.1,1),(5.2,.5),(14.2,.6),(14.3,1.1),(23.2,1.5),(24.9,1.3),(26.5,.8),(26.6,.3),(32.25,.35),(32.45,1.4),(39,1.2),(47.3,1.5),(48.6,.9),(52.6,.45),(53.9,.2),(54.02,1.7),(57,1.1)],50,420,.024,.8); tone(.1,5,[(41.2,1),(61.7,.6),(82.4,.6)],.2,1.6,.8,(30,1800),0,.2); heart(.5,5.0,.42,1.0)
    for a in (.6,1.3,1.9,2.7,3.4,4.2): fx('slime_%d'%int(a*10%9),a,.13,.8,.1,.35,(120,5000))
    fx('gooey_1',2.0,.14,.45,0,.5,(70,2400)); fx('shade_13',1.0,.09,.5,0,1.1,(110,1700),True)
    # the mother: her last breath, chains and water
    air([(5.15,0),(5.25,1),(8.1,1),(8.25,0)],300,2400,.012,1.1); fx('chain_1',5.3,.16,.65,-.3,.7); fx('bodyfall_0',5.55,.42,.65,.1,.6); fx('boom_1',5.55,.3,.7,0,.5,(26,1200)); fx('chain_3',5.75,.18,.7,.3,.6); fx('creak_1',6.5,.09,.5,.4,.7); fx('shade_5',5.9,.12,.5,0,1.1,(110,1800)); fx('chain_0',7.4,.08,.6,-.2,.7)
    # the colossus: meat, and what eats it
    fx('splat_2',8.22,.3,.6,0,.5); fx('gush_0',8.3,.16,.6,.2,.5)
    for a in 8.25+np.cumsum(rng.exponential(.02,110)): fx('tick_%d'%rng.integers(3),min(a,10.6),.03+.05*rng.random(),1.3+1.5*rng.random(),rng.random()*1.6-.8,.15,(900,11000))
    for a in (8.6,9.0,9.5,9.9,10.3): fx('squish_%d'%int(a*10%8),a,.10,.7,rng.random()-.5,.35)
    # the abbot falls against his bell, and it does not ring
    fx('bodyfall_1',11.2,.5,.6,0,.6); fx('boom_0',11.2,.5,.75,0,.6,(27,1500)); fx('metalHeavy_4',11.26,.34,.5,.2,.9,(50,3800)); fx('metalHeavy_0',11.28,.3,.4,.2,.9,(40,2600))
    for k in range(4): fx('creak_%d'%(k%3),11.7+.74*k,.15*.75**k,.5,.2,.6)
    fire(10.75,13.2,.016); fx('swish_9',13.15,.1,.8,-.3,.6)
    # three threads out of three lands
    for i,a in enumerate(H): p=(-.5,.45,0)[i]; fx('boom_0',a,.5,.8+.06*i,p,.6,(28,1600)); fx('thunder_0',a,.22,.8,p,.7,(33,3000)); tone(a,4.9,[(110*(1,1.189,1.498)[i],1),(220*(1,1.189,1.498)[i],.4)],.13,.12,1.8,(80,4200),p*.6,.3); heart(a+.05,23.2,.2,.8)
    # home: worms in the air, and each one is swallowed
    fx('swish_6',19.42,.24,.4,0,.6,(39,7000),True)
    for i,a in enumerate(G): p=(-.35,.35,0)[i]; fx('gooey_%d'%(i%2),a-.1,.3,.6+.1*i,p,.6,(70,3600)); fx('boom_1',a,.55,.8,p*.5,.6,(26,1500)); fx('beast_%d'%(3+i),a-.35,.12,1.5,p,.9,(300,5000)); tone(a,1.4,[(220*(1,1.189,1.498)[i],1),(440*(1,1.189,1.498)[i],.5)],.16,.03,1.1,(150,5200),p*.5)
    fx('swish_6',22.55,.42,.36,0,.6,(39,9000),True)
    # whole
    fx('boom_0',23.23,1,.6,0,.7,(24,1700)); fx('boom_1',23.26,.8,.5,0,.7,(24,1500)); fx('braam_0',23.23,.75,.75,0,.7); fx('thunder_0',23.26,.55,.6,0,.8,(33,2600)); fx('giant_3',23.31,.4,.45,0,1,(40,4200)); fx('beast_12',23.31,.3,.4,0,1,(40,3800)); tone(23.23,3.3,[(41.2,1),(61.7,.8),(82.4,.9),(123.5,.6),(164.8,.5),(246.9,.3)],.42,.04,1.4,(28,4200)); fx('swish_6',24.86,.5,.36,0,.6,(30,5000)); fx('thunder_0',25.11,.4,.5,.2,.8,(30,1800)); fx('boom_1',24.96,.5,.6,0,.6,(25,1200))
    # they pray; behind them something looks back
    voices(26.7,31.8,['shade_2','shade_6','shade_8'],.045,(.55,.8),.38); fire(26.6,29.4,.02); fx('bell_2',26.9,.09,.7,.4,1.2); fx('bell_2',29.1,.06,.7,.4,1.2); tone(29.4,3.05,[(55,1),(58.3,.8),(110,.4),(116.5,.3)],.28,2.6,.12,(30,2400),0,.3); fx('swish_6',31.7,.4,.3,0,.6,(39,9000),True); heart(29.6,32.3,.5,.7)
    fx('gooey_0',32.45,.42,.4,0,.7,(60,2600)); fx('boom_0',32.46,.85,.62,0,.7,(25,1600)); fx('braam_0',32.5,.6,.7,0,.7); fx('thunder_0',32.55,.4,.6,-.2,.8,(33,2400)); tone(32.46,2.0,[(41.2,1),(43.7,.6),(82.4,.8),(123.5,.5),(164.8,.4)],.36,.06,.5,(28,3600))
    # kneel, scream, hosts
    for i,a in enumerate((34.41,34.57,34.69,34.85,34.99)): p=(-.4,.3,0,.5,-.2)[i]; fx('plateHeavy_%d'%i,a,.3,.75,p,.6); fx('metalHeavy_%d'%i,a+.02,.16,.7,p,.6)
    fx('boom_1',34.74,.4,.8,0,.5,(26,1200)); fx('unsheathe_1',34.89,.12,.7,.3,.7); fx('metal_2',35.15,.2,.7,.2,.7)
    voices(35.5,37.2,['ogre_0','ogre_1','ogre_3','ogre_4','giant_3','giant_4','ogre_2'],.13,(1.2,1.9),.07); steps(35.5,37.2,.09,['stepStone_0','stepStone_1','stepStone_2','stepStone_3'],.12,1.05,.8); fx('bodyfall_2',36.45,.35,.9,.2,.5)
    for i,a in enumerate((37.32,37.55,37.8,38.05,38.3)): p=(-.4,.35,0,.5,-.5)[i]; fx('gooey_%d'%(i%2),a,.2,.7,p,.5,(90,3200)); fx('bone_%d'%(i%4),a+.24,.2,.7,p,.6,(80,4500)); fx('squish_%d'%i,a+.1,.14,.6,p,.4)
    fx('shade_3',37.75,.18,.45,0,1.1,(90,2200),True); tone(37.2,1.75,[(55,1),(58.3,.7),(82.4,.6)],.24,.6,.2,(30,2600),0,.3)
    # the last servant, the first herald
    fx('boom_1',38.92,.4,.6,0,.7,(25,1100)); tone(38.9,2.7,[(82.4,1),(123.5,.8),(164.8,.6),(246.9,.35)],.17,1.1,.4,(50,3000)); heart(39.1,41.4,.4,.85)
    fx('swish_6',42.1,.3,.4,0,.6,(39,8000),True); fx('gush_1',42.95,.3,.6,0,.6); fx('leather_1',42.8,.22,.5,-.3,.6); fx('leather_2',42.9,.22,.5,.3,.6); fx('boom_0',42.95,.6,.7,0,.6,(26,1600)); fx('swish_8',43.05,.3,.4,0,.6); heart(41.75,48.1,.45,.66)
    fx('giant_1',45.8,.42,.5,0,.9,(40,4600)); fx('boom_0',45.8,.95,.58,0,.7,(24,1700)); fx('braam_0',45.8,.7,.68,0,.8); fx('thunder_0',45.85,.5,.55,0,.8,(33,2600)); tone(45.8,2.9,[(41.2,1),(61.7,.8),(82.4,.9),(123.5,.6),(164.8,.5),(246.9,.35),(329.6,.2)],.42,.05,1.2,(28,4600)); voices(46.1,48.0,['ogre_1','ogre_3','giant_3','giant_4'],.05,(.6,.9),.2)
    # out, and the world goes black: a long breath, something that burns its way round it, two beats of a heart, nothing; and it opens
    fx('swish_6',47.35,.42,.26,0,.8,(30,5000)); tone(47.5,6.2,[(55,1),(58.3,.55),(82.4,.7),(110,.35),(116.5,.2)],.30,3.6,.5,(28,1800),0,.2); air([(0,0),(48.6,0),(50.6,1),(52.6,.7),(53.3,0),(57,0)],1200,6500,.012,2.3)
    for a in 48.8+np.cumsum(rng.exponential(.022,190)): fx('tick_%d'%rng.integers(3),min(a,53.0),.02+.05*rng.random(),.7+1.0*rng.random(),rng.random()*1.6-.8,.4,(500,9000))
    for a in (49.0,49.8,50.5,51.1,51.8,52.3): fx('gooey_%d'%(int(a*10)%2),a,.12,.34,rng.random()-.5,.7,(50,1800)); fx('creak_%d'%(int(a*10)%3),a+.3,.09,.34,rng.random()-.5,.8,(50,2200))
    for a in (52.9,53.5): fx('boom_1',a,.62,.55,0,.6,(24,900)); fx('gooey_0',a,.12,.4,0,.4,(60,1200))
    fx('swish_6',53.0,.5,.30,0,.6,(39,9000),True); fx('shade_13',53.1,.14,.45,0,1.1,(110,2400),True)
    fx('gooey_0',54.0,.6,.36,0,.8,(50,3200)); fx('gush_1',54.03,.3,.45,0,.7); fx('boom_0',54.0,1,.5,0,.8,(22,1700)); fx('boom_1',54.03,.8,.45,0,.7,(22,1400)); fx('braam_0',54.02,.8,.62,0,.8); fx('thunder_0',54.05,.55,.5,0,.8,(30,2600)); fx('giant_3',54.1,.34,.4,0,1,(36,3800)); tone(54.0,3.0,[(41.2,1),(61.7,.8),(82.4,.9),(123.5,.6),(164.8,.5),(246.9,.35),(329.6,.2)],.44,.04,1.2,(26,4600)); fx('gooey_1',54.65,.32,.55,0,.5,(70,3600)); heart(55.0,56.6,.5,.8)
else:
    air([(0,.8),(4.6,1.1),(4.75,.4),(12,.6),(17.8,.6),(17.9,1.1),(21.7,1)],50,420,.026,.8); tone(.1,2.9,[(110,1),(164.8,.7),(220,.5),(277.2,.35),(329.6,.2)],.16,.8,.5,(60,2600)); fx('gooey_1',.5,.12,.5,0,.4,(80,3000)); fx('shade_13',.4,.08,.6,0,1.1,(110,1800),True)
    for a in (.9,1.6,2.9,3.2,3.5,3.8,4.1): fx('slime_%d'%int(a*10%9),a,.09,.75,.15,.35,(120,5000))
    tone(2.75,2.0,[(49,1),(51.9,.8),(98,.5),(103.8,.4)],.28,.9,.1,(30,2600),0,.3); fx('thunder_0',3.3,.34,.6,-.2,.7,(33,2000)); fx('gooey_1',3.0,.16,.36,0,.5,(70,2200)); fx('boom_1',4.4,.35,.7,0,.6,(25,1200))
    fire(4.8,17.8,.02); tone(4.9,3.1,[(98,1),(146.8,.6),(196,.4),(246.9,.25)],.11,.8,.5,(70,2200)); voices(5.0,7.7,['shade_2','shade_6','shade_8'],.04,(.5,.7),.4)
    for a in (5.1,5.5,5.95,6.4,6.9,7.4,7.95,8.15,8.4,8.65): fx('slime_%d'%int(a*10%9),a,.10,.85,.1,.35,(120,5000))
    fx('splat_3',8.98,.4,.7,0,.5); fx('boom_1',8.98,.5,.7,0,.6,(26,1500)); fx('ogre_4',9.02,.2,.85,0,.8,(90,3000)); fx('gooey_0',9.3,.16,.5); heart(9.2,13.6,.4,.8)
    tone(10.35,1.75,[(110,1),(164.8,.8),(220,.6),(329.6,.4),(440,.2)],.2,1.2,.08,(80,3600)); fx('swish_8',10.5,.16,.4,0,.8); fx('swish_6',11.5,.3,.4,0,.6,(39,9000),True); fx('boom_0',12.05,.65,.75,0,.6,(27,1800)); fx('braam_0',12.05,.45,.85,0,.6); fx('metalHeavy_2',12.05,.18,.6,0,.7); tone(12.05,1.75,[(55,1),(82.4,.7),(110,.6),(130.8,.4),(164.8,.4)],.26,.05,.3,(30,3600),0,.2)
    fx('metal_1',13.95,.2,.8,-.4,.6); fx('swish_4',14.1,.14,.6,-.3); fx('metal_3',14.6,.26,.7,-.4,.7); fx('metal_0',14.75,.14,.75,-.45,.7); fx('chain_1',14.05,.14,.6,.1,.6); fx('metalHeavy_4',14.82,.6,.55,0,.9,(50,6000)); fx('metalHeavy_0',14.83,.5,.42,0,.9,(40,3500)); fx('boom_0',14.82,.6,.8,0,.6,(27,1700))
    fx('braam_0',15.35,.55,.72,0,.7); fx('boom_1',15.38,.75,.62,0,.6,(25,1700)); fx('giant_2',15.6,.26,.6,0,.9); tone(15.35,2.6,[(41.2,1),(61.7,.7),(82.4,.8),(123.5,.5),(164.8,.4)],.33,.1,.5,(30,3800)); fx('creak_2',16.1,.2,.5,-.4,.6); fx('creak_0',16.15,.2,.55,.4,.6); fx('metalHeavy_3',16.8,.36,.6,-.35,.7); fx('metalHeavy_1',16.83,.36,.55,.35,.7); fx('boom_1',16.8,.4,.8,0,.5,(27,1200))
    fx('horn_0',17.95,.34,.8,0,.9); fx('thunder_0',17.9,.3,.65,.1,.7,(33,2300)); k=17.95
    while k<21.0: [fx('plateHeavy_%d'%rng.integers(5),k+.02*rng.random(),.16,.65+.12*rng.random(),p,.6) for p in (-.4,.35)]; fx('stepStone_%d'%rng.integers(5),k,.26,.55,0,.7); fx('boom_1',k,.32,.95,0,.5,(27,800)); k+=.33
    fx('chain_2',18.6,.12,.8,.4); fx('swish_9',20.1,.24,.5,-.4,.5); fx('swish_10',20.45,.28,.5,-.1,.5); fx('beast_13',20.55,.5,.8,0,.7,(60,6000)); fx('swish_6',20.4,.26,.45,0,.5,(39,8000),True); fx('boom_0',21.12,.6,.7,0,.6,(26,1600))

m=int(3.0*R); q=np.arange(m)/R
for c in (0,1): ir=bp(rng.normal(size=m),110,5200)*np.exp(-q*2.4)*ramp(.02,.09,q); ir/=np.sqrt((ir**2).sum()); dry[c]+=signal.fftconvolve(room,ir)[:n]*.55
# the great one's own song: from the place where it grows the way the film does
song=load(ROOT/'assets'/'music'/f'{dict(tower="menu",win="menu").get(WHO,WHO)}.mp3',2).reshape(-1,2).T; e=np.sqrt(signal.fftconvolve((song**2).mean(0),np.ones(R)/R,'valid')[::R]); L=int(np.ceil(DUR)); g,q0=(23,21) if WHO=='win' else (17,8); best=10 if WHO=='win' else max(range(0,len(e)-L-2),key=lambda i:np.log(e[i+g:i+L].mean()+1e-4)-np.log(e[i:i+q0].mean()+1e-4)*.8+.5*np.log(e[i+g:i+L].mean()+1e-4)); s=song[:,best*R:best*R+n]; s=s/np.sqrt((s**2).mean()); lev=np.interp(t,[0,1.5,12,17,DUR],[0,.55,.75,1.1,1.1]); print('song from',best,'s')
if WHO=='tower': lev=np.interp(t,[0,.8,15.5,16.5,DUR],[0,.6,.7,.35,.3]); dry*=np.interp(t,[0,13.5,15.5,DUR],[1.7,1.7,1,.85])
if WHO=='win': lev=np.interp(t,[0,1.5,14,22.8,23.2,26.4,27,32.2,32.5,38.7,39.3,41.55,43,47.3,49,53,53.8,54,55.6,DUR],[0,.75,.8,.9,1.45,1.35,.6,.6,1.35,1.3,.85,.95,1.4,1.4,.8,.45,.2,1.6,1.5,1.2]); print('the song from',best,'s')
if WHO=='mother': lev*=np.interp(t,[0,8.8,9.0,12.6,12.8,99],[1,1,.45,.45,1,1])
# the voice on top; everything under it steps back while he speaks
v=load(VOICE) if VOICE!='-' else np.zeros(R); v=v/np.sqrt((v[np.abs(v)>.02]**2).mean() if v.any() else 1)*.17; v=v[:n-int(LEAD*R)]; one=np.zeros(n); one[int(LEAD*R):int(LEAD*R)+len(v)]=v; vo=np.stack([one,one]); m2=int(2.2*R); q=np.arange(m2)/R
for c in (0,1): ir=bp(rng.normal(size=m2),160,4200)*np.exp(-q*2.8)*ramp(.02,.07,q); ir/=np.sqrt((ir**2).sum()); vo[c]+=.13*signal.fftconvolve(one,ir)[:n]
w=int(.12*R); key=np.clip(signal.fftconvolve((np.abs(one)>.012).astype(float),np.hanning(2*w)/np.hanning(2*w).sum(),'same')*3,0,1); w=int(.2*R); key=signal.fftconvolve(key,np.hanning(2*w)/np.hanning(2*w).sum(),'same')
bed=np.tanh((dry+s*lev*.052)*1.1)*(1-.64*key);
if WHO=='win': bed*=np.interp(t,[0,23.3,23.55,25.2,25.7,32.55,32.8,33.9,34.2,45.85,46.05,46.6,47.1,DUR],[1,1,.55,.55,1,1,.68,.68,1,1,.55,.55,1,1]) # his words stay clear in the three great hits
mix=bed*.85+vo; mix*=ramp(0,.35,t)*(1-ramp(DUR-.75,DUR-.03,t)); mix=np.tanh(mix*1.15)/np.tanh(1.15)*.92; sp=key>.9 if v.any() else key>=0; rms=lambda x:20*np.log10(np.sqrt((x**2).mean()))
print('peak',np.abs(mix).max().round(2),'voice over what is under it, dB',round(rms(vo[:,sp])-rms(bed[:,sp]*.85),1),'loudness',round(rms(mix),1)); sf.write(OUT,mix.T.astype(np.float32),R)
