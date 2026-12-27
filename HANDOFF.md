# 媽祖遶境打卡系統｜開發交接主文件

### V1.7.13 正式發布與線上驗證

- 正式產品 `dd459ae0f46da65d5f8615043b8ac2dd5e3e6373`，由 `53dca51f3166c3cd4e1c4e43fde2c81f868c5797` non-force fast-forward 推送至 `main`；正式版本 `1.7.13`／`mazu-checkin-v83`。GitHub Pages `main:/docs` workflow `52180092452` 成功，完成時間 2026-12-28 06:19:40 台灣時間。
- 線上 PASS：`version.json`、`sw.js`、`index.html`、`update-manager.js`、`pilgrimage.js`、`journey.css` 均 HTTP 200；版本及 cache 正確，SW 所列四核心 SHA-256 與線上內容相符。教師回報真機 8/8 PASS 見下方；原始 worktree WIP 及使用者資料未觸碰。AIAKOS AI Skills Library 補充成果同見下方，未新建技能庫。

## V1.7.13 智慧安全更新｜正式發布準備與教師驗收

- 教師正式授權發布；候選 `22b5b901539a5a69140e8a1b4f1f435e25e51acb`，基準 V1.7.12 產品 `fa4441a5eadb029385eacaac57f911f22912c5f3`、發布紀錄 `53dca51f3166c3cd4e1c4e43fde2c81f868c5797`。正式識別 `1.7.13`／`mazu-checkin-v83`。原 worktree WIP 保留；此候選未部署獨立測試站。
- 教師回報真機驗收 **8/8 PASS**：Android 下拉至少 10 次無錯誤提示、下拉重新整理不重複提示、關閉 App 重開正常、iPhone 更新正常、確有新版提示、稍後更新後可手動更新、完成更新後不再顯示同版提示、照片／心得／宮廟紀念章／成就完整保留。
- 根因及修正：V1.7.12 判斷 waiting worker 與遠端一致但未確認版本較新，且提示去重只在頁面記憶體，reload 後重置；隔離 Chromium 已重現同版 waiting 誤提示。候選核對執行頁／控制 worker／核心完整性及待更新版本，僅對已驗證較新版本顯示，使用 sessionStorage 同分頁跨 reload 去重並保留手動更新；下拉為可能的 reload 觸發，真機的確切因果未獨立證明。sessionStorage 不可用時跨 reload 去重不保證；舊版程式升級前不受新邏輯保護。
- 官方參考：Chrome 下拉重新整理與 overscroll https://developer.chrome.com/blog/overscroll-behavior ；MDN updatefound https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/updatefound_event 、waiting https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/waiting 、controllerchange https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/controllerchange_event 及 visibilitychange https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event 。
- 發布前局部 PASS：`node test/v1713-update-check.mjs` 的 Android／iPhone UA 模擬、同版 waiting、延後後 reload／手動更新、後續版本及 V1.7.12 升級資料保留；版本一致性、四核心 SHA-256、JS 語法與 diff。正式化只改版本、描述、雜湊及相應測試期望，驗收功能邏輯未改。
- AIAKOS AI Skills Library「PWA 智慧安全更新機制」技能補充成果：版本／cache／控制中與 waiting worker 分別確認、相同版本抑制、跨 reload 分頁去重、手動更新與多視窗資料保護；此處僅記錄成果，未建立新技能庫。正式回滾以 V1.7.12 產品作基準，使用新 commit 與未使用 cache，不清除資料。

## 2026-12-26 V1.7.13 Android 智慧安全更新修正（候選，未發布）

- 教師授權僅在隔離候選修正及測試，不得 push、部署或發布。正式 Pages `main:/docs` build `53dca51f3166c3cd4e1c4e43fde2c81f868c5797`，產品 `fa4441a5eadb029385eacaac57f911f22912c5f3`，V1.7.12／`mazu-checkin-v82`；隔離 `D:\mazu-v1713-candidate`／`codex/v1-7-13-android-update` 由發布紀錄建立。原 `D:\mazu-checkin` 位於 `a595fa6` 且有既存 WIP，未寫入。功能移植 SHA 無，基於正式版直接修改；測試部署 SHA／網址無，本次禁止部署。正式回復基準為上述 V1.7.12 產品，未執行回復。
- 根因證據：V1.7.12 `waitReady` 僅核對 waiting worker 與遠端版本一致，沒有確保比執行中版本新；`promptedVersion` 僅存在頁面記憶體，reload 後消失。以本機 Chromium 對 V1.7.12 模擬相同版本但 worker bytes 不同，已重現錯誤更新視窗。Chrome 的下拉重新整理可能引起 reload，但尚未證明教師真機上手勢與上述情境的因果關係。
- 修改 `docs/update-manager.js`：驗證執行頁、控制 worker、核心檔及 waiting worker，僅在遠端與 waiting 一致且確為較新版本時提示；以分頁 sessionStorage 保存已提示版本與快取識別，reload／前背景不反覆提示，保留關於系統的手動更新按鈕。儲存不可用時退回單頁記憶體，跨 reload 去重無法保證。版本、HTML 識別及 SW 核心雜湊同步更新至 `1.7.13-candidate`／`mazu-checkin-v83-candidate`；無需修改滾動 CSS。更新機制的既有多視窗與資料保護保留。
- 隔離 Chromium 自動化 `node test/v1713-update-check.mjs` PASS：Android／iPhone UA 與手機視窗模擬，正常滾動、最新版 reload、同版本 waiting、新版本、稍後後 reload／前背景事件、手動更新、更新完成不再提示；模擬 V1.7.12→候選及候選→後續版的照片 Blob、心得、打卡、體驗章與成就標記保留。JS 語法及 diff 檢查 PASS。滑動使用 Chromium wheel 模擬，並非 Android 原生下拉手勢或 Safari 引擎。
- NOT RUN：教師 Android 真機下拉／滾動與已安裝 PWA、iPhone Safari／PWA 真機、實機資料與備份還原；待教師驗收。舊版 V1.7.12 執行中的程式在升級前仍可能顯示舊提示。未變更 IndexedDB schema、既有 localStorage 資料、GPS、紀念章或備份還原。下一步等待教師驗收及另行發布授權。

- 文件版本：v1.2
- 更新日期：2026-12-12
- 狀態：v1.4.0 已正式發布並完成線上資產驗證；iPhone 實機功能與鎖屏背景定位仍待老師現地驗證。

## 1. 專案目標與不可違反的原則
保留正式網站完整功能，改善 Android 與 iPhone 定位、宮廟接近提醒及打卡可靠性。原生背景定位須獨立驗證，不得把 PWA 前景定位或編譯成功當作鎖屏測試成功。

- 未經使用者明確同意，不修改或部署正式網站。
- 所有實驗使用獨立分支、worktree 或專案；先確認最新正式部署 SHA，不以 README 或 HTTP 200 代替版本驗證。
- 不得遺失既有功能、照片、心得、打卡資料、IndexedDB 或歷史紀錄。
- 定位測試紀錄保留本機，手動匯出前提醒位置隱私。
- 不擅自全面升級依賴，不為通過編譯刪除核心功能。

## 2. 專案與版本登錄
| 項目 | 路徑／識別 | 狀態 |
|---|---|---|
| 正式網站 | GitHub: mazucheckinapp-afk/mazu-checkin；正式網址 https://mazucheckinapp-afk.github.io/mazu-checkin/ | Pages `main:/docs` 已驗證功能資產 build `fe31dc2359b264836f0562a3011b6623f7c36c2c`，交接紀錄 build `50be0985c3ff7f75fae2e33cab339d6c8b113e65`；正式 PWA 資產 release commit `0e629d3a34c0618d6d0f139b851c702e38e3f80f`、tag `v1.4.0` |
| Android POC | D:\mazu-background-test | Debug APK 已建置、已安裝，未戶外實測 |
| iPhone PWA 測試站 | https://library1615-max.github.io/mazu-checkin-ios-field-test/ | Pages `codex/iphone-pwa-field-test-v2:/docs`，部署 commit `7942b81e5fc9187682b1c9dba0514b3ce147f831`；版本 `1.4.0-ios-field.2`；尚未實機驗證 |
| 原 iPhone 測試分支 | codex/iphone-pwa-field-test；commit `91faa572f6f9a2ba37352c72a1b14b5ce4ff1a3f` | 基礎 commit 為 `a595fa696bd97c847fadae0e22c7db54fbab843c`；保留作歷史，不再作測試站來源 |
| 現行 iPhone 測試分支 | `codex/iphone-pwa-field-test-v2`；部署 commit `7942b81e5fc9187682b1c9dba0514b3ce147f831` | worktree：`C:\Users\MiracleMind_Admin\.codex\worktrees\iphone-pwa-field-test-v2\mazu-checkin`；以本機現行 PWA 1.4.0 工作內容建立隔離基線，再移植 iPhone 功能；未改動正式遠端 |
| iOS 原生 POC | 尚未建立 | 技術研究完成初步方向，未編譯 |

## 3. Android POC
採 Capacitor 9.1.1、Kotlin、Fused Location Provider 與 Location Foreground Service。核心距離判斷在原生端執行，不依賴 JS callback。使用者主動啟停服務；本機通知、音效、震動、定位紀錄及 JSON 匯出；不使用正式宮廟資料庫、不傳定位至雲端。

核心檔案：README.md、www/app.js、android/app/src/main/java/tw/mazu/backgroundtest/BackgroundLocationPlugin.kt、BackgroundLocationService.kt、android/app/src/main/AndroidManifest.xml。

建置環境：Node.js 24.12.0、npm 11.12.1、JDK 21.0.12；SDK 路徑 C:\Users\MiracleMind_Admin\AppData\Local\Android\Sdk；回報 SDK 平台 android-37.0。已修正 Kotlin const val 宣告、EdgeToEdge 不相容及 Boolean? 型別問題。

建置命令（CMD）：
```cmd
cd /d D:\mazu-background-test
npm.cmd run build:android
```
建置回報：BUILD SUCCESSFUL in 11s。
APK：D:\mazu-background-test\android\app\build\outputs\apk\debug\app-debug.apk
大小：5,050,344 bytes（4.82 MiB）。
SHA-256：555E03C1D0BCDA4B91D78E86DA2836BEF8DC6C8315CCAA2597A8798574F11864
使用者已確認安裝；尚未實測。npm audit 曾回報 1 個 high severity，尚待確認影響。測試 APK 不需 Play Store。

## 4. 共用定位測試規則
以下為 POC／iPhone 測試規則，不代表正式版原本設定：
- 距離 ≤50m、定位精度 ≤30m、定位資料年齡 ≤30 秒。
- 單次進入提醒；離開至少 80m 並持續 30 秒後重新啟用（Android 原始回報為離開 80m；邊界實作待核對）。
- 打卡與提醒應區分；iPhone 拍照打卡仍重新驗證 GPS。
- 驗證前景、鎖屏、重複提醒、重新進入、長時間定位、耗電與 JSON 匯出。

## 5. iPhone PWA 現地測試
修改 docs/index.html、docs/pilgrimage.js。已回報加入 watchPosition 錯誤後 5 秒重試、回前景重建監看、定位精度及時間過濾、距離狀態機、Web Audio 使用者互動啟用、Wake Lock 探測與開關、除錯面板及 JSON 匯出。

除錯面板包含裝置／模式、GPS、精度、最近宮廟、距離、最後更新、音效、前景／背景、Wake Lock、提醒及打卡紀錄。

已回報 node --check、資料與面板 ID 檢查、git diff whitespace、Pages 部署及 HTTPS HTTP 200 通過。上述不證明版本基礎正確，也不證明真實 iPhone 行為。

大甲鎮瀾宮既有座標：24.345222, 120.623583。資料檔未記錄原始來源；Codex 回報與公開地理資料一致，觀光署座標略有差異；暫不修改。

限制：Safari/PWA 鎖屏或背景不能可靠持續定位；音效僅前景播放；Wake Lock 依版本及狀態而定。尚未收到老師實測紀錄。

## 6. 已完成事項：版本來源稽核

- [x] 查正式 GitHub Pages 實際部署 commit、來源分支及目錄。
- [x] 核對本機 D:\mazu-checkin、遠端與部署版本，並保留未提交變更。
- [x] 查原測試分支 `91faa57…` 完整 SHA 與基礎 commit，對比部署與本機 `docs/`。
- [x] 核對首頁、旅程／護照、歷史封存、證書、問卷、宮廟與印章、version、manifest、Service Worker 與相關資產。
- [x] 以隔離工作樹保留新版基線並逐項移植 iPhone 改善；未以舊整檔覆蓋新版。
- [x] 建立測試站獨立 cache key 與測試版識別，不清除使用者資料。
- [x] 顯示測試版本、建置時間、基礎正式 SHA，並驗證線上 HTML、JS、版本與資產。
- [x] 回報根因、commit、功能差異、網址及靜態驗證證據。
- [ ] 由大甲老師以 Safari 與加入主畫面模式完成實機測試，並提供 JSON／截圖或結果回報。

## 6A. 2026-12-12 版本來源稽核結果（已完成）

### 證據與根因

- 正式 GitHub Pages 網址為 `https://mazucheckinapp-afk.github.io/mazu-checkin/`，來源為 `main:/docs`，最新 Pages build 為 `a595fa696bd97c847fadae0e22c7db54fbab843c`，狀態 `built`。
- `D:\mazu-checkin` 的 Git HEAD 與 `origin/main` 均為上述 SHA；但工作樹有未提交的 `docs/` 修改與未追蹤素材（包含版本 1.4.0、正式印章 WebP、Hero 圖、備份／還原及護照相關內容）。這些不是已部署正式版本。
- 原測試分支 `91faa57…` 的 merge-base 為 `a595fa6…`，與正式部署基礎相同。因此「原測試站看起來舊」不是快取推論，而是它沒有包含本機未提交的新版工作內容。
- 新測試分支先完整複製本機現行 `docs/` 作為 commit `a196277`，再 cherry-pick iPhone 改善為 `4f4dcf0`，加上測試識別及獨立 cache commit `99c7aa6`，最後以空提交 `7942b81` 觸發 Pages 重建。

### 新測試站內容與隔離

- 首頁明示「iPhone 現地測試版 v1.4.0-ios-field.2」、建置日 `2026-12-12` 與基礎正式部署 SHA `a595fa6…`。
- `version.json` 為 `1.4.0-ios-field.2`；Service Worker cache key 為 `mazu-checkin-ios-field-v2`，與正式站不同；站點 origin 也不同。更新不會清除 IndexedDB、打卡、照片、心得或印章。
- 除有意不同的 `index.html`、`pilgrimage.js`、`version.json`、`sw.js` 外，測試工作樹其餘 `docs/` 檔案與資產均已比對為等同本機現行新版基線；包含 35 枚印章、Hero 圖、旅程／護照、封存、證書、問卷、備份／還原、宮廟資料、manifest 和更新機制。
- 實際線上檢查：Pages build 為 `7942b81…`、首頁測試標示與基礎 SHA 存在、`pilgrimage.js` 包含 `rearmRadius`、`maxLocationAgeMs` 及 JSON 記錄邏輯、版本與 cache key 一致；Service Worker 所列 55 個資產 URL 已可取得，其中 39 個二進位資產與測試工作樹 SHA-256 一致。

### 第二版測試分支回復方式

- 分支：`codex/iphone-pwa-field-test-v2`。
- worktree：`C:\Users\MiracleMind_Admin\.codex\worktrees\iphone-pwa-field-test-v2\mazu-checkin`。
- 測試遠端：`https://github.com/library1615-max/mazu-checkin-ios-field-test.git`；Pages 來源為 `codex/iphone-pwa-field-test-v2:/docs`。
- 若測試版需要回復至本次已驗證部署，將 Pages 來源維持或切回上述分支與 `/docs`，並以 commit `7942b81e5fc9187682b1c9dba0514b3ce147f831` 重新部署；回復前先確認 Pages build commit。不得以此操作修改正式 `main:/docs` 或正式網站。

### 尚未驗證／限制

- 上述是版本及靜態資產驗證，不是 iPhone 實機定位、音效、Wake Lock、打卡、背景／鎖屏或耗電測試。
- Safari/PWA 鎖屏或背景定位不應宣稱可靠；測試版僅會在回到前景時嘗試恢復監看。
- 正式 GitHub Pages 尚是 `a595fa6…`；本機 1.4.0 工作內容與測試站內容均未取得使用者授權推送至正式遠端或部署。

## 6B. v1.4.0 正式發布授權與部署紀錄

### 授權範圍

- 使用者已明確授權將已驗證的 iPhone 測試版本功能整合至正式 GitHub Pages；Android POC 維持不變。
- 發布前正式部署 SHA：`a595fa696bd97c847fadae0e22c7db54fbab843c`。
- 本機新版開發基線：`a196277`；iPhone 功能移植：`4f4dcf0`；測試站部署：`7942b81e5fc9187682b1c9dba0514b3ce147f831`。
- 正式資產整合 SHA：`0e629d3a34c0618d6d0f139b851c702e38e3f80f`。

### 備份與回復

- 已推送正式遠端註解 tag：`backup/pre-v1.4.0`，指向發布前正式 commit `a595fa696bd97c847fadae0e22c7db54fbab843c`。
- 回復時不得 force push。先將 `main` 以一般新 commit 回復到該 tag 的內容，再確認 GitHub Pages build commit 與線上資產；保留後續資料與歷史，不清除使用者瀏覽器資料。

### 正式整合內容

- 版本：`1.4.0`；Service Worker cache key：`mazu-checkin-v17`。已移除首頁「iPhone 現地測試版」標示，保留 iPhone 診斷面板、音效測試、Wake Lock、JSON 匯出與前景定位改善。
- 保留新版首頁與 Hero、35 枚正式 WebP 印章、護照、多年度巡禮、歷史封存、證書、問卷、備份／還原與既有宮廟資料。
- manifest 的 App ID、start_url、scope、名稱與圖示維持發布前結構；IndexedDB 仍為 `mazu-pilgrimage`、version 2。更新流程不得要求使用者移除 App 或清除資料。
- 已通過 JS 語法、JSON、manifest 結構、資料庫識別、版本／cache key、診斷 UI、測試標示移除與 diff whitespace 檢查。這些不等於 iPhone 現地或鎖屏背景定位實測。

### 部署與線上驗證結果

- 已以非 force push 將發行分支 fast-forward 推送至正式 `main`；發布前 `a595fa6…`，功能資產 Pages build commit 為 `fe31dc2359b264836f0562a3011b6623f7c36c2c`，狀態 `built`。後續交接紀錄 commit `50be098…` 已再次建置，未變更 `docs/` 資產。
- 線上正式網址已驗證 `version.json` 為 `1.4.0`、cache key 為 `mazu-checkin-v17`、`sw.js` 使用同一 key；首頁不含任何測試站標示，且包含診斷面板按鈕。
- 線上 `pilgrimage.js` 已驗證含 50m 規則、80m／30 秒重設、30 秒資料時效、前景恢復、音效啟用、Wake Lock 與本機 JSON 匯出邏輯。
- 已正規化比對線上與發行工作樹的核心文字檔（首頁、定位程式、version、Service Worker、旅程／護照／更新、manifest、宮廟資料）；Service Worker 的 55 個資產 URL 可取得，39 個二進位資產 SHA-256 與發行工作樹一致。
- 已安裝舊版 PWA 的更新路徑採既有 Service Worker waiting／使用者確認機制；未改 manifest identity、scope、start URL、IndexedDB 名稱或版本，未要求清除網站資料。實際使用者裝置更新流程仍待現地確認。

### 未驗證事項

- iPhone Safari 與加入主畫面 PWA 的實機定位、50m 提醒、80m／30 秒重設、音效、Wake Lock、打卡與 JSON 匯出尚待老師現地測試。
- iPhone 鎖屏／背景 GPS 不得宣稱可靠；iOS 原生背景定位 POC 尚未建立或驗證。

## 7. 實機驗證計畫
### iPhone（版本稽核完成後優先）
Safari 開啟測試站 → iPhone 測試 → 啟用提醒音效 → 測試音效 → 視需要開啟 Wake Lock → 開始巡禮並允許精確定位 → 保持前景接近鎮瀾宮 → 確認提醒、音效與拍照打卡 → 匯出 JSON。再比較加入主畫面的 PWA 模式。記錄 iOS 版本、測試版本、精度、距離、時間、異常截圖。背景測試僅記錄限制，不宣稱可靠。

### Android（使用者有空時）
確認定位與持續通知；前景進入 50m；鎖屏 5、15、30–60 分鐘後接近目標；驗證聲音、震動、去重、80m/30 秒重設、耗電及匯出。先保留原省電設定，再視結果比較。須使用真實手機。

## 8. iOS 原生後續方向
獨立 Capacitor iOS／Swift POC：Core Location、CLLocationManager、Background Modes Location updates、定位用途說明、UNUserNotificationCenter、原生距離狀態機及本機紀錄。Windows 可維護程式並觸發 macOS CI；編譯、簽署及 TestFlight 需適當 macOS/Xcode 環境與 Apple 開發者憑證。TestFlight 不等於公開 App Store 上架。尚未建立 POC、未確認帳號或 CI 設定。不得使用假背景音訊規避限制。

## 9. 開發紀錄
| 日期 | 事件 | 結果／證據 |
|---|---|---|
| 2026-12-12 | Android POC 建置修正 | Debug APK 成功；使用者確認已安裝 |
| 2026-12-12 | iPhone PWA 改善與獨立部署 | 91faa57；Codex 回報部署成功 |
| 2026-12-12 | 使用者發現測試站疑似舊版 | 已完成稽核；根因及重建結果見第 6A 節 |
| 2026-12-12 | 建立 HANDOFF v1.0 | 初始交接文件，未寫入本機 Git 專案 |
| 2026-12-12 | 建立 AGENTS.md 與更新 HANDOFF v1.1 | 根目錄文件已建立；未推送正式遠端 |
| 2026-12-12 | iPhone 測試站版本來源稽核與重建 | 根因為原站未含本機未提交 PWA 1.4.0 工作內容；正式 Pages `a595fa6…`、新版測試 Pages `7942b81…`；線上資產已驗證，實機待測 |
| 2026-12-12 | HANDOFF v1.1 與 AGENTS 長期規範補強 | 補記第二版測試分支、worktree、回復方式及測試分支前四方稽核規則；僅更新根目錄文件，未推送 |
| 2026-12-12 | v1.4.0 正式發布授權與整合 | 已建立 `backup/pre-v1.4.0`、`v1.4.0` tag；資產整合 `0e629d3…`，正式 Pages `fe31dc2…` 已建置及線上驗證；實機待測 |

## 10. 每次交接必填（後續追加，不刪除歷史）
- 日期／執行者：
- 任務與使用者授權範圍：
- 正式部署 SHA／測試基礎 SHA／新 commit SHA：
- 修改檔案及原因：
- 實際執行命令與驗證證據：
- 已完成／未完成／阻礙：
- 部署網址及回復方式：
- 下一個唯一優先任務：

