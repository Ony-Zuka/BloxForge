// Plans accepted without asking the user, and what each worker then did. Kept by the app, outside the game folder.
const fs = require('fs');

const KEEP = 100;

function createHistory(file) {
  let plans = [];
  try { plans = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* none yet */ }
  const live = new Map(); // worker name -> its record, for this run only: names start over at each start
  let current = null; // the plan whose workers are being launched
  const save = () => {
    try { fs.writeFileSync(file, JSON.stringify(plans)); } catch (e) { console.error('plan history not saved:', e.message); }
  };
  return {
    list: (project) => plans.filter((p) => p.project === project),
    // null: a plan the user answers, not recorded.
    begin(project) {
      current = project ? { time: Date.now(), project, workers: [] } : null;
      if (!current) return;
      plans.unshift(current);
      plans.length = Math.min(plans.length, KEEP);
    },
    launched(w) {
      live.delete(w.name);
      if (!current) return;
      const { name, title, role, model, effort, reason, brief } = w;
      const record = { name, title, role, model, effort, reason, brief, status: 'running', reports: [], playtest: null };
      current.workers.push(record);
      live.set(name, record);
      save();
    },
    update(list) {
      let changed = false;
      for (const w of list) {
        const r = live.get(w.name);
        if (!r) continue;
        const report = w.summary && w.summary !== r.reports.at(-1)?.text ? { status: w.status, text: w.summary } : null;
        if (!report && r.status === w.status && r.playtest?.verdict === w.playtest?.verdict) continue;
        if (report) r.reports.push(report);
        r.status = w.status;
        r.playtest = w.playtest;
        changed = true;
      }
      if (changed) save();
    },
  };
}

module.exports = { createHistory };
