// node eval/run.js [model] : each prompt in cases.json, with and without our skills, in an empty project.
// Costs tokens. Writes eval/results/<case>-<with|without>.md for a person to compare.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const model = process.argv[2] || 'sonnet';
const local = path.join(os.homedir(), '.local', 'bin', 'claude.exe');
const claude = fs.existsSync(local) ? local : 'claude.exe';
const out = path.join(__dirname, 'results');
fs.mkdirSync(out, { recursive: true });

function run(prompt, withSkills) {
  // At the drive root: under the home or repo folder, parent CLAUDE.md files would leak into the run.
  const project = fs.mkdtempSync(path.join(path.parse(__dirname).root, 'forge-eval-'));
  if (withSkills) fs.cpSync(path.join(__dirname, '..', 'skills'), path.join(project, '.claude', 'skills'), { recursive: true });
  // Project settings only, so the developer's own skills and instructions do not blur the comparison.
  const p = spawn(claude, ['-p', '--model', model, '--setting-sources', 'project', '--strict-mcp-config', '--no-session-persistence',
    '--output-format', 'stream-json', '--verbose', '--allowedTools', 'Skill,Read,Glob,Grep', '--', prompt],
  { cwd: project, stdio: ['ignore', 'pipe', 'inherit'] });
  let text = '';
  p.stdout.on('data', (d) => { text += d; });
  return new Promise((done) => p.on('close', () => {
    const events = text.split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const used = events.flatMap((e) => e.message?.content ?? [])
      .filter((c) => c.type === 'tool_use' && c.name === 'Skill').map((c) => c.input.skill);
    const result = events.find((e) => e.type === 'result') ?? {};
    fs.rmSync(project, { recursive: true, force: true });
    done({ used, answer: result.result ?? 'NO RESULT', cost: result.total_cost_usd });
  }));
}

(async () => {
  for (const { name, prompt } of require('./cases.json')) {
    for (const withSkills of [true, false]) {
      const label = `${name}-${withSkills ? 'with' : 'without'}`;
      const { used, answer, cost } = await run(prompt, withSkills);
      fs.writeFileSync(path.join(out, `${label}.md`), `Prompt: ${prompt}\nModel: ${model}\nSkills used: ${used.join(', ') || 'none'}\n\n${answer}\n`);
      console.log(label, '| skills:', used.join(', ') || 'none', '| usd:', cost?.toFixed(3));
    }
  }
})();
