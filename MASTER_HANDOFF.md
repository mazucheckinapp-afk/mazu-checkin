# MASTER HANDOFF｜RELEASE-01B

## 正式狀態

- 網址：https://mazucheckinapp-afk.github.io/mazu-checkin/
- Pages：`main:/docs`
- 正式發布 commit：`4b58075b1bb9af251a74d2be807bab359c542628`
- 版本／快取：`1.4.1-share.1`／`mazu-checkin-v23-share-local`
- 發布前回復基準：`58118c37134da3d6499d01e8f38eb8ba55dbea25`

## 已發布

Q版數位護照、35站與正式印章、前景 GPS 規則、拍照打卡、1000字心得、完整紀錄、文化導覽、離線資料、分享圖卡與正式 QR 導流。

## 資料與安全

IndexedDB schema 未更動；更新與回復不得清除使用者的旅程、照片、心得、印章或證書。第36測試點仍停用。文化資料以 templeId 唯讀關聯，不寫入每筆打卡。

## 證據

隔離 Chrome v17→v23 升級與離線 reload PASS；正式站版本、scope、35資料、文化、分享與無公開診斷 UI PASS。真實手機、社群接收與現地定位 NOT RUN。

## 下一步

先收集手機驗收結果；ARCHIVE 年度與文字備份功能僅在新授權後進入隔離開發。不得自行開始原生 App、背景定位或第36點啟用。

## RELEASE-01C 候選

- 正式 PWA 功能 commit：`eb9999fd841a95bfef28dcc5c64201bd0913f3ac`；版本／快取：`1.4.2-release.1`／`mazu-checkin-v24-release01c-local`。
- 第36點「賴家村天后宮（測試點）」以 `mazu-test-points` 隔離；不計入正式35站、旅程、印章、證書、備份或歷年資料。
- 六種原創音效已經 manifest SHA 驗證；提供前景十次順序播放、音量、靜音、停止、設定保存與離線快取。背景／鎖屏與實機手機仍未驗證。

---

## 現行正式交接索引｜V1.5.6（2026-12-17）

本文件上方的 RELEASE-01B／RELEASE-01C 內容為原始歷史紀錄，**保留原文且不得以現況覆寫**。目前正式狀態以本節及下列 V1.5.6 原始主交接文件為準。

- 正式網址：https://mazucheckinapp-afk.github.io/mazu-checkin/
- GitHub Pages 來源：`main:/docs`
- 正式產品 commit：`c1459e95735b93d1bd12e77a8d746ce0e03f434a`
- 發布紀錄 commit：`ce4c85d1c0789a31e8f780f16ca37f43f3a1f1e9`
- 正式版本／Service Worker 快取：`V1.5.6`／`mazu-checkin-v46`
- 直接回滾基準：V1.5.5／`mazu-checkin-v37`／`5a286118d1eb3ba61a10359c0055a2a73da95b1a`
- 教師提供且原樣保存的主交接文件：`MAZU_CHECKIN_V1.5.6_MASTER_HANDOFF_2026-12-17.md`（SHA-256：`BD9307EE72098CC7F99A2D9B8B1FB62BF86556B8C0FFC8D68F3AEE9DB671DF48`）
- 本次逐段交叉核對表：`V1.5.6_MASTER_HANDOFF_CROSSCHECK.md`

V1.5.6 的品牌、資產與智慧財產權稽核文件均屬其完成當時的原始結論；不得倒改其候選／未發布表述。真實 iPhone／Android／LINE 實測維持 **NOT RUN**，Google Search Console 與逐案商標／權利查核維持 **PENDING**。後續版本以 `HANDOFF.md` 的新增交接段落續記。

## 現行正式交接狀態｜V1.5.7（2026-12-17）

- 正式產品 commit：`226ac3fa75f9fb9d2ee43cebc296e6b79b35c223`；文件整合 commit：`e559b7e892a0298c7042f95be57e0480abc06b57`。
- 正式識別：`V1.5.7`／`mazu-checkin-v47`；正式網址與 Pages 來源不變。
- 變更限於「使用說明」的拍照打卡定位、照片與心得說明，以及必要版本／快取識別；GPS 演算法、資料結構、品牌圖像、35 枚紀念章與第36測試資料隔離均未變更。
- 正式站已讀回 V1.5.7／v47、教師指定兩段文案、頁面標題與既有核准資產。桌面 Chromium 的離線重載與正式／第36測試資料隔離為 PASS；已安裝 PWA 升級、真實手機／LINE、實體相機與現地 GPS 仍為 **NOT RUN**，Google Search Console 與智慧財產權查核仍為 **PENDING**。
- 回滾：以一般新 commit 將 `docs/` 回復至 `c1459e95735b93d1bd12e77a8d746ce0e03f434a`（V1.5.6／v46）並使用新的 cache key 發布；V1.5.5／v37／`5a286118d1eb3ba61a10359c0055a2a73da95b1a` 保留為歷史回滾基準。不得 force push 或清除 IndexedDB。

## V1.5.8 外部品牌圖示候選（未發布）

教師與學生共同提出外部桌面圖示去除白色留白的視覺改善。候選以 V1.5.7／`226ac3fa75f9fb9d2ee43cebc296e6b79b35c223` 為基準，候選識別為 `1.5.8`／`mazu-checkin-v48`，詳情見 `V1.5.8_EXTERNAL_ICON_AUDIT.md`。此候選只更換外部安裝、桌面與分頁圖示；App 內左上角圓形 Logo 維持既有 `mazu-q-192.png`。尚未取得正式發布授權，真實 iPhone／Android／Windows PWA 圖示驗收維持 **NOT RUN**。

## 現行正式交接狀態｜V1.5.8（2026-12-17）

