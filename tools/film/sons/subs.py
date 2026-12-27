import json
C=json.load(open('cues.json')); L=json.load(open('len.json')); f=lambda t:'%d:%02d:%05.2f'%(t//3600,t%3600//60,t%60)
H="""[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: S,Cinzel,39,&H00E4F2E6,&H0,&HC0000000,&H90000000,1,0,0,0,100,100,1.5,0,1,2.4,1.5,2,150,150,50,1
Style: B,Cinzel,56,&H00FFFFFF,&H0,&HA0101C6A,&H90000000,1,0,0,0,100,100,4,0,1,3,2,2,120,120,50,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
CUT=[6.1,17.2,22.4,27.4,31.8,34.2,36.3,38.4,40.6,47.8,49.7,53.1,58.2,63.2] # a line does not hang over into the next picture
BIG={'creation','against','mother','choir','abbot','go','grow'}
for i,(k,a,w) in enumerate(C):
    e=min(a+L[k]+.55,C[i+1][1]-.05 if i+1<len(C) else 99); e=min([e]+[c for c in CUT if a+L[k]-.1<=c<e]); H+=f"Dialogue: 0,{f(a)},{f(e)},{'B' if k in BIG else 'S'},,0,0,0,,{{\\fad(140,180)}}{w}\n"
open('sons.ass','w').write(H)
