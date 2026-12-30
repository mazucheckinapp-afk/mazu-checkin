(() => {
  'use strict';
  const paths = Object.freeze([
    ...Array.from({length:35},(_,i)=>`./images/stamps/temple_${String(i+1).padStart(2,'0')}.webp`),
    './assets/achievements/achievement_07.webp', './assets/achievements/achievement_21.webp', './assets/achievements/achievement_35.webp',
    './assets/pilgrimage-story/pilgrimage-story-template.webp', './assets/pilgrimage-story/encounter-stamp-frame.webp',
    './assets/pilgrimage-story/encounter-stamp-locked.webp', './images/experience/experience-stamp-approved.webp', './images/passport-cover-mazu-q.webp'
  ]);
  const hex = bytes => Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  async function digest(blob) { return hex(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())); }
  async function validateImage(blob) {
    try {
      if (typeof createImageBitmap === 'function') {
        const image=await createImageBitmap(blob);
        if (!image.width || !image.height) { image.close(); throw new Error(); }
        image.close();
      } else {
        await new Promise((resolve,reject)=>{const url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);img.naturalWidth&&img.naturalHeight?resolve():reject()};img.onerror=()=>{URL.revokeObjectURL(url);reject()};img.src=url});
      }
    } catch { throw new Error('固定素材圖片無法解碼。'); }
  }
  async function assetSetVersion(refs) {
    const canonical=JSON.stringify(paths.map(path=>[path,refs[path]]));
    return `sha256:${hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical)))}`;
  }
  function dataURL(blob) { return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('素材無法讀取。'));r.readAsDataURL(blob)}); }
  async function encode(load = async path => { const response=await fetch(path); if (!response.ok) throw new Error('固定素材無法讀取。'); return response.blob(); }) {
    const refs=Object.create(null), blobs=Object.create(null);
    for (const path of paths) {
      const blob=await load(path);
      if (!(blob instanceof Blob) || blob.type !== 'image/webp' || !blob.size || blob.size>12*1024*1024) throw new Error('固定素材格式不正確。');
      await validateImage(blob);
      const hash=await digest(blob); refs[path]=hash;
      if (!Object.prototype.hasOwnProperty.call(blobs,hash)) blobs[hash]=await dataURL(blob);
    }
    return {schemaVersion:1,assetSetVersion:await assetSetVersion(refs),refs,blobs};
  }
  async function decode(bundle) {
    const object=v=>v && typeof v==='object' && !Array.isArray(v);
    if (!object(bundle) || Object.keys(bundle).sort().join(',')!=='assetSetVersion,blobs,refs,schemaVersion' || bundle.schemaVersion!==1 || typeof bundle.assetSetVersion!=='string' || !/^sha256:[a-f0-9]{64}$/.test(bundle.assetSetVersion) || !object(bundle.refs) || !object(bundle.blobs)) throw new Error('固定素材版本或結構不相容。');
    if (Object.keys(bundle.refs).length!==paths.length || paths.some(path=>!Object.prototype.hasOwnProperty.call(bundle.refs,path))) throw new Error('固定素材引用不完整。');
    if (await assetSetVersion(bundle.refs)!==bundle.assetSetVersion) throw new Error('固定素材版本識別不符。');
    const used=new Set(Object.values(bundle.refs));
    if (Object.keys(bundle.blobs).length!==used.size || [...used].some(hash=>typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash)||!Object.prototype.hasOwnProperty.call(bundle.blobs,hash))) throw new Error('固定素材引用不正確。');
    const decoded=Object.create(null);
    for (const hash of used) {
      const encoded=bundle.blobs[hash];
      if (typeof encoded!=='string' || encoded.length>17*1024*1024 || !/^data:image\/webp;base64,[a-z0-9+/=]+$/i.test(encoded)) throw new Error('固定素材內容不正確。');
      const blob=await (await fetch(encoded)).blob();
      if (!blob.size || blob.size>12*1024*1024 || await digest(blob)!==hash) throw new Error('固定素材雜湊不符。');
      await validateImage(blob);
      decoded[hash]=blob;
    }
    return {schemaVersion:1,assetSetVersion:bundle.assetSetVersion,refs:{...bundle.refs},blobs:decoded};
  }
  async function openYear(year) {
    if (!Number.isInteger(year)||year<1900||year>9999 || !window.mazuJourneys) throw new Error('年度素材資料無法讀取。');
    const db=await window.mazuJourneys.open();
    const rows=await new Promise((resolve,reject)=>{const t=db.transaction('journeyMeta','readonly'),q=t.objectStore('journeyMeta').getAll();t.oncomplete=()=>resolve(q.result);t.onabort=()=>reject(t.error||new Error('年度素材資料無法讀取。'))});
    const byKey=new Map(rows.map(row=>[row.key,row])), snapshot=byKey.get(`annual-archive:${year}`), ref=byKey.get(`annual-artwork:${year}`);
    if (!ref && !(snapshot && Object.prototype.hasOwnProperty.call(snapshot,'artworkVersion'))) return {status:snapshot?'legacy':'none',version:null,url:path=>path,dispose:()=>{}};
    if (!snapshot || !ref || ref.kind!=='annual-artwork'||ref.schemaVersion!==1||ref.year!==year||!/^sha256:[a-f0-9]{64}$/.test(ref.version)||Object.keys(ref).sort().join(',')!=='key,kind,schemaVersion,version,year'||(Object.prototype.hasOwnProperty.call(snapshot,'artworkVersion')&&snapshot.artworkVersion!==ref.version)) throw new Error('此年度保存的素材引用缺失或不一致，資料未變更。');
    const set=byKey.get(`fixed-asset-set:${ref.version}`);
    if(!set || set.kind!=='fixed-asset-set'||set.schemaVersion!==1||set.version!==ref.version||Object.keys(set).sort().join(',')!=='key,kind,refs,schemaVersion,version'||!set.refs||typeof set.refs!=='object'||Array.isArray(set.refs)||Object.keys(set.refs).length!==paths.length||paths.some(path=>!Object.prototype.hasOwnProperty.call(set.refs,path))||await assetSetVersion(set.refs)!==ref.version) throw new Error('此年度保存的素材集合缺失或不一致，資料未變更。');
    const blobs=new Map();
    for(const hash of new Set(Object.values(set.refs))) {
      if(typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash))throw new Error('此年度素材引用損毀，資料未變更。');
      const item=byKey.get(`fixed-asset-blob:${hash}`);
      if(!item||item.kind!=='fixed-asset-blob'||item.schemaVersion!==1||item.hash!==hash||Object.keys(item).sort().join(',')!=='blob,hash,key,kind,schemaVersion'||!(item.blob instanceof Blob)||item.blob.type!=='image/webp'||!item.blob.size||item.blob.size>12*1024*1024||await digest(item.blob)!==hash) throw new Error('此年度保存的素材缺失或損毀，資料未變更。');
      await validateImage(item.blob); blobs.set(hash,item.blob);
    }
    const urls=new Map();let disposed=false;
    return {status:'saved',version:ref.version,url(path){if(disposed||!Object.prototype.hasOwnProperty.call(set.refs,path))throw new Error('年度素材引用無效。');const hash=set.refs[path];if(!urls.has(hash))urls.set(hash,URL.createObjectURL(blobs.get(hash)));return urls.get(hash)},dispose(){if(disposed)return;disposed=true;for(const url of urls.values())URL.revokeObjectURL(url);urls.clear()}};
  }
  window.mazuFixedAssetCodec = Object.freeze({paths,encode,decode,openYear});
})();
