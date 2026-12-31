/* 錢和日期的計算、把一句話拆成好幾筆花費。這支檔案不碰畫面。 */
const Money = (() => {
  const HOUSTON = 'America/Chicago';
  let zone = HOUSTON;
  const pad = n => String(n).padStart(2, '0');
  const WEEK = ['一二三四五六日', '月火水木金土日', '월화수목금토일'];   // 打字記帳時認星期幾用的；畫面上的說法在 words.js

  /* ---------- 日期。一律用 "2026-12-30" 這種字串，照休士頓（或這台裝置）的當地時間 ---------- */
  function now(ms = Date.now(), z = zone) {
    const o = {};
    for (const p of new Intl.DateTimeFormat('en-US', { timeZone: z || undefined, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(ms)) o[p.type] = p.value;
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24 + o.minute / 60, key: `${o.year}-${o.month}-${o.day}` };
  }
  const today = () => now().key;
  const utc = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const key = t => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  const add = (k, n) => key(utc(k) + n * 864e5);
  const diff = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const dow = k => (new Date(utc(k)).getUTCDay() + 6) % 7;            // 0 是週一
  const monday = k => add(k, -dow(k));
  const isDate = k => /^\d{4}-\d{2}-\d{2}$/.test(k || '') && key(utc(k)) === k;
  /* 休士頓現在的天空：幾點、一年第幾天、日光節約、月相 */
  function sky(ms = Date.now()) {
    const n = now(ms, HOUSTON), off = Math.round((Date.UTC(n.y, n.m - 1, n.d, Math.floor(n.h), Math.round(n.h % 1 * 60)) - ms) / 36e5);
    return { hour: n.h, day: diff(`${n.y}-01-01`, n.key) + 1, dst: off === -5 ? 1 : 0, month: n.m - 1, moon: (((ms / 864e5 - 10962.76) / 29.530588) % 1 + 1) % 1 };
  }

  /* ---------- 金額 ---------- */
  /* 備註裡有沒有寫是哪一餐 */
  const MEAL = [['breakfast', /早餐|早飯|breakfast|朝食|朝ごはん|モーニング|아침/i], ['lunch', /午餐|午飯|lunch|昼食|昼ごはん|ランチ|점심/i], ['dinner', /晚餐|晚飯|dinner|supper|夕食|夕飯|晩ごはん|夜ごはん|ディナー|저녁/i]];
  const mealIn = note => MEAL.find(([, re]) => re.test(note || ''))?.[0] || '';
  const cents = x => Math.round((x + Number.EPSILON) * 100) / 100;
  const usd = (x, whole) => (x < 0 ? '-$' : '$') + Math.abs(x).toLocaleString('en-US', whole ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  /* 家鄉的錢：中文和英文是台幣，日文是日圓，韓文是韓元 */
  const SYM = { twd: 'NT$', jpy: '¥', krw: '₩' };
  const local = (x, rate, cur = 'twd') => SYM[cur] + Math.round(x * rate).toLocaleString('en-US');

  /* 小算式，先乘除後加減 */
  function calc(s) {
    const t = String(s).replace(/−/g, '-').match(/\d+\.?\d*|\.\d+|[+\-×÷]/g) || [];
    let sum = 0, cur = null, op = '+';
    const push = () => { if (cur !== null) sum += cur; };
    let sign = 1;
    for (const x of t) {
      if (/[+\-×÷]/.test(x)) { op = x; continue; }
      const v = parseFloat(x);
      if (cur === null) cur = sign * v;
      else if (op === '×') cur *= v;
      else if (op === '÷') cur = v ? cur / v : cur;
      else { push(); cur = op === '-' ? -v : v; }
    }
    push();
    return Math.max(0, sum);
  }
  /* 小費照美國習慣用稅前金額算 */
  function total({ sub, tax = 0, tip = 0, split = 1 }) { return cents(sub * (1 + tax / 100 + tip / 100) / (split || 1)); }

  /* ---------- 猜分類 ---------- */
  const WORDS = {
    food: '早餐 早午餐 午餐 中餐 晚餐 宵夜 消夜 點心 吃 飯 麵 餐 便當 漢堡 披薩 比薩 塔可 烤肉 牛排 火鍋 拉麵 壽司 河粉 餃 炒 湯 沙拉 三明治 麵包 蛋糕 甜點 冰淇淋 甜甜圈 貝果 炸雞 薯條 小龍蝦 學餐 餐廳 小吃 熊貓 麥當勞 肯德基 福來雞 breakfast brunch lunch dinner supper pizza burger whataburger taco torchy bbq steak ramen sushi pho noodle sandwich subway chipotle chick-fil-a chickfila popeyes raising cane shake shack five guys in-n-out panda express wendy mcdonald kfc wingstop domino papa john kolache donut doughnut bagel buc-ee crawfish salad dessert ice cream cafe eating out restaurant meal snack takeout fries wings ribs chicken curry pasta bread cake cookie pastry bakery dumpling soup rice hot pot hot dog'
      + ' 外食 朝食 昼食 夕食 夕飯 夜食 朝ごはん 昼ごはん 夕ごはん 晩ごはん ごはん お昼 ランチ ディナー 食事 弁当 バーガー ピザ タコス ステーキ ラーメン うどん そば 寿司 すし カレー 丼 定食 和食 洋食 日本食 パン ケーキ デザート アイス ドーナツ ベーグル サンドイッチ サラダ スープ フライドチキン ポテト レストラン 食堂 おやつ 焼肉 パスタ マック マクドナルド'
      + ' 아침 점심 저녁 야식 간식 식사 외식 밥 식당 도시락 햄버거 버거 피자 타코 스테이크 라면 라멘 초밥 국수 쌀국수 냉면 우동 카레 빵 케이크 디저트 아이스크림 도넛 베이글 샌드위치 샐러드 치킨 감자튀김 고기 김밥 떡볶이 만두 파스타 레스토랑 과자 맥도날드',
    drink: '飲料 酒吧 喝酒 咖啡 珍奶 珍珠奶茶 奶茶 手搖 茶 拿鐵 果汁 可樂 啤酒 調酒 紅酒 星巴克 貢茶 功夫茶 歇腳亭 老虎堂 礦泉水 coffee latte starbucks dunkin dutch bros boba milk tea gong cha kung fu tea sharetea coco smoothie juice beer wine cocktail bar drink tea matcha espresso soda bubble tea'
      + ' 飲み物 ドリンク コーヒー カフェ ラテ お茶 紅茶 抹茶 ジュース コーラ ビール ワイン お酒 カクテル 居酒屋 タピオカ ミルクティー スタバ'
      + ' 음료 커피 카페 라떼 라테 아메리카노 녹차 홍차 밀크티 버블티 타피오카 주스 콜라 맥주 와인 술 소주 칵테일 스타벅스',
    grocery: '買菜 milk 超市 超商 食材 水果 蔬菜 青菜 牛奶 雞蛋 零食 泡麵 好市多 沃爾瑪 大華 中國超市 heb h-e-b kroger walmart costco trader joe whole foods aldi fiesta h mart hmart 99 ranch 7-11 7-eleven grocery groceries supermarket farmers market fruit vegetable veggies eggs snacks'
      + ' スーパー 食材 食料品 買い出し 野菜 果物 牛乳 たまご お肉 お菓子 コンビニ'
      + ' 장보기 장봄 마트 슈퍼 식재료 과일 야채 채소 우유 계란 달걀 편의점 반찬',
    move: '交通 車票 車錢 車資 計程車 地鐵 捷運 輕軌 公車 巴士 火車 加油 油錢 停車 機票 腳踏車 單車 滑板車 過路費 租車 打車 搭車 uber lyft metro bus rail train taxi gas shell chevron exxon parking flight bcycle scooter toll ez tag turo greyhound megabus southwest ride rental car rental fare transport'
      + ' 交通費 電車 バス タクシー ガソリン 駐車場 駐車 飛行機 航空券 切符 自転車 レンタカー 通行料'
      + ' 교통 버스 지하철 기차 전철 택시 우버 리프트 주유 기름값 주차 비행기 항공권 자전거 렌터카 렌트카 통행료 차비',
    shop: '衣服 T恤 t恤 襪子 褲子 裙子 外套 鞋 包包 帽子 化妝品 保養品 紀念品 伴手禮 禮物 文具 課本 書 耳機 充電 買東西 逛街 亞馬遜 target amazon nike uniqlo zara sephora galleria outlet best buy ikea ross tj maxx marshalls old navy apple book books shopping clothes clothing shirt socks pants jeans skirt jacket coat shoes sneakers makeup cosmetics souvenir gift notebook charger headphones earbuds mall'
      + ' 買い物 ショッピング 服 洋服 tシャツ シャツ ズボン スカート ジャケット コート 靴 くつ スニーカー かばん カバン バッグ 化粧品 コスメ お土産 おみやげ プレゼント 文房具 本 雑誌 イヤホン 充電器 アマゾン'
      + ' 쇼핑 옷 티셔츠 셔츠 바지 치마 재킷 자켓 코트 신발 운동화 가방 모자 화장품 기념품 선물 문구 책 이어폰 충전기 아마존 타겟',
    fun: '門票 電影 博物館 美術館 太空中心 演唱會 球賽 展覽 遊樂園 動物園 水族館 唱歌 保齡球 住宿 旅館 飯店 遊戲 玩 看展 夜店 nasa space center museum movie cinema amc concert rockets astros texans dynamo zoo aquarium ktv hotel hostel airbnb netflix spotify steam game ticket kemah galveston show tour bowling karaoke arcade'
      + ' 遊び チケット 入場料 映画 美術館 遊園地 コンサート ライブ 試合 観戦 観光 ツアー カラオケ ボウリング ホテル 宿泊 旅行 宇宙センター'
      + ' 놀기 놀이 티켓 입장료 입장권 영화 박물관 미술관 수족관 동물원 놀이공원 콘서트 공연 경기 전시 관광 투어 노래방 볼링 호텔 숙소 숙박 게임 여행 우주센터',
    misc: '雜支 雜項 其他 洗衣 烘衣 電話 話費 手機費 網路 郵局 郵寄 寄信 藥 診所 看醫生 保險 剪頭髮 理髮 影印 列印 手續費 小費 衛生紙 日用品 洗髮 laundry sim t-mobile mint at&t verizon usps ups fedex cvs walgreens pharmacy haircut print dollar tree phone internet wifi medicine doctor clinic insurance postage stamps post office shampoo detergent toothpaste tissue tip'
      + ' 雑費 洗濯 ランドリー クリーニング 携帯 スマホ 通信費 郵便 切手 送料 薬 病院 保険 美容院 散髪 床屋 コピー 印刷 シャンプー 洗剤 ティッシュ 手数料'
      + ' 기타 잡비 빨래 세탁 휴대폰 핸드폰 스마트폰 전화 통신비 인터넷 우체국 우편 택배 약국 약값 병원 보험 미용실 이발 복사 프린트 생필품 샴푸 세제 휴지 수수료',
    home: '房租 租金 學費 押金 水電 電費 瓦斯 宿舍 課程 報名費 雜費 rent tuition deposit utilities dorm electricity electric bill water bill'
      + ' 家賃 学費 授業料 敷金 光熱費 電気代 水道代 ガス代 寮費'
      + ' 월세 학비 등록금 수업료 보증금 전기세 수도세 가스비 공과금 기숙사',
  };
  const LEX = Object.entries(WORDS).flatMap(([c, s]) => {
    const out = [], multi = ['raising cane', 'shake shack', 'five guys', 'panda express', 'papa john', 'ice cream', 'dutch bros', 'milk tea', 'gong cha', 'kung fu tea', 'trader joe', 'whole foods', 'h mart', '99 ranch', 'ez tag', 'best buy', 'tj maxx', 'old navy', 'space center', 'dollar tree', 'eating out', 'hot pot', 'hot dog', 'bubble tea', 'farmers market', 'car rental', 'post office', 'electric bill', 'water bill'];
    multi.forEach(m => { if (s.includes(m)) { out.push([m, c]); s = s.replace(m, ' '); } });
    s.split(/\s+/).filter(Boolean).forEach(w => out.push([w, c]));
    return out;
  }).sort((a, b) => b[0].length - a[0].length);
  function guess(note, history) {
    const n = note.toLowerCase().replace(/[’`]/g, "'").trim();
    if (!n) return null;
    const h = history?.get(n); if (h) return h;
    let best = null, score = 0;
    for (const [w, c] of LEX) {
      const ascii = /^[\x00-\x7f]+$/.test(w), i = n.indexOf(w); if (i < 0) continue;
      if (ascii && w.length < 5 && (/[a-z]/.test(n[i - 1] || '') || /[a-z]/.test(n[i + w.length] || ''))) continue;
      const s = ascii ? w.length : w.length * 2.4; if (s > score) { score = s; best = c; }
    }
    return best;
  }

  /* ---------- 一句話拆成好幾筆 ---------- */
  const CN = { 零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  function cn(s) {
    let n = 0, cur = 0;
    for (const ch of s) {
      if (ch in CN) cur = CN[ch];
      else { const u = { 十: 10, 百: 100, 千: 1000 }[ch]; n += (cur || (u === 10 ? 1 : 0)) * u; cur = 0; }
    }
    return n + cur;
  }
  const MASK = [/7-11/g, /7-eleven/gi, /99\s*ranch/gi, /99\s*大華/g, /85\s*度?c/gi, /h-?e-?b/gi, /t-mobile/gi, /in-n-out/gi];
  const UNIT = '(?:塊錢|塊|元(?!宵)|美金|美元|美刀|刀(?!削)|米?ドル|(?:미국\\s*)?달러|불(?![가-힣])|usd|dollars?|bucks?)', NTD = '(?:新?[台臺]幣|台湾(?:ドル|元)|대만\\s*달러|(?:new\\s+)?taiwan\\s+dollars?|nt\\s+dollars?|ntd|twd|日[幣圓元円]|円|엔(?![가-힣])|jpy|yen|韓[元幣圜]|ウォン|원(?![가-힣])|krw|won)';
  /* 寫的是哪一種家鄉的錢 */
  const whose = s => /[日円엔¥]|jpy|yen/i.test(s) ? 'jpy' : /[韓원₩]|ウォン|krw|won/i.test(s) ? 'krw' : 'twd';
  const ENDS = new RegExp(`\\d\\s*(?:${UNIT}|${NTD})?\\s*$`, 'i');
  const MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', KANJI = '[\\u30a0-\\u30ff\\u4e00-\\u9fffa-z]';
  /* 寫了哪一天 → 幾天前。長的要先比，「一昨日」裡面有「昨日」 */
  const AGO = [['大前天', 3], ['前天|一昨[日夜]|おととい|엊그제|그저께|그제|\\bthe day before yesterday\\b', 2], ['昨[天晚日夜晩]|きのう|ゆうべ|어젯밤|어제|\\byesterday\\b|\\blast night\\b', 1], ['今[天日晚早朝夜晩]|きょう|오늘|\\b(?:today|tonight|this (?:morning|afternoon|evening))\\b', 0]]
    .map(([w, n]) => [new RegExp(`(?:${w})(?:'s\\b|的(?!士)|[のは](?=${KANJI})|[는은엔의](?=\\s))?`, 'i'), n]);
  /* 數字後面接這些就是數量，不是錢 */
  const COUNT = /^\s*(?:%|[杯個张張份瓶盒包人次件雙本顆支碗盤趟天週月號日點歲樓片條罐晚堂磅哩つ枚冊泊匹回時分名着足箱袋缶階잔개명병번장봉박권벌분층살캔판줄일월]|人前|인분|켤레|마리|조각|그릇|시간|小時|時間|分鐘|公里|oz\b|lbs?\b|(?:people|cups?|bottles?|slices?|pieces?|pcs|packs?|nights?|days?|hours?|hrs?|minutes?|mins?|miles?|gallons?|gal|st|nd|rd|th)\b)/i;

  /* rate：一美元等於多少台幣，可以是數字，也可以是「哪一天、哪種錢 → 匯率」的函式。寫明是台幣、日圓、韓元的金額會先換成美金 */
  function parse(text, { today: t = today(), on = t, history, tax: taxRate = 8.25, rate = 33.05 } = {}) {
    const rateAt = (k, c) => typeof rate === 'function' ? rate(k, c) : rate;
    const out = []; let date = on, base = on;                                 // on：沒寫日期的算在哪天；「昨天」永遠從真的今天往回算
    /* 日期只管同一行；整行只有「昨天」的話，管到下一個日期為止 */
    const lines = String(text).normalize('NFKC').replace(/＄/g, '$').split('\n').flatMap(l => l.split(/[、;。]|,(?!\d{3}(?!\d))/).map((x, i) => [x, i === 0]));
    for (let [line, first] of lines) {
      line = line.trim(); if (first) date = base; if (!line) continue;
      const hold = [];
      const stash = s => { hold.push(s); return ` \u0001${String.fromCharCode(97 + hold.length - 1)}\u0001 `; };
      const back = s => s.replace(/\s*\u0001([a-z])\u0001\s*/g, (_, c) => ' ' + hold[c.charCodeAt(0) - 97] + ' ').replace(/\s+/g, ' ').replace(/([(（])\s+/g, '$1').replace(/\s+([)）])/g, '$1').trim();

      /* 日期 */
      const back7 = i => add(t, -((dow(t) - i + 7) % 7)), week = (up, i) => { let k = back7(i); if (up && k >= monday(t)) k = add(k, -7); date = k; return ' '; };
      const when = (m, a, b) => {
        if (a < 1 || a > 12 || b < 1 || b > 31) return m;
        let k = `${t.slice(0, 4)}-${pad(a)}-${pad(b)}`; if (!isDate(k)) return m; if (k > t) k = `${t.slice(0, 4) - 1}-${pad(a)}-${pad(b)}`; date = k; return ' ';
      };
      for (const [r, n] of AGO) line = line.replace(r, () => (date = add(t, -n), ' '));
      line = line.replace(/(\d{1,2}|[一二兩三四五六七])\s*(?:天前|日前|일\s*전|days?\s+ago\b)/i, (_, n) => (date = add(t, -(+n || CN[n])), ' '))
        .replace(/(上)?(?:週|周|禮拜|星期)([一二三四五六日天])/, (_, up, w) => week(up, WEEK[0].indexOf(w === '天' ? '日' : w)))
        .replace(new RegExp(`(先週の?\\s*)?([月火水木金土日])曜日?(?:[のは](?=${KANJI}))?`, 'i'), (_, up, w) => week(up, WEEK[1].indexOf(w)))
        .replace(/(지난\s*주\s*)?([월화수목금토일])요일(?:[에은엔](?=\s))?/, (_, up, w) => week(up, WEEK[2].indexOf(w)))
        .replace(/\b(?:(last)\s+|on\s+|this\s+)?(mon|tues|wednes|thurs|fri|satur|sun)day\b(?:'s\b)?/i, (_, up, w) => week(up, ['mon', 'tues', 'wednes', 'thurs', 'fri', 'satur', 'sun'].indexOf(w.toLowerCase())))
        .replace(new RegExp(`\\b(?:on\\s+)?(${MONTHS})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\.?\\d)`, 'i'), (m, a, b) => when(m, 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(a.slice(0, 3).toLowerCase()) / 3 + 1, b))
        .replace(/(\d{1,2})\s*(?:\/|月|월)\s*(\d{1,2})\s*[日號일]?(?![\d.])/, when);

      if (!line.trim()) { base = date; continue; }

      MASK.forEach(r => { line = line.replace(r, stash); });
      /* 中文數字只有後面接「塊」才當金額，「一蘭拉麵」不會被拆開 */
      line = line.replace(/([零〇一二兩三四五六七八九十百千]+)\s*(塊錢|塊|元|美金|美元|刀|新?[台臺]幣|日[幣圓]|韓[元幣])\s*(半|[一二三四五六七八九](?![十百千\d月日個杯份張]))?/g, (_, a, u, b) => ` ${cn(a) + (b === '半' ? .5 : b ? CN[b] / 10 : 0)} ${/[台臺日韓]/.test(u) ? u : '塊'} `)
        .replace(/(\d+)\s*(塊|元|美元|ドル|달러|불|dollars?|bucks?)\s*(?:and\s+)?(\d{1,2})\s*(?:美分|セント|센트|cents?\b)/gi, (_, a, u, c) => `${a}.${pad(c)} ${u}`).replace(/(^|[^\d.])(\d{1,2})\s*(?:美分|セント|센트|cents\b)/gi, (_, p, c) => `${p}0.${pad(c)} 塊`)
        .replace(/(\d+)\s*塊\s*半/g, '$1.5 塊').replace(/(\d+)\s*塊\s*(\d{1,2})(?![\d.])/g, (_, a, b) => `${a}.${b} 塊`);

      /* 「1万5千円」「2만원」「5천원」：後面是家鄉的錢才換成數字 */
      line = line.replace(/(\d+(?:\.\d+)?)\s*[만万萬]\s*(?:(\d)\s*[천千]|(\d{1,4}))?\s*(?=원|円|엔|日[幣圓元円]|韓[元幣]|新?[台臺]幣|ウォン)/g, (_, a, b, c) => Math.round(a * 1e4 + (b || 0) * 1e3 + (+c || 0)) + ' ').replace(/(\d+(?:\.\d+)?)\s*[천千]\s*(?=원|円|엔|日[幣圓元円]|韓[元幣]|新?[台臺]幣|ウォン)/g, (_, a) => Math.round(a * 1e3) + ' ');

      /* 稅、小費、平分 */
      let tax = 0, tip = 0, split = 1;
      line = line.replace(/(?:小費|tip|チップ|팁)\s*(\d{1,2}(?:\.\d+)?)\s*%/i, (_, v) => (tip = +v, ' ')).replace(/(\d{1,2})\s*%\s*(?:小費|tip|チップ|팁)/i, (_, v) => (tip = +v, ' '))
        .replace(/外?加稅|\+\s*(?:稅|税|tax|세금)|plus tax|税別|세금\s*(?:별도|추가)/i, () => (tax = taxRate, ' '))
        .replace(/(?:平分|分攤|除以|÷|割り勘|더치페이|\bsplit(?:\s+(?:by|between|among|into|in))?)\s*(\d|兩|二|三|四|五|六)(?![\d.])\s*(?:個?人|명|people\b|ways?\b)?/i, (_, v) => (split = +v || CN[v] || 1, ' '))
        .replace(/(\d|兩|二|三|四|五|六)\s*個?人\s*(?:平分|分攤|分|で?割り勘|で割る?)/, (_, v) => (split = +v || CN[v] || 1, ' ')).replace(/(\d)\s*명(?:이서|이|으로)?\s*(?:나눠|나눔|나누기|더치페이|분할)[가-힣]*/, (_, v) => (split = +v, ' ')).replace(/\b(\d)[\s-]*(?:ways?|people)\s+split\b/i, (_, v) => (split = +v, ' '));

      /* 找金額；「2 杯」「3 個」這種數量不算 */
      const re = new RegExp(`(nt\\$|[¥₩]|${NTD}\\s*\\$?|us\\$|\\$)?\\s*(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?|\\.\\d{1,2})\\s*(?:((?:塊錢|塊|元)?\\s*${NTD})(?![a-z])|${UNIT})?`, 'gi');
      const hits = []; let m;
      while ((m = re.exec(line))) {
        let pre = m[1] || ''; if (/[a-z]$/i.test(line.slice(0, m.index))) { const w = pre.match(/^[a-z]*/i)[0].length; m.index += w; m[0] = m[0].slice(w); pre = pre.slice(w); }   // 「restaurant$12」的 nt 是店名的一部分
        const after = line.slice(m.index + m[0].length), before = line.slice(0, m.index), hasUnit = new RegExp(`(?:${UNIT}|${NTD})$`, 'i').test(m[0].trim()) || !!pre, ntd = !!m[3] || /^(?:nt|twd|新|[台臺日韓円엔원¥₩]|대만|new|taiwan|ウォン|jpy|yen|krw|won)/i.test(pre), cur = ntd ? whose(m[3] || pre) : '';
        if (!hasUnit && COUNT.test(after)) continue;
        if (!hasUnit && /^\d+$/.test(m[2]) && (/(?:^|\s)[x×]$/i.test(before) || (/^\s*(?:and\s*)?$/i.test(line.slice(hits.length ? hits[hits.length - 1].b : 0, m.index)) && /^\s*[a-z]/i.test(after) && ENDS.test(after)))) continue;   // 「boba x2 13」「2 coffees 9」「7 leaves 5.5」：前面那個是數量或店名
        if (!hasUnit && /[a-z]$/i.test(before) && !/\s$/.test(m[0]) && /^[a-z]/i.test(after)) continue;
        const n = parseFloat(m[2].replace(/,/g, '')), v = ntd ? cents(n / rateAt(date, cur)) : n; if (v > 0) hits.push({ v, ntd: ntd ? n : 0, cur, a: m.index, b: m.index + m[0].length });
      }
      if (!hits.length) { const w = back(line); if (w && out.length && /^[^\d]+$/.test(w)) { const p = out[out.length - 1]; p.note = (p.note + ' ' + w).trim(); } continue; }
      const seg = []; let at = 0; hits.forEach(h => { seg.push(line.slice(at, h.a)); at = h.b; }); seg.push(line.slice(at));
      const clean = s => back(s).replace(/^[\s.:：\-–+＋和跟還有又]+(?=\S)|[\s:：\-–+＋]+$/g, '').replace(/^(?:花了?|共|總共|一共)\s*|(?:花了|花|總共|一共|共)$/g, '')
        .replace(/^(?:(?:i\s+)?(?:spent|paid)|and|then|&)(?:\s+|$)|^plus\s+|(?:^|\s+)(?:and|for|was|is|costs?|with|of|=)$/gi, '')
        .replace(/^(?:と(?=[\u30a0-\u30ff\u4e00-\u9fff])|(?:그리고|하고|이랑|랑)\s+)|^(?:使った|払った|かかった|です|でした|だった|くらい|ぐらい|썼어요?|썼다|썼음|씀|냈어요?|냄|들었어요?|나왔어요?|쯤|정도)$/g, '')
        .replace(/([\u30a0-\u30ff\u4e00-\u9fff])[にでは]$/, '$1').replace(/([가-힣])에$/, '$1').trim();
      const numFirst = !clean(seg[0]) && clean(seg[seg.length - 1]);
      hits.forEach((h, i) => {
        let note = clean(numFirst ? seg[i + 1] : seg[i]); if (numFirst) note = note.replace(/^(?:for|at|on(?!\s+the\s+border))\s+/i, '');
        if (!numFirst && i === hits.length - 1 && clean(seg[i + 1])) note = (note + ' ' + clean(seg[i + 1])).trim();
        const last = i === hits.length - 1, calcd = { sub: h.v, tax: last ? tax : 0, tip: last ? tip : 0, split: last ? split : 1 };
        out.push({ amount: total(calcd), calc: calcd.tax || calcd.tip || calcd.split > 1 ? calcd : null, note: note.slice(0, 60), date, cat: guess(note, history), ntd: h.ntd, cur: h.cur });
      });
    }
    return out;
  }

  return { HOUSTON, setZone(z) { zone = z; }, now, today, add, diff, dow, monday, isDate, sky, cents, usd, SYM, local, mealIn, calc, total, guess, parse };
})();
