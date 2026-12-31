/* 獨立版：放在手機桌面上的那個 App 才有的東西。
   裝成 App 的說明、沒網路也能開、自己查匯率、備份。其他檔案跟 Claude 裡的那一版共用。 */
window.Solo = (() => {
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;      // 從桌面圖示打開的
  const phone = 'standalone' in navigator && navigator.maxTouchPoints > 1;                            // iPhone、iPad 的瀏覽器

  const W = {
    dataDevice: ['紀錄和照片只存在這台裝置裡，別人看不到。刪掉 App 會一起不見，偶爾備份一下比較安心，照片也會一起備份。', 'Your entries and photos live only on this device, and nobody else can see them. Deleting the app deletes them too, so back up now and then. Photos are included.', '記録と写真はこの端末の中だけにあり、ほかの人には見えません。アプリを消すと一緒に消えるので、ときどきバックアップしてください。写真も入ります。', '기록과 사진은 이 기기에만 있고 다른 사람은 볼 수 없어요. 앱을 지우면 함께 사라지니 가끔 백업해 두세요. 사진도 같이 저장돼요.'],
    /* 桌面小工具（link.js） */
    dataLinked: ['每一筆紀錄和照片只存在這台裝置裡，傳給小工具的只有總額。刪掉 App 會一起不見，偶爾備份一下比較安心，照片也會一起備份。', 'Your entries and photos live only on this device; the widget only gets the totals. Deleting the app deletes them too, so back up now and then. Photos are included.', 'ひとつひとつの記録と写真はこの端末の中だけにあり、ウィジェットに送るのは合計だけです。アプリを消すと一緒に消えるので、ときどきバックアップしてください。写真も入ります。', '하나하나의 기록과 사진은 이 기기에만 있고, 위젯에는 합계만 보내요. 앱을 지우면 함께 사라지니 가끔 백업해 두세요. 사진도 같이 저장돼요.'],
    wTitle: ['桌面小工具', 'Home Screen widget', 'ホーム画面のウィジェット', '홈 화면 위젯'],
    wP: ['有連接碼的話填進來，桌面上的塊塊小工具就會顯示今天花了多少，也可以直接在上面記一筆。', 'Got a link code? Enter it, and the Kuaikuai widget will show what you spent today and let you add entries.', '連携コードを入れると、ホーム画面のウィジェットに今日使った金額が出て、そこから記録もできます。', '연결 코드를 넣으면 홈 화면 위젯에 오늘 쓴 금액이 나오고, 거기서 바로 적을 수도 있어요.'],
    wSends: ['會傳到網路上給小工具讀的，只有每天的總額、今天各類花多少、預算和匯率。備註、店名和照片都不會傳。在小工具上記的帳會先放在那裡，打開 App 就收進來。', 'Only daily totals, today’s totals by category, your budget and the rate go online for the widget. Notes, shop names and photos never do. Entries you add on the widget wait there until you open the app.', 'ウィジェットのためにネットへ送るのは、毎日の合計、今日の分類ごとの金額、予算、レートだけです。メモや店名、写真は送りません。ウィジェットで記録した分はそこで待っていて、アプリを開くと入ります。', '위젯을 위해 인터넷으로 보내는 건 날마다의 합계, 오늘의 분류별 금액, 예산, 환율뿐이에요. 메모, 가게 이름, 사진은 보내지 않아요. 위젯에서 적은 건 거기 있다가 앱을 열면 들어와요.'],
    wIn: [(n, m) => `收進小工具記的 ${n} 筆，共 ${m}`, (n, m) => `Added ${n} from the widget, ${m} in all`, (n, m) => `ウィジェットの記録${n}件、合計${m}を入れました`, (n, m) => `위젯에서 적은 ${n}건(${m})을 넣었어요`],
    wCode: ['連接碼', 'Link code', '連携コード', '연결 코드'],
    wGo: ['連上', 'Link', '連携する', '연결하기'],
    wBusy: ['連線中', 'Linking', '連携中', '연결 중'],
    wOn: [t => `已經連上小工具，上次傳的時間是 ${t}。`, t => `Linked to the widget. Last sent: ${t}.`, t => `ウィジェットと連携中です。最後に送ったのは${t}です。`, t => `위젯과 연결돼 있어요. 마지막으로 보낸 때: ${t}.`],
    wWait: ['已經連上小工具。有新的還沒傳，有網路就會自己補傳。', 'Linked to the widget. Something new is waiting and will go out once you’re online.', 'ウィジェットと連携中です。まだ送っていない分は、ネットにつながると自動で送ります。', '위젯과 연결돼 있어요. 아직 못 보낸 건 인터넷에 연결되면 저절로 보내요.'],
    wOff: ['停止同步', 'Stop syncing', '連携をやめる', '연결 끊기'],
    wSure: ['再按一次就停', 'Tap again to stop', 'もう一度押すとやめます', '한 번 더 누르면 끊겨요'],
    wBad: [
      { wrong: '這組碼不對，或是用過、過期了', locked: '試太多次了，明天再試', offline: '現在連不上，等一下再按一次', lost: '同步停了，可能是換了別台手機連。要再用得填新的連接碼' },
      { wrong: 'That code is wrong, used or expired', locked: 'Too many tries. Try again tomorrow', offline: 'Can’t connect right now. Try again in a moment', lost: 'Syncing stopped, maybe because another phone was linked. You’ll need a new code' },
      { wrong: 'コードが違うか、使用済みか、期限切れです', locked: '何度も間違えたので、明日また試してください', offline: '今はつながりません。少ししてからもう一度押してください', lost: '連携が止まりました。ほかの端末をつないだのかもしれません。使うには新しいコードが必要です' },
      { wrong: '코드가 틀렸거나 이미 썼거나 기한이 지났어요', locked: '너무 많이 틀렸어요. 내일 다시 해 보세요', offline: '지금은 연결이 안 돼요. 잠시 뒤 다시 눌러 주세요', lost: '연결이 끊겼어요. 다른 휴대폰을 연결했을 수 있어요. 다시 쓰려면 새 코드가 필요해요' },
    ],
    searching: ['正在查。', 'Looking it up.', '調べています。', '찾는 중이에요.'],
    /* 拍明細 */
    toPhoto: ['拍明細', 'Scan', '明細撮影', '내역 찍기'],
    loadRead: [n => `第一次要先下載讀字的程式，${n}／4.5 MB。照片只在這支手機裡讀，不會傳出去`, n => `First time only: getting the reader, ${n} of 4.5 MB. Photos stay on this phone`, n => `初回だけ、文字を読むプログラムをダウンロード中（${n}／4.5MB）。写真はこの端末の中だけで読むよ`, n => `처음 한 번만 글자 읽는 프로그램을 받는 중 (${n}/4.5MB). 사진은 이 휴대폰 안에서만 읽어`],
    reading: ['正在讀，等我幾秒', 'Reading. Just a few seconds', '読んでるよ。数秒待ってね', '읽는 중. 몇 초만 기다려'],
    gotList: [n => `看到 ${n} 筆，看一下對不對`, n => `Found ${n}. Have a look`, n => `${n}件見つけたよ。確かめてね`, n => `${n}건 찾았어. 맞는지 봐 줘`],
    fixList: ['不對的直接改上面的字，不要的那行刪掉。', 'Fix anything by editing the text above. Delete a line you don’t want.', '違っていたら上の文字を直してね。いらない行は消してOK。', '틀린 건 위 글자를 고치고, 필요 없는 줄은 지우면 돼.'],
    doubt: ['金額我不太確定，對一下收據再按「放上去」', 'Not sure about this amount. Check it, then tap “Stack it”', '金額に自信がないよ。レシートと見比べてから「のせる」を押して', '금액이 확실하지 않아. 영수증이랑 맞는지 보고 ‘올리기’를 눌러'],
    hadThis: ['這筆好像記過了，沒記過再按「放上去」', 'You may have this one already. If not, tap “Stack it”', 'これはもう記録したかも。まだなら「のせる」を押して', '이건 이미 적은 것 같아. 아니면 ‘올리기’를 눌러'],
    hadThese: [l => `好像記過了，先拿掉：${l.join('、')}。`, l => `Left out, you seem to have these already: ${l.join(', ')}.`, l => `もう記録したみたいなので外したよ：${l.join('、')}。`, l => `이미 적은 것 같아서 뺐어: ${l.join(', ')}.`],
    allKnown: ['這張上面的好像都記過了', 'Everything on this one seems to be in already', 'ここにあるのは全部記録済みみたい', '여기 있는 건 다 적은 것 같아'],
    noDay: [n => `有 ${n} 筆看不到日期，先算今天。`, n => `${n} had no date I could read, so I used today.`, n => `${n}件は日付が読めなかったので今日にしたよ。`, n => `${n}건은 날짜가 안 보여서 오늘로 했어.`],
    photoErr: [
      { offline: '第一次要有網路，連上網再拍一次', image_rejected: '這張照片打不開，換一張試試', other: '這次沒讀到，再拍一次或自己按' },
      { offline: 'The first time needs a connection. Get online and try again', image_rejected: 'Can’t open this photo. Try another', other: 'Didn’t work this time. Retake it or tap it in' },
      { offline: '初回はネットが必要だよ。つながったらもう一度撮ってね', image_rejected: 'この写真は開けない。別のを試して', other: '今回は読めなかった。撮り直すか、数字で入れて' },
      { offline: '처음에는 인터넷이 필요해. 연결하고 다시 찍어 줘', image_rejected: '이 사진은 못 열어. 다른 걸로 해 봐', other: '이번엔 못 읽었어. 다시 찍거나 직접 눌러' },
    ],
    backup: ['備份', 'Back up', 'バックアップ', '백업'],
    restore: ['放回備份', 'Restore a backup', 'バックアップを戻す', '백업 되돌리기'],
    backAt: [d => `上次備份是 ${d}。`, d => `Last backup: ${d}.`, d => `前回のバックアップは${d}です。`, d => `마지막 백업은 ${d}이에요.`],
    backNo: ['還沒備份過。', 'No backup yet.', 'まだバックアップしていません。', '아직 백업한 적이 없어요.'],
    backIn: [n => `放回了 ${n} 筆`, n => `${n} ${n === 1 ? 'entry' : 'entries'} restored`, n => `${n}件を戻しました`, n => `${n}건을 되돌렸어요`],
    backSame: ['備份裡的紀錄都已經在了', 'Everything in that backup is already here', 'バックアップの中の記録はもう全部あります', '백업에 있는 기록은 이미 다 있어요'],
    backBad: ['這不是塊塊的備份檔', 'That isn’t a Kuaikuai backup', 'クァイクァイのバックアップではありません', '콰이콰이 백업 파일이 아니에요'],
    backMake: [(a, b) => `正在把照片放進備份，${a}／${b}`, (a, b) => `Adding photos to the backup, ${a} of ${b}`, (a, b) => `写真をバックアップに入れています。${a}／${b}`, (a, b) => `사진을 백업에 넣는 중. ${a}/${b}`],
    backPut: [n => `正在放回照片，已經放好 ${n} 張`, n => `Restoring photos, ${n} so far`, n => `写真を戻しています。${n}枚できました`, n => `사진을 되돌리는 중. ${n}장 끝났어요`],
    backPics: [n => `放回了 ${n} 張照片`, n => `${n} ${n === 1 ? 'photo' : 'photos'} restored`, n => `写真を${n}枚戻しました`, n => `사진 ${n}장을 되돌렸어요`],
    backReady: ['備份檔做好了，按一下存起來。', 'The backup is ready. Tap to save it.', 'バックアップができました。押して保存してください。', '백업 파일이 준비됐어요. 눌러서 저장하세요.'],
    backSave: ['存起來', 'Save it', '保存する', '저장하기'],
    /* 拍吃的 */
    snap: ['拍吃的', 'Food pic', '食事写真', '음식 찍기'],
    free: ['沒花錢', 'Free', '無料', '공짜'],
    picAsk: ['花了多少？沒花錢就直接放上去。', 'How much was it? If it was free, just stack it.', 'いくらだった？無料ならそのままのせてね。', '얼마였어? 공짜면 그냥 올려.'],
    picAdd: ['加照片', 'Add a photo', '写真を追加', '사진 추가'],
    picN: [n => `${n} 張照片，點開可以加或拿掉`, n => `${n} ${n === 1 ? 'photo' : 'photos'}, tap to add or remove`, n => `写真${n}枚。タップで追加やとりはずし`, n => `사진 ${n}장, 눌러서 더하거나 빼기`],
    picOff: ['拿掉', 'Remove', 'はずす', '빼기'],
    picMore: ['再加一張', 'Add another', 'もう1枚', '한 장 더'],
    picWait: ['照片存好就放上去。', 'Saving the photo, then it goes up.', '写真を保存したらのせるよ。', '사진을 저장하고 올릴게.'],
    picErr: [
      { image_rejected: '這張照片打不開，換一張試試', full: '手機空間不夠，照片存不進去', other: '照片沒存進去，再試一次' },
      { image_rejected: 'Can’t open this photo. Try another', full: 'Not enough space on this phone for the photo', other: 'The photo didn’t save. Try again' },
      { image_rejected: 'この写真は開けないよ。別の写真で試して', full: '空き容量が足りなくて、写真を保存できないよ', other: '写真を保存できなかった。もう一度試して' },
      { image_rejected: '이 사진은 열 수 없어. 다른 사진으로 해 봐', full: '저장 공간이 모자라서 사진을 못 넣었어', other: '사진이 저장되지 않았어. 다시 해 봐' },
    ],
    seePic: ['點開看照片', 'tap to see the photo', 'タップで写真を見る', '눌러서 사진 보기'],
    yum: [['看起來好好吃。', '這一餐我記住了。'], ['That looks delicious.', 'I’ll remember this meal.'], ['おいしそう。', 'このごはん、覚えておくね。'], ['맛있겠다.', '이 끼니, 내가 기억할게.']],
    eatH: ['吃了什麼', 'What I ate', '食べたもの', '먹은 것'],
    eatNo: ['記一筆的時候按「拍吃的」，照片就會排在這裡。', 'Tap “Food pic” while adding an entry, and your meals line up here.', '記録するときに「食事写真」を押すと、ここに並びます。', '기록할 때 ‘음식 찍기’를 누르면 여기에 모여요.'],
    eatAll: [n => `看全部 ${n} 餐`, n => `See all ${n} meals`, n => `${n}食ぜんぶ見る`, n => `${n}끼 모두 보기`],
    pics: ['照片', 'Photos', '写真', '사진'],
    picOf: [(a, b) => `第 ${a} 張，共 ${b} 張`, (a, b) => `${a} of ${b}`, (a, b) => `${b}枚中${a}枚目`, (a, b) => `${b}장 중 ${a}번째`],
    picPrev: ['上一張', 'Previous photo', '前の写真', '이전 사진'],
    picNext: ['下一張', 'Next photo', '次の写真', '다음 사진'],
    picGone: ['這台裝置裡找不到這張照片了。', 'This photo is no longer on this device.', 'この写真は、もうこの端末にありません。', '이 사진은 이제 이 기기에 없어요.'],
    put: ['裝成 App', 'Install the app', 'アプリにする', '앱으로 설치'],
    putP: ['桌面上會有自己的圖示，打開是全螢幕，沒網路也能記。', 'It gets its own icon, opens full screen, and works offline.', 'ホーム画面にアイコンができて、全画面で開きます。オフラインでも使えます。', '홈 화면에 아이콘이 생기고 전체 화면으로 열려요. 인터넷이 없어도 적을 수 있어요.'],
    putPick: ['先選圖示。裝好之後要換，得刪掉重裝。', 'Pick an icon first. Changing it later means reinstalling.', '先にアイコンを選んでください。あとで変えるには入れ直しが必要です。', '아이콘부터 고르세요. 나중에 바꾸려면 다시 설치해야 해요.'],
    putIcon: [['揹積木', '大臉', '牛仔帽'], ['Carrying bricks', 'Big face', 'Cowboy hat'], ['積み木', '大きな顔', 'カウボーイ帽'], ['벽돌', '큰 얼굴', '카우보이모자']],
    /* 每一步：要做的事，和跟你的手機不一樣時怎麼辦。按鈕的名字照 Apple 各語言的寫法 */
    put1: [['點網址列旁的選單，再點「分享」。', '已經看得到分享按鈕的話，直接點它。'], ['Tap the menu button by the address bar, then “Share”.', 'If you can already see the share button, tap that.'], ['アドレスバーの横のメニューボタンから「共有」を押します。', '共有ボタンが見えていれば、それを押します。'], ['주소창 옆 메뉴 버튼을 누르고 ‘공유’를 누르세요.', '공유 버튼이 보이면 바로 누르면 돼요.']],
    put2: [['往下滑，點「加入主畫面」。', '沒有的話，滑到最底點「編輯動作」。'], ['Scroll down and tap “Add to Home Screen”.', 'Not there? Tap “Edit Actions” at the very bottom and add it.'], ['下にスクロールして「ホーム画面に追加」を押します。', 'なければ、一番下の「アクションを編集」で追加できます。'], ['아래로 내려 ‘홈 화면에 추가’를 누르세요.', '없으면 맨 아래 ‘동작 편집’에서 넣을 수 있어요.']],
    put3: [['點「加入」。', '「打開為網頁 App」要開著。'], ['Tap “Add”.', 'Keep “Open as Web App” switched on.'], ['「追加」を押します。', '「ウェブアプリとして開く」はオンのままにします。'], ['‘추가’를 누르세요.', '‘웹 앱으로 열기’는 켜 두세요.']],
    putEnd: ['裝好就從桌面的圖示打開，第一次要有網路。在這裡先記的不會帶過去。', 'Then open it from the new icon, online the first time. Anything you add here first won’t carry over.', '入れたら、できたアイコンから開いてください。最初の1回はネットが必要です。ここで先に書いた記録は引き継がれません。', '설치하면 새 아이콘으로 여세요. 처음 한 번은 인터넷이 필요해요. 여기서 먼저 적은 건 옮겨지지 않아요.'],
  };
  for (const k in W) Words.LANGS.forEach(([c], i) => { Words.L[c][k] = W[k][i]; });

  const draw = d => `<svg class="gl" viewBox="0 0 20 20" width="26" height="26" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const SHARE = draw('M10 12.5V2.6M6.4 6L10 2.4L13.6 6M6.4 8.8H4.2V17.6H15.8V8.8H13.6'), PLUS = draw('M5.6 3H14.4Q17 3 17 5.6V14.4Q17 17 14.4 17H5.6Q3 17 3 14.4V5.6Q3 3 5.6 3M10 6.8V13.2M6.8 10H13.2');

  let kit = null, ask = null;
  const $ = s => document.querySelector(s), icon = () => +(/[?&]icon=([123])\b/.exec(location.search)?.[1] || 1);

  /* ---------- 匯率：加拿大央行，一個營業日一次。沒有直接的美元台幣，用兩個對加幣的除出來。日圓和韓元也一起拿，換語言時馬上有得用 ---------- */
  const DOTS = { twd: 100, jpy: 10, krw: 1 };
  async function rate(cur = 'twd') {
    const r = await fetch('https://www.bankofcanada.ca/valet/observations/FXUSDCAD,FXTWDCAD,FXJPYCAD,FXKRWCAD/json?recent=5', { signal: AbortSignal.timeout?.(9000) }); if (!r.ok) throw Error(r.status);
    const l = (await r.json()).observations.map(o => { const all = {}; for (const c in DOTS) { const v = Math.round(o.FXUSDCAD?.v / o[`FX${c.toUpperCase()}CAD`]?.v * DOTS[c]) / DOTS[c]; if (v > 0) all[c] = v; } return { date: o.d, rate: all[cur], all }; }).filter(o => o.rate > 0).sort((a, b) => a.date < b.date ? 1 : -1);
    return { ...l[0], url: 'https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/' };
  }

  /* ---------- 拍明細：在手機上讀（read.js）。讀字的程式第一次才下載 ---------- */
  function scan(file, { stage, ...opt }) { const T = kit.T(); return Reader.read(file, { ...opt, stage: (s, mb) => stage(s === 'load' ? T.loadRead((Math.floor(mb * 2) / 2).toFixed(1)) : T.reading) }); }

  /* ---------- 把檔案交出去：手機用分享選單（存到「檔案」、傳給自己），電腦直接下載 ---------- */
  async function save({ filename, data, type = 'text/csv', late }) {
    const f = data instanceof File ? data : new File([data], filename, { type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; if (late && e.name === 'NotAllowedError') return 'tap'; } }
    const url = URL.createObjectURL(f), a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); return true;
  }
  /* 有照片的備份：第一行是所有的帳，後面一行一張照片，整個檔還是正常的 JSON，舊版也讀得懂（只是沒有照片）。
     一張一張放進去、一行一行讀回來，照片很多時手機的記憶體才夠 */
  const HEAD_END = ',"pics":['; let ready = null, doing = '';
  function step(text) { const old = doing; doing = text; const p = $('#settings .back-n'); if (old && text && p) p.textContent = text; else redraw(); }
  async function pack() {
    const T = kit.T(), day = kit.today(), base = JSON.stringify({ ...Store.dump(), saved: day }), ids = window.Pics ? [...new Set(Store.all().flatMap(e => e.pics))] : [], parts = [];
    for (let i = 0; i < ids.length; i++) { if (i % 4 === 0) step(T.backMake(i + 1, ids.length)); const s = await Pics.pack(ids[i]).catch(() => null); if (s) parts.push(new Blob([parts.length ? ',\n' : '\n', s])); }
    if (ids.length) step(''); return { day, file: new File(parts.length ? [base.slice(0, -1), HEAD_END, ...parts, '\n]}'] : [base], `kuaikuai-${day}.json`, { type: 'application/json' }) };
  }
  async function backup() {
    if (doing) return; const b = ready || await pack(), ok = await save({ filename: b.file.name, data: b.file, late: true }).catch(() => false);
    /* 照片多的時候做比較久，iPhone 會要人再按一次才肯打開分享選單 */
    if (ok === 'tap') { ready = b; note = 'backReady'; return redraw(); }
    if (!ok) return; ready = null; Store.setPref('saved', b.day); note = ''; redraw();
  }
  async function* lines(file) {
    const r = file.stream().getReader(), dec = new TextDecoder(); let s = '';
    for (;;) { const { value, done } = await r.read(); s += done ? dec.decode() : dec.decode(value, { stream: true }); let i; while ((i = s.indexOf('\n')) >= 0) { yield s.slice(0, i); s = s.slice(i + 1); } if (done) { if (s) yield s; return; } }
  }
  /* 設定重畫一次，停在原本捲到的地方 */
  let note = '';
  function redraw() { const b = $('#settings .body'), y = b.scrollTop; if (!$('#settings').classList.contains('on')) return; kit.again(); b.scrollTop = y; }
  async function restore(file) {
    if (doing) return; let d = null, rest = null, n = 0, bad = null; ready = null;
    try { const l = lines(file), first = (await l.next()).value || ''; if (first.endsWith(HEAD_END)) { d = JSON.parse(first.slice(0, -HEAD_END.length) + '}'); rest = l; } else { d = JSON.parse(await file.text()); if (Array.isArray(d?.pics)) rest = d.pics.map(x => JSON.stringify(x)); } } catch { d = null; }
    const T = kit.T(), got = Store.merge(d);
    if (got && rest && window.Pics) {
      const want = new Set(Store.all().flatMap(e => e.pics)); step(T.backPut(0));
      for await (const l of rest) { if (l[0] !== '{') continue; try { const o = JSON.parse(l.replace(/,$/, '')); if (want.has(o.i) && await Pics.unpack(o) && ++n % 4 === 0) step(T.backPut(n)); } catch (e) { if (e?.code === 'full') { bad = T.picErr.full; break; } } }
      doing = ''; if (n) kit.refresh();
    }
    if (bad) { note = bad; return redraw(); } if (!got?.length) { note = n ? T.backPics(n) : got ? 'backSame' : 'backBad'; return redraw(); }
    note = ''; kit.sink(); kit.toast(T.backIn(got.length), [T.undo, () => got.forEach(id => Store.remove(id))]);
  }
  /* 設定裡「資料」那一段的按鈕 */
  function chips() {
    const { h } = kit, T = kit.T(), at = Store.pref('saved', ''), any = Store.all().length, file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); } });
    const chip = (text, f) => h('button', { type: 'button', class: 'chip', text, onclick: f });
    return [doing || note || any ? h('p', { class: 'back-n', role: 'status', text: doing || (note ? T[note] || note : at ? T.backAt(kit.day(at)) : T.backNo) }) : null, any ? chip(ready ? T.backSave : T.backup, backup) : null, chip(T.restore, () => file.click()), file, ask ? chip(T.put, install) : null].filter(Boolean);
  }

  /* ---------- 裝成 App ---------- */
  function drawPut() {
    const { h } = kit, T = kit.T(), n = icon(), step = ([text, or], pic) => { const li = h('li', null, h('p', null, text, h('small', { text: or }))); if (pic) li.insertAdjacentHTML('beforeend', pic); return li; };
    $('#putIn').replaceChildren(h('p', { text: T.putP }), h('p', { class: 'put-n', text: T.putPick }),
      h('div', { class: 'icons', role: 'group', 'aria-label': T.putPick }, [1, 2, 3].map(i => h('button', { type: 'button', 'aria-pressed': i === n, 'aria-label': T.putIcon[i - 1], onclick: () => pick(i) }, h('img', { src: `icons/${i}-180.png`, width: 72, height: 72, alt: '' }), h('span', { text: '塊塊記帳' })))),
      h('ol', { class: 'how' }, step(T.put1, SHARE), step(T.put2, PLUS), step(T.put3)), h('p', { class: 'put-e', text: T.putEnd }));
  }
  /* 圖示寫在網址裡，重新載入一次，iPhone 才會拿到選的那張（first.js） */
  function pick(i) { if (i !== icon()) location.replace(i === 1 ? '?icon=1' : `?icon=${i}`); }
  function install() { if (ask) { ask.prompt(); ask = null; } else { drawPut(); kit.rise($('#put'), $('#put [data-close]')); } }

  /* ---------- 字型是分很多小塊、用到才載的。趁有網路先把畫面上會出現的字載好，沒網路時才不會變樣 ---------- */
  /* 標題那套字只用在這幾句，別的不必載 */
  let warmed = ''; const HEAD = ['ask', 'monthH', 'add', 'stack', 'save', 'log', 'logN', 'fxTitle', 'set', 'put'];
  async function warm() {
    const code = Object.keys(Words.L).find(c => Words.L[c] === kit.T()); if (warmed === code || !navigator.serviceWorker?.controller || !navigator.onLine) return; warmed = code;
    performance.getEntriesByType('resource').forEach(e => { if (/^https:\/\/fonts\./.test(e.name)) fetch(e.name).catch(() => { }); });      // 第一次打開時，這些比 sw.js 早載
    const all = x => typeof x === 'object' ? Object.values(x).map(all).join('') : String(x), T = kit.T(), css = getComputedStyle(document.documentElement);
    for (const [v, w, x] of [['--text', 700, T], ['--head', 400, HEAD.map(k => T[k])]]) { const f = css.getPropertyValue(v).split(',')[0].trim(); if (f) await document.fonts.load(`${w} 16px ${f}`, [...new Set(all(x))].join('')).catch(() => { }); }
  }

  function start(k) {
    kit = k; WidgetLink.start({ ...k, redraw });
    /* 時間和電量底下那一條：在最上面是天空，往下捲換成深紫，白字才看得到 */
    const bar = $('#bar'); let down; const see = () => { const d = scrollY > 6; if (d !== down) bar.classList.toggle('down', down = d); }; addEventListener('scroll', see, { passive: true }); see();
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });      // Android 和電腦版 Chrome
    if (app) navigator.storage?.persist?.().catch(() => { });
    else if (phone) {
      const b = $('#putGo'); b.hidden = false; b.onclick = install; if (/[?&]icon=/.test(location.search)) install(); else setTimeout(() => { if (!$('.sheet.on')) install(); }, 1600);
    }
    if ('serviceWorker' in navigator && !window.noWorker) {
      navigator.serviceWorker.addEventListener('controllerchange', () => setTimeout(warm, 1500));
      navigator.serviceWorker.register('sw.js').then(r => { setTimeout(warm, 2500); let at = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - at > 36e5) { at = Date.now(); r.update().catch(() => { }); } }); }, () => { });
    }
  }
  /* 換語言的時候 */
  function lang() { if (!kit) return; if ($('#put').classList.contains('on')) drawPut(); setTimeout(warm, 1500); }

  return { W, start, lang, rate, save, chips, scan, widget: () => WidgetLink.section(), stays: () => { const T = kit.T(); return WidgetLink.on && T.dataLinked; } };
})();
