// The last picture of the win film (Yuval's idea, December 30): the whole world from far away. It slowly goes black inside a glowing green shell, and then it opens like the Eye.
// One picture worked out for every pixel: a ball seen from `uD` of its own radii away.
//   uBlack: how far the black has crept over it (0..1), from where the Eye hangs over the land; uShell: the green light round it; uSlit: the line where it will open; uO: how far it is open
import { THREE } from './sons.js';
import { NOISE } from './props.js';
export function filmWorld() {
  const u = { uT: { value: 0 }, uD: { value: 5 }, uTan: { value: Math.tan(20 * Math.PI / 180) }, uAsp: { value: 16 / 9 }, uBlack: { value: 0 }, uShell: { value: 0 }, uSlit: { value: 0 }, uO: { value: 0 }, uPup: { value: 0.05 }, uL: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uTurn: { value: 0 }, uHit: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform float uT,uD,uTan,uAsp,uBlack,uShell,uSlit,uO,uPup,uTurn,uHit; uniform vec2 uL,uC; ${NOISE}
    float n3(vec3 p){ vec3 w=abs(p); return (n(p.xy+p.z*1.7)+n(p.yz*1.03+p.x*1.3+7.)+n(p.zx*.97+p.y*1.9+13.))/3.; }
    float f3(vec3 p, float px){ float a=.5,s=0.,t=0.; for(int i=0;i<9;i++){ float k=smoothstep(1.2,.35,px); if(k<=0.) break; s+=a*k*n3(p); t+=a*k; p=p*2.03+3.1; px*=2.03; a*=.53; } return t>0.?s/t:.5; }
    float top(float x){ float k=max(0.,1.-x*x); return .47*pow(k,1.12)+.03*k*x; }
    float bot(float x){ float k=max(0.,1.-x*x); return -.37*pow(k,.95); }
    void main(){
      vec2 s=(u*vec2(uAsp,1.)-uC)*uTan; vec3 d=normalize(vec3(s,-1.)), o=vec3(0.,0.,uD); float b=dot(o,d), h=b*b-(uD*uD-1.), rho=sqrt(max(0.,uD*uD-b*b)); // rho: how close this ray comes to its middle
      float ang=atan(s.y,s.x), edge=rho-1.; vec2 dir=normalize(s+1e-5); // (noise round the ball goes by dir, not ang: ang has a seam)
      vec3 col=vec3(0.);
      // ---- what is round it: a few stars, which go out, and smoke that turns
      vec2 sw=vec2(ang+log(max(.05,rho))*1.1-uT*.03, rho*.6); vec2 w1=vec2(cos(sw.x),sin(sw.x))*(1.1+rho*.4); float smo=fb(w1*1.6+uT*.02), sm=fb(w1*2.9+smo*1.9+4.);
      vec2 sc=floor(s*190.), sf=fract(s*190.)-.5; float st=fract(sin(dot(sc,vec2(12.9898,78.233)))*43758.5453); col+=vec3(.75,.85,.9)*step(.9925,st)*smoothstep(.28,.0,length(sf-(fract(vec2(st*917.,st*313.))-.5)*.5))*(.25+st*.0)*(1.-uShell);
      col+=mix(vec3(.020,.026,.032),vec3(.006,.050,.019)*(1.+.5*uO+1.6*uHit),uShell)*smoothstep(.35,.8,smo*.5+sm*.6)*smoothstep(7.,1.,rho)*(.55+.9*sm);
      if(h>0.){
        float q=-b-sqrt(h); vec3 N=o+d*q; float up=max(0.,dot(N,-d)), px=max(1e-5,q*uTan*2./720./max(.15,up)); // px: how much of the ground one pixel covers
        float c=cos(uTurn), z=sin(uTurn); vec3 Q=vec3(N.x*c+N.z*z, N.y, N.z*c-N.x*z), G=Q+vec3(1.7,.35,.0); // the ground turns
        // ---- the land by night
        float hgt=f3(G*2.1,px*2.1)+.10*(f3(G*11.,px*11.)-.5), sea=smoothstep(.515,.505,hgt), hx=f3(G*2.1+vec3(.012,.02,0.),px*2.1)+.10*(f3((G+vec3(.0057,.0095,0.))*11.,px*11.)-.5), rel=clamp((hgt-hx)*26.+.5,0.,1.);
        float fine=f3(G*46.,px*46.), wood=smoothstep(.42,.62,f3(G*7.+9.,px*7.));
        vec3 land=mix(vec3(.040,.044,.042),vec3(.014,.022,.020),wood)*(.25+1.5*rel)*(.45+1.1*fine); land=mix(land,vec3(.090,.105,.125),smoothstep(.60,.70,hgt)*(.4+.8*rel)); land+=vec3(.022,.028,.030)*smoothstep(.012,.0,abs(hgt-.513));
        vec3 wat=vec3(.005,.011,.018)+vec3(.075,.105,.13)*pow(max(0.,dot(reflect(d,N),normalize(vec3(-.55,.5,.35)))),9.)*(.6+.8*f3(G*60.,px*60.)); vec3 g=mix(land,wat,sea)*(.30+.95*max(0.,dot(N,normalize(vec3(-.5,.55,.7)))));
        // its towns: warm points, thick where people live
        for(int i=0;i<3;i++){ float sz=i==0?38.:i==1?90.:210.; vec2 P=vec2(atan(Q.x,Q.z),asin(clamp(Q.y,-1.,1.)))*sz*1.6, ce=floor(P), fr=fract(P)-.5; float r1=fract(sin(dot(ce,vec2(27.17,91.7))+float(i))*43758.5), r2=fract(r1*517.3), live=smoothstep(.5,.66,f3(vec3(ce/sz*5.,3.),.0)); float pw=px*sz*1.6; float on=step(1.-.34*live,r1)*(1.-sea);
          float sp=max(.055,pw*.6); g+=vec3(1.9,.80,.24)*on*exp(-dot(fr-(vec2(r1,r2)-.5)*.5,fr-(vec2(r1,r2)-.5)*.5)/(sp*sp))*min(1.,.02/(pw*pw+.01)*.55)*(.6+.6*r2)*(i==2?.55:1.); }
        // the storm over it, turning round the place where the Eye hangs
        float far=acos(clamp(N.z,-1.,1.)); vec2 A=vec2(atan(N.y,N.x)+3.4*exp(-far*2.6)-uT*.05, far); vec2 cw=vec2(cos(A.x),sin(A.x))*far*3.2; float cl=fb(cw*1.7+G.xy*1.3)*.62+fb(cw*4.3+7.)*.32+f3(G*24.+2.,px*24.)*.18; float cd=smoothstep(.50,.80,cl)*(1.-.65*smoothstep(.10,.02,far));
        g=mix(g,vec3(.050,.064,.070)*(.30+1.2*smoothstep(.45,.95,cl)),cd*.82); g+=vec3(.012,.115,.038)*exp(-far*far*90.)*(.15+1.1*cl*cl)+vec3(.004,.050,.017)*exp(-far*4.)*(.10+1.5*cl*cl);
        // ---- the black: it creeps out from under the storm, in fingers, with a green burn at its front
        float wob=f3(G*3.4+5.,px*3.4)*.62+f3(G*13.+1.,px*13.)*.28+f3(G*52.,px*52.)*.10, front=uBlack*3.1-.62-(far+(wob-.5)*1.5); float bl=smoothstep(-.02,.05,front), burn=exp(-pow(max(0.,-front)*16.,1.1))*(1.-bl)+bl*exp(-front*15.);
        float vein=pow(1.-abs(f3(G*6.+2.,px*6.)*2.-1.),14.)*(.4+.8*f3(G*3.,px*3.)); vec3 blk=vec3(.0035,.005,.0045)+vec3(.02,.42,.13)*vein*(.55*exp(-max(0.,front)*1.6)+.05*uShell);
        g=mix(g,blk,bl)+vec3(.07,.85,.27)*burn*smoothstep(.0,.06,uBlack)*(.35+1.2*wob);
        // ---- its shell: light that clings to its rim
        float fr=1.-max(0.,dot(N,-d)); g+=mix(vec3(.10,.15,.19)*.35,vec3(.09,1.15,.36)*1.15,uShell)*(pow(fr,6.)*.26+pow(fr,16.)*1.0)*(.75+.5*fb(dir*1.9+uT*.25))*mix(.75,1.,uShell);
        // ---- it opens: the black is only a lid
        vec2 p=N.xy/.965; float x=p.x, T=top(x)*uO-.035*(1.-x*x)*(1.-uO), B=bot(x)*uO-.035*(1.-x*x)*(1.-uO), inX=smoothstep(1.,.98,abs(x)), ed=.006+px, in_=smoothstep(-ed,ed,T-p.y)*smoothstep(-ed,ed,p.y-B)*inX*step(.001,uO);
        if(in_>0.){ vec2 k2=p-uL*vec2(.24,.08); float r=length(k2), a=atan(k2.x,k2.y), mot=fb(p*3.2+4.), mot2=fb(p*9.);
          vec3 wh=mix(vec3(.30,.30,.17),vec3(.13,.09,.05),smoothstep(.35,1.05,length(p*vec2(.9,1.5))))*(.62+.62*mot)*(.85+.3*mot2); vec2 vq=vec2(a*2.6,r*2.4)+vec2(fb(p*4.)*.9,fb(p*4.+9.)*.6); float pp=px/max(.2,N.z), v1=smoothstep(.020+pp*2.,.004,abs(n(vq*vec2(2.,1.1))-.5)), v2=smoothstep(.022+pp*3.,.004,abs(n(vq*vec2(4.6,2.1)+7.)-.5)); wh=mix(wh,vec3(.27,.030,.016),clamp((v1*.75+v2*.55)*smoothstep(.36,.75,r)*.75,0.,.8)); wh*=1.-.45*smoothstep(.55,1.,abs(p.x));
          float ir=.345, k=r/ir, wav=fb(vec2(a*5.,r*9.))*.5, f1=n(vec2((a+wav*.10)*34.,k*3.2)), f2=n(vec2((a-wav*.07)*78.,k*5.)), f3b=n(vec2(a*160.,k*7.)), fib=f1*.46+f2*.34+f3b*.26; fib=pow(fib,1.5)*1.75; float frill=smoothstep(.09,.0,abs(k-.42-.09*n(vec2(a*13.,2.))-.03*n(vec2(a*40.,5.))));
          vec3 ic=mix(vec3(.62,.98,.24),vec3(.14,.86,.18),smoothstep(.14,.46,k)); ic=mix(ic,vec3(.02,.32,.11),smoothstep(.46,.92,k)); ic=ic*(.38+1.15*fib)+vec3(.5,.75,.2)*frill*.4; ic*=1.-.85*smoothstep(.82,1.,k);
          float pw=sqrt(max(0.,1.-pow(min(1.,abs(k2.y)/.262),1.7))), pd=abs(k2.x)+(1.-pw)*uPup+step(.262,abs(k2.y))*(abs(k2.y)-.262); ic*=smoothstep(uPup-.004,uPup+.018,pd); ic+=vec3(.25,.65,.12)*smoothstep(.03,.0,abs(pd-uPup-.012))*.4;
          vec3 e=mix(ic,wh,smoothstep(ir-.006,ir+.012,r)); e*=1.-.55*smoothstep(ir+.07,ir,r)*step(ir,r); e+=vec3(.05,.20,.06)*smoothstep(ir+.18,ir,r)*step(ir,r);
          e*=.34+.95*max(0.,dot(N,normalize(vec3(-.35,.5,.78)))); e*=.12+.88*smoothstep(0.,.24,T-p.y); e*=.5+.5*smoothstep(0.,.12,p.y-B); vec2 s1=k2-vec2(-.115,.155); e+=vec3(.86,.95,.92)*smoothstep(.046,.012,max(abs(s1.x+s1.y*.25),abs(s1.y-s1.x*.12)*.86))*.7; e+=vec3(.10,.45,.14)*exp(-r*3.2)*.05*smoothstep(uPup,uPup+.05,pd);
          g=mix(g,e*(.92+1.2*uHit),in_); }
        float dl=max(p.y-T,B-p.y); float lid=max(0.,dl)*step(0.,dl)*inX; g+=vec3(.10,1.2,.38)*(exp(-lid*55.)*.80+exp(-lid*12.)*.05)*step(0.,dl)*inX*smoothstep(.0,.25,uO); // the wet green rim of its lids
        g+=vec3(.35,1.6,.60)*exp(-abs(p.y+.035*(1.-x*x))*mix(260.,90.,uSlit))*smoothstep(uSlit,uSlit-.35,abs(x))*step(.001,uSlit)*(1.-smoothstep(.0,.25,uO))*1.6; // before that: a thread of light across it
        col=g;
      } else { // the light round it
        float fl=.72+.55*fb(dir*(2.2+edge*1.6)-uT*.16); col+=mix(vec3(.10,.15,.19)*.30*exp(-edge*60.),vec3(.09,1.05,.34)*(exp(-edge*26.)*.80+exp(-edge*5.5)*.30*fl+exp(-edge*1.7)*.05*fl)*(1.+.9*uHit),uShell);
        float ray=pow(fb(dir*5.5+vec2(3.+uT*.05,uT*.03)),3.)*1.9; col+=vec3(.06,.80,.26)*ray*exp(-edge*2.1)*.55*uShell*(.35+.6*uO+uHit);
      }
      gl_FragColor=vec4(pow(max(col,0.),vec3(1.18))*1.55,1.);
    }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.u = u; return m;
}
