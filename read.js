/* 拍明細：在手機上把照片讀成字，再變成帳。照片不會離開這台裝置。
   讀字用 Tesseract.js（read/ 裡面那幾個檔案），第一次用到才下載，之後就留在手機裡。 */
window.Reader = (() => {
  const AT = 'read/', mid = a => { const l = [...a].sort((x, y) => x - y); return l[l.length >> 1] || 0; };

  /* ================= 照片 → 白底黑字 ================= */
  /* 一個方框內的平均亮度：先算累加表，再大的框也一樣快 */
  function around(g, w, h, r) {
    const s = new Float64Array((w + 1) * (h + 1)), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += g[y * w + x]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + row; }
    for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const c = Math.max(0, x - r), d = Math.min(w, x + r + 1); out[y * w + x] = (s[b * (w + 1) + d] - s[a * (w + 1) + d] - s[b * (w + 1) + c] + s[a * (w + 1) + c]) / ((b - a) * (d - c)); } }
    return out;
  }
  /* 每一點附近最亮（s = 1）或最暗（s = -1）的值，橫的做一次、直的做一次 */
  function most(g, w, h, r, s) {
    const run = (src, n, m, a, b) => {
      const out = new Float32Array(src.length), z = 2 * r + 1, len = n + 2 * r, F = new Float32Array(len), B = new Float32Array(len);
      for (let k = 0; k < m; k++) {
        const at = i => i < r || i >= n + r ? -1e9 : src[k * b + (i - r) * a] * s; for (let i = 0; i < len; i++) { const v = at(i); F[i] = i % z ? Math.max(F[i - 1], v) : v; } for (let i = len - 1; i >= 0; i--) { const v = at(i); B[i] = i === len - 1 || (i + 1) % z === 0 ? v : Math.max(B[i + 1], v); }
        for (let i = 0; i < n; i++) out[k * b + i * a] = Math.max(B[i], F[i + 2 * r]) * s;
      }
      return out;
    };
    return run(run(g, w, h, 1, w), h, w, w, 1);
  }
  /* 歪了幾度：把字往每個角度投影，一行一行分得最開的那個角度就是。先粗的找一輪，再細的找一輪 */
  function slant(g, w, h) {
    const k = Math.max(1, Math.round(Math.max(w, h) / 900)), px = [], py = []; for (let y = k; y < h - k; y += k) for (let x = k; x < w - k; x += k) { const i = y * w + x; if (g[i] < 200) { px.push(x / k - w / k / 2); py.push(y / k - h / k / 2); } }
    if (px.length < 200) return 0; const every = Math.max(1, Math.floor(px.length / 40000)), N = Math.ceil(Math.hypot(w, h) / k) + 4;
    const sharp = a => { const c = Math.cos(a), s = Math.sin(a), row = new Float32Array(N); for (let i = 0; i < px.length; i += every) row[(py[i] * c - px[i] * s + N / 2) | 0]++; let v = 0; for (let i = 1; i < N; i++) { const d = row[i] - row[i - 1]; v += d * d; } return v; };
    let best = 0, top = sharp(0) * 1.02; for (let a = -.35; a <= .35; a += .0175) { const v = sharp(a); if (v > top) { top = v; best = a; } } const at = best; for (let a = at - .015; a <= at + .015; a += .003) { const v = sharp(a); if (v > top) { top = v; best = a; } } return best;
  }
  /* 紙在哪裡：桌上最大的那一塊亮的。桌面的木紋、旁邊的東西就不用讀了。找不到就回 null（整張都讀） */
  function paper(img) {
    const k = 240 / Math.max(img.width, img.height), w = Math.max(8, Math.round(img.width * k)), h = Math.max(8, Math.round(img.height * k)), x = canvas(w, h).getContext('2d', { willReadFrequently: true }), n = w * h; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    const p = x.getImageData(0, 0, w, h).data, raw = new Float32Array(n), many = new Uint32Array(256); for (let i = 0; i < n; i++) { raw[i] = p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11; many[raw[i] | 0]++; }
    const top = many.indexOf(Math.max(...many)), flat = (many[top] + (many[top - 1] || 0) + (many[top + 1] || 0)) / n; if (flat > .4 && (top > 215 || top < 96 && many.slice(150).reduce((a, v) => a + v, 0) / n < .15)) return null;      // 截圖
    const g = most(most(raw, w, h, 3, 1), w, h, 3, -1), bins = new Float64Array(256); let all = 0; for (let i = 0; i < n; i++) { bins[g[i] | 0]++; all += g[i] | 0; }
    let cut = 0, gap = -1, lo = 0, hi = 0; for (let t = 0, a = 0, sum = 0; t < 255; t++) { a += bins[t]; sum += t * bins[t]; if (!a || a === n) continue; const m = sum / a, q = (all - sum) / (n - a), v = a * (n - a) * (q - m) ** 2; if (v > gap) { gap = v; cut = t; lo = m; hi = q; } }
    if (hi - lo < 40) return null; const seen = new Uint8Array(n); let best = null;
    for (let s = 0; s < n; s++) { if (seen[s] || g[s] <= cut) continue; const q = [s]; seen[s] = 1; let a = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; while (q.length) { const i = q.pop(), u = i % w, v = (i / w) | 0; a++; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; for (const j of [u ? i - 1 : -1, u < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j] && g[j] > cut) { seen[j] = 1; q.push(j); } } if (!best || a > best.a) best = { a, x0, x1, y0, y1 }; }
    const size = (best.x1 - best.x0 + 1) * (best.y1 - best.y0 + 1); if (best.a < n * .02 || size > n * .9 || best.a < size * .5) return null; const e = .012; return [Math.max(0, best.x0 / w - e), Math.max(0, best.y0 / h - e), Math.min(1, (best.x1 + 1) / w + e), Math.min(1, (best.y1 + 1) / h + e)];
  }
  /* 紙的外面是不是很花（木紋、格子布）：外面的黑點比裡面還多就算 */
  function messy(c, b) {
    const { width: w, height: h } = c, p = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data; let a = 0, out = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4] < 128) { if (x > b[0] * w && x < b[2] * w && y > b[1] * h && y < b[3] * h) a++; else out++; } return out > a;
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  /* long：長邊縮到多少。turn：轉幾個 90 度。box：只看這一塊（0 到 1） */
  function clean(img, { long = 2200, turn = 0, box = [0, 0, 1, 1], tilt = null, back = '#fff' } = {}) {
    const sx = box[0] * img.width, sy = box[1] * img.height, sw = (box[2] - box[0]) * img.width, sh = (box[3] - box[1]) * img.height, k = Math.min(3, long / Math.max(sw, sh)), a = Math.round(sw * k), b = Math.round(sh * k);
    const w = turn % 2 ? b : a, h = turn % 2 ? a : b, c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = back; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.translate(w / 2, h / 2); x.rotate(turn * Math.PI / 2 + (tilt || 0)); x.drawImage(img, sx, sy, sw, sh, -a / 2, -b / 2, a, b);
    const d = x.getImageData(0, 0, w, h), p = d.data, n = w * h, g = new Float32Array(n), many = new Uint32Array(256);
    for (let i = 0; i < n; i++) { const v = p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11; g[i] = v; many[v | 0]++; }
    /* 深色模式的截圖：一大片一模一樣的深色，又沒有亮的紙，整張反過來。深色桌面上的收據不算 */
    const top = many.indexOf(Math.max(...many)), flat = (many[top] + (many[top - 1] || 0) + (many[top + 1] || 0)) / n, lights = many.slice(150).reduce((a, v) => a + v, 0) / n, dark = flat > .4 && top < 96 && lights < .15, shot = dark || (flat > .4 && top > 215);      // 截圖的底不是白就是黑，中間色的是桌面
    if (dark) for (let i = 0; i < n; i++) g[i] = 255 - g[i];
    /* 每一點跟它後面的紙比。紙的亮度：先取附近最亮的、再縮回來，細的筆畫會被填平，大片的陰影和桌面留著。
       比出來只剩筆畫，光線不勻、紙邊、桌子都不見了。比紙暗很多的是桌面，直接塗白 */
    if (!shot || dark) {
      const r = Math.round(Math.max(w, h) / 150), paper = most(most(around(g, w, h, 1), w, h, r, 1), w, h, r, -1), some = Array.from({ length: 4000 }, (_, i) => paper[(i * 7919) % n]).sort((a, b) => b - a), low = some[400] * .36;
      for (let i = 0; i < n; i++) g[i] = paper[i] > low ? Math.min(255, g[i] / paper[i] * 262) : 255;
    }
    /* 照片歪的話先轉正再來一次。截圖不會歪 */
    if (tilt === null && !shot) { const a = slant(g, w, h); if (Math.abs(a) > .012) { const m = Math.round(g.length && many.reduce((a, v, i) => a + v * i, 0) / n); return clean(img, { long, turn, box, tilt: -a, back: `rgb(${m},${m},${m})` }); } }
    const plain = shot && !dark; for (let i = 0; i < n; i++) p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = plain ? g[i] : 255 / (1 + Math.exp((208 - g[i]) / 11));       // 淡的字加深
    x.setTransform(1, 0, 0, 1, 0, 0); x.putImageData(d, 0, 0); c.shot = shot; return c;
  }

  /* ================= 讀字 ================= */
  const LIMIT = 15000;      // 一次讀太久就放棄，不要一直卡著
  let engine = null, step = () => { }, bye = 0;
  function load(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(Object.assign(Error('load'), { code: 'offline' })); }; document.head.append(s); }); }
  /* 第一次要抓的兩個大檔（名字、大小、傳輸時約幾 MB）。邊抓邊說抓到哪；30 秒一點動靜都沒有才放棄。抓過的在手機裡，不會再抓 */
  const BIG = [['core.wasm.js', 3899472, 1.5], ['eng.traineddata.gz', 2952873, 3]]; let getting = null, hear = () => { };
  function get(tell) {
    hear = tell; return getting ??= (async () => {
      const part = BIG.map(() => 0), kept = async u => { try { return !!await caches.match(u); } catch { return false; } }, say = () => hear(part.reduce((a, v, i) => a + v * BIG[i][2], 0));
      await Promise.all(BIG.map(async ([name, size], i) => {
        const url = new URL(AT + name, document.baseURI).href; if (await kept(url)) { part[i] = 1; return; } say();
        const stop = new AbortController(); let bell, n = 0; const alive = () => { clearTimeout(bell); bell = setTimeout(() => stop.abort(), 30000); };
        try { alive(); const res = await fetch(url, { signal: stop.signal }); if (!res.ok) throw Error(res.status); const from = res.body.getReader(); for (; ;) { const { done, value } = await from.read(); if (done) break; n += value.length; part[i] = Math.min(1, n / size); alive(); say(); } } finally { clearTimeout(bell); }
        if (navigator.serviceWorker?.controller) for (let k = 0; k < 50 && !await kept(url); k++) await new Promise(r => setTimeout(r, 100));      // 等它存好，下一步才不會又抓一次
      }));
    })().catch(() => { throw Object.assign(Error('load'), { code: 'offline' }); }).finally(() => { getting = null; });
  }
  function wake() {
    clearTimeout(bye);
    return engine ??= (async () => {
      if (!window.Tesseract) await load(AT + 'tesseract.min.js');
      const here = new URL(AT, document.baseURI).href;
      const w = await Tesseract.createWorker('eng', 1, { workerPath: here + 'worker.min.js', corePath: here + 'core.wasm.js', langPath: here.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') step(m.progress); }, errorHandler: () => { } });
      await w.setParameters({ user_defined_dpi: '200' }); return w;
    })().catch(e => { engine = null; throw e?.code ? e : Object.assign(Error(String(e)), { code: 'offline' }); });
  }
  /* 讀完先留著，連拍好幾張比較快；一分鐘沒用就關掉，把記憶體還給手機 */
  function rest() { clearTimeout(bye); bye = setTimeout(() => { const e = engine; engine = null; e?.then(w => w.terminate(), () => { }); }, 60000); }
  async function words(c, mode = 6, level = false) {
    const w = await wake(); await w.setParameters({ tessedit_pageseg_mode: String(mode) });
    let bell; const { data } = await Promise.race([w.recognize(c, level ? { rotateAuto: true } : {}, { blocks: true, text: false }), new Promise((_, no) => { bell = setTimeout(() => { engine = null; w.terminate(); no(Object.assign(Error('slow'), { code: 'slow' })); }, LIMIT); })]).finally(() => clearTimeout(bell)), out = []; words.turn = data.rotateRadians || 0;
    let n = 0; for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) { n++; for (const o of l.words) if (o.text.trim()) out.push({ l: n, t: o.text.trim(), c: Math.round(o.confidence), x: o.bbox.x0, y: o.bbox.y0, r: o.bbox.x1, b: o.bbox.y1 }); }
    return out;
  }

  /* ================= 字 → 帳 ================= */
  const MON = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', DOW = '(?:mon|tue(?:s)?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?';
  /* 金額：一定要有小數兩位，或前面有 $。後面是 % 的、日期、單價三位小數都不算 */
  const MONEY = /(^|[^\d.,/:-])([-–−—+(]?)\s?((?:us[d$]?\s?)?\$\s?)?([-–−]?)(\d{1,3}(?:,\d{3})+|\d{1,6})?\s?([.,]\s?\d{2})(?![\d%/:]|\s?%|[.,-]\d)(-?)/gi, WHOLE = /([-–−+]?)\s?\$\s?([-–−]?)(\d{1,3}(?:,\d{3})+|\d{1,6})(?![\d.,]*\d|\s?%)/g;
  const near = (a, b) => Math.abs(a - b) < .006, cents = n => Math.round(n * 100) / 100;

  function moneyIn(text) {
    const s = text.replace(/(?<=[\d.,$]\s?)[oO©](?=[\d.,]|\b)/g, '0').replace(/(\$\s?\d+) (\d{2})(?!\d)/g, '$1.$2').replace(/[$§]\s?[Il|](?=[\d.])/g, '$1'), out = []; let m;
    MONEY.lastIndex = WHOLE.lastIndex = 0;
    while ((m = MONEY.exec(s))) { MONEY.lastIndex = m.index + m[0].length; if (!m[5] && !/^[.]/.test(m[6])) continue; const v = parseFloat((m[5] || '0').replace(/,/g, '') + '.' + m[6].replace(/\D/g, '')); out.push({ v, at: m.index + m[1].length, end: m.index + m[0].length, sign: /[-–−—(]/.test(m[2] + m[4] + m[7]) ? '-' : m[2] === '+' ? '+' : '', usd: !!m[3] }); }
    while ((m = WHOLE.exec(s))) { const a = m.index; if (!out.some(o => a < o.end && a + m[0].length > o.at)) out.push({ v: +m[3].replace(/,/g, ''), at: a, end: a + m[0].length, sign: /[-–−]/.test(m[1] + m[2]) ? '-' : m[1], usd: true, whole: true }); }
    return out.filter(o => o.v > 0 && o.v < 1e6).sort((a, b) => a.at - b.at);
  }

  /* 日期：美國的寫法，月在前。只認今天以前的 */
  const key = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null; }, back = (k, n) => new Date(Date.parse(k) - n * 864e5).toISOString().slice(0, 10);
  function dateIn(text, today) {
    const s = text.replace(/\b(expires?|thru|through|valid|until|return(?:s|ed)? by)\b.*$/i, ''), Y = +today.slice(0, 4), all = [], M = t => 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(t.slice(0, 3).toLowerCase()) / 3 + 1;
    const put = (y, m, d, at, len) => { y = y == null ? null : +y < 100 ? 2000 + +y : +y; m = +m; d = +d; if (m > 12 && d <= 12) [m, d] = [d, m]; let k = key(y ?? Y, m, d); if (k && y == null && k > today) k = key(Y - 1, m, d); if (k && k <= today && k > back(today, 800)) all.push({ k, at, len }); };
    const run = (re, f) => { for (const m of s.matchAll(re)) f(m); };
    run(/(?<!\d)(20\d{2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(\d{1,2})(?!\d)/g, m => put(m[1], m[2], m[3], m.index, m[0].length));
    run(/(?<![\d/.-])(\d{1,2})\s?[-/.]\s?(\d{1,2})\s?[-/.]\s?(20\d{2}|\d{2})(?!\d)/g, m => put(m[3], m[1], m[2], m.index, m[0].length));
    run(new RegExp(`\\b(${MON})\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s*[,.]?\\s*(20\\d{2})\\b`, 'gi'), m => put(m[3], M(m[1]), m[2], m.index, m[0].length));
    run(new RegExp(`(?<!\\d)(\\d{1,2})[ -](${MON})\\.?[ ,-]*(20\\d{2}|\\d{2})\\b(?!:)`, 'gi'), m => put(m[3], M(m[2]), m[1], m.index, m[0].length));
    if (!all.length) {
      run(new RegExp(`\\b(${MON})\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b(?![:/]|\\s?\\d)`, 'gi'), m => put(null, M(m[1]), m[2], m.index, m[0].length));
      run(/(?<![\d/.-])(\d{1,2})\/(\d{1,2})(?![\d/])/g, m => put(null, m[1], m[2], m.index, m[0].length));
      run(/\b(today|yesterday)\b/gi, m => all.push({ k: back(today, /^y/i.test(m[1]) ? 1 : 0), at: m.index, len: m[0].length }));
      if (!all.length) run(/^\W*(mon|tues|wednes|thurs|fri|satur|sun)day\W*$/gi, m => { const w = ['sun', 'mon', 'tues', 'wednes', 'thurs', 'fri', 'satur'].indexOf(m[1].toLowerCase()); all.push({ k: back(today, (new Date(today).getUTCDay() - w + 7) % 7 || 7), at: m.index, len: m[0].length }); });
    }
    return all.sort((a, b) => a.at - b.at)[0] || null;
  }
  const strip = (t, today) => { let d; for (let i = 0; i < 3 && (d = dateIn(t, today)); i++) t = t.slice(0, d.at) + ' ' + t.slice(d.at + d.len); return t; };
  const isDate = (t, today) => !!dateIn(t, today) && !/[a-z]{3}|\d{3}/i.test(strip(t, today).replace(new RegExp(`\\b${DOW}\\b|pending|posted|today|yesterday`, 'gi'), ''));

  /* 店名：拿掉刷卡公司加的代號、分店號碼、地址，全大寫的改回一般寫法 */
  const KEEP = new Set('HEB CVS AMC KFC IHOP USPS UPS IKEA BMW ATM MTA IAH NASA HMNS MFAH BP REI AT&T H&M A&W B&N'.split(' ')), LITTLE = new Set('the of and at in on for to de la el'.split(' '));
  function shop(t) {
    t = t.replace(/^[^\p{L}\d]+/u, '').replace(/\b(?:tst|sq|sp|py|paypal|pp|ec|dd|google|apple\.com\/bill)\s?\*+\s?/gi, m => /google|apple/i.test(m) ? m.replace('*', ' ') : ' ').replace(/\*+\s?/g, ' ')
      .replace(/\b\S+\.(?:com|net|org)\b(?:\/\S*)?/gi, m => /^help\./i.test(m) ? ' ' : m.replace(/\.(?:com|net|org).*$/i, '')).replace(/\+?1?[ -]?\(?\d{3}\)?[ -]\d{3}[ -]\d{4}/g, ' ').replace(/#\s?\d+|\b\d{3,}\b|\bstore\b|\bno\.\s?\d+/gi, ' ')
      .replace(/\b(?:houston|austin|dallas|katy|sugar land|san francisco|new york)\s+(?:tx|ca|ny|usa?)\b.*$/i, ' ').replace(/\s(?:TX|CA|NY|USA|US)\s*$/, ' ').replace(/[^\p{L}\d)!?.%]+$/u, '').replace(/\s+[,.;:|]+(?=\s)/g, '').replace(/\s+/g, ' ').trim();
    if (/[A-Z]{2}/.test(t) && !/[a-z]{2}/.test(t)) t = t.split(/(?<=[\s/])/).map((q, i) => { const w = q.trim(); return (KEEP.has(w.replace(/\W+$/, '')) || /^(?:[A-Z]-)+[A-Z]$/.test(w) || (/^[A-Z]{2,4}$/.test(w) && !/[AEIOUY]/.test(w)) ? w : i && LITTLE.has(w.toLowerCase()) ? w.toLowerCase() : w.toLowerCase().replace(/(^|[-/&(.])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())) + (/\s$/.test(q) ? ' ' : ''); }).join('');
    return t.slice(0, 40).trim();
  }

  /* 把字排回一列一列。逐行讀的（6）照它分的行；散著讀的（11）看高低 */
  function rows(list, mode) {
    const ws = list.filter(w => w.b - w.y > 4 && w.r > w.x && !(w.c < 35 && w.t.replace(/[^\p{L}\d]/gu, '').length < 3)), H = mid(ws.map(w => w.b - w.y)), out = [];
    if (mode === 6) { const by = new Map(); ws.forEach(w => by.has(w.l) ? by.get(w.l).push(w) : by.set(w.l, [w])); out.push(...by.values()); }
    else for (const w of [...ws].sort((a, b) => a.y + a.b - b.y - b.b)) {
      if (w.b - w.y > H * 1.7 && w.t.length < 4 && w.c < 80) continue;                                  // 圖示
      const hit = out.find(r => { const y = mid(r.map(o => o.y)), b = mid(r.map(o => o.b)), both = Math.min(b, w.b) - Math.max(y, w.y); return both > .62 * Math.min(b - y, w.b - w.y) && !r.some(o => Math.min(o.r, w.r) - Math.max(o.x, w.x) > H * .25); }); hit ? hit.push(w) : out.push([w]);
    }
    return out.map(r => {
      r.sort((a, b) => a.x - b.x); while (r.length && !/[\p{L}\d$]/u.test(r[0].t)) r.shift(); while (r.length && (!/[\p{L}\d]/u.test(r.at(-1).t) || (/^[a-z]$/.test(r.at(-1).t) && r.length > 1))) r.pop(); if (!r.length) return null;
      const text = r.map(w => w.t).join(' '); return { ws: r, text, y: Math.min(...r.map(w => w.y)), b: Math.max(...r.map(w => w.b)), h: mid(r.map(w => w.b - w.y)), x: r[0].x, r: r.at(-1).r, cash: moneyIn(text), c: mid(r.map(w => w.c)) };
    }).filter(Boolean).sort((a, b) => a.y + a.b - b.y - b.b);
  }

  /* 看錯一兩個字母也認得：T0TAL、TOTAI、Subtota] */
  const plain = t => t.toLowerCase().replace(/0/g, 'o').replace(/[1|\]!]/g, 'l').replace(/5/g, 's').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  const SUB = /\bsub ?tota[a-z]?\b|\bsubtl\b|\bsub ttl\b/, TOT = /\b(?:tota[a-z]?|[a-z]?otal|tolal|totl|ttl)\b/;
  const NOT = /\b(?:savings?|saved|discounts?|items?|qty|points|rewards|tax(?:es)?|tender(?:ed)?|purchases|fees|interest|credits|payments|deposits|withdrawals|spent|spending|balance|period|before|excl|count|number of)\b/, DUE = /\b(?:amount (?:due|paid|charged)|balance due|total due|order total|grand total|fuel sale|total sale|amt due|you paid|charged|total paid|amount)\b/;
  const PAID = /\b(?:visa|mastercard|master card|amex|american express|discover|debit|credit|charge|card|apple pay|google pay|payment|paid|ebt)\b/, CASH = /\b(?:cash|change|tendered?|tend)\b/, TAX = /\b(?:tax|tx|hst|gst)\b/, TIP = /\b(?:tip|gratuity|service charge)\b/;
  const LISTY = /\b(?:transactions?|recent activity|account activity|posted|pending|statement|available (?:balance|credit)|current balance|minimum payment|card ending|checking)\b/;
  const JUNK = /\b(?:receipt|welcome|thanks?|order|table|server|host|cashier|invoice|copy|guests?|register|tel|phone|check|page|www|http|hello|hi|member|customer|date|time|pump|trn|reg|entry|exit|lot|card|paid|qty|approved|total|subtotal|amount|transaction|merchant|terminal|auth)\b/i, PLACE = /\b\d+\s+(?:[nsew]\.?\s+)?[\p{L}' ]+\b(?:st|street|rd|road|dr|drive|ave|avenue|blvd|ln|lane|pkwy|parkway|hwy|fwy|way|ct|suite|ste)\b|\b(?:tx|texas|ca|ny)\b\s*\d{0,5}|\b7\d{4}\b/iu;

  function receipt(R, today, guess) {
    const got = R.map(r => ({ r, p: plain(r.text), v: r.cash.at(-1) })), val = i => { const g = got[i]; if (g.v) return g.v.v; const n = got[i + 1]; return n?.v && !/[a-z]{3}/.test(n.p) && n.r.y - g.r.b < g.r.h * 1.6 ? n.v.v : 0; };      // 金額有時候在下一列
    let sub = 0, tax = 0, tip = 0, best = null, part = false;
    got.forEach(({ r, p }, i) => {
      const v = val(i); if (SUB.test(p)) { if (v) sub = v; return; } if (!v) return;
      if (TAX.test(p) && !/\b(?:incl|with|after)\b/.test(p)) { if (v !== sub) tax = cents(tax + v); return; } if (TIP.test(p) && !/%/.test(r.text) && !/suggest/.test(p)) { tip = v; return; }
      const due = DUE.test(p), tot = TOT.test(p) && !NOT.test(p.replace(/\bitems?\b(?=.*\btota)/, '')); if ((!due && !tot) || CASH.test(p) || (due && !tot && NOT.test(p.replace(/balance due/, '')))) return;
      const s = (/grand|order total|total due|amount paid|total paid|total sale/.test(p) ? 70 : tot ? 62 : /due|sale|charged/.test(p) ? 58 : 40) + i / got.length * 6 + r.c / 10; if (!best || s >= best.s - .01) best = { s, v, i, c: r.c };
    });
    const seen = v => got.filter(g => g.r.cash.some(c => near(c.v, v))).length, parts = cents(sub + tax + tip), noTip = cents(sub + tax);
    const card = got.findIndex((g, i) => PAID.test(g.p) && !CASH.test(g.p) && g.v && !NOT.test(g.p) && i > 1);
    let total = best?.v || 0, sure = !!total && (seen(total) > 1 || (tax > 0 && sub > 0 && (near(total, parts) || near(total, noTip))));
    if (!sure && card >= 0 && (!total || (sub && got[card].v.v >= sub && near(got[card].v.v, parts)))) { total = got[card].v.v; sure = near(total, parts); }       // 總額那列看不清楚，刷卡那列也寫著一樣的錢
    if (!total && sub && tax) total = noTip;
    /* 只有一個金額就是它。但寫著「總額」那列看不到錢的話不能亂猜（多半是照片切到了），省下的、找零的也不算 */
    if (!total && !got.some(g => (TOT.test(g.p) || DUE.test(g.p)) && !g.v && !/\b(?:items?|qty)\b/.test(g.p))) { const l = got.filter(g => !NOT.test(g.p) && !CASH.test(g.p)).flatMap(g => g.r.cash.map(c => c.v)); if (l.length === 1) total = l[0]; }
    if (best && got[best.i].v?.whole) { sure = false; part = true; if (R.some(r => r.cash.some(c => !c.whole))) total = 0; }      // 總額沒有小數，多半是沒拍完整，「$237.07」只剩「$2」。別列都有就當作沒看到
    /* 日期 */
    const days = R.filter(r => !/\b(?:since|birth|member|today|yesterday)\b/i.test(r.text)).map(r => ({ r, d: dateIn(r.text, today) })).filter(o => o.d), date = (days.find(o => /20\d\d|\d[-/.]\d+[-/.]\d/.test(o.r.text)) || days[0])?.d.k || null;
    /* 店名在最上面，字通常也最大 */
    const first = R.findIndex(r => r.cash.length), head = R.slice(0, first < 1 ? 9 : first).filter((r, i) => { const t = strip(r.text, today); return !r.cash.length && !/^\d+\s+\p{L}/u.test(t) && !JUNK.test(t) && !PLACE.test(t) && (t.match(/\p{L}/gu) || []).length > 2 && !/\d{3}[ -]\d{4}/.test(t) && r.c > 40 && (i < 6); }).slice(0, 4), H = Math.max(...head.map(r => r.h), 0);
    const known = head.find(r => guess(shop(r.text)) && r.h > H * .7), name = known || head.find(r => r.h >= H * .82) || head[0], label = name ? shop(name.text) : '';
    let cat = guess(label); if (!cat) { const n = {}; for (const r of R.slice(0, 40)) { const g = guess(r.text.replace(/\d+/g, ' ')); if (g) n[g] = (n[g] || 0) + 1; } cat = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || null; }
    const signs = !!(best || sub || tax); return { kind: 'receipt', total, date, shop: label, at: name && { y: name.y, h: name.h }, cat, sure, signs, part, named: !!best, score: (total ? 30 : 0) + (best ? 15 : 0) + (sure ? 40 : 0) + (date ? 8 : 0) + (label ? 4 : 0) + (sub ? 3 : 0) + mid(R.map(r => r.c)) / 10 };
  }

  /* 明細：一列錢配一間店。日期可能在同一列、店名下面，或是一天一個小標題 */
  const SKIP = /\b(?:available|balance|credit limit|minimum|payment (?:thank|received|due)|thank you|autopay|points|rewards?|cash ?back|statement|deposit|zelle from|payroll|direct dep|refund|transfer from|total|subtotal|due|limit|interest charged)\b/i, SUBTITLE = /^\W*(?:(?:recent |latest |all )?(?:activity|transactions?)|debit card|credit card|purchase|recurring|deposit|food.*drink|travel|shopping|entertainment|health.*|groceries|gas|bills.*|dining|restaurants?|pending|posted|online|in[- ]store|apple pay|\d+%.*|[\p{L} .]+,\s?(?:tx|ca|ny|usa?))\W*$/iu;
  function list(R, today, guess) {
    const bands = R.filter(r => r.cash.length), dates = R.filter(r => isDate(r.text, today) && !r.cash.length); if (bands.length < 2) return null;
    const left = mid(R.filter(r => /\p{L}{3}/u.test(r.text)).map(r => (r.ws.find(w => w.c > 75 && /[\p{L}\d]{2}/u.test(w.t)) || r.ws[0]).x)), gapOf = (a, b) => b.y - a.b, H = mid(R.map(r => r.h));
    /* 圖示常被看成怪字，在文字那一欄左邊的都不要 */
    const words = r => r.ws.filter(w => w.r > left - H * .4 || (w.c > 80 && /\p{L}{3}|\d{2}/u.test(w.t))), said = r => words(r).map(w => w.t).join(' ');
    const firstBand = bands.find(r => !SKIP.test(r.text)) || bands[0], body = R.filter(r => !r.cash.length && !dates.includes(r) && /\p{L}{2}/u.test(said(r)));
    const lead = dates[0], topShop = body.filter(r => r.b > firstBand.y - H * 1.2 && r.y < firstBand.b).sort((a, b) => a.y - b.y)[0] || firstBand, heads = !!lead && lead.b <= topShop.y + H * .3 && lead.b <= firstBand.y + H * .3;
    /* 每一列錢：上下兩列錢之間的字，從空隙最大的地方切開 */
    const own = bands.map(() => []), loose = R.filter(r => !r.cash.length && !(heads && dates.includes(r)));
    bands.forEach((a, i) => {
      const z = bands[i + 1]; if (i === 0) { let edge = a.y; loose.filter(r => r.y < a.y).reverse().every(r => { const ok = r.b > a.y - H * .5 || (gapOf(r, { y: edge }) < H * .7 && own[0].length && a.y - r.b < H * 2); if (ok) { own[0].unshift(r); edge = r.y; } return ok; }); }
      const m = loose.filter(r => r.y >= a.y && (!z || r.y < z.y)); if (!z) { let edge = a.b; m.every(r => { const ok = r.y < a.b || r.y - edge < H * .9; if (ok) { own[i].push(r); edge = r.b; } return ok; }); return; }
      const wall = heads && dates.find(d => d.y >= a.y && d.y < z.y + H * .3); let cut = m.length, big = -1;
      if (wall) cut = m.findIndex(r => r.y > wall.y); else { const line = [{ y: a.y, b: a.b }, ...m, { y: z.y, b: z.b }]; for (let k = 0; k < line.length - 1; k++) { const g = line[k + 1].y - Math.max(...line.slice(0, k + 1).map(o => o.b)); if (g > big) { big = g; cut = k; } } }
      if (cut < 0) cut = m.length; own[i].push(...m.slice(0, cut)); own[i + 1].push(...m.slice(cut));
    });
    const wideShows = bands.filter(b => b.cash.at(-1).whole).length < bands.length * .4; let items = [];
    bands.forEach((a, i) => {
      const cash = a.cash.length > 1 && a.cash[0].v ? a.cash[0] : a.cash.at(-1), base = said(a), at = moneyIn(base)[0]?.at ?? base.length, inline = strip(base.slice(0, at), today).trim(), near2 = own[i].map(r => ({ r, t: said(r) })).filter(o => o.t), txt = [...near2, ...(/\p{L}{2}/u.test(inline) ? [{ r: a, t: inline }] : [])].sort((p, q) => p.r.y - q.r.y);
      const all = txt.map(o => o.t).join(' ') + ' ' + base; let date = dateIn(base.slice(0, at), today)?.k || null; if (!date) for (const o of near2) { const d = dateIn(o.t, today); if (d) { date = d.k; break; } }
      if (heads) { const d = dates.filter(d => d.y < a.b && d.b <= a.b).at(-1); if (d) date = dateIn(d.text, today).k; }
      const names = txt.filter(o => !isDate(o.t, today) && !SUBTITLE.test(o.t)); let name = names[0]?.t || ''; const next = names[1]; if (next && next.r.y - names[0].r.b < H && /\p{L}{3}/u.test(next.t) && names[0].r.ws.at(-1).r - left > (Math.max(...R.map(r => r.r)) - left) * .3 && names.length < 4 && next.r.h > names[0].r.h * .93) name += ' ' + next.t;
      let v = cash.v; if (cash.whole && wideShows && v >= 100) v = cents(v / 100);                       // 別列都有小數點，只有這列沒有：是漏看了
      items.push({ date, shop: shop(strip(name, today)), amount: v, sign: cash.sign, skip: SKIP.test(all) && !guess(shop(name)) || /payment thank|payment received|available (?:bal|cre)|current balance|minimum payment|zelle from|total/i.test(all), c: a.c, y: a.y });
    });
    items = items.filter(o => !o.skip && o.sign !== '+'); const minus = items.filter(o => o.sign === '-').length; if (minus && minus < items.length / 2) items = items.filter(o => o.sign !== '-');
    if (!items.length) return null; const named = items.filter(o => o.shop.length > 1).length, dated = items.filter(o => o.date).length;
    return { kind: 'list', items: items.map(o => ({ date: o.date, shop: o.shop, amount: o.amount, cat: guess(o.shop) })), dated, score: 20 + 30 * named / items.length + 30 * dated / items.length + Math.min(12, items.length * 2) + mid(R.map(r => r.c)) / 10 };
  }

  /* 兩種讀法各有看漏的，挑比較完整的，缺的拿另一種補 */
  function settle(a, b, { guess }) {
    if (!a || !b) return a || b || null; if (b.score > a.score) [a, b] = [b, a]; if (a.kind !== b.kind) return a;
    if (a.kind === 'receipt') { const o = { ...a, date: a.date || b.date }; if (b.shop && (!a.shop || (!guess(a.shop) && guess(b.shop)) || (b.at.y < a.at.y - a.at.h && b.at.h > a.at.h * 1.25))) { o.shop = b.shop; o.cat = guess(b.shop) || a.cat || b.cat; } o.cat ??= b.cat; if (!o.sure && a.named && b.named && near(a.total, b.total) && !a.part) o.sure = true; return o; }
    const rest = [...b.items], items = a.items.map(x => { const i = rest.findIndex(y => near(x.amount, y.amount)), y = i < 0 ? null : rest.splice(i, 1)[0]; return y ? { ...x, date: x.date || y.date, ...(x.shop.length > 1 ? {} : { shop: y.shop, cat: y.cat }) } : x; });
    items.forEach((x, i) => { const p = items[i - 1]?.date, n = items[i + 1]?.date; if (!x.date && p && p === n) x.date = p; }); return { ...a, items };
  }

  /* 收據還是明細？有小計、稅的是收據；有「交易紀錄」這種字，或好幾列都有日期的是明細 */
  function understand(ws, mode, { today, guess }) {
    const R = rows(ws, mode); if (!R.length) return null; const all = plain(R.map(r => r.text).join(' ')), a = receipt(R, today, guess), b = list(R, today, guess);
    const money = SUB.test(all) || /\b(?:sales tax|tax|change due|cash)\b/.test(all), many = b && b.items.length > 1 && (b.dated > 1 || LISTY.test(all));
    if (b) b.sure = b.items.length > 1 && (LISTY.test(all) || new Set(b.items.map(x => x.date).filter(Boolean)).size > 1);      // 拍得太遠的收據，品項也會像明細
    if (b && !money && (many || LISTY.test(all)) && !(a.signs && a.sure)) return b; if (b && !money && !a.signs && b.items.length > 1) return { ...b, score: b.score - 15 }; return a;
  }

  /* 一張照片 → 收據或明細。先用最可能的讀法，看得清楚就不用再讀第二次；讀不到就放大、再不行就轉方向 */
  const clear = ws => ws.filter(w => w.c > 75 && /[\p{L}\d]{3}/u.test(w.t)).length;
  async function read(file, opt) {
    let img; try { img = await createImageBitmap(file); } catch { throw Object.assign(Error('image'), { code: 'image_rejected' }); }
    const fine = o => o && (o.kind === 'list' ? (o.sure || o.shot) && o.items.length > 0 && o.items.every(x => x.date && x.shop) : o.sure && o.date);
    let seen = [];
    const t0 = performance.now(), late = () => performance.now() - t0 > 13000, calm = e => { if (e?.code !== 'slow') throw e; return []; };
    async function look(o) {
      const c = clean(img, o), shot = z => z && { ...z, shot: c.shot }, modes = c.shot ? [11, 6] : [6, 11], a = await words(c, modes[0], true).catch(calm), one = shot(understand(a, modes[0], opt)); seen = a.map(w => ({ ...w, W: c.width, H: c.height }));
      if (fine(one) || late()) return one; const b = await words(c, modes[1], true).catch(calm); if (clear(b) > clear(a)) seen = b.map(w => ({ ...w, W: c.width, H: c.height })); return shot(settle(one, understand(b, modes[1], opt), opt));
    }
    /* 多有把握：3 明細每筆都有日期和店名，或收據的總額有第二個地方對得上；2 有「總額」那一列；1 只是看到錢；0 什麼都沒有，或是收據只拍到上半截，品項看起來像明細 */
    const rank = o => !o ? 0 : o.kind === 'list' ? (o.sure || o.shot ? o.items.every(x => x.date && x.shop) ? 3 : 2 : 0) : !o.total ? 0 : o.sure ? 3 : o.signs ? 2 : 1;
    try {
      if (!engine) await get(mb => opt.stage?.('load', mb)); opt.stage?.('read'); await wake(); const all = [0, 0, 1, 1], sheet = paper(img), box = sheet && messy(clean(img, { long: 1100, tilt: 0 }), sheet) ? sheet : all; let got = await look({ box }), at = seen; const take = z => { if (rank(z) > rank(got) || (rank(z) === rank(got) && z && z.score > got.score)) { got = z; at = seen; } };
      /* 橫著或倒著拍的：四個方向哪個看得懂的字最多。倒著讀也會讀出像樣的數字，所以沒把握就要試 */
      let turn = 0; if (rank(got) < 3) { let n = clear(at); if (n < 25) for (const k of [1, 3, 2]) { if (late()) break; const m = clear(await words(clean(img, { long: 1500, turn: k, box }), 6, true).catch(calm)); if (m > n * 1.3 + 3) { n = m; turn = k; } } if (turn) { got = null; take(await look({ turn, box })); } }
      /* 先切過的：陰影可能把紙切成兩塊，整張再讀一次。沒切過的：換只讀那張紙，字會比較大 */
      if (sheet && !late() && (rank(got) < 3 || (box === sheet && got.kind === 'receipt' && !got.date))) take(await look({ turn, box: box === sheet ? all : sheet }));
      /* 字太小：只看有字的那一塊，放大再讀 */
      if (!sheet && !turn && rank(got) < 3 && !late()) { const f = (k, d) => at.filter(w => w.c > 60 && /[\p{L}\d]{2}/u.test(w.t)).map(w => w[k] / w[d]).sort((a, b) => a - b), xs = f('x', 'W'), pad = .05; if (xs.length >= 4) { const ys = f('y', 'H'), near = [Math.max(0, xs[0] - pad), Math.max(0, ys[0] - pad), Math.min(1, f('r', 'W').at(-1) + pad), Math.min(1, f('b', 'H').at(-1) + pad)]; if ((near[2] - near[0]) * (near[3] - near[1]) < .7) take(await look({ box: near })); } }
      return rank(got) ? { ...got, doubt: rank(got) < 2 || (got.kind === 'receipt' && !got.sure) } : null;
    } finally { img.close?.(); rest(); }
  }

  return { read, paper, clean, words, rows, understand, settle, moneyIn, dateIn, shop, rest, wake, set onstep(f) { step = f; } };
})();
