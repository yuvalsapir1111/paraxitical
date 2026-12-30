// PARAXITICAL — the gifts' looks, made ready ahead of time, so that the first cast of each doesn't hold the game up: the shader
// programs (js/engine/warm.js asks for them), and then, one thing at a time, the painted pictures and the shapes.
// A new material or a new `lazy` shape in this folder? Add it to the `parts` at the end of its file.
import * as THREE from 'three';
import { R } from '../render.js';
import { GFX } from '../gfx.js';
import { TX, lit, upGeo, ghost, hoopGeo, shardGeo, flameQuad } from './kit.js';
import { grunge } from '../textures.js';
import { parts as ground } from './ground.js';
import { parts as rend } from './rend.js';
import { parts as vortex } from './vortex.js';
import { parts as leech } from './leech.js';
import { parts as sever } from './sever.js';
import { parts as smite } from './smite.js';
import { parts as boil } from './boil.js';
import { parts as blink } from './blink.js';

const ALL = [ground, rend, vortex, leech, sever, smite, boil, blink], one = (m) => new THREE.Mesh(upGeo, m);
export function spellSamples(low = GFX.low) {
  const many = (m, tint) => { const i = new THREE.InstancedMesh(upGeo, m, 1); if (tint) i.setColorAt(0, new THREE.Color()); return i; };
  return [one(lit(grunge())), flameQuad('green', 0), ...ALL.flatMap(p => p.mats(low)).map(one), many(ghost()), many(new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, fog: false }), true),
    many(new THREE.MeshStandardMaterial({ vertexColors: true })), one(new THREE.MeshStandardMaterial({ vertexColors: true }))];
}
let begun = false;
export async function readySpells() {
  if (begun) return; begun = true;
  const pictures = Object.values(TX).map(f => () => [f()].flat().forEach(t => R.renderer.initTexture(t)));
  for (const f of [...pictures, hoopGeo, shardGeo, ...ALL.flatMap(p => p.geos)]) { f(); await new Promise(r => setTimeout(r, 60)); }
}