每次開始新對話先讀本文件，並以實際 Git／部署狀態核對。若文件與現況不一致，先記錄差異，不自行猜測或覆蓋正式版本。每次任務結束更新文件，未驗證事項明確標記。正式發布需另行取得使用者同意。

## 13. 2026-12-22 V1.7.0 方案 B＋既有功能恢復與防護（候選，未發布）

- 授權範圍：教師授權在 `D:\mazu-v170-candidate` 的 V1.7.0 候選版精準恢復已稽核確認的既有功能；禁止 push、merge、測試站部署與正式發布。正式遠端仍為 `origin/main` 發布紀錄 `6e0cf50c935707c708740fe8f5664ddbd8927580`，正式產品仍為 V1.6.8 `05c45651b03504819a9e6deb169c0728f3d589c1`／v65。
- 作業前快照：`D:\mazu-v170-snapshots\v170-before-b-plus-20261222-061615`，內容含候選 HEAD、追蹤 patch、未追蹤清單、SHA-256 與完整副本；原 `D:\mazu-checkin` 未寫入、未 reset、未 clean、未 stash。
- 根因／修復：新版 `.panel-head` 使成就程式舊的 `#stamps .section-head` 找不到掛載點，改為 `#achievementAnchor`；首頁 `#install` 被改名使 Smart Install 早退，已恢復唯一 `#install.home-card`；Android 安裝引導的相鄰 selector 改為 `#mobileUseCard`。這些是結構掛載問題，不是 GPS、成就資料、資源或快取遺失。
- 防護：新增 `docs/development/REGRESSION-PROTECTION.md`、`test/v170-guide-nav-check.mjs`，並加強 `test/v170-candidate-static-check.mjs`。六種寬度 Chromium 實測成就卡／展開／說明、7／21／35 獨立計算、體驗章排除、Smart Install、Android 引導、指南順序、導覽圖示／狀態、無水平溢出與 page error 均 PASS。候選 cache 為 `mazu-checkin-v70-candidate`。
- 未驗證：真實 iPhone／Android、GPS／相機／相簿、已安裝 PWA 升級、真機離線、真實備份檔下載與還原；不得以正式 origin、清除資料或模擬結果宣稱完成。完整報告：`V1.7.0_CANDIDATE_REGRESSION_REPORT.md`。
- 下一優先：教師檢視候選修復證據與截圖；取得明確授權後，才可建立獨立 HTTPS 測試站進行真機驗收。

## 14. 2026-12-22 V1.7.0 正式發布（已發布）

- 授權：教師明確授權以精簡安全發布模式，從 V1.7.0 候選 `d5697abed3b5be6ae2818e96f3ff00148fb45dbd` 正式發布；不建立額外測試站、不新增功能，並保留真機驗收為後續項目。
- 發布前核對：`origin/main` 為 V1.6.8 發布紀錄 `6e0cf50c935707c708740fe8f5664ddbd8927580`，正式產品 `05c45651b03504819a9e6deb169c0728f3d589c1`；候選為其 fast-forward 後代。修復前快照 `D:\mazu-v170-snapshots\v170-before-b-plus-20261222-061615` 存在。原 `D:\mazu-checkin` 的 70 項 WIP 維持未寫入。
- 正式產品 commit：`8da46d005a08b974233c2221743e10a48dc1f22b`，識別 `V1.7.0`／`mazu-checkin-v70`；只將候選 version/cache 標記轉為正式並記錄 V1.7.0 變更。IndexedDB `mazu-pilgrimage` version 2、legacy localStorage 升級、正式打卡、35 枚章、7／21／35 成就、備份還原及體驗章獨立 key 均未改變。
- 發布：以 non-force fast-forward 推送至 `origin/main`；GitHub Pages 維持 `main:/docs`。Pages workflow `50915095053` 成功，Pages 狀態 `built`。
- 線上讀回：正式網址首頁、`version.json`、`sw.js`、`experience.css`、成就程式與新 WebP 素材均為 HTTP 200；讀回 `V1.7.0`／`mazu-checkin-v70`，Service Worker cache 一致，Hero SHA-256 與正式產品一致。隔離 390px Chromium 檢查成就三卡、首頁安裝入口、朝聖指南 Android 引導、Hero、體驗入口、旗幟、指南針、無水平溢出及無 page error 均 PASS；驗證時封鎖遙測請求，未清除或寫入使用者資料。
- 回滾：如教師決定回復 V1.6.8，建立新的普通 commit 將產品檔案還原為 `05c45651b03504819a9e6deb169c0728f3d589c1`，同時使用未曾用過的 Service Worker cache key（例如 `mazu-checkin-v71-rollback`），以 non-force push 發布；不得 reset、force push、clean 或清除 IndexedDB／localStorage／照片／心得。
- NOT RUN：iPhone／Android 真機 GPS、相機、相簿、PWA 原地升級、真機離線、實際備份還原，等待教師於正式網址實機驗收。

## 15. 2026-12-22 V1.7.1 首頁圖示與巡禮助手恢復（候選，未發布）

- 授權：教師指定精準修復，不新增功能、不修改正式站。隔離 worktree `D:\mazu-v171-candidate`／`codex/v1-7-1-assistant-recovery` 由正式發布紀錄 `7b83a8fb7ff79dc334e637f00572a079a64ffb5d` 建立；原 `D:\mazu-checkin` 的 70 項 WIP 未寫入。
- 根因：V1.7.0 保留靜態 `#assistant` 卻移除既有 `#assistantRoot`。`pilgrimage-assistant.js` 因外殼存在而不重建，找不到 root 後直接不渲染；程式、趨勢引擎、就緒狀態與 GPS Coordinator 都未遺失。
- 修復：僅恢復 `#assistantRoot` 結構契約；首頁改為白色步行 SVG、重用 `assets/nav-memorial-stamp.svg`、四卡順序集章／探索／指南／安裝。`#install` 維持唯一，standalone 改為同位置「App 使用說明」並導向手機使用區，未安裝保持 Smart Install。
- 候選識別：`1.7.1-candidate`／`mazu-checkin-v71-candidate`。既有結構防護新增助手／已安裝卡契約。320–430px 隔離 Chromium 實測等待 GPS、有效 GPS 完整助手、距離趨勢、成就、體驗隔離、安裝兩狀態、Android 引導、無重複 id／error／溢出皆 PASS；真機項目仍 NOT RUN。詳見 `V1.7.1_CANDIDATE_REPAIR.md`。
- 下一優先：教師檢視候選畫面與修復結果；明確授權後才可將 V1.7.1 候選轉正式版本、push 與 Pages 發布。

## 16. 2026-12-22 V1.7.1 正式發布（已發布）

- 授權：教師明確授權以精簡安全模式發布 V1.7.1；不新增功能、不建立測試站。發布前核對 `origin/main` 為 V1.7.0 發布紀錄 `7b83a8fb7ff79dc334e637f00572a079a64ffb5d`，候選 `7693ff1752cf3f100ee1f41325cc684d02187ee4` 工作樹乾淨、四個結構錨點均唯一、V1.7.0 回滾 commits 存在，原 `D:\mazu-checkin` 的 70 項 WIP 未寫入。
- 正式產品 commit：`6904e65691243d6d4259cf4f80d14a0e1054ce6f`，識別 `V1.7.1`／`mazu-checkin-v71`。僅將候選標記轉正式；IndexedDB、localStorage、35 枚章、正式打卡、成就、GPS Coordinator、備份還原與體驗章隔離均不變。
- 發布：以 non-force fast-forward 推送至 `origin/main`；GitHub Pages 來源維持 `main:/docs`。Pages workflow `50919236619` 成功、Pages 狀態 `built`。
- 線上驗證：首頁、版本、Service Worker、既有紀念章 SVG、Hero、助手與體驗程式均為 HTTP 200；公開讀回 V1.7.1／v71。隔離 390px Chromium 驗證步行 SVG、朱紅色紀念章 Logo、首頁四卡、安裝卡、7／21／35 成就、體驗入口、助手等待與有效 GPS 完整渲染（就緒、目的地、趨勢、成果、最近三站）、無水平溢出／page error 均 PASS；驗證封鎖遙測且未清除使用者資料。
- 回滾：V1.7.0 產品 `8da46d005a08b974233c2221743e10a48dc1f22b`／發布紀錄 `7b83a8fb7ff79dc334e637f00572a079a64ffb5d`。如需回復，建立新的普通 commit、使用未用過 cache key（例如 `mazu-checkin-v72-rollback`）並 non-force push；禁止重寫 Git 歷史或清除使用者資料。
- NOT RUN：iPhone／Android 真機 GPS、相機／相簿、PWA 升級、真機離線與實際備份還原，等待教師於正式網址驗收。

## 17. 2026-12-22 V1.7.2 跨裝置首頁與朝聖問卷（候選，未發布）

- 授權：教師授權精準候選修復，不新增無關功能、不發布。隔離 `D:\mazu-v172-candidate`／`codex/v1-7-2-layout-survey` 自 V1.7.1 正式發布紀錄 `aa3fa12efea02f7b31028bfdd63df01de8772a80` 建立；原 `D:\mazu-checkin` 的 70 項 WIP 未寫入。
- 根因／修復：桌面首頁卡片僅左側顯示是 `.home-cards` 的 620px 上限所致；已使 Hero、主按鈕、四卡與體驗橫卡同寬。已安裝時唯一 `#install` 改為「朝聖問卷」並開啟具焦點回復的對話框；未安裝 Smart Install 全流程不變。A 卷為教師指定 URL，B 卷重用 `researchSurvey.openForm()`，一次性邀請機制未改。
- SVG：教師提供 `nav-compass-color.svg` 已直接納入 `docs/assets/`，SHA-256 `27C7070DEBADBBDC31571F31FC922EDB0E064835A7F01E3F850C0F7D22430C2E` 與來源一致；24px 彩色靜態顯示並列入候選 SW。
- 候選識別：`1.7.2-candidate`／`mazu-checkin-v72-candidate`。320／390／430／1280／1440／1920px 實測：邊界、等尺寸四卡、問卷、助手、成就、體驗隔離、無重複 ID／error／溢出均 PASS。真機項目仍 NOT RUN；詳見 `V1.7.2_CANDIDATE_SUMMARY.md`。
- 下一優先：教師檢視候選截圖與行為；取得明確授權後才可轉正式、push 與 Pages 發布。

## 18. 2026-12-22 V1.7.2 正式發布（已發布）

- 授權／基準：教師授權由候選 `2933f01f624358a973e8f86ed90ba8dd511fa0a1` 正式發布。發布前 `origin/main` 為 V1.7.1 發布紀錄 `aa3fa12efea02f7b31028bfdd63df01de8772a80`；候選是其 fast-forward 後代，工作樹乾淨。原 `D:\mazu-checkin` 的 70 項 WIP 維持未寫入。
- 正式產品 commit：`0e6f44697907d1031be688a1e7c905b5abcfb073`，版本 `V1.7.2`／快取 `mazu-checkin-v72`。僅把候選 version/cache 改為正式，IndexedDB `mazu-pilgrimage` v2、照片、心得、35枚章、成就、備份還原與體驗章獨立資料皆不變。
- 發布／建置：non-force fast-forward 至 `origin/main`；Pages 來源維持 `main:/docs`。workflow `50962001639` 成功、Pages 狀態 `built`。
- 線上驗證：首頁、version、SW、教師彩色指南針、助手、體驗與 B 卷研究模組均 HTTP 200；讀回 V1.7.2／v72。隔離 390／1440px Chromium 驗證彩色指南針、四卡、朝聖問卷、助手等待／完整 GPS、7／21／35 成就、體驗入口、無溢出／page error PASS；驗證未清除或寫入使用者資料。
- 回滾：V1.7.1 產品 `6904e65691243d6d4259cf4f80d14a0e1054ce6f`／發布紀錄 `aa3fa12efea02f7b31028bfdd63df01de8772a80`。如需回復，以新的普通 commit、新 cache（例如 `mazu-checkin-v73-rollback`）及 non-force push；禁止重寫歷史或清除資料。
- NOT RUN：iPhone／Android 真機 GPS、相機／相簿、PWA 升級、真機離線與實際備份還原。

## 19. 2026-12-26 V1.7.3 紀念護照與累積造訪顯示（候選，未發布）

## 20. V1.7.4 圖片防護與 iPhone 智慧安裝（候選，未發布）

## 21. V1.7.5 跨瀏覽器安裝與圖片防護（候選，未發布）

## 22. V1.7.6 全年齡友善巡禮助手（候選，未發布）

## 23. V1.7.7 智慧巡禮視覺儀表板（未完成、未發布）

## 24. V1.7.8 宮廟紀念章排版（候選，未發布）

## 25. V1.7.9 全站巡禮狀態提示（候選）

## 26. V1.7.10 根網域品牌入口及搜尋圖示（發布前）

## 27. V1.7.11 聯絡信箱與產業合作交流（候選，未發布）

### V1.7.11 正式發布

- 教師完成手機截圖視覺驗收並授權發布；候選 `72b15c2494417dd9235290fca2b7ef906fe1dfc3`，正式產品 `987fe2ccbae962bdc02367b35f07a14229eb0c43`，正式 `1.7.11`／`mazu-checkin-v81`。2026-12-26 19:43:13 台灣時間啟動 non-force 發布；Pages workflow `51942791896` 成功，產品 build 19:44:04 完成。
- 正式網址首頁、版本、SW、聯絡卡片及程式 HTTP 200；版本、cache、郵件地址、預設主旨、無 body 及複製狀態程式讀回正確。模擬 PASS：四種尺寸、複製成功／失敗／備援、V1.7.10 升級後照片／心得／打卡／收藏／成就狀態及離線卡片；資料 schema、GPS、備份格式、manifest 未變，原始 WIP 及根網域 repository 未觸碰。
- iPhone／Android 原生郵件、剪貼簿、PWA 更新及真實裝置資料保留 NOT RUN；下一步教師於正式站真機驗收。回滾基準 V1.7.10 產品 `d1ef10fb285900d1775efacc69b3547af8ed6389`／紀錄 `4aea1f00c352ec10f0b0f11294e94807e4d0b53a`；使用一般新 commit 與新 cache，禁止 force push 或清除資料。

- 教師授權僅建立候選，不 push／部署；V1.7.10 基準及正式 Pages 紀錄 `4aea1f00c352ec10f0b0f11294e94807e4d0b53a`、產品 `d1ef10fb285900d1775efacc69b3547af8ed6389`。隔離 worktree `D:\mazu-v1711-candidate`、分支 `codex/v1-7-11-contact-partnership`，版本 `1.7.11-candidate`／`mazu-checkin-v81-candidate`。測試部署 SHA／網址不存在，因明確禁止部署；原始 WIP、根網域 repository 未觸碰。
- 新增朝聖指南聯絡信箱及產業交流入口，目的為使用者回饋、地方餐旅產業交流與未來商品化可行性評估；現階段尚未建立實際商業合作或收費服務。mailto 僅含收件者與主旨、不自動寄信；複製採 Clipboard 與備援，失敗提示手動選取。AI 協作紀錄：Codex 依教師提供內容實作局部介面及隔離測試，未假定或虛構學生參與情況。
- 隔離 PASS：320／390／430／1280px 位置、文案、mailto、複製成功／拒絕／備援、指南既有入口；V1.7.10 Service Worker 升級後照片、心得、打卡、體驗章、成就狀態保留及離線聯絡卡；成就引擎、JS／SW、版本／diff。未改 IndexedDB、manifest、GPS、收藏或備份格式。iPhone／Android 郵件程式、剪貼簿及真機 PWA 更新仍 NOT RUN；截圖 `C:\Users\MiracleMind_Admin\.codex\test36-runner\v1711-contact-mobile.png`。下一步教師真機驗收後再決定發布；若將來回滾，使用 V1.7.10 產品 `d1ef10fb285900d1775efacc69b3547af8ed6389`、新 cache 與一般 commit，不清除資料。

### V1.7.10 正式發布

- 根入口 repository `mazucheckinapp-afk/mazucheckinapp-afk.github.io` 以 non-force 發布 `cb10d969a84da6b2bb45ad2e49ea4b8bcdf0d36a`；Pages workflow `51935455001` 成功，2026-12-26 18:36:01 台灣時間完成。根首頁、robots.txt 與三種圖示 HTTP 200；JSON-LD、canonical、APP 明確連結及允許檢索已讀回，圖示 hash 與教師素材一致，保留原 README。
- APP 正式產品 `d1ef10fb285900d1775efacc69b3547af8ed6389`，`1.7.10`／`mazu-checkin-v80`；18:36:27 台灣時間啟動 non-force 發布，workflow `51935607887` 成功、18:37:17 完成。正式首頁、version、SW、三種 favicon、manifest 與 sitemap HTTP 200；讀回版本、cache、APP canonical 及 manifest id／scope／start_url 正確，圖示 hash 與教師素材一致。
- 本機 PASS：320／390／1280 根入口、JSON-LD／robots／favicon 格式、V1.7.9 五種尺寸狀態回歸與隔離升級資料保留。未更動正式 GPS、Wake Lock、資料儲存、manifest identity，原始 WIP 未觸碰；真機、Search Console 重新檢索提交及 Google 採用新品牌均 NOT RUN。下一步由教師在 Search Console 對根網址及 APP 網址執行網址檢查／要求建立索引；搜尋結果更新由 Google 決定。
- 回滾 APP 以 V1.7.9 產品 `bb1c1258380a76555900271b44c4c982ad4e0bec` 建普通 commit 並採新 cache；根入口必要回復至 `44b0bddf7bd3deaa440f570eead6826be46fbb68` 的內容亦須一般新 commit；不得 force push 或清除資料。

- 教師授權完成必要檢查後發布。APP 基準 V1.7.9 正式紀錄 `716fa38d8aab6c0accb1b14878d39a0d0abb88b3`、產品 `bb1c1258380a76555900271b44c4c982ad4e0bec`；候選 `D:\mazu-v1710-candidate`／`codex/v1-7-10-seo`。根網域教師已建立 `mazucheckinapp-afk/mazucheckinapp-afk.github.io`，原 Pages `main:/`／`44b0bddf7bd3deaa440f570eead6826be46fbb68`，僅 README；目前帳號有 push。入口 commit `cb10d969a84da6b2bb45ad2e49ea4b8bcdf0d36a`，保留 README，不註冊 Service Worker，不自動轉址。
- 教師提供的 96／192 PNG 與 ICO 原檔分別放入根入口及 APP `docs/icons/`；APP manifest id／scope／start_url 與安裝圖示未改。根入口有自身 canonical、Website JSON-LD、介紹與正式 APP 連結；robots.txt 允許檢索並指向 APP sitemap。APP 版本 `1.7.10`／`mazu-checkin-v80`；本機 Git 所有 refs 中未見該精確正式 cache key。
- 本機 PASS：素材格式／尺寸／hash、JSON-LD／canonical／robots、320／390／1280px 根入口、V1.7.9 狀態五種寬度、隔離 V1.7.9 升級後照片／心得／打卡／體驗章及離線圖片保留；未更動 GPS、Wake Lock、資料儲存、manifest 或原始 WIP。真機、Google 實際採用搜尋名稱／圖示、Search Console 提交均 NOT RUN。回滾 APP 以 V1.7.9 產品 `bb1c1258380a76555900271b44c4c982ad4e0bec` 建立普通新 commit 及全新 cache；根入口回復須保留其 README 與歷史，不清除使用者資料。

### V1.7.9 正式發布

- 教師授權必要測試通過後直接發布。候選 `17dd3bae76bc8bc11e8c4a75bf08a03ded498df0`；正式產品 `bb1c1258380a76555900271b44c4c982ad4e0bec`、版本 `1.7.9`／`mazu-checkin-v79`。2026-12-26 14:01:54 台灣時間啟動 non-force 發布；Pages workflow `51906476061` 成功，產品 build 14:02:46 完成。正式首頁、版本、SW 與狀態程式 HTTP 200，版本／cache 及三種標籤文字讀回正確。
- 模擬 PASS：五種寬度、全站 GPS 狀態與鍵盤返回、定位時效／背景／錯誤／權限拒絕、巡禮結束釋放 formal GPS 與 Wake Lock、單一監看、升級資料及離線資產保留、35 章與助手回歸。權限拒絕會停止 formal GPS 和常亮，但保留巡禮計時與異常標籤直到使用者結束巡禮。未修改資料儲存結構、正式定位規則，原始 WIP 未觸碰。
- iPhone／Android 真機 GPS、權限拒絕、背景／前景、Wake Lock、PWA 升級及真實裝置資料保留 NOT RUN；下一步教師真機驗收。回滾基準 V1.7.8 產品 `1952a6f70b961af8a4e55849851fb66d7c55c275`／紀錄 `da2400d5b43c278545b2c25f3fca11e7e22149c7`；以一般新 commit 與全新 cache 回復，不得清除資料或 force push。

- 教師授權開發、必要測試通過後直接發布；基準 V1.7.8 紀錄 `da2400d5b43c278545b2c25f3fca11e7e22149c7`、產品 `1952a6f70b961af8a4e55849851fb66d7c55c275`。隔離 `D:\mazu-v179-candidate`／`codex/v1-7-9-pilgrimage-status`；候選 `1.7.9-candidate`／`mazu-checkin-v79-candidate`；原始 WIP 未觸碰。
- 品牌標籤依正式巡禮、前景、定位監看及有效資料顯示啟動／等待／異常，點擊或鍵盤可返回助手；定位過期以單次到期計時更新，不新增輪詢或 GPS 監看。結束保留現有 owner 限定的 GPS／Wake Lock 釋放；權限遭拒時維持巡禮計時及異常標示，同時釋放 formal GPS 與 Wake Lock，待使用者結束後可重新開始。
- 隔離模擬 PASS：五種寬度、跨頁與鍵盤返回、單一 watch、手動目的地／計時保留、等待／有效／過期／背景／錯誤／權限拒絕、結束與釋放、reload、V1.7.8 升級後照片／心得／打卡／體驗章與離線圖片、印章排列、GPS 300m／50m；iPhone／Android 真機、背景與已安裝 PWA 實際升級 NOT RUN。截圖 `C:\Users\MiracleMind_Admin\.codex\test36-runner\v179-status-mobile.png`。未修改 IndexedDB、localStorage 鍵值、定位規則或第36枚功能。

### V1.7.8 正式發布

- 教師授權發布候選 `1aea2a80300564b0c8798aa09dd886177860e452`；第36枚相遇紀念章及相關素材與功能暫停，未納入。發布前正式 V1.7.7 紀錄 `361d4f069487b69be7aff0ed22a71a02f8973a7d`、回滾產品 `a1b6aef8a4eb1bd672cd9fe805a96bc8d641a193`。正式產品 `1952a6f70b961af8a4e55849851fb66d7c55c275`，版本 `1.7.8`／`mazu-checkin-v78`。
- 2026-12-26 13:45:34 台灣時間啟動 non-force 發布；Pages workflow `51904798185` 成功，產品 build 13:46:23 完成。公開首頁、版本、SW 及紀念章程式／CSS HTTP 200，正式版本、cache 與排版契約讀回正確。
- 發布前隔離 PASS：320／375／390／430／1280px 35章排列、已收藏／未收藏、防護、點擊、照片／心得及收藏保留；版本／SW／語法及 diff PASS。未修改 IndexedDB、localStorage 鍵值或資料格式，原始 WIP 未觸碰。iPhone／Android 真機、已安裝 PWA 升級及真實裝置資料保留 NOT RUN，下一步教師真機驗收。
- 回滾採一般新 commit 回復 V1.7.7 產品並使用未使用 cache；不得 force push 或清除任何資料。

