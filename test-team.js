// node test-team.js : the master's limits hold whatever the model asks for.
const assert = require('assert');
const readline = require('readline');
const path = require('path');
const { spawn } = require('child_process');
const { createTeam, listen, check } = require('./orchestra');

const task = { title: 'Shop', brief: 'Build the shop', role: 'coder', model: 'sonnet', effort: 'medium', reason: 'bounded' };

(async () => {
  const launched = [];
  let answer = false;
  const states = [];
  const team = createTeam({ approve: async () => answer, launch: (w) => launched.push(w), status: (id, state) => states.push([id, state]) });
  const propose = (tasks) => team.handle({ tool: 'propose_workers', args: { tasks }, master: true });
  team.setMax(1);

  assert((await propose([task])).includes('refused'));
  answer = true;
  await assert.rejects(propose([task, task]), /Limit is 1/);
  await assert.rejects(propose([{ ...task, model: '--print' }]), /model/);
  await assert.rejects(propose([{ ...task, effort: 'huge' }]), /effort/);
  await assert.rejects(propose([{ ...task, role: 'boss' }]), /role/);
  await assert.rejects(propose([{ ...task, role: undefined }]), /role/);
  assert.deepStrictEqual(check({ ...task, role: 'scout', model: undefined, effort: undefined }), { title: 'Shop', brief: 'Build the shop', reason: 'bounded', role: 'scout', readOnly: true, model: 'haiku', effort: 'low' });
  team.register(1, 'Agent 1');
  team.register(2, 'Agent 2');
  await team.handle({ tool: 'set_task', args: { task: 'shop' }, agent: 2 });
  assert((await team.handle({ tool: 'list_agents', agent: 1 })).includes('2 | Agent 2 | shop'));
  await assert.rejects(team.handle({ tool: 'send_message', args: { to: 9, text: 'x' }, agent: 1 }), /Unknown/);
  await team.handle({ tool: 'send_message', args: { to: 2, text: 'hi' }, agent: 1 });
  assert(JSON.parse(await team.handle({ tool: 'inbox', args: { agent: 2 } }))[0].includes('Agent 1'));
  assert.deepStrictEqual(JSON.parse(await team.handle({ tool: 'inbox', args: { agent: 2 } })), []);
  await assert.rejects(team.handle({ tool: 'propose_workers', args: { tasks: [task] }, agent: 1 }), /not allowed/);
  const c = (agent, file) => team.handle({ tool: 'claim', args: { agent, file } });
  await c(1, 'a/Shop.lua');
  await c(1, 'a/Shop.lua');
  await assert.rejects(c(2, 'a/shop.lua'), /agent 1/);
  team.release(1);
  await c(2, 'a/Shop.lua');
  await team.handle({ tool: 'status', args: { agent: 3, state: 'waiting' } });
  await assert.rejects(team.handle({ tool: 'status', args: { agent: 3, state: 'x' } }), /not allowed/);
  assert.deepStrictEqual(states, [[3, 'waiting']]);
  await assert.rejects(team.handle({ tool: 'propose_workers', args: { tasks: [task] }, worker: 'w1' }), /not allowed/);
  assert.strictEqual(launched.length, 0);
  console.log('OK: refusal, cap, bad model or effort, worker cannot propose');

  // Real MCP server and pipe, as the app runs them.
  const pipe = `\\\\.\\pipe\\bloxforge-team-test-${process.pid}`;
  const server = listen(pipe, team);
  const mcp = (worker) => {
    const p = spawn('node', [path.join(__dirname, 'team.js')], { env: { ...process.env, BLOXFORGE_TEAM_PIPE: pipe, BLOXFORGE_WORKER: worker, BLOXFORGE_MASTER: worker ? '' : '1' } });
    const lines = readline.createInterface({ input: p.stdout });
    const call = (method, params) => new Promise((resolve) => {
      lines.once('line', (line) => resolve(JSON.parse(line).result));
      p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) + '\n');
    });
    return { call, tool: (name, args) => call('tools/call', { name, arguments: args }), end: () => p.stdin.end() };
  };
  const master = mcp('');
  assert.deepStrictEqual((await master.call('tools/list')).tools.map((t) => t.name), ['propose_workers', 'get_workers', 'close_worker', 'list_agents', 'send_message', 'set_task']);
  assert((await master.tool('propose_workers', { tasks: [task] })).content[0].text.startsWith('Approved'));
  assert.strictEqual(launched.length, 1);
  const worker = mcp(launched[0].name);
  const waited = master.tool('get_workers', { wait: true });
  await new Promise((done) => setTimeout(done, 300));
  team.register(7, 'w1 Shop', launched[0].name);
  await team.handle({ tool: 'claim', args: { agent: 7, file: 'Server/DataStoreService.lua' } });
  await worker.tool('report_done', { success: true, summary: 'shop built' });
  const report = (await waited).content[0].text;
  assert(report.includes('done\nshop built') && report.includes('SENSITIVE'));
  const pt = (args) => team.handle({ tool: 'report_playtest', args, worker: launched[0].name });
  await assert.rejects(pt({ verdict: 'passed' }), /evidence/);
  await assert.rejects(pt({ verdict: 'great', evidence: 'x' }), /verdict/);
  await pt({ verdict: 'unknown' });
  await pt({ verdict: 'passed', evidence: 'Ran 3 rounds, no errors in output' });
  await assert.rejects(propose([task]), /Limit is 1/); // still open: counts
  team.exited(launched[0].name);
  assert((await propose([task])).startsWith('Approved'));
  const woken = [];
  const closed = [];
  const t3 = createTeam({ approve: async () => true, launch: () => {}, wake: (id) => woken.push(id), close: (id) => closed.push(id) });
  t3.setMax(1);
  const call = (tool, args, who) => t3.handle({ tool, args, ...who });
  const state = (agent, s) => call('status', { agent, state: s });
  const boss = { master: true, agent: 1 };
  t3.register(1, 'Master', '', true);
  await call('propose_workers', { tasks: [task] }, boss);
  t3.register(2, 'w1 Shop', 'w1');
  await state(1, 'idle');
  await state(2, 'working');
  await assert.rejects(call('close_worker', { name: 'w1' }, boss), /busy/);
  await call('report_done', { success: true, summary: 'ok' }, { worker: 'w1' });
  assert.deepStrictEqual(woken, [1]); // the idle master hears of the report
  await assert.rejects(call('send_message', { to: 2, message: 'wrong field' }, boss), /Empty message/);
  await call('send_message', { to: 2, text: 'again' }, boss);
  await state(2, 'waiting');
  assert.deepStrictEqual(woken, [1]); // never into a prompt
  await state(2, 'idle');
  assert.deepStrictEqual(woken, [1, 2]);
  assert.strictEqual(t3.worker('w1').status, 'running');
  await assert.rejects(call('close_worker', { name: 'w1' }, { worker: 'w1' }), /not allowed/);
  assert((await call('close_worker', { name: 'w1' }, boss)).includes('closed'));
  assert.deepStrictEqual(closed, [2]);
  assert((await call('propose_workers', { tasks: [task] }, boss)).startsWith('Approved'));
  console.log('OK: wake only when idle, follow-up, close');

  const w4 = [];
  const t4 = createTeam({ approve: async () => true, launch: () => {}, wake: (id) => w4.push(id) });
  t4.setMax(3);
  const c4 = (tool, args, who) => t4.handle({ tool, args, ...who });
  t4.register(1, 'Master', '', true);
  await c4('propose_workers', { tasks: [task] }, boss);
  t4.register(2, 'w1 Shop', 'w1');
  await c4('status', { agent: 1, state: 'idle' });
  await c4('status', { agent: 2, state: 'working' });
  t4.setBudget('soft');
  assert.deepStrictEqual(w4, [1]); // the master is told once
  await assert.rejects(c4('propose_workers', { tasks: [task] }, boss), /budget/);
  await assert.rejects(c4('send_message', { to: 2, text: 'more' }, boss), /budget/);
  assert.deepStrictEqual(t4.takeInbox(2), []); // soft: the worker finishes
  t4.takeInbox(1);
  t4.setBudget('hard');
  assert(t4.takeInbox(2)[0].includes('report_done'));
  await c4('propose_workers', { tasks: [task] }, boss).catch(() => {});
  t4.setBudget('ok');
  t4.setBudget('hard'); // queued again, never read
  await c4('status', { agent: 2, state: 'idle' });
  t4.setBudget('ok', true);
  assert.deepStrictEqual(t4.takeInbox(2), []);
  assert(!w4.includes(2));
  t4.takeInbox(1);
  t4.setBudget('hard');
  w4.length = 1;
  await c4('report_done', { success: false, summary: 'half' }, { worker: 'w1' });
  assert.strictEqual(t4.worker('w1').status, 'paused');
  assert.deepStrictEqual(w4, [1]); // no wake while paused
  t4.setBudget('ok', true);
  assert.deepStrictEqual(w4, [1, 1]);
  console.log('OK: daily budget pauses and resumes the team');

  const t2 = createTeam({ approve: async () => true, launch: (w) => launched.push(w) });
  t2.setMax(5);
  const p2 = () => t2.handle({ tool: 'propose_workers', args: { tasks: [{ ...task, title: 'Retry' }] }, master: true });
  for (let i = 0; i < 2; i++) {
    await p2();
    const w = launched[launched.length - 1];
    assert.strictEqual(w.model, 'sonnet');
    await t2.handle({ tool: 'report_done', args: { success: false, summary: 'no' }, worker: w.name });
  }
  await p2();
  assert.strictEqual(launched[launched.length - 1].model, 'opus');
  console.log('OK: third attempt goes one model up');
  console.log('OK: MCP plan, report, cap frees when a worker closes');
  master.end(); worker.end(); server.close();
})();
