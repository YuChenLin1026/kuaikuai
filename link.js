/* 桌面小工具：把每天的總額傳到網路上，塊塊小工具才讀得到。沒有填連接碼就什麼都不傳。
   只傳算好的數字（每天的總額、今天各類的金額、預算、匯率），不傳備註、店名和照片。
   鑰匙是這台裝置自己產生的，存在這台裝置裡，不會進備份。
   PUBLIC 是可以公開的那一種鑰匙：拿著它只能呼叫下面三個功能，看不到任何資料。 */
window.WidgetLink = (() => {
  const API = 'https://lknfmndkdugajxpgflgf.supabase.co/rest/v1/rpc/kuaikuai_', PUBLIC = 'sb_publishable_D7V6UPxwMYCccbv_fp-mJA_s68Bj9fK', KEY = 'kuaikuai.link', OLD = 3 * 36e5;
  let kit = null, me = {}, timer = 0, busy = false, dirty = false, msg = '', sure = 0, typed = '';

  const read = () => { try { me = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { me = {}; } };
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { } };
  const hex = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function call(what, body) {
    const r = await fetch(API + what, { method: 'POST', keepalive: true, headers: { apikey: PUBLIC, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(15000) });
    if (!r.ok) throw Error(r.status); return r.json();
  }

  /* 有變才傳。傳不出去就記著，連上網或下次打開再補 */
  async function push() {
    clearTimeout(timer); timer = 0; if (!me.on || busy) { dirty ||= busy; return; }
    const data = kit.sums(), sig = JSON.stringify(data); if (sig === me.sig && Date.now() - me.at < OLD) { dirty = false; return; }
    busy = true; dirty = false; let said = '';
    try { said = await call('push', { key: me.key, data }); } catch { }
    busy = false;
    if (said === 'ok') { me.sig = sig; me.at = Date.now(); write(); if (dirty) soon(); }
    else if (said === 'gone') { me = {}; msg = 'lost'; write(); }        // 換了一支手機，或在別的地方停掉了
    else { dirty = true; if (!document.hidden) soon(30000); }
    kit.redraw();
  }
  function soon(ms = 700) { if (!me.on) return; clearTimeout(timer); timer = setTimeout(push, ms); }

  async function join(code) {
    if (busy) return; code = code.replace(/[^a-z0-9]/gi, '').toUpperCase(); if (!code) return;
    /* 鑰匙先存起來：萬一連上了、回覆卻沒收到，再按一次還是同一把 */
    if (!me.key) { me = { key: hex() }; write(); }
    busy = true; msg = ''; kit.redraw(); let said = 'offline';
    try { said = await call('link', { code, key: me.key }); } catch { }
    busy = false;
    if (said === 'ok') { me.on = true; me.at = 0; typed = ''; write(); push(); } else msg = said === 'locked' || said === 'offline' ? said : 'wrong';
    kit.redraw();
  }
  async function stop() {
    if (Date.now() - sure > 5000) { sure = Date.now(); setTimeout(() => { sure = 0; kit.redraw(); }, 5000); return kit.redraw(); }
    if (busy) return; sure = 0; busy = true; clearTimeout(timer); let said = '';
    try { said = await call('unlink', { key: me.key }); } catch { }
    busy = false; if (said) { me = {}; msg = ''; write(); } else msg = 'offline'; kit.redraw();
  }

  function when() {
    const d = new Date(me.at), same = d.toDateString() === new Date().toDateString(), two = n => String(n).padStart(2, '0');
    return same ? `${two(d.getHours())}:${two(d.getMinutes())}` : kit.day(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`);
  }
  /* 設定裡的那一段 */
  function section() {
    const { h } = kit, T = kit.T(), chip = (text, f, o) => h('button', { type: 'button', class: 'chip', text, onclick: f, ...o }), note = msg ? h('p', { class: 'back-n', role: 'status', text: T.wBad[msg] }) : null;
    if (me.on) return h('section', { id: 'widgetSet' }, h('h3', { text: T.wTitle }), h('p', { text: me.at && !dirty ? T.wOn(when()) : T.wWait }), h('p', { text: T.wSends }), h('div', { class: 'opts' }, note, chip(sure ? T.wSure : T.wOff, stop, { disabled: busy })));
    const box = h('input', { type: 'text', id: 'widgetCode', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': T.wCode, placeholder: T.wCode, value: typed, oninput: e => { typed = e.target.value; }, onkeydown: e => { if (e.key === 'Enter') { e.target.blur(); join(typed); } } });
    return h('section', { id: 'widgetSet' }, h('h3', { text: T.wTitle }), h('p', { text: T.wP }), h('p', { text: T.wSends }), h('div', { class: 'opts' }, note, h('label', { class: 'money code' }, box), chip(busy ? T.wBusy : T.wGo, () => join(typed), { disabled: busy })));
  }

  function start(k) {
    kit = k; read(); Store.on(() => soon()); soon(1500);
    addEventListener('online', () => soon());
    /* 記完就關掉 App 的時候，趕在被停住之前送出去 */
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (timer || dirty) push(); } else soon(); });
    addEventListener('storage', e => { if (e.key === KEY) { read(); kit.redraw(); } });
  }
  return { start, section, get on() { return !!me.on; } };
})();
