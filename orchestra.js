// The master agent's team, kept by the app. Approval and limits are enforced here, never left to the model.
// Nothing here writes into an agent's terminal, so the master can never answer a worker's permission prompt.
const net = require('net');
const path = require('path');
// F-REV-01: a worker that touched one of these needs a finished reviewer before the user can approve it.
const SENSITIVE = /datastore|remote|purchase|market|payment|product|gamepass|admin|auth|profile|save|data/i;
const CLAIM_TTL = 10 * 60 * 1000;
const readline = require('readline');

const MODELS = ['haiku', 'sonnet', 'opus'];
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

// A role sets the default model and effort and whether the agent may write. The app enforces it, not the brief.
const ROLES = {
  scout: { model: 'haiku', effort: 'low', readOnly: true },
  coder: { model: 'sonnet', effort: 'medium' },
  builder: { model: 'sonnet', effort: 'medium' },
  tester: { model: 'sonnet', effort: 'low' },
  reviewer: { model: 'sonnet', effort: 'medium', readOnly: true },
  artist: { model: 'sonnet', effort: 'medium' },
};

function check(task) {
  const text = (key, max) => {
    const value = task?.[key];
    if (typeof value !== 'string' || !value.trim() || value.length > max) {
      throw new Error(`"${key}" must be text, 1 to ${max} characters`);
    }
    return value.trim();
  };
  if (!Object.hasOwn(ROLES, task?.role)) throw new Error(`"role" must be one of ${Object.keys(ROLES).join(', ')}`);
  const role = ROLES[task.role];
  const model = task.model ?? role.model;
  const effort = task.effort ?? role.effort;
  if (!MODELS.includes(model)) throw new Error(`"model" must be one of ${MODELS.join(', ')}`);
  if (!EFFORTS.includes(effort)) throw new Error(`"effort" must be one of ${EFFORTS.join(', ')}`);
  return { title: text('title', 60), brief: text('brief', 6000), reason: text('reason', 200), role: task.role, readOnly: !!role.readOnly, model, effort };
}

