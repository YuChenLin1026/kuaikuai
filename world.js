/* 塊塊的世界：休士頓的天空、天際線和草地。
   這裡的東西都是平滑的插畫，只有塊塊自己是像素。單位是塊塊身上的一格（S 個 CSS 像素）。 */
const World = (() => {
  const { K, HATS, kuai } = PX, { CATS } = Art;
  let CW = K.slot - 1; const TAU = Math.PI * 2;      // CW：一塊積木的寬
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 顏色小工具 ---------- */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const lum = h => hex(h).reduce((s, v, i) => s + [.2126, .7152, .0722][i] * ((v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), .05);
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  /* ---------- 休士頓的太陽 ----------
     由日期算出日出日落（北緯 29.76、西經 95.37），天空就照這個時間變色。 */
  function sun(day, dst) {
    const r = Math.PI / 180, dec = 23.44 * r * Math.sin(2 * Math.PI * (284 + day) / 365), lat = 29.76 * r;
    const ha = Math.acos((Math.sin(-0.833 * r) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec))) / r / 15;
    const b = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const noon = 12 + 5.37 / 15 - eot / 60 + (dst ? 1 : 0);
    return { rise: noon - ha, set: noon + ha };
  }

  /* sky 由上到下五個顏色；far/far2 前排和後排的樓 */
  const SKY = {
    night: { sky: ['#141a44', '#1b2456', '#28316e', '#3b4186', '#575897'], far: '#222b62', far2: '#2f3874', win: '#ffd76a', tree: '#17304a', tree2: '#10233c', grass: '#1f5a52', cloud: '#38427f', cloud2: '#2e3772' },
    early: { sky: ['#2b3a78', '#46518f', '#72629a', '#c6899e', '#fbb98f'], far: '#3f4478', far2: '#5c5c90', win: '#ffdf85', tree: '#2c3a5c', tree2: '#212c4b', grass: '#33685a', cloud: '#8a83b5', cloud2: '#6a689e' },
    dawn:  { sky: ['#8cc7e2', '#b3d5df', '#e8d3cf', '#ffc3a9', '#ffdb9f'], far: '#b0849f', far2: '#d2a5b0', win: '#ffe9b0', tree: '#4a6f73', tree2: '#385a63', grass: '#5a9d66', cloud: '#fff1e6', cloud2: '#f8cdbd' },
    day:   { sky: ['#62bbe6', '#80cbec', '#a4dcf1', '#caecf0', '#f0f6df'], far: '#5fa9cf', far2: '#8cc6de', win: '#c7e8f2', tree: '#2f9367', tree2: '#227a54', grass: '#62b85f', cloud: '#ffffff', cloud2: '#d2ebf5' },
    gold:  { sky: ['#86b6d6', '#b3c6d4', '#e0d0c0', '#fbcf9c', '#ffdb8e'], far: '#7f95ab', far2: '#a3b2ba', win: '#e6e6cf', tree: '#3f7d66', tree2: '#316654', grass: '#6ba65a', cloud: '#fff4e2', cloud2: '#ecd3c0' },
    rose:  { sky: ['#a884c2', '#cf92b8', '#f2a59c', '#fdbd88', '#ffd98f'], far: '#93648a', far2: '#b98598', win: '#ffe6b0', tree: '#4f5668', tree2: '#3d4257', grass: '#6f8a52', cloud: '#ffe4cf', cloud2: '#f2b9ae' },
    dusk:  { sky: ['#f0817b', '#f7937a', '#fcaa7c', '#ffc387', '#ffdc9a'], far: '#a34f68', far2: '#c86d73', win: '#ffdf8e', tree: '#6a3350', tree2: '#522641', grass: '#7c7a4a', cloud: '#ffd9b8', cloud2: '#f7a88e' },
    gloam: { sky: ['#33306f', '#523f86', '#7f4f90', '#b3658c', '#ec9a7e'], far: '#4c2f62', far2: '#6d4277', win: '#ffd874', tree: '#33284f', tree2: '#261d40', grass: '#46604f', cloud: '#7d5796', cloud2: '#5f4585' },
  };
  function palette(h, s) {
    /* 藍綠和橘紅直接混會變灰褐色，所以中間先經過粉紫 */
    const k = [[s.rise - 1.05, 'night'], [s.rise - .55, 'early'], [s.rise - .05, 'dawn'], [s.rise + 1, 'day'], [s.set - 1.5, 'day'], [s.set - 1, 'gold'], [s.set - .55, 'rose'], [s.set - .15, 'dusk'], [s.set + .05, 'dusk'], [s.set + .4, 'gloam'], [s.set + .85, 'night']];
    let a = SKY.night, b = SKY.night, t = 0, turn = false;
    for (let i = 0; i < k.length - 1; i++) if (h >= k[i][0] && h < k[i + 1][0]) { a = SKY[k[i][1]]; b = SKY[k[i + 1][1]]; t = (h - k[i][0]) / (k[i + 1][0] - k[i][0]); turn = b === SKY.gloam || a === SKY.early; }
    if (turn) t = t < .5 ? 16 * t ** 5 : 1 - 16 * (1 - t) ** 5;                // 天色由亮轉暗的那一下走快一點，字才不會卡在不深不淺的底色上
    const o = {};
    for (const key in a) o[key] = Array.isArray(a[key]) ? a[key].map((c, i) => mix(c, b[key][i], t)) : mix(a[key], b[key], t);
    const L = o.sky.slice(0, 3).map(lum);                                  // 字壓在上面三段，哪種字色比較清楚就用哪種
    o.dark = lum('#fff6e3') / Math.max(...L) >= Math.min(...L) / lum('#2e1020');
    o.phase = o.dark ? 'night' : h < s.rise + .6 ? 'dawn' : h > s.set - .9 ? 'dusk' : 'day';
    return o;
  }

  /* ---------- 場景本體 ---------- */
  function create(cv, api) {
    const ctx = cv.getContext('2d');
    let top = 46, pad = 0, clear = 0, W = 98, H = 122, S = 4, Z = 4, ground = 112, x0 = 5, pal = SKY.day, hour = 12, sunT = { rise: 7, set: 18 }, moon = .5, month = 6;
    let bufSky, bufCity;
    let days = Array.from({ length: 7 }, () => ({ items: [], total: 0 })), budget = 0, scale = 1, sel = -1, today = -1, logged = false, mood = 'open', hat = null;
    const crates = new Map(), stamps = new Map();
    const parts = [], clouds = [], bats = [];
    let bird = { on: false, mode: 'away', t: 4000, x: 0, y: 0 };
    const me = { x: 0, vx: 0, hop: 0, vy: 0, held: false, tx: 0, ty: 0, sway: 0, vs: 0, walk: 0, air: false, enter: 0 };
    const sag = Array(7).fill(0), vsag = Array(7).fill(0);
    let emote = null, emoteT = 0, blink = 3000, look = [0, 0], idleLook = 0, flagT = 0, flagUp = 0, time = 0, hist = [], sweat = 0;
    let visible = true, last = 0, raf = 0, busyUntil = 0;

    const busy = ms => { busyUntil = Math.max(busyUntil, time + ms); };

    const snap = v => Math.round(v * Z) / Z;                            // 對齊螢幕的點，塊塊的格子才會利

    /* ---- 版面 ---- */
    function layout(cssW, cssH, s, keep = 46, inset = 0) {        // keep：最上面留給字的高度；inset：手機頂端列佔掉的
      const dpr = devicePixelRatio || 1;
      CW = K.slot - 1; S = s; Z = Math.round(S * dpr); top = keep; pad = inset; W = cssW / S; H = cssH / S;
      ground = snap(H - Math.max(11, 44 / S));                           // 草地底下留一排給星期和日期
      cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
      x0 = W < 124 ? Math.round((W - K.width) / 2) + 1 : Math.round(W * (K.slot > 10 ? .55 : W > 180 ? .5 : .52) - K.width / 2);
      stamps.clear(); seedSky(); paint(); draw();
    }
    const backY = () => ground - K.stand;
    const geom = () => ({ S, x0, W, H, ground, back: backY(), slot: K.slot, budgetY: budget ? backY() - budget * scale : null, headX: x0 + K.back, headY: backY() - K.headUp, width: K.width });
    const sheet = () => { const b = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }), c = b.getContext('2d'); c.scale(Z, Z); return [b, c]; };
    const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    const slab = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

    function seedSky() {
      const R = rng(20 + Math.round(W)); clouds.length = 0;
      const n = Math.max(3, Math.round(W / 40));
      for (let i = 0; i < n; i++) clouds.push({ x: R() * W * 1.2, y: pad + 8 + R() * ((ground - pad) * .5), w: 15 + R() * 16, v: .25 + R() * .45, k: R() * 1e6 | 0 });
    }

    function paint() {
      let c; [bufSky, c] = sheet();
      const g = c.createLinearGradient(0, 0, 0, ground); pal.sky.forEach((s, i) => g.addColorStop(i / (pal.sky.length - 1), s));
      c.fillStyle = g; c.fillRect(0, 0, W + 1, ground);
      [bufCity, c] = sheet(); city(c);
    }

    /* 休士頓市中心，每一棟都照真的輪廓簡化：
       Pennzoil 的兩片斜頂、美銀中心的階梯山牆、Heritage 頂上的神殿、最高的 JPMorgan Chase。
       光從左上角來，右邊是暗面。 */
    function city(c) {
      const R = rng(77), night = pal.dark, dusk = pal.phase === 'dusk';
      function tower(x, w, h, col, kind = 'flat', o = {}) {
        const y = ground - h, m = x + w / 2; c.save(); c.beginPath();
        if (kind === 'round') c.roundRect(x, y, w, h + 1, [o.l ?? w * .7, o.r ?? w * .7, 0, 0]);
        else if (kind === 'up' || kind === 'down') { const [a, b] = kind === 'up' ? [6, 0] : [0, 6]; c.moveTo(x, y + a); c.lineTo(x + w, y + b); c.lineTo(x + w, ground); c.lineTo(x, ground); }
        else if (kind === 'gable') { const t = w / 6; c.moveTo(x, ground); c.lineTo(x, y + 6); for (const [i, j] of [[1, 6], [1, 4], [2, 4], [2, 2]]) c.lineTo(x + i * t, y + j); c.lineTo(m, y); for (const [i, j] of [[4, 2], [4, 4], [5, 4], [5, 6], [6, 6]]) c.lineTo(x + i * t, y + j); c.lineTo(x + w, ground); }
        else if (kind === 'temple') { c.moveTo(x, ground); c.lineTo(x, y + 9); c.lineTo(x + w * .16, y + 9); c.lineTo(x + w * .16, y + 5); c.lineTo(m, y); c.lineTo(x + w * .84, y + 5); c.lineTo(x + w * .84, y + 9); c.lineTo(x + w, y + 9); c.lineTo(x + w, ground); }
        else if (kind === 'spire') { c.moveTo(x, ground); c.lineTo(x, y + 9); c.lineTo(x + 1, y + 9); c.lineTo(x + 1, y + 6); c.lineTo(m, y); c.lineTo(x + w - 1, y + 6); c.lineTo(x + w - 1, y + 9); c.lineTo(x + w, y + 9); c.lineTo(x + w, ground); }
        else c.roundRect(x, y, w, h + 1, [.5, .5, 0, 0]);
        c.closePath(); c.clip(); c.fillStyle = col; c.fillRect(x, y, w, h);
        const cut = x + w * (o.cut || .64);
        if (night || dusk) { for (let yy = y + (o.from || 3); yy < ground - 9; yy += 2.6) for (let xx = x + 1; xx < x + w - 1.2; xx += 1.9) if (R() < (dusk ? .16 : .38) * (o.dens || 1)) { c.fillStyle = R() < .82 ? pal.win : '#fff3cf'; c.globalAlpha = xx > cut ? .55 : .95; slab(c, xx, yy, 1, 1.3, .2); } c.globalAlpha = 1; }
        else { c.fillStyle = pal.win; c.globalAlpha = .42; for (let yy = y + (o.from || 3); yy < ground - 5; yy += 2.6) c.fillRect(x + .9, yy, w - 1.8, .75); c.globalAlpha = 1; }
        c.fillStyle = mix(col, pal.tree2, night ? .45 : .3); c.globalAlpha = night ? .55 : .5; c.fillRect(cut, y, w, h + 1); c.globalAlpha = 1; c.restore();
      }
      const B = pal.far2, F = pal.far, a = W < 124 ? x0 + K.back - 6 : x0 + K.back + Math.round(W * .06);
      /* 後排 */
      tower(a - 35, 9, 45, B, 'round', { l: 4.5, r: 4.5, from: 6 });
      tower(a + 17, 9, 65, B, 'flat', { cut: .36 });
      tower(a + 3.5, 5.4, 59, B, 'round', { l: 5, r: 0, from: 7, cut: .8 }); tower(a + 8.9, 5.2, 55, B, 'round', { l: 0, r: 5, from: 7, cut: .5 });
      tower(a - 15, 11, 51, B, 'temple', { from: 11 });
      /* 前排 */
      tower(a - 26, 10, 27, F); tower(a - 46, 9, 21, F);
      tower(a - 5, 6, 46, F, 'gable', { from: 9 }); tower(a + 1, 5.6, 36, F, 'gable', { from: 9 }); tower(a + 6.6, 5.4, 27, F, 'gable', { from: 9 });
      tower(a + 13, 7, 19, F); tower(a + 21, 7.4, 37, F, 'up', { from: 8 }); tower(a + 29.2, 7.4, 37, F, 'down', { from: 8, cut: .4 });
      tower(a + 38, 8, 24, F); tower(a + 48, 10, 16, F);
      /* 左邊遠處的 Williams Tower，頂上有探照燈 */
      const wx = Math.max(2, W < 124 ? 5 : a - 100); tower(wx, 9, 50, F, 'spire', { from: 11 });
      if (night) { c.fillStyle = '#fff3cf'; disc(c, wx + 4.5, ground - 50.4, 1); c.globalAlpha = .16; c.beginPath(); c.moveTo(wx + 4.5, ground - 50.4); c.lineTo(wx + 40, ground - 74); c.lineTo(wx + 44, ground - 66); c.closePath(); c.fill(); c.globalAlpha = 1; }
      if (W > 150) for (let x = 0; x < W; x += 12) if (Math.abs(x - a) > 58 && Math.abs(x - wx) > 13) tower(x + R() * 4, 7 + R() * 6, 9 + R() * 14, R() < .4 ? B : F, 'flat', { dens: .8 });
      /* 橡樹林：一團一團，左上亮、右下暗 */
      const grove = (step, r, lift, col) => { const l = mix(col, pal.grass, .42), blobs = []; for (let x = -4; x < W + 8; x += step) blobs.push([x + R() * 4, r + R() * r * .5, lift + R() * 2.4]); c.save(); c.beginPath(); c.rect(0, 0, W + 1, ground); c.clip(); c.fillStyle = col; for (const [x, q, u] of blobs) { disc(c, x, ground - u, q); c.fillRect(x - q, ground - u, q * 2, u + 1); } c.fillStyle = l; for (const [x, q, u] of blobs) { c.save(); c.beginPath(); c.arc(x, ground - u, q, 0, TAU); c.clip(); c.globalAlpha = .55; disc(c, x - q * .34, ground - u - q * .4, q * .74); c.restore(); } c.restore(); };
      grove(9, 6, 4.4, pal.tree); grove(11, 4.6, 1.4, pal.tree2);
      /* 草地 */
      c.fillStyle = pal.grass; c.fillRect(0, ground - 1.6, W + 1, 3.9);
      c.fillStyle = mix(pal.grass, pal.tree2, .5); c.fillRect(0, ground + 1.5, W + 1, .8);
      c.strokeStyle = mix(pal.grass, '#ffffff', night ? .1 : .3); c.lineWidth = .45; c.lineCap = 'round'; c.beginPath();
      for (let x = 1; x < W; x += 2 + R() * 7) { const q = .8 + R() * 1.1; c.moveTo(x, ground - .4); c.lineTo(x - .5, ground - .4 - q); c.moveTo(x + .5, ground - .4); c.lineTo(x + 1.1, ground - .3 - q); } c.stroke();
      /* 當季的花：春天是德州藍帽花，夏天是向日葵 */
      const [petal, core] = month >= 2 && month <= 3 ? ['#3d5fd6', '#fff6e3'] : month >= 4 && month <= 5 ? ['#e8452c', '#ffcb2e'] : month >= 6 && month <= 8 ? ['#ffcb2e', '#7a3d22'] : month >= 9 && month <= 10 ? ['#f7bd62', '#e8452c'] : ['#e9dcff', '#ffcb2e'];
      for (let x = 3; x < W; x += 9 + R() * 9) {
        if (x > x0 - 4 && x < x0 + K.width + 2 && R() < .8) continue;
        const y = ground - 4.4 - R() * 2; c.strokeStyle = mix(pal.grass, pal.tree2, .4); c.lineWidth = .5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .5, (y + ground) / 2, x, ground); c.stroke();
        c.fillStyle = night ? mix(petal, '#141a44', .38) : petal; for (let i = 0; i < 5; i++) disc(c, x + Math.cos(i / 5 * TAU - 1.57) * 1.05, y + Math.sin(i / 5 * TAU - 1.57) * 1.05, .85); c.fillStyle = core; disc(c, x, y, .72);
      }
    }

    function cloud(c, k) {
      const R = rng(k.k), w = k.w, u = 3 + w * .05, a = w * (.24 + R() * .14), b = w * (.56 + R() * .14), p = w * .15 + R() * .8, q = w * .11 + R() * .6;
      const shape = dy => { slab(c, k.x, k.y - u + dy, w, u, u / 2); disc(c, k.x + a, k.y - u + .3 + dy, p); disc(c, k.x + b, k.y - u + .6 + dy, q); };
      c.fillStyle = pal.cloud2; shape(.7); c.fillStyle = pal.cloud; shape(0);
    }

    function lamp(c) {
      if (pal.dark) {
        /* 月亮：照真的月相 */
        const p = hour > 12 ? (hour - sunT.set) / 13 : (hour + 24 - sunT.set) / 13, q = Math.max(0, Math.min(1, p)), narrow = W < 180, r = 6.2;
        const cx = (narrow ? lerp(.87, .93, q) : lerp(.37, .86, q)) * W, cy = narrow ? top + 4 - Math.sin(Math.PI * q) * 7 : pad + (ground - pad) * .3 - Math.sin(Math.PI * q) * 14, dim = !narrow && cx - r < clear;
        c.fillStyle = mix(pal.sky[1], '#ffffff', .1); disc(c, cx, cy, r);
        const k = Math.cos(TAU * moon), wax = moon < .5;                 // k 是明暗交界線彎的程度
        c.fillStyle = dim ? '#46509a' : '#fff6e3'; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !wax); c.ellipse(cx, cy, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, wax ? k > 0 : k <= 0); c.closePath(); c.fill();
      } else {
        const p = (hour - sunT.rise) / (sunT.set - sunT.rise), q = Math.max(-.05, Math.min(1.05, p)), sky = ground - pad, low = pal.phase !== 'day', r = low ? 9.5 : 7.5;
        const up = Math.sin(Math.PI * Math.max(0, Math.min(1, q))), cx = lerp(.16, .84, q) * W, cy = W < 180 ? lerp(ground - sky * .18, top + 5, up) : ground - sky * (.18 + up * .52);   // 手機上走在數字下面，不跟字打架
        c.fillStyle = low ? '#fff0b8' : '#fffbe0'; c.globalAlpha = .22; disc(c, cx, cy, r + 5); c.globalAlpha = .3; disc(c, cx, cy, r + 2.4); c.globalAlpha = 1; disc(c, cx, cy, r);
      }
    }

    /* 大尾擬椋鳥：停著、飛著 */
    function grackle(c, x, y, fly, up) {
      c.save(); c.translate(x, y); c.lineCap = 'round'; const d = '#2b1f3d', g = '#4a3f78';
      if (!fly) { c.strokeStyle = d; c.lineWidth = .5; c.beginPath(); c.moveTo(4.4, 5.6); c.lineTo(4.2, 7.1); c.moveTo(5.6, 5.6); c.lineTo(5.8, 7.1); c.stroke(); }
      c.fillStyle = d; c.beginPath(); c.moveTo(4.6, 5.4); if (fly) { c.lineTo(-1.6, 4.6); c.lineTo(-1.2, 3.1); } else { c.lineTo(-1.4, 7.6); c.lineTo(-1.9, 6.2); } c.lineTo(3.4, 2.9); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(5, 4, 3, 2, -.35, 0, TAU); c.fill(); const hy = up ? 1.1 : 1.6; disc(c, 7.4, hy + .3, 1.45); c.beginPath(); c.moveTo(8.5, hy - .3); c.lineTo(10.9, hy + .5 - (up ? .5 : 0)); c.lineTo(8.5, hy + 1.1); c.closePath(); c.fill();
      c.fillStyle = g; c.beginPath(); if (fly) { const w = up ? -4 : 3.4; c.moveTo(3, 3.8); c.quadraticCurveTo(2.4, 3.4 + w, 4.4, 3.8 + w); c.quadraticCurveTo(6.4, 3.2 + w * .4, 6.6, 3.6); } else c.ellipse(4.4, 4.1, 2.1, 1.1, -.3, 0, TAU); c.closePath(); c.fill();
      c.fillStyle = '#ffcb2e'; disc(c, 7.8, hy, .46); c.fillStyle = d; disc(c, 7.9, hy, .2); c.restore();
    }

    /* ---- 資料進來 ---- */
    function setDays(d, o) {
      budget = o.budget || 0; today = o.today; logged = o.logged; mood = o.mood || 'open';
      days = d;
      const max = Math.max(1, ...d.map(x => x.total)), room = Math.max(18, Math.min(54, backY() - top));
      scale = Math.min(budget ? Math.min(30, room * .62) / budget : 26 / Math.max(40, max), room / max);
      const seen = new Set(); if (o.swap) crates.clear();
      d.forEach((day, col) => {
        let cum = 0, top = 0;
        day.items.forEach((it, level) => {
          cum += it.amt; const t = snap(Math.max(top + 2, cum * scale)), h = snap(t - top); seen.add(it.id);
          const c = crates.get(it.id), rest = t;
          if (!c) crates.set(it.id, { id: it.id, cat: it.cat, col, level, h, rest, off: o.drop && !reduce.matches && o.drop.has(it.id) ? -(rest > 40 ? 40 : 58) - level * 2 - day.items.length : o.swap && !reduce.matches ? -(5 + level * 4 + col * 1.5) : 0, v: 0, fresh: !o.swap });
          else { if (c.col === col) c.off += (c.rest - rest); else c.off = -30; c.cat = it.cat; c.col = col; c.level = level; c.h = h; c.rest = rest; if (reduce.matches) c.off = 0; }
          top = t;
        });
      });
      for (const [id, c] of crates) if (!seen.has(id)) { puff(x0 + (c.col + .5) * K.slot - 1, backY() - c.rest + c.h / 2, 7, CATS[c.cat]?.lt || '#ffffff'); crates.delete(id); }
      busy(2200); wake();
    }

    /* ---- 小效果 ---- */
    function puff(x, y, n, color = '#e9d6c4', up = 1) {
      if (reduce.matches) return;
      for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - .5) * 8, y, vx: (Math.random() - .5) * 34, vy: -Math.random() * 26 * up, g: 60, life: 420 + Math.random() * 260, c: color, s: .5 + Math.random() * .6 });
      busy(900);
    }
    function confetti() {
      if (reduce.matches) return;
      const cs = Object.values(CATS).map(c => c.c).concat('#ffcb2e', '#fff6e3');
      for (let i = 0; i < 70; i++) parts.push({ x: x0 + Math.random() * K.width, y: backY() - 6 - Math.random() * 10, vx: (Math.random() - .5) * 60, vy: -60 - Math.random() * 60, g: 90, life: 1500 + Math.random() * 900, c: cs[i % cs.length], s: 1.4 + (i % 3) * .5, r: Math.random() * 6, q: 1 });
      busy(2600); wake();
    }
    const thump = (i, f) => { for (let k = 0; k < 7; k++) vsag[k] += f * Math.max(0, 1 - Math.abs(k - i) * .3); };

    function hop(p = 1) {
      if (reduce.matches || me.air || me.held) { feel('happy', 700); return; }
      me.vy = 62 * p; me.air = true; scare(); busy(1500); wake();
    }
    function feel(e, ms = 1200, mouth) { emote = { e, mouth }; emoteT = ms; busy(ms + 200); wake(); }
    function scare() { if (bird.mode === 'sit') { bird.mode = 'fly'; bird.t = 0; bird.vx = 26 + Math.random() * 14; bird.vy = -24; } }

    /* ---- 每一格 ---- */
    function step(dt) {
      const d = dt / 1000; time += dt;
      /* 走進來 */
      if (me.enter > 0) {
        me.enter -= dt; const p = Math.max(0, me.enter / 1500); me.x = -(K.width + 16) * p * p; me.walk += dt / 85;
        me.sway = -1.6 * p; if (me.enter <= 0) { me.x = 0; me.walk = 0; api.arrived?.(); }
      }
      /* 跳、被拎起來 */
      if (me.held) {
        const nx = lerp(me.x, me.tx, Math.min(1, d * 14)), ny = lerp(me.hop, me.ty, Math.min(1, d * 14));
        me.vs += ((me.x - nx) * .9 - me.sway) * d * 90; me.x = nx; me.hop = ny; me.vy = 0; me.air = true; me.walk += dt / 60;
      } else if (me.air) {
        me.vy -= 230 * d; me.hop += me.vy * d; me.x = lerp(me.x, 0, Math.min(1, d * 7));
        if (me.hop <= 0) {
          const hit = Math.min(2.4, -me.vy / 62); me.hop = 0; me.vy = 0; me.air = false; me.walk = 0; me.x = Math.abs(me.x) < 1 ? 0 : me.x;
          for (let i = 0; i < 7; i++) vsag[i] += 26 * hit; puff(x0 + 8 + me.x, ground - 1, 5, '#e9d6c4', .7); puff(x0 + K.width - 12 + me.x, ground - 1, 5, '#e9d6c4', .7);
          if (hit > 1.25) feel('squeeze', 420, 'flat'); api.landed?.(hit);
        }
      } else if (me.x && me.enter <= 0) { me.x = lerp(me.x, 0, Math.min(1, d * 6)); me.walk += dt / 90; if (Math.abs(me.x) < .6) { me.x = 0; me.walk = 0; } busy(300); }
      me.vs += -me.sway * 130 * d - me.vs * 7 * d; me.sway += me.vs * d;
      /* 背：每一格是一個彈簧，越重陷越深 */
      for (let i = 0; i < 7; i++) {
        const r = budget ? days[i].total / budget : 0, load = r > 1.5 ? 3 : r > 1 ? 2 : r > .75 ? 1 : 0;
        vsag[i] += ((load - sag[i]) * 210 - vsag[i] * 13) * d; sag[i] = Math.max(-1.4, Math.min(3.4, sag[i] + vsag[i] * d));
      }
      /* 箱子落下 */
      for (const c of crates.values()) {
        if (c.off < 0) {
          c.v += 300 * d; c.off += c.v * d; busy(200);
          if (c.off >= 0) {
            c.off = 0;
            if (c.v > 50) { thump(c.col, Math.min(60, c.v * .36)); puff(x0 + (c.col + .5) * K.slot - 1, backY() - c.rest + c.h, 6, CATS[c.cat]?.lt); scare(); if (c.fresh) { c.fresh = false; api.dropped?.(c.id); } c.v = -c.v * .2; c.off = -.01; } else c.v = 0;
          }
        } else if (c.off > 0) { c.off = c.off < .5 ? 0 : c.off * Math.pow(.001, d * 2); busy(200); } else c.fresh = false;
      }
      hist.unshift([time, me.hop]); while (hist.length > 60) hist.pop();
      /* 表情 */
      if (emoteT > 0) { emoteT -= dt; if (emoteT <= 0) emote = null; }
      blink -= dt; if (blink < -130) blink = 2400 + Math.random() * 3800;
      idleLook -= dt; if (idleLook < 0) { idleLook = 2600 + Math.random() * 4200; if (!api.pointerNear?.()) look = Math.random() < .5 ? [0, 0] : [Math.random() < .5 ? -1 : 1, Math.random() < .3 ? -1 : 0]; }
      flagT += dt; flagUp = lerp(flagUp, logged ? 1 : 0, Math.min(1, d * 9)); sweat = (sweat + d * 5) % 9;
      /* 天上 */
      if (!reduce.matches) {
        for (const c of clouds) { c.x += c.v * d; if (c.x > W + 4) { c.x = -c.w - 4; } }
        if ((pal.phase === 'dusk' || (pal.dark && hour > 12 && hour < sunT.set + 1.2)) && bats.length < 14 && Math.random() < d * .9) bats.push({ x: W + 4 + Math.random() * 20, y: pad + 26 + Math.random() * 26, v: 9 + Math.random() * 8, p: Math.random() * 6 });
      }
      for (let i = bats.length; i--;) { const b = bats[i]; b.x -= b.v * d; b.p += d * 9; if (b.x < -6) bats.splice(i, 1); }
      for (let i = parts.length; i--;) { const p = parts[i]; p.life -= dt; p.vy += p.g * d; p.x += p.vx * d; p.y += p.vy * d; if (p.y > ground - 1) { p.y = ground - 1; p.vy = 0; p.vx *= .8; } if (p.life <= 0) parts.splice(i, 1); }
      if (emote === null && isAsleep() && Math.random() < d * .9 && !reduce.matches) parts.push({ x: x0 + K.back + 14, y: backY() - 12, vx: 3, vy: -7, g: 0, life: 2000, z: 1, c: '#fff6e3' });
      /* 大尾擬椋鳥，休士頓停車場的常客，喜歡停在最高的那疊上面 */
      if (!reduce.matches) birdStep(dt, d);
    }
    const isAsleep = () => hour < 6 && time > 12000;

    function perch() {
      let best = 0, col = 3;
      for (const c of crates.values()) if (c.rest > best && backY() - c.rest - 8 >= top) { best = c.rest; col = c.col; }   // 太高的不停，會踩到上面的字
      return [x0 + col * K.slot + 1, backY() - best - 7 + Math.round(sag[col])];
    }
    function birdStep(dt, d) {
      bird.t += dt;
      if (bird.mode === 'away') { if (bird.t > 7000 && !pal.dark && me.enter <= 0 && !me.air) { const [px, py] = perch(); Object.assign(bird, { mode: 'come', t: 0, x: -12, y: py - 9, px, py }); } }
      else if (bird.mode === 'come') { const [px, py] = perch(), t = Math.min(1, bird.t / 1900), e = 1 - (1 - t) ** 2; bird.x = lerp(-12, px, e); bird.y = lerp(py - 9, py, t * t); busy(200); if (t >= 1) { bird.mode = 'sit'; bird.t = 0; } }
      else if (bird.mode === 'sit') { const [px, py] = perch(); bird.x = px; bird.y = py; if (bird.t > 24000) scare(); }
      else if (bird.mode === 'fly') { bird.vy -= 10 * d; bird.x += bird.vx * d; bird.y += bird.vy * d; busy(200); if (bird.y < -10 || bird.x > W + 12) { bird.mode = 'away'; bird.t = 0; } }
    }

    /* ---- 畫 ---- */
    function draw() {
      if (!bufSky) return; const c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(bufSky, 0, 0); c.setTransform(Z, 0, 0, Z, 0, 0);
      if (pal.dark) { const R = rng(5); for (let i = 0; i < W * .5; i++) { const x = R() * W, y = R() * ground * .62, tw = R(), big = tw > .82; c.fillStyle = big ? '#fff6e3' : '#9aa2d6'; c.globalAlpha = big ? .6 + Math.sin(time / 700 + i) * .4 : .8; disc(c, x, y, big ? .42 : .26); } c.globalAlpha = 1; }
      lamp(c); clouds.forEach(k => cloud(c, k));
      if (pal.dark) { const p = (time / 60000 + .3) % 1; c.fillStyle = '#fff'; disc(c, p * (W + 20) - 10, 30 - Math.sin(p * Math.PI) * 18, .4); }
      c.fillStyle = pal.dark ? '#5b63a6' : '#4a2346';
      bats.forEach(b => { const x = b.x, y = b.y + Math.sin(b.p * .7) * 2, w = Math.sin(b.p * 2) * 1.3; c.beginPath(); c.moveTo(x, y - w); c.quadraticCurveTo(x + 1, y - .3, x + 1.7, y - .5); c.quadraticCurveTo(x + 2.4, y - .3, x + 3.4, y - w); c.quadraticCurveTo(x + 2.7, y + .6, x + 1.7, y + .9); c.quadraticCurveTo(x + .7, y + .6, x, y - w); c.fill(); });
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bufCity, 0, 0); c.setTransform(Z, 0, 0, Z, 0, 0);

      const X = snap(x0 + me.x), hop = snap(me.hop), by = snap(backY() - hop);
      if (sel >= 0) { c.fillStyle = '#ffffff'; c.globalAlpha = pal.dark ? .16 : .36; slab(c, x0 + sel * K.slot, Math.max(pad, top * .82), K.slot, ground - 1.6 - Math.max(pad, top * .82), [2, 2, 0, 0]); c.globalAlpha = 1; }
      if (budget) { const y = snap(backY() - budget * scale); c.strokeStyle = pal.dark ? '#fff6e3' : '#2e1020'; c.lineWidth = snap(.5); c.lineCap = 'round'; c.setLineDash([1.6, 2]); c.beginPath(); c.moveTo(x0 - 2, y); c.lineTo(x0 + K.width + 2, y); c.stroke(); c.setLineDash([]); }
      /* 影子 */
      c.fillStyle = 'rgba(20,30,40,.3)'; const sh = Math.min(20, me.hop / 2.4); c.beginPath(); c.ellipse(X + K.width / 2, ground + .1, K.width / 2 + 1 - sh, 1.1, 0, 0, TAU); c.fill();

      const list = [...crates.values()].sort((a, b) => a.col - b.col || a.level - b.level);
      let prev = [0, -1];
      for (const q of list) {
        const lagT = time - (q.level + 1) * 26; let lh = me.hop;
        for (const p of hist) if (p[0] <= lagT) { lh = p[1]; break; }
        if (prev[1] !== q.col) prev = [me.hop, q.col];
        const h = Math.max(prev[0], lh); prev[0] = h;
        c.drawImage(stamp(q.cat, q.h), snap(X + q.col * K.slot + .5 + me.sway * (q.level + 1) * .55), snap(backY() - q.rest + Math.round(sag[q.col]) + q.off - h), CW, q.h);
      }

      const legs = Array.from({ length: 7 }, (_, i) => me.held ? [0, 1, 2, 1][Math.floor(me.walk + i * 1.7) % 4] : me.air ? (i % 2 ? 1 : 2) : me.walk ? [0, 2, 1, 0][Math.floor(me.walk + i * 1.3) % 4] : 0);
      const over = budget && today >= 0 && days[today]?.total > budget;
      let eyes = mood, mouth = '';
      if (isAsleep()) eyes = 'shut';
      if (over && !emote) { eyes = 'tired'; mouth = 'wave'; }
      if (emote) { eyes = emote.e; mouth = emote.mouth || ''; }
      if (me.held) { eyes = 'wide'; mouth = 'o'; }
      if (blink < 0 && (eyes === 'open' || eyes === 'tired' || eyes === 'wide')) eyes = 'shut';
      c.save(); c.translate(X, by);
      const p = kuai(c, 0, 0, { sag, legs, eyes, mouth, lookX: look[0], lookY: look[1], flag: flagUp > .5, flagUp: flagUp > .5 && flagUp < .85 ? 1 : 0, flagWave: Math.floor(flagT / 460) % 3 === 0, tail: Math.floor(flagT / 340) % 4 === 0 ? 1 : 0, hat: hat && HATS[hat], headY: isAsleep() ? 2 : 0 });
      if (over && !me.held) { c.fillStyle = '#d6ecff'; const q = sweat | 0; if (q < 6) { c.fillRect(p.hx - 2, Math.round(p.hy) + 3 + q, 1, 2); c.fillRect(p.hx + K.head + 1, Math.round(p.hy) + 1 + ((q + 3) % 6), 1, 2); } }
      c.restore();

      if (bird.mode === 'sit') grackle(c, bird.x, snap(bird.y - me.hop), false, bird.t % 3400 < 180);
      else if (bird.mode === 'come' || bird.mode === 'fly') grackle(c, bird.x, bird.y, true, Math.floor(bird.t / 110) % 2);
      for (const q of parts) {
        c.fillStyle = q.c; c.globalAlpha = Math.min(1, q.life / 220);
        if (q.z) { c.strokeStyle = q.c; c.lineWidth = .7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + 2.4, q.y); c.lineTo(q.x, q.y + 2.6); c.lineTo(q.x + 2.4, q.y + 2.6); c.stroke(); }
        else if (q.q) { c.save(); c.translate(q.x, q.y); c.rotate(q.r + time / 260); c.scale(1, .35 + Math.abs(Math.sin(time / 180 + q.r)) * .65); slab(c, -q.s / 2, -q.s / 2, q.s, q.s, .35); c.restore(); }
        else disc(c, q.x, q.y, q.s);
      }
      c.globalAlpha = 1;
    }
    function stamp(cat, h) {
      const k = cat + h; let s = stamps.get(k);
      if (!s) { s = Object.assign(document.createElement('canvas'), { width: Math.round(CW * Z), height: Math.max(1, Math.round(h * Z)) }); const c = s.getContext('2d'); c.scale(Z, Z); Art.block(c, cat, CW, h); stamps.set(k, s); }
      return s;
    }

    /* ---- 迴圈：有事忙的時候 30fps，閒著的時候 8fps，看不到就停 ---- */
    function loop(ts) {
      raf = 0; if (!visible || document.hidden) return;
      const gap = time < busyUntil || me.air || me.held || me.enter > 0 || parts.length ? 30 : 125;
      const dt = ts - last;
      if (dt >= gap - 4) { last = ts; let left = Math.min(dt, 400); while (left > 0) { step(Math.min(left, 32)); left -= 32; } draw(); }
      raf = requestAnimationFrame(loop);
    }
    function wake() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    document.addEventListener('visibilitychange', wake);
    new IntersectionObserver(e => { visible = e[0].isIntersecting; wake(); }, { rootMargin: '40px' }).observe(cv);

    /* ---- 手指 ---- */
    let down = null, hold = 0, tap = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / S, (e.clientY - r.top) / S]; };
    const onMe = ([x, y]) => x > x0 + me.x - 5 && x < x0 + me.x + K.width + 3 && y > backY() - K.headUp - 8 && y < ground + 2;
    cv.addEventListener('pointerdown', e => {
      const p = pos(e); if (!onMe(p)) { const c = Math.floor((p[0] - x0) / K.slot); tap = c >= 0 && c < 7 && p[1] > top ? { c, p } : null; return; }
      down = { p, moved: 0, last: p, id: e.pointerId }; clearTimeout(hold);
      hold = setTimeout(() => { if (down && down.moved < 4 && !reduce.matches) { me.held = true; me.tx = me.x; me.ty = 6; down.grab = [down.last[0] - me.x, down.last[1] + 6]; try { cv.setPointerCapture(down.id); } catch { } scare(); api.lifted?.(); wake(); } }, 230);
    });
    cv.addEventListener('pointermove', e => {
      const p = pos(e);
      look = [p[0] < x0 + K.back + 2 ? -1 : p[0] > x0 + K.width + 4 ? 1 : 0, p[1] < backY() - 12 ? -1 : p[1] > backY() + 6 ? 1 : 0]; idleLook = 2500; busy(200);
      if (!down) return;
      down.moved += Math.abs(p[0] - down.last[0]) + Math.abs(p[1] - down.last[1]); down.last = p;
      if (me.held) { me.tx = Math.max(-x0 - 20, Math.min(W - x0 - K.width + 20, p[0] - down.grab[0])); me.ty = Math.max(0, Math.min(backY() - 24, down.grab[1] - p[1])); }
      else if (down.moved > 7 && !down.pet) { down.pet = true; clearTimeout(hold); feel('happy', 1400, 'smile'); api.petted?.(); }
      else if (down.pet) { emoteT = 900; }
    });
    const up = e => {
      clearTimeout(hold); if (!down) { if (tap && e && Math.hypot(pos(e)[0] - tap.p[0], pos(e)[1] - tap.p[1]) < 3) api.tapDay?.(tap.c); tap = null; return; }
      const d = down; down = null;
      if (me.held) { me.held = false; me.air = true; me.vy = 0; busy(1500); wake(); }
      else if (!d.pet) { hop(1); api.poked?.(); }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', () => { tap = null; clearTimeout(hold); if (me.held) up(); down = null; });
    cv.addEventListener('touchmove', e => { if (me.held && e.cancelable) e.preventDefault(); }, { passive: false });
    cv.addEventListener('contextmenu', e => e.preventDefault());

    return {
      layout, geom, setDays, hop, feel, confetti, wake,
      enter() { if (reduce.matches) { api.arrived?.(); return; } me.enter = 1500; me.x = -(K.width + 16); busy(1700); wake(); },
      select(i) { sel = i; busy(100); wake(); draw(); },
      setHat(h) { hat = h || null; busy(100); draw(); },
      setClear(u) { if (u !== clear) { clear = u; draw(); } },              // 左上角的數字佔到哪一格
      setClock(o) { hour = o.hour; sunT = sun(o.day, o.dst); month = o.month; moon = o.moon; pal = palette(hour, sunT); paint(); draw(); return pal; },
      look(x, y) { look = [x, y]; idleLook = 1600; },
      get phase() { return pal.phase; }, get dark() { return pal.dark; }, get asleep() { return isAsleep(); },
    };
  }

  return { create, sun };
})();