- 正式產品 commit：`fd81bf67067a76849772539cab7678a788d1b388`；正式識別：`V1.5.8`／`mazu-checkin-v48`；網址與 Pages 來源不變。
- V1.5.8 僅更新外部安裝、桌面與分頁圖示。教師藍天白雲原圖保存在 `docs/icons/mazu-external-brand-source.jpg`，App 內頁首 Logo、名稱、護照、紀念章、分享、GPS、打卡與資料結構均未更動。
- 公開 Manifest／圖示／Service Worker 已驗證；iPhone、Android、Windows 已安裝 PWA 圖示升級與 LINE 為 **NOT RUN**，智慧財產權與商標查核為 **PENDING**。
- 直接回滾基準為 V1.5.7／`mazu-checkin-v47`／`226ac3fa75f9fb9d2ee43cebc296e6b79b35c223`；必須以一般新 commit 與新 cache key 回復，不得 force push 或清除使用者資料。

## V1.5.9 智慧問卷邀請候選（未發布）

研究期間候選以 V1.5.8／`fd81bf67067a76849772539cab7678a788d1b388` 為直接基準，候選識別為 `1.5.9`／`mazu-checkin-v49`。正式新打卡的資料與紀念章成功儲存後，會在紀念章儀式關閉時一次性邀請使用者自願填寫既有 Google 表單；第36測試點、修改既有資料與失敗路徑均不會觸發。集中開關位於 `docs/research-survey.js`，研究結束時將 `RESEARCH_SURVEY_ENABLED` 設為 false 即可同時停用自動與手動入口。完整稽核：`V1.5.9_RESEARCH_SURVEY_AUDIT.md`。本候選尚未發布；真實手機／LINE 為 **NOT RUN**，外部表單接收端與智慧財產權查核為 **PENDING**。

## 現行正式交接狀態｜V1.5.9（2026-12-18）

- 正式產品 commit：`51546afc4461f494938d3ca946e9a1f2f4820468`；候選功能 commit：`5715687b8fd92163e05684cf5b47b7d5f0eee46a`；正式識別：`V1.5.9`／`mazu-checkin-v49`。
- 一次性問卷只在正式新站點成功保存、紀念章儀式後顯示；狀態不綁版本。教師研究結束後可將 `docs/research-survey.js` 的 `RESEARCH_SURVEY_ENABLED` 設為 `false`，使用新 cache key 發布，無須也不得清除使用者資料。
- 公開資產與本機回歸已驗證；真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**。Google Forms 實際提交接收端、智慧財產權與商標查核為 **PENDING**。直接回滾：V1.5.8／v48／`fd81bf67067a76849772539cab7678a788d1b388`，以一般新 commit 回復。

## V1.5.10 紀念章導覽圖示（發布前）

V1.5.10 僅以教師提供的 `docs/assets/nav-memorial-stamp.svg` 取代底部「我的紀念章」燈籠，固定為 32×32 CSS px、保留按鈕可讀名稱與所有互動。候選識別為 `1.5.10`／`mazu-checkin-v50`，完整稽核在 `V1.5.10_MEMORIAL_NAV_ICON_AUDIT.md`；直接回滾基準為 V1.5.9／`51546afc4461f494938d3ca946e9a1f2f4820468`。不得以此項調整改動其他四個導覽圖示、功能或資料。

## 現行正式交接狀態｜V1.5.10（2026-12-18）

- 正式產品 commit：`f46a92ffbb9bbb8bbdd8b1f27e8601386a260ac3`；正式識別：`V1.5.10`／`mazu-checkin-v50`。
- 底部「我的紀念章」已使用教師原始 SVG；公開雜湊已與來源一致比對。其他四個導覽圖示、功能、資料與保護資產未變。
- 真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**；Google Forms 接收端、智慧財產權與商標為 **PENDING**。直接回滾為 V1.5.9／v49／`51546afc4461f494938d3ca946e9a1f2f4820468`，以一般新 commit 與新 cache key 回復。

## V1.5.11 導覽對齊（發布前）

V1.5.11 將五個底部導覽按鈕統一為 24px 圖示容器、16px 文字列及 3px 間距，紀念章 SVG 顯示由 32px 調整為 24px，沒有單獨位移補丁。390px Chromium 五項圖示／文字列量測差異為 0px，詳細證據在 `V1.5.11_NAV_ALIGNMENT_AUDIT.md`。候選識別 `1.5.11`／`mazu-checkin-v51`；直接回滾 V1.5.10／`f46a92ffbb9bbb8bbdd8b1f27e8601386a260ac3`。

## 現行正式交接狀態｜V1.5.11（2026-12-18）

- 正式產品 commit：`ad01a240ccd3882c77fc2cb24dff077c9fb1f89c`；正式識別：`V1.5.11`／`mazu-checkin-v51`；GitHub Pages 來源維持 `main:/docs`。
- 五個底部導覽使用共同 24px 圖示列、16px 文字列和 3px 間距；紀念章 SVG 僅由 32px 顯示縮至 24px，原始設計及 Git 內容不變。390px Chromium 量測圖示與文字列差異均為 0px。
- 真實 iPhone／Android／LINE／已安裝 PWA 與 WebKit 為 **NOT RUN**；Google Forms 接收端、智慧財產權與商標為 **PENDING**。直接回滾：V1.5.10／v50／`f46a92ffbb9bbb8bbdd8b1f27e8601386a260ac3`，以一般新 commit 與新 cache key 回復。

## V1.5.12 使用者研究問卷整合（發布前）

V1.5.12 僅將 App 使用者研究問卷改為教師提供的 Google Forms B 卷「使用體驗與文化價值調查」，手動入口與原有一次性成功打卡邀請共用同一 URL。A 卷維持外部社群招募用途，未放入 App。入口標題統一為「使用體驗問卷」，不增加帳號、配對碼、個資或自動資料傳送。候選識別 `1.5.12`／`mazu-checkin-v52`，完整稽核為 `V1.5.12_RESEARCH_SURVEY_AUDIT.md`；直接回滾 V1.5.11／`ad01a240ccd3882c77fc2cb24dff077c9fb1f89c`。

