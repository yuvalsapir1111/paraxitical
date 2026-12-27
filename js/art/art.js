// PARAXITICAL — optional painted art. Drop images in assets/ and list them in assets/manifest.json:
// { "bg_oruth": "assets/bg/oruth.png", "town": "assets/bg/town.png", "portrait_guard": "assets/portraits/guard.png", ... }
// Anything missing falls back to the procedural look.
import { LOOK25 } from '../sculpt/flag.js';
export const ART = {
  map: {},
  async load() {
    try {
      const r = await fetch('assets/manifest.json', { cache: 'no-store' });
      if (r.ok) this.map = await r.json();
      if (!LOOK25) for (const k in this.map) if (k.startsWith('boss_')) this.map[k] = this.map[k].replace('3d.webp', '.webp'); // the classic look keeps the paintings of its own great ones
    } catch (e) { /* no painted art yet */ }
    // the town painting's clickable places (assets/town/*-layout.json, docs/town-art-spec.md)
    try {
      if (this.map.town_layout) { const r = await fetch(this.map.town_layout, { cache: 'no-store' }); if (r.ok) this.townLayout = await r.json(); }
    } catch (e) { /* the built-in layout is used */ }
  },
  townLayout: null,
  get(key) { return this.map[key] || null; },
  has(key) { return !!this.map[key]; },
};
