# RELEASE-01B｜學生智慧觀光 PWA 發布報告

發布日期：2026-12-14（Asia/Taipei）
正式網址：https://mazucheckinapp-afk.github.io/mazu-checkin/

| 項目 | 結果 |
|---|---|
| 發布前正式 main | `58118c37134da3d6499d01e8f38eb8ba55dbea25` |
| 本次乾淨發布 commit | `4b58075b1bb9af251a74d2be807bab359c542628` |
| 推送 | PASS，非 force push，`58118c3..4b58075` → `legacy-pwa/main` |
| Pages 目錄 | `main:/docs` |
| 版本／快取 | `1.4.1-share.1`／`mazu-checkin-v23-share-local` |

發布採隔離 worktree，從正式 main 只移植已驗收的 `docs/` PWA 資產與程式。ARCHIVE 評估、測試照片、未追蹤歷史報告與非發布截圖均未納入 commit。

未發布原生 App、背景定位、年度新功能或第36佳冬測試點。
