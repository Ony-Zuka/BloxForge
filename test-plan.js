// node test-plan.js : plan.json is read safely and progress is honest.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parsePlan, progress } = require('./plan');

assert(parsePlan('{ nope').error);
assert(parsePlan('{"goal":"x"}').error);
assert(parsePlan('null').error);

const p = parsePlan(JSON.stringify({ milestones: ['One'], items: [
  { title: 'a', milestone: 'Two', status: 'finished' }, { title: 'b', milestone: 'One', status: 'done' }, { title: '' }, null,
] }));
assert.deepStrictEqual(p.milestones, ['One', 'Two']);
assert.strictEqual(p.items.length, 2);
assert.strictEqual(p.items[0].status, 'todo');

const done = { status: 'done' };
assert.strictEqual(progress([done, done, { status: 'doing' }]).percent, 66);
assert.strictEqual(progress([]).percent, 0);

assert(!parsePlan(fs.readFileSync(path.join(__dirname, 'docs', 'plan.example.json'), 'utf8')).error);
console.log('OK: bad plan files rejected, progress counts finished items only');
