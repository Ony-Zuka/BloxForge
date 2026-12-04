// The user's pace on the weekly subscription limit: each day of their week unlocks one more share.
// 15 per day: up to 15% used the first day, 30% the second... What a day leaves is kept for the next.
const fs = require('fs');

const DAY = 86400000;

// weekDay: 0 (Sunday) to 6, or null to follow the reset time Claude Code reports.
function dayOfWeek(now, resets, weekDay, weekTime) {
  let start;
  if (weekDay === null) {
    if (!resets) return 1;
    start = new Date(resets * 1000 - 7 * DAY);
    while (start > now) start.setDate(start.getDate() - 7);
  } else {
    const [h, m] = weekTime.split(':').map(Number);
    start = new Date(now);
    start.setHours(h || 0, m || 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() - weekDay + 7) % 7));
    if (start > now) start.setDate(start.getDate() - 7);
  }
  // Calendar days, the first one included. Rounding absorbs the clock change.
  return Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(start).setHours(0, 0, 0, 0)) / DAY) + 1;
}

function createBudget(file, now = () => new Date()) {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first run */ }
  let daily = 0;
  let extra = 0;
  let weekDay = null;
  let weekTime = '00:00';
  return {
    // pause: running workers are told to stop once today's share reaches this, e.g. 16 for a daily 15.
    set(o) {
      daily = Math.min(Math.max(Number(o.daily) || 0, 0), 100);
      extra = Math.max((Number(o.pause) || daily) - daily, 0);
      weekDay = [0, 1, 2, 3, 4, 5, 6].includes(o.weekDay) ? o.weekDay : null;
      weekTime = /^\d\d:\d\d$/.test(o.weekTime) ? o.weekTime : '00:00';
    },
    read(week) {
      const used = Number(week?.used_percentage ?? NaN);
      const resets = Number(week?.resets_at ?? NaN);
      if (!Number.isFinite(used) || !Number.isFinite(resets)) return;
      // Reset times within an hour are the same week. There, sessions can send an older, lower value: only rises count.
      if (s.resets !== undefined && resets < s.resets - 3600) return;
      if (s.resets !== undefined && resets <= s.resets + 3600 && used <= s.used) return;
      s = { used, resets };
      try { fs.writeFileSync(file, JSON.stringify(s)); } catch (e) { console.error('budget not saved:', e.message); }
    },
    state() {
      const time = now();
      const used = s.resets * 1000 > time ? s.used : 0; // unknown or already reset
      // The seventh day gets whatever is left: unused quota is lost at the reset.
      const day = dayOfWeek(time, s.resets, weekDay, weekTime);
      const limit = day >= 7 ? 100 : Math.min(daily * day, 100);
      const level = !daily || used < limit ? 'ok' : used < Math.min(limit + extra, 100) ? 'soft' : 'hard';
      return { used: Math.round(used), limit: daily ? limit : 0, level };
    },
  };
}

module.exports = { createBudget };
