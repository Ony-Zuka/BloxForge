const { app, BrowserWindow, ipcMain, dialog, Notification, shell, screen } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const pty = require('node-pty');
const { createTeam, listen } = require('./orchestra');
const { syncSkills } = require('./skills-sync');
const { fetchStats } = require('./stats');
const { sessionTokens, findTranscript } = require('./tokens');
const { recentImages } = require('./images');
const { pathToFileURL } = require('url');
const versions = require('./versions');
const { createHistory } = require('./plan-history');
const { createBudget } = require('./budget');
const { createAccounts } = require('./accounts');

const local = path.join(os.homedir(), '.local', 'bin', 'claude.exe');
const CLAUDE = fs.existsSync(local) ? local : 'claude.exe';
const agents = new Map();
const sessions = new Map(); // agent id -> conversation id, to count its tokens
let win;
const TEAM_PIPE = `\\\\.\\pipe\\bloxforge-team-${process.pid}`;
let master = null; // { id, project }
let answerPlan = null;

// Secrets no agent may read. Passed with --settings so the project's own settings file is left alone.
const DENY = ['Read(./.env)', 'Read(./.env.*)', 'Read(./**/.env)', 'Read(./**/.env.*)',
  'Read(./**/*.key)', 'Read(./**/*.pem)', 'Read(~/.ssh/**)'];

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };

const hasTranscript = (session) => {
  const root = path.join(os.homedir(), '.claude', 'projects');
  return fs.existsSync(root) && fs.readdirSync(root).some((d) => fs.existsSync(path.join(root, d, `${session}.jsonl`)));
};

// Each panel keeps its conversation: resume it if it exists, otherwise start it under a known id.
// ponytail: after /clear the panel resumes the earlier conversation. Track ids with a hook if it matters.
function sessionArgs(project, slot) {
  const file = path.join(app.getPath('userData'), 'sessions.json');
  const all = readJson(file);
  const saved = all[project]?.[slot];
  if (saved && hasTranscript(saved)) return ['--resume', saved];
  const session = crypto.randomUUID();
  (all[project] ??= {})[slot] = session;
  fs.writeFileSync(file, JSON.stringify(all));
  return ['--session-id', session];
}


// Copies our skills into the game project and returns the launch flags for one agent.
// role: { master: true } or { worker: name } adds the team server, nothing for a plain agent.
function prepare(project, id, role) {
  syncSkills(path.join(__dirname, 'skills'), path.join(project, '.claude', 'skills'));
  const config = path.join(app.getPath('userData'), `mcp-${id}.json`);
  const mcpServers = { Roblox_Studio: { command: 'node', args: [path.join(__dirname, 'studio-lock.js')] } };
  {
    mcpServers.team = {
      command: 'node', args: [path.join(__dirname, 'team.js')],
      env: { BLOXFORGE_TEAM_PIPE: TEAM_PIPE, BLOXFORGE_WORKER: role?.worker || '', BLOXFORGE_MASTER: role?.master ? '1' : '', BLOXFORGE_AGENT: String(id) },
    };
  }
  fs.writeFileSync(config, JSON.stringify({ mcpServers }));
  const settings = path.join(app.getPath('userData'), 'settings.json');
  const hook = (state) => [{ hooks: [{ type: 'command', command: `node "${path.join(__dirname, 'hook.js')}" ${state}` }] }];
  const hooks = { UserPromptSubmit: [...hook('working'), ...hook('inbox')], Stop: hook('idle'),
    SessionStart: [{ matcher: 'startup|resume|clear', ...hook('idle')[0] }],
    Notification: [{ matcher: 'permission_prompt|elicitation_dialog', ...hook('waiting')[0] }, { matcher: 'idle_prompt', ...hook('idle')[0] }],
    PostToolUse: hook('inbox'),
    PreToolUse: [{ matcher: 'Edit|Write|MultiEdit|NotebookEdit', hooks: hook('claim')[0].hooks }] };
  // Subscription limits only reach the status line command: ours reports them, then feeds the user's own.
  const own = readJson(path.join(os.homedir(), '.claude', 'settings.json')).statusLine;
  const wrapper = `node "${path.join(__dirname, 'statusline.js')}"`;
  const statusLine = { ...own, type: 'command', command: own?.command ? `${wrapper} | ${own.command}` : `${wrapper} quiet` };
  fs.writeFileSync(settings, JSON.stringify({ permissions: { deny: DENY }, hooks, statusLine }));
  // Strict: only our MCP servers, so no unlocked Studio server or personal tool slips in.
  return ['--mcp-config', config, '--strict-mcp-config', '--settings', settings];
}

const send = (channel, ...args) => {
  if (win && !win.isDestroyed()) win.webContents.send(channel, ...args);
};

