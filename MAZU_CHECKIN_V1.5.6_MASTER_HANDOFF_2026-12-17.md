# 媽祖智慧打卡｜V1.5.6 MASTER HANDOFF

> 交接更新：2026-12-17（Asia/Taipei）
> 本文件根據教師提供之 Codex 最終發布報告、各階段稽核摘要、師生會議明確授權修正及本次產製之資產編寫。未獨立存取 Windows Git worktree 或完整稽核原文；真機與外部服務驗收未執行者不可改列 PASS。

## 1. 正式發布現況（已發布）

| 項目 | 值 |
|---|---|
| 中文正式品牌 | 媽祖智慧打卡 |
| 手機桌面名稱 | 媽祖打卡 |
| 英文品牌 | MAZU SMART CHECK-IN |
| 正式網址 | https://mazucheckinapp-afk.github.io/mazu-checkin/ |
| 正式版本 | 1.5.6 |
| 正式 Service Worker 快取 | mazu-checkin-v46 |
| 正式產品 commit | c1459e95735b93d1bd12e77a8d746ce0e03f434a |
| 發布紀錄 commit | ce4c85d1c0789a31e8f780f16ca37f43f3a1f1e9 |
| 發布時間 | 2026-12-17 00:24:28 +08:00 |
| 發布方式 | GitHub Pages main:/docs non-force fast-forward；Codex 回報線上已讀到新版 |
| 回滾基準 | 5a286118d1eb3ba61a10359c0055a2a73da95b1a（V1.5.5／mazu-checkin-v37） |
| 專案定位 | 國立佳冬高農學生專題，平日分段宮廟文化巡禮、電子集章；非廟方官方服務 |
| 開發範圍 | PWA，非 App Store／Google Play 原生上架；Flutter 暫停 |

## 2. 工作區及版本演進

Windows 本機 repo 先前紀錄：D:\mazu-checkin。品牌候選 worktree：
C:\Users\MiracleMind_Admin\.codex\worktrees\mazu-v156-brand-ip\mazu-checkin
候選分支：codex/v1-5-6-brand-ip（發布後實際分支狀態須由本機確認，不假定）。

| 基準／提交 | 版本／階段 | 成果 |
|---|---|---|
| 5a286118d1eb3ba61a10359c0055a2a73da95b1a | 1.5.5／v37 | 前一正式站及回滾基準 |
| 9a25095 | 印章核准基準 | 新版 temple_01.webp，保護另34枚 |
| ef8199c5dfbd32f35a6deca5b3921293b856cece | 1.5.6-brand.4／mazu-checkin-v41-brand-audit-local | A–D 最終品牌稽核、凍結 |
| bd63270d103c50f0047a52d0a318f775fd21361c | 1.5.6-logo.1／mazu-checkin-v42-logo-candidate-local | 11 項 Logo、favicon、Apple Touch Icon、maskable、安裝圖無損 WebP |
| f32faad8ed32afe1118d835f5f95483249b3d4fa | 1.5.6-brand.5／mazu-checkin-v43-brand-assets-local | 安裝圖完整網址，護照新品牌，剩餘資產盤點 |
| b918fa6687c7647a8c0124e07861e3c2c110b713 | 1.5.6-brand.6／mazu-checkin-v44-brand-disclaimer-local | 五頁共用聲明及關於本系統完整文字 |
| ef7a760fc8c8ecc72a330558ffdc08fe6a6b0728 | 1.5.6-brand.7／mazu-checkin-v45-seo-local | 分頁 title、SEO、sitemap；分享唯讀稽核 |
| c1459e95735b93d1bd12e77a8d746ce0e03f434a | 1.5.6／mazu-checkin-v46 | 正式產品 commit |
| ce4c85d1c0789a31e8f780f16ca37f43f3a1f1e9 | 發布紀錄 | 發布紀錄 commit |

候選及正式提交不可改寫歷史；未取得新教師授權不得擴大修改範圍。

## 3. 正式發布內容

