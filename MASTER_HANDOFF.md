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
