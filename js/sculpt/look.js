// PARAXITICAL 2.5D prototype — the look: cel ramp, painted surface patterns, grime, ink hatching in shadow,
// cold rim light, metal glints and inverted-hull ink outlines.
import * as THREE from 'three';
import { BONES_GLSL } from './fuse.js';

let RAMP = null;
function ramp() {
  if (RAMP) return RAMP;
  const d = new Uint8Array([34, 34, 34, 255, 78, 78, 78, 255, 138, 138, 138, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  RAMP = new THREE.DataTexture(d, 5, 1, THREE.RGBAFormat);
  RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.generateMipmaps = false; RAMP.needsUpdate = true;
  return RAMP;
}

const NOISE = `
float h31(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 x){ return vn(x)*0.55+vn(x*2.3)*0.3+vn(x*5.1)*0.15; }
`;

export const U = { uRim: { value: new THREE.Color(0x8fd0a8) }, uRimStr: { value: 0.22 }, uHatch: { value: 1 } };

// One material for every sculpted part: vertex colours carry the paint, aPat the surface pattern.
// opts.bones: the joint matrices of a fused body (js/sculpt/fuse.js), whose vertices are placed by their joint;
// opts.u: flash and glow uniforms to share with another material
export function sculptMat(opts = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp() });
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity ?? 1; }
  m.userData.u = opts.u || { uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(0xffffff) }, uGlow: { value: 0 }, uGlowColor: { value: new THREE.Color(0x7dff8a) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, m.userData.u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPat; varying float vPat; varying vec3 vObj; varying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat = aPat; vObj = position; vObjN = normal;');
    if (opts.bones) {
      sh.uniforms.uB = opts.bones;
      sh.vertexShader = sh.vertexShader.replace('attribute float aPat;', BONES_GLSL).replace('vPat = aPat;', 'transformed = boneP(position); vPat = aFx.x;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = boneN(normal);');
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uRim; uniform float uRimStr; uniform float uHatch; uniform float uFlash; uniform vec3 uFlashColor; uniform float uGlow; uniform vec3 uGlowColor;
varying float vPat; varying vec3 vObj; varying vec3 vObjN;
${NOISE}
// pick the two axes facing the surface (cheap triplanar)
vec2 tp(vec3 p, vec3 n){ vec3 a=abs(n); return a.x>a.y&&a.x>a.z ? p.zy : (a.y>a.z ? p.xz : p.xy); }
float patMask = 0.0;
`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float pat = floor(vPat+0.5);
  vec3 P = vObj; vec3 N = normalize(vObjN);
  vec2 q = tp(P, N);
  float g = fb(P*9.0);
  diffuseColor.rgb *= 0.86 + 0.28*g;                         // grime and paint wobble everywhere
  if (pat == 1.0) {                                           // mail: staggered rings
    vec2 u = q*vec2(70.0,85.0); u.x += step(1.0, mod(floor(u.y),2.0))*0.5;
    vec2 f = fract(u)-0.5; float r = abs(length(f*vec2(1.0,1.25))-0.32);
    diffuseColor.rgb *= mix(0.45, 1.15, smoothstep(0.03,0.11,r));
    patMask = 1.0;
  } else if (pat == 2.0) {                                    // quilted gambeson: diamond stitching
    vec2 u = q*14.0; float a = abs(fract(u.x+u.y)-0.5), b = abs(fract(u.x-u.y)-0.5);
    float s = min(a,b); diffuseColor.rgb *= mix(0.55, 1.05, smoothstep(0.02,0.12,s)) * (0.92+0.16*smoothstep(0.0,0.5,s));
  } else if (pat == 3.0) {                                    // wood: grain along y, staves
    float gr = fb(vec3(P.x*40.0, P.y*3.0, P.z*40.0));
    diffuseColor.rgb *= 0.72 + 0.45*gr;
    float stave = abs(fract(atan(P.z,P.x)*2.546)-0.5);
    diffuseColor.rgb *= mix(0.45,1.0,smoothstep(0.0,0.05,stave));
  } else if (pat == 4.0) {                                    // metal: brushed and dented
    diffuseColor.rgb *= 0.85 + 0.25*vn(vec3(q.x*6.0,q.y*90.0,0.0)) - 0.15*smoothstep(0.6,0.8,fb(P*14.0));
    patMask = 1.0;
  } else if (pat == 5.0) {                                    // skin: mottled, darker in the hollows
    diffuseColor.rgb *= 0.9 + 0.2*fb(P*25.0);
  } else if (pat == 6.0) {                                    // cloth: weave and frayed dirt
    float w = sin(q.x*420.0)*sin(q.y*420.0);
    diffuseColor.rgb *= 0.94 + 0.06*w - 0.18*smoothstep(0.55,0.8,fb(P*6.0));
  } else if (pat == 7.0) {                                    // stone: cracks
    float c = abs(fb(P*7.0)-0.5); diffuseColor.rgb *= mix(0.5, 1.05, smoothstep(0.0,0.06,c));
  } else if (pat == 8.0) {                                    // rope / leather wraps
    diffuseColor.rgb *= 0.7 + 0.35*abs(sin((P.y*90.0 + atan(P.z,P.x)*2.0)));
  }
}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
{
  vec3 n = normalize(normal); vec3 v = normalize(vViewPosition);
  float rimF = smoothstep(0.7, 0.86, 1.0 - abs(dot(n, v)));
  gl_FragColor.rgb += uRim * rimF * uRimStr;
  // metal glint: a hard highlight band
  float gl = smoothstep(0.968, 0.982, dot(n, normalize(vec3(-0.35, 0.65, 0.68))));
  gl_FragColor.rgb += patMask * gl * vec3(0.32, 0.36, 0.34);
  // ink hatching in the deepest shade, like the painted art
  float lum = dot(gl_FragColor.rgb, vec3(0.3,0.59,0.11)), base = dot(diffuseColor.rgb, vec3(0.3,0.59,0.11)) + 1e-3;
  float shade = lum / base;
  vec2 sc = gl_FragCoord.xy;
  float hatch = step(0.62, fract((sc.x + sc.y) / 5.0));
  gl_FragColor.rgb *= 1.0 - uHatch * hatch * 0.45 * (1.0 - smoothstep(0.3, 0.42, shade));
  gl_FragColor.rgb += uGlowColor * uGlow * (0.35 + rimF * 1.6);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uFlashColor, uFlash);
  if (any(isnan(gl_FragColor.rgb))) gl_FragColor.rgb = vec3(0.02, 0.03, 0.025); // a sliver with no normal: bloom would smear one bad pixel into a black screen
}`);
  };
  m.customProgramCacheKey = () => 'hb25-sculpt' + (opts.emissive ? 'e' : '') + (opts.bones ? 'f' : '');
  return m;
}