- 正式品牌去除「大甲」；保留客觀宮廟地名、文化史料、遶境描述，不將客觀識別當作產品名稱清除。
- 桌面名稱為「媽祖打卡」，Manifest id/scope/start_url 及既有 IndexedDB 結構不變。
- 第 01 站鎮瀾宮電子章採新版原創設計；其餘34枚印章原樣保護。
- 新版紅金 Q 版媽祖拉行李箱圖示。網站 favicon、頁首、PWA、iOS Apple Touch Icon、Android maskable 資產統一使用新圖示。
- iPhone 安裝教學完整網址出現在步驟1和6；原 Smart Install 流程不變。
- 新版數位巡禮護照封面使用「媽祖智慧打卡／MAZU SMART CHECK-IN」，左側原鎮瀾宮招牌改祥雲。
- 五頁共用聲明：媽祖智慧打卡｜學生專題製作，非廟方官方服務
- 安裝說明 → 系統資訊與服務 → 關於本系統：「《媽祖智慧打卡》是學生專題，參考大甲媽祖遶境行程規劃平日文化巡禮，並非鎮瀾宮或其他宮廟推出的官方服務。」
- 瀏覽器 title：媽祖智慧打卡｜宮廟文化巡禮；lang=zh-Hant-TW。
- SEO description、canonical、Open Graph title/description/url/image、sitemap.xml 完成；OG image 指向新版護照封面。sitemap 僅正式首頁，不索引個人資料與第36站。未建立不代表網域根規則的子目錄 robots.txt。
- 正式站直接作為 Google 搜尋與 PWA 使用入口，暫不新增獨立介紹網站；此為規劃建議，非另行開發授權。

## 4. 資產路徑與可追溯性

- docs/icons/：icon-192.png、icon-512.png、mazu-q-192.png、mazu-q-512.png、favicon.ico、favicon-16.png、favicon-32.png、favicon-48.png、apple-touch-icon.png、mazu-maskable-192.png、mazu-maskable-512.png。11/11 原始資產包 SHA 相符。
- docs/images/passport-cover-mazu-q.webp：正式護照封面。
- install-guide-iphone-source.png：設計來源 1024×1536、1,915,893 bytes；SHA 摘要 843DC2D...D904C5。
- install-guide-iphone.webp：無損 WebP 1024×1536、1,360,552 bytes；SHA 摘要 9B5C8620...F601DC。具體路徑以本機 repo 實際引用為準。
- docs/images/logo.jpg、hero-mobile.png、passport-cover.png：稽核為無實際引用的歷史資產，教師未授權移除或更換，保留原樣。
- docs/images/flag.jpg：教師說明為 AI 繪製，明確決定保留旗幟、替代文字及引用。保留決策不等同完成權利／商標查核。
- 資產包：MAZU_V1.5.6_logo_assets.zip（Library libfile_ea1f6ff54c988191b1947bf80f6bd2ca），原圖資產 mazu-q-512.png（libfile_17c570346ee881918582e2de1a2a0241）。
- 最終安裝圖：媽祖打卡安裝指南.png（libfile_b622fb1f82648191b5948cd99b24256f）；護照封面：媽祖智慧打卡巡禮護照.png（libfile_e0651759ce28819189a9996540f7ff45）。
- 本機稽核原文：V1.5.6_BRAND_IP_FINAL_AUDIT.md、V1.5.6_BRAND_ASSETS_FINAL_AUDIT.md（位於前述候選 worktree；完整內容以 repo 為準）。

## 5. 核心功能與不可更動契約

- 正式35站與第36校內測試點資料隔離；現場正式打卡不混入測試紀錄。
- 300公尺接近提醒（同次一次）；50公尺內才允許正式打卡；GPS精度 ≤30公尺、資料年齡 ≤30秒；離開後重啟條件沿既有規則（>80m 持續30秒），不得因品牌修正變更。
- 單一 GPS coordinator；學生 PWA 僅前景／回前景定位，不宣稱鎖屏或背景持續定位。
- 巡禮助手、Wake Lock 就緒狀態、趨勢、最近三站維持不變。
- 現在拍照／從相簿選、一張可完成、第二張／心得選填、確認後才提交；真實裝置驗收仍未完成。
- IndexedDB、既有照片、電子印章、心得、旅程資料及回滾保留；不得為更新或回滾指示使用者清除資料。
- 分享契約：正式 share title 為媽祖智慧打卡；PNG 檔名媽祖智慧打卡-{templeId}.png；text 包含完整正式網址；未傳獨立 url 欄位。QR 固定正式網址。第36站僅下載 mazu-test-point-share.png，非正式 share。證書中文正確。英文/新版 Logo 未出現在圖卡不屬錯誤，不追加修改。第36站長網址與 QR 區域部分重疊，記錄待確認，不列本次修改。
- 先前 Flutter dart analyze 因相依套件未取得 BLOCKED；Flutter 暫停，不把解析錯誤數當成已確認缺陷或驗收通過。

