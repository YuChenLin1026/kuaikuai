/* 塊塊本人。整個網站只有牠（和牠的帽子）是像素：全部是下面這些程式碼一格一格填出來的，沒有圖檔。 */
const PX = (() => {
  const PAL = {
    k: '#2e1020', w: '#fff6e3', e: '#cdbcae', y: '#ffcb2e', Y: '#ffe88f',
    o: '#dd9034', O: '#f7bd62', r: '#e8452c', R: '#a82a1c', l: '#ff8a6b',
    g: '#2f8e55', G: '#8bcb78', n: '#1b5c3a', b: '#2d63d2', B: '#bfd9ff', d: '#183a86',
    p: '#f083ae', P: '#ffd3e3', q: '#b93f74', v: '#7f5bc4', V: '#d8c6ff', u: '#4a2f86',
    m: '#7a3d22', M: '#c4854e', t: '#119c9b', h: '#efa51c', H: '#c67f12',
  };

  const grid = t => t.trim().split('\n').map(r => r.trim());

  function sprite(ctx, g, x, y, pal = PAL, flip) {
    for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) {
      const c = pal[g[j][flip ? g[j].length - 1 - i : i]];
      if (c) { ctx.fillStyle = c; ctx.fillRect(x + i, y + j, 1, 1); }
    }
  }

  /* 撿到的帽子，戴在頭上 */
  const HATS = {
    cowboy: { x: -2, y: -8, flag: 0, g: grid(`
........mm...mm.......
.......mMMmmmMMm......
.......mMMMMMMMm......
.......mMMMMMMMm......
.......rrrrrrrrr......
m......mMMMMMMMm.....m
mmMMMMMMMMMMMMMMMMMMmm
..mmmmmmmmmmmmmmmmmm..`) },
    shades: { x: 1, y: 6, flag: 1, g: grid(`
kkkkkkkkkkkkkkkkk
..kkBkkk.kkBkkk..
..kkkkkk.kkkkkk..
...kkkk...kkkk...`) },
    helmet: { x: -4, y: -6, flag: 0, g: grid(`
........wwwwwwwwww........
.....www..........www.....
...ww................ww...
..w..BB................w..
..w.BB..................w.
.w..B...................w.
.w......................w.
w........................w
w........................w
w........................w
w........................w
w........................w
w........................w
w........................w
.w......................w.
.w......................w.
.w......................w.
..w....................w..
..ww..................ww..
...wwww............wwww...
...eewwwwwwwwwwwwwwwwee...
....eerrreeeeeeeebbbee....`) },
    bonnet: { x: 1, y: -5, flag: 0, g: grid(`
...b....w....b..
..bbb..bbb..bbb.
.wbbbwbbbbbwbbbw
.bbbbbbbbbbbbbbb
gGgGGgGgGGgGgGGg
.gggggggggggggg.`) },
    cap: { x: -1, y: -6, flag: 0, g: grid(`
.........oo.............
.....ddddddddd..........
...dddddddddddddd.......
..ddddddooddddddd.......
..ddddoooooodddddd......
..dddddooooddddddddooooo
..................ooooo.`) },
    grad: { x: -2, y: -7, flag: 0, g: grid(`
.........kkkk.........
.....kkkkkkkkkkkk.....
.kkkkkkkkkkkkkkkkkkkk.
.....kkkkkkkkkkkk..y..
....uukkkkkkkkkkuu.y..
....uuuuuuuuuuuuuu.y..
....uuuuuuuuuuuuuu.yy.`) },
  };

  /* ---------- 塊塊 ----------
     原點 (x,y) 是背的左上角。背有 7 格，一格一天，每格下面一隻腳。 */
  const K = { slot: 10, body: 11, leg: 5, head: 18, headUp: 9 };
  K.stand = K.body + K.leg;
  K.size = slot => { K.slot = slot; K.back = slot * 7; K.width = K.back + K.head; }; K.size(K.slot);     // 手機橫放時身體拉長，一天才夠寬、按得到

  const EYES = {
    open:  (R, k, dx, dy) => { R(k, dx, dy, 2, 4); R('#fff', dx + 1, dy, 1, 1); },
    wide:  (R, k, dx, dy) => { R(k, dx - 1, dy - 1, 4, 5); R('#fff', dx + 1, dy, 1, 2); },
    shut:  (R, k, dx, dy) => { R(k, dx - 1, dy + 2, 4, 1); },
    happy: (R, k, dx, dy) => { R(k, dx - 1, dy + 2, 1, 1); R(k, dx, dy + 1, 2, 1); R(k, dx + 2, dy + 2, 1, 1); },
    tired: (R, k, dx, dy) => { R(k, dx, dy + 1, 2, 3); R('#efa51c', dx - 1, dy, 4, 1); },
    squeeze: (R, k, dx, dy, s) => { const a = s ? 2 : 0; R(k, dx + a, dy, 1, 1); R(k, dx + 1, dy + 1, 1, 1); R(k, dx + a, dy + 2, 1, 1); if (!s) { } },
  };

  function kuai(ctx, x, y, st = {}) {
    const { sag = [], legs = [], eyes = 'open', lookX = 0, lookY = 0, flag = 1, flagUp = 0, flagWave = 0, mouth = '', cheek = 1, headY = 0, tail = 0, hat, tint } = st;
    const Y = '#ffcb2e', LT = '#ffe88f', SH = '#efa51c', DK = '#c67f12', INK = '#2e1020';
    const R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
    const s = i => Math.round(sag[Math.max(0, Math.min(6, i))] || 0);

    /* 尾巴 */
    R(SH, -2, 2 + s(0) - tail, 2, 3); R(Y, -3, 0 + s(0) - tail, 2, 3);
    /* 腳 */
    for (let i = 0; i < 7; i++) {
      const L = legs[i] || 0, a = i * K.slot + Math.round(K.slot / 2) - 2, top = K.body + s(i), len = K.leg - s(i) - L;
      R(i % 2 ? SH : '#f7b524', a, top, 4, Math.max(1, len - 1));
      R(DK, a, top + Math.max(1, len - 1), 5, 1);
    }
    /* 身體，一格一格，重的那格會陷下去 */
    for (let i = 0; i < 7; i++) {
      const a = i * K.slot, d = s(i), w = i === 6 ? K.slot + 2 : K.slot;
      R(Y, a, d, w, K.body);
      R(SH, a, d + K.body - 2, w, 2);
      R(LT, a, d, w, 1);
      if (i) R(SH, a, d + 1, 1, 2);
    }
    R(Y, 0, s(0), 1, 1);
    /* 頭 */
    const hx = K.back, hy = -K.headUp + headY + s(6) * .5, hh = K.headUp + K.body;
    R(Y, hx, hy + 1, K.head, hh - 2);
    R(Y, hx + 1, hy, K.head - 2, hh);
    R(SH, hx + 1, hy + hh - 2, K.head - 2, 2); R(SH, hx, hy + hh - 3, 1, 2); R(SH, hx + K.head - 1, hy + hh - 4, 1, 3);
    R(LT, hx + 1, hy, K.head - 2, 1); R(LT, hx, hy + 1, 1, 3);
    /* 信箱旗：今天記過帳就豎起來，還沒記就垂在頭上 */
    const ax = hx + 4;
    if (!hat || hat.flag) {
      if (flag) { R(DK, ax, hy - 5 - flagUp, 1, 5 + flagUp); R('#e8452c', ax + 1, hy - 5 - flagUp, 4, 3); R('#ff9270', ax + 1, hy - 5 - flagUp, 4, 1); if (flagWave) R('#a82a1c', ax + 3, hy - 4 - flagUp, 1, 2); }
      else { R(DK, ax - 5, hy - 1, 6, 1); R('#e8452c', ax - 8, hy - 1, 3, 4); R('#ff9270', ax - 8, hy - 1, 3, 1); }
    }
    /* 臉 */
    const ex = hx + 5 + lookX, ey = hy + 7 + lookY;
    const E = EYES[eyes] || EYES.open;
    E(R, INK, ex, ey, 0); E(R, INK, ex + 7, ey, 1);
    if (cheek) { R('#ff9a52', ex - 2, ey + 6, 3, 1); R('#ff9a52', ex + 8, ey + 6, 2, 1); }
    if (mouth === 'o') { R(INK, ex + 3, ey + 5, 3, 3); R('#e8452c', ex + 3, ey + 7, 3, 1); }
    else if (mouth === 'smile') { R(INK, ex + 2, ey + 5, 1, 1); R(INK, ex + 3, ey + 6, 3, 1); R(INK, ex + 6, ey + 5, 1, 1); }
    else if (mouth === 'flat') R(INK, ex + 3, ey + 6, 3, 1);
    else if (mouth === 'wave') { R(INK, ex + 2, ey + 6, 1, 1); R(INK, ex + 3, ey + 5, 1, 1); R(INK, ex + 4, ey + 6, 1, 1); R(INK, ex + 5, ey + 5, 1, 1); R(INK, ex + 6, ey + 6, 1, 1); }
    if (hat) sprite(ctx, hat.g, Math.round(x + hx + hat.x), Math.round(y + hy + hat.y));
    return { hx, hy };
  }

  return { PAL, K, HATS, grid, sprite, kuai };
})();