- 教師確認以 V1.7.7 正式發布紀錄 `361d4f069487b69be7aff0ed22a71a02f8973a7d` 為基準，隔離 worktree `D:\mazu-v178-candidate`／`codex/v1-7-8-stamp-layout`；不得 push 或部署，原始 WIP 未寫入。正式 Pages 同基準，產品 `a1b6aef8a4eb1bd672cd9fe805a96bc8d641a193`；候選 `1.7.8-candidate`／`mazu-checkin-v78-candidate`，無測試部署 SHA／網址，因本次禁止部署。
- 根因以 390px 隔離 Chromium 重現：長按防護 `.image-shield` 為 inline-block，卡片內相鄰行內名稱因而與圖章並排，35 張均受影響。卡片增加獨立圖片區及專屬垂直 Flex 契約，鎖頭固定右上並保留防護層；不修改全域防護、素材或資料儲存。
- 模擬 PASS：320／375／390／430／1280px、35 張垂直排序、雙欄、等尺寸、長名稱及放大文字、圖章正方形、鎖頭不遮擋、圖章點擊與防護 contextmenu、隔離照片／心得／收藏重載；320px 最長名稱可在自身區域換行。JS／SW 語法、版本與 diff PASS。截圖 `C:\Users\MiracleMind_Admin\.codex\test36-runner\v178-stamp-grid.png`。iPhone／Android 真機與已安裝 PWA 更新 NOT RUN；下一步教師真機驗收，發布需另行授權。回復可使用 V1.7.7 產品 `a1b6aef8a4eb1bd672cd9fe805a96bc8d641a193`，不得清除使用者資料。

### 補充備份介面與測試結果

### V1.7.7 正式發布

- 教師授權局部測試及資料安全檢查 PASS 後發布。候選 `799700f6e91340b4d829f3c81ba9458969137aa0`；產品 `a1b6aef8a4eb1bd672cd9fe805a96bc8d641a193`，正式 `1.7.7`／`mazu-checkin-v77`。2026-12-26 12:50:25 台灣時間啟動 non-force 發布；Pages workflow `51899059013` 成功，產品 build 12:51:17 完成。
- 正式網址首頁、版本、SW、新圖片、助手與備份程式 HTTP 200；讀回版本與 cache 正確，新圖片 SHA-256 與教師原圖一致。隔離模擬 PASS：四種寬度、五種趨勢、打卡與導航入口、V1.7.6 升級資料保留與離線圖片、完整備份與 v1/v2 還原、衝突不覆蓋。真機 GPS、iPhone／Android 更新、實際資料及 Threads 安裝引導 NOT RUN；下一步教師真機驗收。
- 正式回滾基準 V1.7.6 產品 `a6128319d9e5afd762ad03396b4382ed209957b5`／發布紀錄 `a4dd1efc3e2ea93abe33a82a6fbb7d563180c7bd`；回滾須以一般新 commit 與全新 cache，禁止 force push 或清除資料。原始 WIP 未觸碰。

- 教師授權將朝聖指南備份介面精簡併入 V1.7.7：保留外部標題與隱私提示，內部移除重複標題及本次旅程備份入口，保留完整備份及「備份資料還原」兩個等寬按鈕。保留舊格式、驗證、預覽、衝突與實際交易機制；修正原有重新渲染造成重複備份卡片的介面問題，未修改資料庫及備份格式。
- 隔離 PASS：下載完整備份，v2 與相容 v1 匯入預覽後實際還原照片／心得／正式打卡及體驗章；同 ID 衝突不覆蓋、還原後僅一個卡片；320／390／430／1280px。先前升級測試 `networkidle` 逾時，改以阻擋外部請求及 `domcontentloaded` 等待後 PASS，V1.7.6 升級保留照片／心得／打卡／體驗章，離線圖片可載入；未確證原逾時的唯一網路原因。目的地四種寬度、五種狀態、按鈕及 GPS 邊界模擬 PASS；教師真機仍 NOT RUN。

- 授權基準：正式 V1.7.6 發布紀錄 `a4dd1efc3e2ea93abe33a82a6fbb7d563180c7bd`，隔離工作樹 `D:\mazu-v177-candidate`／`codex/v1-7-7-visual-dashboard`。候選變更尚未提交；未 push、未部署。原始 WIP 未寫入。素材 `D:\mazu-checkin\docs\images\pilgrimage-journey.webp` 原樣複製，1279×720、117150 bytes、SHA-256 `E470541B432A02906AD9EF7779329A4508489A46FF645FA984EBA3E550A75B78`。
- 候選識別 `1.7.7-candidate`／`mazu-checkin-v77-candidate`。目的地卡、距離卡、原有 SVG 趨勢視覺、GPS 資訊及圖片預快取已修改；320／390／430／1280px 與五種趨勢狀態模擬 PASS。隔離 Service Worker 升級測試 `test/v177-upgrade-check.mjs` 在升級後重新載入 `networkidle` 等待 30 秒逾時 FAIL，原因未確認，照片／心得／打卡／收藏升級保留及離線圖片尚未取得完整驗證。
- 依教師明確指示，測試失敗後停止正式發布；下一步應先診斷升級測試逾時與資料保護，通過必要檢查且無非預期修改後才能繼續原授權發布。真機均 NOT RUN；不得清除資料。截圖 `C:\Users\MiracleMind_Admin\.codex\test36-runner\v177-dashboard-mobile.png`。

### V1.7.6 正式發布前：停用專題實地測試區

### V1.7.6 正式發布

- 教師授權完成第36測試區停用後發布；正式產品 `a6128319d9e5afd762ad03396b4382ed209957b5`，識別 `1.7.6`／`mazu-checkin-v76`。2026-12-26 09:17:19 台灣時間啟動 non-force 發布；Pages workflow `51876370173` 成功，產品 build 於 09:18:02 完成。
- 正式網址 `https://mazucheckinapp-afk.github.io/mazu-checkin/`：首頁、版本、SW、程式及35枚印章資產 HTTP 200；讀回正確版本／cache。封鎖遙測的隔離 Chromium 確認五區、首頁四卡置中、35站、探索頁無測試入口、體驗完成頁無回饋按鈕及無 page error。
- 發布前模擬從舊測試巡禮中更新，測試定位停止、停用模組無法重新啟用，正式照片／心得／打卡及舊測試資料保留；助手、首頁／體驗、安裝與圖片防護、成就引擎、版本及語法檢查 PASS。真機 iPhone／Android、GPS／相機、音效／常亮、已安裝 PWA 更新及真實裝置資料保留 NOT RUN。原始 WIP 未觸碰。下一步教師真機驗收。
- 回滾基準 V1.7.4 正式產品 `afbf305d3f8da2a47d5f833fdcba5f477c06152d`、發布紀錄 `3a5a89e636d3732a36e799e8d2adbb50a10e0c57`；如需回滾以一般新 commit 及未使用的 cache key 處理，禁止 force push 或清除使用者資料。

- 教師授權以候選 `be5b3a9af72d8b56c77a577cdce01431c8c6fd1e` 精準停用第36站並在必要檢查通過後正式發布；正式基準及回滾產品分別為 `3a5a89e636d3732a36e799e8d2adbb50a10e0c57`、`afbf305d3f8da2a47d5f833fdcba5f477c06152d`（V1.7.4）。未觸碰原始 WIP。
- 正式頁不再載入測試模組或測試點資料；保留歷史程式與資料，其中舊測試模組加上停用保護，直接載入也不會啟用。原測試模式狀態僅在頁面記憶體，更新重載後不恢復；不清除測試或正式資料。Service Worker 停止預快取測試模組；正式版本 `1.7.6`／`mazu-checkin-v76`，該精確 cache key 在本機 Git 所有 refs 無既有使用紀錄。
- 隔離 PASS：從 V1.7.4 測試巡禮進行中以 Service Worker 更新重載，測試 watcher 退出，測試模組重新載入無法啟動；35 正式站、正式照片／心得／打卡與獨立舊測試紀錄保留。V1.7.6 助手、首頁／體驗及 V1.7.5 安裝／圖片模擬回歸、成就引擎、語法與 diff PASS。真機 GPS、相機、通知／音效、已安裝 PWA 升級及實際裝置資料保留 NOT RUN；等待教師驗收。
- 回滾使用一般新 commit 回復 V1.7.4 產品 `afbf305d3f8da2a47d5f833fdcba5f477c06152d`，並採用未使用的 cache key；禁止 force push、清除任何資料。

### V1.7.6 候選兩項介面精修

- 教師授權由候選 `0cf57b246b6723b8e6326fa1cf82cbb2d12319a9` 精修首頁四卡置中，及移除體驗完成頁回饋按鈕；未變更問卷共用系統、巡禮助手、GPS、IndexedDB 或個人資料。候選維持 `1.7.6-candidate`，快取更新為 `mazu-checkin-v76-candidate-2`，未 push／部署，原始 WIP 未觸碰。
- 隔離 Chromium 在 320／390／430／1280px PASS：四卡上下排列與雙向置中、兩欄兩列與點擊、已安裝朝聖問卷對話框、體驗完整流程及獨立章保存、查看紀念章與返回首頁。JS／SW 語法、版本／快取與 diff 檢查 PASS；真機、已安裝 PWA 升級及既有裝置資料保留為 NOT RUN。下一步教師驗收候選結果並視需要安排真機測試。

- 教師指定以 V1.7.5 候選 `7ac40d76878d7cfa9af235e16be3ee39c843a3d9` 為基礎；隔離 `D:\mazu-v176-candidate`／`codex/v1-7-6-pilgrimage-assistant`，正式基準仍為 V1.7.4 發布紀錄 `3a5a89e636d3732a36e799e8d2adbb50a10e0c57`。未觸碰原始 WIP、不 push、不部署；測試部署 SHA／網址不存在。候選版本 `1.7.6-candidate`／`mazu-checkin-v76-candidate`。
- 助手固定五區：智慧朝聖之路（固定開始／結束及同步就緒摘要）、我的巡禮目的地、最近三間宮廟、三卡就緒狀態、今日巡禮成果。採大按鈕、距離與高對比；隱藏舊 GPS 卡及助手中的重複統計但保留共用 DOM 錨點。沿用既有 GPS Coordinator、距離／趨勢引擎、巡禮計時、打卡、常亮及音效；不更動 IndexedDB 或 GPS 規則。
- 模擬 PASS：320／390／430／1280px 五區、開始／結束、單一監聽、兩處計時、GPS 過期及拒絕、目的地選擇、近距離打卡與步行連結、就緒摘要／卡片、300m 規則、既有 V1.7.5 安裝／圖片防護、隔離 IndexedDB 照片及心得重載。截圖 `C:\Users\MiracleMind_Admin\.codex\test36-runner\v176-assistant-mobile.png`。真機 GPS、權限、相機、聲音、常亮、實際導航、背景／鎖屏、備份還原及既有裝置升級皆 NOT RUN；不宣稱模擬等於實機。下一步教師檢視截圖並安排真機驗收。
- 回復：保留候選與基礎 commit，可回到 V1.7.5 候選內容進行新候選修訂；不可清除使用者資料。正式發布須另行授權。

- 授權：教師要求修正 LINE 安裝引導及 Android 圖片長按；禁止 push／部署。隔離 `D:\mazu-v175-candidate`、`codex/v1-7-5-cross-platform-protection`，基礎與正式 Pages `3a5a89e636d3732a36e799e8d2adbb50a10e0c57`，正式產品 `afbf305d3f8da2a47d5f833fdcba5f477c06152d`；原始工作目錄 WIP 未觸碰。測試部署 SHA、網址不存在，因本次禁止部署。候選 `1.7.5-candidate`／`mazu-checkin-v75-candidate`；必要回復以正式 V1.7.4 為基準，保留使用者資料。
- 安裝：V1.7.4 的 Safari 分支會隱藏完整備援，若 LINE 環境落入該分支即可能出現教師所述介面；教師裝置的 UA／實際分支未取得，不能斷言此即唯一根因。非獨立 iPhone 統一提供完整介面，Safari 另顯示直接分享提示；保留使用者主動觸發的 scheme 與複製備援。
- 圖片：以局部包裝、透明偽元素、圖片 pointer-events none／draggable=false 與指定容器 contextmenu 攔截保護章、封面及指定品牌素材；未採 background-image 或修改素材。使用者照片與生成分享圖卡未納入。模擬 PASS：iOS LINE／Google／Threads／Safari／未知、Android 原生及手動、獨立模式、複製、scheme 請求、指定圖片 hit-test／contextmenu、印章詳情、成就展開、備份入口、JS／SW／diff；資料儲存程式及 GPS 未改。實際分享／下載、滾動縮放真機與 Android 原生選單、LINE／Threads 實際切換 Safari、真機升級仍 NOT RUN；下一步教師真機驗收。防護不能阻止截圖或所有擷取。

### V1.7.4 正式發布

- 教師確認候選畫面並授權三項微調後發布：Safari 示意圖加白色圓角底框、完整網址換行可選取、複製結果移至按鈕下方。正式產品 `afbf305d3f8da2a47d5f833fdcba5f477c06152d`；正式 `1.7.4`／`mazu-checkin-v74`。發布前 main／Pages `b633ef19caf9f5845f3bd895daee0045fab4f683`，V1.7.3 產品回滾基準 `209f8de178ff45a84d918a479ae4e073109f3749`。
- 2026-12-26 08:21:42 台灣時間啟動 non-force 發布；Pages workflow `51870162375` 成功，產品 build `afbf305d3f8da2a47d5f833fdcba5f477c06152d` 於 08:22:47 完成。首頁、安裝程式與教學圖 HTTP 200；version、SW、Safari scheme 與新提示程式讀回正確。
- 模擬 PASS：雙圖示、網址換行選取、複製與失敗備援、提示位置、scheme 點擊、Safari／Android／已安裝狀態、圖片防護與印章點擊；JS／SW 語法和 diff PASS。未更動 IndexedDB、GPS 或個人資料程式，原始 WIP 未觸碰。NOT RUN：真機長按、跨 App Safari 開啟、安裝、相機與 GPS、已安裝 PWA 更新與資料保留；下一步教師真機驗收。
- 回滾以一般新 commit 回復 V1.7.3 產品內容並使用全新 cache key；禁止 force push 或清除使用者資料。

- 教師授權隔離候選，禁止 push、部署；工作樹 `D:\mazu-v174-candidate`、分支 `codex/v1-7-4-image-install-protection`，基礎及正式 Pages `b633ef19caf9f5845f3bd895daee0045fab4f683`，產品 `209f8de178ff45a84d918a479ae4e073109f3749`；未觸碰原始 WIP。測試部署 SHA／網址不存在，因本次禁止部署。候選識別 `1.7.4-candidate`／`mazu-checkin-v74-candidate`；回復可使用正式產品基準並保護既有資料。
- 修改：指定章、護照封面及品牌圖片局部 CSS 長按選取／拖曳防護；保留照片、分享及互動。iPhone 內建瀏覽器提供自繪 Safari 圖示、使用者點擊觸發實驗性 scheme、複製 HTTPS 網址與始終可見的手動教學；Safari 沿用加入主畫面教學。參考農業識別專案複製與手動網址備援，未修改該專案。
- 模擬 PASS：iPhone 內建瀏覽器、Safari、Android 手動引導及已安裝狀態；scheme 點擊發出請求、Clipboard 成功／失敗及備援、指定圖片樣式與印章點擊。JS／SW 語法與 diff 檢查 PASS。截圖 `C:\Users\MiracleMind_Admin\.codex\test36-runner\v174-iphone-install.png`。未更改 IndexedDB、GPS、收藏或照片程式；未清除資料。正式分享實際傳送、真實 iOS／Android、跨 App scheme、長按、安裝與 PWA 升級資料保留均 NOT RUN；不得聲稱防止截圖。下一步教師真機驗收。

### V1.7.3 正式發布

- 教師確認手機及桌面截圖六區排列 PASS，授權正式發布；候選 `032160ba48a4af830e49b2dc3359c0bbc004db6f`。發布前 Pages `main:/docs` 與遠端 main 為 `503f0cf5146e960acefffdc40cbbd48bcf60db7e`；V1.7.2 產品回滾基準 `0e6f44697907d1031be688a1e7c905b5abcfb073`。
- 正式產品 `209f8de178ff45a84d918a479ae4e073109f3749`，V1.7.3／`mazu-checkin-v73`；2026-12-26 08:04:03 台灣時間啟動發布，non-force push。Pages workflow `51868217162` 成功，build `209f8de178ff45a84d918a479ae4e073109f3749` 於 08:04:50 完成；正式首頁 HTTP 200，version.json 與 sw.js 讀回版本及快取正確。
- PASS：統計隔離回歸、既有靜態保護、JS 語法與 diff 檢查。未修改 IndexedDB、GPS、照片、心得、打卡、印章及成就規則；未觸碰原始工作目錄 WIP。NOT RUN：真機 GPS／相機／相簿、PWA 升級及資料保留、真機離線及備份還原。下一步：教師在正式網站進行真機驗收。
- 若需回滾，建立一般新 commit 回復 V1.7.2 產品內容並使用未使用過的 cache key；不得 force push 或清除使用者資料。

- 教師截圖驗收 FAIL 後修正：以候選 `a4512da49ce07f6cd687455d859832f639f95951` 為基礎，將動態護照、啟程章、成就、35 章、控制及歷年收藏依教師指定排序；手機與桌面實際位置、橫向三統計方格及篩選切換 PASS。版本仍為 `1.7.3-candidate`；未 push 或部署。真機驗收待教師執行。截圖：`C:\Users\MiracleMind_Admin\.codex\test36-runner\v173-corrected-mobile.png`、`v173-corrected-desktop.png`。計數器與資料儲存邏輯未變更。

- 授權：教師授權在 `D:\mazu-v173-candidate`／`codex/v1-7-3-passport-layout` 完成精準候選，不 push、不部署；原 `D:\mazu-checkin` 的 70 項 WIP 未寫入。
- 基準／正式：候選基準與目前正式發布紀錄均為 `503f0cf5146e960acefffdc40cbbd48bcf60db7e`（V1.7.2 文件記錄），正式產品為 `0e6f44697907d1031be688a1e7c905b5abcfb073`／`mazu-checkin-v72`。候選識別：`1.7.3-candidate`／`mazu-checkin-v73-candidate`；未建立測試部署。
- 修改：護照摘要以封面、旅程身分、收藏統計、進度、日期、控制六個明確區塊排列；未改 IndexedDB、旅程／歷年收藏計算、照片、心得、紀念章素材或打卡資料。累積造訪統計原本另受 `#guide.active` 限制，然而統計列位於共用頁尾；移除該限制，保留可視、前景、連線、180 秒冷卻、single-flight 與單次 POST 防護。
- 驗證：隔離模擬 API 證明首頁頁尾可顯示正數、面板切換不新增 POST、冷卻／前景／離線／single-flight 正常；公開 read-only API 回應 `ok:true`、正數 count。V1.7.2 靜態回歸、JS syntax、JSON、Service Worker、diff 皆 PASS；手機 390px 及桌面 1440px 護照完整頁無水平溢出。截圖：`C:\Users\MiracleMind_Admin\.codex\test36-runner\v173-passport-mobile.png`、`v173-passport-desktop.png`、`v1515-viewport-counter.png`。
- NOT RUN：iPhone／Android 真機、已安裝 PWA 升級、真機離線、GPS、相機／相簿與實際備份還原；候選尚未部署，教師須於隔離 HTTPS 真機驗收後才可授權發布。

## 12. 2026-12-21 V1.7.0 全站輕量化與體驗集章（候選，未發布）

- 授權範圍：教師已授權建立隔離候選版本與驗收；未授權 push、測試站部署或正式 Pages 發布。
- 基線稽核：正式遠端 `origin/main`／目前 Pages 來源 `main:/docs` 為發布紀錄 `6e0cf50c935707c708740fe8f5664ddbd8927580`，正式產品 commit `05c45651b03504819a9e6deb169c0728f3d589c1`，版本 V1.6.8／`mazu-checkin-v65`。原 `D:\mazu-checkin` 停留於 `a595fa6…` 且有既有未提交／未追蹤內容，未寫入、未 reset、未 clean、未 stash。
- 候選 worktree／branch：`D:\mazu-v170-candidate`／`codex/v1-7-0-lightweight-experience`，由 `origin/main` 的 `6e0cf50…` 建立。候選產品識別為 `1.7.0-candidate`、Service Worker cache `mazu-checkin-v67-candidate`；尚無測試部署 SHA 或公開候選網址，原因是本次明確禁止發布。
- 修改：保留原有頂部品牌識別列（原 Q 版媽祖圖像、「媽祖智慧打卡」、「手機巡禮版」及排列）；新增首頁定案 Hero、五頁導覽與精簡頁首；原定位區改放巡禮助手；首頁體驗集章入口固定在功能卡最後。新增獨立體驗流程（前往廟口→拍照留念→儲存照片→自動發章），不呼叫 GPS、相機、地圖或正式打卡。體驗章以獨立 localStorage key 保存；備份包裝欄位 `experienceStamp` 保持舊備份相容，僅在匯入有有效獨立章且本機尚未取得時補入。備份／還原 UI 已移至朝聖指南。
- 素材：使用教師定案 `home-hero-approved.png`、`experience-stamp-approved.png` 及分鏡原圖的 CSS 純照片區裁切；未採用舊分鏡的手動蓋章或錯字章。素材原檔保留於 `D:\mazu-v170-handoff`。
- 已驗證：`node --check`（experience、pilgrimage、journey-store、sw）、JSON parse、`git diff --check` 均通過。localhost 隔離瀏覽器驗證 390px：五頁可切換、品牌列存在、首頁入口位於最下方、體驗流程完成且章獨立顯示、朝聖指南顯示備份卡、console 無 error。320px 與430px 首頁無水平溢出。未進行實體 iPhone／Android、standalone、GPS、相機／相簿、外部地圖、實際備份檔下載／匯入、離線重載與已安裝 PWA 升級驗證；這些均為 NOT RUN。
- 回復：候選尚未部署；刪除候選 worktree 前先保留分支／commit 即可。若未來發布後需回復，須以一般新 commit 回到 V1.6.8 產品內容、使用新的 cache key，禁止 force push 或清除 IndexedDB/localStorage。
- 下一優先：教師檢視候選截圖與實機驗收；明確授權後才能建立正式 V1.7.0 commit、非強制推送與 Pages 發布。

### 12A. 2026-12-21 候選素材優化與真機驗收準備（未發布）

