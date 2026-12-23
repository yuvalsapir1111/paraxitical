// PARAXITICAL, The Cursed Reliquary: the film. Bloom on what glows (candles, eyes, the worm's green), then the grade of a
// forty-year-old print: a soft shoulder, warm lights and cold lifted shadows, slightly faded colour, grain, a light vignette.
// The grade works in display space: it converts each colour it reads itself, which saves a separate full-screen pass.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GFX } from '../engine/gfx.js';
import { SAFE_GLSL } from './look.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function makeComposer(renderer, scene, camera) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: GFX.res < 1 ? 0 : 2 }); // smooth edges; given up first when a laptop struggles
  const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(renderer.getPixelRatio());
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.55, 1.0);
  // one invalid pixel (NaN) anywhere in the scene would be blurred over half the screen as black: keep it out of the bloom
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader
    .replace('void main()', SAFE_GLSL + '\nvoid main()').replace(/(vec4 texel = texture2D\( tDiffuse, vUv \);)/, '$1 texel = vec4(safeCol(texel.rgb), 1.0);');
  comp.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uImpact: { value: 0 }, uHurt: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    // uImpact (a big blow: colour fringes split outward from the middle and the frame flares for a moment) and
    // uHurt (the body near death: colour drains and the edges darken red) were added in the December 22 polish
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uImpact; uniform float uHurt; varying vec2 vUv; ${SAFE_GLSL}
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      vec3 film(vec3 x){ x *= 1.34; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); } // bright things roll off like film
      vec3 px(vec2 p){ return sRGBTransferOETF(vec4(film(safeCol(texture2D(tDiffuse, p).rgb)), 1.0)).rgb; } // light -> display
      void main(){
        vec3 c = px(vUv);
        if (uImpact > 0.001) {
          vec2 d = (vUv - 0.5) * uImpact * 0.014;
          c.r = px(vUv + d).r; c.b = px(vUv - d).b;
          c *= 1.0 + uImpact * 0.12;
        }
        float l = dot(c, vec3(0.3,0.59,0.11));
        float green = smoothstep(0.04, 0.2, c.g - max(c.r, c.b)); // magic keeps its colour, everything else has faded
        c = mix(vec3(l), c, mix(0.86, 1.08, green) - uHurt * 0.45);
        c = mix(c * vec3(0.93, 0.98, 1.1) + vec3(0.012, 0.016, 0.026), c * vec3(1.05, 1.0, 0.9), smoothstep(0.08, 0.6, l)); // cold shadows, warm lights
        c = c * 0.965 + 0.014;
        float vg = pow(length((vUv - 0.5) * vec2(1.05, 1.15)), 2.4);
        c *= 1.0 - (0.42 + uHurt * 0.35) * vg;
        c = mix(c, vec3(0.32, 0.02, 0.02), clamp(uHurt * vg * 0.9, 0.0, 0.35));
        float t = floor(uTime * 18.0) * 0.37, g = h(floor(vUv * vec2(960.0, 540.0)) + t) + h(floor(vUv * vec2(1500.0, 844.0)) - t) - 1.0;
        c += g * 0.028 * (1.0 - l * 0.6);
        c *= 1.0 + (h(vec2(t, 1.0)) - 0.5) * 0.012; // the lamp of the projector
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  comp.addPass(grade);
  comp.grade = grade;
  return comp;
}
