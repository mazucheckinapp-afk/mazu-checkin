(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.mazuAnnualArchivePolicy = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const timezone = 'Asia/Taipei';
  const yearFormat = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric' });
  const formalId = /^temple_(?:0[1-9]|[12][0-9]|3[0-5])$/;
  function taiwanYear(value) {
    if (value == null || value === '' || typeof value === 'boolean') return null;
    const date = value instanceof Date ? value : new Date(value);
    if (!Number.isFinite(date.getTime())) return null;
    const year = Number(yearFormat.format(date));
    return Number.isInteger(year) && year >= 1900 && year <= 9999 ? year : null;
  }
  function annualVisits(visits, year) {
    if (!Number.isInteger(year)) return [];
    return (Array.isArray(visits) ? visits : []).filter(visit => {
      const id = visit?.templeId || visit?.id;
      return visit?.verified === true && !visit.deleted && visit.annualTimeUncertain !== true && formalId.test(id || '') && (visit.annualAssignedYear ?? taiwanYear(visit.time)) === year;
    });
  }
  function hasPersonalContent(story) {
    if (!story || typeof story !== 'object') return false;
    const known = ['key','kind','schemaVersion','year','createdAt','updatedAt','departure','encounter','systemBlank','revision','status','userUnsealed'];
    if (Object.keys(story).some(key => !known.includes(key))) return true;
    return ['departure', 'encounter'].some(side => {
      const data = story[side];
      if (!data) return false;
      const allowed = ['photo','mood','reflection','transform','updatedAt'];
      if (Object.keys(data).some(key => !allowed.includes(key))) return true;
      return Boolean(data.photo || data.mood || data.reflection ||
        (data.transform && (data.transform.x !== 0 || data.transform.y !== 0 || data.transform.scale !== 1)));
    });
  }
  // This function only plans; callers must recheck state inside their write
  // transaction before performing any archive or creating a current draft.
  function plan({ now, lastObservedYear = null, enabled = true, stories = [], visits = [] }) {
    const currentYear = taiwanYear(now);
    if (!currentYear || (lastObservedYear != null && (!Number.isInteger(lastObservedYear) || lastObservedYear < 1900 || lastObservedYear > 9999))) {
      return { status: 'invalid-clock', currentYear: null, createCurrentDraft: false, years: [] };
    }
    if (lastObservedYear != null && currentYear < lastObservedYear) {
      return { status: 'clock-rollback', currentYear, createCurrentDraft: false, years: [] };
    }
    const years = [];
    const counts = new Map();
    for (const story of Array.isArray(stories) ? stories : []) {
      if (Number.isInteger(story?.year)) counts.set(story.year, (counts.get(story.year) || 0) + 1);
    }
    for (const story of Array.isArray(stories) ? stories : []) {
      const year = story?.year;
      if (!Number.isInteger(year) || year < 1900 || year >= currentYear) continue;
      if (story.status === 'archived' || story.userUnsealed === true) continue;
      const valid = annualVisits(visits, year);
      if (!hasPersonalContent(story) && !valid.length) continue;
      if (counts.get(year) !== 1) { if (!years.some(item => item.year === year)) years.push({ year, action: 'pending', reason: 'duplicate-year' }); continue; }
      if (story.status != null && story.status !== 'draft') { years.push({ year, action: 'pending', reason: 'unknown-status' }); continue; }
      const complete = Boolean(story.departure?.photo && story.encounter?.photo);
      years.push({ year, action: enabled && complete ? 'archive' : 'pending', reason: !enabled ? 'disabled' : !complete ? 'incomplete' : 'ready' });
    }
    const knownYears = new Set((Array.isArray(stories) ? stories : []).map(story => story?.year));
    for (const visit of Array.isArray(visits) ? visits : []) {
      const year = taiwanYear(visit?.time);
      if (!year || year >= currentYear || knownYears.has(year) || years.some(item => item.year === year)) continue;
      if (annualVisits([visit], year).length) years.push({ year, action: 'pending', reason: 'incomplete' });
    }
    years.sort((a, b) => a.year - b.year);
    return { status: 'ok', currentYear, createCurrentDraft: true, years };
  }
  return { timezone, taiwanYear, annualVisits, hasPersonalContent, plan };
});
