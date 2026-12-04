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
      const used = Number(week?.used_percentage ?? NaN);
      const resets = Number(week?.resets_at ?? NaN);
      if (!Number.isFinite(used) || !Number.isFinite(resets)) return;
      roll();
      // Sessions report their own last reply, so an older, lower value can arrive late: only rises count.
      // Reset times within an hour are the same week.
      if (s.window === undefined) Object.assign(s, { window: resets, high: used });
      else if (resets > s.window + 3600) {
        // A real reset starts low. Anything else only moves the baseline: better count too little than pause for nothing.
        if (used < s.high) s.spent += used;
        Object.assign(s, { window: resets, high: used });
      } else if (resets >= s.window - 3600 && used > s.high) { s.spent += used - s.high; s.high = used; }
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
