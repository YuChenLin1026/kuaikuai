/* 拍吃的：照片只存在這台裝置裡（IndexedDB），不會傳出去。
   每張存兩份：full 放大看，thumb 是牆上和月曆裡的小張。紀錄裡只放照片的編號，編號開頭是拍的時間。 */
window.Pics = (() => {
  if (!window.indexedDB) return null;
  const NAME = 'kuaikuai-pics', BIG = 1280, SMALL = 480, ID = /^[a-z0-9]{12,24}$/, OLD = 2 * 864e5;
  const fail = code => Object.assign(Error(code), { code });
  let db = null;

  function connect() {
    return db ||= new Promise((ok, no) => {
      const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore('full'); r.result.createObjectStore('thumb'); };
      r.onsuccess = () => { const d = r.result; d.onclose = d.onversionchange = () => { d.close(); db = null; }; ok(d); }; r.onerror = r.onblocked = () => no(r.error || fail('other'));
    }).catch(e => { db = null; throw e; });
  }
  /* App 在背景放久了，iPhone 會把連線切掉：重連一次再試 */
  async function run(mode, f) {
    for (let i = 0; ; i++) {
      try { const d = await connect(); return await new Promise((ok, no) => { const t = d.transaction(['full', 'thumb'], mode), r = f(n => t.objectStore(n)); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error || fail('other')); }); }
      catch (e) { if (e?.name === 'QuotaExceededError') throw fail('full'); if (i) throw e; db?.then(d => d.close(), () => { }); db = null; }
    }
  }

  /* 縮小再存。手機照片有方向的記號，用 <img> 畫瀏覽器會自己轉正 */
  async function shrink(file) {
    const url = URL.createObjectURL(file), img = new Image();
    try {
      await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(fail('image_rejected')); img.src = url; }); if (!img.naturalWidth) throw fail('image_rejected');
      const draw = (from, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height); return c; };
      const out = async (c, q) => { const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (!b) throw fail('image_rejected'); return b.arrayBuffer(); };
      const big = draw(img, img.naturalWidth, img.naturalHeight, BIG), little = draw(big, big.width, big.height, SMALL), r = { full: await out(big, .8), thumb: await out(little, .78) }; big.width = little.width = 0; return r;
    } finally { URL.revokeObjectURL(url); }
  }
  const write = (id, r) => run('readwrite', s => { s('full').put(r.full, id); s('thumb').put(r.thumb, id); });
  async function add(file) { const r = await shrink(file), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 9).padEnd(7, '0'); await write(id, r); return id; }

  /* 小張的網址留著重複用；大張的看完就放掉 */
  const urls = new Map();
  function url(id, big) {
    const k = (big ? 'f' : 't') + id; let u = urls.get(k); if (u) return u.p;
    u = { now: null }; urls.set(k, u);
    return u.p = run('readonly', s => s(big ? 'full' : 'thumb').get(id)).then(b => { if (!b) { urls.delete(k); return null; } return u.now = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); }, () => { urls.delete(k); return null; });
  }
  const now = id => urls.get('t' + id)?.now || null;
  function drop(id) { const u = urls.get('f' + id); if (!u) return; urls.delete('f' + id); u.p.then(x => x && URL.revokeObjectURL(x)); }

  /* 沒有任何一筆在用、又放了兩天以上的才清掉（刪掉的帳兩天內反悔，照片都還在） */
  async function prune(keep) {
    const ids = (await run('readonly', s => s('thumb').getAllKeys())).filter(id => !keep.has(id) && Date.now() - parseInt(id.slice(0, 8), 36) > OLD);
    if (ids.length) await run('readwrite', s => { for (const id of ids) { s('full').delete(id); s('thumb').delete(id); } }); return ids.length;
  }

  /* 備份用：一張照片變成一行字，放回來的時候再變回照片 */
  const text = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(new Blob([b])); });
  const bytes = t => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  async function pack(id) {
    const full = await run('readonly', s => s('full').get(id)), thumb = full && await run('readonly', s => s('thumb').get(id));
    return thumb ? JSON.stringify({ i: id, f: await text(full), t: await text(thumb) }) : null;
  }
  /* 傳回有沒有真的多放一張。不是 JPEG 的不收 */
  async function unpack(o) {
    if (!ID.test(o?.i) || await run('readonly', s => s('thumb').getKey(o.i))) return false;
    const full = bytes(String(o.f)), thumb = bytes(String(o.t)); if ([full, thumb].some(b => b[0] !== 0xff || b[1] !== 0xd8)) return false;
    await write(o.i, { full: full.buffer, thumb: thumb.buffer }); return true;
  }

  return { MAX: 6, add, url, now, drop, prune, pack, unpack };
})();
