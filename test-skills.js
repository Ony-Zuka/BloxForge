// node test-skills.js : skills are well formed, copies update, user edits survive.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { syncSkills } = require('./skills-sync');

const skills = path.join(__dirname, 'skills');
const names = fs.readdirSync(skills, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
for (const name of names) {
  const text = fs.readFileSync(path.join(skills, name, 'SKILL.md'), 'utf8');
  assert(new RegExp(`^---\\r?\\nname: ${name}\\r?\\ndescription: [^\\n:]+\\r?\\n---`).test(text), `bad frontmatter: ${name}`);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-skills-'));
const from = path.join(tmp, 'app');
const to = path.join(tmp, 'game');
const write = (root, text) => {
  fs.mkdirSync(path.join(root, 'a'), { recursive: true });
  fs.writeFileSync(path.join(root, 'a', 'SKILL.md'), text);
};
const read = () => fs.readFileSync(path.join(to, 'a', 'SKILL.md'), 'utf8');
write(from, 'v1'); syncSkills(from, to); assert.strictEqual(read(), 'v1');
write(from, 'v2'); syncSkills(from, to); assert.strictEqual(read(), 'v2');
write(to, 'mine'); write(from, 'v3'); syncSkills(from, to); assert.strictEqual(read(), 'mine');
fs.rmSync(tmp, { recursive: true });
console.log('OK:', names.length, 'skills, updates copied, user edits kept');