## 現行正式交接狀態｜V1.5.12（2026-12-18）

- 正式產品 commit：`0974db846450cb2011918880d876e4288175fb28`；正式識別：`V1.5.12`／`mazu-checkin-v52`；GitHub Pages 來源維持 `main:/docs`。
- App 的唯一研究問卷設定為 B 卷「使用體驗與文化價值調查」。手動入口與一次性正式打卡邀請共用同一 URL；A 卷未進入 App，未建立配對碼、登入、追蹤或自動資料傳送。
- 真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**；Google Forms 實際提交接收端、智慧財產權與商標為 **PENDING**。直接回滾：V1.5.11／v51／`ad01a240ccd3882c77fc2cb24dff077c9fb1f89c`，以一般新 commit 與新 cache key 回復。

## V1.5.13 網站累積造訪統計（發布前）

V1.5.13 以 GoatCounter 官方程式及公開 `TOTAL.json` 顯示全站累積造訪數。統計程式只在正式 GitHub Pages 網域的單次 App 載入中執行，五個面板切換不重複送事件；localhost、開發、自動化與測試站不載入。數值只有大於零才顯示，零、錯誤、離線或無效資料均隱藏。隱私政策已補充網站造訪、來源、國家與瀏覽器語言統計，且不會送出 App 內容。候選識別 `1.5.13`／`mazu-checkin-v53`；完整稽核為 `V1.5.13_GOATCOUNTER_AUDIT.md`；直接回滾 V1.5.12／`0974db846450cb2011918880d876e4288175fb28`。

## 現行正式交接狀態｜V1.5.13（2026-12-19）

- 正式產品 commit：`b59baf5d19e5953d54f0074eedd7dc30470fe21e`；正式識別：`V1.5.13`／`mazu-checkin-v53`；GitHub Pages 來源維持 `main:/docs`。
- GoatCounter 僅在正式網域的單一頁面載入時使用官方程式計數；公開累積 JSON 只有大於零才顯示。正式發布讀回時 JSON 為零，故統計文字依規格隱藏，正數線上顯示維持 **PENDING**，不得人為增加數字。
- 真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**；GoatCounter 後台報表、Google Forms 接收端、智慧財產權與商標為 **PENDING**。直接回滾：V1.5.12／v52／`0974db846450cb2011918880d876e4288175fb28`，以一般新 commit 與新 cache key 回復。

## Google Search Console 網站所有權驗證（發布前）

在 V1.5.13／v53 上，僅於正式首頁 `<head>` 新增 Google 指定 `google-site-verification` meta。Canonical、Open Graph、描述、GoatCounter、sitemap、App 功能、PWA 快取與版本均不變；發布後以公開原始 HTML 驗證標記。直接回滾維持 V1.5.13 產品 `b59baf5d19e5953d54f0074eedd7dc30470fe21e`，採一般新 commit，無須或不得清除使用者資料。

## Google Search Console 網站所有權驗證｜正式發布（2026-12-19）

- 正式產品 commit：`dd0477e401120da6b629c93e0a9aeffabb8dc4b6`；V1.5.13／v53 維持不變。GitHub Pages `main:/docs` 已建置完成。
- 正式首頁 HTTP 200 的 `<head>` 含一個指定驗證 meta，canonical、Open Graph 與 sitemap 均已讀回正常；未改 GoatCounter 或 App 功能。
- Google Search Console 後台點選「驗證」與後續索引提交需由教師登入後完成，維持 **NOT RUN**。如需撤回，採一般新 commit 移除 meta，不清除使用者資料。

## V1.5.14 Google Sheets／Apps Script 累積造訪統計（發布前）

- 基準為 V1.5.13／`mazu-checkin-v53` 的最新交接 commit `48da093cff825e366a887c3c388db00864aeff4e`；候選識別 `1.5.14`／`mazu-checkin-v54`。Search Console verification meta、SEO、sitemap、問卷、35 枚紀念章、GPS、IndexedDB 與第36隔離保持不變。
- V1.5.13 的 GoatCounter runtime 已以 Google Sheets／Apps Script 取代。正式 App 單次載入以 GET `action=read`、form-urlencoded POST `action=inc&rid=...` 取伺服器確認數字；8 小時內復用隨機 rid，面板切換不增加統計。零、無效、失敗或離線不顯示文字。
- 不使用 API 金鑰、JSON POST、`no-cors` 或本機加一預估；不傳送定位、照片、心得、打卡或其他 App 資料。完整驗證與回滾見 `V1.5.14_SHEETS_COUNTER_AUDIT.md`。
- 隔離 mock 跨網域、並行、重複 rid、錯誤與版面回歸均為 PASS。正式端僅以無效 rid 驗證回應及拒絕機制，未進行有效 rid 寫入；真實正數顯示為 **PENDING**，真實手機／LINE／已安裝 PWA 為 **NOT RUN**，Google Forms 接收端、智慧財產權與商標為 **PENDING**。

## 現行正式交接狀態｜V1.5.14（2026-12-19）

- 正式產品 commit：`5e54df1ccdaee4615a2bae7d22ff71db8e3e311d`；正式識別：`V1.5.14`／`mazu-checkin-v54`；GitHub Pages 來源維持 `main:/docs`。
- GoatCounter runtime 已完全移除。Apps Script 計數只在正式 App 載入時送出 form-urlencoded `action=inc` 與 8 小時有效的隨機 rid；畫面只顯示服務端確認的正整數。零、無效、離線或失敗時隱藏。
- 公開 `version.json`、`sw.js`、首頁、`visitor-counter.js` 和 sitemap 均已驗證；Search Console verification meta 仍存在。為避免污染統計，未以有效 rid 造訪正式 App。
- 正式正數顯示為 **PENDING**（發布時 API count 為 0）；真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**。Google Forms 接收端、智慧財產權與商標維持 **PENDING**。回滾至 V1.5.13 時必須建立一般新 commit、保留 Search Console meta 並使用全新 cache key；不得 force push 或清除使用者資料。

