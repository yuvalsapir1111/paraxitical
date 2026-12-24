// PARAXITICAL, The Cursed Reliquary: the film. Bloom on what glows (candles, eyes, the worm's green), then the grade of a
// forty-year-old print: a soft shoulder, warm lights and cold lifted shadows, slightly faded colour, grain, a light vignette.
// The grade works in display space: it converts each colour it reads itself, which saves a separate full-screen pass.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SAFE_GLSL } from './look.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function makeComposer(renderer, scene, camera) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType }); // one sample a pixel: the grade smooths the edges
  const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(renderer.getPixelRatio());
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.55, 1.0);
  // one invalid pixel (NaN) anywhere in the scene would be blurred over half the screen as black: keep it out of the bloom
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader
    .replace('void main()', SAFE_GLSL + '\nvoid main()').replace(/(vec4 texel = texture2D\( tDiffuse, vUv \);)/, '$1 texel = vec4(safeCol(texel.rgb), 1.0);');
  // The glow used to be laid over the whole picture in a pass of its own, on every one of its samples: now it stays small
  // and the grade adds it while it reads the picture. The sum is the same.
  for (const t of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) t.depthBuffer = false;
  bloom.render = (gl, _, picture) => {
    const quad = bloom.fsQuad, H = bloom.renderTargetsHorizontal, V = bloom.renderTargetsVertical;
    const draw = (material, to) => { quad.material = material; gl.setRenderTarget(to); quad.render(gl); };
    bloom.highPassUniforms.tDiffuse.value = picture.texture; bloom.highPassUniforms.luminosityThreshold.value = bloom.threshold;
    draw(bloom.materialHighPassFilter, bloom.renderTargetBright);
    let from = bloom.renderTargetBright;
    bloom.separableBlurMaterials.forEach((m, i) => {
      m.uniforms.colorTexture.value = from.texture; m.uniforms.direction.value = UnrealBloomPass.BlurDirectionX; draw(m, H[i]);
      m.uniforms.colorTexture.value = H[i].texture; m.uniforms.direction.value = UnrealBloomPass.BlurDirectionY; draw(m, V[i]);
      from = V[i];
    });
    bloom.compositeMaterial.uniforms.bloomStrength.value = bloom.strength; bloom.compositeMaterial.uniforms.bloomRadius.value = bloom.radius;
    draw(bloom.compositeMaterial, H[0]);
  };
  comp.addPass(bloom);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tGlow: { value: null }, uPx: { value: new THREE.Vector2() }, uTime: { value: 0 }, uImpact: { value: 0 }, uHurt: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    // uImpact (a big blow: colour fringes split outward from the middle and the frame flares for a moment) and
    // uHurt (the body near death: colour drains and the edges darken red) were added in the December 22 polish
    fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tGlow; uniform vec2 uPx; uniform float uTime; uniform float uImpact; uniform float uHurt; varying vec2 vUv; ${SAFE_GLSL}
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      vec3 film(vec3 x){ x *= 1.34; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); } // bright things roll off like film
      vec3 raw(vec2 p){ return safeCol(texture2D(tDiffuse, p).rgb); }
      float lum(vec3 c){ float l = dot(c, vec3(0.3,0.59,0.11)); return sqrt(l / (1.0 + l)); }
      // Smooth edges (FXAA): where neighbours differ, blend along the edge. Only edges pay for it; two samples for every
      // pixel of the picture took a third of the whole frame on a laptop.
      vec3 edge(vec2 p){
        vec3 m = raw(p); float c = lum(m), a = lum(raw(p + uPx * vec2(-1.0, 1.0))), b = lum(raw(p + uPx)), d = lum(raw(p - uPx)), e = lum(raw(p + uPx * vec2(1.0, -1.0)));
        float lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
        if (hi - lo < max(0.03, hi * 0.125)) return m;
        vec2 v = vec2(d + e - a - b, a + d - b - e);
        v = clamp(v / (min(abs(v.x), abs(v.y)) + max((a + b + d + e) * 0.03125, 0.0078)), -8.0, 8.0) * uPx;
        vec3 n = 0.5 * (raw(p - v * 0.16667) + raw(p + v * 0.16667)), f = n * 0.5 + 0.25 * (raw(p - v * 0.5) + raw(p + v * 0.5));
        float l = lum(f); return l < lo || l > hi ? n : f;
      }
      vec3 px(vec2 p){ return sRGBTransferOETF(vec4(film(edge(p) + texture2D(tGlow, p).rgb), 1.0)).rgb; } // light -> display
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
  grade.uniforms.tGlow.value = bloom.renderTargetsHorizontal[0].texture; // (the pass copies its uniforms, and a picture cannot be copied)
  grade.setSize = (w, h) => grade.uniforms.uPx.value.set(1 / w, 1 / h);
  comp.addPass(grade);
  comp.grade = grade;
  return comp;
}
