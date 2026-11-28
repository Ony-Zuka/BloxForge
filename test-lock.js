// node test-lock.js : two agents call Studio at once, the second must wait for the first.
const assert = require('assert');
const readline = require('readline');
const { spawn } = require('child_process');
const path = require('path');

if (process.argv[2] === 'fake') {
  readline.createInterface({ input: process.stdin }).on('line', (line) => {
    const { id } = JSON.parse(line);
    const start = Date.now();
    setTimeout(() => console.log(JSON.stringify({ id, result: { start, end: Date.now() } })), 500);
  });
} else {
  const env = { ...process.env, BLOXFORGE_PIPE: `\\\\.\\pipe\\bloxforge-test-${process.pid}` };
  // A blocked tool must be answered by the proxy, never reach the server.
  const blocked = spawn('node', [path.join(__dirname, 'studio-lock.js'), 'node', __filename, 'fake'], { env });
  readline.createInterface({ input: blocked.stdout }).once('line', (line) => {
    blocked.stdin.end();
    assert(JSON.parse(line).error?.message.includes('blocks upload_image'), `not blocked: ${line}`);
    console.log('OK: upload_image blocked');
  });
  blocked.stdin.write(JSON.stringify({ id: 1, method: 'tools/call', params: { name: 'upload_image' } }) + '\n');
  assert(require('fs').readFileSync(path.join(__dirname, 'studio-lock.js'), 'utf8').includes("'submit_feedback'"));

  const call = () => new Promise((resolve) => {
    const p = spawn('node', [path.join(__dirname, 'studio-lock.js'), 'node', __filename, 'fake'], { env });
    readline.createInterface({ input: p.stdout }).on('line', (line) => {
      p.stdin.end();
      resolve(JSON.parse(line).result);
    });
    p.stdin.write(JSON.stringify({ id: 1, method: 'tools/call' }) + '\n');
  });
  Promise.all([call(), call()]).then((results) => {
    const [a, b] = results.sort((x, y) => x.start - y.start);
    assert(b.start >= a.end - 5, `calls overlapped: ${JSON.stringify(results)}`);
    console.log('OK: second call waited', b.start - a.start, 'ms');
  });
}
