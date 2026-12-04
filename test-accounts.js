// node test-accounts.js : extra accounts share the conversations, not the login.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createAccounts } = require('./accounts');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-'));
const shared = path.join(tmp, 'main', 'projects');
const a = createAccounts(path.join(tmp, 'accounts'), shared);
assert.deepStrictEqual(a.list(), []);
assert.strictEqual(a.add(), '2');
assert.strictEqual(a.add(), '3');
assert.strictEqual(a.dir(''), null);
assert.strictEqual(a.dir('../main'), null);
fs.writeFileSync(path.join(shared, 's.jsonl'), 'x');
assert(fs.existsSync(path.join(a.dir('2'), 'projects', 's.jsonl')));
console.log('OK: extra accounts share conversations');
