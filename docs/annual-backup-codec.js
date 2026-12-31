(() => {
  'use strict';
  const isYear = year => Number.isInteger(year) && year >= 1900 && year <= 9999;
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const imageType = type => /^image\/(?:jpeg|png|webp)$/i.test(type || '');
  const blobToData = blob => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('年度快照照片無法讀取。'));
    reader.readAsDataURL(blob);
  });
  async function encode(value, depth = 0) {
    if (depth > 40) throw new Error('年度快照結構過深。');
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return { t: 'value', v: value };
    if (typeof value === 'number' && Number.isFinite(value)) return { t: 'value', v: value };
    if (value instanceof Blob) {
      if (!imageType(value.type) || value.size <= 0 || value.size > 12 * 1024 * 1024) throw new Error('年度快照含有無法安全備份的照片。');
      return { t: 'image', v: await blobToData(value) };
    }
    if (Array.isArray(value)) { const result=[]; for(const item of value)result.push(await encode(item,depth+1)); return {t:'array',v:result}; }
    if (object(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
      const entries = [];
      for (const key of Object.keys(value).sort()) entries.push([key, await encode(value[key], depth + 1)]);
      return { t: 'object', v: entries };
    }
    throw new Error('年度快照含有此版本無法安全備份的資料。');
  }
  async function decode(node, depth = 0) {
    if (depth > 40 || !object(node) || Object.keys(node).sort().join(',') !== 't,v') throw new Error('年度快照備份格式不正確。');
    if (node.t === 'value' && (node.v === null || typeof node.v === 'string' || typeof node.v === 'boolean' || (typeof node.v === 'number' && Number.isFinite(node.v)))) return node.v;
    if (node.t === 'image') {
      if (typeof node.v !== 'string' || !/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(node.v) || node.v.length > 17 * 1024 * 1024) throw new Error('年度快照照片格式不正確。');
      const blob = await (await fetch(node.v)).blob();
      if (!imageType(blob.type) || !blob.size || blob.size > 12 * 1024 * 1024) throw new Error('年度快照照片格式不正確。');
      return blob;
    }
    if (node.t === 'array' && Array.isArray(node.v)) { const result=[]; for(const item of node.v)result.push(await decode(item,depth+1)); return result; }
    if (node.t === 'object' && Array.isArray(node.v)) {
      const result = Object.create(null), seen = new Set();
      for (const entry of node.v) {
        if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'string' || seen.has(entry[0]) || ['__proto__','constructor','prototype'].includes(entry[0])) throw new Error('年度快照欄位格式不正確。');
        seen.add(entry[0]); result[entry[0]] = await decode(entry[1], depth + 1);
      }
      return result;
    }
    throw new Error('年度快照備份格式不正確。');
  }
  function validateRow(row) {
    if (!object(row) || !isYear(row.year) || row.key !== `annual-archive:${row.year}` || row.kind !== 'annual-archive' || row.schemaVersion !== 1 || !['archived','unsealed'].includes(row.status)) throw new Error('年度快照資料格式不正確。');
    const validSide = side => side === null || (object(side) && Object.prototype.hasOwnProperty.call(side, 'photo') && (side.photo === null || (side.photo instanceof Blob && imageType(side.photo.type) && side.photo.size > 0 && side.photo.size <= 12 * 1024 * 1024)));
    if (!object(row.story) || !Object.prototype.hasOwnProperty.call(row.story, 'departure') || !Object.prototype.hasOwnProperty.call(row.story, 'encounter') || !validSide(row.story.departure) || !validSide(row.story.encounter) || !Array.isArray(row.visits) || !Array.isArray(row.formalTempleIds) || !Array.isArray(row.lifetimeAchievements)) throw new Error('年度快照內容不完整。');
    if (typeof row.firstArchivedAt !== 'string' || !Number.isFinite(Date.parse(row.firstArchivedAt)) || typeof row.lastArchivedAt !== 'string' || !Number.isFinite(Date.parse(row.lastArchivedAt)) || !['manual','auto'].includes(row.archiveMethod)) throw new Error('年度快照封存資訊不正確。');
    return row;
  }
  async function encodeArchive(row) { return encode(validateRow(row)); }
  async function decodeArchive(node) { return validateRow(await decode(node)); }
  function validateStory(row) {
    if (!object(row) || !isYear(row.year) || row.key !== `pilgrimage-story:${row.year}` || row.kind !== 'pilgrimage-story' || row.schemaVersion !== 1 || typeof row.createdAt !== 'string' || typeof row.updatedAt !== 'string') throw new Error('年度紀錄格式不正確。');
    for (const name of ['departure', 'encounter']) {
      const side = row[name];
      if (side != null && (!object(side) || (side.photo != null && (!(side.photo instanceof Blob) || !imageType(side.photo.type))))) throw new Error('年度紀錄照片格式不正確。');
    }
    return row;
  }
  async function encodeStory(row) { return encode(validateStory(row)); }
  async function decodeStory(node) { return validateStory(await decode(node)); }
  function validateSettings(row) {
    if (!object(row) || row.key !== 'annual-archive-settings' || typeof row.enabled !== 'boolean' || Object.keys(row).some(k => !['key','enabled'].includes(k))) throw new Error('年度封存設定格式不正確。');
    return { key: row.key, enabled: row.enabled };
  }
  function validateClock(row) {
    if (!object(row) || row.key !== 'annual-archive-clock' || !isYear(row.highestYear) || Object.keys(row).some(k => !['key','highestYear'].includes(k))) throw new Error('年度高水位資料格式不正確。');
    return { key: row.key, highestYear: row.highestYear };
  }
  function validateHome(row) {
    if(!object(row)||row.key!=='home-pilgrimage-story:v1'||row.kind!=='home-pilgrimage-story'||row.schemaVersion!==1||typeof row.revision!=='string'||!row.revision||!Object.prototype.hasOwnProperty.call(row,'departure')||!Object.prototype.hasOwnProperty.call(row,'encounter')) throw new Error('首頁照片備份資料不正確。');
    for(const side of ['departure','encounter']) {const value=row[side];if(value!==null&&(!object(value)||!Object.prototype.hasOwnProperty.call(value,'photo')||(value.photo!==null&&(!(value.photo instanceof Blob)||!imageType(value.photo.type)||!value.photo.size||value.photo.size>12*1024*1024))))throw new Error('首頁照片備份資料不正確。');}
    return row;
  }
  async function encodeHome(row){return encode(validateHome(row));}
  async function decodeHome(node){return validateHome(await decode(node));}
  window.mazuAnnualBackupCodec = { encodeArchive, decodeArchive, encodeStory, decodeStory, encodeHome, decodeHome, validateSettings, validateClock };
})();
