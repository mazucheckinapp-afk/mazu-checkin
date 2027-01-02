(() => {
  'use strict';
  const W=840,H=1192,RED='#A5302D',GOLD='#D5AD60',PAPER='#FCF3E1',BROWN='#79563E';
  const image=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('紀念冊圖片無法讀取，未產生 PDF。'));img.src=src});
  const loadBlob=async (blob,urls)=>{const url=URL.createObjectURL(blob);urls.push(url);return image(url)};
  function page(template){const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const g=canvas.getContext('2d');g.fillStyle=PAPER;g.fillRect(0,0,W,H);if(template){g.save();g.globalAlpha=.32;g.drawImage(template,0,template.height*.79,template.width,template.height*.21,35,H-170,W-70,130);g.restore()}g.strokeStyle=GOLD;g.lineWidth=3;g.strokeRect(32,32,W-64,H-64);return {canvas,g}}
  function text(g,str,x,y,size=27,color=BROWN,align='left',bold=false){g.fillStyle=color;g.textAlign=align;g.font=`${bold?'bold ':''}${size}px sans-serif`;g.fillText(str,x,y)}
  function heading(g,str,sub=''){text(g,str,65,105,39,RED,'left',true);g.strokeStyle=GOLD;g.lineWidth=2;g.beginPath();g.moveTo(65,123);g.lineTo(W-65,123);g.stroke();if(sub)text(g,sub,65,160,24,BROWN)}
  function wrap(g,value,width){const lines=[];for(const para of String(value||'').replace(/\r\n/g,'\n').split('\n')){let line='';for(const ch of Array.from(para)){const next=line+ch;if(line&&g.measureText(next).width>width){lines.push(line);line=ch}else line=next}lines.push(line)}return lines}
  function fitPhoto(img, maxWidth, maxHeight) {
    const scale=Math.min(maxWidth/img.naturalWidth,maxHeight/img.naturalHeight);
    return {w:img.naturalWidth*scale,h:img.naturalHeight*scale};
  }
  function storyBoard(photos) {
    const canvas=document.createElement('canvas');
    canvas.width=1199; canvas.height=920;
    const g=canvas.getContext('2d');
    const entries=Object.values(photos);
    for (const [i,entry] of entries.entries()) {
      const img=entry.image;
      const {w,h}=fitPhoto(img,entries.length===1?1080:545,840);
      const x=canvas.width/2+(i-(entries.length-1)/2)*585-w/2;
      const y=(canvas.height-h)/2;
      g.fillStyle='#fffefb';g.fillRect(x-12,y-12,w+24,h+24);
      g.drawImage(img,x,y,w,h);
    }
    return canvas;
  }
  async function createStoryPdf(book) {
    const layout = window.mazuStoryLayout;
    const pdf = new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
    const [cover,background] = await Promise.all([image(layout.cover),image(layout.background)]);
    const width=1055,height=1491,left=107,right=948,top=153,bottom=1260;
    const canvas=document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    const g=canvas.getContext('2d');
    const family='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    let pages=0, y=top, headingText='', occupied=false;

    function font(size, bold=false) { g.font=(bold?'bold ':'')+size+'px '+family; }
    function write(value,x,baseline,size,colour=BROWN,bold=false,align='left') {
      font(size,bold); g.textAlign=align; g.fillStyle=colour; g.fillText(value,x,baseline);
    }
    function fittedImage(img,x,y,w,h) {
      const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
      const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
      g.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
    }
    function finish(inner=true) {
      if (pages) pdf.addPage();
      if (inner) {
        pdf.addImage(backgroundData,'JPEG',0,0,210,297,'story-background','FAST');
        write(String(pages+1),width/2,1414,23,BROWN,false,'center');
      }
      pdf.addImage(inner?canvas:canvas.toDataURL('image/jpeg',.92),inner?'PNG':'JPEG',0,0,210,297,undefined,'FAST');
      pages++;
      g.clearRect(0,0,width,height);
      y=top; occupied=false;
    }
    function headingLines(title) {
      font(39,true);
      return wrap(g,title,right-left);
    }
    function heading(title,lines=headingLines(title)) {
      if (occupied) y+=24;
      for (const line of lines) {
        write(line,left,y+39,39,RED,true);
        y+=51;
      }
      g.fillStyle=GOLD; g.fillRect(left,y+2,68,3);
      y+=27;
    }
    function fit(needed) {
      if (y+needed<=bottom) return;
      if (!occupied) throw Error('紀念冊內容超出可用頁面。');
      finish();
      heading(headingText+'（續）');
      if (y+needed>bottom) throw Error('紀念冊內容超出可用頁面。');
    }
    function paragraph(value) {
      font(31);
      const lines=wrap(g,value,right-left);
      for (const line of lines) {
        fit(43);
        write(line,left,y+31,31);
        y+=43;
        occupied=true;
      }
      y+=14;
    }
    const photoGroups = new Map();
    async function loadPhotos(block) {
      const items=block.items;
      const maxWidth=items.length===2 ? 392 : 600;
      const maxHeight=items.length===2 ? 365 : 465;
      const photos=await Promise.all(items.map(async item=>{
        const url=URL.createObjectURL(item.entry.photo);
        try {
          const img=await image(url);
          return {img,label:item.label,...fitPhoto(img,maxWidth,maxHeight)};
        } finally { URL.revokeObjectURL(url); }
      }));
      photoGroups.set(block,{photos,height:Math.max(...photos.map(item=>item.h))});
    }
    function photos(block) {
      const {photos,height}=photoGroups.get(block);
      fit(height+92);
      for (const [i,item] of photos.entries()) {
        const {w,h,img}=item;
        const x=width/2+(i-(photos.length-1)/2)*418-w/2;
        const top=y+47+(height-h)/2;
        g.fillStyle='#e4cda7'; g.fillRect(x-9,top-9,w+18,h+18);
        g.fillStyle='#fffefb'; g.fillRect(x-7,top-7,w+14,h+14);
        g.drawImage(img,x,top,w,h);
        write(item.label,x+w/2,top-18,27,RED,true,'center');
      }
      y+=height+92;
      occupied=true;
      photoGroups.delete(block);
    }
    async function grid(items, encounter=false) {
      const columns=encounter?3:5;
      const cell=(right-left)/columns;
      const size=encounter?177:100;
      for (let i=0;i<items.length;i+=columns) {
        const row=items.slice(i,i+columns);
        font(25);
        const labels=row.map(item=>wrap(g,item.label,cell-14));
        const needed=size+33+Math.max(...labels.map(lines=>lines.length))*34;
        fit(needed);
        for (const [j,item] of row.entries()) {
          const x=width/2+(j-(row.length-1)/2)*cell;
          if (encounter) {
            const stamp=document.createElement('canvas');
            stamp.width=stamp.height=1024;
            await window.mazuEncounterRenderer.drawRecord(stamp,item.record);
            g.drawImage(stamp,x-size/2,y,size,size);
          } else fittedImage(await image(item.src),x-size/2,y,size,size);
          labels[j].forEach((line,k)=>write(line,x,y+size+30+k*34,25,BROWN,false,'center'));
        }
        y+=needed;
        occupied=true;
      }
    }
    function firstHeight(block) {
      if (block.type==='photos') return photoGroups.get(block).height+92;
      if (block.type==='grid') return 190;
      if (block.type==='stamps') return 290;
      return 86;
    }

    // Encode the already loaded bitmap once. Passing its URL to jsPDF
    // would make it request the source again when running offline.
    fittedImage(background,0,0,width,height);
    const backgroundData=canvas.toDataURL('image/jpeg',.94);
    g.clearRect(0,0,width,height);
    fittedImage(cover,0,0,width,height);
    write(book.year+' 年',width/2,143,57,'#93612e',true,'center');
    write(layout.title,width/2,246,82,'#842d23',true,'center');
    write(layout.subtitle,width/2,322,46,'#843e2a',false,'center');
    write(layout.tagline,width/2,395,34,'#76462d',false,'center');
    finish(false);
    for (const section of layout.sections(book)) {
      for (const block of section.blocks) if (block.type==='photos') await loadPhotos(block);
      headingText=section.heading;
      const lines=headingLines(headingText);
      const [first,second]=section.blocks;
      // Keep a chapter heading, date and its first photo group together.
      const introduction=first?.text && second?.type==='photos' ? 57+firstHeight(second) :
        firstHeight(first)+(first.type==='photos' && second?.text ? 57 : 0);
      if (occupied && y+24+lines.length*51+27+introduction>bottom) finish();
      heading(headingText,lines);
      for (const [index,block] of section.blocks.entries()) {
        if (block.type==='photos') {
          if (section.blocks[index+1]?.text) fit(firstHeight(block)+57);
          photos(block);
        }
        else if (block.type==='grid') await grid(block.items);
        else if (block.type==='stamps') await grid(block.items,true);
        else paragraph(block.text);
      }
    }
    if (occupied) finish();
    return {blob:pdf.output('blob'),pages,filename:'我的朝聖之路-'+book.year+'.pdf'};
  }

  async function create(year,options={}){
    if (!options.legacy) {
      const book=await window.mazuJourneys.getStoryBook(year);
      if (book) return createStoryPdf(book);
    }
    if(!window.jspdf?.jsPDF)throw new Error('PDF 模組無法載入，請稍後重試。');
    const snapshot=await mazuAnnualArchiveStore.get(year);if(!snapshot)throw new Error('找不到已封存年度紀念冊。');
    const assets=await mazuFixedAssetCodec.openYear(year),urls=[];try{
      if ((snapshot.artworkVersion || null) !== assets.version) throw new Error('年度封存資料已變更，請重新產生 PDF。');
      const journeys=await mazuJourneys.list(),settings=await mazuJourneys.getPersonalSettings(),cover=await image('./assets/annual-pilgrimage-cover.webp'),template=await image(assets.url('./assets/pilgrimage-story/pilgrimage-story-template.webp')),pdf=new window.jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a5',compress:true});let pageCount=0;
      function add(canvas){if(pageCount++)pdf.addPage();pdf.addImage(canvas.toDataURL('image/jpeg',.9),'JPEG',0,0,148,210,undefined,'FAST');canvas.width=canvas.height=1}
      {const {canvas,g}=page(template);g.drawImage(cover,0,0,W,H);text(g,'媽祖智慧打卡',W/2,705,35,'#F9D998','center',true);text(g,`${year} 年`,W/2,765,49,'#F9D998','center',true);text(g,'我的年度朝聖紀念冊',W/2,825,44,'#FFF4D5','center',true);text(g,'My Pilgrimage Memories',W/2,875,25,'#F9D998','center');text(g,'從啟程到遇見，珍藏每一步的感動。',W/2,925,25,'#FFF4D5','center');const name=(settings['mazu_passport_name_v1']||'').trim();if(name)text(g,name.slice(0,30),W/2,976,27,'#FFF4D5','center');add(canvas)}
      const photos={};for(const side of ['departure','encounter']){const entry=snapshot.story?.[side];if(entry?.photo)photos[side]={image:await loadBlob(entry.photo,urls)}}const board=storyBoard(photos);
      const entries=[['departure','啟程'],['encounter','遇見']].filter(([side])=>{const e=snapshot.story?.[side];return e&&(e.photo||e.reflection||e.mood)});
      if(entries.length){let {canvas,g}=page(template);heading(g,'我的朝聖故事');let y=190;if(entries.some(([side])=>snapshot.story[side].photo)){const w=680,h=w*board.height/board.width;g.drawImage(board,(W-w)/2,y,w,h);y+=h+55}for(const [side,label] of entries){if(y>H-250){add(canvas);({canvas,g}=page(template));heading(g,'我的朝聖故事','續');y=205}text(g,label,75,y,29,RED,'left',true);y+=43;g.font='27px sans-serif';const entry=snapshot.story[side],lines=wrap(g,[entry.mood,entry.reflection].filter(Boolean).join('\n'),W-150);for(const line of lines){if(y>H-190){add(canvas);({canvas,g}=page(template));heading(g,'我的朝聖故事',label+'・續');y=205}text(g,line,75,y,27);y+=43}y+=22}add(canvas)}
      const ids=[...new Set((snapshot.formalTempleIds||[]).filter(id=>/^temple_(?:0[1-9]|[12][0-9]|3[0-5])$/.test(id)))].sort(),temples=[...journeys.flatMap(j=>j.templeSnapshot||[]),...(window.mazuPilgrimage?.getState?.().temples||[])];for(let offset=0;offset<ids.length;offset+=9){const {canvas,g}=page(template);heading(g,'我的巡禮紀念章',`年度收藏 ${ids.length}／35`);const rows=Math.ceil(Math.min(9,ids.length-offset)/3),top=195+(3-rows)*130;for(let i=0;i<ids.slice(offset,offset+9).length;i++){const id=ids[offset+i],img=await image(assets.url(`./images/stamps/${id}.webp`)),cols=Math.min(3,ids.length-offset-Math.floor(i/3)*3),x=(W-(cols*190+(cols-1)*40))/2+(i%3)*230,y=top+Math.floor(i/3)*300;g.drawImage(img,x,y,190,190);text(g,(temples.find(t=>t.id===id)?.name||'宮廟紀念章').slice(0,12),x+95,y+225,24,BROWN,'center')}add(canvas)}
      const honours=(snapshot.lifetimeAchievements||[]).filter(a=>a.unlocked).map(a=>mazuAchievements.DEFINITIONS.find(d=>d.id===a.id)).filter(Boolean),hasEncounter=snapshot.status==='archived'&&snapshot.story?.encounter?.photo instanceof Blob;
      if(honours.length){const {canvas,g}=page(template);heading(g,'朝聖的榮耀與感動','成就為封存當時的累積成果');let i=0;for(const def of honours){const img=await image(assets.url(def.asset)),cols=Math.min(2,honours.length-Math.floor(i/2)*2),x=(W-(cols*250+(cols-1)*80))/2+(i%2)*330,y=205+Math.floor(i/2)*350;g.drawImage(img,x,y,250,250);text(g,def.title+'（累積成就）',x+125,y+285,23,BROWN,'center');i++}add(canvas)}
      if(hasEncounter){const {canvas,g}=page(template);heading(g,'朝聖的榮耀與感動','年度相遇紀念章');const stamp=document.createElement('canvas');stamp.width=stamp.height=1024;if(!window.mazuEncounterRenderer?.draw)throw new Error('相遇紀念章圖片模組無法載入。');await window.mazuEncounterRenderer.draw(stamp,snapshot.story.encounter.photo,snapshot.stampTransform||{x:0,y:0,scale:1},assets.url('./assets/pilgrimage-story/encounter-stamp-frame.webp'));const size=360,x=(W-size)/2,y=345;g.drawImage(stamp,x,y,size,size);text(g,'年度相遇紀念章',W/2,y+size+48,27,BROWN,'center');add(canvas)}
      {const {canvas,g}=page(template);g.fillStyle=RED;g.fillRect(0,0,W,H);g.strokeStyle=GOLD;g.lineWidth=7;g.strokeRect(38,38,W-76,H-76);text(g,'一站一印・平安同行',W/2,520,43,'#F9D998','center',true);text(g,'願每一次啟程，都有美好的遇見',W/2,600,29,'#FFF4D5','center');add(canvas)}
      return {blob:pdf.output('blob'),pages:pageCount,filename:`媽祖年度朝聖紀念冊-${year}.pdf`};
    }finally{assets.dispose();urls.forEach(url=>URL.revokeObjectURL(url))}
  }
  window.mazuAnnualAlbumPdf=Object.freeze({create});
})();
