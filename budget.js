// The user's daily share of the weekly subscription limit, in points of that limit.
// Fed by what Claude Code reports to the status line, so it only moves while agents answer.
const fs = require('fs');

const MARGIN = 2; // points past the budget before running workers are told to stop

function createBudget(file, now = () => new Date()) {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first run */ }
  let limit = 0;
  const roll = () => {
    const day = now().toDateString();
    if (s.day !== day) s = { day, spent: 0 };
  };
  return {
    setLimit(value) { limit = Math.min(Math.max(Number(value) || 0, 0), 100); },
    read(week) {
      const used = week?.used_percentage;
      if (!Number.isFinite(used) || !Number.isFinite(week.resets_at)) return;
      roll();
      // Sessions report their own last reply, so an older, lower value can arrive late: only rises count.
      if (s.window === undefined) Object.assign(s, { window: week.resets_at, high: used });
      else if (week.resets_at > s.window) { s.spent += used; Object.assign(s, { window: week.resets_at, high: used }); }
      else if (week.resets_at === s.window && used > s.high) { s.spent += used - s.high; s.high = used; }
      else return;
      try { fs.writeFileSync(file, JSON.stringify(s)); } catch (e) { console.error('budget not saved:', e.message); }
    },
    state() {
      roll();
      const level = !limit || s.spent < limit ? 'ok' : s.spent < limit + MARGIN ? 'soft' : 'hard';
      return { spent: Math.round(s.spent * 10) / 10, limit, level };
    },
  };
}

module.exports = { createBudget };