## V1.5.15 智慧按需統計同步（發布前）

- 以 V1.5.14／`mazu-checkin-v54`／`5e54df1ccdaee4615a2bae7d22ff71db8e3e311d` 為直接回滾基準；候選識別為 `1.5.15`／`mazu-checkin-v55`。
- 原單次 App 載入 POST 不變；統計 GET 獨立為可視區按需讀取，使用 IntersectionObserver 及 180 秒單次請求冷卻。前景恢復、online、pageshow、面板切換不得自行 POST，也不設計自動輪詢。
- 零值／錯誤仍隱藏文字，但穩定 sentinel 保持可觀察；動態 Apps Script API 使用 network-only `no-store`，不進 Service Worker 資產快取。完整測試與回滾：`V1.5.15_VIEWPORT_COUNTER_AUDIT.md`。

## 現行正式交接狀態｜V1.5.15（2026-12-19）

- 正式產品 commit：`24e5cc957ec7c8bd71f4e950a767e200ed539012`；正式識別：`V1.5.15`／`mazu-checkin-v55`；GitHub Pages 來源維持 `main:/docs`。
- 統計 GET 僅在安裝說明可視 sentinel、前景、網路、180 秒冷卻與無 in-flight 請求時發生；POST 維持既有 App 載入一次。沒有輪詢或背景同步，生命週期事件不會自行 POST。
- 公開版本、Service Worker、統計模組、SEO Search Console meta 和 sitemap 已驗證。正式正數畫面、有效 rid 寫入與真實 iPhone／Android／LINE／已安裝 PWA 為 **PENDING／NOT RUN**；不得為驗收灌入統計。
- 回滾至 V1.5.14 時建立一般新 commit、保留 Search Console meta 並使用全新 cache key；不得 force push、清除 Google Sheets 或使用者資料。

## 現行正式交接狀態｜V1.5.16（2026-12-19）

- 正式產品 commit：`7aee5ef1de99e7ee641a9c2781aae9370070ae5c`；正式識別：`V1.5.16`／`mazu-checkin-v56`；以 non-force fast-forward 發布至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- Smart Install 以瀏覽器能力優先：standalone 隱藏推廣，任何有效原生事件直接安裝，非 Chrome Android 無事件顯示 Chrome 通用引導，Chrome 無事件保留手動備援，iPhone 原流程不變。正式網站已讀回版本、快取、完整 Intent、首頁模組引用與 Manifest identity。
- 本機自動化與回歸為 PASS；V1.5.16 真實 Android Chrome、Samsung Internet、搜尋 App、LINE／社群、Chrome Intent 失敗、iPhone Safari 與已安裝 PWA 升級均為 **NOT RUN**。直接回滾基準：V1.5.15／v55／`24e5cc957ec7c8bd71f4e950a767e200ed539012`，必須一般新 commit 加新 cache，不得 force push 或清除資料。

## V1.5.16 Smart Install 3.0（本機候選，未發布）

- 正式基準為 V1.5.15／`mazu-checkin-v55`／產品 `24e5cc957ec7c8bd71f4e950a767e200ed539012`、發布紀錄 `bfd5962d67e7315c593199900f5db73667f99835`；候選為 `1.5.16`／`mazu-checkin-v56`，僅在隔離 `codex/v1-5-16-smart-install3` 建立，未 push 或部署。
- 復用 V1.5.5 歷史核心 `1fe4c9d5a14677033f09b1350014d179cdb461b9`：standalone 優先隱藏，任何有效 beforeinstallprompt 優先顯示「立即安裝媽祖打卡」，未取得事件才依環境引導。非 Chrome Android 使用通用 Chrome 引導；Chrome 無事件仍保留手動備援；iPhone 不變。
- 本機模擬、五種窄寬、離線、資料隔離、統計、Manifest 與印章保護均 PASS。V1.5.16 Android／iPhone／社群／已安裝 PWA 真機驗收仍為 **NOT RUN**；不得用 V1.5.15 的單機 Chrome PASS 取代。詳細稽核：`V1.5.16_SMART_INSTALL3_AUDIT.md`。

## V1.6.0 候選｜智慧文化巡禮成就與社群分享（2026-12-20）

- 基準：正式 `origin/main` 發布紀錄 `e28487871a8e765469a516b6349106fc47bfaf57`；產品 `7aee5ef1de99e7ee641a9c2781aae9370070ae5c`，V1.5.16／`mazu-checkin-v56`。候選於隔離分支 `codex/v1-6-0-smart-cultural-pilgrimage`，不得視為正式發布。
- 候選：V1.6.0／`mazu-checkin-v57`；新增成就計算、顯示、儀式與不含個資的 Canvas 分享圖卡。正式 ID 只計 `temple_01`、16、28、32、33、34、35 核心與 01–35 正式集合；第36、無效與未成功寫入不計。
- 候選驗證 PASS：自動規則矩陣、語法、v57 預快取、320px 預覽與三張 WebP 瀏覽器載入。NOT RUN：真機 Web Share／社群、離線、Service Worker 與已安裝 PWA 更新；正式站未開啟互動、未增加統計。詳見 `V1.6.0_ACHIEVEMENT_AUDIT.md`。
- 回復待發布時使用一般新 commit 回復 V1.5.16 產品，另升新 cache key；不 force push、不清 IndexedDB。

## 現行正式交接狀態｜V1.6.0（2026-12-20）

