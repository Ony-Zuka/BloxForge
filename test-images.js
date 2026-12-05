// node test-images.js : images named by the master are found, by full path or name only.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { recentImages } = require('./images');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-'));
const shots = path.join(dir, 'tool results');
fs.mkdirSync(shots);
for (const f of [path.join(dir, 'a.png'), path.join(shots, 'blob-1.jpg'), path.join(shots, 'b.webp')]) fs.writeFileSync(f, 'x');
const say = (type, text) => JSON.stringify({ type, message: { content: [{ type: 'text', text }] } });
const log = [
  say('assistant', 'Look: ' + path.join(dir, 'a.png').replace(/\\/g, '/') + ' and missing.png'),
  say('user', 'b.webp'),
  say('assistant', 'see [shot](' + path.join(shots, 'b.webp') + ')'),
  say('assistant', 'Then blob-1.jpg.'),
  'not json',
].join('\n');
assert.deepStrictEqual(recentImages(log, [dir, shots]).map((f) => path.basename(f)), ['blob-1.jpg', 'b.webp', 'a.png']);
assert.deepStrictEqual(recentImages(say('assistant', '//server/share/x.png'), [dir]), []);
console.log('OK: images named by the master found');