- 授權範圍：以 V1.7.0 候選 commit `6d559f992c2de6b77d51f6d73b34e15b4cc34601` 為基礎，進行圖片衍生、回歸檢查與真機驗收方法準備；不得 push、部署或修改正式網站。
- 變更：保留三個原始 PNG，不覆寫；新增首頁 Hero lossy WebP（quality 88）、朝聖體驗章 lossless WebP 與三張由核准分鏡純照片區裁切的獨立 WebP（前往廟口／拍照留念／儲存照片）。產品改由 WebP 載入；原分鏡 PNG 不再列入 Service Worker 預快取。體驗章 lossless WebP 已以 alpha mask 抽取確認圓章外部 alpha 為透明、圓章內不透明，文字仍為「朝聖體驗章」「平安啟程」。
- 體積：Hero 2,324,203→222,834 bytes；體驗章 2,614,678→1,946,408 bytes；分鏡整張 2,706,030 bytes 改為三張情境共 144,016 bytes（54,698／51,854／37,464）。
- 快取：素材內容已改，候選 cache 由 `mazu-checkin-v67-candidate` 遞增為 `mazu-checkin-v68-candidate`，並核對 `version.json` 與 `sw.js` 一致；正式 v65 未修改。
- 真機驗收方式：新增 `V1.7.0_CANDIDATE_DEVICE_ACCEPTANCE.md`，規定未來僅可用獨立 HTTPS origin、獨立 cache 和測試-only branch，避免正式 origin／正式 IndexedDB 混用。本次因禁止部署，尚無測試 URL、測試部署 SHA，屬預備而非已可遠端驗收。
- 已驗證：`node test/v170-candidate-static-check.mjs`、全部核心 JS `node --check`、JSON parse、`git diff --check` 通過；測試包含 35 枚正式章清單、三個 PNG 原檔仍存在、五個優化資產存在、SW 預快取、無手動蓋章文案及儲存照片自動發章靜態契約。隔離 Chrome 訪客模式於 `localhost:4174` 的實際流程驗證已完成，十張 WebP 優化後候選畫面在 `test/artifacts/v170-mobile/`；體驗依序前往廟口、拍照留念、儲存照片並自動獲得體驗章，畫面明示不寫入 GPS、正式打卡或巡禮紀錄。截圖屬桌面 Chromium 證據，非真機驗收。
- 未驗證：優化後 WebP 的真實 iPhone／Android 解碼、實機網路／離線、安裝升級、GPS、相機、正式打卡、實際備份檔匯入／匯出及所有現地行為均為 NOT RUN。

## 11. 2026-12-14 V1.5.0 巡禮助手第一階段（本機候選）

- 授權範圍：隔離 worktree 的程式實作與本機驗收；未 commit、未 push、未部署。
- 正式交接基準：`origin/main` `6f57f4224b7a9a085d4012607ce95245aadb2a23`；正式功能資產：`eb9999fd841a95bfef28dcc5c64201bd0913f3ac`。
- 候選分支／worktree：`codex/v1-5-0-pilgrimage-assistant`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v150\mazu-checkin`。候選版本 `1.5.0-assistant.1`、cache `mazu-checkin-v25-assistant-local`。
- 新增第五導覽「巡禮助手」、正式前景定位事件適配、目的地／距離／趨勢／GPS品質／台灣時間／計時／當日正式成果摘要與步行導航。第36測試點不納入正式助手。
- PASS：390px Chromium UI、GPS 狀態機、v1.4.2 升級、Service Worker 離線 reload、照片／心得／印章保留、文化／分享、JS/JSON/diff。真實 iPhone／Android 維持 NOT RUN。
- 詳細修改與命令：`V1.5.0_PHASE1_REPORT.md`。原 `D:\mazu-checkin` 的舊版 WIP 未觸碰。

### 第二次技術審查補正

- 依使用者確認的「實心圓點＋方向箭頭」設計，新增五種 SVG 趨勢圖示與非道路導航說明。
- 趨勢改為有效定位五樣本／30秒／約5秒取樣、中位數平滑、精度動態門檻與兩次確認；切換目的地或定位無效時清除。
- 詳細 PASS／NOT RUN／BLOCKED、測試點操作及最小隔離方案記錄於 `V1.5.0_PHASE1_SECOND_REVIEW.md`；仍未 commit、push 或部署。

### 第三次針對性驗證

- 已以 Chromium 執行正式趨勢函式的時間序列測試；接近、遠離、靜止、單筆異常漂移、小幅漂移與五種 SVG 圖示通過。
- 必要項目 FAIL：短窗口的「接近後停止」仍回報接近；「接近後反向」未在預期時間內轉為遠離。故後續定位恢復、目的地切換、重啟與第36助手共用 UI 均未列通過。
- `V1.5.0_PHASE1_THIRD_REVIEW.md` 與 `V1.5.0_PHASE1_REVIEW_PACKAGE.zip` 已保存失敗證據、HTTPS 測試站方案及審查材料；不得發布。

### 第四次技術修正

- 趨勢確認改為只由新有效 GPS timestamp 驅動；render 每秒僅更新時計與計時文字，不重建助手表單或改變確認次數。
- 重新驗證接近、遠離、靜止、異常／小幅漂移、接近後停止、接近後反向與五種 SVG 均 PASS；其餘完整生命週期、統計與第36測試助手仍依 `V1.5.0_PHASE1_FOURTH_REVIEW.md` 保持 NOT RUN／BLOCKED。

### 第五次驗證

- 第36測試助手維持 BLOCKED：正式與測試模式目前各自管理 watcher，直接接入會違反單一 watcher／狀態隔離要求。未以複製演算法或混入正式35站的方式規避。
- 完整理由、HTTPS 不同 origin 測試站規劃與安全後續工作記錄於 `V1.5.0_PHASE1_FIFTH_REVIEW.md`；未修改產品程式。

### Phase 1A 唯讀 GPS 架構盤點

- 未修改任何產品程式、資料庫、快取或定位規則；完成 watcher、位置取得、提醒、打卡、visibility 與助手事件的行號盤點。
- 現況發現正式與測試模式各自有 watcher，可能同時啟用；推薦先以 Coordinator 加趨勢工廠的方案 B 重構，設計與分階段回滾計畫見 `V1.5.0_PHASE1A_GPS_ARCHITECTURE_AUDIT.md`、`V1.5.0_PHASE1A_GPS_COORDINATOR_DESIGN.md`、`V1.5.0_PHASE1A_REGRESSION_TEST_PLAN.md`。

### Phase 1B-1 共用趨勢引擎候選

- 新增 `docs/pilgrimage-trend-engine.js`，正式助手使用一個獨立 `createTrendEngine()` 實例；產品頁不再暴露會修改正式助手狀態的測試介面。
- 手動鎖定保留目前自動目的地；過期位置透過引擎 expire 顯示等待有效定位；每秒 UI 僅局部更新時計／計時，不重新計算趨勢或重建選單。
- 候選版本 `1.5.0-assistant.2`、cache `mazu-checkin-v26-trend-engine-local`；新資產已納入預快取。單元／UI／既有GPS／升級離線回歸均 PASS；Coordinator與第36助手維持未實作。
- 詳細逐筆證據與 SHA 記錄：`V1.5.0_PHASE1B1_TREND_ENGINE_REVIEW.md`。未 commit、push 或部署。

### Phase 1B 核心整合候選

- 授權範圍：本機核心整合及必要驗收；未 commit、未 push、未部署。原 `D:\mazu-checkin` 與 ARCHIVE WIP 未觸碰。
- 候選版本／cache：`1.5.0-assistant.3`／`mazu-checkin-v27-coordinator-local`。基線仍為 `6f57f4224b7a9a085d4012607ce95245aadb2a23`；所有候選變更均未提交，可直接以基線檢視回復差異。
- 新增 `docs/gps-coordinator.js`，以單一 owner、generation token 與唯一 retry timer 管理前景 watcher；正式模式與第36測試模式切換時停用前一 owner，過時 callback 不會污染新工作階段。
- 正式與測試助手持有分離的趨勢引擎實例、目的地與樣本歷史。第36測試資料仍只存於 `mazu-test-points`；不會進入正式35站、印章、證書、旅程、備份或統計。
- PASS：單 watcher／模式切換／舊 callback 隔離、測試 UI 打卡與1000字心得、測試清除及正式資料隔離、趨勢與GPS規則回歸、舊版升級、離線 reload 與 Service Worker 新資產。真實 iPhone／Android／現地定位仍為 NOT RUN。
- 簡短證據、完整命令與限制：`V1.5.0_CORE_INTEGRATION_REPORT.md`。下一步僅限獨立審查；不得自行發布。

### V1.5.0 最後必要修正

- 候選版本／cache 更新為 `1.5.0-assistant.4`／`mazu-checkin-v28-coordinator-token-local`；未 commit、push 或部署。
- Coordinator 的 visibility 暫停／恢復、retry 與 BFCache `pagehide/pageshow` 均換發 token，確保退役 watcher callback、定位 Promise 與 error callback 不會污染新 watcher。
- 第36測試助手逾30秒自動顯示等待有效定位且不重算趨勢；停止、重啟或被接手時清除 lastPosition 與 session。非同步測試打卡在寫入前後驗證 session，撤回時只移除自己的 record ID。
- PASS：候選版 GPS 狀態機邊界、單 watcher／暫停恢復／pagehide-pageshow／retry 舊 callback 隔離、測試模式過期顯示與正式資料隔離、`git diff --check`。真實裝置仍 NOT RUN。

### V1.5.0 正式發布

- 發布授權：主持人已授權僅發布本候選 PWA；不含 ARCHIVE、歷次 ZIP／報告、原生 App、測試資料或其他未追蹤 WIP。
- 發布前遠端／回滾基準：`origin/main` `6f57f4224b7a9a085d4012607ce95245aadb2a23`；GitHub Pages 設定為 `main:/docs`，正式網址為 `https://mazucheckinapp-afk.github.io/mazu-checkin/`。
- 發行內容：正式版本 `1.5.0`、Service Worker cache `mazu-checkin-v28`；包含巡禮助手、單一前景定位協調器、第36隔離測試助手與既有正式資產。
- 本機發行前 PASS：75 個 Service Worker 預快取資產存在、JS/JSON/manifest 檢查、核心 Coordinator／第36隔離／趨勢／GPS 規則、升級與離線 reload、`git diff --check`。真實 iPhone／Android／現地 GPS 與社群接收仍為 NOT RUN。
- 發行產品 commit：`b710dc60586e45eb19afb1995aa6302595b09dd2`（`Release v1.5.0 - pilgrimage assistant`）；以非 force push 發布至 `origin/main`，GitHub Pages build 已完成且線上驗證 `version.json` 為 `1.5.0`、cache 為 `mazu-checkin-v28`。
- 回滾：若發現重大故障，建立一般新 commit 將 `docs/` 回復至發布前 `6f57f4224b7a9a085d4012607ce95245aadb2a23` 的內容，再以非 force push 發布；不得清除使用者 IndexedDB／網站資料。

### V1.5.1 巡禮螢幕常亮候選（本機，未發布）

- 授權範圍：僅隔離 worktree 的 PWA 實作與驗收；不得 commit、push 或部署。正式發布與回滾基準保持 `origin/main` `88732d2e8027fb9f434d543ff4f4b42bc3facca1`，正式功能資產為 `b710dc60586e45eb19afb1995aa6302595b09dd2`（V1.5.0／`mazu-checkin-v28`）。
- 候選 worktree／branch：`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v151\mazu-checkin`／`codex/v1-5-1-wake-lock`；基線為 `88732d2e8027fb9f434d543ff4f4b42bc3facca1`。發布版本為 `1.5.1`，cache 為 `mazu-checkin-v29`。
- 新增 `docs/wake-lock-manager.js`：以單一 owner、generation token 及 Screen Wake Lock API 管理正式與第36測試巡禮。正式／測試巡禮開始時預設請求螢幕常亮；停止、模式交接、背景／pagehide 時解除，回到前景／BFCache pageshow 時只在使用者仍啟用且巡禮尚在進行時嘗試恢復。失敗或不支援時只顯示提示，不重試迴圈、不影響定位流程。
- `docs/pilgrimage-assistant.js` 與 `docs/test-mode.js` 各提供「巡禮螢幕常亮」手動開關與耗電提示；不改動 GPS Coordinator、趨勢引擎、資料庫 schema、35站規則或第36資料隔離。`docs/sw.js` 預快取新模組。
- 本機 PASS：Node 語法、Playwright 模擬 Screen Wake Lock（正式／測試開始停止、手動開關、App 內分頁、模式交接、visibility、pagehide/pageshow、拒絕／不支援降級與無重疊持有）、候選 GPS 邊界回歸、v1.4.2 同 origin 子路徑升級與離線重載（照片／心得／印章／文化／分享資料保留）、新 cache 資產、`git diff --check`。真實 iPhone Safari／Android Chrome 螢幕常亮效果及系統省電限制維持 NOT RUN。
- 修改檔案：`docs/wake-lock-manager.js`、`docs/pilgrimage.js`、`docs/pilgrimage-assistant.js`、`docs/test-mode.js`、`docs/sw.js`、`docs/version.json`、本交接文件。未觸碰 `D:\mazu-checkin`、ARCHIVE 或遠端。

### V1.5.1 正式發布

- 發行產品 commit：`13c653cc0a1b39ebbdda1f20623d38a9e0b0fd6e`（`Release v1.5.1 - pilgrimage screen wake lock`），由回滾基準 `88732d2e8027fb9f434d543ff4f4b42bc3facca1` 以非 force push 發布至 `origin/main`。
- 正式網址：`https://mazucheckinapp-afk.github.io/mazu-checkin/`。GitHub Pages 線上驗證已讀到 `version.json`：`1.5.1`、cache：`mazu-checkin-v29`；`sw.js` 與 `wake-lock-manager.js` 均為 HTTP 200，隔離 Chromium 已確認 Service Worker controller、巡禮助手、測試點入口及無公開診斷面板。
- 實機 iPhone Safari／Android Chrome 的螢幕常亮效果、系統省電限制與鎖屏行為仍為 NOT RUN，須由老師現地驗證；不得將 PWA 前景瀏覽器驗證宣稱為鎖屏背景定位或保證常亮。

### V1.5.1 距離顯示補正（已發布）

- 以 V1.5.1 已發布基準 `b457e1c0ea6f89fd2526a2567f9f0b79ca095a41` 進行最小顯示修正：於 `gps-state-machine.js` 增加共用 `formatDistance()`，未滿 1,000m 顯示整數公尺、達 1,000m 顯示一位小數公里、無有效定位顯示「等待有效定位」。
- 已套用於宮廟探索、正式巡禮助手目的地、最近三間宮廟與第36測試助手；最近三間宮廟移除與 `<ol>` 重複的手動序號。僅更新顯示；距離計算、排序、300m 提醒、50m 打卡、精度／時效與資料庫皆未改變。
- 本機 PASS：999m／1000m／無效定位邊界、正式與測試 UI、無重複編號、螢幕常亮回歸、GPS 邊界、Service Worker 資產及 `git diff --check`。cache 由 `mazu-checkin-v29` 遞增為 `mazu-checkin-v30`，供已安裝 PWA 安全更新。
- 發行 commit：`84108ea514d72147259c986109703b828ca51f36`（`Fix V1.5.1 smart distance display`），已以非 force push 發布至 `origin/main`。線上 `version.json` 維持 `1.5.1` 並已確認 cache `mazu-checkin-v30`；隔離 Chromium 驗證格式邊界、最近三站單一序號與無 JavaScript 錯誤。回滾基準仍為發布前 V1.5.1 記錄 `b457e1c0ea6f89fd2526a2567f9f0b79ca095a41`，更早的 V1.5.0 基準為 `88732d2e8027fb9f434d543ff4f4b42bc3facca1`。

### V1.5.2 智慧巡禮就緒狀態候選（本機，未發布）

- 授權範圍：僅隔離 worktree 的 PWA 程式實作與必要驗收；未 commit、未 push、未部署。正式根目錄 `D:\mazu-checkin` 仍是舊且含大量 WIP，未觸碰。
- 正式／回滾基準：`origin/main` `302c491d619da5026d27424570f9497f0a6b9ce9`（V1.5.1／`mazu-checkin-v30`）。候選 worktree／branch：`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v152\mazu-checkin`／`codex/v1-5-2-readiness`。
- 候選版本／cache：`1.5.2-readiness.1`／`mazu-checkin-v31-readiness-local`。新增 `docs/readiness-status.js`，正式與第36測試助手共用就緒卡，以既有 Wake Lock、單一 GPS Coordinator、GPS state machine 與 audio player 的實際狀態呈現；未建立 watcher 或播放器。
- 就緒卡顯示實際持有的螢幕常亮、GPS 精度／過期、音效初始化／成功播放／靜音／播放拒絕，以及整體狀態；測試音效僅呼叫既有單次試聽，不影響接近提醒、重設或打卡。巡禮開始僅預先初始化 Audio，成功播放必須由實際 `play()` 成功後才顯示。
- 本機 PASS：候選快取含新模組、正式與測試卡片、Wake Lock 解除、過期定位、靜音、播放拒絕、單次試聽、模式切換單一 watcher、既有 GPS 300m／50m／30m／30秒／重設與第36隔離、JS／JSON 語法與 `git diff --check`。真實 iPhone Safari／Android Chrome 的 Wake Lock／音效策略與系統限制仍為 NOT RUN。
- 修改檔案：`docs/readiness-status.js`、`docs/audio-player.js`、`docs/pilgrimage.js`、`docs/pilgrimage-assistant.js`、`docs/test-mode.js`、`docs/sw.js`、`docs/version.json`、本交接文件。未修改 IndexedDB schema、GPS 規則、35站座標、文化／照片／心得／印章資料或第36隔離規則。

### V1.5.2 正式發布

- 正式發布前回滾基準：`origin/main` `302c491d619da5026d27424570f9497f0a6b9ce9`（V1.5.1／`mazu-checkin-v30`）。發行產品 commit：`5f0167bd03d86461639a180478bbfb7b71734401`（`Release v1.5.2 - pilgrimage readiness status`）。
- 正式版本／cache：`1.5.2`／`mazu-checkin-v31`。發布範圍僅為正式與第36測試巡禮的就緒狀態、實際音效／Wake Lock 狀態回報與必要離線預快取；未改 GPS 規則、IndexedDB schema 或既有資料。
- 發布前 PASS：候選 UI／單次音效試聽、Wake Lock 解除、定位過期、靜音、播放拒絕、正式／測試模式單一 watcher、GPS 邊界與第36隔離、V1.5.1 同 origin 升級／離線重載與照片／心得／印章雜湊保留、JS／JSON／預快取資產／diff 檢查。
- 真實 iPhone Safari／Android Chrome 的螢幕常亮、音效限制與現地 GPS 仍為 NOT RUN；不得將 Chromium 模擬結果視為實機驗收。
- 部署：GitHub Pages run `49403031380` 已成功。線上 `version.json` 為 `1.5.2`／`mazu-checkin-v31`；`sw.js` 已預快取 `readiness-status.js`，該模組 HTTP 200。隔離 Chromium 於正式子路徑確認 Service Worker controller、正式就緒卡與第36測試入口皆可載入，且無 page error。
- 發布後本機補正（未 commit、未 push、未部署）：正式與第36測試就緒卡底部新增柔和淡黃色「巡禮小提醒」，提醒使用者保持 App 開啟以免錯過前景接近提醒。僅修改 `docs/readiness-status.js` 與 `docs/pilgrimage-assistant.css`；既有就緒卡／GPS／音效／Wake Lock 模擬回歸 PASS。

### V1.5.2 巡禮小提醒正式補正

- 回滾基準：V1.5.1／`mazu-checkin-v30` 的 `302c491d619da5026d27424570f9497f0a6b9ce9`。補正產品 commit：`5e7aa3444e6f171ce5f9c12676b73d84e3118506`（`Update V1.5.2 pilgrimage reminder`）。
- 維持正式版本 `1.5.2`（依需求不另立版本），Service Worker cache 安全遞增為唯一 `mazu-checkin-v32`。發布內容僅為正式與第36測試就緒卡的淡黃色前景定位提醒及既有資產更新。
- 發布前 PASS：就緒卡兩模式文字與試聽／Wake Lock／GPS 狀態回歸、JS／JSON／預快取資產／diff 檢查，以及 V1.5.1 同 origin 升級與離線重載下照片、心得、印章、文化與分享資料保留。真實手機與現地 GPS 維持 NOT RUN。
- 部署：GitHub Pages run `49405776468` 已成功。線上 `version.json` 為 `1.5.2`／`mazu-checkin-v32`；`sw.js` 已使用 v32 並預快取就緒模組。隔離 Chromium 在正式子路徑確認正式就緒卡的提醒文字、淡黃色樣式、第36測試入口與 Service Worker controller 均可載入，無 page error。

### V1.5.3 智慧拍照打卡候選（本機，未發布）

- 授權範圍：僅隔離 worktree 的照片來源選擇、必要驗收與交接更新；未 commit、未 push、未部署。基準／回滾版本為 V1.5.2／`mazu-checkin-v32` 的 `98b68bd2f06551a2eb11dabddaf3b4df7b066c6d`。
- 候選 worktree／branch：`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v153\mazu-checkin`／`codex/v1-5-3-photo-source`。候選版本／cache：`1.5.3-photo.1`／`mazu-checkin-v33-photo-local`。
- 正式與第36測試打卡均提供「立即拍照」（`capture="environment"` 提示）及「從相簿選擇」；來源互斥、預覽後才可提交。正式照片沿用 JPEG 壓縮與 IndexedDB Blob；測試紀錄重用同一 JPEG 處理後再存入既有隔離測試資料庫。
- 正式及測試提交均在寫入前重新取得並驗證新鮮 GPS；超出50m、精度／時效不符、取消或無效圖片時不會新增紀錄或印章，已選照片保留供重試。未修改 GPS Coordinator、定位門檻、資料庫 schema、35站資料或正式／測試資料隔離。
- 本機 PASS：兩種來源與預覽、取消、無效圖片、50m外拒絕、30秒過期後恢復、正式 JPEG 儲存、第36 JPEG 測試紀錄及清除、正式資料隔離、離線新增與離線重載、V1.5.2 同 origin 升級／照片心得印章雜湊保留、GPS 核心／JS／JSON／預快取／diff 檢查。真實 iPhone／Android 相機與相簿開啟行為、現地 GPS 維持 NOT RUN。

### V1.5.3 正式發布

- 回滾基準：V1.5.2／`mazu-checkin-v32` `98b68bd2f06551a2eb11dabddaf3b4df7b066c6d`。發行產品 commit：`3fbe887541b3b57a9ee282b75886acbde7e74cdb`（`Release v1.5.3 - photo source selection`）。
- 正式版本／cache：`1.5.3`／`mazu-checkin-v33`。發行範圍僅限正式與第36測試打卡的相機／相簿選擇、預覽、既有 JPEG 處理與打卡前重新驗證；未變更 GPS 門檻、Coordinator、schema、35站或資料隔離。
- 發布前 PASS：正式及測試 UI 來源選擇、取消、無效圖片、50m／30秒拒絕與恢復、離線新增與重載、V1.5.2 升級資料雜湊保留、JS／JSON／預快取／diff。真實 iPhone／Android 相機、相簿及現地 GPS 維持 NOT RUN。
- 部署：GitHub Pages run `49462909275` 已成功。線上 `version.json` 為 `1.5.3`／`mazu-checkin-v33`；`sw.js` 使用 v33，`index.html`、`pilgrimage.js`、`test-mode.js` 與 Coordinator 均 HTTP 200。隔離 Chromium 在正式子路徑確認 Service Worker controller、正式與第36測試的 `capture="environment"` 相機入口、相簿入口及無 page error。

