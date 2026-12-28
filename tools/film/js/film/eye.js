// The Lord's Eye for the film: the game's own Eye (js/world/set25.js), drawn for a lens that comes right up to it: lids of old skin that
// really shut, wet fibres, veins that fill when it hurts, and a storm turning round it.
import * as THREE from 'three';
import { NOISE } from './props.js';
export function filmEye(w, h) {
  const u = { uT: { value: 0 }, uO: { value: 1 }, uP: { value: 0 }, uL: { value: new THREE.Vector2() }, uPup: { value: 0.05 }, uWell: { value: 0 }, uRip: { value: -1 }, uShow: { value: 1 }, uAsp: { value: w / h }, uHalf: { value: w / 2 / 36.585 }, uSq: { value: 0 }, uBolt: { value: 1 /* lightning in the red storm */ } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float uT,uO,uP,uPup,uWell,uRip,uShow,uAsp,uSq,uHalf,uBolt; uniform vec2 uL; ${NOISE}
    float ridge(float v){ return 1.-abs(v*2.-1.); }
    float shut(float x){ float k=max(0.,1.-x*x); return -.075*k-.02*x+.012*sin(x*9.)*k*uSq; }
    float topY(float x){ float k=max(0.,1.-x*x); return mix(shut(x), .455*pow(k,1.12)+.035*k*x-.02*x, uO); }
    float botY(float x){ float k=max(0.,1.-x*x); return mix(shut(x), -.335*pow(k,.92)-.02*x, clamp(uO*1.25,0.,1.)); }
    void main(){
      vec2 p=vec2(u.x,u.y/uAsp)*uHalf; // the eye itself is one unit to each side
      vec2 q=p; float R0=length(p*vec2(.8,1.25));
      if(uRip>=0.){ float d=R0-uRip; q+=normalize(p+1e-4)*sin(d*26.)*exp(-d*d*30.)*.03; } // the toll runs through it
      float x=q.x, top=topY(x), bot=botY(x), inX=smoothstep(1.,.985,abs(x));
      float ed=.006, in_=smoothstep(-ed,ed,top-q.y)*smoothstep(-ed,ed,q.y-bot)*inX;
      // ---- the ball
      vec3 nn=vec3(q/1.18, 0.); nn.z=sqrt(max(.02,1.-dot(nn.xy,nn.xy)));
      vec2 c=q-uL*vec2(.26,.085); c.x*=1.+.25*abs(uL.x)*.4; float r=length(c), a=atan(c.x,c.y);
      float mot=fb(q*3.2+4.), mot2=fb(q*9.);
      vec3 white=mix(vec3(.30,.29,.17),vec3(.15,.085,.05),smoothstep(.35,1.05,length(q*vec2(.9,1.5))))*(.62+.62*mot)*(.85+.3*mot2);
      vec2 vq=vec2(a*2.6, r*2.4)+vec2(fb(q*4.)*.9, fb(q*4.+9.)*.6);
      float px=fwidth(q.x)+1e-6;
      #define THREAD(P,W) (smoothstep(W,W*.25,abs(n2(P)-.5)/max(fwidth(n2(P)),1e-5)*px))
      float v1=THREAD(vq*vec2(2.,1.1),.0085), v2=THREAD(vq*vec2(4.6,2.1)+7.,.0050), v3=THREAD(vq*vec2(9.,3.6)+3.,.0030);
      float vz=smoothstep(.36,.75,r), veins=(v1+v2*.7+v3*.4)*vz;
      white=mix(white, vec3(.27,.026,.016), clamp(veins*(.50+.45*uP),0.,.85)); white=mix(white, vec3(.36,.05,.025)*(.6+mot), uP*.6*smoothstep(.2,.9,r));
      // ---- the iris: three depths of fibres, a frill round the pupil, a dark ring at its edge
      float ir=.345, k=r/ir; float wav=fb(vec2(a*5.,r*9.))*.5;
      float f1=n(vec2((a+wav*.10)*34.,k*3.2)), f2=n(vec2((a-wav*.07)*78.,k*5.)), f3=n(vec2(a*160.,k*7.)); float fib=f1*.46+f2*.34+f3*.26; fib=pow(fib,1.5)*1.75;
      float frill=smoothstep(.09,.0,abs(k-.42-.09*n(vec2(a*13.,2.))-.03*n(vec2(a*40.,5.))));
      vec3 g0=mix(vec3(.62,.92,.22),vec3(.16,.80,.15),smoothstep(.14,.46,k)); g0=mix(g0,vec3(.02,.30,.10),smoothstep(.46,.92,k));
      vec3 hurt=mix(vec3(1.05,.66,.13),vec3(1.05,.28,.04),smoothstep(.14,.46,k)); hurt=mix(hurt,vec3(.42,.035,.012),smoothstep(.46,.95,k));
      vec3 iris=mix(g0,hurt,smoothstep(.02,.8,uP))*(.34+1.05*fib)+mix(vec3(.5,.7,.2),vec3(.8,.35,.08),uP)*frill*.35;
      iris*=1.-.6*smoothstep(.55,.62,n(vec2(a*9.+3.,k*2.4)))*smoothstep(.45,.7,k)*(1.-smoothstep(.85,.95,k)); // crypts
      iris*=1.-.88*smoothstep(.82,1.,k);
      float pup=uPup*(1.+.12*sin(uT*.9)), pw=sqrt(max(0.,1.-pow(abs(c.y)/.262,1.7))), pd=abs(c.x)+(1.-pw)*pup+step(.262,abs(c.y))*(abs(c.y)-.262); iris*=smoothstep(pup-.004,pup+.018,pd); iris+=mix(vec3(.25,.6,.1),vec3(.9,.3,.05),uP)*smoothstep(.03,.0,abs(pd-pup-.012))*.35;
      vec3 col=mix(iris,white,smoothstep(ir-.006,ir+.012,r)); col*=1.-.55*smoothstep(ir+.07,ir,r)*step(ir,r); col+=mix(vec3(.05,.16,.05),vec3(.22,.05,.01),uP)*smoothstep(ir+.18,ir,r)*step(ir,r)*(1.-uP*.3);
      // ---- light on it: round, shaded by the lid, wet
      float dl=max(0.,dot(nn,normalize(vec3(-.45,.62,.66)))); col*=.30+.95*dl;
      float sh=smoothstep(0.,.30,top-q.y+.035*fb(vec2(x*20.,1.))), sb=smoothstep(0.,.12,q.y-bot); col*=.10+.90*sh; col*=.55+.45*sb; col*=smoothstep(1.02,.72,abs(x))*.75+.25;
      vec2 s1=q-vec2(-.115,.155)-uL*.05; float sp=smoothstep(.046,.012,max(abs(s1.x+s1.y*.25)*1.0,abs(s1.y-s1.x*.12)*.86))*(.62+.38*smoothstep(.0,.03,abs(s1.x+.004))*smoothstep(.0,.02,abs(s1.y))); sp+=.5*smoothstep(.022,.0,length(q-vec2(.10,-.135)-uL*.05)); sp+=.35*smoothstep(.013,.0,length(q-vec2(-.03,.10)-uL*.05));
      float rough=n(q*60.); col+=vec3(.86,.95,.92)*sp*.62*in_*smoothstep(.05,.2,top-q.y);
      float wl=smoothstep(.013,.002,abs(q.y-bot-.009-uWell*.010)); col+=mix(vec3(.62,.85,.62),vec3(.95,.5,.3),uP)*wl*(.25+.75*pow(n(vec2(x*7.+1.,3.)),2.)+uWell*.12)*(.4+.6*smoothstep(.95,.3,abs(x)))*.8;
      col+=vec3(.5,.62,.55)*pow(max(0.,1.-abs(q.y-top+.09)*12.),2.)*.05;
      // ---- the lids: folds that run along them, pores, a red wet rim
      float dt=q.y-top, db=bot-q.y, d=max(dt,db); bool up=dt>db; float side=up?1.:-1.;
      float along=x*3.+(up?0.:20.), dd=max(d,0.); vec2 L=vec2(along,dd);
      float wob=fb(vec2(along*.9,dd*3.5+side))*.17+fb(vec2(along*3.1,dd*9.))*.045; float lev=pow(dd+.002,.70)*(up?5.4:4.6)+wob*(2.2+dd*7.);
      float f=ridge(fract(lev)), brk=smoothstep(.30,.62,fb(vec2(along*1.3+3.,lev*.8))); float cre=mix(1.,smoothstep(.0,.42,f),.35+.65*brk);
      float fw=ridge(n2(vec2(along*5.5+wob*9.,dd*34.))), fine=smoothstep(.62,.98,fw)*.5+n(vec2(along*30.,dd*64.))*.35+n(vec2(along*70.,dd*110.))*.25;
      float lt=.55+.75*smoothstep(-.1,1.,(f*.6+.4*fb(vec2(along*2.,dd*8.)))*(up?1.:.75));
      vec3 skin=mix(vec3(.050,.045,.040),vec3(.135,.112,.085),fb(vec2(along*2.2,dd*7.)))*(.16+.84*cre)*(.62+.62*fine)*lt; skin*=mix(1.12,.42,smoothstep(.0,.62,dd)); skin=mix(skin,skin*vec3(.55,.98,.66)+vec3(.0,.008,.003),.6*(1.-uP)); skin=mix(skin,skin*vec3(1.75,.50,.40)+vec3(.012,.0,.0),uP*.8);
      float squeeze=uSq*smoothstep(.55,.0,abs(d-.02)); skin*=1.-.30*squeeze*smoothstep(.35,.7,n2(vec2(x*15.+side*4.+wob*6.,d*9.)));
      vec3 rim=mix(vec3(.30,.115,.085),vec3(.85,.13,.05),uP)*(.65+.6*n(vec2(x*50.,d*60.))); float rw=smoothstep(.034,.004,d)*smoothstep(1.02,.9,abs(x)); skin=mix(skin,rim,rw*.85); skin+=vec3(.7,.75,.65)*smoothstep(.010,.0,abs(d-.016))*pow(n(vec2(x*23.,4.+side)),3.)*.8*rw;
      skin+=mix(vec3(.05,.20,.06),vec3(.55,.09,.02),uP)*exp(-max(d,0.)*9.)*uO*.34; // its own light on its lids
      float seam=smoothstep(.02,.0,abs(d))*(1.-uO)*inX; skin=mix(skin,vec3(.01),seam*.9); skin+=vec3(1.8,.42,.10)*smoothstep(.012,.0,abs(d))*(1.-smoothstep(0.,.25,uO))*uP*inX*(.35+.8*n(vec2(x*18.,uT*3.)));
      // ---- the storm it hangs in: smoke that turns round it
      float ang=atan(p.y*1.35,p.x), rr=length(p*vec2(.86,1.4)); vec2 sw=vec2(ang+rr*1.35-uT*.045, rr*2.5-uT*.02); vec2 w1=vec2(cos(sw.x),sin(sw.x))*(1.1+rr*.55)+rr*1.1;
      float s0=fb(w1*1.5+vec2(uT*.03,0.)), s=fb(w1*2.4+s0*1.9), s2=fb(p*4.6+s*2.2-uT*.05); float dens=smoothstep(.22,.86,s*.75+s2*.38); float body=smoothstep(.30,.74,s0*.5+s*.62);
      float lit=clamp((fb(w1*2.4+s0*1.9+vec2(-.09,.13))-s)*4.6+.5,0.,1.);
      vec3 smk=mix(vec3(.018,.024,.028),vec3(.13,.165,.15),body)*(.55+.95*lit); smk+=mix(vec3(.06,.34,.12),vec3(.80,.12,.03),uP)*exp(-max(0.,rr-.62)*2.6)*(.16+.75*body*lit)*mix(.75,1.15,uP); smk=mix(smk,smk*vec3(1.75,.55,.45)+vec3(.05,.0,.0),uP*.8);
      float fl=pow(ridge(fb(p*2.6+vec2(uT*.4,3.))),18.)*uP*uBolt; smk+=vec3(1.5,.35,.12)*fl*.55*smoothstep(.5,1.,rr)*smoothstep(1.9,1.,rr);
      smk*=mix(1.,.30,smoothstep(.95,2.3,rr)); float lidR=smoothstep(1.24,.74,length(q*vec2(.90,1.62))+(s-.5)*.45); vec3 outc=mix(smk,skin,lidR);
      col=mix(outc,col,in_); col=mix(col,smk*1.5,smoothstep(.60,.95,s2*.6+s*.5)*.16*(1.-smoothstep(.0,.5,r)*0.)*in_*.6);
      col+=mix(vec3(.10,.40,.13),vec3(.95,.16,.04),uP)*exp(-r*3.4)*.07*uO;
      float al=max(uShow,in_)*smoothstep(-1.36,-1.05,p.y); col*=mix(.0,1.,uShow);
      gl_FragColor=vec4(pow(max(col,0.),vec3(1.35))*1.62,1.);
    }`.replace('void main(){', 'float n2(vec2 p){ return n(p)*.72+n(p*2.7+5.)*.28; }\n    void main(){').replace(/float ridge/, 'float ridge') }));
  // helpers must stand before main: move them there
  m.renderOrder = 2; m.u = u; return m;
}
// the tear, as the game draws it (js/tutorial/tear.js), growing out of the lid
export function filmTear() {
  const T = 1.35, pts = Array.from({ length: 65 }, (_, i) => { const a = i / 64 * Math.PI; return new THREE.Vector2(Math.max(0.0001, Math.sin(a) * Math.sin(a / 2) ** 1.5 * 1.02 / 0.7), Math.cos(a) * T); });
  return new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 72), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uA: { value: 1 }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vN,vV,vP; void main(){ vP=position; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec3 vN,vV,vP; uniform float uA,uT; ${NOISE}
      void main(){ vec3 n0=normalize(vN); float f=1.-abs(dot(n0,normalize(vV))), e=pow(f,2.);
        float wet=smoothstep(.93,.985,dot(n0,normalize(vec3(-.5,.45,.74))))+.5*smoothstep(.96,.99,dot(n0,normalize(vec3(.55,-.5,.67))))+.35*smoothstep(.985,.995,dot(n0,normalize(vec3(-.2,.8,.55))));
        float ca=pow(fb(vP.xy*2.2+vec2(uT*.2,uT*.3)),3.)*smoothstep(.2,-1.,vP.y)*1.2; // light gathered at its bottom
        vec3 c=mix(vec3(.02,.16,.06),vec3(.42,1.05,.52),e)+vec3(.9,1.,.9)*wet*1.3+vec3(.25,.9,.35)*ca;
        gl_FragColor=vec4(c,clamp(.10+e*.85+wet*.8+ca*.5,0.,1.)*uA); }` }));
}
