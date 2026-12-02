// node test-reserve.js : a reserved Studio keeps other agents waiting until release or timeout.
const assert = require('assert');
const readline = require('readline');
const path = require('path');
const { spawn } = require('child_process');

const env = { ...process.env, BLOXFORGE_PIPE: `\\\\.\\pipe\\bloxforge-reserve-${process.pid}`, BLOXFORGE_HOLD_MS: '1200' };
const proxy = () => {
  const p = spawn('node', [path.join(__dirname, 'studio-lock.js'), 'node', path.join(__dirname, 'test-lock.js'), 'fake'], { env });
  const waiting = new Map();
  readline.createInterface({ input: p.stdout }).on('line', (line) => { const m = JSON.parse(line); waiting.get(m.id)?.(m); });
  return {
    call: (id, name) => new Promise((resolve) => {
      waiting.set(id, resolve);
      p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name } })}\n`);
    }),
    end: () => p.stdin.end(),
  };
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

(async () => {
  const a = proxy();
  const b = proxy();
  assert((await a.call(1, 'studio_reserve')).result.content[0].text.includes('yours'));
  const t0 = Date.now();
  const other = b.call(1, 'anything');
  await sleep(400);
  assert((await a.call(2, 'run')).result.start, 'the owner can still call');
  await a.call(3, 'studio_release');
  await other;
  assert(Date.now() - t0 >= 400, 'B waited for the release');

  assert((await a.call(4, 'studio_reserve')).result);
  const t1 = Date.now();
  await b.call(2, 'anything'); // A never releases: the timeout frees it
  const waited = Date.now() - t1;
  assert(waited >= 1000 && waited < 3500, `timeout took ${waited} ms`);
  console.log('OK: reserve holds Studio, release and timeout free it');
  a.end(); b.end();
})().catch((e) => { console.error(e); process.exit(1); });