### V1.5.4 智慧照片管理與音效設定介面候選（本機，未發布）

- 授權範圍：隔離 worktree 的最小 UI 實作與驗收；不得 commit、push 或部署。正式／回滾基準為 V1.5.3／`mazu-checkin-v33`，交接 commit `f41aa786b958fab61f83da96b05ca45c13965dee`。候選 worktree／branch：`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v154\mazu-checkin`／`codex/v1-5-4-photo-ui`。
- 發布版本／cache：`1.5.4`／`mazu-checkin-v34`。修改 `docs/index.html`、`docs/pilgrimage.js`、`docs/test-mode.js`、`docs/audio-player.js`、`docs/sw.js`、`docs/version.json` 與本交接文件；未改 GPS Coordinator、定位門檻、宮廟座標、IndexedDB schema、正式／測試資料庫或既有打卡資料。
- 正式與第36測試打卡皆改為第一張必填、第二張選填的獨立照片卡：相機／相簿雙入口、隱藏原生檔案控制項、`object-fit: contain` 預覽、個別刪除與重新選取。處理期間以照片版本號避免已刪除或已換檔的非同步結果寫回；第36紀錄維持 `photo` 相容欄位並新增既有彈性資料中的 `photos` 陣列，仍只寫入 `mazu-test-points`。
- 提醒音效設定改為六個可選卡、音量圖示／滑桿／百分比、手機式靜音 toggle、設定摘要與一致的試聽／停止按鈕；只改顯示與既有事件綁定，未修改播放、初始化、靜音或停止核心邏輯。
- 本機 PASS：`node v154-photo-ui.mjs`（正式／第36雙照片選取、獨立刪除與重新選取、必填保護、無效圖片、JPEG 處理、測試資料清除與正式資料隔離、320px／390px、離線重載）；`node v154-audio-ui.mjs`（六卡切換、音量、靜音、試聽／停止、設定重載保留、360px、無 page error）；`node v154-upgrade.mjs`（V1.5.3 同 origin／`/mazu-checkin/` 升級至候選、新快取、照片／心得／印章資料保存與離線重載）；JS／JSON／78項預快取資產／`git diff --check`。截圖位於 `C:\Users\MiracleMind_Admin\.codex\test36-runner\v154-photo-ui-320.png`、`v154-photo-ui-offline-390.png`、`v154-audio-ui-360.png`。
- 真實 iPhone／Android 相機與相簿選擇、現地 GPS、實體音效輸出仍為 NOT RUN；Chromium 模擬不可替代實機驗收。原 `D:\mazu-checkin` 與 ARCHIVE WIP 未觸碰；發布後補記 Pages 線上驗證結果。

### V1.5.4 正式發布

- 回滾基準：V1.5.3／`mazu-checkin-v33` 交接 commit `f41aa786b958fab61f83da96b05ca45c13965dee`。產品發行 commit：`1461472a8f8ba111a600dd2012d55466608f044b`（`Release v1.5.4 - photo management and audio settings UI`），已以非 force push 發布至 `origin/main`。
- 正式版本／cache：`1.5.4`／`mazu-checkin-v34`。Pages build `1466822944` 已 built；正式網址：`https://mazucheckinapp-afk.github.io/mazu-checkin/`。
- 線上 PASS：`version.json`、`sw.js`、首頁、`audio-player.js`、`pilgrimage.js`、`test-mode.js` 與六個原創 MP3 皆 HTTP 200；隔離 Chromium 確認 `/mazu-checkin/` scope 的 Service Worker controller、雙照片卡片／個別刪除入口、六種音效卡與第36測試入口均正常，未出現 page error 或公開診斷面板。
- 真實 iPhone／Android 相機、相簿、實體音效與現地 GPS 維持 NOT RUN；不代表背景／鎖屏定位或實機音效已通過。

### V1.5.5 Smart Install 2.0 候選（本機，未發布）

- 授權範圍：以 V1.5.4 正式版為基礎建立隔離候選、移植既有成熟安裝引導並完成必要本機驗收；未 push、未部署、未修改正式 `main` 或 GitHub Pages 設定。
- 正式部署／回滾基準：產品 commit `1461472a8f8ba111a600dd2012d55466608f044b`（V1.5.4／`mazu-checkin-v34`）；最新正式發布驗證紀錄 `54aeeee2b540d25d09e19b051e057a0e11b28bcb`。實際線上 `version.json` 已讀到 `1.5.4`／`mazu-checkin-v34`；來源為 `origin/main:/docs`，正式網址 `https://mazucheckinapp-afk.github.io/mazu-checkin/`。
- 本機差異稽核：原 `D:\mazu-checkin` 停在舊 `a595fa6…` 且有既有大量未提交／未追蹤 WIP，未觸碰。候選分支／worktree：`codex/v1-5-5-smart-install`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v155-smart-install\mazu-checkin`，從 `origin/main` 的 `54aeeee…` 建立；尚無候選 commit 或測試部署 commit，因本次未獲授權部署。
- 移植來源：`D:\AIAKOS-Workspace\agri-firebase\public\index.html` 的 Smart Install 2.0 成熟實作與其 `Agri_Skills_Quiz_PWA_V1_Master_Development_Plan.md`。採用的可驗證機制為 `beforeinstallprompt`／`appinstalled`、standalone 偵測、iOS/iPadOS、Android、LINE／Threads／Facebook／Instagram／微信內建瀏覽器分流、手動指引、安裝網址複製、取消狀態與深連結；該來源明確將真實 iPhone／Android 安裝驗收列為必要，不能以模擬替代。
- 候選修改：新增 `docs/smart-install.js`，移除 `docs/pilgrimage.js` 舊的單一 Android 安裝事件處理，並在 `docs/index.html` 載入新模組。保留 manifest identity、scope、start URL、IndexedDB、照片／心得／印章及既有更新流程。安裝說明中加入可及的引導區與 dialog；原生 prompt 僅在使用者點擊中觸發，iOS 與社群內建瀏覽器僅顯示步驟，絕不聲稱可強制安裝或跳出內建瀏覽器。使用者於本次任務提供的 iPhone 安裝圖已複製為 `docs/images/install-guide-iphone.png`（SHA-256 `DE03533FDDC467E1732C8E30E52548940C7933744715C5AD69E208DCDA8E702E`），只在 iOS 步驟中顯示，並有完整替代文字。
- 候選版本／快取：`1.5.5-smart-install.1`／`mazu-checkin-v35-smart-install-local`；`docs/sw.js` 已預快取新模組，與正式 v34 分離。若撤回候選，只需捨棄本分支或將候選 `docs/` 恢復至 `54aeeee…`；不得清除瀏覽器資料。正式回復若未來需要，仍採一般新 commit 回復至 V1.5.4 內容，禁止 force push。
- 本機驗收：`node --check docs/smart-install.js`、`node --check docs/pilgrimage.js`、`version.json` JSON 解析、Service Worker 80 項資產存在與 cache/version 一致、`node test/v155-smart-install-check.mjs docs`、農業 Firebase／URL／品牌隔離、既有 `share.js` 未變更與 `git diff --check` 均 PASS。以 localhost 開啟候選，已讀到 V1.5.5 更新內容與 35 站既有資料；瀏覽器自動化後續因本聊天本機瀏覽器存取不可用而未完成，故候選 UI 實際互動、320/390px 窄螢幕、Android 原生 prompt、iPhone Safari 加入主畫面、iPad、社群內建瀏覽器、已安裝 standalone 與離線更新均為 NOT RUN。
- 下一個唯一優先任務：在可用的隔離瀏覽器／實機完成上述安裝矩陣後，檢視候選差異並取得另行的測試部署或正式發布授權；本次不得自行部署。

### V1.5.5 iPhone 安裝圖更新（本機候選，未發布）

- 授權範圍：僅替換既有 `docs/images/install-guide-iphone.png` 的使用者提供內容、遞增候選版與 Service Worker cache，並完成必要驗收；不轉 WebP、不修改引用路徑、不重新生成圖、不改其他功能，未 push 或部署。
- 基礎／回復：候選前一 commit `1fe4c9d5a14677033f09b1350014d179cdb461b9`；正式回滾基準仍為 `54aeeee2b540d25d09e19b051e057a0e11b28bcb`（V1.5.4／`mazu-checkin-v34`）。
- 新圖：`docs/images/install-guide-iphone.png`，SHA-256 `A93A65B62958BCE88D127BE88B5DE490ADE94C06532FF818CB5E5253CE265A42`。視覺檢查確認 LINE 分享者的姓名已移除、頭像已模糊化而不可識別；圖只由 `smart-install.js` 的 iOS 指引引用，保留原替代文字。`.smart-install-visual` 使用 `width:100%; height:auto`，等比例呈現並不封鎖瀏覽器手勢放大。
- 版本／快取：`1.5.5-smart-install.2`／`mazu-checkin-v36-smart-install-image-local`。`sw.js` 保留 PNG 預快取項，使用新 cache 名稱避免候選版沿用舊 PNG；沒有 WebP 或舊路徑引用。
- 驗收：新版圖存在、PNG 檔頭與 SHA-256 已確認；靜態引用搜尋、Service Worker 資產存在、JavaScript／JSON／契約檢查與 `git diff --check` 待本次修改後重跑。實際 iPhone Safari 顯示、手勢縮放與離線重載仍為 NOT RUN，不能以靜態檢查取代。

### V1.5.5 拍照打卡水平定位修正（本機候選，未發布）

- 授權範圍：直接併入現有 Smart Install 2.0 候選；僅修正正式宮廟及第36測試點拍照打卡 dialog 的窄螢幕水平溢出與背景捲動，未修改 GPS、拍照處理、音效、分享、資料庫或其他頁面的水平操作。未 push、未部署。
- 基礎／回復：本次前一候選 commit `5a5f284`; 正式回滾基準持續為 `54aeeee2b540d25d09e19b051e057a0e11b28bcb`（V1.5.4／`mazu-checkin-v34`）。
- 根因及修正：共用 `.sheet` 以 `overflow:auto` 允許 dialog 的雙向捲動；正式／測試表單及其 grid、卡片、輸入與預覽未有完整共同的 `min-width:0`／`max-width:100%` 約束，dialog 開啟時背景頁面亦未鎖定。`docs/index.html` 現將 `#modal` 和 `#testPointDialog` 限為視窗內寬度與 520px 上限、使用 `100dvh` 垂直可捲動區與 `overflow-x:clip`，並約束所有相關子項；保留 focus outline、不以移除 outline 避免溢出。`docs/pilgrimage.js` 與 `docs/test-mode.js` 在開啟／關閉時同步加入／移除 `checkin-dialog-open`，只鎖背景，dialog 內仍可垂直捲動與輸入。
- 候選版本／快取：`1.5.5-smart-install.3`／`mazu-checkin-v37-checkin-layout-local`；Service Worker 仍預快取 iPhone 教學 PNG 與所有既有 80 項資產。
- 本機驗收：`node test/v155-smart-install-check.mjs docs`、新增 `node test/v155-checkin-layout-check.mjs docs`、三個 JS 語法、JSON、Service Worker 資產存在、iOS 教學圖快取、GPS／音效／分享無差異與 `git diff --check` 均 PASS。320／360／375／390／430px 實際畫面、第一／二照片相機或相簿往返、刪除、鍵盤、實機 iOS Safari／standalone PWA、真實 Android 及離線重載均為 NOT RUN；不可將靜態契約檢查宣稱為實機通過。
- 下一個唯一優先任務：以隔離瀏覽器與實際 iPhone 依上述矩陣檢查水平位移與垂直捲動，再取得另行測試部署或正式發布授權。

### V1.5.5 最終本機驗收與發布準備

- 本次授權：使用者已授權在必要驗收通過後發布至正式 `main:/docs`；發布前回滾基準為 `54aeeee2b540d25d09e19b051e057a0e11b28bcb`（V1.5.4／`mazu-checkin-v34`）。候選基礎為相同 SHA，候選提交依序為 `1fe4c9d`、`5a5f284`、`3b3a632`；未使用或修改原 `D:\mazu-checkin` 的 WIP。
- 發行識別已升為 `1.5.5`／`mazu-checkin-v37`；v37 與既有 v34 及候選 local cache key 不重複。Service Worker 預快取仍包含 `images/install-guide-iphone.png`、Smart Install 模組與 80 項資產，未清除 IndexedDB 或既有本機資料。
- Chromium 本機實測 PASS：以隔離 localhost 和 Chrome，於 320、360、375、390、430px 分別開啟正式及第36測試拍照 dialog；皆無 document 水平溢出，dialog 僅垂直捲動，照片選取／第二張刪除／心得輸入與關閉後的背景捲動 class 均正常。正式與第36測試紀錄各自寫入且互不影響；正式資料於 Service Worker 離線 reload 後保留。
- 安裝引導 PASS：iPhone UA 的手動引導載入 `images/install-guide-iphone.png`，圖片可呈現且維持等比例；已由 Service Worker 快取，離線 reload 後仍可開啟並呈現。來源仍僅限 iOS 指引，未引入農業 Firebase、網址、品牌或 Service Worker。
- 驗證命令：`node test/v155-final-browser-check.mjs docs`、`node test/v155-smart-install-check.mjs docs`、`node test/v155-checkin-layout-check.mjs docs`、JS/JSON/Service Worker 資產／diff 檢查。真實 iPhone Safari／standalone PWA、Android、LINE 內建瀏覽器、實體相機／相簿、鍵盤與現地 GPS 仍為 NOT RUN；Chromium 不替代實機驗收。
- 待完成：建立發行 commit、以非 force push 發布、等待並驗證 GitHub Pages 線上版本／v37／PNG／Smart Install／拍照介面，然後補入實際部署 SHA。

### V1.5.5 正式發布與線上驗證

- 發行產品 commit：`e0746b1316571e66d0a47ffddd451a12adffa7aa`（`Release v1.5.5 Smart Install and check-in layout`），已由 `54aeeee2b540d25d09e19b051e057a0e11b28bcb` 以非 force push fast-forward 發布至 `origin/main`／GitHub Pages `main:/docs`。回滾仍應以一般新 commit 回復至該 V1.5.4 基準內容，禁止 force push 或清除使用者網站資料。
- 線上 PASS：`https://mazucheckinapp-afk.github.io/mazu-checkin/version.json` 回傳 `1.5.5`／`mazu-checkin-v37`；線上 `sw.js` 使用 v37 並列出 `./images/install-guide-iphone.png`。首頁、Smart Install 模組、PNG 教學圖、正式打卡模組與第36測試模組均為 HTTP 200；Smart Install 模組仍引用同一 PNG 路徑。
- 發布前隔離 Chromium UI 驗收詳見上一節：五個窄螢幕寬度、正式／第36 dialog、照片／心得、背景捲動回復、離線資料保留、資料隔離與 iOS UA 引導圖片皆 PASS。線上資產驗證不宣稱替代真實裝置測試。
- NOT RUN：真實 iPhone Safari／standalone PWA、Android、LINE 內建瀏覽器、實體相機／相簿、軟體鍵盤與現地 GPS。GPS、音效、分享與資料庫核心未修改。

### V1.5.6 品牌與巡禮紀念章候選（本機，未發布）

- 授權範圍：先完成唯讀盤點，後於隔離候選進行最小品牌／聲明文字修正與老師核准的大甲鎮瀾宮單一紀念章替換；不得 push、部署、修改其他34枚印章或觸碰原 `D:\mazu-checkin` WIP。
- 正式／回滾基準：`origin/main` `5a286118d1eb3ba61a10359c0055a2a73da95b1a`（V1.5.5／`mazu-checkin-v37`，Pages `main:/docs`）。候選 branch／worktree：`codex/v1-5-6-brand-ip`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v156-brand-ip\mazu-checkin`。
- 候選版本／快取：`1.5.6-brand.3`／`mazu-checkin-v40-brand-stamp-final-local`。未改 manifest id、scope、start_url、IndexedDB、GPS／Coordinator、音效、分享 URL、拍照或第36測試資料隔離。
- 品牌：正式名稱為「媽祖智慧打卡」、桌面短名「媽祖打卡」、英文「MAZU SMART CHECK-IN」；已調整 manifest、title、Apple web app title、Open Graph、首頁、安裝引導、分享、關於系統與測試分享圖文字。保留所有宮廟與遶境文化事實文字。
- 印章：先前誤用的已撤銷候選圖（SHA-256 `EB8B67C163450EC9AF457F97180A006BC60E393B0B524B61B54798CDF07C8846`）已另存 `D:\mazu-checkin-artwork-backup\stamps-webp-v156-revoked\temple_01.webp`。老師最終核准的 `temple_01.webp` 為 VP8L WebP、1024×1024、透明、1,041,798 bytes、SHA-256 `36A1F12F696C927B46B5404CE772B902C4AECA1DC74C9AB5B5DEEEA58BA2A0F0`，實際圖面為「大甲祈福／巡禮紀念」，已替換候選同一路徑。原部署 WebP（SHA-256 `A7620687BA79EB9E70C9BF512D2776DEE38DCE8DB11444DF00136D730F88C9ED`）與原 PNG 備份均保留；其餘34枚與 V1.5.5 基準逐一雜湊一致。
- 驗收 PASS：品牌／manifest／cache／35 ID mapping、34枚 SHA 保護、`temple_01` 1024×1024 頁面呈現、Service Worker 80資產、V1.5.5 五尺寸正式／第36打卡、照片／心得／離線資料保留與隔離回歸、JS／JSON／diff。真實 Android Chrome、iPhone Safari／standalone、LINE、實體相機／相簿、鍵盤與現地 GPS 仍為 NOT RUN。
- 智慧財產權：已新增非官方與自行設計數位巡禮紀念章聲明；其他34枚僅為未改動的初步視覺盤點，官方商標逐案／圖形近似與權利判讀仍為 PENDING 人工確認，不宣稱已排除風險。完整盤點在 `V1.5.6_BRAND_IP_AUDIT.md`。

### V1.5.6 全 App 品牌與智慧財產權最終稽核（本機，未發布）

- 基準：`9a25095a8633d2492f69aac88a39881b5bb54ff7`。候選更新為 `1.5.6-brand.4`／`mazu-checkin-v41-brand-audit-local`，以新 cache 隔離文字資產更新；未 push、未部署。
- 完成全專案「大甲媽祖」「大甲鎮瀾宮」「鎮瀾宮」盤點：地點 ID、宮廟名、文化史料、來源名稱、旗幟替代文字與歷史交接記錄均保留；所有仍屬產品身分或產品輸出的舊名稱已改為「媽祖智慧打卡／MAZU SMART CHECK-IN」。
- 本次修改限文字／metadata／快取：護照封面替代文字、證書與分享標題、文化欄位標籤、Flutter 暫停程式 title／description、README 與專題證據標題。已驗收的 temple_01 及其餘34枚印章未再修改。
- PASS：品牌文字靜態檢查、manifest identity、Service Worker 80資產、35 ID／34枚 SHA 保護、正式與第36既有 Chromium 回歸及資料保留。BLOCKED：Flutter 暫停程式 `dart analyze` 因既有 Flutter／套件相依未解析而報 163 項錯誤；本次未安裝、升級或修改依賴。NOT RUN：實體 iPhone／Android／LINE／相機相簿／鍵盤／現地 GPS。
- PENDING：首頁旗幟、App icons 與其餘34枚的權利證據；以智慧財產局官方系統做品牌文字／圖形逐案及類別檢索。完整 A–D 結果：`V1.5.6_BRAND_IP_FINAL_AUDIT.md`。

### V1.5.6 Logo 與 iPhone 安裝教學候選（本機，未發布）

- 授權與基準：以凍結候選 `ef8199c5dfbd32f35a6deca5b3921293b856cece` 建立後續本機候選；正式站及回滾基準仍為 `origin/main` `5a286118d1eb3ba61a10359c0055a2a73da95b1a`（V1.5.5／`mazu-checkin-v37`）。未改寫基準、未 push、merge 或部署。
- 候選識別：`1.5.6-logo.1`／`mazu-checkin-v42-logo-candidate-local`。Manifest 的 `id`、`scope`、`start_url`、正式名稱「媽祖智慧打卡」、短名稱「媽祖打卡」及英文品牌均保持不變。
- Logo：由 `D:\下載\MAZU_V1.5.6_logo_assets (1).zip` 匯入 11 個圖示；資產包 `SHA256SUMS.txt` 與工作樹逐項比對為 11／11 相符。更新既有 `mazu-q-*`、`icon-*`，新增 favicon 16／32／48／ICO、180px Apple Touch Icon 與 Android maskable 192／512。HTML 改用專用 favicon／Apple 圖示，Manifest 將一般圖示標示為 `any`、留白圖示標示為 `maskable`；Service Worker 預快取所有實際引用圖示。
- iPhone 教學：原使用路徑為 `docs/images/install-guide-iphone.png`，僅由 `smart-install.js` 的 iOS dialog 及 Service Worker 引用。使用者提供 PNG（1024×1536、1,820,009 bytes、SHA-256 `677144F244B00CCF71A70D1FA9945C1F405A2D6B9B2CB5C67A87102FCD7BB399`）保留為 `install-guide-iphone-source.png`；轉為無損 WebP `install-guide-iphone.webp`（1024×1536、1,309,536 bytes、SHA-256 `D783D36A1B5F49594C72E06AB4AAEF45C874AEFD6B67512EAA24E7CFB5C8636C`），更新 iOS dialog／SW，移除舊實際顯示 PNG。圖面人工檢視為「媽祖智慧打卡／MAZU SMART CHECK-IN」，未見已禁止的舊產品名稱。
- 驗收 PASS：JS／JSON、11 項 Logo SHA、Manifest／HTML／SW 引用、35 ID／`temple_01` 與其餘34枚 SHA 保護、Chromium 320／360／375／390／430px 正式／第36 dialog、離線重載及資料隔離；iOS UA 的 WebP 以 1024×1536 原始尺寸載入，390px 視窗中等比 324×486 呈現。截圖：`C:\Users\MiracleMind_Admin\.codex\test36-runner\v156-logo-header.png`、`v156-install-guide-webp.png`。
- PENDING／NOT RUN：教學圖內網址顯示 `https://mazucheckinapp-afk.github.io`，與正式子路徑 `https://mazucheckinapp-afk.github.io/mazu-checkin/` 不一致；依授權未改圖，待老師確認。真實 iPhone Safari／standalone、Android、LINE 內建瀏覽器與已安裝 PWA 圖示更新均為 NOT RUN；圖示權利及商標查核仍 PENDING。

