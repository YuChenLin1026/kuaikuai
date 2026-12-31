/* 塊塊以外的所有圖：平滑的向量插畫。
   花掉的每樣東西都長著跟塊塊一樣的短腿，金額越大長得越高（或越長）。光從左上角來。 */
const Art = (() => {
  /* 八種花費。c 是積木的顏色，ink 是上面的字，lt/dk 是花紋的淺色和深色 */
  const CATS = {
    food:    { c: '#f0603f', ink: '#2e1020', lt: '#ff8f6b', dk: '#c9402a' },
    drink:   { c: '#8a4b2a', ink: '#fff6e3', lt: '#a9653c', dk: '#6c3719'},
    grocery: { c: '#63bd78', ink: '#2e1020', lt: '#9bdb9e', dk: '#2f8c54' },
    move:    { c: '#5d9cf2', ink: '#2e1020', lt: '#b5d6ff', dk: '#2a63c4' },
    shop:    { c: '#f79dc1', ink: '#2e1020', lt: '#ffc9de', dk: '#d85f92' },
    fun:     { c: '#b394ee', ink: '#2e1020', lt: '#dccbff', dk: '#7a55c2' },
    misc:    { c: '#fff8ec', ink: '#2e1020', lt: '#ffffff', dk: '#a9c4de' },
    home:    { c: '#4f3268', ink: '#fff6e3', lt: '#7a5796', dk: '#ffcb2e' },
  };
  const KEYS = Object.keys(CATS);
  const INK = '#2e1020', CREAM = '#fff6e3';

  /* ---------- 畫圖的小工具（座標：腳底是 y=0，往上是負的） ---------- */
  const n = v => Math.round(v * 10) / 10;
  const R = (x, y, w, h, f, r = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"${r ? ` rx="${r}"` : ''}/>`;
  const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const C = (x, y, r, f) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${f}"/>`;
  /* 塊塊的腳：一根短腿，加一片往前凸一點的鞋底 */
  const legs = (...xs) => xs.map((x, i) => `<g class="leg" style="--n:${i}">${R(x, -15, 10, 12, i % 2 ? '#efa51c' : '#f7b524', 1)}${R(x, -4.5, 13, 4.5, '#c67f12', 1.5)}</g>`).join('');

  const THING = {
    /* 漢堡：越貴肉越多片 */
    food(k) {
      const nP = 1 + k; let y = -12, s = legs(13, 35, 57, 79);
      s += P(`M3 ${y - 17}H99V${y - 9}Q99 ${y} 88 ${y}H14Q3 ${y} 3 ${y - 9}Z`, '#f5a13d') + P(`M76 ${y - 17}H99V${y - 9}Q99 ${y} 88 ${y}H76Z`, '#dd8226'); y -= 16;
      s += P(`M-1 ${y}Q-3 ${y - 8} 6 ${y - 8}H96Q105 ${y - 8} 103 ${y}Q97 ${y + 7} 90 ${y + 1}Q82 ${y - 3} 75 ${y + 3}Q67 ${y + 8} 60 ${y + 1}Q52 ${y - 3} 45 ${y + 3}Q37 ${y + 8} 30 ${y + 1}Q22 ${y - 3} 15 ${y + 3}Q6 ${y + 7} -1 ${y}Z`, '#7fd07a'); y -= 7;
      for (let i = 0; i < nP; i++) {
        s += R(0, y - 14, 102, 15, '#7c3522', 7) + P(`M74 ${y - 14}H95Q102 ${y - 14} 102 ${y - 6.5}Q102 ${y + 1} 95 ${y + 1}H74Z`, '#5b2116'); y -= 13;
        const a = i % 2 ? 58 : 18; s += R(1, y - 5, 100, 6, '#ffd957', 2) + P(`M${a} ${y}H${a + 28}L${a + 15} ${y + 10}Q${a + 13} ${y + 11.5} ${a + 11} ${y + 9.5}Z`, '#ffd957'); y -= 4;
      }
      s += P(`M2 ${y}C2 ${y - 46} 100 ${y - 46} 100 ${y}Q100 ${y + 3} 96 ${y + 3}H6Q2 ${y + 3} 2 ${y}Z`, '#ffb651') + P(`M64 ${y - 33.4}C86 ${y - 29} 100 ${y - 17} 100 ${y}Q100 ${y + 3} 96 ${y + 3}H78C84 ${y - 12} 78 ${y - 26} 64 ${y - 33.4}Z`, '#ea9330');
      s += [[24, -17, -30], [40, -25, -12], [38, -11, 10], [58, -19, 14], [70, -10, 24]].map(([a, b, t]) => `<ellipse cx="${a}" cy="${y + b}" rx="3.6" ry="2.1" fill="${CREAM}" transform="rotate(${t} ${a} ${y + b})"/>`).join('');
      return [102, 15 + 16 + 8 + nP * 17 + 35, s, -1];
    },
    /* 黑糖珍奶：越貴杯子越高 */
    drink(k) {
      const H = 62 + k * 20, T = -12 - H, x = (t, side) => side ? 66 - 8 * t : 8 * t;            // t：0 在杯口、1 在杯底
      let s = legs(17, 38);
      s += P(`M0 ${T}H66L${59} -20Q58 -12 50 -12H16Q8 -12 7 -20Z`, '#f6d3a4');
      const flame = (a, w, top, c) => P(`M${a} -12C${a - 2} ${top + 26} ${a + w * .2} ${top + 18} ${a + w * .35} ${top}C${a + w * .7} ${top + 16} ${a + w * .62} ${top + 30} ${a + w} -12Z`, c);
      s += flame(8, 17, T + 18, '#b4683a') + flame(20, 20, T + 30, '#9a5230') + flame(36, 18, T + 12, '#a55c34');
      s += P(`M46 ${T}H66L59 -20Q58 -12 50 -12H42Z`, 'rgba(110,48,18,.22)');
      s += [[15, -19], [26, -18], [37, -19], [48, -18.5], [20, -28], [31.5, -28], [43, -28.5], [14, -35], [52, -34]].map(([a, b]) => C(a, b, 5.6, '#3b1612') + C(a - 1.7, b - 1.9, 1.3, '#8b5344')).join('');
      s += P(`M35 ${T - 4}L41 ${T - 35}L53 ${T - 30}L48 ${T - 4}Z`, '#e8452c') + P(`M35 ${T - 4}L41 ${T - 35}L45 ${T - 33.4}L39.6 ${T - 4}Z`, '#ff7f5f');
      s += R(-4, T - 7, 74, 9, CREAM, 3) + R(46, T - 7, 24, 9, '#ecd9c2', 3);
      return [66, 12 + H + 35, s, -4];
    },
    /* 青江菜：越貴越大棵 */
    grocery(k) {
      const u = 1 + k * .16, q = (a, b) => `${n(50 + (a - 50) * u)} ${n(-12 + (b + 12) * u)}`;
      let s = legs(26, 45, 64);
      s += P(`M${q(40, -34)}C${q(8, -42)} ${q(-12, -78)} ${q(6, -106)}C${q(10, -112)} ${q(20, -110)} ${q(27, -102)}C${q(42, -86)} ${q(48, -60)} ${q(46, -34)}Z`, '#2b8a51');
      s += P(`M${q(60, -34)}C${q(92, -42)} ${q(112, -78)} ${q(94, -106)}C${q(90, -112)} ${q(80, -110)} ${q(73, -102)}C${q(58, -86)} ${q(52, -60)} ${q(54, -34)}Z`, '#1d6d3f');
      s += L(`M${q(38, -42)}Q${q(24, -66)} ${q(14, -92)}`, '#d9efc0', 5 * u) + L(`M${q(62, -42)}Q${q(76, -66)} ${q(86, -92)}`, '#b9dca3', 5 * u);
      s += P(`M${q(50, -30)}C${q(20, -52)} ${q(18, -112)} ${q(42, -128)}Q${q(50, -133)} ${q(58, -128)}C${q(82, -112)} ${q(80, -52)} ${q(50, -30)}Z`, '#3fa865') + P(`M${q(50, -30)}V${n(-12 - 119 * u)}Q${q(54, -131)} ${q(58, -128)}C${q(82, -112)} ${q(80, -52)} ${q(50, -30)}Z`, '#2f9457');
      s += L(`M${q(50, -44)}V${n(-12 - 104 * u)}`, '#eef8dc', 6.5 * u) + L(`M${q(50, -72)}L${q(36, -88)}M${q(50, -72)}L${q(64, -88)}M${q(50, -92)}L${q(39, -105)}M${q(50, -92)}L${q(61, -105)}`, '#cfeab5', 3 * u);
      s += P(`M${q(33, -62)}C${q(28, -44)} ${q(16, -34)} ${q(18, -22)}Q${q(20, -12)} ${q(34, -12)}H${n(50 + 16 * u)}Q${q(80, -12)} ${q(82, -22)}C${q(84, -34)} ${q(72, -44)} ${q(67, -62)}Q${q(50, -44)} ${q(33, -62)}Z`, '#e3f3cb');
      s += P(`M${q(58, -52)}Q${q(63, -56)} ${q(67, -62)}C${q(72, -44)} ${q(84, -34)} ${q(82, -22)}Q${q(80, -12)} ${q(66, -12)}H${n(50 + 4 * u)}C${q(66, -20)} ${q(64, -38)} ${q(58, -52)}Z`, '#c5e2a5');
      s += P(`M${q(40, -58)}C${q(38, -36)} ${q(28, -14)} ${q(48, -12)}C${q(68, -12)} ${q(60, -36)} ${q(59, -58)}Q${q(50, -46)} ${q(40, -58)}Z`, '#f7fcec');
      return [100 * u, 12 + 122 * u, s, n(50 - 50 * u)];
    },
    /* 公車：越貴越長 */
    move(k) {
      const w = 122 + k * 28, T = -80, cols = 3 + k; let s = '';
      s += legs(...Array.from({ length: 5 + k }, (_, i) => 10 + i * (w - 32) / (4 + k)));
      s += R(w * .22, T - 6, w * .3, 10, '#dccfc6', 3);
      s += P(`M10 ${T}H${w - 16}Q${w - 5} ${T} ${w - 3} ${T + 12}L${w} -30V-19Q${w} -12 ${w - 7} -12H7Q0 -12 0 -19V${T + 10}Q0 ${T} 10 ${T}Z`, '#fffaf0');
      s += P(`M0 -37H${n(w - .8)}L${w} -30V-19Q${w} -12 ${w - 7} -12H7Q0 -12 0 -19Z`, '#2458c8') + R(0, -43, w - 1.4, 6, '#e8452c');
      const gw = (w - 52) / cols;
      for (let i = 0; i < cols; i++) { const x = 9 + i * gw; s += R(x, T + 9, gw - 6, 23, '#2b3b72', 3) + P(`M${n(x + 4)} ${T + 32}L${n(x + 15)} ${T + 9}H${n(x + 22)}L${n(x + 11)} ${T + 32}Z`, '#5a71b5'); }
      s += R(w - 45, T + 9, 18, 59, '#2b3b72', 3) + R(w - 36.8, T + 9, 1.8, 59, '#fffaf0');
      s += P(`M${w - 21} ${T + 9}H${w - 13}Q${w - 9} ${T + 9} ${w - 8} ${T + 13}L${n(w - 3.6)} ${T + 32}H${w - 21}Z`, '#2b3b72');
      s += R(w - 9, -29, 9, 8, '#ffd957', 3) + R(0, -29, 5, 9, '#e8452c', 2);
      return [w, 86, s, 0];
    },
    /* 購物袋：越貴越高 */
    shop(k) {
      const H = 64 + k * 19, T = -12 - H; let s = legs(10, 31, 52, 72);
      s += P(`M66 ${T}L86 ${T + 7}V-19L66 -12Z`, '#a82458') + P(`M66 ${T}L77 ${T + 4}V-16L66 -12Z`, '#c0336a');
      s += P(`M12 ${T + 6}L18 ${T - 13}L31 ${T - 3}L41 ${T - 17}L53 ${T - 3}L62 ${T - 12}L69 ${T + 6}Z`, '#ffe9a8') + P(`M41 ${T - 17}L53 ${T - 3}L62 ${T - 12}L69 ${T + 6}H36Z`, '#f8d77a');
      s += L(`M20 ${T + 6}V${T - 12}C20 ${T - 34} 47 ${T - 34} 47 ${T - 12}V${T + 6}`, '#6b1538', 5);
      s += P(`M0 ${T}H66V-12H5Q0 -12 0 -17Z`, '#e2437c');
      const m = T + H * .62; s += P(`M0 ${n(m - 8)}Q16.5 ${n(m - 22)} 33 ${n(m - 8)}T66 ${n(m - 8)}V${n(m + 8)}Q49.5 ${n(m + 22)} 33 ${n(m + 8)}T0 ${n(m + 8)}Z`, CREAM);
      return [86, 12 + H + 33, s, 0];
    },
    /* 火箭：越貴越長 */
    fun(k) {
      const H = 92 + k * 20, T = -14 - H, m = T + 44; let s = legs(19, 37);
      s += P(`M12 -58C-8 -50 -16 -28 -12 -8L12 -24Z`, '#e8452c') + P(`M54 -58C74 -50 82 -28 78 -8L54 -24Z`, '#a82a1c');
      s += P(`M33 ${T}C54 ${T + 22} 56 ${m + 14} 56 ${m + 30}C56 -34 54 -22 50 -14H16C12 -22 10 -34 10 ${m + 30}C10 ${m + 14} 12 ${T + 22} 33 ${T}Z`, '#fffaf0');
      s += P(`M33 ${T}C54 ${T + 22} 56 ${m + 14} 56 ${m + 30}C56 -34 54 -22 50 -14H36C45 -34 46 ${m + 24} 44 ${m}C42 ${T + 24} 38 ${T + 10} 33 ${T}Z`, '#e2d3d6');
      s += P(`M33 ${T}C44.6 ${T + 12.2} 50.4 ${T + 23.4} 53.2 ${T + 33}H12.8C15.6 ${T + 23.4} 21.4 ${T + 12.2} 33 ${T}Z`, '#e8452c') + P(`M33 ${T}C44.6 ${T + 12.2} 50.4 ${T + 23.4} 53.2 ${T + 33}H43.4C41.6 ${T + 21} 38 ${T + 10} 33 ${T}Z`, '#b93220');
      s += C(32, m + 11, 13, '#4b2f8a') + C(32, m + 11, 9, '#9fdcff') + P(`M24 ${m + 15}A9 9 0 0 1 36 ${m + 3}Z`, '#e3f6ff');
      for (let i = 0; i < k; i++) s += R(10.4, -48 - i * 18, 45.4, 6, '#7a55c2');
      s += R(29, -44, 8, 32, '#e8452c', 4);
      return [92, 14 + H, s, -13];
    },
    /* 洗衣機：雜七雜八的家務事 */
    misc(k) {
      const u = 1 + k * .13, w = 80 * u, H = 84 * u, T = -12 - H, cx = w * .47, cy = -12 - H * .41, r = 25 * u; let s = legs(9, w * .5 - 6, w - 21);
      s += R(0, T, w, H, '#9cc3e8', 7) + P(`M${n(w * .86)} ${n(T)}H${n(w - 7)}Q${n(w)} ${n(T)} ${n(w)} ${n(T + 7)}V-19Q${n(w)} -12 ${n(w - 7)} -12H${n(w * .86)}Z`, '#7aa6d0');
      s += R(0, T + 17 * u, w, 2.5, '#7aa6d0') + R(7 * u, T + 6 * u, 24 * u, 6 * u, '#fffaf0', 2) + C(w - 24 * u, T + 9 * u, 4.4 * u, '#e8452c') + C(w - 12 * u, T + 9 * u, 3 * u, '#fffaf0');
      s += C(cx, cy, n(r + 5 * u), '#fffaf0') + C(cx, cy, n(r), '#24437a');
      s += P(`M${n(cx - r)} ${n(cy)}Q${n(cx - r / 2)} ${n(cy - 8 * u)} ${n(cx)} ${n(cy)}T${n(cx + r)} ${n(cy)}A${n(r)} ${n(r)} 0 0 1 ${n(cx - r)} ${n(cy)}Z`, '#5cb6ee');
      s += P(`M${n(cx - 11 * u)} ${n(cy - 4 * u)}l${n(12 * u)} ${n(2 * u)}l${n(1 * u)} ${n(10 * u)}q${n(8 * u)} ${n(1 * u)} ${n(8 * u)} ${n(6 * u)}h${n(-15 * u)}q${n(-5 * u)} ${n(-1 * u)} ${n(-5 * u)} ${n(-6 * u)}Z`, '#e8452c') + C(cx + 13 * u, cy + 4 * u, 3.6 * u, '#d9f2ff') + C(cx - 14 * u, cy + 12 * u, 2.6 * u, '#d9f2ff');
      s += P(`M${n(cx - r * .72)} ${n(cy - r * .1)}A${n(r * .74)} ${n(r * .74)} 0 0 1 ${n(cx - r * .05)} ${n(cy - r * .74)}L${n(cx - r * .02)} ${n(cy - r * .56)}A${n(r * .56)} ${n(r * .56)} 0 0 0 ${n(cx - r * .54)} ${n(cy - r * .1)}Z`, 'rgba(255,255,255,.75)');
      return [w, 12 + H, s, 0];
    },
    /* 房子：越貴越多層 */
    home(k) {
      const f = 1 + Math.min(k, 2), H = 34 * f + 8, T = -12 - H; let s = legs(12, 33, 54, 74);
      s += R(66, T - 34, 12, 26, '#a82a1c');
      s += R(4, T, 88, H, '#ffe2ad') + R(72, T, 20, H, '#e9bf80');
      s += P(`M48 ${T - 40}L100 ${T + 2}Q101 ${T + 7} 95 ${T + 7}H1Q-5 ${T + 7} -4 ${T + 2}Z`, '#e8452c') + P(`M48 ${T - 40}L100 ${T + 2}Q101 ${T + 7} 95 ${T + 7}H72Z`, '#b93220');
      for (let i = 0; i < f; i++) { const y = T + 15 + i * 34, last = i === f - 1; s += R(14, y, 18, 18, '#4f3268', 2) + R(22, y, 2, 18, '#ffe2ad') + (last ? P(`M42 -12V${y + 4}Q42 ${y - 2} 48 ${y - 2}H56Q62 ${y - 2} 62 ${y + 4}V-12Z`, '#2458c8') + C(57.5, y + 14, 1.8, '#ffd957') : R(42, y, 18, 18, '#4f3268', 2) + R(50, y, 2, 18, '#ffe2ad')); }
      return [105, 12 + H + 40, s, -4.5];
    },
  };

  const made = {};
  /* 一個長腳的東西。k：0 到 3，看金額決定多大 */
  function thing(cat, k = 0) {
    const id = cat + k; if (made[id]) return made[id];
    const [w, h, s, x] = (THING[cat] || THING.misc)(k), W = Math.ceil(w) + 2, H = Math.ceil(h) + 2;
    return made[id] = { w: W, h: H, svg: `<svg viewBox="${n(x - 1)} ${-H + 1} ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${s}</svg>` };
  }

  /* 介面用的小符號，跟著文字顏色走 */
  const G = {
    close: [20, 'M4 4L16 16M16 4L4 16'], left: [20, 'M13 3L5.5 10L13 17'], plus: [20, 'M10 3V17M3 10H17'], check: [20, 'M3.5 10.5L8 15L16.5 5.5'],
    find: [20, 'M8.5 3.2A5.3 5.3 0 1 1 8.5 13.8A5.3 5.3 0 1 1 8.5 3.2M12.6 12.6L17 17'], back: [26, 'M8.5 4H21.5Q23 4 23 5.5V14.5Q23 16 21.5 16H8.5L2.5 10ZM12 7.4L17.2 12.6M17.2 7.4L12 12.6'],
    cam: [24, 'M4 6H7L8.6 3.4H15.4L17 6H20Q22 6 22 8V15Q22 17 20 17H4Q2 17 2 15V8Q2 6 4 6M12 8.2A3 3 0 1 1 12 14.2A3 3 0 1 1 12 8.2', 2.6],
  };
  /* 右上角三顆：換台幣是繞著 $ 轉的兩個箭頭 */
  const TOP = {
    fx: '<path d="M2.6 8.6A10 10 0 0 1 20.7 7M21.3 2.7L20.7 7L16.6 5.4M21.4 15.4A10 10 0 0 1 3.3 17M2.7 21.3L3.3 17L7.4 18.6" stroke-width="2.5"/><path d="M14.6 9.9C14.2 9 13.3 8.5 12 8.5C10.5 8.5 9.5 9.2 9.5 10.3C9.5 12.7 14.6 11.4 14.6 13.8C14.6 14.9 13.5 15.6 12 15.6C10.6 15.6 9.7 15.1 9.3 14.1M12 7V8.5M12 15.6V17.1" stroke-width="2.3"/>',
    seek: '<path d="M10.2 3.6A6.6 6.6 0 1 1 10.2 16.8A6.6 6.6 0 1 1 10.2 3.6" stroke-width="3"/><path d="M15.6 15.6L20.4 20.4" stroke-width="3.8"/>',
    gear: '<path d="M10.0 4.7L10.1 1.8L13.9 1.8L14.0 4.7L15.8 5.4L17.9 3.4L20.6 6.1L18.6 8.2L19.3 10.0L22.2 10.1L22.2 13.9L19.3 14.0L18.6 15.8L20.6 17.9L17.9 20.6L15.8 18.6L14.0 19.3L13.9 22.2L10.1 22.2L10.0 19.3L8.2 18.6L6.1 20.6L3.4 17.9L5.4 15.8L4.7 14.0L1.8 13.9L1.8 10.1L4.7 10.0L5.4 8.2L3.4 6.1L6.1 3.4L8.2 5.4ZM12 8.6A3.4 3.4 0 1 0 12 15.4A3.4 3.4 0 1 0 12 8.6Z" fill="currentColor" fill-rule="evenodd" stroke-width="1.4"/>',
  };
  const icon = (k, size = 27) => `<svg class="gl" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TOP[k]}</svg>`;
  const glyph = (k, size = 20) => { if (TOP[k]) return icon(k); const [w, d, line = 3.4] = G[k]; return `<svg class="gl" viewBox="0 0 ${w} 20" width="${size * w / 20}" height="${size}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${line}" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };

  /* ---------- 塊塊背上的積木：單位是塊塊的一格像素，但邊緣是平滑的 ---------- */
  function round(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.roundRect(x, y, w, h, r); }
  const PAT = {
    food(c, w, h, t) { for (let y = h - 1.2, i = 0; y > -1; y -= 2.6, i++) for (let x = i % 2 ? 0 : 2.1; x < w + 2; x += 4.2) { c.fillStyle = t.lt; c.beginPath(); c.arc(x, y, 1.55, Math.PI, 0); c.fill(); } },
    drink(c, w, h, t) { c.fillStyle = t.dk; for (let y = h - 1.4, i = 0; y > Math.max(.8, h - 7.4); y -= 2.1, i++) for (let x = i % 2 ? 2.5 : 1.4; x < w; x += 2.3) { c.beginPath(); c.arc(x, y, .82, 0, 7); c.fill(); } },
    grocery(c, w, h, t) { for (let y = h - 2, i = 0; y > -2; y -= 3.4, i++) for (let x = i % 2 ? 0 : 2.3; x < w + 2; x += 4.6) { c.fillStyle = i % 2 ? t.dk : t.lt; c.beginPath(); c.moveTo(x, y + 1.8); c.quadraticCurveTo(x - 2, y, x, y - 1.8); c.quadraticCurveTo(x + 2, y, x, y + 1.8); c.fill(); } },
    move(c, w, h, t) { for (let y = h - 3.4; y > .4; y -= 4) { c.fillStyle = t.lt; for (let x = .9; x < w - 1.4; x += 2.6) { round(c, x, y, 1.9, 1.9, .35); c.fill(); } } },
    shop(c, w, h, t) { c.fillStyle = t.lt; for (let x = 1; x < w; x += 2.6) c.fillRect(x, 0, 1.3, h); },
    fun(c, w, h, t) { let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; c.fillStyle = t.lt; for (let i = 0; i < w * h / 6; i++) { const x = .8 + r() * (w - 1.6), y = h - .8 - r() * (h - 1.6), a = .4 + r() * .7; c.beginPath(); c.moveTo(x, y - a); c.quadraticCurveTo(x, y, x + a, y); c.quadraticCurveTo(x, y, x, y + a); c.quadraticCurveTo(x, y, x - a, y); c.quadraticCurveTo(x, y, x, y - a); c.fill(); } },
    misc(c, w, h, t) { c.strokeStyle = t.dk; c.lineWidth = .8; for (let y = h - 2.5; y > 1; y -= 4.4) for (const x of [2.4, 6.6]) { c.beginPath(); c.arc(x, y, 1.45, 0, 7); c.stroke(); } },
    home(c, w, h, t) { c.fillStyle = t.dk; for (let y = h - 3; y > .4; y -= 3.4) for (const x of [1.4, 3.9, 6.4]) { round(c, x, y, 1.3, 1.7, .25); c.fill(); } },
  };
  function block(c, cat, w, h) {
    const t = CATS[cat] || CATS.misc; c.save(); round(c, 0, 0, w, h, .75); c.clip();
    c.fillStyle = t.c; c.fillRect(0, 0, w, h); if (h > 2.4) (PAT[cat] || PAT.misc)(c, w, h, t);
    c.fillStyle = 'rgba(46,16,32,.17)'; c.fillRect(w * .82, 0, w, h); if (h > 1.6) { c.fillRect(0, h - .55, w * .82, .55); c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(0, 0, w, .5); }
    c.restore();
  }
  /* 同樣的花紋做成可以鋪的背景 */
  const tiles = {};
  function tile(cat) {
    if (tiles[cat]) return tiles[cat]; const k = 8, W = 8.4, H = 10.2, c = Object.assign(document.createElement('canvas'), { width: W * k, height: H * k }), x = c.getContext('2d');
    x.scale(k, k); x.fillStyle = CATS[cat].c; x.fillRect(0, 0, W, H); PAT[cat](x, W, H, CATS[cat]); return tiles[cat] = c.toDataURL();
  }

  return { CATS, KEYS, INK, CREAM, thing, glyph, block, tile };
})();
