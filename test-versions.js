// node test-versions.js : a restore brings files back and leaves a snapshot of what it replaced.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { snapshot, list, restore } = require('./versions');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-ver-'));
assert.throws(() => snapshot(dir)); // not a repository
execFileSync('git', ['init', '-q'], { cwd: dir });
const file = path.join(dir, 'a.lua');
fs.writeFileSync(file, 'one');
const first = snapshot(dir, 'first');
fs.writeFileSync(file, 'two');
restore(dir, first);
assert.strictEqual(fs.readFileSync(file, 'utf8'), 'one');
const labels = list(dir).map((v) => v.label);
assert(labels.includes('BloxForge: before restore') && labels.includes('BloxForge: first'));
assert.throws(() => restore(dir, '--force'), /Bad version/);
fs.rmSync(dir, { recursive: true, force: true });
console.log('OK: snapshots listed, restore keeps the replaced state');
