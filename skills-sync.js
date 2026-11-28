// Copies the app's skills into a game. A copy follows the app's version until the user edits it.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const hash = (text) => crypto.createHash('sha256').update(text).digest('hex');

function syncSkills(from, to) {
  if (!fs.existsSync(from)) return;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (!entry.isDirectory() || !fs.existsSync(path.join(from, entry.name, 'SKILL.md'))) continue;
    const source = fs.readFileSync(path.join(from, entry.name, 'SKILL.md'));
    const dir = path.join(to, entry.name);
    const copy = path.join(dir, 'SKILL.md');
    const mark = path.join(dir, '.forge-hash'); // what the app last wrote
    if (fs.existsSync(copy) && !(fs.existsSync(mark) && hash(fs.readFileSync(copy)) === fs.readFileSync(mark, 'utf8'))) continue;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(copy, source);
    fs.writeFileSync(mark, hash(source));
  }
}

module.exports = { syncSkills };
