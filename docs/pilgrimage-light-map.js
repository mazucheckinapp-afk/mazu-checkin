(() => {
  'use strict';
  const panel=document.getElementById('stamps'),page=document.getElementById('pilgrimageMapPage'),stampTab=document.getElementById('stampCollectionTab'),mapTab=document.getElementById('pilgrimageMapTab');
  let latest=null,frame=null;
  function sync(detail){if(detail?.temples&&detail?.records)latest=detail;const state=latest||window.mazuPilgrimage?.getState?.();if(!state?.temples||!state?.records)return;const ids=state.temples.filter(t=>/^temple_(?:0[1-9]|[12][0-9]|3[0-5])$/.test(t.id)&&state.records.get(t.id)?.verified&&!state.records.get(t.id)?.deleted).map(t=>t.id);frame?.contentWindow?.postMessage({type:'mazu-map-collection',ids},location.origin)}
  document.addEventListener('mazu-render',event=>sync(event.detail));
  function selectMap(show){panel.classList.toggle('map-active',show);page.hidden=!show;stampTab.setAttribute('aria-selected',String(!show));mapTab.setAttribute('aria-selected',String(show));if(show&&!frame){frame=document.createElement('iframe');frame.id='pilgrimageMapFrame';frame.title='我的朝聖足跡地圖';frame.addEventListener('load',()=>{sync();frame?.contentWindow?.postMessage({type:'mazu-map-layout'},location.origin)});frame.src='./pilgrimage-light-map.html';page.append(frame)}else if(!show&&frame){frame.remove();frame=null}}
  stampTab.addEventListener('click',()=>selectMap(false));mapTab.addEventListener('click',()=>selectMap(true));
  window.addEventListener('mazu-panel-change',event=>{if(event.detail?.id!=='stamps'&&frame)selectMap(false)});
  document.querySelector('.bottom')?.addEventListener('click',event=>{const button=event.target.closest('button[data-panel]');if(button&&button.dataset.panel!=='stamps')selectMap(false)});
})();
