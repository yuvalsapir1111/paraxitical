// PARAXITICAL — prepares the graphics card's programs ahead of time (performance).
// The browser builds a program the first time something needs it, and the whole game waits for it: up to several seconds
// each on a laptop. So one sample of everything the game draws is made here, with the game's own materials, and their
// programs are asked for early, on the browser's other threads:
//   warmFights  what a fight needs. Starts at once, while the models are still downloading; the curtain waits for it.
//   warmRest    the hamlet, the crawl and the portraits, and then the crypt: behind the title.
// A new kind of material? Add a sample of it to the list it belongs to. Only what is really drawn: each one costs a second.
import * as THREE from 'three';
import { R, toon } from './render.js';
import { GFX } from './gfx.js';
import { LOOK25 } from '../sculpt/flag.js';
import { depthMat, casterMat } from '../sculpt/fuse.js';
import { sculptMat } from '../sculpt/look.js';
import { litMat } from '../sculpt/dress25.js';
import { wormMat } from '../battle/actors.js';
import { streakSample } from '../battle/motion.js';
import { shadowSample } from '../battle/blink.js';
import { meat, wet } from './flesh.js';
import { slimeSample } from '../tutorial/wormbody.js';
import { skinSample } from '../tutorial/wormskins.js';
import { tearSample } from '../tutorial/tear.js';
import { beamSample } from '../battle/harvestparts.js';
import { soulSample } from '../battle/gather.js';
import { verminSample } from '../battle/vermin.js';
import { setSamples, eyeSample } from '../world/set25.js';
import { spriteSample } from './fx.js';
import { swarmSamples } from './swarm.js';
import { grunge } from './textures.js';
import { cryptSamples } from '../ui/crypt.js';
import { spellSamples, readySpells } from './spellfx/ready.js';

const plane = new THREE.PlaneGeometry(1, 1), painted = new THREE.PlaneGeometry(1, 1), torn = new THREE.PlaneGeometry(1, 1);
painted.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(16), 4, true)); // the models carry their paint
torn.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3)); // and a part torn off a body has three colours, not four: a program of its own (the first Rend stood still for a second)
const T = { transparent: true, depthWrite: false }, FLAT = { ...T, fog: false, side: THREE.DoubleSide, forceSinglePass: true };
const mesh = (m, g = plane) => new THREE.Mesh(g, m), basic = (o) => mesh(new THREE.MeshBasicMaterial(o)), spr = (o) => new THREE.Sprite(new THREE.SpriteMaterial({ map: grunge(), ...T, ...o }));
const body = () => [mesh(sculptMat({ bones: { value: [] } }), painted), mesh(wormMat(0xffffff, 0xffffff))];

const KEEP = []; // a program lives as long as a material that uses it
// ask for the programs of these things, as they will be drawn: under which lights and fog, and into which picture
async function build(things, scene, target) {
  const was = R.renderer.getRenderTarget(), root = new THREE.Group();
  root.children = things; // (not add: some of them already stand in the world)
  KEEP.push(...things);
  R.renderer.setRenderTarget(target);
  let p; try { p = R.renderer.compileAsync(root, R.camera, scene); } finally { R.renderer.setRenderTarget(was); }
  await p;
}
// the game's lights: the candle (with its shadows), the moon, the fog all round and the light of a spell
function lights(fog, low = GFX.low) {
  const s = new THREE.Scene(); s.fog = fog ? R.scene.fog : null;
  const key = new THREE.DirectionalLight(); key.castShadow = !low;
  s.add(new THREE.HemisphereLight(), key, new THREE.DirectionalLight(), new THREE.PointLight());
  return s;
}
// the very first frame draws its shadows before three.js has counted the lights: programs of their own, half a second of them
function firstShadows() { const s = new THREE.Scene(), l = new THREE.Light(); l.castShadow = true; s.add(l); return s; }
const shadow = () => mesh(depthMat({ value: [] }), painted);
const plainShadow = () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.BackSide });
const herdShadow = () => [new THREE.InstancedMesh(plane, plainShadow(), 1), mesh(plainShadow())]; // what Ground raises: a herd, and one alone
const picture = () => R.composer?.readBuffer ?? null; // (the one of the two that is drawn into: the other never takes up any memory)

