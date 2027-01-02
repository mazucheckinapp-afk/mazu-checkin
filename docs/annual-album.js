(() => {
  'use strict';
  const store=window.mazuAnnualArchiveStore;
  if(!store?.editingTestGate())return;
  const e=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
  const images=[], statusId='annualAlbumStatus';let artwork=null, dialog=null, busy=false, epoch=0;
  window.mazuAnnualAlbumBusy=()=>busy;
  function cleanup(){epoch++;for(const url of images.splice(0))URL.revokeObjectURL(url);artwork?.dispose();artwork=null;}
  function photo(blob){const url=URL.createObjectURL(blob);images.push(url);return url}
  function addImage(parent,src,alt){const img=e('img');img.src=src;img.alt=alt;img.loading='lazy';parent.append(img);return img}
  function storyPhotos(items) {
    const group=e('div','story-photo-group');
    for (const item of items) {
      const figure=e('figure','story-photo-card');
      const frame=e('div','story-photo-frame');
      addImage(frame,photo(item.entry.photo),item.label);
      figure.append(frame,e('figcaption','',item.label));
      group.append(figure);
    }
    return group;
  }
  async function readAlbum(year){
    cleanup();const token=epoch, snapshot=await store.get(year);if(!snapshot)throw new Error('找不到年度封存紀念冊。');
    const assets=await window.mazuFixedAssetCodec.openYear(year);if(token!==epoch){assets.dispose();return}artwork=assets;
    const journeys=await window.mazuJourneys.list(),settings=await window.mazuJourneys.getPersonalSettings();if(token!==epoch)return;
    if(!dialog){dialog=e('dialog','album-reader');dialog.setAttribute('aria-label','我的年度朝聖紀念冊');document.body.append(dialog);dialog.addEventListener('close',cleanup)}
    const body=e('div','album-reader-body'),close=e('button','album-close','關閉紀念冊');close.type='button';close.onclick=()=>dialog.close();body.append(close);
    const cover=e('section','album-cover');cover.append(e('p','album-brand','媽祖智慧打卡'),e('h2','',String(year)+' 年'),e('h3','','我的年度朝聖紀念冊'),e('p','album-english','My Pilgrimage Memories'),e('p','','從啟程到遇見，珍藏每一步的感動。'));const name=(settings['mazu_passport_name_v1']||'').trim();if(name)cover.append(e('p','album-name',name));body.append(cover);
    if(assets.status==='legacy')body.append(e('p','album-note','此年度原始素材版本未記錄，使用可取得的相容素材。'));
    const story=e('section','album-story');story.append(e('h2','','我的朝聖故事'));
    const original = ['departure','encounter'].filter(side=>snapshot.story?.[side]?.photo instanceof Blob)
      .map(side=>({entry:snapshot.story[side],label:sides[side]}));
    if (original.length) story.append(storyPhotos(original));
    for(const side of ['departure','encounter']){const row=snapshot.story?.[side];if(row?.mood||row?.reflection){const card=e('article','album-reflection');card.append(e('h3','',side==='departure'?'啟程':'遇見'));if(row.mood)card.append(e('p','',row.mood));if(row.reflection)card.append(e('p','album-text',row.reflection));story.append(card)}}body.append(story);
    const ids=[...new Set((snapshot.formalTempleIds||[]).filter(id=>/^temple_(?:0[1-9]|[12][0-9]|3[0-5])$/.test(id)))].sort();if(ids.length){const sec=e('section','album-stamps');sec.append(e('h2','','我的巡禮紀念章'),e('p','',`年度收藏 ${ids.length}／35`));const grid=e('div','album-grid');for(const id of ids){const card=e('article','album-stamp'),temple=[...journeys.flatMap(j=>j.templeSnapshot||[]),...(window.mazuPilgrimage?.getState?.().temples||[])].find(t=>t.id===id);addImage(card,assets.url(`./images/stamps/${id}.webp`),`${temple?.name||'宮廟'}紀念章`);card.append(e('p','',temple?.name||'宮廟紀念章')); grid.append(card)}sec.append(grid);body.append(sec)}
    const unlocked=(snapshot.lifetimeAchievements||[]).filter(v=>v.unlocked);const encounter=snapshot.status==='archived'&&snapshot.story?.encounter?.photo instanceof Blob; if(unlocked.length||encounter){const sec=e('section','album-honours');sec.append(e('h2','','朝聖的榮耀與感動'));const grid=e('div','album-grid');for(const row of unlocked){const def=window.mazuAchievements.DEFINITIONS.find(d=>d.id===row.id);if(!def)continue;const card=e('article','album-stamp');addImage(card,assets.url(def.asset),def.title);card.append(e('p','',`${def.title}（累積成就）`));grid.append(card)}if(encounter){const card=e('article','album-stamp'),canvas=e('canvas');canvas.width=canvas.height=1024;card.append(canvas);grid.append(card);if(!window.mazuEncounterRenderer?.draw)throw new Error('相遇紀念章圖片模組無法載入。');await window.mazuEncounterRenderer.draw(canvas,snapshot.story.encounter.photo,snapshot.stampTransform||{x:0,y:0,scale:1},assets.url('./assets/pilgrimage-story/encounter-stamp-frame.webp'));if(token!==epoch)return;card.append(e('p','','年度相遇紀念章'))}if(grid.childNodes.length){sec.append(grid);body.append(sec)}}
    if(token!==epoch)return;dialog.replaceChildren(body);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
  }
  function showPdf(result,action){
    const url=URL.createObjectURL(result.blob), box=e('dialog','album-pdf-dialog');box.setAttribute('aria-label','預覽年度紀念冊 PDF');const title=e('h2','','年度紀念冊 PDF'),note=e('p','album-note','PDF 已產生。手機若無法在此預覽，可開啟 PDF 檢視。'),frame=e('iframe','album-pdf-frame');frame.title='年度紀念冊 PDF 預覽';frame.src=url;const link=e('a','album-pdf-link','開啟 PDF 檢視');link.href=url;link.target='_blank';link.rel='noopener';const save=e('button','album-year','儲存 PDF'),share=e('button','album-year','分享 PDF'),close=e('button','album-year','關閉'),status=e('p','album-note');status.setAttribute('role','status');
    save.onclick=()=>{const a=document.createElement('a');a.href=url;a.download=result.filename;document.body.append(a);a.click();a.remove();status.textContent='已提出下載，請確認瀏覽器或「檔案」中的儲存結果。'};
    share.onclick=async()=>{try{const file=new File([result.blob],result.filename,{type:'application/pdf'});if(!navigator.share||!navigator.canShare?.({files:[file]})){status.textContent='此裝置不支援分享 PDF，請使用儲存 PDF。';return}await navigator.share({files:[file],title:'我的年度朝聖紀念冊'});status.textContent='已開啟系統分享，請確認所選操作。'}catch(error){status.textContent=error.name==='AbortError'?'已取消分享。':'無法分享，請改用儲存 PDF。'}};
    close.onclick=()=>box.close();box.addEventListener('close',()=>{box.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)},{once:true});box.append(title,note,frame,link,save,share,close,status);document.body.append(box);box.showModal();(action==='share'?share:save).focus();
  }
  const journeys = window.mazuJourneys;
  const sides = {departure:'啟程',encounter:'遇見'};
  const date = value => value && Number.isFinite(Date.parse(value)) ?
    new Date(value).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'}) : '日期未記錄';
  const stampPath = id => './images/stamps/'+id+'.webp';
  const title = '我的朝聖之路';
  const subtitle = 'My Pilgrimage Story';
  const tagline = '從啟程到遇見，珍藏每一步的感動。';
  const cover = './assets/annual-pilgrimage-story-cover.webp';
  const background = './assets/annual-pilgrimage-story-page-background.webp';

  function sections(book) {
    const result = [];
    const make = heading => {
      const blocks = [];
      result.push({heading,blocks});
      return blocks;
    };
    const representative = side => book.chapters.find(c=>c.journeyId===book.representative[side])?.photos[side];
    const photos = (blocks,entries) => {
      const items = entries.filter(([,entry])=>entry?.photo).map(([side,entry])=>({label:sides[side],entry}));
      if (items.length) blocks.push({type:'photos',items});
      for (const [side,entry] of entries) {
        if (!entry?.photo) blocks.push({text:sides[side]+'照片未記錄'});
        if (entry?.mood || entry?.reflection) blocks.push({text:sides[side]+' ｜ '+[entry.mood,entry.reflection].filter(Boolean).join('\n')});
      }
    };
    const templeName = value => value && !/^temple_\d+$/i.test(value) ? value : '宮廟紀念章';
    const prologue = make('年度序章・我們啟程了');
    prologue.push({text:book.year+' 年・'+book.chapters.length+' 趟巡禮・'+book.stampCount+' 枚相遇章'});
    photos(prologue,[['departure',representative('departure')]]);
    const names = new Map();
    for (const [i,c] of book.chapters.entries()) {
      const blocks = make('第 '+(i+1)+' 趟・'+c.name);
      blocks.push({text:'開始 '+date(c.startedAt)+'　封存 '+date(c.archivedAt)});
      photos(blocks,[['departure',c.photos.departure],['encounter',c.photos.encounter]]);
      const achievements=window.mazuAchievements.DEFINITIONS.filter(a=>c.achievements.includes(a.id)).map(a=>a.title);
      blocks.push({text:'有效宮廟 '+c.ids.length+' 間'+(achievements.length?'・'+achievements.join('、'):'')});
      if (!c.visits.length) blocks.push({text:'尚無打卡紀錄'});
      for (const v of c.visits) {
        if (v.counted) names.set(v.id,templeName(v.name));
        blocks.push({text:date(v.time)+'　'+templeName(v.name)+(v.counted?'':'（年度未計入）')+(v.reflection?'\n'+v.reflection:'')});
      }
      if (c.ids.length) blocks.push({type:'grid',items:c.ids.map(id=>({src:stampPath(id),label:names.get(id)||'宮廟紀念章'}))});
    }
    const footsteps = make('我的朝聖足跡');
    footsteps.push({text:'年度收藏 '+book.ids.length+' 間宮廟・有效打卡 '+book.visits+' 次'});
    if (book.ids.length) footsteps.push({type:'grid',items:book.ids.map(id=>({src:stampPath(id),label:names.get(id)||'宮廟紀念章'}))});
    const stamps = make('年度相遇紀念章合集');
    const stampsFound=book.chapters.filter(c=>c.stamp).map(c=>({record:c.stamp,label:date(c.archivedAt)+'・'+c.name}));
    stamps.push(stampsFound.length ? {type:'stamps',items:stampsFound} : {text:'本年度尚無相遇紀念章。'});
    photos(make('年度終章・我們相遇了'),[['encounter',representative('encounter')]]);
    return result;
  }
  window.mazuStoryLayout = Object.freeze({sections,title,subtitle,tagline,cover,background});

  async function renderBook(book, preview = false) {
    cleanup();
    const token=epoch;
    if (!dialog) {
      dialog=e('dialog','album-reader');
      dialog.setAttribute('aria-label','年度朝聖故事紀念冊');
      document.body.append(dialog);
      dialog.addEventListener('close',cleanup);
    }
    const body=e('div','album-reader-body');
    const close=e('button','album-close','關閉紀念冊');
    close.onclick=()=>dialog.close();
    body.append(close);
    if (preview) {
      const choices = e('section','album-story');
      choices.append(e('h2','','封存前預覽'));
      const selection={...book.representative};
      for (const side of Object.keys(sides)) {
        const label=e('label','',sides[side]+'代表照片');
        const select=e('select');
        select.dataset.representative=side;
        for (const [i,c] of book.chapters.entries()) if (c.photos[side]?.photo) {
          select.add(new Option('第 '+(i+1)+' 趟・'+c.name,c.journeyId));
        }
        if (!select.length) select.add(new Option('尚無照片',''));
        select.value=selection[side] || '';
        select.onchange=async()=>{
          selection[side]=select.value;
          try { await renderBook(await journeys.prepareStoryBook(book.year,selection),true); }
          catch(error) { alert(error.message); }
        };
        label.append(select);
        choices.append(label);
      }
      body.append(choices);
    }
    const front=e('section','story-cover');
    front.append(e('strong','',book.year+' 年'),e('h2','',title),e('p','',subtitle),e('p','',tagline));
    body.append(front);
    for (const section of sections(book)) {
      const card=e('section','album-story story-watercolor');
      card.append(e('h2','',section.heading));
      for (const block of section.blocks) {
        if (block.type==='photos') {
          card.append(storyPhotos(block.items));
        } else if (block.type==='grid') {
          const grid=e('div','album-grid');
          for (const item of block.items) {
            const span=e('div','album-stamp');
            addImage(span,item.src,item.label);
            span.append(e('p','',item.label));
            grid.append(span);
          }
          card.append(grid);
        } else if (block.type==='stamps') {
          const grid=e('div','album-grid');
          for (const item of block.items) {
            const figure=e('div','album-stamp'), canvas=e('canvas');
            canvas.width=canvas.height=1024;
            await window.mazuEncounterRenderer.drawRecord(canvas,item.record);
            if (token!==epoch) return;
            figure.append(canvas,e('p','',item.label));
            grid.append(figure);
          }
          card.append(grid);
        } else card.append(e('p','album-text',block.text));
      }
      body.append(card);
    }
    if (preview) {
      const confirmButton=e('button','album-archive','確認封存年度紀念冊');
      confirmButton.dataset.confirmStory='';
      confirmButton.onclick=async()=>{
        if (!confirm('確認保存 '+book.year+' 年故事紀念冊？原有故事合集將於成功後更新。')) return;
        confirmButton.disabled=true;
        try {
          await journeys.saveStoryBook(book,true);
          dialog.close();
          await refresh();
        } catch(error) { alert(error.message);confirmButton.disabled=false; }
      };
      body.append(confirmButton);
    }
    if (token!==epoch) return;
    dialog.replaceChildren(body);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }

  let refreshId=0;
  async function refresh() {
    const host=document.getElementById('annualAlbumLibrary');
    if (!host) return;
    const token=++refreshId;
    const records=await journeys.storyYears();
    if (token!==refreshId) return;
    const list=host.querySelector('[data-album-list]');
    const found=records.filter(row=>row.book || row.legacy);
    const actions=(card,row,legacy=false)=>{
      for (const [action,label] of [['read','閱讀紀念冊'],['share','分享 PDF'],['save','儲存 PDF']]) {
        const button=e('button','album-year',label);
        button.type='button';
        button.dataset.action=action;
        button.dataset.year=String(row.year);
        button.dataset.legacy=String(legacy);
        card.append(button);
      }
    };
    window.mazuCollection(list,found,{
      title:'歷年紀念冊收藏館',summary:found.length+' 本',unit:'本',empty:'尚未封存年度紀念冊。',
      render(body,rows) {
        for (const row of rows) {
          const card=e('div','album-year-card');
          if (row.book) {
            card.append(e('strong','',row.book.chapters.length+' 趟・'+row.book.stampCount+' 枚相遇章'));
            actions(card,row);
          }
          if (row.legacy) {
            card.append(e('strong','','原版年度紀念冊・保留當時的故事與照片'));
            actions(card,row,true);
          }
          body.append(card);
        }
      }
    });
    const choices=host.querySelector('[data-story-years]');
    choices.replaceChildren();
    const current=journeys.taiwanYear();
    const eligible=records.filter(row=>row.count);
    if (!eligible.length) choices.append(e('p','album-note','封存本次巡禮後，即可預覽年度故事。'));
    for (const row of eligible) {
      const button=e('button','album-archive',row.deleted?'重新建立年度紀念冊':row.book||row.legacy?'更新年度紀念冊':'封存年度巡禮');
      button.dataset.albumArchive=String(row.year);
      const card=e('div','album-year-card');
      card.append(e('strong','',row.year+' 年・'+row.count+' 趟巡禮'+(row.book||row.legacy?'・新增 '+row.added+' 趟':'')),button);
      if (row.year===current) choices.prepend(card);
      else choices.append(card);
    }
  }

  document.addEventListener('DOMContentLoaded',()=>{
    const anchor=document.getElementById('annualEncounter');
    if (!anchor) return;
    const host=e('section','annual-album-library');
    host.id='annualAlbumLibrary';
    host.innerHTML='<h2 class="collection-heading"><span>年度朝聖故事紀念冊</span><button type="button" class="collection-info" data-info="annualMemories" aria-label="年度朝聖紀念冊說明">ⓘ</button></h2><div data-story-years></div><p role="status" id="annualAlbumStatus"></p><div data-album-list></div>';
    anchor.after(host);
    const status=host.querySelector('[role=status]');
    host.addEventListener('click',async event=>{
      const btn=event.target.closest('button');
      if (!btn || busy || btn.hasAttribute('data-info')) return;
      busy=true;
      status.textContent='';
      try {
        if (btn.hasAttribute('data-album-archive')) {
          await renderBook(await journeys.prepareStoryBook(Number(btn.dataset.albumArchive)),true);
        } else if (btn.dataset.action) {
          const year=Number(btn.dataset.year);
          const legacy=btn.dataset.legacy==='true';
          if (btn.dataset.action==='read') {
            if (legacy) await readAlbum(year);
            else await renderBook(await journeys.getStoryBook(year));
          } else {
            status.textContent='正在製作 PDF，請稍候…';
            showPdf(await window.mazuAnnualAlbumPdf.create(year,{legacy}),btn.dataset.action);
            status.textContent='PDF 已準備完成。';
          }
        }
      } catch(error) { status.textContent=error.message; }
      finally { busy=false; }
    });
    const reload=()=>refresh().catch(error=>{status.textContent=error.message;});
    for (const event of ['mazu-story-books-changed','mazu-pilgrimage-story-changed','mazu-encounter-changed']) window.addEventListener(event,reload);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) reload();});
    reload();
  },{once:true});
  window.addEventListener('pagehide',cleanup);
})();
