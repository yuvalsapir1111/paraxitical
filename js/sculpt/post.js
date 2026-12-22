// PARAXITICAL 2.5D — post-processing for the sculpted look: bloom on glows (eyes, fire, the worm's green),
// then a grade that pulls the colours toward the painted art (less colour, teal shadows, contrast,
// vignette, film grain). The grade works in display space: it converts each colour it reads itself, which saves the
// separate full-screen OutputPass that used to run before it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function makeComposer(renderer, scene, camera) {
  const comp = new EffectComposer(renderer);
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.45, 0.45, 0.88);
  // one invalid pixel (NaN) anywhere in the scene would be blurred over half the screen as black: keep it out of the bloom
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader
    .replace(/(vec4 texel = texture2D\( tDiffuse, vUv \);)/, '$1 if (any(isnan(texel))) texel = vec4(0.0);');
  comp.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uImpact: { value: 0 }, uHurt: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    // uImpact (a big blow: colour fringes split outward from the middle and the frame flares for a moment) and
    // uHurt (the body near death: colour drains and the edges darken red) were added in the December 22 polish
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uImpact; uniform float uHurt; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      vec3 px(vec2 p){ return clamp(sRGBTransferOETF(vec4(texture2D(tDiffuse, p).rgb, 1.0)).rgb, 0.0, 1.0e4); } // linear light -> display
      void main(){
        vec3 c = px(vUv);
        if (uImpact > 0.001) {
          vec2 d = (vUv - 0.5) * uImpact * 0.014;
          c.r = px(vUv + d).r; c.b = px(vUv - d).b;
          c *= 1.0 + uImpact * 0.12;
        }
        float l = dot(c, vec3(0.3,0.59,0.11));
        c = mix(vec3(l), c, 0.85 - uHurt * 0.45);
        c = mix(c * vec3(0.84, 1.0, 0.96), c, smoothstep(0.1, 0.55, l));
        c = (c - 0.45) * 1.08 + 0.45;
        float vg = pow(length((vUv - 0.5) * vec2(1.1, 1.3)), 2.2);
        c *= 1.0 - (0.32 + uHurt * 0.35) * vg;
        c = mix(c, vec3(0.32, 0.02, 0.02), clamp(uHurt * vg * 0.9, 0.0, 0.35));
        c += (h(vUv * 900.0 + uTime) - 0.5) * 0.03;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  comp.addPass(grade);
  comp.grade = grade;
  return comp;
}