### V1.5.6 數位巡禮護照封面更新（本機，未發布）

- 授權與基準：以候選 `bd63270d103c50f0047a52d0a318f775fd21361c` 進行最小封面資產更新；正式站仍為 V1.5.5／`mazu-checkin-v37`，未 push、merge 或部署。
- 盤點：實際護照封面只由 `docs/passport.js` 引用 `./images/passport-cover-mazu-q.webp`，`docs/sw.js` 已預快取該檔；`docs/images/passport-cover.png` 無 HTML、CSS、JavaScript 或 Service Worker 實際引用，故維持原樣。`passport-cover-image.css` 已使用 `width:100%`、`height:auto`、`object-fit:contain`。
- 資產：使用 `D:\下載\媽祖智慧打卡巡禮護照.png`（1920×819、2,672,577 bytes、SHA-256 `08ABCE40C5958147CB9A148783B7A75CE877A2CB8081090E2E907C6CB6882062`）轉為無損 WebP，替換 `docs/images/passport-cover-mazu-q.webp`（1920×819、2,135,204 bytes、SHA-256 `0ECD969435E4B9CC8B8D2937177BB752BE171F7076058B8783E66323C4D3DCC1`）。人工檢視確認畫面包含「媽祖智慧打卡」、「MAZU SMART CHECK-IN」及宮廟招牌插畫；未改圖片內容。
- 驗收 PASS：Chromium 390px 手機寬為 354×151、1280px 桌面寬為 1014×433，皆維持橫幅比例且無水平溢出；Service Worker 離線重載後仍可載入 1920×819 封面。既有 35 枚印章／照片／心得／護照資料結構未改，既有 V1.5.6 印章保護回歸維持 PASS。截圖：`C:\Users\MiracleMind_Admin\.codex\test36-runner\v156-passport-cover-mobile.png`、`v156-passport-cover-desktop.png`。
- NOT RUN／PENDING：真實 iPhone Safari／standalone、Android 與已安裝 PWA 的封面快取更新未測；智慧財產權與商標查核維持 PENDING。

### V1.5.6 品牌圖片最終整合（本機，未發布）

- 基準與識別：原指定 `bd63270d103c50f0047a52d0a318f775fd21361c` 已保留；因 `4df17a3` 是其護照封面後續提交，本次在 `4df17a3` 上建立新候選，未改寫歷史。候選更新為 `1.5.6-brand.5`／`mazu-checkin-v43-brand-assets-local`；正式站維持 V1.5.5／v37，未 push、merge 或部署。
- iPhone 教學：`D:\下載\媽祖打卡安裝指南.png`（1024×1536、1,915,893 bytes、SHA-256 `843DC2D872C019D07EF2894BFD80EE2B7B635408DE5C12A1579D0889C8D904C5`）取代設計來源 `install-guide-iphone-source.png`，並轉無損 `install-guide-iphone.webp`（1024×1536、1,360,552 bytes、SHA-256 `9B5C8620D397F5372F94522F4D044E0B02C61D3A6A456577CA2DC52951F601DC`）。人工檢視步驟 1 與 6 均顯示完整網址 `https://mazucheckinapp-afk.github.io/mazu-checkin/`；既有 iOS Smart Install 引導與 Service Worker WebP 預快取不變。
- 護照：使用者提供的 `媽祖智慧打卡巡禮護照.png` SHA 與前一候選來源相同，現有 `passport-cover-mazu-q.webp` 已是對應 1920×819 無損結果（2,135,204 bytes、SHA-256 `0ECD969435E4B9CC8B8D2937177BB752BE171F7076058B8783E66323C4D3DCC1`）。人工檢視確認「媽祖智慧打卡」、「MAZU SMART CHECK-IN」及左側招牌祥雲，未見「鎮瀾宮」文字；無內容差異，未重複寫入資產。`passport-cover.png` 沒有實際引用，未變更。
- 稽核：完整資產盤點與待確認項目見 `V1.5.6_BRAND_ASSETS_FINAL_AUDIT.md`。`logo.jpg` 含「大甲媽祖／朝聖集點APP」、`hero-mobile.png` 含「DAJIA MAZU PILGRIMAGE」、`flag.jpg` 可能含宮廟官方識別；均未擅自修改，列為教師確認與權利查核 PENDING。
- 驗收：靜態品牌／引用／預快取檢查、Chrome 五種寬度、iOS UA 引導、護照手機與桌面等比顯示、離線重載、既有資料保存、35 枚印章 SHA 與第36隔離均須隨本次候選回歸；真實手機、LINE、已安裝 PWA 均維持 NOT RUN。

### V1.5.6 非官方服務聲明最終修改（本機，未發布）

- 授權與基準：以凍結候選 `f32faad8ed32afe1118d835f5f95483249b3d4fa` 為父提交建立後續本機候選；正式站維持 V1.5.5／`mazu-checkin-v37`，未 push、merge 或部署。
- 候選識別：`1.5.6-brand.6`／`mazu-checkin-v44-brand-disclaimer-local`。僅修改共用頁尾、既有「關於本系統」內容、版本／快取及對應候選測試期望。
- 五頁共用頁尾：既有唯一 `.foot` 位於所有主面板後、固定底部導覽列前，更新為「媽祖智慧打卡｜學生專題製作，非廟方官方服務」，故宮廟探索、巡禮助手、打卡紀錄、我的印章與安裝說明均共用同一聲明，未新增元件或改首頁主視覺。
- 關於本系統：既有 `update-manager.js` 會覆寫 `pilgrimage.js` 的 about 內容，故同步更新兩個既有文字來源；實際對話框輸出指定完整文字「《媽祖智慧打卡》是學生專題，參考大甲媽祖遶境行程規劃平日文化巡禮，並非鎮瀾宮或其他宮廟推出的官方服務。」。
- 旗幟決議：教師確認 `flag.jpg` 為 AI 繪製素材並保留；檔案 blob、替代文字「大甲媽祖旗」、首頁使用位置及 Service Worker 預快取均未改。旗幟 blob 與 `f32faad` 比對相同。
- 驗收 PASS：Chrome 320／360／375／390／430px 的五頁共用頁尾可見、無水平溢出且未落在底部導覽下；關於本系統對話框含精確指定文字；JS／JSON、離線重載與既有資料保存、35 印章 SHA 及第36隔離回歸均 PASS。截圖：`C:\Users\MiracleMind_Admin\.codex\test36-runner\v156-disclaimer-explore.png`、`v156-disclaimer-assistant.png`、`v156-disclaimer-records.png`、`v156-disclaimer-stamps.png`、`v156-disclaimer-guide.png`、`v156-disclaimer-about.png`。
- NOT RUN／PENDING：真實 iPhone Safari／standalone、Android、LINE 與已安裝 PWA 更新維持 NOT RUN；智慧財產權與商標查核維持 PENDING。

### V1.5.6 網頁分頁名稱與基礎 SEO（本機，未發布）

- 授權與基準：以 `b918fa6687c7647a8c0124e07861e3c2c110b713` 為父提交建立後續本機候選；正式站維持 V1.5.5／`mazu-checkin-v37`，未 push、merge、部署或提交至 Google。
- 候選識別：`1.5.6-brand.7`／`mazu-checkin-v45-seo-local`。Manifest `id`、`scope`、`start_url`、名稱「媽祖智慧打卡」、短名稱「媽祖打卡」與已核准 favicon 均未變。
- HTML head：`lang` 更新為 `zh-Hant-TW`；title、Open Graph title 更新為「媽祖智慧打卡｜宮廟文化巡禮」。description、Open Graph description 均為教師指定文字；canonical 與 `og:url` 均為 `https://mazucheckinapp-afk.github.io/mazu-checkin/`；`og:image` 指向已核准 `passport-cover-mazu-q.webp`。未發現 `document.title` 動態覆寫、重複 title／description／canonical／OG metadata 或既有 Google 驗證碼。
- 索引：新增 `docs/sitemap.xml`，只含唯一正式首頁 URL；未列第36測試、個人資料、照片、心得、安裝參數或測試網址。沒有既有 robots 設定；本次未建立位於 `/mazu-checkin/` 且無法代表網域根 robots 控制的 `robots.txt`。
- 驗收 PASS：靜態 metadata／XML、Chrome 分頁 title 與 favicon、五個導覽面板切換後 title、Service Worker 離線 reload、五頁共用聲明／關於本系統、既有資料、35 印章 SHA、第36隔離與已核准圖片 blob 保護。截圖：`C:\Users\MiracleMind_Admin\.codex\test36-runner\v156-seo-title-favicon.png`。真實搜尋引擎抓取、iPhone／Android／LINE／已安裝 PWA 維持 NOT RUN；Search Console 驗證與索引提交待正式發布授權。

### V1.5.6 正式發布與線上驗證

- 發布授權：教師已授權 V1.5.6 正式發布；發布時間 `2026-12-17 00:24:28 +08:00`。發布前正式／回滾基準為 V1.5.5／`mazu-checkin-v37` 的 `5a286118d1eb3ba61a10359c0055a2a73da95b1a`。
- 發行產品 commit：`c1459e95735b93d1bd12e77a8d746ce0e03f434a`（`Release v1.5.6 brand and SEO updates`）。由候選 `ef7a760fc8c8ecc72a330558ffdc08fe6a6b0728` 正式化版本／快取，並以 non-force fast-forward 推送至 `origin/main`／GitHub Pages `main:/docs`；禁止 force push。
- 正式識別：`1.5.6`／`mazu-checkin-v46`。Manifest identity（`id`、`scope`、`start_url`、名稱、短名稱）與 IndexedDB／既有資料結構均未改。
- 線上 PASS：正式網址 `https://mazucheckinapp-afk.github.io/mazu-checkin/` 已讀到 `version.json` 的 `1.5.6`／`mazu-checkin-v46`，`sw.js` 為 v46；標題、canonical、OG、sitemap、五頁共用聲明與關於本系統聲明正確。已確認新版 Q 版圖示、iOS 安裝 WebP（1024×1536）、護照封面、sitemap 與線上 Service Worker controller；隔離 Chromium 的正式站 offline reload 通過。
- 線上資產：42 項已核准 Logo／安裝／護照／35 枚印章資產逐一 SHA-256 與發行工作樹相符。分享圖卡、分享文字、證書與 QR 的本機隔離稽核使用正確中文品牌及正式完整 URL；第36分享仍只生成本機下載 PNG。
- NOT RUN／PENDING：真實 iPhone Safari／standalone、Android、LINE／Threads 實際分享、實體相機／相簿、軟體鍵盤、現地 GPS、搜尋引擎抓取／Search Console 及智慧財產權／商標查核仍為 NOT RUN 或 PENDING；不得以 Chromium 或 HTTP 驗證取代。
- 回滾：若有阻斷性問題，建立一般新 commit 將 `docs/` 回復至 `5a286118d1eb3ba61a10359c0055a2a73da95b1a` 的 V1.5.5／v37 內容，再以 non-force push 發布；不得清除使用者 IndexedDB 或網站資料。

### V1.5.7 使用說明定位文案與交接整合（發布前）

- 授權範圍：教師於 2026-12-17 授權原始 V1.5.6 主交接文件整合，以及「安裝說明 → 系統資訊與服務 → 使用說明」的「拍照打卡」段落文字修正；不得修改 GPS 演算法、品牌／圖像資產、35 枚紀念章、資料結構或第36測試資料隔離。
- 直接正式／回滾基準：V1.5.6／`mazu-checkin-v46`／產品 `c1459e95735b93d1bd12e77a8d746ce0e03f434a`、發布紀錄 `ce4c85d1c0789a31e8f780f16ca37f43f3a1f1e9`；歷史回滾基準維持 V1.5.5／`mazu-checkin-v37`／`5a286118d1eb3ba61a10359c0055a2a73da95b1a`。
- 文件整合：教師原始檔原樣保存為 `MAZU_CHECKIN_V1.5.6_MASTER_HANDOFF_2026-12-17.md`，SHA-256 `BD9307EE72098CC7F99A2D9B8B1FB62BF86556B8C0FFC8D68F3AEE9DB671DF48`；逐段核對表為 `V1.5.6_MASTER_HANDOFF_CROSSCHECK.md`。`MASTER_HANDOFF.md` 的 RELEASE-01B／01C 歷史原文保留，另加 V1.5.6 現行索引。
- 文案與行為核對：新文案的 50 公尺、30 秒有效定位、水平精度 30 公尺、第一張照片必填、第二張與心得選填（最多 1,000 字）與 `gps-state-machine.js`／`pilgrimage.js` 實作一致。首頁簡短摘要和第36測試對話框不是同一段使用說明，為避免未授權文案重寫而保留。
- 候選正式識別：`1.5.7`／`mazu-checkin-v47`；新版 cache 名稱使既有 PWA 在更新後取得新的 `index.html`／`pilgrimage.js`，不清除 IndexedDB。
- 未驗證狀態不變：真實 iPhone／Android／LINE、實體相機、現地 GPS 與背景／鎖屏定位為 **NOT RUN**；Google Search Console、商標與逐案智慧財產權查核為 **PENDING**。

### V1.5.7 正式發布與線上驗證

- 發布時間：`2026-12-17 06:08:57 +08:00`；非強制 fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`，正式網址為 https://mazucheckinapp-afk.github.io/mazu-checkin/。
- 正式產品 commit：`226ac3fa75f9fb9d2ee43cebc296e6b79b35c223`（`Release v1.5.7 check-in guide clarification`）；文件整合 commit：`e559b7e892a0298c7042f95be57e0480abc06b57`。正式版本／快取：`V1.5.7`／`mazu-checkin-v47`。
- 線上 PASS：公開 `version.json` 回應 `1.5.7`／`mazu-checkin-v47`；`sw.js` 回應 `mazu-checkin-v47`；公開 `pilgrimage.js` 的「拍照打卡」兩段教師指定文字逐字存在；首頁標題與五頁共用非官方聲明存在。Manifest、iPhone 安裝 WebP、護照封面 WebP、favicon、大甲祈福紀念章及 sitemap 均 HTTP 200。
- 本機 PASS：全 JavaScript 語法檢查、V1.5.7 文案／Manifest／快取／35 枚紀念章雜湊檢查、320／360／375／390／430px 使用說明無水平溢出、正式與第36測試點照片／心得與資料隔離、隔離 Chromium Service Worker 離線重載與既有打卡資料保存。
- 未變更：GPS 定位／距離規則、拍照及相簿流程、IndexedDB 結構、品牌與圖片資產、35 枚紀念章、分享與 SEO、Flutter 與第36測試隔離。真實手機／LINE、已安裝 PWA 升級、實體相機、現地 GPS、背景／鎖屏行為為 **NOT RUN**；Google Search Console、商標／智慧財產權查核為 **PENDING**。
- 回滾：直接回到 V1.5.6 時，建立一般新 commit 將 `docs/` 還原為 `c1459e95735b93d1bd12e77a8d746ce0e03f434a` 並使用全新的 Service Worker cache 名稱發布；歷史回滾基準維持 V1.5.5／v37／`5a286118d1eb3ba61a10359c0055a2a73da95b1a`。不得 force push 或清除使用者資料。

### V1.5.8 外部品牌圖示優化（本機候選，未發布）

- 教師與學生共同提出桌面圖示白色留白的視覺改善，授權僅限外部安裝、桌面與分頁圖示；App 內頁首圓形 Logo、正式名稱、護照封面、紀念章、分享預覽、GPS、打卡與既有資料均不得修改。
- 基準／回滾：V1.5.7／`mazu-checkin-v47`／產品 `226ac3fa75f9fb9d2ee43cebc296e6b79b35c223`。候選 branch／worktree：`codex/v1-5-8-external-icon`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v158-external-icon\mazu-checkin`。
- 教師來源 `D:\文件\S__57892869.jpg` 已原樣保存在 `docs/icons/mazu-external-brand-source.jpg`；SHA-256 `4E006C7A8A4FFCAB60118C9ECFDFC6BB7529AD86F596ED1D571518AA6528C5A8`。僅等比例縮放，人物、色彩與背景不重繪、不裁切、不加白框。
- 候選版本／快取：`1.5.8`／`mazu-checkin-v48`。Manifest 一般圖示改為獨立 `mazu-external-*`，使 `mazu-q-192.png` 頁首 Logo 維持不變；maskable、Apple Touch、favicon 與相容 `icon-*` 同步更新，並列入 Service Worker 預快取。
- 完整引用／尺寸／平台與未實測項目見 `V1.5.8_EXTERNAL_ICON_AUDIT.md`。真實 iPhone（新安裝／既有安裝）、Android／Windows PWA 與 LINE 為 **NOT RUN**；教師視覺確認與正式發布授權為 **PENDING**。

### V1.5.8 正式發布與線上驗證

- 發布時間：`2026-12-17 20:51:34 +08:00`。產品 commit：`fd81bf67067a76849772539cab7678a788d1b388`（`Candidate V1.5.8 external app icons`）；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 正式識別：`V1.5.8`／`mazu-checkin-v48`。公開 `version.json` 與 `sw.js` 已讀回相同版本／快取；Manifest 的 `id`、`scope`、`start_url`、正式名稱與桌面短名稱皆維持不變。
- 線上 PASS：Manifest 已引用 `mazu-external-192/512.png` 與 `mazu-maskable-192/512.png`；Apple Touch Icon、ICO、16／32／48 favicon 與上述四個 Manifest 圖示均 HTTP 200 且 SHA-256 逐檔與正式 commit 一致。首頁仍引用既有 `mazu-q-192.png` 頁首 Logo；Service Worker 預快取更新為 v48。
- 本機 PASS：JavaScript 語法、圖示尺寸／格式、非白色四角、Manifest identity、35 枚紀念章雜湊、320～430px 正式／第36拍照打卡畫面、隔離 Chromium 離線重載與資料隔離回歸均通過。
- 未驗證狀態：真實 iPhone 新安裝／既有已安裝 PWA 的圖示快取、Android／Windows 已安裝 PWA、LINE 內建瀏覽器仍為 **NOT RUN**；智慧財產權及商標逐案查核維持 **PENDING**。
- 回滾：如需回復，建立一般新 commit 將 `docs/` 回復至 V1.5.7 產品 `226ac3fa75f9fb9d2ee43cebc296e6b79b35c223` 並使用新的 Service Worker cache 名稱發布；不得 force push 或清除 IndexedDB／使用者紀錄。

### V1.5.9 智慧問卷邀請機制（本機候選，未發布）

- 授權範圍：教師於 2026-12-18 授權研究期間的一次性智慧問卷邀請、集中模式開關、候選提交、測試與交接；尚未授權 push、merge 或 GitHub Pages 部署。
- 正式基準／直接回滾：V1.5.8／`mazu-checkin-v48`／產品 `fd81bf67067a76849772539cab7678a788d1b388`、發布紀錄 `9fbb62223aafb9b89cf7c4fbbdd50965e3f99742`。候選 branch／worktree：`codex/v1-5-9-research-survey`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v159-research-survey\mazu-checkin`。
- 候選版號／快取：`1.5.9`／`mazu-checkin-v49`（現有快取識別無衝突）。`research-survey.js` 使用現有 Google 表單 `https://forms.gle/U2iLqfakTnW4B3Pb6`，供自動邀請與安裝說明手動入口共同讀取。
- 觸發：僅在正式、全新、GPS 驗證打卡的照片與紀念章成功儲存後，紀念章儀式關閉時顯示一次；取消、失敗、修改既有打卡、第36測試點、重複點擊與非同步 callback 都不會觸發。
- 一次性／隱私：本機 `localStorage` 鍵不綁版本、不含個資且失敗時不顯示。清除網站資料、換裝置或不同瀏覽器可能重新建立一次狀態。僅使用者主動點選才開啟外部表單，不自動傳送任何本機資料。
- 模式開關：`RESEARCH_SURVEY_ENABLED = true`。未來教師確認研究結束時設為 false，即同時停用自動與手動入口，不影響資料或其他功能。
- 詳細設計、測試、未執行項目與回滾方案：`V1.5.9_RESEARCH_SURVEY_AUDIT.md`。真實手機／LINE／已安裝 PWA 為 **NOT RUN**；Google 表單接收端與智慧財產權／商標查核為 **PENDING**。
- 發布前補驗收：V1.5.8 既有資料環境的下一筆正式新打卡可取得一次邀請；問卷鍵不綁版本且重載後保留。既有 Google 表單公開入口 HTTP 200／Google Forms 頁面識別為 **PASS**，但實際接收端未提交驗證，維持 **PENDING**。

### V1.5.9 正式發布與線上驗證

- 發布時間：`2026-12-18 06:13:28 +08:00`。候選功能 commit：`5715687b8fd92163e05684cf5b47b7d5f0eee46a`；正式產品 commit：`51546afc4461f494938d3ca946e9a1f2f4820468`（補充既有資料與公開表單驗收）。以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 維持 `main:/docs`。
- 正式識別：`V1.5.9`／`mazu-checkin-v49`。線上 PASS：公開 `version.json`、`sw.js`、`research-survey.js`、`pilgrimage.js` 與 `index.html` 均為預期版本、快取、研究開關、既有 Google Forms URL、成功後排程與載入順序。
- 功能 PASS：正式新打卡成功保存後的單次邀請、V1.5.8 既有資料下一筆新正式打卡、取消／失敗／修改舊資料／第36測試點抑制、稍後／前往／重載不重複、模式關閉、320～430px 問卷彈窗、既有離線重載與資料隔離回歸。App 不會自動送出 GPS、照片、心得或打卡資料。
- NOT RUN：真實 iPhone、Android、LINE、已安裝 PWA 的升級與圖示／彈窗行為。PENDING：Google Forms 實際提交接收端、智慧財產權與商標逐案查核。
- 回滾：如需回復，建立一般新 commit 將 `docs/` 回復至 V1.5.8 產品 `fd81bf67067a76849772539cab7678a788d1b388`，並以新的 Service Worker cache 名稱發布；不得 force push、清除 IndexedDB 或使用者資料。

### V1.5.10 紀念章導覽圖示優化（發布前）

