(() => {
  const key = 'mazu-audio-settings-v1';
  const sounds = ['01-peace-bell','02-mazu-blessing','03-culture-walk','04-happy-trip','05-wind-chimes','06-clear-alert'];
  let settings = { sound:'06-clear-alert', volume:50, muted:false };
  let audio = null, token = 0, running = false, resolvePlayback = null;
  try { settings = { ...settings, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch {}
  const save = () => localStorage.setItem(key, JSON.stringify(settings));
  const stop = () => { token++; running=false; if(audio){audio.pause();audio.currentTime=0;} if(resolvePlayback){resolvePlayback('stopped');resolvePlayback=null;} document.dispatchEvent(new CustomEvent('mazu-audio-state',{detail:{running:false}})); };
  const get = () => { audio ||= new Audio(); audio.src=`./audio/${settings.sound}.mp3`; audio.volume=settings.muted?0:settings.volume/100; return audio; };
  const play = async (count=1) => { stop(); if(settings.muted || settings.volume===0) return false; const id=++token; running=true; const a=get(); for(let i=0;i<count && id===token;i++){ a.currentTime=0; await a.play(); document.dispatchEvent(new CustomEvent('mazu-audio-play',{detail:{cycle:i+1,count,sound:settings.sound,volume:a.volume}})); const ended=await new Promise(resolve=>{resolvePlayback=resolve;a.onended=()=>resolve('ended');a.onerror=()=>resolve('error');}); resolvePlayback=null; document.dispatchEvent(new CustomEvent('mazu-audio-ended',{detail:{cycle:i+1,count,sound:settings.sound,result:ended}})); } running=false; document.dispatchEvent(new CustomEvent('mazu-audio-state',{detail:{running:false}})); return id===token; };
  const set = value => { settings={...settings,...value}; save(); if(audio) audio.volume=settings.muted?0:settings.volume/100; document.dispatchEvent(new CustomEvent('mazu-audio-settings',{detail:settings})); };
  window.mazuAudio = { sounds, get settings(){return {...settings};}, set, playPreview:()=>play(1), playArrival:()=>play(10), stop };
  window.addEventListener('load', () => {
    const guide = document.getElementById('guide'); if (!guide) return;
    const names = ['平安鐘聲','媽祖祝福','文化巡禮','歡樂旅程','悠揚風鈴','清脆提醒'];
    const section = document.createElement('section'); section.className='card'; section.innerHTML=`<h3>🔔 提醒音效設定</h3><p class="muted">音效僅在頁面前景且已由使用者操作啟用時播放。</p><label>音效選擇<select id="audioChoice">${sounds.map((id,i)=>`<option value="${id}">${names[i]}</option>`).join('')}</select></label><label>音量 <input id="audioVolume" type="range" min="0" max="100" step="5"><span id="audioVolumeText"></span></label><label><input id="audioMuted" type="checkbox"> 靜音</label><div class="actions"><button type="button" id="audioPreview">試聽一次</button><button type="button" id="audioStop">停止音效</button></div>`; guide.prepend(section);
    const choice=document.getElementById('audioChoice'), volume=document.getElementById('audioVolume'), text=document.getElementById('audioVolumeText'), muted=document.getElementById('audioMuted'); const sync=()=>{const s=window.mazuAudio.settings;choice.value=s.sound;volume.value=s.volume;text.textContent=s.volume+'%';muted.checked=s.muted;}; sync(); choice.onchange=()=>window.mazuAudio.set({sound:choice.value}); volume.oninput=()=>window.mazuAudio.set({volume:Number(volume.value)}); muted.onchange=()=>window.mazuAudio.set({muted:muted.checked}); document.getElementById('audioPreview').onclick=()=>window.mazuAudio.playPreview().catch(()=>{});document.getElementById('audioStop').onclick=()=>window.mazuAudio.stop(); document.addEventListener('mazu-audio-settings',sync);
  });
})();