// ---------- outline ----------
export const INK = new THREE.Color(0x050806); // the outline colour every body shares
const OUT = new Map();
export function outlineMat(thick = 0.012, color = 0x050806) {
  const key = thick + ':' + color;
  if (OUT.has(key)) return OUT.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uC: { value: new THREE.Color(color) }, uT: { value: thick } }]),
    vertexShader: `#include <fog_pars_vertex>
      uniform float uT;
      void main(){ vec4 mvPosition = modelViewMatrix*vec4(position,1.0); vec3 n = normalize(normalMatrix*normal);
        mvPosition.xyz += n * uT * (1.0 + -mvPosition.z*0.035); gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `#include <fog_pars_fragment>
      uniform vec3 uC; void main(){ gl_FragColor = vec4(uC,1.0);
      #include <fog_fragment>
      }`,
    side: THREE.BackSide, fog: true,
  });
  OUT.set(key, m);
  return m;
}

const SHARED = { mat: null };
export function partMesh(geo, { thick = 0.016, mat } = {}) {
  const m = new THREE.Mesh(geo, mat || (SHARED.mat ||= sculptMat()));
  m.castShadow = true; m.receiveShadow = true;
  if (thick > 0) { const o = new THREE.Mesh(geo, outlineMat(thick)); o.raycast = () => {}; m.add(o); }
  return m;
}