- 授權：教師於 2026-12-18 指定以朱紅色宮廟巡禮印章 SVG 替換底部「我的紀念章」燈籠，並授權通過驗收後正式發布；禁止改動其餘導覽圖示、GPS、資料庫、問卷、品牌與任何保護資產。
- 基準／直接回滾：V1.5.9／`mazu-checkin-v49`／產品 `51546afc4461f494938d3ca946e9a1f2f4820468`、發布紀錄 `d1474dd126291023046337c5e82c7cfdfbf7c9e3`。候選 worktree：`codex/v1-5-10-memorial-nav-icon`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v1510-memorial-nav-icon\mazu-checkin`。
- SVG：教師原檔由 `D:\下載\nav-memorial-stamp.svg` 原樣複製至 `docs/assets/nav-memorial-stamp.svg`；SHA-256 `82B099434AA059E476E7FA31339EFD9B90B01FDC51FD44C07A2A9DDBFE743365`。預快取、候選版本／快取為 `1.5.10`／`mazu-checkin-v50`。
- 詳細資產、無障礙、測試與回滾：`V1.5.10_MEMORIAL_NAV_ICON_AUDIT.md`。真實裝置／LINE／已安裝 PWA 維持 **NOT RUN**；Google Forms 接收端、智慧財產權與商標維持 **PENDING**。

### V1.5.10 正式發布與線上驗證

- 發布時間：`2026-12-18 06:46:05 +08:00`。正式產品 commit：`f46a92ffbb9bbb8bbdd8b1f27e8601386a260ac3`；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 正式識別：`V1.5.10`／`mazu-checkin-v50`。公開版本檔、Service Worker、導覽替換程式與 SVG 均已讀回；公開 SVG SHA-256 與教師原檔／正式 commit 均為 `82B099434AA059E476E7FA31339EFD9B90B01FDC51FD44C07A2A9DDBFE743365`。
- PASS：SVG XML、320～430px、桌面、選取／未選取、五個導覽頁面、無水平溢出、離線重載、35 枚紀念章完整性、V1.5.9 問卷、既有資料保存與正式／第36隔離。其他四個導覽圖示及保護資產均未改。
- NOT RUN：真實 iPhone、Android、LINE、已安裝 PWA。PENDING：Google Forms 接收端、智慧財產權與商標查核。
- 回滾：建立一般新 commit 將 `docs/` 回復至 V1.5.9 `51546afc4461f494938d3ca946e9a1f2f4820468`，再以全新 Service Worker cache 發布；禁止 force push 或清除資料。

### V1.5.11 導覽圖示與文字對齊（發布前）

- 授權：教師於 2026-12-18 直接授權 V1.5.11 修改、驗收及正式發布；只修正底部導覽的共用排版與紀念章 SVG 顯示大小，禁止修改功能、資料、其餘圖示內容及保護資產。
- 基準／直接回滾：V1.5.10／`mazu-checkin-v50`／產品 `f46a92ffbb9bbb8bbdd8b1f27e8601386a260ac3`、發布紀錄 `2c58bb4b3ec5443fcd70492de345b690a39349a2`。候選：`codex/v1-5-11-nav-alignment`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v1511-nav-alignment\mazu-checkin`。
- 排版：五個按鈕改為相同的 24px 圖示列、16px 文字列、3px 間距與固定文字行高；紀念章 SVG 由 32px 降至 24px，原始檔與 SHA-256 `82B099434AA059E476E7FA31339EFD9B90B01FDC51FD44C07A2A9DDBFE743365` 不變。
- 候選識別：`1.5.11`／`mazu-checkin-v51`。完整量測、截圖、驗收與回滾：`V1.5.11_NAV_ALIGNMENT_AUDIT.md`。真實手機／LINE／已安裝 PWA 與 WebKit 為 **NOT RUN**；Google Forms 接收端、智慧財產權及商標為 **PENDING**。

### V1.5.11 正式發布與線上驗證

- 發布時間：`2026-12-18 06:56:49 +08:00`。正式產品 commit：`ad01a240ccd3882c77fc2cb24dff077c9fb1f89c`；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 正式識別：`V1.5.11`／`mazu-checkin-v51`。公開 `version.json`、`sw.js`、`index.html`、`pilgrimage.js` 與 SVG 均讀回為預期版本、快取、共用 24px／16px 導覽排版與 24px SVG 顯示設定。
- PASS：320／375／390／414／430px Chromium、桌面 Chromium、五項導覽列 0px 圖示／文字列差異、離線預快取、35 枚紀念章完整性、既有資料保存、V1.5.9 問卷及正式／第36隔離回歸。原始 SVG 設計與 Git 內容物件均維持 V1.5.10。
- NOT RUN：真實 iPhone、Android、LINE、已安裝 PWA 及 WebKit。PENDING：Google Forms 接收端、智慧財產權與商標查核。
- 回滾：建立一般新 commit 將 `docs/` 回復至 V1.5.10 產品 `f46a92ffbb9bbb8bbdd8b1f27e8601386a260ac3`，並以新的 Service Worker cache 名稱發布；不得 force push 或清除使用者資料。

### V1.5.12 使用者研究問卷整合（發布前）

- 授權：教師於 2026-12-18 授權整合已公開的 Google Forms B 卷、完成驗收與正式發布；A 卷只供 LINE、Threads 等外部招募，禁止加入正式 App。
- 基準／直接回滾：V1.5.11／`mazu-checkin-v51`／產品 `ad01a240ccd3882c77fc2cb24dff077c9fb1f89c`。開發基線為發布紀錄 `d06073af4c0e69c88f44cde5907d0ba058236437`，候選 worktree：`codex/v1-5-12-research-survey`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v1512-research-survey\mazu-checkin`。
- 問卷：唯一 App 設定 `docs/research-survey.js` 改為 B 卷 `https://docs.google.com/forms/d/e/1FAIpQLSeLWbQX-FvbgSOYj74VCg-jZN4J3eptw-bqHlBYD7pct2WHeA/viewform?usp=header`；手動入口與一次性邀請共用。入口統一為「使用體驗問卷」，不建立配對碼、帳號或追蹤，不自動送出任何本機資料。
- 候選識別：`1.5.12`／`mazu-checkin-v52`。詳細盤點、隱私、測試與回滾：`V1.5.12_RESEARCH_SURVEY_AUDIT.md`。真實裝置／LINE／已安裝 PWA 為 **NOT RUN**；Google Forms 實際提交接收端、智慧財產權與商標為 **PENDING**。

### V1.5.12 正式發布與線上驗證

- 發布時間：`2026-12-18 13:01:55 +08:00`。正式產品 commit：`0974db846450cb2011918880d876e4288175fb28`；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 正式識別：`V1.5.12`／`mazu-checkin-v52`。線上 PASS：公開 `version.json`、`sw.js`、`research-survey.js` 與 `pilgrimage.js` 已讀回正確版本、快取、B 卷 URL、手動入口標題、舊短網址移除與問卷程式預快取。
- PASS：B 卷公開讀取、手動／自動入口共用、一次性觸發與停用模式、五頁導覽、320～430px 與桌面 Chromium、離線重載、35 枚紀念章完整性、既有資料與正式／第36隔離回歸；未提交任何表單資料。
- NOT RUN：真實 iPhone、Android、LINE、已安裝 PWA。PENDING：Google Forms 實際提交接收端、智慧財產權與商標查核。
- 回滾：建立一般新 commit 回復至 V1.5.11 產品 `ad01a240ccd3882c77fc2cb24dff077c9fb1f89c` 的問卷設定，再以新的 Service Worker cache key 發布；不得 force push 或清除使用者資料。

### V1.5.13 網站累積造訪統計（發布前）

- 授權：教師於 2026-12-18 授權以 GoatCounter 整合正式網站累積造訪統計、完成測試與正式發布；不得加入其他統計後端、金鑰或資料庫。
- 基準／直接回滾：V1.5.12／`mazu-checkin-v52`／產品 `0974db846450cb2011918880d876e4288175fb28`；開發基線為 `origin/main` 發布紀錄 `e6c6b0d2d29a6f716dc713eb75ce87ca4779f69c`。候選 worktree：`codex/v1-5-13-goatcounter`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v1513-goatcounter\mazu-checkin`。
- 統計：僅正式 GitHub Pages 網域載入官方 `https://gc.zgo.at/count.js`，端點為 `https://mazu-checkin.goatcounter.com/count`；單一頁面載入只計數一次，五項面板切換不送事件。公開 `TOTAL.json` 僅在 `count` 為大於零的有效整數時顯示；失敗、離線、無效或零一律隱藏。
- 候選識別：`1.5.13`／`mazu-checkin-v53`。詳細隱私、測試與回滾：`V1.5.13_GOATCOUNTER_AUDIT.md`。真實裝置／LINE／已安裝 PWA 為 **NOT RUN**；目前正式 JSON 為零，線上正數顯示為 **PENDING**。

### V1.5.13 正式發布與線上驗證

- 發布時間：`2026-12-19 06:17:54 +08:00`。正式產品 commit：`b59baf5d19e5953d54f0074eedd7dc30470fe21e`；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 正式識別：`V1.5.13`／`mazu-checkin-v53`。線上 PASS：公開 `version.json`、`sw.js`、`goatcounter.js` 與隱私政策已讀回預期版本、快取、官方程式 URL、計數端點、TOTAL JSON URL 與預快取設定。
- PASS：正數模擬千分位顯示、零／無效／離線隱藏、localhost／自動化不送統計、面板切換不送事件、320～430px 與桌面 Chromium、離線重載、35 枚紀念章完整性、既有資料、問卷與正式／第36隔離回歸。未瀏覽正式 App 頁面或手動送出統計事件。
- PENDING：公開 `TOTAL.json` 現為 `count: "0"`，正式統計行會依規格隱藏；待真實累積數大於零後驗證線上顯示。NOT RUN：真實 iPhone、Android、LINE、已安裝 PWA。Google Forms 接收端、GoatCounter 後台報表、智慧財產權與商標為 **PENDING**。
- 回滾：建立一般新 commit 回復至 V1.5.12 產品 `0974db846450cb2011918880d876e4288175fb28`，再以新的 Service Worker cache key 發布；不得 force push 或清除使用者資料。

### Google Search Console 網站所有權驗證（發布前）

- 授權：教師於 2026-12-19 授權在正式首頁 `<head>` 新增指定 Google Search Console 驗證 meta，不修改任何 App 功能、GoatCounter、版本、cache、SEO 既有欄位或 sitemap 內容。
- 基準／直接回滾：V1.5.13／`mazu-checkin-v53`／產品 `b59baf5d19e5953d54f0074eedd7dc30470fe21e`、發布紀錄 `ab889b7e590527acc1e01c54f55b68ef83daa43e`。候選 worktree：`codex/search-console-verification`／`C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-search-console-verification\mazu-checkin`。
- 變更：僅加入 `<meta name="google-site-verification" content="wLQnbGi0252et4Q2FGCubos4FZW1tLeOlk8eGrW8YYI">`；既有 canonical、description、Open Graph 與其他 head 欄位完整保留。正式 `sitemap.xml` 發布前讀取為 HTTP 200 且 XML 正確。

### Google Search Console 網站所有權驗證｜正式發布與線上驗證

- 發布時間：`2026-12-19 06:35:00 +08:00`。正式產品 commit：`dd0477e401120da6b629c93e0a9aeffabb8dc4b6`；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 線上 PASS：正式首頁 HTTP 200，`<head>` 內精確存在一個指定 `google-site-verification` meta；既有 canonical 與 Open Graph title 同時存在。`sitemap.xml` HTTP 200、XML 根節點與唯一正式 URL 正確，內容未改。
- 正式識別維持 `V1.5.13`／`mazu-checkin-v53`，GoatCounter 與其他 App 功能、PWA cache、SEO 與 sitemap 未修改。Google Search Console 後台實際點選驗證／索引提交仍待教師操作，為 **NOT RUN**。
- 回滾：建立一般新 commit 移除該 meta，維持 V1.5.13／v53；不得 force push 或清除使用者資料。

### V1.5.14 Google Sheets／Apps Script 造訪統計（發布前）

- 授權與基準：以最新 `origin/main` `48da093cff825e366a887c3c388db00864aeff4e`（V1.5.13／`mazu-checkin-v53`，含 Search Console meta）建立隔離 `codex/v1-5-14-sheets-counter`；原 `D:\mazu-checkin` 的未提交內容完全未觸碰。
- 變更：移除 GoatCounter 前端程式與引用，新增 `visitor-counter.js`。正式網站只以 Apps Script 的 GET `action=read`／form-urlencoded POST `action=inc&rid=...` 取得伺服器確認的數字；rid 為本機保存 8 小時的隨機 `v_`＋32 小寫十六進位字元。面板切換不會計數；localhost、測試、自動化不執行。
- 顯示與隱私：統計行置於共用「媽祖智慧打卡｜學生專題製作，非廟方官方服務」正上方，正數才顯示；零、無效、失敗或離線完全隱藏。隱私權政策改為 Sheets／Apps Script 與隨機 rid 說明，未傳送 App 內容。
- 候選識別：`1.5.14`／`mazu-checkin-v54`；Service Worker 預快取新程式。完整稽核為 `V1.5.14_SHEETS_COUNTER_AUDIT.md`。
- 本機 PASS：mock 跨網域 POST、並行、重複 rid、零／無效／離線隱藏、五種手機寬度／桌面、35 枚紀念章、問卷、既有資料與第36隔離回歸。正式 Apps Script 的無效 rid POST 回讀為 `INVALID_RID`，前後 count 均為 0，證明可讀回跨網域回應且未污染資料。
- NOT RUN／PENDING：不以有效 rid 人為增加正式統計；正式正數顯示待自然有效造訪後確認。真實 iPhone、Android、LINE、已安裝 PWA 為 **NOT RUN**；Google Forms 接收端、智慧財產權與商標維持 **PENDING**。

### V1.5.14 正式發布與線上驗證

- 發布時間：`2026-12-19 11:20:02 +08:00`。正式產品 commit：`5e54df1ccdaee4615a2bae7d22ff71db8e3e311d`；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源保持 `main:/docs`。
- 正式識別：`V1.5.14`／`mazu-checkin-v54`。公開 `version.json`、`sw.js`、`visitor-counter.js`、首頁與 sitemap 已讀回；Service Worker 預快取 visitor-counter，首頁不再載入 GoatCounter，Search Console meta 仍在 `<head>`。
- 線上靜態驗證 PASS：`visitor-counter.js` 公開 SHA-256 為 `DFA3D9008D3709E5616435A0E277670EFE480E4B2BE502A12E44383B50613F09`，與產品 commit 內容一致；避免開啟正式 App 互動頁面，未新增有效統計。
- PENDING／NOT RUN：正式 API 當次 read 仍為 0，待自然造訪後再驗證正數畫面；有效 rid 正式寫入未做（避免污染）；真實 iPhone、Android、LINE、已安裝 PWA 為 **NOT RUN**。Google Forms 接收端、智慧財產權與商標維持 **PENDING**。
- 回滾：以一般新 commit 回復至 V1.5.13 產品 `b59baf5d19e5953d54f0074eedd7dc30470fe21e` 的統計實作，保留 Search Console meta，並使用新的 Service Worker cache 發行；不得 force push 或清除使用者資料。

### V1.5.15 智慧按需統計同步（發布前）

- 授權與基準：以 `origin/main` `3cc5cce229e39e8d242ea074dfb50d3e866fa50e` 的 V1.5.14／v54 建立隔離 `codex/v1-5-15-viewport-counter`，原 `D:\mazu-checkin` 未提交內容未觸碰。
- 修改：保留原 App 載入單次 POST、rid 與後端契約；統計 GET 改為 IntersectionObserver sentinel 可視後按需讀取。前景、安裝說明 active、可視、網路、180 秒冷卻、無 in-flight GET 缺一不可。面板、visibilitychange、pageshow、online 只呼叫同一 GET 協調器，絕不增加 POST。
- 快取：候選識別 `1.5.15`／`mazu-checkin-v55`；動態 API 維持 network-only `no-store` 且不進入預快取，Service Worker 預快取統計模組。
- 本機 PASS：受控時間 mock 覆蓋首次不可見、首次可視、179／180 秒、持續可視、背景／前景、BFCache pageshow、online、並發 single-flight、零／錯誤、320～430px／桌面；35 枚紀念章、問卷、既有資料、離線及第36隔離回歸通過。詳見 `V1.5.15_VIEWPORT_COUNTER_AUDIT.md`。
- NOT RUN／PENDING：真實裝置生命週期與正式正數顯示仍待驗證；不得以有效 rid 人為增加正式統計。Google Forms 接收端、智慧財產權及商標維持 **PENDING**。

### V1.5.15 正式發布與線上驗證

- 發布時間：`2026-12-19 11:49:19 +08:00`。正式產品 commit：`24e5cc957ec7c8bd71f4e950a767e200ed539012`；以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 來源維持 `main:/docs`。
- 正式識別：`V1.5.15`／`mazu-checkin-v55`。公開 `version.json`、`sw.js`、`visitor-counter.js`、首頁與 sitemap 均已讀回；v55 預快取統計模組但未快取 Apps Script API。
- 線上 PASS：統計模組含 IntersectionObserver、`VISITOR_STATS_COOLDOWN_MS = 180000`，沒有 `setInterval`；Search Console meta 仍存在。公開統計模組 SHA-256：`24E4FD61B8A650E28973906AAD4364DC3538F2AC45BB1A37473FB7012E053DF9`。線上驗證沒有開啟 App 互動頁面，未新增有效 POST。
- PENDING／NOT RUN：正式正數顯示、有效 rid 正式寫入及真實 iPhone／Android／LINE／已安裝 PWA 生命週期仍未執行。Google Forms 接收端、智慧財產權與商標維持 **PENDING**。
- 回滾：以一般新 commit 回復至 V1.5.14 產品 `5e54df1ccdaee4615a2bae7d22ff71db8e3e311d` 的統計模組，保留 Search Console meta，並採用新的 Service Worker cache key；不得 force push 或清除 Google Sheets／使用者資料。

### V1.5.16 Smart Install 3.0（本機候選，未發布）

- 授權範圍：以隔離 worktree 復用 V1.5.5 Smart Install 核心、最小範圍修改、測試與候選 commit；不得 push、部署或修改正式 main。正式基準為 V1.5.15／`mazu-checkin-v55`／產品 `24e5cc957ec7c8bd71f4e950a767e200ed539012`、發布紀錄 `bfd5962d67e7315c593199900f5db73667f99835`。原 `D:\mazu-checkin` 的未提交內容未觸碰。
- 候選識別：`1.5.16`／`mazu-checkin-v56`。保留歷史 `1fe4c9d5a14677033f09b1350014d179cdb461b9` 的 beforeinstallprompt、deferredPrompt、prompt()、userChoice、appinstalled 與 standalone 核心；有效事件一律優先直接安裝，晚到事件同步首頁、安裝說明與已開啟視窗。
- 未取得事件時：Chrome 保留手動安裝；非 Chrome Android 顯示「享受完整的 App 體驗」通用 Chrome 引導，含明確使用者點擊的 Chrome Intent、下載、複製網址及繼續網頁版備援。無法可靠判斷 Chrome 是否已安裝或跳轉成功。iPhone 安裝流程、Manifest identity、統計、GPS、問卷、35 枚紀念章及第36隔離未變。
- 本機 PASS：模擬事件晚到、單次 prompt、Samsung 備援、關閉與 iPhone 原流程；V1.5.15 統計、V1.5.5 五種窄寬度／離線／正式與第36隔離、JS／JSON／Manifest 身分、印章清單與 diff 檢查。真實 Android Chrome、Samsung Internet、Google 搜尋 App、其他瀏覽器、LINE／Facebook／Instagram、iPhone Safari、已安裝 PWA 更新均為 **NOT RUN**。完整結果：`V1.5.16_SMART_INSTALL3_AUDIT.md`。
- 下一步：僅由老師以候選進行 Android 真機矩陣驗收後，另行決定正式發布；直接回滾基準為 V1.5.15／v55／`24e5cc957ec7c8bd71f4e950a767e200ed539012`，未來回退採一般新 commit 與新 cache 名稱。

### V1.5.16 Smart Install 3.0 正式發布與線上驗證

- 發布產品 commit：`7aee5ef1de99e7ee641a9c2781aae9370070ae5c`，由 V1.5.15 發布紀錄 `bfd5962d67e7315c593199900f5db73667f99835` 以 non-force fast-forward 推送至 `origin/main`；GitHub Pages 來源維持 `main:/docs`。
- 正式識別：`V1.5.16`／`mazu-checkin-v56`。線上讀回 PASS：`version.json`、`sw.js`、首頁 Smart Install 引用、`smart-install.js` 的完整正式網址／Chrome package／fallback，以及 Manifest 的 id、scope、start_url、short_name 均正確。
- 本機發布前 PASS：V1.5.16 模擬 Smart Install、V1.5.15 統計回歸與 V1.5.5 正式／第36打卡、離線、五種窄寬與資料隔離回歸。未修改 GPS、紀念章、問卷、統計、品牌、SEO、iPhone 流程、Manifest identity 或 IndexedDB。
- 真實 V1.5.16 Android Chrome、Samsung Internet、Google 搜尋 App、LINE／社群內建瀏覽器、Chrome Intent 失敗備援、iPhone Safari 與既有已安裝 PWA 升級均為 **NOT RUN**；不得以 V1.5.15 單機結果取代。本機原工作區的 70 項既有未提交／未追蹤內容未寫入。
- 回滾：建立一般新 commit 回復 Smart Install 內容至 V1.5.15／v55／`24e5cc957ec7c8bd71f4e950a767e200ed539012` 並採用新的 Service Worker cache；不得 force push 或清除使用者資料。

### V1.6.0 智慧文化巡禮成就與社群分享（候選，未發布）

- 教師授權以隔離 worktree 建立 7／21／35 成就、正式三枚成就章、成就儀式與本機 Canvas 分享；不 push、不部署。基準重新 fetch 為 `origin/main` 發布紀錄 `e28487871a8e765469a516b6349106fc47bfaf57`，正式產品 `7aee5ef1de99e7ee641a9c2781aae9370070ae5c`（V1.5.16／`mazu-checkin-v56`）。原 `D:\mazu-checkin` 未提交／未追蹤內容未觸碰。
- 候選識別：`1.6.0-candidate`／`mazu-checkin-v57`。新增獨立引擎，以正式 ID、有效已儲存打卡和 Set 去重計算；第36測試點、無效或失敗寫入皆排除。核心固定 ID：01、16、28、32、33、34、35；詳見 `V1.6.0_ACHIEVEMENT_AUDIT.md`。
- 本機 PASS：引擎矩陣、JS syntax、JSON／diff、三章載入、320px layout、瀏覽器 console、v57 預快取。真實 iPhone／Android／LINE／Threads／Instagram／standalone、下載、Web Share、離線重載與已安裝 PWA 更新為 **NOT RUN**。未修改 IndexedDB schema、GPS、35站資料、測試點、Smart Install、問卷或統計。
- 發布須教師另行授權。回復：一般新 commit 回復至產品 `7aee5ef1de99e7ee641a9c2781aae9370070ae5c` 並使用全新 cache key；不得 force push 或清除使用者資料。

### V1.6.0 智慧文化巡禮成就與社群分享正式發布

- 發布產品 commit：`a0bc78b60dfff4e24e7fe32a00bab8d0a6d79431`，由 V1.5.16 正式發布紀錄 `e28487871a8e765469a516b6349106fc47bfaf57` 以 non-force fast-forward 推送至 `origin/main`；GitHub Pages 來源維持 `main:/docs`。
- 正式識別：V1.6.0／`mazu-checkin-v57`。公開正式無參數 URL 已驗證版本、v57、三個成就模組、三張正式 WebP、首頁引用、五項導覽保留、Smart Install、統計、問卷與 Manifest identity 均正確。
- 本機 PASS：舊有效打卡成就重算、35筆解鎖三項、PNG 圖卡、未解鎖無分享、第36排除、儀式與問卷順序、Smart Install、統計、問卷、正式／測試打卡、離線與 35 枚印章保護。所有驗收在隔離 localhost／資料環境，未寫入正式統計。
- NOT RUN：真實 iPhone／Android、LINE／Threads／Instagram、Web Share、下載、真機離線與既有已安裝 PWA 升級／資料保留。回滾至 V1.5.16 時，建立一般新 commit 回復 `7aee5ef1de99e7ee641a9c2781aae9370070ae5c` 的產品內容並使用全新 cache，禁止 force push 或清除資料。

