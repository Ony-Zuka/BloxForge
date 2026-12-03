// MCP server (stdio) for the master and its workers. It only forwards to the app, which decides.
const net = require('net');
const readline = require('readline');
const { MODELS, EFFORTS, ROLES } = require('./orchestra');

const PIPE = process.env.BLOXFORGE_TEAM_PIPE;
const WORKER = process.env.BLOXFORGE_WORKER || '';
const MASTER = process.env.BLOXFORGE_MASTER === '1';
const AGENT = Number(process.env.BLOXFORGE_AGENT);

const object = (properties, optional = []) => ({ type: 'object', properties, required: Object.keys(properties).filter((k) => !optional.includes(k)) });
const string = { type: 'string' };

const PEER = [{
  name: 'list_agents', description: 'Open agents with their id, name and current task.', inputSchema: { type: 'object', properties: {} },
}, {
  name: 'send_message', description: 'Send a short message to another agent by id. An idle agent is woken to read it, so this also gives follow-up work.',
  inputSchema: object({ to: { type: 'number' }, text: string }),
}, {
  name: 'set_task', description: 'Say what you are working on now, in a few words, so others can see it.', inputSchema: object({ task: string }),
}];

const OWN = WORKER ? [{
  name: 'report_playtest',
  description: 'Record the result of a playtest. passed or failed needs evidence (what you ran, what you saw). Use unknown if you could not run it.',
  inputSchema: object({ verdict: { type: 'string', enum: ['passed', 'failed', 'unknown'] }, evidence: string }),
}, {
  name: 'report_done',
  description: 'Tell the master your task is over. Call it at the end of each task, follow-ups included.',
  inputSchema: object({ success: { type: 'boolean' }, summary: { type: 'string', description: 'What changed, what you verified, what is left' } }),
}] : MASTER ? [{
  name: 'propose_workers',
  description: 'Show the user a plan. Workers start only if the user approves it.',
  inputSchema: object({ tasks: { type: 'array', items: object({
    title: string,
    brief: { type: 'string', description: 'Complete instructions: the worker knows nothing of your conversation' },
    role: { type: 'string', enum: Object.keys(ROLES), description: 'Sets the default model and effort. scout and reviewer cannot write.' },
    model: { type: 'string', enum: MODELS, description: 'Only to override the role default' },
    effort: { type: 'string', enum: EFFORTS, description: 'Only to override the role default' },
    reason: { type: 'string', description: 'Why this role, model and effort' },
  }, ['model', 'effort']) } }),
}, {
  name: 'get_workers',
  description: 'Status and reports of the workers. wait=true waits up to 50 s for a change.',
  inputSchema: { type: 'object', properties: { wait: { type: 'boolean' } } },
}, {
  name: 'close_worker',
  description: 'Close the panel of a worker you no longer need, by name (w1). Refused while it is busy.',
  inputSchema: object({ name: string }),
}] : [];
const TOOLS = [...OWN, ...PEER];

const ask = (tool, args) => new Promise((resolve) => {
  const failed = () => resolve({ text: 'BloxForge is not reachable', isError: true });
  const socket = net.connect(PIPE, () => socket.write(JSON.stringify({ tool, args, worker: WORKER, master: MASTER, agent: AGENT }) + '\n'));
  socket.on('error', failed).on('close', failed); // ignored if a reply came first
  readline.createInterface({ input: socket }).once('line', (line) => resolve(JSON.parse(line)));
});

const send = (id, body) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, ...body }) + '\n');

readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  if (msg.id === undefined) return; // notification
  if (msg.method === 'initialize') {
    return send(msg.id, { result: { protocolVersion: msg.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'team', version: '1' } } });
  }
  if (msg.method === 'ping') return send(msg.id, { result: {} });
  if (msg.method === 'tools/list') return send(msg.id, { result: { tools: TOOLS } });
  if (msg.method === 'tools/call') {
    const { text, isError } = await ask(msg.params.name, msg.params.arguments);
    return send(msg.id, { result: { content: [{ type: 'text', text }], isError: !!isError } });
  }
  send(msg.id, { error: { code: -32601, message: 'Method not found' } });
});
