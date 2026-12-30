// The viewer of the playtest films. The password stays in this tab only and goes in a header, never in the address.
import { mend } from './mend.js';
const $ = (id) => document.getElementById(id), KEY = 'playtest-key', SEEN = 'playtest-seen', AT_ONCE = 3, PACK = 8;
const ask = (q, method = 'GET') => fetch('/api/watch?' + q, { method, headers: { 'x-playtest-key': encodeURIComponent(sessionStorage.getItem(KEY) || '') } });
const seen = new Set(JSON.parse(localStorage.getItem(SEEN) || '[]'));
const long = (s) => (s === undefined ? 'נקטע באמצע' : s < 60 ? `${s} שניות` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} דקות`);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

$('door').addEventListener('submit', (e) => { e.preventDefault(); sessionStorage.setItem(KEY, $('key').value); list(); });

async function list() {
  $('door').hidden = !!sessionStorage.getItem(KEY); if (!$('door').hidden) return;
  $('note').textContent = 'טוען…';
  const r = await ask('op=list').catch(() => null);
  if (!r?.ok) {
    if (r?.status === 401) { sessionStorage.removeItem(KEY); $('door').hidden = false; }
    $('note').textContent = r?.status === 401 ? 'הסיסמה לא נכונה. נסו שוב.' : r?.status === 503 ? 'עוד לא הוגדרה סיסמה לאתר.' : 'לא הצלחתי לטעון את הסרטונים. רעננו את הדף.';
    return;
  }
  const films = await r.json();
  $('note').textContent = films.length ? (films.length === 1 ? 'סרטון אחד' : `${films.length} סרטונים, החדש ראשון`) : 'עוד אין סרטונים. כשמישהו ישחק ויסכים להקלטה, הסרטון יופיע כאן.';
  $('films').replaceChildren(...films.map(row));
}

function row(f) {
  const li = el('li', seen.has(f.id) ? 'seen' : ''), line = el('div', 'row'), when = el('div', 'when'), play = el('button', 'go', 'צפייה'), save = el('button', '', 'הורדה'), del = el('button', 'del', 'מחיקה');
  const who = el('b', '', f.name || 'בלי שם'); who.dir = 'auto';
  when.append(who, el('span', '', new Date(f.began).toLocaleString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · '), el('span', '', long(f.secs)));
  line.append(when, play, save, del); li.append(line);
  let film = null;
  const pack = async (i) => { // a line that breaks for a moment is tried again, twice
    for (let n = 1; ; n++) {
      try { const r = await ask(`op=film&id=${f.id}&n=${i * PACK}`); if (!r.ok) throw new Error(r.status); return { count: +r.headers.get('x-pieces'), data: await r.arrayBuffer() }; } catch (e) { if (n > 2) throw e; await new Promise(go => setTimeout(go, 1500 * n)); }
    }
  };
  const get = async () => { // the whole film, a few packs at a time
    if (film) return film;
    const parts = []; let next = 0, over = false; play.disabled = save.disabled = true;
    const guess = Math.max(1, Math.ceil((f.secs || 60) / 5 / PACK));
    try {
      await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        while (!over) {
          const i = next++, r = await pack(i);
          if (r.count < PACK) over = true;
          parts[i] = r.data; play.textContent = `טוען ${Math.min(99, Math.round(parts.filter(Boolean).length / guess * 100))}%`;
        }
      }));
      const raw = new Blob(parts, { type: 'video/webm' }); if (!raw.size) throw new Error('empty');
      if (raw.size < f.bytes) throw new Error('short'); // something was lost on the way
      parts.length = 0; film = mend(new Uint8Array(await raw.arrayBuffer())) || raw;
      return film;
    } catch (e) { when.lastChild.textContent = e.message === 'empty' ? 'אין כאן סרטון: השחקן יצא מיד' : 'הטעינה נכשלה. נסו שוב.'; return null; }
    finally { play.disabled = save.disabled = false; play.textContent = 'צפייה'; }
  };
  play.addEventListener('click', async () => {
    if (li.querySelector('video')) return li.querySelector('video').play();
    const b = await get(); if (!b) return;
    const v = el('video'); v.controls = v.playsInline = true;
    v.addEventListener('error', () => { v.remove(); when.lastChild.textContent = `הדפדפן הזה לא הצליח לנגן את הסרטון (${v.error?.code || 0}). אפשר להוריד אותו, או לפתוח את הדף ב־Chrome או Edge במחשב`; });
    v.src = URL.createObjectURL(b); li.append(v);
    // (only a film that could not be put in order) it does not know its own length: going to its far end once teaches the player, and then it can be searched
    v.addEventListener('loadedmetadata', () => { if (v.duration === Infinity) { v.addEventListener('seeked', () => { v.currentTime = 0; v.play().catch(() => {}); }, { once: true }); v.currentTime = 1e7; } else v.play().catch(() => {}); }, { once: true });
    seen.add(f.id); localStorage.setItem(SEEN, JSON.stringify([...seen])); li.className = 'seen';
  });
  save.addEventListener('click', async () => { const b = await get(); if (!b) return; const a = el('a'); a.href = URL.createObjectURL(b); a.download = `paraxitical-${(f.name || '').replace(/[^\p{L}\p{N}]+/gu, '-')}-${new Date(f.began).toISOString().slice(0, 16).replace(/[T:]/g, '-')}.webm`; a.click(); });
  del.addEventListener('click', async () => {
    if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'למחוק לתמיד?'; setTimeout(() => { delete del.dataset.sure; del.textContent = 'מחיקה'; }, 4000); return; }
    del.disabled = true; const r = await ask(`op=film&id=${f.id}`, 'DELETE').catch(() => null);
    if (r?.ok) li.remove(); else { del.disabled = false; when.lastChild.textContent = 'המחיקה נכשלה. נסו שוב.'; }
  });
  return li;
}
list();
