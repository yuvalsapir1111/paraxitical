// js/lib/three.js = three.js 0.170 and the few add-ons the game uses, in one minified file: one download from the
// game's own address instead of twelve from a CDN. To rebuild (needs npm install three@0.170.0 esbuild):
//   npx esbuild tools/vendor/three-entry.js --bundle --minify --format=esm --outfile=js/lib/three.js
export * from 'three';
export { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
export { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
export { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
export { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
