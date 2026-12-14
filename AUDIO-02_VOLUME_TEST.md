# AUDIO-02 音量驗收

隔離 Chrome 實測 0%、25%、50%、75%、100%：PASS。0% 不播放；25%至100%對應 HTMLAudioElement 音量。播放中由50%改75%，第一段事件為0.5、後續九段為0.75：PASS。靜音不播放且解除後恢復原75%：PASS。重新載入及離線六檔試聽：PASS。iPhone Safari／Android Chrome：NOT RUN。
