(() => {
  const defaults = Object.freeze({
    reminderRadius: 300,
    reminderRearmRadius: 350,
    reminderRearmDelayMs: 60000,
    checkinRadius: 50,
    maxAccuracy: 30,
    maxLocationAgeMs: 30000
  });

  const hasCoordinates = point => Number.isFinite(point?.latitude) && Number.isFinite(point?.longitude);
  const distanceMetres = (coords, point) => {
    const radians = value => value * Math.PI / 180;
    const latitude = radians(point.latitude - coords.latitude);
    const longitude = radians(point.longitude - coords.longitude);
    const a = Math.sin(latitude / 2) ** 2 + Math.cos(radians(coords.latitude)) *
      Math.cos(radians(point.latitude)) * Math.sin(longitude / 2) ** 2;
    return 12742000 * Math.asin(Math.sqrt(Math.min(1, a)));
  };
  const formatDistance = value => {
    if (!Number.isFinite(value) || value < 0) return '等待有效定位';
    return value < 1000 ? `${Math.round(value)} 公尺` : `${(value / 1000).toFixed(1)} 公里`;
  };

  function validPosition(position, now = Date.now(), config = defaults) {
    const accuracy = position?.coords?.accuracy;
    const age = now - position?.timestamp;
    return Number.isFinite(position?.coords?.latitude) && Number.isFinite(position?.coords?.longitude) &&
      Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= config.maxAccuracy &&
      Number.isFinite(age) && age >= 0 && age <= config.maxLocationAgeMs;
  }

  function create(config = {}) {
    const settings = { ...defaults, ...config };
    const states = new Map();
    return {
      settings,
      reset() { states.clear(); },
      process(position, points, now = Date.now()) {
        if (!validPosition(position, now, settings)) return { valid: false, reminders: [], closest: null, inCheckinRange: null };
        const measured = (points || []).filter(hasCoordinates).map(point => ({ point, distance: distanceMetres(position.coords, point) }));
        measured.sort((a, b) => a.distance - b.distance);
        const eligible = measured.filter(item => item.distance <= settings.reminderRadius);
        const reminders = [];

        for (const item of measured) {
          const state = states.get(item.point.id) || { armed: true, outsideSince: null };
          if (item.distance > settings.reminderRearmRadius) {
            if (state.outsideSince === null) state.outsideSince = now;
            if (!state.armed && now - state.outsideSince >= settings.reminderRearmDelayMs) state.armed = true;
          } else {
            state.outsideSince = null;
          }
          states.set(item.point.id, state);
        }

        // One update may acknowledge several overlapping reminder circles, but only
        // the nearest armed one creates a visible/audible reminder.
        const nearestEligible = eligible.find(item => (states.get(item.point.id) || {}).armed);
        if (nearestEligible) {
          for (const item of eligible) {
            const state = states.get(item.point.id);
            if (state?.armed) state.armed = false;
          }
          reminders.push(nearestEligible);
        }
        return {
          valid: true,
          reminders,
          closest: measured[0] || null,
          inCheckinRange: measured.find(item => item.distance <= settings.checkinRadius) || null
        };
      }
    };
  }

  window.mazuGpsStateMachine = { defaults, create, distanceMetres, formatDistance, validPosition };
})();