// F-GRID-02/03: states come from Claude Code hooks. A Windows notification when an agent needs you or finishes.
const shown = new Map();
const status = (id, state) => {
  send('status', id, state);
  if (state === 'working') typed.delete(id);
  const before = shown.get(id);
  const same = before === state;
  shown.set(id, state);
  if (same) return;
  if (before === undefined || state === 'working' || !win || win.isFocused() || !Notification.isSupported()) return;
  new Notification({
    title: 'BloxForge', body: state === 'waiting' ? `L'agent ${id} t'attend.` : `L'agent ${id} a terminé.`,
  }).on('click', () => win.show()).show();
};

const ICON = path.join(__dirname, 'assets', 'icon.png'); // drop the generated icon here (see docs/ICON_PROMPT.md)

// Panels where the user typed since the last prompt: waking them would send their draft.
const typed = new Set();
const waking = new Set();
const WAKE = 'Read your new BloxForge messages and act on them. If none or an empty one arrived, tell the sender (the Master if unknown) with send_message and ask to resend.';
// Text and Enter go separately: in one write, Enter can be taken as part of a paste.
function wake(id) {
  const term = agents.get(id);
  if (!term || typed.has(id) || waking.has(id)) return;
  waking.add(id);
  term.write(WAKE);
  setTimeout(() => {
    if (agents.get(id) === term && shown.get(id) === 'idle' && !typed.has(id)) term.write('\r');
    setTimeout(() => waking.delete(id), 5000);
  }, 200);
}

// Auto-accept is the user's switch in the window: no agent can set it.
let autoPlan = false;
let history = null; // created once the userData folder is known
const plans = () => (history ??= createHistory(path.join(app.getPath('userData'), 'plan-history.json')));
// Workers without permission prompts: the user's switch too, off until they turn it on. The DENY list still applies.
let fullRights = false;
ipcMain.on('full-rights', (_e, on) => { fullRights = on === true; });
ipcMain.on('auto-plan', (_e, on) => { autoPlan = on === true; });
ipcMain.handle('plan-history', (_e, project) => plans().list(project));

// Which Claude account new panels use. '' : the usual one.
let account = '';
let accounts = null;
const claudeAccounts = () => (accounts ??= createAccounts(path.join(app.getPath('userData'), 'accounts'), path.join(os.homedir(), '.claude')));
ipcMain.handle('accounts', () => claudeAccounts().list());
ipcMain.handle('logged-in', (_e, id) => claudeAccounts().loggedIn(id));
ipcMain.handle('add-account', () => claudeAccounts().add());
// Asked here, not in the page: it deletes that account's login from this machine.
ipcMain.handle('remove-account', async (_e, id) => {
  if (id === account || !claudeAccounts().dir(id)) return false;
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning', buttons: ['Supprimer', 'Annuler'], defaultId: 1, cancelId: 1, title: 'BloxForge',
    message: `Supprimer le compte ${id} de BloxForge ?`,
    detail: 'Sa connexion sur cet ordinateur est effacée. Les conversations, compétences et plugins sont gardés. Ton abonnement Claude n’est pas touché.',
  });
  if (response !== 0) return false;
  try {
    claudeAccounts().remove(id);
    fs.rmSync(path.join(app.getPath('userData'), `budget${id}.json`), { force: true });
    return true;
  } catch (e) {
    console.error('account not removed:', e.message);
    return false;
  }
});
ipcMain.handle('use-account', (_e, id) => {
  account = claudeAccounts().dir(id) ? id : '';
  claudeAccounts().share(account); // picks up tools and settings changed since last time
  budget = null; // each account has its own weekly limit
  return account;
});

// The daily budget is the user's setting too.
let budget = null;
const quota = () => (budget ??= createBudget(path.join(app.getPath('userData'), `budget${account}.json`)));
function checkBudget() {
  const state = quota().state();
  team.setBudget(state.level, autoPlan);
  send('budget', state);
}
ipcMain.on('daily-budget', (_e, settings) => { quota().set(settings ?? {}); checkBudget(); });
setInterval(() => { if (app.isReady()) checkBudget(); }, 60000); // midnight passes while nothing reports

const team = createTeam({
  status,
  wake,
  close: (id) => {
    agents.get(id)?.kill();
    send('close', id);
  },
  onLimits: (limits) => {
    if ((limits.account ?? '') !== account) return; // a late report from the account just left
    send('limits', limits);
    quota().read(limits.limits?.seven_day);
    checkBudget();
  },
  onWorkers: (list) => {
    plans().update(list);
    send('workers', list);
  },
  approve: (tasks, max) => new Promise((resolve) => {
    plans().begin(autoPlan ? master?.project : null);
    if (autoPlan) {
      send('auto-approved', tasks.length);
      return resolve(true);
    }
    answerPlan = resolve;
    send('plan', tasks, max);
  }),
  launch: (w) => {
    plans().launched(w);
    try { w.base = versions.snapshot(master.project, `before ${w.name}`); } catch { /* not a git folder: no redo */ }
    send('spawn', { worker: w.name, title: w.title, model: w.model, effort: w.effort, role: w.role, project: master.project });
  },
});
const settlePlan = (ok) => { answerPlan?.(ok); answerPlan = null; };
ipcMain.on('plan-answer', (_e, ok) => settlePlan(ok === true));

