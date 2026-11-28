// Stdio proxy around the Roblox Studio MCP: only one tool call at a time across all agents.
// The lock is a named pipe, so Windows frees it by itself if an agent dies.
// ponytail: locks single calls only. A playtest spanning several calls needs an explicit reserve tool.
const net = require('net');
const path = require('path');
const readline = require('readline');
const { spawn } = require('child_process');

const PIPE = process.env.BLOXFORGE_PIPE || '\\\\.\\pipe\\bloxforge-studio';
const [cmd, ...args] = process.argv.length > 2
  ? process.argv.slice(2)
  : ['cmd.exe', '/c', path.join(process.env.LOCALAPPDATA, 'Roblox', 'mcp.bat')];

const server = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'inherit'] });
server.on('exit', (code) => process.exit(code ?? 1));

const acquire = () => new Promise((resolve, reject) => {
  const lock = net.createServer();
  lock.once('error', (e) => {
    if (e.code !== 'EADDRINUSE') return reject(e);
    setTimeout(() => acquire().then(resolve, reject), 200);
  });
  lock.listen(PIPE, () => resolve(lock));
});

const pending = new Map(); // request id -> release
let queue = Promise.resolve(); // one tool call at a time within this agent too

const parse = (line) => { try { return JSON.parse(line); } catch { return {}; } };
const forward = (line) => server.stdin.write(line + '\n');
const release = (id) => { pending.get(id)?.(); pending.delete(id); };

readline.createInterface({ input: process.stdin }).on('line', (line) => {
  const msg = parse(line);
  if (msg.method === 'tools/call') {
    queue = queue.then(async () => {
      const lock = await acquire();
      await new Promise((done) => {
        pending.set(msg.id, () => lock.close(done));
        forward(line);
      });
    });
    return;
  }
  if (msg.method === 'notifications/cancelled') release(msg.params?.requestId);
  forward(line);
}).on('close', () => server.stdin.end());

readline.createInterface({ input: server.stdout }).on('line', (line) => {
  process.stdout.write(line + '\n');
  const msg = parse(line);
  if (!msg.method && msg.id !== undefined) release(msg.id);
});
