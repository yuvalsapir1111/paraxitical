// The viewer of the playtest films. The password stays in this tab only and goes in a header, never in the address.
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
  const get = async () => { // the whole film, a few packs at a time
    if (film) return film;
    const parts = []; let next = 0, over = false; play.disabled = save.disabled = true;
    const guess = Math.max(1, Math.ceil((f.secs || 60) / 5 / PACK));
    try {
      await Promise.all(Array.from({ length: AT_ONCE }, async () => {
        while (!over) {
          const i = next++, r = await ask(`op=film&id=${f.id}&n=${i * PACK}`); if (!r.ok) throw new Error(r.status);
          if (+r.headers.get('x-pieces') < PACK) over = true;
          parts[i] = await r.arrayBuffer(); play.textContent = `טוען ${Math.min(99, Math.round(parts.filter(Boolean).length / guess * 100))}%`;
        }
      }));
      film = new Blob(parts, { type: 'video/webm' }); if (!film.size) { film = null; throw new Error('empty'); }
      return film;
    } catch (e) { when.lastChild.textContent = e.message === 'empty' ? 'אין כאן סרטון: השחקן יצא מיד' : 'הטעינה נכשלה. נסו שוב.'; return null; }
    finally { play.disabled = save.disabled = false; play.textContent = 'צפייה'; }
  };
  play.addEventListener('click', async () => {
    if (li.querySelector('video')) return li.querySelector('video').play();
    const b = await get(); if (!b) return;
    const v = el('video'); v.controls = true;
    v.addEventListener('error', () => { v.remove(); when.lastChild.textContent = 'הסרטון הזה פגום ואי אפשר לנגן אותו'; });
    v.src = URL.createObjectURL(b); li.append(v);
    // a film recorded in pieces does not know its own length: going to its far end once teaches the player, and then it can be searched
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