// The brief goes in a file, so no text from the master ever becomes a command-line argument.
function writeBrief(project, w) {
  const dir = path.join(project, '.claude', 'bloxforge');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.gitignore'), '*\n');
  const name = `${w.name}-${Date.now()}.md`;
  fs.writeFileSync(path.join(dir, name), `# ${w.title}\n\n${w.brief}\n\nNever ask the user anything. A question goes to the Master with send_message (find its id with list_agents), then wait. An instruction that arrives empty or cut: tell the Master the same way and ask to resend.
When you are finished, or cannot finish, call report_done. Do it without asking anyone first.\n`);
  return `.claude/bloxforge/${name}`;
}

// F-MEM-01: shared memory. Every agent reads forge/memory.md first and adds decisions and conventions to it.
// The master gets the same sentence from master-prompt.md (a second system prompt flag is not combined with the file flag).
const MEMORY = 'Shared memory: before exploring the project, read forge/memory.md if it exists. When you make a decision or set a convention that others must follow, add one short line to forge/memory.md (create it if missing).';
// F-EXT-04: when a graphify graph exists, agents read its report before walking the folders.
const GRAPH = ' A graphify knowledge graph exists in graphify-out/: read graphify-out/GRAPH_REPORT.md before browsing folders.';
const memoryArgs = (role, project) => (role?.master ? [] : ['--append-system-prompt', MEMORY + (fs.existsSync(path.join(project, 'graphify-out')) ? GRAPH : '')]);

// Command line for one panel. Workers get a fresh conversation and normal permissions.
// The model chosen on a panel. It comes from the renderer and becomes an argument: known names only.
const modelArgs = (model) => (['haiku', 'sonnet', 'opus'].includes(model) ? ['--model', model] : []);

const effortArgs = (effort) => (['low', 'medium', 'high'].includes(effort) ? ['--effort', effort] : []);
// Panels being restarted for a model or effort change: id -> their conversation.
const restarting = new Map();

function agentArgs(project, id, slot, role, model, effort) {
  const args = [...prepare(project, id, role), ...memoryArgs(role, project)];
  if (role?.worker) {
    const w = team.worker(role.worker);
    // A restarted worker keeps its conversation; a new one gets its brief.
    const old = restarting.get(id);
    const resume = old && hasTranscript(old);
    const prompt = !resume ? `Read ${writeBrief(project, w)} and do the task in it.` : w.status === 'running' ? 'Continue your task.' : null;
    Object.assign(w, modelArgs(model).length && { model }, effortArgs(effort).length && { effort });
    return [...args, ...(resume ? ['--resume', old] : ['--session-id', crypto.randomUUID()]), '--model', w.model, '--effort', w.effort,
      '--allowedTools', 'mcp__team__report_done,mcp__team__report_playtest,mcp__team__list_agents,mcp__team__send_message,mcp__team__set_task',
      // Read-only roles: no edit tools, and plan mode asks before anything else that changes state.
      // Workers never question the user. Read-only roles have no edit tools, and plan mode unless the user gave full rights.
      '--disallowedTools', w.readOnly ? 'AskUserQuestion,Edit,Write,NotebookEdit' : 'AskUserQuestion',
      ...(fullRights ? ['--permission-mode', 'bypassPermissions'] : w.readOnly ? ['--permission-mode', 'plan'] : []), ...(prompt ? ['--', prompt] : [])];
  }
  if (role?.master) {
    return [...args, ...modelArgs(model), ...effortArgs(effort), ...sessionArgs(project, 'master'), '--append-system-prompt-file', path.join(__dirname, 'master-prompt.md'),
      '--allowedTools', 'mcp__team__propose_workers,mcp__team__get_workers,mcp__team__close_worker,mcp__team__list_agents,mcp__team__send_message,mcp__team__set_task'];
  }
  return [...args, '--allowedTools', 'mcp__team__list_agents,mcp__team__send_message,mcp__team__set_task', ...modelArgs(model), ...effortArgs(effort), ...sessionArgs(project, slot)];
}

// The open game's plan and specification, sent again each time they change. Fixed paths, read only.
let watched = [];
const readText = (file) => {
  try { return fs.statSync(file).size > 1e6 ? null : fs.readFileSync(file, 'utf8'); } catch { return null; }
};
ipcMain.on('watch-game', (_e, project) => {
  for (const file of watched) fs.unwatchFile(file);
  watched = ['plan.json', 'spec.md'].map((name) => path.join(project, 'forge', name));
  const push = () => send('game', project, readText(watched[0]), readText(watched[1]));
  // ponytail: polling once a second. It also sees a file or folder that does not exist yet.
  for (const file of watched) fs.watchFile(file, { interval: 1000 }, push);
  push();
});

