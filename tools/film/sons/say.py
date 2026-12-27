# the Lord's lines, dry. k: speed, e: a second take is added under it by lord.py
import json, numpy as np, soundfile as sf, kokoro_onnx, sys
K=kokoro_onnx.Kokoro('k.onnx','v.bin'); S=lambda n:K.get_voice_style(n)
V=0.6*S('bm_lewis')+0.4*S('am_onyx')
L=[('worm','Worm.',.80),('little','Little parasite.',.66),('son','My son.',.62),('last','You are the last of my loyal servants.',.74),
('waning','My power is waning.',.70),('others','Others like you, my sons and daughters,',.78),('betrayed','have betrayed me.',.70),
('use','They use my power!',.76),('creation','My creation!',.72),('against','against me!',.76),
('tethers','The tethers of my soul still lie in them.',.78),('need','I need them back.',.76),('fade','Or else, I will fade, to nothing.',.68),
('three','There are three who must die.',.76),('mother','The Mother of Hooks.',.76),('choir','The Flesh Choir.',.74),('abbot','The Bell Abbot.',.72),
('weapon','You are my secret weapon, son.',.78),('kin','The only one of my kin, blessed with true, endless potential.',.80),('grow','Grow strong!',.74),
('rip','And rip the beating hearts from their bodies!',.78),('rid','Rid the world of these filthy sacks of meat, I once called my children.',.82),
('herald','And I will make you the herald, of the new world that is to come.',.80),('go','Go, worm!',.76),('host','And find your host.',.72)]
D={}
for n,t,k in L:
    a,r=K.create(t,voice=V.astype(np.float32),speed=k*1.09,lang='en-gb'); i=np.where(np.abs(a)>.012)[0]; a=a[max(0,i[0]-600):i[-1]+2400]; sf.write(f'dry_{n}.wav',a,r); D[n]=len(a)/r
json.dump(D,open('dur.json','w')); print({k:round(v,2) for k,v in D.items()}, round(sum(D.values()),1))
