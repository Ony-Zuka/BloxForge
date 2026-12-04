// node test-budget.js : daily share of the weekly limit.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createBudget } = require('./budget');

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bf-')), 'b.json');
let clock = new Date(2026, 0, 1, 9);
const make = () => { const b = createBudget(file, () => clock); b.setLimit(15); return b; };
const at = (used, resets = 10000) => ({ used_percentage: used, resets_at: resets });
let b = make();
b.read(undefined);
b.read(at(40));
b.read(at(50));
b.read(at(42)); // an idle session's old value
assert.deepStrictEqual(b.state(), { spent: 10, limit: 15, level: 'ok' });
b = make(); // restart, same day
b.read(at(55));
assert.strictEqual(b.state().level, 'soft');
b.read(at(57));
assert.strictEqual(b.state().level, 'hard');
clock = new Date(2026, 0, 2, 9);
assert.deepStrictEqual(b.state(), { spent: 0, limit: 15, level: 'ok' });
b.read(at(60));
b.read(at(61));
b.read(at(61, 10001)); // a second apart is the same week
assert.strictEqual(b.state().spent, 1);
b.read(at('3', '900000')); // weekly reset during the day
assert.strictEqual(b.state().spent, 4);
b.setLimit(0);
assert.strictEqual(b.state().level, 'ok');
console.log('OK: daily budget');