ipcMain.on('title-bar', (_e, color, symbolColor) => win.setTitleBarOverlay({ color, symbolColor }));

ipcMain.handle('stats', (_e, text) => fetchStats(String(text).slice(0, 300)));

ipcMain.handle('pick', async (_e, start) => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'], defaultPath: start || undefined });
  return r.canceled ? null : r.filePaths[0];
});

// The games folder: Claude Code trusts a folder and everything inside it, so one yes covers every game.
// Written only after the user picked the folder and confirmed here.
ipcMain.handle('trust-folder', async (_e, dir) => {
  const { response } = await dialog.showMessageBox(win, {
    type: 'question', buttons: ['Faire confiance', 'Annuler'], defaultId: 1, cancelId: 1, title: 'BloxForge',
    message: "Faire confiance à ce dossier et à tout ce qu'il contient ?",
    detail: [dir, '', 'Les agents y liront et y modifieront des fichiers sans redemander la confiance. Ne choisis que ton propre dossier de jeux.'].join('\n'),
  });
  if (response !== 0) return false;
  const file = path.join(os.homedir(), '.claude.json');
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  json.projects ??= {};
  const key = dir.split(path.sep).join('/');
  json.projects[key] = { ...json.projects[key], hasTrustDialogAccepted: true };
  fs.writeFileSync(file + '.bloxforge.bak', fs.readFileSync(file));
  fs.writeFileSync(file, JSON.stringify(json, null, 2));
  return true;
});

ipcMain.handle('start', (_e, id, project, slot, cols, rows, role, model, effort) => {
  if (role?.master) {
    if (master) throw new Error('A master is already running');
    team.setMax(role.max);
  }
  let term;
  let args;
  try {
    args = agentArgs(project, id, slot, role, model, effort);
    term = pty.spawn(CLAUDE, args, {
      cwd: project, cols, rows, name: 'xterm-256color',
      env: { ...process.env, ...(account && { CLAUDE_CONFIG_DIR: claudeAccounts().dir(account) }), BLOXFORGE_TEAM_PIPE: TEAM_PIPE, BLOXFORGE_AGENT: String(id), BLOXFORGE_ACCOUNT: account },
    });
  } catch (e) {
    if (role?.worker) team.exited(role.worker);
    throw e;
  }
  restarting.delete(id);
  if (role?.master) master = { id, project };
  agents.set(id, term);
  typed.delete(id);
  shown.delete(id);
  waking.delete(id);
  team.register(id, role?.worker ? `${role.worker} ${role.title}` : role?.master ? 'Master' : `Agent ${id}`, role?.worker, !!role?.master);
  sessions.set(id, args[Math.max(args.indexOf('--resume'), args.indexOf('--session-id')) + 1]);
  term.onData((d) => send('data', id, d));
  term.onExit(() => {
    agents.delete(id);
    sessions.delete(id);
    // A restart keeps the panel's files and the worker's place: only a real exit ends them.
    if (!restarting.has(id)) {
      team.release(id);
      team.unregister(id);
      if (role?.worker) team.exited(role.worker);
    }
    if (master?.id === id) { master = null; settlePlan(false); send('plan', null); }
    send('exit', id);
  });
});

// ponytail: transcripts re-read every 5 s. Fine for a few MB; track the file offset if it gets slow.
setInterval(() => {
  for (const [id, session] of sessions) { const t = sessionTokens(session); if (t) send('tokens', id, t); }
}, 5000);

// The last images the master named, shown as thumbnails here and on the overlay.
let images = []; // { file, name, url }
let imagesSeen = '';
function readImages() {
  const log = master && findTranscript(sessions.get(master.id));
  let files = [];
  if (log) {
    try {
      const stamp = `${log} ${fs.statSync(log).mtimeMs}`;
      if (stamp === imagesSeen) return;
      imagesSeen = stamp;
      files = recentImages(fs.readFileSync(log, 'utf8'), [master.project, path.join(log.slice(0, -'.jsonl'.length), 'tool-results')]);
    } catch { return; }
  } else imagesSeen = '';
  if (files.join() === images.map((i) => i.file).join()) return;
  images = files.flatMap((file) => {
    try {
      if (fs.statSync(file).size > 8e6) return [];
      const type = path.extname(file).slice(1).toLowerCase().replace('jpg', 'jpeg');
      return [{ file, name: path.basename(file), url: `data:image/${type};base64,${fs.readFileSync(file).toString('base64')}` }];
    } catch { return []; }
  });
  sendImages();
}
function sendImages() {
  send('images', images);
  if (overlay && !overlay.isDestroyed()) overlay.webContents.send('images', images);
}
setInterval(readImages, 3000);