- 正式產品 commit：`a0bc78b60dfff4e24e7fe32a00bab8d0a6d79431`；正式識別：V1.6.0／`mazu-checkin-v57`。由 V1.5.16 發布紀錄 `e28487871a8e765469a516b6349106fc47bfaf57` 以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 智慧文化巡禮成就以已儲存、有效的正式宮廟打卡 ID 計算，僅納入 `temple_01` 至 `temple_35`；第36測試點、無效與已刪除紀錄不計。三項 7／21／35 成就、三張 WebP 與本機 1080×1080 PNG 分享圖卡已發布；不變更 IndexedDB schema 或既有資料。
- 線上 PASS：正式無參數 URL 已讀回 V1.6.0、v57、三個成就模組、三張正式資產、Manifest identity、Smart Install、統計與問卷模組。發布前自動化涵蓋成就引擎、解鎖／鎖定分享、儀式與問卷順序、正式／第36隔離、35枚紀念章與既有功能回歸；測試未寫入正式統計。
- NOT RUN：真實 iPhone／Android、LINE／Threads／Instagram、Web Share、下載、真機離線及已安裝 PWA 升級／既有裝置資料保留。Google Forms 接收端、智慧財產權與商標仍為 **PENDING**。回滾至 V1.5.16：以一般新 commit 回復產品 `7aee5ef1de99e7ee641a9c2781aae9370070ae5c` 內容並採用新的 Service Worker cache；不得 force push 或清除本機資料。

## V1.6.1 智慧巡禮成就介面修正（2026-12-20）

- 以 V1.6.0 正式產品 `a0bc78b60dfff4e24e7fe32a00bab8d0a6d79431`／v57 為直接回滾基準，在隔離 `codex/v1-6-1-achievement-ui` 開發；原 `D:\mazu-checkin` 的既有工作內容保持不變。
- 成就卡改用持續的單一展開狀態及共用事件處理，避免重新渲染後的收合控制失效；展開時上下均有「⌃ 收合巡禮成就」，收合時恢復「⌄ 展開巡禮成就」，並同步 `aria-expanded`。
- 移除公開巡禮說明的內部研究查核句。宮廟探索僅在 UI 層隱藏彰化聖安宮、西螺福興宮、彰化南瑤宮的指定 notes chip，不刪除 `temple_data.json` 資料或影響其他功能。
- 目標識別：V1.6.1／`mazu-checkin-v58`。本機回歸 PASS；真實 iPhone／Android／社群／已安裝 PWA 仍為 **NOT RUN**。發布後回滾採一般新 commit 回復 V1.6.0 並使用新的 cache，不得 force push 或清除資料。

## 現行正式交接狀態｜V1.6.1（2026-12-20）

- 正式產品 commit：`7dc40af543a2661d7d6422a222274eea3d906cb3`；發布紀錄：`76e64d271772c8a6bf19cc167cd231f34ce98bd7`；正式識別：V1.6.1／`mazu-checkin-v58`。以 non-force fast-forward 發布至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 成就介面以單一持續狀態提供上／下收合操作，更新 `aria-expanded` 且重新計算後仍可運作。公開說明已移除指定內部備註；三個指定宮廟原始 notes 保留，僅不產生 UI 標籤容器。
- 線上 HTTP 讀回版本、v58、成就腳本、探索腳本及 Manifest identity 為 PASS；真實 iPhone／Android／社群／已安裝 PWA、Web Share、下載、真機離線與既有裝置資料升級仍為 **NOT RUN**。直接回滾：V1.6.0／v57／`a0bc78b60dfff4e24e7fe32a00bab8d0a6d79431`，以一般新 commit 與新 cache 回復，不得 force push 或清除資料。

## V1.6.2 雙平台手機安裝說明完善（2026-12-20）

- 正式基準為 V1.6.1／v58／產品 `7dc40af543a2661d7d6422a222274eea3d906cb3`、發布紀錄 `5449f80dbb81581fbc20321aec214619ed266b75`；在隔離 `codex/v1-6-2-install-copy` 完成。
- iPhone Safari 安裝說明與 Smart Install 3.0 原有按鈕／能力判斷完全保留。Android 說明置於 iPhone 與拍照打卡之間，包含 Google Chrome 直接安裝、Chrome 右上角選單與 LINE／不支援瀏覽器的 Chrome 引導。
- 目標識別：V1.6.2／`mazu-checkin-v59`。桌面、320–430px、離線、Smart Install、統計、問卷、成就與正式／第36隔離自動化回歸為 PASS；真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**。回滾採一般新 commit 回復 V1.6.1 並使用新 cache，不得 force push 或清除資料。

## V1.6.3 Google 搜尋品牌識別與 SEO 優化（2026-12-20）

- 正式基準為 V1.6.2／v59／產品 `6390a677c52a43770f9b0663d82e7292e0722e83`、發布紀錄 `2664450b67bc078fb0793006dbcfbbc29c11807a`；隔離 `codex/v1-6-3-seo` 開發。
- 網頁 title 與 OG title 採「媽祖智慧打卡｜朝聖之路」；description 同步教師指定文案，新增 OG site name／locale 與既有 192px 品牌 PNG favicon 引用。Canonical、Search Console verification、OG image、Apple Touch Icon、Manifest id／scope／start_url／short name 均不變。
- 根網域 `mazucheckinapp-afk.github.io` 目前 HTTP 404，沒有根 favicon 或 robots；Google 對站名與 favicon 以 hostname 而非子目錄處理，故本 Repo 的 `/mazu-checkin/` metadata 無法保證改變搜尋結果。建立根網域品牌入口是後續候選方案，需另行授權；本次未建立 Repository、搬遷網址或改變 Service Worker scope。
- 目標識別：V1.6.3／`mazu-checkin-v60`。本機 metadata／資產／功能回歸為 PASS；Google 重新檢索、真實裝置與社群為 **NOT RUN**，智慧財產權／商標為 **PENDING**。回滾採一般新 commit 回復 V1.6.2 並使用新 cache，不得 force push 或清除資料。

## 現行正式交接狀態｜V1.6.3（2026-12-20）

