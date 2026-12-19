(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.mazuAchievements = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const FORMAL_COUNT = 35;
  const CORE = Object.freeze([
    { id: 'temple_01', name: '大甲鎮瀾宮', city: '臺中市', district: '大甲區', dataName: '鎮瀾宮' },
    { id: 'temple_16', name: '彰化南瑤宮', city: '彰化縣', district: '彰化市' },
    { id: 'temple_28', name: '西螺福興宮', city: '雲林縣', district: '西螺鎮' },
    { id: 'temple_32', name: '新港奉天宮', city: '嘉義縣', district: '新港鄉' },
    { id: 'temple_33', name: '北斗奠安宮', city: '彰化縣', district: '北斗鎮' },
    { id: 'temple_34', name: '彰化天后宮', city: '彰化縣', district: '彰化市' },
    { id: 'temple_35', name: '清水朝興宮', city: '臺中市', district: '清水區' }
  ]);
  const DEFINITIONS = Object.freeze([
    { id: 'classic', title: '經典巡禮', target: 7, asset: './assets/achievements/achievement_07.webp', colour: '#9b3c39', greeting: '恭喜完成七間經典宮廟巡禮，留下珍貴的文化探索足跡。' },
    { id: 'free', title: '自由巡禮', target: 21, asset: './assets/achievements/achievement_21.webp', colour: '#25558f', greeting: '恭喜完成21間宮廟巡禮，探索更多臺灣宮廟文化。' },
    { id: 'master', title: '巡禮達人', target: 35, asset: './assets/achievements/achievement_35.webp', colour: '#a87813', greeting: '恭喜完成全部35間宮廟巡禮，為這段文化旅程留下圓滿的紀念。' }
  ]);
  function formalIds(temples) { return new Set((Array.isArray(temples) ? temples : []).map(t => t.id).filter(id => /^temple_(?:0[1-9]|[12][0-9]|3[0-5])$/.test(id))); }
  function validIds(records, allowed) {
    const values = records instanceof Map ? records.values() : Array.isArray(records) ? records : [];
    return new Set([...values].filter(v => v && v.verified === true && !v.deleted && allowed.has(v.id || v.templeId)).map(v => v.id || v.templeId));
  }
  function calculate(temples, records) {
    const allowed = formalIds(temples), complete = validIds(records, allowed);
    const coreDone = CORE.filter(item => complete.has(item.id)).map(item => item.id);
    const formalDone = complete.size;
    return {
      formalDone, complete, coreDone,
      achievements: DEFINITIONS.map(def => {
        const current = def.id === 'classic' ? coreDone.length : Math.min(formalDone, def.target);
        return { ...def, current, unlocked: current >= def.target };
      })
    };
  }
  function verifyCore(temples) {
    const map = new Map((temples || []).map(t => [t.id, t]));
    return CORE.map(item => {
      const temple = map.get(item.id);
      return Boolean(temple && temple.city === item.city && temple.district === item.district && (temple.name === item.name || temple.name === item.dataName));
    }).every(Boolean);
  }
  return { FORMAL_COUNT, CORE, DEFINITIONS, calculate, verifyCore };
});