// One image full screen, on the screen of the window that asked. A click or a key closes it.
let viewer = null;
ipcMain.on('open-image', (e, file) => {
  if (!images.some((i) => i.file === file)) return; // only what is on show
  const from = BrowserWindow.fromWebContents(e.sender);
  viewer?.destroy();
  viewer = new BrowserWindow({ ...screen.getDisplayMatching(from.getBounds()).bounds, frame: false, fullscreen: true, alwaysOnTop: true, backgroundColor: '#000000' });
  viewer.setContentProtection(from === overlay); // asked from the overlay: stays out of captures too
  viewer.setAlwaysOnTop(true, 'screen-saver');
  viewer.on('closed', () => { viewer = null; });
  viewer.loadFile('viewer.html', { hash: encodeURIComponent(pathToFileURL(file).href) });
});

// F-VER-01: save and restore versions of the game folder. A restore asks which version, and keeps the one it replaces.
ipcMain.handle('history', (_e, project) => {
  try {
    return { changed: versions.changed(project), versions: versions.list(project).map(({ time, label }) => ({ time, label: label.replace('BloxForge: ', '') })) };
  } catch { return null; } // not a git folder
});
// The skills really on disk: ours, then the ones already in the game.
ipcMain.handle('skills', (_e, project) => {
  const read = (root) => {
    try {
      return fs.readdirSync(root).map((name) => {
        const text = readText(path.join(root, name, 'SKILL.md'));
        return text && [name, (/^description:\s*(.+)$/m.exec(text)?.[1] ?? '').slice(0, 200)];
      }).filter(Boolean);
    } catch { return []; }
  };
  const shipped = read(path.join(__dirname, 'skills'));
  const names = new Set(shipped.map(([n]) => n));
  return { shipped, own: project ? read(path.join(project, '.claude', 'skills')).filter(([n]) => !names.has(n)) : [] };
});
ipcMain.handle('save-version', (_e, project) => {
  try { versions.snapshot(project, 'saved by you'); return 'Version saved.'; } catch (e) { return `Not saved: ${e.message.split(String.fromCharCode(10))[0]}`; }
});
ipcMain.handle('restore-version', async (_e, project) => {
  let list;
  try { list = versions.list(project).slice(0, 6); } catch (e) { return `No history: ${e.message.split(String.fromCharCode(10))[0]}`; }
  if (!list.length) return 'No saved version yet.';
  const r = await dialog.showMessageBox(win, {
    type: 'question', message: 'Restore which version?', detail: 'The current state is saved first. Files created since stay in place.',
    buttons: [...list.map((v) => `${new Date(v.time).toLocaleString()} - ${v.label.replace('BloxForge: ', '')}`), 'Cancel'], cancelId: list.length, defaultId: list.length,
  });
  if (r.response === list.length) return 'Cancelled.';
  try { versions.restore(project, list[r.response].commit); return 'Restored. Your previous state is in the list.'; } catch (e) { return `Not restored: ${e.message.split(String.fromCharCode(10))[0]}`; }
});

// F-VAL-01: refuse a worker's result. The folder goes back to how it was before the worker, and the refused state stays in the history.
ipcMain.handle('redo-worker', async (_e, name) => {
  const w = team.worker(name);
  if (!w?.base || !master) return 'No saved state for this worker.';
  const r = await dialog.showMessageBox(win, {
    type: 'warning', buttons: ['Refuse and go back', 'Cancel'], defaultId: 1, cancelId: 1,
    message: `Undo everything since ${name} started?`, detail: 'This also removes changes other agents made since then. The current state is saved first and can be restored.',
  });
  if (r.response !== 0) return 'Cancelled.';
  try { versions.restore(master.project, w.base); return 'Back to before the worker. Ask the master to redo the task.'; } catch (e) { return `Not restored: ${e.message.split(String.fromCharCode(10))[0]}`; }
});

// F-QOL-07: only the folder the user picked, and a place file found directly inside it.
ipcMain.handle('rename-agent', (_e, id, name) => team.rename(id, name));
ipcMain.handle('open-folder', async (_e, project) => (fs.existsSync(project) ? (await shell.openPath(project)) || 'Opened.' : 'Folder not found.'));
ipcMain.handle('open-studio', async (_e, project) => {
  const place = fs.existsSync(project) && fs.readdirSync(project).find((f) => /\.rbxlx?$/i.test(f));
  if (!place) return 'No .rbxl or .rbxlx file in the game folder.';
  return (await shell.openPath(path.join(project, place))) || `Opening ${place}.`;
});

