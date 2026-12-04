// node test-budget.js : pace on the weekly limit.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createBudget } = require('./budget');

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bf-')), 'b.json');
// Week from Wednesday 14:00. 2026-12-02 is a Wednesday.
let clock = new Date(2026, 11, 4, 13); // Friday
const resets = new Date(2026, 11, 9, 14) / 1000;
const make = (o) => { const b = createBudget(file, () => clock); b.set({ daily: 15, pause: 16, weekDay: 3, weekTime: '14:00', ...o }); return b; };
const at = (used, r = resets) => ({ used_percentage: used, resets_at: r });
let b = make();
b.read(undefined);
b.read(at(35));
b.read(at(30)); // an idle session's old value
b.read(at(20, resets - 7 * 86400));
assert.deepStrictEqual(b.state(), { used: 35, limit: 45, level: 'ok' });
b.read(at(45, resets + 1));
assert.strictEqual(b.state().level, 'soft');
b.read(at(46));
assert.strictEqual(make().state().level, 'hard'); // kept over a restart
clock = new Date(2026, 11, 5, 0, 1);
assert.deepStrictEqual(b.state(), { used: 46, limit: 60, level: 'ok' });
assert.strictEqual(make({ weekDay: null }).state().limit, 60); // the reported reset gives the same week
clock = new Date(2026, 11, 7, 12); // Monday, sixth day
assert.strictEqual(make({ daily: 14 }).state().limit, 84);
clock = new Date(2026, 11, 8, 12); // Tuesday, seventh: the rest
assert.strictEqual(make({ daily: 14 }).state().limit, 100);
clock = new Date(2026, 11, 9, 15); // the new week
assert.deepStrictEqual(b.state(), { used: 0, limit: 15, level: 'ok' });
b.read(at('3', String(resets + 7 * 86400)));
assert.strictEqual(b.state().used, 3);
assert.strictEqual(make({ daily: 0 }).state().level, 'ok');
console.log('OK: daily budget');
