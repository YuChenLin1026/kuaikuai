/* 最早跑的一小段：網頁還沒畫出來之前就要做好的兩件事 */
(() => {
  /* 選了別的圖示就先換好，加到主畫面時 iPhone 才會拿到這張 */
  const n = /[?&]icon=([23])\b/.exec(location.search)?.[1], $ = s => document.querySelector(s);
  if (n) { $('link[rel="apple-touch-icon"]').href = `icons/${n}-180.png`; $('link[rel="manifest"]').href = `app-${n}.webmanifest`; }

  /* 字型清單直接寫在網頁裡的話，沒載完之前什麼都不會動。這樣放就不用等，字晚一點再換上 */
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.crossOrigin = 'anonymous'; l.href = 'https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@500;700;900&family=Dela+Gothic+One&display=swap'; document.head.append(l);
})();
