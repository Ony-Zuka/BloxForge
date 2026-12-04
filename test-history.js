// node test-history.js : auto-accepted plans and their outcome survive a restart.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createHistory } = require('./plan-history');

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bf-')), 'h.json');
const w = { name: 'w1', title: 'Shop', role: 'coder', model: 'sonnet', effort: 'medium', reason: 'r', brief: 'b' };
const h = createHistory(file);
h.begin(null);
h.launched(w);
assert.deepStrictEqual(h.list('g'), []);
h.begin('g');
h.launched(w);
h.update([{ name: 'w1', status: 'failed', summary: 'broke', playtest: null }]);
h.update([{ name: 'w1', status: 'running', summary: 'broke', playtest: null }]);
h.update([{ name: 'w1', status: 'done', summary: 'fixed', playtest: null }]);
const after = createHistory(file);
assert.deepStrictEqual(after.list('g')[0].workers[0].reports.map((r) => r.text), ['broke', 'fixed']);
assert.strictEqual(after.list('g')[0].workers[0].status, 'done');
after.update([{ name: 'w1', status: 'failed', summary: 'other run' }]); // a new run's w1 is not the old one
assert.strictEqual(after.list('g')[0].workers[0].status, 'done');
console.log('OK: auto-accepted plans and outcomes kept');