// the effects that stay for good, as they stand before the first fight. Not what a spell has just put there: that is thrown away in a
// moment, and three.js never finishes waiting for the program of a material that is gone
let stay; const lasting = () => (stay ||= R.fx.children.slice());
const fight = () => [...setSamples(painted, grunge()), ...body(), mesh(sculptMat(), painted), mesh(sculptMat(), torn), mesh(toon(0xffffff)), mesh(new THREE.MeshStandardMaterial()), ...swarmSamples(), spriteSample(), ...(LOOK25 ? [meat(), streakSample(), shadowSample(painted), soulSample(), verminSample(), mesh(litMat(), painted)] : []), ...lasting(),
  mesh(casterMat()), basic({}), basic({ ...T }), basic({ map: grunge(), ...T }), basic({ map: grunge(), ...T, fog: false }), basic(FLAT)];
let fights = null;
export function warmFights() {
  return (fights ||= (async () => {
    if (!GFX.low && R.makeComposer) await R.makeComposer();
    const all = [build(fight(), lights(true), picture())];
    if (!GFX.low) all.push(build([shadow(), ...herdShadow()], lights(false), picture()), build([shadow(), mesh(plainShadow())], firstShadows(), picture()));
    if (R.composer) { // the film: bloom and the grade; the grade is the one that draws on the screen itself
      const [, bloom, grade] = R.composer.passes, S = new THREE.Scene();
      all.push(build([bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial].map(m => mesh(m)), S, picture()), build([mesh(grade.material)], S, null));
    }
    await Promise.all(all);
  })());
}
// the scene that is up now, before its first frame is drawn (the loading screen keeps moving meanwhile)
export async function readyScene(ms = 6000) {
  await Promise.race([warmFights(), new Promise(r => setTimeout(r, ms))]); // never holds the game up for longer than that
}

// the crypt has three lamps more than any other place (js/ui/crypt.js), and with other lights every program is another one
function warmCrypt() {
  const s = lights(true); for (let i = 0; i < 3; i++) s.add(new THREE.SpotLight());
  return build([...setSamples(painted, grunge()), ...body(), mesh(sculptMat(), painted), mesh(litMat(), painted), mesh(new THREE.MeshStandardMaterial()), slimeSample(), skinSample(), mesh(wet(0.3), painted), meat(), soulSample(), spriteSample(),
    ...cryptSamples(), spr({}), spr({ fog: false }), basic({}), basic({ ...T }), basic({ map: grunge(), ...T }), basic(FLAT), new THREE.Points(plane, new THREE.PointsMaterial(T)), ...lasting()], s, picture());
}

export async function warmRest(portrait) {
  if (!LOOK25) return;
  await fights;
  const gifts = build(spellSamples(), lights(true), picture()).then(readySpells); // the looks of the gifts: the fight behind the title casts them soon
  const room = portrait();
  await build([eyeSample(), slimeSample(), skinSample(), tearSample(), beamSample(), basic({ map: grunge(), ...FLAT, fog: true }), new THREE.Points(plane, new THREE.PointsMaterial(T)), spr({}), spr({ fog: false })], lights(true), picture());
  await build([...body(), basic({}), spr({ fog: false })], room.scene, room.target);
  await gifts; await warmCrypt();
  warmRest.done = true;
}

// Low graphics draw straight to the screen and without shadows: another set of programs. Auto asks for them before it
// switches over, or a slow computer would stand still for seconds in the middle of the fight that was too much for it.
export async function warmLow() {
  if (LOOK25) await Promise.race([Promise.all([build([...fight(), ...spellSamples(true)], lights(true, true), null), build([eyeSample(), beamSample()], lights(true, true), null)]), new Promise(r => setTimeout(r, 15000))]);
}
