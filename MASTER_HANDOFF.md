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
