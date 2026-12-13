(() => {
  const empty = value => value === null || value === undefined || String(value).trim() === '';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const text = value => empty(value) ? '尚待考證' : String(value);
  let entries = new Map(), loadState = 'loading';
  const style = document.createElement('style');
  style.textContent = '.culture-guide{margin-top:14px;border-top:1px solid #f0dfd5;padding-top:12px}.culture-toggle{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid #e8c9bc;border-radius:13px;background:#fff7f0;color:#903e37;padding:11px 13px;font:inherit;font-weight:800;text-align:left}.culture-toggle:hover,.culture-toggle:focus-visible{background:#fff0e5;border-color:#b85b4d;outline:2px solid transparent}.culture-chevron{font-size:20px;line-height:1;transition:transform .18s ease}.culture-toggle[aria-expanded="true"] .culture-chevron{transform:rotate(180deg)}.culture-content{margin-top:10px;padding:14px;border:1px solid #f0dfd5;border-radius:14px;background:#fffdfa}.culture-status{margin:0 0 12px;color:#9a5c3e;font-size:12px;font-weight:800}.culture-field{margin:0 0 14px}.culture-field:last-child{margin-bottom:0}.culture-field h4{margin:0 0 5px;color:#853c36;font-size:14px}.culture-field p{margin:0;color:#6f584e;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}.culture-sources{margin:0;padding-left:20px;color:#6f584e}.culture-sources li{margin:6px 0;overflow-wrap:anywhere}.culture-sources a{color:#9b443d;text-decoration-thickness:1px;text-underline-offset:2px}.culture-loading,.culture-empty{margin:0;color:#91786e;font-size:13px;line-height:1.6}@media(max-width:390px){.culture-content{padding:12px}.culture-field p{font-size:13px}.culture-toggle{min-height:44px}}';
  document.head.append(style);
  function sources(entry) {
    const names = String(entry.sourceName || '').split('\n'), urls = String(entry.sourceUrl || '').split('\n');
    if (names.length !== urls.length || !urls.every(url => /^https:\/\//.test(url))) return '<p class="culture-empty">尚待考證</p>';
    return '<ul class="culture-sources">' + urls.map((url, index) => '<li><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(names[index] || url) + '</a></li>').join('') + '</ul>';
  }
  function fields(entry) {
    return [['主祀神明',entry.mainDeity],['創建年代及相關沿革',entry.foundingEra],['歷史沿革',entry.history],['建築與文化特色',entry.architectureAndCulture],['地方信仰傳承',entry.localBelief],['與大甲媽祖巡禮的關聯',entry.dajiaMazuRelationship]].map(pair => '<section class="culture-field"><h4>' + pair[0] + '</h4><p>' + esc(text(pair[1])) + '</p></section>').join('');
  }
  function render(templeId) {
    if (loadState === 'loading') return '<section class="culture-guide"><p class="culture-loading">宮廟文化資料載入中…</p></section>';
    const entry = entries.get(templeId);
    if (!entry) return '<section class="culture-guide"><p class="culture-loading">文化資料尚待整理。</p></section>';
    const id = esc(templeId);
    return '<section class="culture-guide" data-culture-guide="' + id + '"><button type="button" class="culture-toggle" data-culture-toggle="' + id + '" aria-expanded="false" aria-controls="culture-' + id + '"><span>📜 宮廟文化與歷史</span><span class="culture-chevron" aria-hidden="true">⌄</span></button><div id="culture-' + id + '" class="culture-content" hidden><p class="culture-status">文化資料研究初稿・待審核</p>' + fields(entry) + '<section class="culture-field"><h4>參考資料來源</h4>' + sources(entry) + '</section></div></section>';
  }
  document.addEventListener('click', event => { const button = event.target.closest('[data-culture-toggle]'); if (!button) return; const content = document.getElementById('culture-' + button.dataset.cultureToggle); if (!content) return; const expanded = button.getAttribute('aria-expanded') === 'true'; button.setAttribute('aria-expanded', String(!expanded)); content.hidden = expanded; });
  fetch('./temple_culture.json', { cache: 'no-store' }).then(response => response.ok ? response.json() : Promise.reject()).then(data => { if (!Array.isArray(data.entries)) throw new Error(); entries = new Map(data.entries.map(entry => [entry.templeId, entry])); loadState = 'ready'; document.dispatchEvent(new CustomEvent('mazu-culture-ready')); }).catch(() => { loadState = 'unavailable'; document.dispatchEvent(new CustomEvent('mazu-culture-ready')); });
  window.mazuCultureGuide = { render };
})();