- 正式產品 commit：`18fe56aad3183f0d6482d6b679db80c31ca2c97d`；發布紀錄：`7801a106c65ac4a4f878b120a2cff5d2897b8f4d`；正式識別：V1.6.3／`mazu-checkin-v60`。以 non-force fast-forward 發布至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 公開首頁已讀回新 title、教師指定 description、完整 OG 欄位、canonical、Search Console verification 和既有 192px 品牌 favicon；OG image、Apple Touch Icon、Manifest PWA identity 均保留。
- 根網域仍為 HTTP 404，故無法由 `/mazu-checkin/` 子目錄單獨控制 Google hostname 層級站名／favicon；根網域品牌入口需另案授權。Google 實際重新檢索、真實裝置與社群預覽為 **NOT RUN**；智慧財產權／商標為 **PENDING**。直接回滾：V1.6.2／v59／`6390a677c52a43770f9b0663d82e7292e0722e83`，一般新 commit 與新 cache，不得 force push 或清除資料。

## V1.6.4 媽祖金光祈福動畫（發布前，2026-12-20）

- 基準：`origin/main` `da474db62b4541afd2772f2b3071ba8c78b183b3`（V1.6.3／`mazu-checkin-v60`）；直接產品回滾為 `18fe56aad3183f0d6482d6b679db80c31ca2c97d`。隔離分支／worktree：`codex/v1-6-4-golden-blessing`。原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容維持原樣。
- 教師指定原型 `D:\下載\mazu-golden-blessing-preview-v3.html` 已存在；僅擷取其內嵌透明 PNG 角色，轉為 lossless WebP `docs/images/mazu-blessing.webp`（1254×1254、SHA-256 `C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`），不重新生成、翻轉或裁切，也未帶入原型示意數據。
- 首頁以獨立非互動裝飾層取代燈籠：角色在金光前方，標題與按鈕在更高層；有 44 秒光束、5.6 秒呼吸／浮動與雙 3.8 秒光波。`prefers-reduced-motion` 會關閉效果；背景、不可視與非探索面板依 Page Visibility、IntersectionObserver 及 `mazu-panel-change` 暫停。
- 目標識別：V1.6.4／`mazu-checkin-v61`；CSS、控制程式及 WebP 納入 Service Worker 預快取。320～430px 與桌面 Chromium、語法、成就引擎、無水平溢出、面板暫停／恢復及 35 枚印章無變更為 PASS。真實 iPhone／Android／LINE／已安裝 PWA 與真機離線仍為 **NOT RUN**；詳見 `V1.6.4_GOLDEN_BLESSING_AUDIT.md`。

## 現行正式交接狀態｜V1.6.4（2026-12-20）

- 正式產品 commit：`e82ed6493cb7f11aeb00968c5c76d3183c4e60ed`；正式識別：V1.6.4／`mazu-checkin-v61`。於 `2026-12-20 16:52:00 +08:00` 以 non-force fast-forward 發布至 `origin/main`，GitHub Pages 維持 `main:/docs`；Pages workflow `50604171001` 結果成功。
- 線上 HTTP 讀回 PASS：`version.json` 為 1.6.4／v61，`sw.js` 預快取 `golden-blessing.css`、`golden-blessing.js` 與 `images/mazu-blessing.webp`；三個資產均為 200，正式 WebP 的 SHA-256 為 `C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`，與產品 commit 一致。
- 未變更 GPS、打卡、成就、安裝、問卷、統計、35枚印章、正式／第36隔離、IndexedDB、Manifest、SEO 或圖示。真實 iPhone／Android／LINE／已安裝 PWA、真機離線、減少動態效果與生命週期仍為 **NOT RUN**。直接回滾：V1.6.3／v60／`18fe56aad3183f0d6482d6b679db80c31ca2c97d`，一般新 commit 加新 cache，不得 force push 或清除資料。

## V1.6.5 媽祖金光祈福動畫・響應式版面優化（發布前，2026-12-20）

- 基準：V1.6.4／`mazu-checkin-v61`，產品 `e82ed6493cb7f11aeb00968c5c76d3183c4e60ed`、發布紀錄 `6146b75426b03c0475f71c21e80ddeffc019e082`。隔離 worktree `codex/v1-6-5-golden-blessing-responsive`；原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容完整保留。
- V1.6.4 的全卡文字漸層 z-index 高於角色，會遮住臉部與雙手。候選改用外層出框／內層背景裁切：背景卡 z0、文字 wash z2、角色 z3、文字 z4；文字採獨立寬度，避免用單純 z-index 處理實際排版。
- 角色依容器寬度為約43%（320–359）、46%（360–389）、49%（390–429）、52%（430–480）與桌面 `clamp()`；頭飾、角色右側與光芒可自然出框但不造成水平捲動。原 lossless WebP 未改，SHA-256 `C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`；35 枚紀念章無變更。
- 候選識別：V1.6.5／`mazu-checkin-v62`。本機 Chromium 已逐張檢視 320／360／375／390／393／414／430／480／768／1024／1440px：角色臉部、笑容、合十手勢、圓角、文字、GPS 卡與操作均完整，無水平溢出；語法、成就引擎、生命週期、減少動態效果與預快取配置均 PASS。真實 iPhone／Android／LINE／已安裝 PWA／真機離線仍為 **NOT RUN**。完整證據見 `V1.6.5_GOLDEN_BLESSING_RESPONSIVE_AUDIT.md`。
- 發布後回滾：以一般新 commit 回復 V1.6.4 產品內容並使用新 Service Worker cache；禁止 force push 或清除 IndexedDB、localStorage、照片、心得或打卡資料。

## 現行正式交接狀態｜V1.6.5（2026-12-20）

- 正式產品 commit：`5afd92062787147bd8e097e8d4ec44ea94368e99`；正式識別：V1.6.5／`mazu-checkin-v62`。於 `2026-12-20 17:38:59 +08:00` 以 non-force fast-forward 發布至 `origin/main`；GitHub Pages 維持 `main:/docs`，Pages build `1484803227` 已完成。
- 線上 HTTP 讀回 PASS：首頁、`version.json`、`sw.js`、`golden-blessing.css`、`golden-blessing.js` 及 `images/mazu-blessing.webp` 均為 HTTP 200；正式版本、v62、雙容器圖層、控制程式與首頁引用正確。WebP 回應為 `image/webp`、855,384 bytes，SHA-256 `C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`，與保護來源一致。
- 原工作目錄的 70 項既有未提交／未追蹤內容未改動。真實 iPhone／Android／LINE／已安裝 PWA 升級、真機離線、真機減少動態效果與前景／背景生命週期仍為 **NOT RUN**。直接回滾為 V1.6.4／v61／`e82ed6493cb7f11aeb00968c5c76d3183c4e60ed`；使用一般新 commit 與新 cache，禁止 force push 或清除資料。

