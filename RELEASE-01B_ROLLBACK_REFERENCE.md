# RELEASE-01B｜回復參考

若發現重大 PWA 故障：

1. 停止擴大發布，先保存錯誤、版本、瀏覽器與 Service Worker 狀態證據。
2. 以新的正常 Git commit 將 `docs/` 回復到發布前 `58118c37134da3d6499d01e8f38eb8ba55dbea25` 的已驗證內容；禁止 force push。
3. 回復的 Service Worker 使用新的、未重複 cache key，避免舊／新資產混用。
4. 驗證 Pages build、版本、首頁、Service Worker 與既有 IndexedDB 讀取。

任何回復都不得清除 IndexedDB、localStorage、照片、心得、印章、旅程或證書。