## 6. 驗收證據（以 Codex 回報為準）

### 線上 PASS
- 正式網站 V1.5.6/v46、新 Logo、分頁 title、SEO／OG、sitemap。
- iPhone WebP 完整網址、護照、五頁共同聲明、關於本系統。
- SW controller 正常，隔離 Chromium 線上／離線重載。
- 42項 Logo／安裝／護照／35枚印章線上 SHA-256 與發行工作樹一致。
- Manifest 安裝身分、IndexedDB 結構不變；正式／36隔離、既有資料及分享／證書／QR 契約回歸通過。
- 候選階段五種手機寬度 320/360/375/390/430px、無橫向溢出、聲明未遮擋導覽；Chromium 模擬不是實機。

### NOT RUN
- 真實 iPhone Safari/standalone、Android Chrome/standalone、LINE 內建瀏覽器、已安裝 App 圖示更新。
- LINE／Threads 實際分享、實體相機／相簿、鍵盤與現地 GPS。
- Google Search Console 驗證、sitemap 提交、搜尋引擎實際抓取及搜尋收錄。

### PENDING
- 智慧財產權/商標檢索，素材來源與公開使用權確認。不得聲稱全部已取得授權。
- 第36分享圖卡照片及提醒音等會議觀察屬尚未定案研究/測試議題；不預設缺陷、不自行變更。

## 7. 教師決策／授權邊界

- 12/16 會議文件為討論及研究紀錄，不全部視為實作授權。教師後續明確同意只新增共用聲明及關於本系統完整聲明，旗幟保留；再追加分頁與 SEO。
- 先前提議 MAZU CULTURAL TRAIL 首頁標語、歷史資產移除、重新繪旗、音效更換、補備份、分享圖卡增加英文字及 Logo、獨立介紹站等均未取得正式修改授權；不得自行做。
- 教師同意 V1.5.6 正式發布，Codex 回報發布及線上驗收完成。未經另授權不可再次部署、修改、提交 Search Console 或聯絡廟方。
- 會議問卷、訪談、試走的規劃與樣本目標不是已完成成果。

## 8. 安全回滾與後續操作

1. 如出現阻斷性問題，先記錄版本／裝置／開啟方式／可重現步驟及影響範圍。
2. 查明遠端 main 狀態與正式站實際回應；回滾基準為 5a286118d1eb3ba61a10359c0055a2a73da95b1a。
3. 依既有流程建立一般新 commit 回復 docs/；禁止 force push、改寫 Git 歷史或清除使用者資料。需驗證回復資產、SW 策略及資料相容。
4. 更新或回滾後重新驗證正式網址、版本、快取、Manifest/IndexedDB、離線、35章 SHA、正式/36隔離。
5. 不以清除瀏覽器資料、解除安裝作為一般更新方法；已安裝 PWA 的系統圖示與快取可能延遲，應實機驗證。

## 9. 發布後計畫

- 向師生群組發布更新通知（本文件只提供草稿／交接，不代為發送）。
- 實機驗收優先：舊版更新資料保留、iOS/Android 安裝/回前景、LINE/Threads 分享、相機/相簿/取消、300m/50m 現地實走。
- 完成權利檢索及來源清單；必要時再取得教師決策。
- 教師另行授權後登入 Google Search Console 建立正式 URL 前綴資源、完成驗證、提交 sitemap、審查首頁與搜尋索引。Google 收錄及排名不保證。
- 更新專題成果文件，將本次正式發行與未完成項目分開記錄。

## 10. 交接給 Codex 的要求

請先唯讀查核正式 main、產品 commit、紀錄 commit、回滾基準及線上版本是否與本檔一致。將本檔作為技術交接來源，與 repo 現有 MASTER_HANDOFF.md 合併或增補版本歷程（不要覆蓋舊版歷史或重複宣稱驗收）。必要的 repo 文件寫入、commit 或推送須符合教師另行授權。沒有新授權時不修改正式程式、不改寫歷史、不部署。所有新增驗收逐項記錄證據及 PASS/FAIL/BLOCKED/NOT RUN/PENDING。

