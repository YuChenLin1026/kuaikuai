/* 存資料。
   每一筆花費是一份小文件，放在只有本人看得到的資料夾裡，手機和電腦開同一個網址就會同步。
   新增、修改先寫進這台裝置並排隊，雲端收到了才劃掉；斷線也能記，連上線自動補送。
   用別人給的連結打開的人不能存到雲端，就只存在他自己這台裝置；哪天能存了，會把排隊的全部補上去。
   獨立版（裝在手機上的 App，有 solo.js）沒有雲端，只存在這台裝置，也就不用排隊。 */
const Store = (() => {
  const KEY = 'kuaikuai.v1', solo = !!window.Solo;
  const disk = {
    read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
    write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } },
  };

  let entries = new Map(), prefs = {}, queue = {}, uid = null;
  let col = null, pcol = null, mode = 'starting', note = '', timer = 0, flushing = false, retry = 0, diskOk = true, offs = [];
  let may = null;      // 這個人能不能存到雲端：true、false；null 是平台沒說，被拒絕了才知道
  const seen = { entries: false, prefs: false };
  const subs = new Set();
  let soon = 0;
  const emit = () => { if (!soon) soon = setTimeout(() => { soon = 0; subs.forEach(f => f()); }, 0); };

  /* 任何來源的資料都先檢查過再用 */
  function clean(id, d) {
    if (!d || typeof d !== 'object' || !Money.isDate(d.date)) return null;
    const amount = Number(d.amount); if (!Number.isFinite(amount) || amount < 0) return null;
    const c = d.calc && typeof d.calc === 'object' ? { sub: +d.calc.sub || 0, tax: +d.calc.tax || 0, tip: +d.calc.tip || 0, split: Math.max(1, +d.calc.split || 1) } : null;
    return { id, amount: Money.cents(amount), cat: Art.CATS[d.cat] ? d.cat : 'misc', date: d.date, at: Number(d.at) || 0, note: String(d.note || '').slice(0, 60), calc: c, zero: d.zero === true, meal: d.cat === 'food' && ['breakfast', 'lunch', 'dinner'].includes(d.meal) ? d.meal : '', pics: Array.isArray(d.pics) ? d.pics.filter(p => /^[a-z0-9]{12,24}$/.test(p)).slice(0, 6) : [] };
  }
  const body = e => { const o = { amount: e.amount, cat: e.cat, date: e.date, at: e.at, note: e.note || '' }; if (e.calc) o.calc = e.calc; if (e.zero) o.zero = true; if (e.meal) o.meal = e.meal; if (e.pics.length) o.pics = e.pics; return o; };

  function save() { diskOk = disk.write({ uid, entries: [...entries.values()].map(e => [e.id, body(e)]), prefs, queue }); }
  function load() {
    const c = disk.read(); uid = c.uid || null; queue = c.queue && typeof c.queue === 'object' ? c.queue : {}; prefs = c.prefs && typeof c.prefs === 'object' ? c.prefs : {};
    entries = new Map((Array.isArray(c.entries) ? c.entries : []).map(([id, d]) => [id, clean(id, d)]).filter(x => x[1]));
  }

  /* 還沒送出去的修改，永遠蓋在雲端資料上面 */
  function overlay(map) {
    for (const k in queue) if (k.startsWith('e/')) { const id = k.slice(2), v = queue[k].v; if (v === null) map.delete(id); else { const e = clean(id, v); if (e) map.set(id, e); } }
    return map;
  }

  const later = (k, v) => { if (!solo) queue[k] = { v, n: Date.now() + Math.random() }; };
  function put(k, v) { later(k, v); save(); emit(); flush(); }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function set(e) { const id = e.id || newId(), c = clean(id, e); if (!c) return null; entries.set(id, c); put('e/' + id, body(c)); return c; }
  function remove(id) { const e = entries.get(id); if (!e) return null; entries.delete(id); put('e/' + id, null); return e; }
  function setPref(k, v) { prefs = { ...prefs, [k]: v }; put('p/' + k, { v }); }

  /* 備份：整份拿出去；放回來只補缺的，已經有的不動。傳回補了哪幾筆，不是備份檔就是 null */
  const PREFS = ['budget', 'rates', 'rates_jpy', 'rates_krw', 'rate', 'twd', 'home', 'zone', 'hats', 'hat', 'lang'];
  const dump = () => ({ app: 'kuaikuai', v: 1, entries: [...entries.values()].map(e => [e.id, body(e)]), prefs });
  function merge(d) {
    if (d?.app !== 'kuaikuai' || !Array.isArray(d.entries)) return null;
    const got = [];
    for (const x of d.entries) { const id = Array.isArray(x) && /^[\w-]{1,64}$/.test(x[0]) ? String(x[0]) : null, e = id && !entries.has(id) && clean(id, x[1]); if (e) { entries.set(id, e); later('e/' + id, body(e)); got.push(id); } }
    for (const k of PREFS) if (d.prefs && Object.hasOwn(d.prefs, k) && !(k in prefs)) { prefs = { ...prefs, [k]: d.prefs[k] }; later('p/' + k, { v: d.prefs[k] }); }
    save(); emit(); flush(); return got;
  }

  const wait = ms => new Promise(r => setTimeout(r, ms));
  function local() { mode = 'device'; note = ''; col = pcol = null; clearTimeout(timer); clearTimeout(retry); offs.forEach(f => f()); offs = []; seen.entries = seen.prefs = true; emit(); }
  async function send(k) {
    const item = queue[k]; if (!item) return true;
    const ref = (k[0] === 'e' ? col : pcol).doc(k.slice(2));
    for (let i = 0; i < 2; i++) {
      try {
        if (item.v === null) await ref.delete(); else await ref.set(item.v);
        if (queue[k] === item) delete queue[k];
        return true;
      } catch (err) {
        const code = err?.code;
        if (code === 'quota_exceeded') { note = 'full'; return false; }
        if (code === 'invalid_argument' || code === 'transform_error') { if (may === true) note = 'refused'; else local(); return false; }
        if (code === 'revoked' || code === 'not_granted' || code === 'capability_disabled' || code === 'capability_removed') { note = 'lost'; return false; }
        if (i === 0) await wait(500 + Math.random() * 700); else { note = 'late'; return false; }
      }
    }
  }
  async function flush() {
    if (!col || flushing) return;
    flushing = true; clearTimeout(retry); emit();
    let ok = true;
    try {
      while (ok) {
        const keys = Object.keys(queue).slice(0, 4); if (!keys.length) break;
        ok = (await Promise.all(keys.map(send))).every(Boolean); save();
      }
    } finally { flushing = false; }
    if (ok) { if (note !== 'stale') note = ''; }
    else if (note === 'late') retry = setTimeout(flush, 15000);
    emit();
  }

  function listen() {
    const slow = () => { clearTimeout(timer); timer = setTimeout(() => { note = 'stale'; emit(); }, 10000); };
    const fresh = which => { seen[which] = true; if (seen.entries && seen.prefs) { clearTimeout(timer); if (note === 'stale') note = ''; } };
    const dead = err => { clearTimeout(timer); note = err?.code === 'revoked' ? 'lost' : 'stale'; emit(); };
    slow();
    offs.push(col.onSnapshot(s => {
      const map = new Map(s.docs.map(d => [d.id, clean(d.id, d.data())]).filter(x => x[1]));
      if (s.metadata.fromCache) { for (const [id, e] of entries) if (!map.has(id)) map.set(id, e); } else fresh('entries');
      entries = overlay(map); save(); emit();
    }, dead));
    offs.push(pcol.onSnapshot(s => {
      const p = {}; s.docs.forEach(d => { p[d.id] = d.data()?.v; });
      if (!s.metadata.fromCache) fresh('prefs');
      prefs = s.metadata.fromCache ? { ...prefs, ...p } : p;
      for (const k in queue) if (k.startsWith('p/')) prefs[k.slice(2)] = queue[k].v?.v;
      prefs = { ...prefs }; save(); emit();
    }, dead));
  }

  async function start() {
    load(); emit();
    addEventListener('online', () => flush());
    addEventListener('storage', e => { if (e.key === KEY && mode === 'device') { load(); emit(); } });
    let db = null, id = null;
    try { if (window.claude?.use) { const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]); db = d; if (d && u) [id, may] = await Promise.all([u.id(), u.can?.('data.write') ?? null]); } } catch { }
    if (!db || !id) return local();
    /* 這台裝置上次是別人登入的：那些資料不是現在這個人的，不帶過來 */
    if (uid && uid !== id) { entries = new Map(); prefs = {}; queue = {}; }
    uid = id; save(); if (may === false) return local();
    mode = 'cloud';
    col = db.collection(`data/users/${id}/lists/entries`); pcol = db.collection(`data/users/${id}/lists/prefs`);
    listen(); flush(); emit();
  }

  return {
    start, set, remove, setPref, flush, dump, merge,
    all: () => [...entries.values()], get: id => entries.get(id), pref: (k, d) => prefs[k] ?? d, prefs: () => prefs,
    on(f) { subs.add(f); return () => subs.delete(f); },
    /* ready：雲端已經確認過，或只有這台裝置 */
    get state() { return { mode, note, ready: seen.entries && seen.prefs, pending: Object.keys(queue).length, saving: flushing, diskOk }; },
  };
})();
