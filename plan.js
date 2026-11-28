// Reads a game's forge/plan.json. The file is written by agents or by hand: trust nothing in it.
const STATUSES = ['todo', 'doing', 'done'];

const str = (value, max, fallback = '') => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback);

// Returns { goal, milestones, items } or { error }.
function parsePlan(text) {
  let data;
  try { data = JSON.parse(text.replace(/^﻿/, '')); } catch { return { error: 'forge/plan.json is not valid JSON.' }; }
  if (!Array.isArray(data?.items)) return { error: 'forge/plan.json needs an "items" list.' };
  const items = data.items.slice(0, 500).filter((i) => str(i?.title, 200)).map((i) => ({
    title: str(i.title, 200),
    area: str(i.area, 40, 'Other'),
    kind: str(i.kind, 40, 'Item'),
    milestone: str(i.milestone, 80, 'Other'),
    status: STATUSES.includes(i.status) ? i.status : 'todo',
    details: str(i.details, 2000),
  }));
  // Listed milestones first and in order, then any an item names without listing it.
  const listed = (Array.isArray(data.milestones) ? data.milestones : []).map((m) => str(m, 80)).filter(Boolean);
  const milestones = [...new Set([...listed, ...items.map((i) => i.milestone)])].slice(0, 100);
  return { goal: str(data.goal, 200, 'No goal set'), milestones, items };
}

// Only finished items count: "doing" is worth nothing until it is done.
function progress(items) {
  const done = items.filter((i) => i.status === 'done').length;
  const doing = items.filter((i) => i.status === 'doing').length;
  // Rounded down, so 100% means everything.
  return { done, doing, total: items.length, percent: items.length ? Math.floor((done * 100) / items.length) : 0 };
}

if (typeof module !== 'undefined') module.exports = { parsePlan, progress };