## V1.6.6 首頁原始視覺恢復與介面簡化（發布前，2026-12-20）

- 基準：V1.6.5／`mazu-checkin-v62`／產品 `5afd92062787147bd8e097e8d4ec44ea94368e99`、發布紀錄 `f500d8250965364f1855b1d3d067406b98959094`。原始主視覺視覺基準為首次導入動畫前的 V1.6.3 產品 `18fe56aad3183f0d6482d6b679db80c31ca2c97d`。隔離 worktree `codex/v1-6-6-original-hero`；原 `D:\mazu-checkin` 的既有未提交／未追蹤內容完整保留。
- 這是局部首頁恢復，並非整站 Git 回退：還原原始 `.hero` 紅金漸層、淡化燈籠、文字、圓角、留白與 RWD，移除 V1.6.4/1.6.5 專用動畫 CSS、JS、角色 WebP、首頁引用與 SW 預快取。所有非動畫功能、品牌、圖示、PWA 身分與使用者資料保持不變。
- 候選識別：V1.6.6／`mazu-checkin-v63`。Chromium 逐張檢視 320／360／375／390／414／430／480／768／1024／1440px：原視覺恢復、無角色／動畫、無水平溢出；語法、版本、快取、成就引擎、35 枚印章與變更範圍皆 PASS。真實 iPhone／Android／LINE／已安裝 PWA／真機離線仍為 **NOT RUN**。詳見 `V1.6.6_ORIGINAL_HERO_RESTORE_AUDIT.md`。
- 回滾：如需回復動畫，建立一般新 commit 回到 V1.6.5 產品 `5afd92062787147bd8e097e8d4ec44ea94368e99` 的相應內容，並使用新 cache；禁止 force push 或清除資料。

## 現行正式交接狀態｜V1.6.6（2026-12-20）

- 正式產品 commit：`5f751844d769c46214bd774ba5bd5197d1e07844`；正式識別：V1.6.6／`mazu-checkin-v63`。於 `2026-12-20 21:22:40 +08:00` 以 non-force fast-forward 發布至 `origin/main`，GitHub Pages 維持 `main:/docs`；Pages build `1485338742` 已完成。
- 線上讀回 PASS：首頁、`version.json`、`sw.js` 均為 HTTP 200，正式版本與 v63 正確；首頁沒有動畫 script、Service Worker 沒有動畫資產，舊動畫 CSS、JS、WebP 均為 HTTP 404。原紅金 hero 漸層、淡化燈籠、文字排列、圓角與留白恢復為動畫導入前的 V1.6.3 設計。
- 原工作目錄既有未提交／未追蹤內容未改動。真實 iPhone／Android／LINE／已安裝 PWA 升級、真機離線與資料保留仍為 **NOT RUN**。直接回滾為 V1.6.5／v62／`5afd92062787147bd8e097e8d4ec44ea94368e99`，須用一般新 commit 與新 cache；禁止 force push 或清除資料。

## 現行正式交接狀態｜V1.6.7 Smart Install 3.1（2026-12-21）

- 正式產品：`0f09f42b650813f4e0f922a46b7b4b14ded3026c`；識別：V1.6.7／`mazu-checkin-v64`。以 V1.6.6／v63／產品 `5f751844d769c46214bd774ba5bd5197d1e07844` 為基準，在隔離 `codex/v1-6-7-smart-install31` 開發；原 `D:\mazu-checkin` 的 70 項既有工作保持原樣。
- 修正 GSA／內建瀏覽器可能有 Chrome token、卻沒有網址列與三點選單的備援失配：有效 `beforeinstallprompt` 現在優先直接安裝；無事件才提供使用者主動 Chrome Intent、Play 商店、複製網址、關閉／稍後與三步驟操作示意。Intent 有 2.5 秒重複防護，網站不保證 Chrome、跳轉或安裝成功。
- 新增離線預快取的 `docs/images/install-guide-android.svg`；它是紅金色操作示意而非實機截圖。iPhone 流程、PWA Manifest 身分、資料與所有非安裝功能未變。
- 本機 **SIMULATED PASS**：GSA／Chrome 原生事件、GSA／Samsung／LINE／Facebook 備援、取消、已安裝、iPhone 保護、320–430px、離線、JS／JSON／SW、問卷與 35 枚印章保護。真實 GSA、Android Chrome、Samsung、LINE、Facebook／Instagram、iPhone、已安裝 PWA 升級與真機離線均為 **NOT RUN**；完整矩陣及教師驗收步驟見 `V1.6.7_SMART_INSTALL31_AUDIT.md`。
- 回滾：以一般新 commit 回復 V1.6.6 產品 `5f751844d769c46214bd774ba5bd5197d1e07844` 的 Smart Install 內容，採新 cache 發布；不得 force push 或清除任何使用者資料。

## 現行正式交接狀態｜V1.6.8 系統資訊與服務介面微調（2026-12-21）