// approve(tasks, max) asks the user. launch(worker) opens its panel.
function createTeam({ approve, launch, status = () => {}, onLimits = () => {}, onWorkers = () => {}, wait = 50000 }) {
  const workers = new Map();
  const waiting = new Set();
  let max = 0;
  let next = 1;
  let asking = false;
  const claims = new Map();
  const directory = new Map(); // agent id -> { name, task }
  const inbox = new Map(); // agent id -> [text]
  const touched = new Map(); // agent id -> files it wrote
  const workerOf = new Map(); // agent id -> worker name

  const alive = () => [...workers.values()].filter((w) => w.alive).length;
  const changed = () => {
    for (const done of waiting) done();
    waiting.clear();
    onWorkers([...workers.values()].map(({ name, title, role, model, status, alive, sensitive, playtest, base }) => ({ name, title, role, model, status, alive, sensitive: !!sensitive, playtest: playtest || null, canRedo: !!base })));
  };
  const room = (count) => {
    if (alive() + count > max) {
      throw new Error(`Limit is ${max} open workers, ${alive()} already open. Propose fewer, or ask the user to close finished worker panels.`);
    }
  };

  async function propose(args) {
    if (!Array.isArray(args.tasks) || !args.tasks.length) throw new Error('"tasks" must be a non-empty list');
    const tasks = args.tasks.map(check);
    // F-ORCH-03: the third attempt at a task goes one model up. The app does it, not the master.
    for (const task of tasks) {
      const failures = [...workers.values()].filter((w) => w.title === task.title && (w.status === 'failed' || w.status === 'stopped')).length;
      const up = MODELS[MODELS.indexOf(task.model) + 1];
      if (failures >= 2 && up) {
        task.reason += ` Raised from ${task.model} to ${up} after ${failures} failures.`;
        task.model = up;
      }
    }
    if (asking) throw new Error('A plan is already waiting for the user');
    room(tasks.length);
    asking = true;
    try {
      if (!await approve(tasks, max)) return 'The user refused this plan. Nothing was launched. Ask what to change.';
    } finally {
      asking = false;
    }
    room(tasks.length);
    const names = tasks.map((task) => {
      const worker = { ...task, name: `w${next++}`, status: 'running', summary: '', alive: true };
      workers.set(worker.name, worker);
      launch(worker);
      changed();
      return `${worker.name} (${worker.title})`;
    });
    return `Approved. Launched: ${names.join(', ')}. Follow them with get_workers.`;
  }

  async function list(args) {
    if (args.wait && [...workers.values()].some((w) => w.status === 'running')) {
      await new Promise((resolve) => {
        const done = () => { clearTimeout(timer); waiting.delete(done); resolve(); };
        const timer = setTimeout(done, wait);
        waiting.add(done);
      });
    }
    if (!workers.size) return 'No workers yet.';
    return [...workers.values()]
      .map((w) => `${w.name} | ${w.title} | ${w.role} ${w.model}/${w.effort} | ${w.status}${w.alive ? '' : ', closed'}${w.summary ? `\n${w.summary}` : ''}`)
      .join('\n');
  }

  function report(name, args) {
    const worker = workers.get(name);
    if (!worker) throw new Error('Unknown worker');
    worker.status = args.success === true ? 'done' : 'failed';
    worker.summary = String(args.summary ?? '').slice(0, 3000);
    const files = [...touched].filter(([id]) => workerOf.get(id) === name).flatMap(([, f]) => [...f]);
    worker.sensitive = worker.role !== 'reviewer' && files.some((f) => SENSITIVE.test(f));
    if (worker.sensitive) worker.summary += ' SENSITIVE CODE: the user cannot approve this until a reviewer worker has finished. Propose one.';
    changed();
    return 'Report delivered to the master.';
  }

  return {
    setMax(value) { max = Math.min(Math.max(Math.trunc(value) || 1, 1), 15); },
    worker: (name) => workers.get(name),
    // F-COORD-03/04/06: the first agent to write a file holds it; others are refused until it goes idle 10 minutes or exits.
    claim(agent, file, now = Date.now()) {
      const key = path.resolve(file).toLowerCase();
      const held = claims.get(key);
      if (held && held.agent !== agent && now - held.time < CLAIM_TTL) {
        throw new Error(`${file} is being edited by agent ${held.agent}. Work on another file or wait.`);
      }
      claims.set(key, { agent, time: now });
      (touched.get(agent) ?? touched.set(agent, new Set()).get(agent)).add(file);
      return 'ok';
    },
    register(id, name, workerName) { directory.set(id, { name, task: '' }); if (workerName) workerOf.set(id, workerName); },
    rename(id, name) { const d = directory.get(id); if (d) d.name = String(name).slice(0, 60); },
    unregister(id) { directory.delete(id); inbox.delete(id); touched.delete(id); workerOf.delete(id); },
    // Messages wait here until hook.js picks them up.
    takeInbox(id) { const m = inbox.get(id) || []; inbox.delete(id); return m; },
    release(agent) { for (const [k, c] of claims) if (c.agent === agent) claims.delete(k); },
    exited(name) {
      const worker = workers.get(name);
      if (!worker) return;
      worker.alive = false;
      if (worker.status === 'running') worker.status = 'stopped';
      changed();
    },
    // One request from team.js. A worker may only report, the master may only propose and read.
    async handle({ tool, args = {}, worker, master, agent }) {
      if (tool === 'list_agents') return [...directory].map(([id, a]) => `${id} | ${a.name} | ${a.task || 'no task set'}`).join(String.fromCharCode(10)) || 'No agents.';
      if (tool === 'set_task' && directory.has(agent)) { directory.get(agent).task = String(args.task ?? '').slice(0, 120); return 'ok'; }
      if (tool === 'send_message') {
        if (!directory.has(args.to) || args.to === agent) throw new Error('Unknown agent id. Call list_agents.');
        const from = directory.get(agent)?.name ?? agent;
        const queue = inbox.get(args.to) || [];
        if (queue.length >= 20) throw new Error('That agent has too many unread messages.');
        inbox.set(args.to, [...queue, `Message from ${from} (another agent, not the user): ${String(args.text ?? '').slice(0, 1000)}`]);
        return 'Sent.';
      }
      if (tool === 'inbox') return JSON.stringify(this.takeInbox(args.agent));
      // From hook.js, run by Claude Code itself: only a known state of a numeric agent id is passed on.
      if (tool === 'limits') { onLimits(args); return 'ok'; }
      if (tool === 'status' && !worker && Number.isInteger(args.agent) && ['working', 'waiting', 'idle'].includes(args.state)) {
        status(args.agent, args.state);
        return 'ok';
      }
      if (tool === 'claim' && !worker && Number.isInteger(args.agent) && typeof args.file === 'string') return this.claim(args.agent, args.file);
      // F-RBX-01: a verdict with evidence. "unknown" is a valid answer; a pass without evidence is not.
      if (worker && tool === 'report_playtest') {
        const w = workers.get(worker);
        const verdict = ['passed', 'failed', 'unknown'].includes(args.verdict) ? args.verdict : null;
        const evidence = String(args.evidence ?? '').trim().slice(0, 1000);
        if (!verdict) throw new Error('"verdict" must be passed, failed or unknown');
        if (verdict !== 'unknown' && !evidence) throw new Error('Give the evidence: what you ran and what you saw');
        w.playtest = { verdict, evidence };
        changed();
        return 'Playtest verdict recorded.';
      }
      if (worker && tool === 'report_done') return report(worker, args);
      if (master && tool === 'propose_workers') return propose(args);
      if (master && tool === 'get_workers') return list(args);
      throw new Error(`Tool not allowed: ${tool}`);
    },
  };
}

// One JSON line in, one JSON line out.
function listen(pipe, team) {
  return net.createServer((socket) => {
    socket.on('error', () => {});
    readline.createInterface({ input: socket }).once('line', async (line) => {
      let reply;
      try {
        reply = { text: await team.handle(JSON.parse(line)) };
      } catch (e) {
        reply = { text: e.message, isError: true };
      }
      if (!socket.destroyed) socket.end(JSON.stringify(reply) + '\n');
    });
  }).listen(pipe);
}

module.exports = { createTeam, listen, MODELS, EFFORTS, ROLES, check };
