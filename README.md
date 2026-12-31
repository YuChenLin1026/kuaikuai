# 塊塊記帳

在美國每天花多少，塊塊幫你揹著。

用 iPhone 的 Safari 打開 <https://yuchenlin1026.github.io/kuaikuai/>，照畫面上的三步裝到桌面。

- 紀錄只存在你的裝置裡，這個網站收不到，也沒有帳號。
- 只有在設定裡填了「桌面小工具」的連接碼，才會把每天的總額、今天各類的金額、預算和匯率傳到作者的 Supabase 資料庫，給 iPhone 桌面上的小工具讀。在小工具上記的帳（金額、分類、日期）會先放在同一個地方，打開 App 就收進手機。備註、店名和照片不會傳，隨時可以按「停止同步」刪掉。
- 裝好打開過一次之後，沒網路也能用。
- 「拍吃的」拍的照片也只存在你的裝置裡，在「整個月」的「吃了什麼」可以點開看。備份會連照片一起存。
- 「拍明細」可以拍收據或刷卡明細，用 [Tesseract.js](https://github.com/naptha/tesseract.js)（Apache 2.0，授權在 `read/LICENSE.txt`；英文字庫來自 `@tesseract.js-data/eng`）直接在裝置上讀字，照片不會傳出去。第一次用會下載約 4.5 MB。
- 匯率來自[加拿大央行](https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/)，用美元和另一種錢各自對加幣的匯率算出來。中文和英文換成台幣，日文換成日圓，韓文換成韓元。
- 字型是 Google Fonts 上的 Chiron GoRound TC 和 Dela Gothic One。數字的字型和塊塊都是這個專案自己畫的。

改了任何檔案，`sw.js` 裡的 `VERSION` 也要換，已經裝好的手機才會拿到新的。