- 正式產品：`05c45651b03504819a9e6deb169c0728f3d589c1`；識別：V1.6.8／`mazu-checkin-v65`。以 V1.6.7／v64／產品 `0f09f42b650813f4e0f922a46b7b4b14ded3026c` 為基準，在隔離 `codex/v1-6-8-system-info-center` 開發；原 `D:\mazu-checkin` 的 70 項既有工作保持原樣。
- 專屬 `.service-link` 維持 flex、尺寸、顏色、圓角、間距與三欄兩列，只補 `justify-content:center`、`text-align:center`，使使用說明、使用條款、隱私權政策、巡禮安全須知、使用體驗問卷與關於本系統的按鈕內容雙向置中；連結與資料屬性未變。
- 本機 PASS：320–430px 各寬度的六個按鈕、三欄兩列、雙向置中、文字無截斷、無水平溢出與無 JavaScript error；Smart Install 3.1、研究問卷、版本／快取與受保護功能回歸通過。真實 iPhone／Android／已安裝 PWA 更新為 **NOT RUN**。
- 回滾：以一般新 commit 回復 V1.6.7 產品 `0f09f42b650813f4e0f922a46b7b4b14ded3026c` 的產品內容，採用新 cache；不得 force push 或清除資料。

## V1.7.0 候選方案 B＋既有功能恢復（2026-12-22，未發布）

- 隔離候選：`D:\mazu-v170-candidate`／`codex/v1-7-0-lightweight-experience`；比較基準為 V1.6.8 產品 `05c45651b03504819a9e6deb169c0728f3d589c1`、發布紀錄 `6e0cf50c935707c708740fe8f5664ddbd8927580`。正式 `main`、正式站與原 `D:\mazu-checkin` 的既有未提交內容均未改動。
- 已精準修復三個 V1.7 版面重構掛載退化：智慧巡禮成就改用 `#achievementAnchor`、Smart Install 恢復唯一 `#install`、Android 安裝引導改用 `#mobileUseCard`。GPS、正式打卡、35 枚章、成就規則、IndexedDB、備份還原、Smart Install 判斷與體驗章資料隔離均未改寫。
- 防護及證據：新增 `docs/development/REGRESSION-PROTECTION.md`、兩個候選測試；320、360、375、390、412、430px 的隔離 Chromium 實測成就卡、展開、說明、7／21／35 計算、體驗章排除、安裝、導覽、指南與無溢出 PASS。候選 SW cache 為 `mazu-checkin-v70-candidate`，無 push、merge 或部署。
- 真實 iPhone／Android、GPS／相機／相簿、離線、已安裝 PWA 升級、使用者真實備份／還原仍為 NOT RUN；需後續明確授權的獨立 HTTPS 測試站。完整候選報告：`V1.7.0_CANDIDATE_REGRESSION_REPORT.md`。

## 現行正式交接狀態｜V1.7.0（2026-12-22）

- 正式產品 commit：`8da46d005a08b974233c2221743e10a48dc1f22b`；正式識別：V1.7.0／`mazu-checkin-v70`。由 V1.6.8 發布紀錄 `6e0cf50c935707c708740fe8f5664ddbd8927580` 以 non-force fast-forward 發布至 `origin/main`；GitHub Pages 維持 `main:/docs`。
- Pages workflow `50915095053` 已成功，公開首頁、版本、Service Worker、體驗 CSS、成就程式與必要 WebP 全部 HTTP 200；公開讀回版本與 cache 正確。隔離 Chromium 390px 驗證 Hero、體驗入口、成就三卡、Smart Install、Android 引導、旗幟／指南針與無水平溢出／page error 均 PASS，且未清除使用者資料。
- 原正式回復基準：V1.6.8 產品 `05c45651b03504819a9e6deb169c0728f3d589c1`／發布紀錄 `6e0cf50c935707c708740fe8f5664ddbd8927580`；回復僅能以新的普通 commit、新 cache key 與 non-force push，禁止重寫歷史或清除本機資料。
- iPhone／Android 真機 GPS、相機／相簿、PWA 原地升級、真機離線及實際備份還原仍為 **NOT RUN**，等待教師於正式網址驗收。

## 現行正式交接狀態｜V1.7.1（2026-12-22）

- 正式產品 commit：`6904e65691243d6d4259cf4f80d14a0e1054ce6f`；正式識別：V1.7.1／`mazu-checkin-v71`。由 V1.7.0 發布紀錄 `7b83a8fb7ff79dc334e637f00572a079a64ffb5d` 以 non-force fast-forward 發布至 `origin/main`；GitHub Pages 維持 `main:/docs`，workflow `50919236619` 成功。
- 公開站驗證版本／cache、首頁步行 SVG、既有朱紅色紀念章 Logo、首頁四卡、安裝入口、成就、體驗與完整巡禮助手均 PASS。助手恢復的根因是 V1.7.0 靜態外殼缺少 `#assistantRoot`，非原有程式或 GPS 演算法遺失。
- 回滾基準：V1.7.0 產品 `8da46d005a08b974233c2221743e10a48dc1f22b`／發布紀錄 `7b83a8fb7ff79dc334e637f00572a079a64ffb5d`；須以新的普通 commit、新 cache key 與 non-force push 回復，不得清除資料。真機 GPS、相機／相簿、PWA 升級、離線、實際備份還原為 **NOT RUN**。

## 現行正式交接狀態｜V1.7.2（2026-12-22）

- 正式產品 commit：`0e6f44697907d1031be688a1e7c905b5abcfb073`；正式識別：V1.7.2／`mazu-checkin-v72`。由 V1.7.1 發布紀錄 `aa3fa12efea02f7b31028bfdd63df01de8772a80` 以 non-force fast-forward 發布，Pages `main:/docs` workflow `50962001639` 成功。
- 公開站已驗證彩色教師指南針、首頁四卡／桌面同寬、standalone 朝聖問卷對話框、助手、成就及體驗入口；A 卷使用教師指定網址，B 卷沿用既有一次性邀請與表單入口。資料庫與資料保存均未變。
- 回滾基準：V1.7.1 產品 `6904e65691243d6d4259cf4f80d14a0e1054ce6f`／發布紀錄 `aa3fa12efea02f7b31028bfdd63df01de8772a80`；用新 commit、新 cache 和 non-force push。真機 GPS、相機／相簿、PWA 升級、離線、實際備份還原為 **NOT RUN**。
