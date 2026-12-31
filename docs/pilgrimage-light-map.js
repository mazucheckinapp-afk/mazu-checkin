(() => {
  'use strict';
  const page=document.getElementById('pilgrimageMapPage'),open=document.getElementById('openPilgrimageMap'),close=document.getElementById('closePilgrimageMap');
  let latest=null,frame=null;
  function sync(detail){if(detail?.temples&&detail?.records)latest=detail;const state=latest||window.mazuPilgrimage?.getState?.();if(!state?.temples||!state?.records)return;const ids=state.temples.filter(t=>/^temple_(?:0[1-9]|[12][0-9]|3[0-5])$/.test(t.id)&&state.records.get(t.id)?.verified&&!state.records.get(t.id)?.deleted).map(t=>t.id);frame?.contentWindow?.postMessage({type:'mazu-map-collection',ids},location.origin)}
  document.addEventListener('mazu-render',event=>sync(event.detail));
  open.addEventListener('click',()=>{page.hidden=false;frame=document.createElement('iframe');frame.id='pilgrimageMapFrame';frame.title='我的朝聖足跡地圖';frame.addEventListener('load',()=>{sync();frame?.contentWindow?.postMessage({type:'mazu-map-layout'},location.origin)});frame.src='./pilgrimage-light-map.html';page.append(frame);close.focus()});
  function hide(){if(!page.hidden){page.hidden=true;frame?.remove();frame=null;open.focus()}}
  close.addEventListener('click',hide);document.querySelector('.bottom')?.addEventListener('click',event=>{if(event.target.closest('button[data-panel]'))hide()});
})();
