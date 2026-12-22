# V1.7.0 候選版｜既有功能結構契約與退化防護

狀態：候選版防護規格（未發布）
適用分支：`codex/v1-7-0-lightweight-experience`
正式比較基準：V1.6.8 產品 `05c45651b03504819a9e6deb169c0728f3d589c1`

## 原則

視覺重排不得以既有元件的 CSS class 或相鄰兄弟節點作為唯一掛載條件。既有功能需要穩定位置時，HTML 必須提供語意明確、唯一的 `id`；JavaScript 找不到該位置時必須停止該子功能並記錄錯誤，不得靜默消失。

本文件不改變 GPS、正式打卡、35 枚紀念章、7／21／35 成就、IndexedDB、備份還原或 Smart Install 的資料與規則，只規範它們在新版版面中的掛載位置與驗收。

## 必須保留的掛載契約

| 功能 | 穩定掛載點 | 驗證方式 | 禁止的脆弱做法 |
|---|---|---|---|
| 智慧巡禮成就 | `#achievementAnchor`，位於 `#stamps` 頁首之後 | `achievement-ui.js` 使用 `getElementById('achievementAnchor')`；畫面有一張成就主卡、三項摘要、展開與說明視窗 | `#stamps .section-head` 或依 class 名稱猜測 |
| Smart Install 首頁入口 | 唯一 `#install.home-card` | `smart-install.js` 可同步隱藏／顯示與文案；首頁按鈕可見 | 把 id 改為 `installHome`，或建立兩個同名 id |
| 手機安裝／Android 引導 | `#mobileUseCard`，置於 `#mobileUseTitle` 後 | `smart-install.js` 與 `pilgrimage.js` 都用此 id；Android 建議文字可插入 | `#guide > .section-head + .card` 等相鄰節點 selector |
| 巡禮助手 | `#assistant` 內唯一 `#assistantRoot` | `pilgrimage-assistant.js` 能在無 GPS 時渲染等待狀態，定位有效後渲染就緒、距離趨勢、目的地、導航、成果與最近三站 | 只留下 `#assistant` 頁面外殼，讓程式誤以為已建立完整介面 |
| 首頁安裝卡 | 唯一 `#install.home-card`，位於朝聖指南之後 | 未安裝時啟動既有 Smart Install；standalone 時仍顯示「App 使用說明」並前往 `#mobileUseCard` | 以 `hidden` 移除已安裝 App 的首頁卡片，或另建第二個安裝 id |
| 朝聖指南順序 | `#guide > .panel-head`、提醒音效、備份、手機使用、系統服務 | 320–430px 實際頁面順序為「朝聖指南→提醒的聲音→備份→手機安裝與使用→系統資訊與服務」 | 以移除功能節點換取版面簡化 |
| 首頁／巡禮助手導覽 | 首頁 `img[src="./images/flag.jpg"]`；助手 `svg[viewBox="0 0 24 24"]` | 六種寬度下每個圖示盒皆為 24×24，選取狀態與原點擊行為存在 | 重繪旗幟、拉伸來源旗幟、把指南針連到 GPS |
| 首頁桌面寬度／第四卡 | `.home-hero`、`.home-primary`、`.home-cards` 及 `.home-experience` 同寬；`#install` 為第四卡 | 1280／1440／1920px 共同左右邊界，四卡等寬等高；standalone 改為「朝聖問卷」並開啟對話框 | 對 `.home-cards` 單獨設較小 max-width，或移除唯一 `#install` |
| 彩色巡禮助手圖示 | `assets/nav-compass-color.svg`，教師提供來源 SHA-256 `27C7070DEBADBBDC31571F31FC922EDB0E064835A7F01E3F850C0F7D22430C2E` | 底欄顯示 24×24 `img.nav-compass`，Service Worker 預快取，無 currentColor／灰階覆蓋 | 自繪、重色、旋轉或改動巡禮助手功能 |

## 必跑檢查

每次修改 `docs/index.html`、成就、安裝、導覽或 Service Worker 時，候選 worktree 必跑：

```powershell
node test/v170-candidate-static-check.mjs
node test/v170-guide-nav-check.mjs
Get-ChildItem docs -Filter *.js -File | ForEach-Object { node --check $_.FullName }
git -c core.whitespace=cr-at-eol diff --check
```

`v170-guide-nav-check.mjs` 在隔離 localhost 瀏覽器檔案系統中驗證 320、360、375、390、412、430px；它不連線正式站、不清除或讀寫正式 origin 的 IndexedDB／localStorage。檢查項目包含：成就 7／21／35 獨立解鎖計算、體驗章不計入正式成就、成就 UI、Smart Install 的未安裝／standalone 分支、Android 引導、指南排列、巡禮助手的等待／有效 GPS 完整渲染與距離趨勢、導覽圖示、選取狀態、水平溢出與 page error。

## Service Worker 與資料保護

- 修改會影響 HTML、CSS、JS 或圖示的候選版本時，`docs/version.json` 的 `cacheVersion` 與 `docs/sw.js` 的 `CACHE` 必須同步採用新的候選 key，並確認新資源在 `ASSETS` 中。
- 不得用清除 IndexedDB、localStorage、相片或心得作為更新或測試手段。
- 體驗章只使用 `mazu-experience-stamp-v1`／備份 `experienceStamp`；不得寫入正式 35 站打卡或成就紀錄。

## 需要人工／真機驗收的邊界

本機 Chromium 不能取代 iPhone／Android 實機的 GPS、相機／相簿、安裝、已安裝 PWA 升級、離線重載與備份檔匯入。這些項目必須於未來獲教師授權的獨立 HTTPS 測試 origin 驗證，不能使用正式站 origin 或正式使用者資料。
