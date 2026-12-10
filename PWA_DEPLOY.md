# 手機版 PWA 部署說明

`docs/` 是可直接部署至 GitHub Pages 的 PWA 網站，不需要 Flutter SDK。

1. 將專案推送至 GitHub 儲存庫。
2. GitHub → Settings → Pages → Build and deployment → Deploy from a branch。
3. 選擇 `main` 分支與 `/docs` 目錄後按 Save。
4. 等候 GitHub Pages 提供 HTTPS 網址，再使用手機開啟。
5. Android Chrome 可使用「安裝應用程式」或「加入主畫面」；iPhone Safari 可從分享選單選擇「加入主畫面」。

## 版本與快取更新

正式版本資訊由 `docs/version.json` 統一管理。目前正式版本為 `1.3.1`，其 Service Worker 快取版本為 `mazu-checkin-v13`；兩者用途不同，發版時應同時更新，但不要把快取名稱當作正式版本號。

多年度資料保存在同一瀏覽器的 IndexedDB；新旅程建立時會保存宮廟清單快照。使用者可在「我的印章」匯出完整或目前旅程備份；備份可能包含照片與心得，應妥善保存。

每次版本發布請依序：

1. 更新 `version.json` 的 `version`、`updatedAt`、`changes` 與 `cacheVersion`。
2. 將 `docs/sw.js` 的 `CACHE` 改為與 `cacheVersion` 完全相同的值，並確認 `ASSETS` 包含新增的網站核心檔案。
3. 發布完整 `docs/` 目錄；不要只單獨發布 `version.json` 或 `sw.js`。

使用者開啟 PWA、從背景返回、網路恢復或手動檢查時，會以不使用舊快取的方式讀取版本資訊並檢查 Service Worker。新 Worker 完成預快取後會維持 waiting 狀態，直到使用者選擇「立即更新」才切換控制權並重新載入；選擇「稍後更新」則繼續使用目前版本，不必解除安裝或重新安裝。

新版啟用後，Service Worker 只會刪除名稱以 `mazu-checkin-` 開頭且非目前版本的快取，不會刪除其他網站或應用程式快取，也不會刪除 IndexedDB、localStorage、本機打卡紀錄、照片、心得、印章或巡禮進度。

## 印章圖稿發布

印章對照檔為 `docs/images/stamps/stamp-manifest.json`，鍵值固定使用 `temple_data.json` 的宮廟 ID。現階段 35 筆皆指向暫用圖稿，不代表正式宮廟專屬設計。

正式圖稿確認後，將圖檔放入 `docs/images/stamps/`、更新相同 ID 的 `asset` 對照，並將所有新圖檔加入 `sw.js` 的 `ASSETS` 清單，再遞增 `cacheVersion` 與正式版本。如此可確保正式印章能離線使用，且新舊快取會依安全更新流程切換。

## 功能與限制

- 宮廟清單與介面可於首次載入後離線使用；Google Maps 導航與 Google Forms 問卷需網路連線。
- 「開始巡禮」僅在頁面位於前景時監看位置並提供 50 公尺內提醒；切換 App 或鎖定螢幕時會暫停。
- 具有座標的站點在儲存打卡時會進行 50 公尺 GPS 驗證；照片、心得、打卡紀錄及印章僅儲存在目前裝置的瀏覽器資料庫。清除網站資料後，這些紀錄會遺失，且不會跨裝置同步。
- 「問卷調查」只會在使用者主動點選「前往填寫問卷」後開啟 Google 外部表單。問卷資料依 Google 表單設定處理；本 PWA 不會自動傳送 GPS 座標、照片、打卡紀錄或其他本機資料至問卷。
- 數位巡禮護照僅將通過 GPS 驗證且已儲存的打卡列為印章。集滿全部有效印章後，證書 PNG 只在本機產生；不支援原生分享時，可改用「儲存 PNG 圖片」。
- 本站為非官方服務。遶境路線、站點與座標仍須以主辦單位及宮廟的正式公告為準。