### V1.6.2 雙平台手機安裝說明完善

- 基準：V1.6.1 發布紀錄 `5449f80dbb81581fbc20321aec214619ed266b75`；隔離 worktree `codex/v1-6-2-install-copy`。原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容未寫入。
- 修改：保留 iPhone Safari 說明與既有「查看安裝說明」入口；在 iPhone 與拍照打卡之間補足 Android Chrome 直接安裝、Chrome 選單與 LINE／不支援瀏覽器引導。文字在 Smart Install 建立入口後於同一張說明卡中重排，不變更任何 Smart Install 判斷或事件。
- 正式識別：V1.6.2／`mazu-checkin-v59`。本機 PASS：桌面、320／360／375／390／430px、離線、正式／第36隔離、統計、問卷、成就與 Smart Install 模擬回歸。真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**。
- 回滾：一般新 commit 回復 V1.6.1 產品內容並使用新的 cache key；不得 force push 或清除使用者資料。

### V1.6.3 Google 搜尋品牌識別與 SEO 優化

- 基準：V1.6.2 產品 `6390a677c52a43770f9b0663d82e7292e0722e83`、發布紀錄 `2664450b67bc078fb0793006dbcfbbc29c11807a`；隔離 worktree `codex/v1-6-3-seo`。原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容未寫入。
- 修改：首頁 title、description、Open Graph title／site name／description／locale 更新為「媽祖智慧打卡｜朝聖之路」；canonical、Google Search Console verification、OG image 與 PWA Manifest identity 保留。新增既有 192×192 品牌 PNG 的 favicon link，不重製圖示。
- 根網域稽核：`https://mazucheckinapp-afk.github.io/` 與其 `/favicon.ico`、`/robots.txt` 目前皆為 HTTP 404；專案子路徑首頁與 sitemap 為 HTTP 200。Google 規範不支援以子目錄指定獨立站名／favicon，根網域品牌入口需另案授權建立，未在本次新增 Repository 或變更網址。
- 正式識別：V1.6.3／`mazu-checkin-v60`。本機 PASS：SEO metadata、favicon 192px、canonical／sitemap／驗證標記、Manifest identity、桌面／窄寬與既有功能回歸。Google 實際搜尋結果重新處理、真實 iPhone／Android／LINE／已安裝 PWA 為 **NOT RUN**；智慧財產權與商標維持 **PENDING**。
- 回滾：一般新 commit 回復 V1.6.2 產品內容並使用新的 cache key；不得 force push 或清除使用者資料。

### V1.6.3 正式發布與線上驗證

- 正式產品 commit：`18fe56aad3183f0d6482d6b679db80c31ca2c97d`；發布紀錄 commit：`7801a106c65ac4a4f878b120a2cff5d2897b8f4d`。以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 保持 `main:/docs`。
- 線上 PASS：首頁、版本、v60 Service Worker、192px PNG favicon（`image/png`）、既有 OG WebP（`image/webp`）與 sitemap 全部 HTTP 200；title、description、canonical、OG title／site name／description／url／locale 及 Search Console verification 均精確讀回。
- PENDING／NOT RUN：Google 搜尋結果的站名與 favicon 更新由 Google 自動重新檢索決定；根網域入口未建立。真實裝置與社群分享預覽仍未實測。直接回滾為 V1.6.2／v59／`6390a677c52a43770f9b0663d82e7292e0722e83`，採一般新 commit 與新 cache。

### V1.6.4 媽祖金光祈福動畫（發布前）

- 授權範圍：教師指定首頁歡迎卡片右上燈籠改為第三版媽祖金光祈福動畫，包含必要素材、離線快取、版本與正式發布；未改 GPS、拍照打卡、成就、Smart Install、問卷、統計、IndexedDB、35站／第36隔離、SEO、Manifest 或既有品牌圖示。
- 基準：`origin/main` `da474db62b4541afd2772f2b3071ba8c78b183b3`（V1.6.3／v60），直接產品回滾為 `18fe56aad3183f0d6482d6b679db80c31ca2c97d`。隔離 worktree：`codex/v1-6-4-golden-blessing`；原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容未寫入。
- 原型及素材：確認 `D:\下載\mazu-golden-blessing-preview-v3.html` 後擷取其內嵌透明 PNG，轉為 lossless WebP `docs/images/mazu-blessing.webp`（1254×1254、855,384 bytes、SHA-256 `C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`）；不帶入原型示意 GPS、統計或控制。
- 候選識別：V1.6.4／`mazu-checkin-v61`。動畫為獨立 CSS 裝飾層，含 44 秒光束旋轉、5.6 秒呼吸與浮動、雙 3.8 秒光波；`prefers-reduced-motion`、Page Visibility、IntersectionObserver 與既有面板事件均可暫停。CSS、控制程式與 WebP 均列入 v61 預快取。
- 本機 PASS：JS／JSON／SW／whitespace、成就引擎回歸、320／360／375／390／430px 無水平溢出、桌面 Chromium、文字／GPS／操作不遮擋、面板切換暫停與回首頁恢復、35枚印章無變更。真實 iPhone／Android／LINE／已安裝 PWA 升級與真機離線為 **NOT RUN**。詳見 `V1.6.4_GOLDEN_BLESSING_AUDIT.md`。

### V1.6.4 媽祖金光祈福動畫｜正式發布與線上驗證

- 發布時間：`2026-12-20 16:52:00 +08:00`。正式產品 commit：`e82ed6493cb7f11aeb00968c5c76d3183c4e60ed`，由 V1.6.3 正式 `da474db62b4541afd2772f2b3071ba8c78b183b3` 以 non-force fast-forward 推送至 `origin/main`；GitHub Pages 來源維持 `main:/docs`。
- 正式識別：V1.6.4／`mazu-checkin-v61`。Pages workflow `50604171001` 已成功完成；公開 HTTP 讀回 `version.json`、`sw.js`、首頁控制程式引用、CSS、JS 與 WebP 均為 200。正式 WebP 為 `image/webp`、855,384 bytes，SHA-256 與產品內容一致：`C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`。
- 線上靜態 PASS：v61 預快取列出 CSS／JS／WebP，首頁引用控制程式；CSS 含 44 秒光束、5.6 秒呼吸／浮動與減少動態效果規則。未開啟正式 App 互動頁面，不會為驗收寫入使用者資料或人為增加造訪統計。
- NOT RUN：真實 iPhone／Android／LINE／已安裝 PWA 更新、真機 `prefers-reduced-motion`、真機背景／前景與離線重載。直接回滾基準：V1.6.3／v60／`18fe56aad3183f0d6482d6b679db80c31ca2c97d`；如需回退，建立一般新 commit 並採用新 cache，不得 force push 或清除本機資料。

### V1.6.1 智慧巡禮成就介面修正

- 基準：V1.6.0 正式產品 `a0bc78b60dfff4e24e7fe32a00bab8d0a6d79431`、發布紀錄 `4d5b13ca60032bddf32ecad2730c5cd5442a43c0`。隔離 worktree `codex/v1-6-1-achievement-ui`；原 `D:\mazu-checkin` 的既有未提交／未追蹤內容未寫入。
- 修改：以單一 `expanded` 狀態重新繪製成就卡，讓上下收合按鈕共用同一處理函式與 `aria-expanded`；收合後定位回主卡。公開巡禮說明刪除指定內部研究查核句。宮廟探索只在顯示層排除 `temple_14`、`temple_16`、`temple_28` 的 notes chip，原始資料不變。
- 正式識別：V1.6.1／`mazu-checkin-v58`。發布前 PASS：10 次展開／收合、重算後收合、320px、桌面 Chromium、無 console error、成就／分享／鎖定、Smart Install、統計、問卷、正式／第36隔離、離線及 JS syntax。真實裝置驗收維持 **NOT RUN**。
- 回滾：一般新 commit 回復 V1.6.0 產品內容並使用新的 cache key；不得 force push 或清除使用者資料。

### V1.6.1 正式發布與線上驗證

- 正式產品 commit：`7dc40af543a2661d7d6422a222274eea3d906cb3`；正式發布紀錄 commit：`76e64d271772c8a6bf19cc167cd231f34ce98bd7`。以 non-force fast-forward 推送至 `origin/main`，GitHub Pages 保持 `main:/docs`。
- 線上 PASS：公開無參數 URL 已讀回 V1.6.1／`mazu-checkin-v58`、`achievement-ui.js`、`pilgrimage.js`、成就引擎與 Manifest identity；指定公開句子不存在，上下收合控制、ARIA 狀態與三張卡片的 UI 層 notes 排除邏輯已部署。
- NOT RUN：真實 iPhone／Android、LINE／Threads／Instagram、Web Share、下載、真機離線、已安裝 PWA 升級及既有裝置資料保留。回滾直接基準為 V1.6.0／v57／`a0bc78b60dfff4e24e7fe32a00bab8d0a6d79431`，採一般新 commit 與新 cache，不得 force push 或清除資料。

### V1.6.5 媽祖金光祈福動畫・響應式版面優化（發布前）

- 基準：V1.6.4 正式發布紀錄 `6146b75426b03c0475f71c21e80ddeffc019e082`；直接產品回滾基準 `e82ed6493cb7f11aeb00968c5c76d3183c4e60ed`／`mazu-checkin-v61`。隔離 worktree：`codex/v1-6-5-golden-blessing-responsive`；原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容未寫入、未 reset、未 clean、未 stash。
- 根因：V1.6.4 的整卡文字輔助漸層在 z-index 2，位於較低層角色上方，因而覆蓋角色臉部與合十手勢。V1.6.5 改為外層出框、內層背景裁切；背景卡 z0、文字 wash z2、角色 z3、文字 z4，並讓文字使用獨立寬度避免實體重疊。
- 響應式：角色依容器為 320–359px 約43%、360–389px 約46%、390–429px 約49%、430–480px 約52%，481px 以上使用 `clamp()`；保留 44 秒光束、5.6 秒呼吸／浮動、雙 3.8 秒光波、prefers-reduced-motion 與既有 IntersectionObserver／前景／面板暫停。
- 候選識別：V1.6.5／`mazu-checkin-v62`。`docs/images/mazu-blessing.webp` 未變更（1254×1254、855,384 bytes、SHA-256 `C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`）；35 枚紀念章無 Git diff。完整證據：`V1.6.5_GOLDEN_BLESSING_RESPONSIVE_AUDIT.md`。
- 本機 PASS：語法／JSON／SW／diff、成就引擎、320／360／375／390／393／414／430／480／768／1024／1440px Chromium 截圖與無水平溢出、角色完整、文字／GPS 卡安全、面板暫停／恢復與減少動態效果。真實 iPhone／Android／LINE／已安裝 PWA／真機離線為 **NOT RUN**。

### V1.6.5 媽祖金光祈福動畫・響應式版面優化｜正式發布與線上驗證

- 發布時間：`2026-12-20 17:38:59 +08:00`。正式產品 commit：`5afd92062787147bd8e097e8d4ec44ea94368e99`；由 V1.6.4 發布紀錄 `6146b75426b03c0475f71c21e80ddeffc019e082` 以 non-force fast-forward 推送至 `origin/main`。GitHub Pages 來源維持 `main:/docs`，Pages build `1484803227` 狀態為 `built`。
- 正式識別：V1.6.5／`mazu-checkin-v62`。正式站 HTTP 讀回首頁、`version.json`、`sw.js`、`golden-blessing.css`、`golden-blessing.js` 與 WebP 皆為 200；v62、雙容器圖層、V1.6.5 控制程式與首頁引用均正確。
- 線上素材核對：WebP 回應為 `image/webp`、855,384 bytes、SHA-256 `C15F7A5386833043D4907834E0268AB848BF899BC995A26803355C8B1B295E3F`，與保護來源一致。
- NOT RUN：真實 iPhone／Android／LINE／已安裝 PWA 升級、真機離線、真機減少動態效果與背景／前景生命週期。直接回滾為 V1.6.4／v61／`e82ed6493cb7f11aeb00968c5c76d3183c4e60ed`；回退時建立一般新 commit 並採用新 cache，不得 force push 或清除使用者資料。

### V1.6.6 首頁原始視覺恢復與介面簡化（發布前）

- 基準：V1.6.5／`mazu-checkin-v62`／產品 `5afd92062787147bd8e097e8d4ec44ea94368e99`、發布紀錄 `f500d8250965364f1855b1d3d067406b98959094`；動畫導入前的原始首頁視覺參考為 V1.6.3 產品 `18fe56aad3183f0d6482d6b679db80c31ca2c97d`。隔離 worktree：`codex/v1-6-6-original-hero`；原 `D:\mazu-checkin` 的既有未提交／未追蹤內容未寫入、未 reset、未 clean、未 stash。
- 局部恢復：保留 V1.6.5 所有非動畫功能，恢復原始 `.hero` 紅金漸層、淡化燈籠、文字、圓角、留白與 RWD；移除動畫 CSS、JS、角色 WebP、首頁引用及 Service Worker 預快取。保留 App Logo、PWA 圖示、品牌、GPS、打卡、成就、問卷、統計、Smart Install、SEO、五項導覽與本機資料。
- 候選識別：V1.6.6／`mazu-checkin-v63`。本機 PASS：320／360／375／390／414／430／480／768／1024／1440px Chromium 截圖、無水平溢出、無動畫 DOM／script、語法／JSON／SW、成就引擎與 35 枚紀念章無變更；真實 iPhone／Android／LINE／已安裝 PWA／真機離線為 **NOT RUN**。完整證據：`V1.6.6_ORIGINAL_HERO_RESTORE_AUDIT.md`。

### V1.6.6 首頁原始視覺恢復與介面簡化｜正式發布與線上驗證

- 發布時間：`2026-12-20 21:22:40 +08:00`。正式產品 commit：`5f751844d769c46214bd774ba5bd5197d1e07844`；由 V1.6.5 發布紀錄 `f500d8250965364f1855b1d3d067406b98959094` 以 non-force fast-forward 推送至 `origin/main`。GitHub Pages 來源保持 `main:/docs`，Pages build `1485338742` 狀態為 `built`。
- 線上 PASS：首頁、`version.json`、`sw.js` 皆為 HTTP 200；正式識別為 V1.6.6／`mazu-checkin-v63`。首頁不再引用動畫 script，Service Worker 不再含動畫 CSS／JS／WebP；三項已移除的公開舊動畫資產均讀回 HTTP 404。
- NOT RUN：真實 iPhone／Android／LINE／已安裝 PWA 升級、真機離線與資料保留。直接回滾基準為 V1.6.5／v62／`5afd92062787147bd8e097e8d4ec44ea94368e99`；回退採一般新 commit 與新 cache，不得 force push 或清除使用者資料。

### V1.6.7 Smart Install 3.1｜正式發布與線上驗證

- 正式基準：V1.6.6／`mazu-checkin-v63`／產品 `5f751844d769c46214bd774ba5bd5197d1e07844`、發布紀錄 `8d54cc6aa516e039da1e833655e4b92aec41b87c`。隔離工作樹 `codex/v1-6-7-smart-install31`；原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容未寫入、未 reset、未 clean、未 stash。
- 產品 commit：`0f09f42b650813f4e0f922a46b7b4b14ded3026c`；正式識別：V1.6.7／`mazu-checkin-v64`。有效 `beforeinstallprompt` 不再因 GSA／內建瀏覽器 UA 提示而被捨棄；僅於無事件時才顯示使用者主動的 Chrome Intent、Play 商店、複製網址與手動圖解備援。
- 新增 `docs/images/install-guide-android.svg`（紅金色三步驟操作示意，明示非實機截圖）並列入 v64 預快取；對話框可垂直捲動，主要按鈕至少 48px。iPhone 圖解、Manifest 身分、GPS、打卡、資料、35 枚印章、成就、問卷、統計與 SEO 均未改動。
- 本機 **SIMULATED PASS**：GSA 原生事件優先、GSA 無事件 Chrome 引導、Chrome 取消、Samsung／LINE／Facebook 備援、iPhone 不變、`appinstalled`、320／360／375／390／412／430px 無水平溢出、離線預快取、全部 docs JS syntax、JSON／SW／diff、研究問卷回歸與 35 枚印章無變更。歷史 V1.5.5／V1.5.15 測試含已淘汰的版本、PNG 與 deep-link 斷言，為 **NOT APPLICABLE**，未為其修改產品。
- 真實 Android Chrome、GSA、Samsung、LINE、Facebook／Instagram、Chrome 未安裝／阻擋 Intent、iPhone Safari、已安裝 PWA 升級與真機離線均為 **NOT RUN**；網站無法可靠判定 Chrome 是否真的開啟或安裝完成。完整矩陣與教師步驟見 `V1.6.7_SMART_INSTALL31_AUDIT.md`。
- 回滾：建立一般新 commit 回復 V1.6.6 產品 `5f751844d769c46214bd774ba5bd5197d1e07844` 的 Smart Install 內容，並使用新 cache；禁止 force push 或清除 IndexedDB、localStorage、照片、心得或打卡資料。

### V1.6.8 系統資訊與服務介面微調｜正式發布與線上驗證

- 正式基準：V1.6.7／`mazu-checkin-v64`／產品 `0f09f42b650813f4e0f922a46b7b4b14ded3026c`、發布紀錄 `b86b76346dcb5558adefbd3e8d26c8ab62271159`。隔離工作樹：`codex/v1-6-8-system-info-center`；原 `D:\mazu-checkin` 的 70 項既有未提交／未追蹤內容未寫入、未 reset、未 clean、未 stash。
- 產品 commit：`05c45651b03504819a9e6deb169c0728f3d589c1`；正式識別：V1.6.8／`mazu-checkin-v65`。僅於 `docs/index.html` 的專屬 `.service-link` 加入 `justify-content:center` 及 `text-align:center`，原有 `display:flex`／`align-items:center`、大小、圓角、色彩、字體、三欄兩列、資料屬性與點擊行為均保持不變。
- 本機 PASS：320／360／375／390／412／430px 六個按鈕、三欄兩列、水平／垂直置中、無文字截斷、無水平溢出與無 page error；全部 docs JS syntax、JSON、Service Worker／版本一致、Smart Install 3.1 模擬回歸、研究問卷回歸及保護檔案無差異。真實 iPhone／Android／已安裝 PWA 升級為 **NOT RUN**。
- 回滾：建立一般新 commit 回復 V1.6.7 產品 `0f09f42b650813f4e0f922a46b7b4b14ded3026c` 的三個產品檔案，並使用新 cache；不得 force push 或清除使用者資料。


### V1.7.12 PWA 智慧更新機制 2.0｜候選版

- 授權範圍：隔離候選開發與測試；不得 push、部署。正式來源 `main:/docs`，V1.7.11 產品 `987fe2ccbae962bdc02367b35f07a14229eb0c43`、發布紀錄／候選基線 `3f7d7b48bc533f3147db3849f1f51d5c1c709172`。候選 worktree `D:\mazu-v1712-candidate`，分支 `codex/v1-7-12-pwa-update2`；無測試部署或正式部署。
- 候選識別：`1.7.12-candidate`／`mazu-checkin-v82-candidate`。HTML 與執行中的更新管理程式攜帶版本，worker 以訊息回傳版本、快取及核心檔 SHA-256 完整性；遠端資訊獨立呈現。核心檔異動或正式化時須同步重新計算 `docs/sw.js` 的 `CORE_HASHES`。保留舊快取，不清除使用者資料；多視窗時拒絕強制啟用，提示保存資料及關閉其他頁面。
- 修改：`docs/index.html`、`docs/update-manager.js`、`docs/sw.js`、`docs/version.json`、`test/v1712-upgrade-check.mjs`、`test/v1712-state-check.mjs` 及版本資訊截圖。未修改 IndexedDB、備份格式或根網域專案。
- Chromium 隔離測試：V1.7.10／V1.7.11 透過舊版更新提示升級、照片／心得／正式打卡／體驗章／成就保留、聯絡卡、離線及恢復；遠端較新但 worker 更新失敗不誤報、雙視窗拒絕啟用、未儲存文字保留、模擬後續版本升級 PASS。iOS／Android 真機、已安裝 PWA、不同作業系統與所有中斷時機 NOT RUN。
- 限制：執行舊版程式的頁面在接收候選前仍可能誤報最新；不能由新程式追溯修改。舊版升級依賴瀏覽器實際安裝 worker，且多視窗時舊版提示可能缺少原因。安全復原：先保存未送出的內容，關閉同一 APP 其他視窗，保持連線，重新開啟 APP 並使用更新提示或重新檢查；不得解除安裝或清除網站資料。若仍無法更新需進一步真機診斷。舊快取暫不自動清理，會增加儲存占用。
- 下一步：教師 iPhone／Android 真機驗證舊版升級、多視窗、前景恢復、資料保留及更新提示；確認後另行授權正式發布。回滾基準 V1.7.11，未建立測試部署 SHA。


### V1.7.12 PWA 智慧更新機制 2.0｜正式發布

- 教師授權候選版正式發布；候選 `88a4d8907391cc578eb3cb1f81cf6260020ebed9`，正式產品 `fa4441a5eadb029385eacaac57f911f22912c5f3`。由 V1.7.11 發布紀錄 `3f7d7b48bc533f3147db3849f1f51d5c1c709172` non-force fast-forward 推送；回滾產品基準 `987fe2ccbae962bdc02367b35f07a14229eb0c43`，回滾須使用新 commit 與未使用快取，不清除使用者資料。
- 發布時間：2026-12-26 20:23:43（台灣時間，Pages workflow 完成時間）；正式版本 `1.7.12`，快取 `mazu-checkin-v82`，GitHub Pages `main:/docs`，產品部署 workflow `51947113458` 成功。
- 產品修改為候選轉正及核心完整性雜湊重算；保留本機／遠端／worker 三重識別、多視窗保護與舊快取。未變動 IndexedDB schema、localStorage 資料格式或備份還原；原始 worktree WIP 未觸碰。
- 局部 PASS：Chromium 隔離 V1.7.10／V1.7.11 舊版提示升級，照片、心得、打卡、體驗章、成就及收藏測試資料保留；聯絡卡、離線恢復、遠端較新／worker 失敗、多視窗、未儲存文字及模擬後續版本。正式站 HTTP 200，版本／快取／HTML 與 worker 識別一致，四個核心檔雜湊及聯絡卡標記核對成功。
- 已知限制：舊版頁面在新 worker 實際接管前仍可能誤報最新版，舊版多視窗提示未必說明阻擋原因；舊快取保留增加儲存占用。安全復原先保存內容、關閉其他 APP 視窗、保持連線重新開啟並檢查更新，不得要求移除 App 或清除網站資料。iPhone、Android、已安裝 PWA 真機升級與中斷恢復為 NOT RUN，待教師實機驗收。