// F-EXT-05: obsidian://open?path=<absolute path of a note>. The Obsidian doc defines path for a file inside a vault Obsidian already knows;
// a folder is not documented, so a note of forge/ is opened. Nothing happens if Obsidian is not installed or the folder is not one of its vaults.
ipcMain.handle('open-obsidian', async (_e, project) => {
  const note = ['spec.md', 'memory.md'].map((n) => path.join(project, 'forge', n)).find((f) => fs.existsSync(f));
  if (!note) return 'No note in forge/ yet (spec.md or memory.md).';
  await shell.openExternal(`obsidian://open?path=${encodeURIComponent(note)}`);
  return `Asked Obsidian to open ${path.basename(note)}. The forge/ folder must be a vault in Obsidian.`;
});

// F-EXT-01: which optional tools are installed. Read only: nothing is installed or downloaded.
const { execFile } = require('child_process');
const probe = (cmd) => new Promise((done) => {
  execFile(cmd, ['--version'], { timeout: 4000, windowsHide: true }, (err, out) => done(err ? null : String(out).trim().split(/\r?\n/)[0].slice(0, 60)));
});
ipcMain.handle('tools', async () => Promise.all(['rtk', 'graphify', 'ollama', 'headroom'].map(async (t) => [t, await probe(t)])));

// F-LOC-01: graphics card, video memory, RAM and free disk. Read only. No NVIDIA card or no nvidia-smi: video memory is unknown.
ipcMain.handle('machine', () => new Promise((done) => {
  const gb = (bytes) => `${(bytes / 2 ** 30).toFixed(1)} GB`;
  const base = [['RAM', gb(os.totalmem())]];
  try { const d = fs.statfsSync(app.getPath('home')); base.push(['Free disk', gb(d.bavail * d.bsize)]); } catch { /* unknown */ }
  execFile('nvidia-smi', ['--query-gpu=name,memory.total,memory.free', '--format=csv,noheader,nounits'], { timeout: 4000, windowsHide: true }, (err, out) => {
    const [name, total, free] = err ? [] : String(out).trim().split(/\r?\n/)[0].split(",").map((x) => x.trim());
    // F-LOC-06/12: the model must fit in free video memory minus a margin (20% of the total by default). An estimate, not a promise.
    const budget = name ? Number(free) / 1024 - 0.2 * (Number(total) / 1024) : 0;
    const verdict = !name ? 'no local model: no graphics card detected' : budget < 1.5 ? 'no local model fits now (budget ' + budget.toFixed(1) + ' GB)' : 'models up to about ' + (budget * 0.85).toFixed(1) + ' GB fit (budget ' + budget.toFixed(1) + ' GB, estimate)';
    base.push(['Local models', verdict]);
    done([...(name ? [['Graphics card', name], ['Video memory', `${(total / 1024).toFixed(1)} GB`], ['Free video memory', `${(free / 1024).toFixed(1)} GB`]] : [['Graphics card', 'not detected']]), ...base]);
  });
}));

// The overlay: always on top, and left out of screen captures so Studio screenshots never show it.
let overlay = null;
ipcMain.on('overlay-toggle', () => {
  if (overlay) return overlay.close();
  const file = path.join(app.getPath('userData'), 'overlay.json');
  const saved = readJson(file);
  const main = screen.getDisplayMatching(win.getBounds());
  const area = (screen.getAllDisplays().find((d) => d.id !== main.id) ?? main).workArea;
  // A saved place on a screen that is gone is forgotten.
  const visible = Number.isFinite(saved.x) && screen.getAllDisplays().some((d) => saved.x < d.bounds.x + d.bounds.width && saved.x + saved.width > d.bounds.x && saved.y >= d.bounds.y && saved.y < d.bounds.y + d.bounds.height);
  overlay = new BrowserWindow({
    ...(visible ? saved : { width: 420, height: 520, x: area.x + area.width - 440, y: area.y + 20 }),
    minWidth: 300, minHeight: 300, frame: false, alwaysOnTop: true, maximizable: false, fullscreenable: false, show: false,
    backgroundColor: '#100d17', webPreferences: { preload: path.join(__dirname, 'overlay-preload.js') },
  });
  overlay.setContentProtection(true);
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.once('ready-to-show', () => {
    overlay.showInactive(); // does not take the focus from Studio
    sendImages();
  });
  overlay.on('close', () => {
    try { fs.writeFileSync(file, JSON.stringify(overlay.getBounds())); } catch { /* opens at the default place */ }
  });
  overlay.on('closed', () => { overlay = null; send('overlay', false); });
  overlay.loadFile('overlay.html');
  send('overlay', true);
});
ipcMain.on('overlay-state', (_e, state) => {
  if (overlay && !overlay.isDestroyed()) overlay.webContents.send('overlay-state', state);
});
// A line for the master. Never into a question (Enter would answer it) nor after a draft (it would be sent with it).
ipcMain.handle('overlay-send', (e, value) => {
  const id = master?.id;
  const term = agents.get(id);
  const text = String(value).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ').trim().slice(0, 2000);
  if (e.sender !== overlay?.webContents || !term || !text || !['idle', 'working'].includes(shown.get(id))) return shown.get(id) === 'waiting' ? 'waiting' : 'none';
  if (typed.has(id) || waking.has(id)) return 'draft';
  waking.add(id); // nothing else is typed in until Enter is sent
  term.write(text);
  setTimeout(() => {
    if (agents.get(id) === term && shown.get(id) !== 'waiting') term.write('\r');
    waking.delete(id);
  }, 200);
  return null;
});

