// Stdio proxy around the Roblox Studio MCP: only one tool call at a time across all agents.
// The lock is a named pipe, so Windows frees it by itself if an agent dies.
// ponytail: locks single calls only. A playtest spanning several calls needs an explicit reserve tool.
const net = require('net');
const path = require('path');
const readline = require('readline');
const { spawn } = require('child_process');

const PIPE = process.env.BLOXFORGE_PIPE || '\\\\.\\pipe\\bloxforge-studio';
// These send things to Roblox (uploads, authenticated Open Cloud calls, feedback reports). Agents never get them.
const BLOCKED = new Set(['upload_image', 'open_cloud_invoke', 'submit_feedback']);
const [cmd, ...args] = process.argv.length > 2
  ? process.argv.slice(2)
  : ['cmd.exe', '/c', path.join(process.env.LOCALAPPDATA, 'Roblox', 'mcp.bat')];

const server = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'inherit'] });
server.on('exit', (code) => process.exit(code ?? 1));
process.on('exit', () => server.kill());
// The agent is gone: leave quietly instead of crashing on EPIPE.
process.stdout.on('error', () => process.exit(0));
server.stdin.on('error', () => process.exit(1));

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
    if (BLOCKED.has(msg.params?.name)) {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: {
        code: -32000, message: `BloxForge blocks ${msg.params.name}. Ask the user to do it.`,
      } }) + '\n');
      return;
    }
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
