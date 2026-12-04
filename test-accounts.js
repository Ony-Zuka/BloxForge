// node test-accounts.js : extra accounts share the conversations, not the login.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createAccounts } = require('./accounts');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-'));
const base = path.join(tmp, 'main');
const shared = path.join(base, 'projects');
fs.mkdirSync(path.join(base, 'skills', 'mine'), { recursive: true });
fs.writeFileSync(path.join(base, 'settings.json'), '1');
fs.writeFileSync(path.join(base, '.credentials.json'), 'secret');
const a = createAccounts(path.join(tmp, 'accounts'), base);
assert.deepStrictEqual(a.list(), []);
assert.strictEqual(a.add(), '2');
assert.strictEqual(a.add(), '3');
assert.strictEqual(a.dir(''), null);
assert.strictEqual(a.dir('../main'), null);
assert(a.loggedIn('') && !a.loggedIn('2'));
fs.writeFileSync(path.join(a.dir('2'), '.credentials.json'), '{}');
assert(a.loggedIn('2'));
fs.writeFileSync(path.join(shared, 's.jsonl'), 'x');
assert(fs.existsSync(path.join(a.dir('2'), 'projects', 's.jsonl')));
assert(fs.existsSync(path.join(a.dir('2'), 'skills', 'mine')));
assert(!fs.existsSync(path.join(a.dir('3'), '.credentials.json'))); // never the login
fs.writeFileSync(path.join(base, 'settings.json'), '2');
fs.rmSync(path.join(a.dir('3'), 'plugins'), { recursive: false, force: true });
fs.mkdirSync(path.join(a.dir('3'), 'plugins'));
a.share('3');
assert.strictEqual(fs.readFileSync(path.join(a.dir('3'), 'settings.json'), 'utf8'), '2');
assert(fs.lstatSync(path.join(a.dir('3'), 'plugins')).isSymbolicLink());
a.remove('');
a.remove('../main');
a.remove('2');
assert.deepStrictEqual(a.list(), ['3']);
assert(fs.existsSync(path.join(shared, 's.jsonl')) && fs.existsSync(path.join(base, 'skills', 'mine')));
assert(fs.existsSync(path.join(base, '.credentials.json')));
console.log('OK: extra accounts share conversations and tools, not the login');
