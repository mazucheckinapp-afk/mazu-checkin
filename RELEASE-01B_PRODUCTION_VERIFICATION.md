# RELEASE-01B｜正式網站驗收

| 檢查 | 結果 | 證據 |
|---|---|---|
| HTTPS、版本與 v23 快取 | PASS | 正式 `version.json` 回傳 `1.4.1-share.1`／v23。 |
| Service Worker scope／控制 | PASS | 隔離 Chrome 為 `https://mazucheckinapp-afk.github.io/mazu-checkin/`，已受控制。 |
| 35 宮廟、35 文化資料、139 來源 | PASS | 正式 JSON 載入；來源皆 HTTPS。 |
| 文化、分享程式、護照資產 | PASS | `culture-guide.js`、`share.js`、Q版護照與正式印章資產皆 HTTP 200。 |
| 正式資產完整性 | PASS | 正規化換行後，正式 `share.js`、`sw.js`、`version.json`、`temple_culture.json` SHA-256 與發布 worktree 相符。 |
| QR 導向 | PASS | 發布的 `share.js` 與已驗收候選 SHA 相同；圖卡 QR 固定導向正式 HTTPS 首頁。 |
| manifest／安裝設定 | PASS | manifest 存在，`start_url` 與 `scope` 均為相對 `./`。 |
| 公開診斷 UI | PASS | runtime 不存在 `debugPanel`、`debugToggle`。 |
| 第36測試點 | PASS | `enabled:false`、不計入正式進度。 |
| 非預期 404／JavaScript error | PASS | 隔離 Chrome 初始頁面無 page error；驗證資產皆 200。 |
| 正式站寫入測試紀錄 | NOT RUN | 遵守發布驗收限制，未建立虛構巡禮資料。 |
| 真實手機、社群平台、現地定位 | NOT RUN | 發布成功不取代實機驗收。 |