ipcMain.on('input', (_e, id, d) => {
  // Terminal reports and arrow keys start with Escape, a paste does too. Answering a prompt is not a draft.
  if (shown.get(id) !== 'waiting' && (!d.startsWith('\x1b') || d.startsWith('\x1b[200~'))) typed.add(id);
  agents.get(id)?.write(d);
});
ipcMain.on('resize', (_e, id, c, r) => agents.get(id)?.resize(c, r));
ipcMain.on('stop', (_e, id) => agents.get(id)?.kill());
// Stops one panel and answers once it is gone, so it can be started again (model change).
ipcMain.handle('stop-wait', (_e, id) => new Promise((resolve) => {
  const term = agents.get(id);
  if (!term) return resolve();
  restarting.set(id, sessions.get(id));
  term.onExit(() => resolve()); // registered after the cleanup listener, so it runs after it
  term.kill();
}));

if (process.env.BLOXFORGE_SMOKE) app.setPath('userData', path.join(process.env.BLOXFORGE_SMOKE, 'userdata'));

app.setName('BloxForge');
app.setAppUserModelId('BloxForge'); // taskbar grouping and name
app.whenReady().then(() => {
  listen(TEAM_PIPE, team);
  win = new BrowserWindow({
    width: 1600, height: 900, backgroundColor: '#100d17', title: 'BloxForge', icon: fs.existsSync(ICON) ? ICON : undefined,
    autoHideMenuBar: true, minWidth: 900, minHeight: 600,
    // No Windows title bar or accent border: only the three window buttons, in the app's colors.
    titleBarStyle: 'hidden', accentColor: false,
    titleBarOverlay: { color: '#100d17', symbolColor: '#ece8f5', height: 37 },
    show: false, // shown once painted, so a light theme does not flash dark
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  win.once('ready-to-show', () => win.show());
  // F-QOL-05: closing kills every agent, so ask first when some are open.
  win.on('close', (e) => {
    if (!agents.size || process.env.BLOXFORGE_SMOKE) return;
    const n = dialog.showMessageBoxSync(win, {
      type: 'warning', buttons: ['Close', 'Cancel'], defaultId: 1, cancelId: 1,
      message: `${agents.size} agent(s) still open.`, detail: 'Closing stops them. Conversations can be resumed at the next start.',
    });
    if (n !== 0) e.preventDefault();
  });
  win.on('closed', () => { overlay?.destroy(); viewer?.destroy(); });
  win.loadFile('index.html');
  if (process.env.BLOXFORGE_SMOKE) smoke(process.env.BLOXFORGE_SMOKE);
});

app.on('window-all-closed', () => {
  for (const t of agents.values()) t.kill();
  app.quit();
});

// Self-test: BLOXFORGE_SMOKE=<project folder> starts 2 agents and a master, approves a one-worker
// plan, saves screenshots there, quits. Nothing is sent to a model from an untrusted folder.
function smoke(project) {
  const page = (js) => win.webContents.executeJavaScript(js);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const shot = async (name) => {
    await win.webContents.capturePage(); // the first capture can still hold the previous frame
    await wait(300);
    fs.writeFileSync(path.join(project, `smoke-${name}.png`), (await win.webContents.capturePage()).toPNG());
  };
  win.webContents.once('did-finish-load', async () => {
    await wait(1500);
    await shot('empty');
    await page(`openProject(${JSON.stringify(project)}); launch(2)`);
    await page(`$('master').click()`);
    await wait(10000);
    const plan = team.handle({ tool: 'propose_workers', args: { tasks: [
      { title: 'Shop', role: 'scout', brief: 'Build the shop screen.\n<b>shown as text</b>', model: 'haiku', effort: 'low', reason: 'self-test' },
    ] }, master: true });
    await wait(500);
    await shot('plan');
    console.log('focused button:', await page('document.activeElement.id'));
    await page(`$('plan-yes').click()`);
    console.log(await plan);
    await wait(8000);
    for (const theme of ['dark', 'light']) {
      await page(`applyTheme('${theme}'); document.querySelector('.agent textarea').focus()`);
      await wait(500);
      await shot(theme);
    }
    win.setContentSize(1280, 720);
    await wait(1000);
    await shot('small');
    await page(`document.querySelector('.agent .zoom').click()`);
    await wait(1000);
    await shot('max');
    await page(`document.querySelector('.agent .zoom').click()`);
    await wait(1000);
    await shot('restored');
    // Model picker: changing it restarts the panel.
    const pickers = "[...document.querySelectorAll('.agent select')].map((s) => s.value || '-').join()";
    console.log('models:', await page(pickers));
    await page(`{ for (const s of document.querySelectorAll('.agent select.effort')) { s.value = 'medium'; window.confirm = () => true; s.onchange(); } }`);
    await wait(8000);
    console.log('models after:', await page(pickers), 'states:', await page("[...document.querySelectorAll('.agent')].map((a) => a.dataset.state).join()"), 'processes:', agents.size);
    await shot('model');
    // UI checks: save/start team, favorites, send to all, rename reaching the team directory.
    await page(`$('save-team').click()`);
    console.log('team saved:', await page(`localStorage['team:' + project]`), 'start enabled:', !(await page(`$('load-team').disabled`)));
    await page(`$('fav-text').value = 'hello'; $('fav-add').click()`);
    console.log('favorites:', await page(`localStorage.favs`));
    await page(`{ const i = document.querySelector('.agent input'); i.value = 'Renamed'; i.dispatchEvent(new Event('input')); }`);
    await wait(300);
    console.log('directory:', team.handle({ tool: 'list_agents', agent: 1 }) instanceof Promise ? (await team.handle({ tool: 'list_agents', agent: 1 })).split('\n').slice(0, 5).join(' / ') : '');
    // Write the example plan, then change it, to see the pages follow the file.
    const file = path.join(project, 'forge', 'plan.json');
    fs.rmSync(file, { force: true });
    win.setContentSize(1600, 900);
    await page(`showView('roadmap')`);
    await wait(2000);
    await shot('noplan');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.copyFileSync(path.join(__dirname, 'docs', 'plan.example.json'), file);
    await wait(2500);
    await shot('roadmap');
    console.log('progress:', await page(`$('percent').textContent`));
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('"doing"', '"done"'));
    await wait(2500);
    console.log('after change:', await page(`$('percent').textContent`));
    await page(`{ const i = document.querySelectorAll('.agent input')[1]; i.value = 'Gameplay scripts'; }`);
    for (const name of ['specification', 'map']) {
      await page(`showView('${name}')`);
      await wait(500);
      await shot(name);
    }
    await page(`applyTheme('dark')`);
    await wait(500);
    await shot('map-dark');
    console.log('map agents:', await page(`[...document.querySelectorAll('svg.map title')].map((t) => t.textContent).filter((t) => t.endsWith('works here')).join(' / ')`));
    await page(`applyTheme('dark'); showView('home')`);
    await wait(500);
    await shot('home');
    await page(`remember(${JSON.stringify(project)}); document.querySelector('.type').click()`);
    await wait(500);
    await shot('home-roblox');
    await page(`showView('stats'); refreshStats('https://www.roblox.com/games/189707/x')`);
    await wait(8000);
    await shot('stats');
    console.log('stats:', await page(`(saved().last?.name || statsError)`));
    for (const name of ['usage', 'tasks', 'changes', 'skills', 'setup']) {
      await page(`showView('${name}')`);
      await wait(500);
      await shot(name);
    }
    await page(`haloPreview(true)`);
    await wait(500);
    await shot('halo');
    await page(`haloPreview(false); showView('agents')`);
    await wait(500);
    await shot('footers');
    win.unmaximize(); // a maximized window ignores the new size
    win.setContentSize(900, 600);
    await wait(1000);
    await shot('minimum');
    await page(`showView('setup')`);
    await wait(2500);
    console.log('machine:', await page(`document.querySelector('#page h2').nextElementSibling.textContent`));
    console.log('tools:', await page(`[...document.querySelectorAll('#page h2')].find((h) => /^(Tools|Outils)$/.test(h.textContent)).nextElementSibling.textContent`));
    // Games folder button: dialogs replaced so the click can run unattended.
    ipcMain.removeHandler('pick'); ipcMain.handle('pick', () => project);
    ipcMain.removeHandler('trust-folder'); ipcMain.handle('trust-folder', () => true);
    await page(`showView('setup')`);
    await wait(500);
    await page(`[...document.querySelectorAll('#page button')].find((b) => /^(Choose folder|Choisir le dossier)$/.test(b.textContent)).click()`);
    await wait(1000);
    console.log('games folder:', await page(`localStorage.gamesRoot`), '| shown:', await page(`[...document.querySelectorAll('#page .note')].map((n) => n.textContent).join(' / ')`));
    console.log('lang:', await page(`document.documentElement.lang + ' ' + document.querySelector('#views button').textContent`));
    console.log('untranslated:', await page(`JSON.stringify(untranslated())`));
    console.log('agents alive:', agents.size);
    await page(`$('fav-text').value = 'ping'; $('send-all').click()`); // last: Enter on the trust screen quits those agents
    console.log('send to all:', await page(`$('top').textContent`));
    win.close();
  });
}
