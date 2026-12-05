const $ = (id) => document.getElementById(id);
const agents = new Map(); // id -> { term, fit, box, state, timer }
let project = null;
let nextId = 1;

const TERM_THEMES = {
  dark: { background: '#0b0911', foreground: '#ece8f5', cursor: '#ff4fa3', selectionBackground: '#8b5cf655' },
  light: { background: '#f3f0f9', foreground: '#221c30', cursor: '#d6246e', selectionBackground: '#8b5cf640' },
};
let theme;
// One per agent, in launch order. Shown on its panel, in the side list, and on its tasks and changes.
const AGENT_COLORS = ['#ff4fa3', '#38a9c4', '#f08a3c', '#3dac6a', '#a678e0', '#e0ad33', '#e0526a', '#7f8fb5'];

function applyTheme(name) {
  theme = name;
  document.documentElement.dataset.theme = name;
  const css = getComputedStyle(document.documentElement);
  forge.titleBar(css.getPropertyValue('--bg').trim(), css.getPropertyValue('--text').trim());
  $('theme').textContent = name === 'dark' ? 'Light theme' : 'Dark theme';
  for (const a of agents.values()) a.term.options.theme = TERM_THEMES[name];
}

const ICONS = {
  max: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

// The list on the home page. Called for what the user opened, newest first.
function remember(dir) {
  let list = [];
  try { list = JSON.parse(localStorage.projects || '[]'); } catch { /* start over */ }
  localStorage.projects = JSON.stringify([dir, ...list.filter((d) => d !== dir)].slice(0, 20));
}

function openProject(dir) {
  project = dir;
  // Folder name only; the full path is in the tooltip.
  $('path').textContent = dir.split(/[\\/]/).filter(Boolean).pop() ?? dir;
  $('path').title = dir;
  $('path').classList.add('set');
  $('add').disabled = false;
  $('save-version').disabled = $('restore-version').disabled = $('open-folder').disabled = $('open-studio').disabled = $('open-obsidian').disabled = false;
  $('master').disabled = [...agents.values()].some((a) => a.role?.master);
  // views.js loads after this file; on startup it asks for the plan itself.
  if (typeof showView === 'function') {
    plan = spec = null;
    forge.watchGame(dir);
    statsError = '';
    renderPage();
    if (view === 'stats') refreshStats();
  }
}

function layout() {
  $('grid').style.gridTemplateColumns = `repeat(${Math.ceil(Math.sqrt(agents.size)) || 1}, minmax(0, 1fr))`;
  $('grid').hidden = !agents.size;
  $('empty').hidden = !!agents.size;
  if (!$('grid').querySelector('.max')) $('grid').classList.remove('solo');
  overview();
}

// null: back to the grid.
function maximize(box) {
  for (const a of agents.values()) a.box.classList.toggle('max', a.box === box);
  $('grid').classList.toggle('solo', !!box);
}

// Subscription limits, as Claude Code reports them after an agent's first reply.
const limits = {};
forge.onLimits(({ limits: l, agent: id, context, duration }) => {
  Object.assign(limits, l);
  const agent = agents.get(id);
  if (agent) {
    if (Number.isFinite(context)) agent.setContext(Math.round(context));
    if (Number.isFinite(duration)) agent.duration = duration;
  }
  overview();
  if (typeof view !== 'undefined' && view === 'usage') renderPage();
});

// Pace on the weekly limit, in percent per day (0: no limit), and when the user's week starts ('' : as Claude reports it).
let today = null;
const budgetSettings = () => ({
  daily: Number(localStorage.dailyBudget ?? 14),
  pause: Number(localStorage.pauseAt ?? 15),
  weekDay: localStorage[weekKey('weekDay')] ? Number(localStorage[weekKey('weekDay')]) : null,
  weekTime: localStorage[weekKey('weekTime')] || '00:00',
});
// The week starts when each account's does.
const weekKey = (key) => key + (localStorage.account || '');
const accountName = (id) => (id ? `Account ${id}` : 'Main account');
// The sidebar switch, shown once there is a second account.
async function showAccounts() {
  const ids = await forge.accounts();
  $('account').replaceChildren(...['', ...ids].map((id) => Object.assign(el('option', '', accountName(id)), { value: id })));
  $('account').value = localStorage.account || '';
  $('account').hidden = !ids.length;
}
$('account').onchange = async () => {
  await switchAccount($('account').value);
  await showAccounts(); // back to the real one if the switch was refused
  if (typeof view !== 'undefined' && view === 'setup') renderPage();
};
forge.useAccount(localStorage.account || '').then((id) => {
  localStorage.account = id;
  showAccounts();
  forge.dailyBudget(budgetSettings());
});

// Switching restarts the running panels on the other account; their conversations are shared.
let switching = false;
async function switchAccount(id) {
  if (switching || id === (localStorage.account || '')) return;
  const open = [...agents.values()].filter((a) => !['stopped', 'error'].includes(a.box.dataset.state));
  const busy = open.some((a) => ['working', 'waiting'].includes(a.box.dataset.state));
  if (busy && !confirm(localStorage.lang === 'en' ? 'Some agents are busy. Restart them on the other account now?' : 'Des agents travaillent. Les relancer maintenant sur l\'autre compte ?')) return;
  // Panels moved to an account with no login would all sit on its first-run screen.
  if (open.length && !(await forge.loggedIn(id))) {
    alert(localStorage.lang === 'en'
      ? 'This account is not logged in yet. Close the agents, switch to it, launch one agent and log in.'
      : "Ce compte n'est pas encore connecté. Ferme les agents, passe dessus, lance un seul agent et connecte-toi.");
    return;
  }
  switching = true;
  try {
    await Promise.all(open.map((a) => a.halt()));
    localStorage.account = await forge.useAccount(id);
    for (const key of Object.keys(limits)) delete limits[key];
    today = null;
    forge.dailyBudget(budgetSettings());
    overview();
    for (const a of open) await a.resume();
  } finally {
    switching = false;
  }
}
forge.onBudget((state) => { today = state; overview(); });

// Side list and top bar. Only what the app really knows.
function overview() {
  const all = [...agents.values()];
  $('list').replaceChildren(...all.map((a) => {
    const item = el('button');
    item.append(el('i', `dot ${a.state.textContent}`), el('span', '', a.box.querySelector('input').value));
    item.title = a.state.textContent;
    item.classList.add('by-agent');
    item.style.setProperty('--agent', a.color);
    item.onclick = () => {
      showView('agents');
      if ($('grid').classList.contains('solo')) maximize(a.box);
      a.term.focus();
    };
    return item;
  }));
  const count = (n, label) => {
    const span = el('span');
    span.append(el('b', '', String(n)), ` ${label}`);
    return span;
  };
  const parts = [count(all.length, all.length === 1 ? 'agent' : 'agents'),
    count(all.filter((a) => a.state.textContent === 'working').length, 'working')];
  const master = all.find((a) => a.role?.master && a.state.textContent !== 'stopped');
  if (master) {
    const open = all.filter((a) => a.role?.worker && a.state.textContent !== 'stopped').length;
    parts.push(count(`${open}/${master.role.max}`, 'workers'));
  }
  for (const [key, label] of [['five_hour', 'used (5 h)'], ['seven_day', 'used (week)']]) {
    const l = limits[key];
    if (!l || l.resets_at * 1000 < Date.now()) continue;
    const part = count(`${Math.round(l.used_percentage)}%`, label);
    part.title = new Date(l.resets_at * 1000).toLocaleString();
    if (l.used_percentage >= 80) part.className = 'warn';
    parts.push(part);
    if (key === 'five_hour') parts.push(el('span', '', resetTime(l)));
  }
  if (localStorage.account) parts.push(el('span', '', accountName(localStorage.account)));
  if (today?.limit) {
    const part = count(`${today.used}/${today.limit}%`, today.level === 'ok' ? 'max today' : 'max today, paused');
    if (today.level !== 'ok') part.className = 'warn';
    parts.push(part);
  }
  $('top').replaceChildren(...parts);
}

function setState(agent, text) {
  if (agent.state.textContent === text) return;
  agent.state.textContent = text;
  agent.box.dataset.state = text;
  overview();
}

// role: { master, max } or { worker, title, model, effort, project }, nothing for a plain agent.
async function addAgent(role) {
  showView('agents');
  const id = nextId++;
  const box = document.createElement('section');
  box.className = 'agent';
  box.innerHTML = `<div class="bar"><svg class="mascot" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="4" fill="var(--agent)"/><rect x="11" y="2" width="2" height="5" fill="var(--agent)"/><circle cx="12" cy="2.5" r="2" fill="var(--agent)"/><circle cx="9" cy="13" r="2" fill="#fff"/><circle cx="15" cy="13" r="2" fill="#fff"/><circle cx="9" cy="13" r="1" fill="#111"/><circle cx="15" cy="13" r="1" fill="#111"/></svg><i class="dot"></i><input aria-label="Agent name"><span class="state"></span>`
    + `<button class="icon zoom" title="Maximize or restore" aria-label="Maximize or restore">${ICONS.max}</button>`
    + `<button class="icon close" title="Close agent" aria-label="Close agent">${ICONS.close}</button></div><div class="term"></div>`;
  const usage = el('div', 'agent-usage'); // not "usage": #page takes the view name as its class
  const tokens = el('span', 'chip', 'tokens: ...');
  tokens.dataset.tokens = id;
  const percent = el('span', '', 'context -');
  const track = bar(0);
  // A command is typed only into an idle agent: Enter must never answer a question on screen.
  const type = (command) => {
    const agent = agents.get(id);
    if (agent.hooked && box.dataset.state === 'idle') forge.input(id, `${command}\r`);
    else $('top').textContent = 'Wait until the agent has answered and is idle.';
  };
  usage.append(tokens, percent, track,
    button('Compact', () => type('/compact')),
    button('Clear', () => { if (confirm(localStorage.lang === 'en' ? 'Clear this conversation?' : 'Effacer cette conversation ?')) type('/clear'); }),
    button('Checkpoint', async () => { $('top').textContent = await forge.saveVersion(role?.project || project); }));
  const strip = el('div', 'shots');
  box.append(strip, usage);
  const name = box.querySelector('input');
  name.value = role?.master ? 'Master' : role?.worker ? `${role.worker} ${role.title}` : `Agent ${id}`;
  name.oninput = () => { overview(); forge.rename(id, name.value); };
  // Role badge, built as text: the title and settings come from the master.
  if (role) {
    name.before(el('span', role.master ? 'chip master' : 'chip', role.master ? 'lead' : role.role));
  }
  // Model and effort pickers. A worker starts with what the approved plan says.
  const saved = (key, fallback) => (role?.master ? localStorage[key] || fallback : '');
  const choice = { model: role?.worker ? role.model : saved('masterModel', 'sonnet'), effort: role?.worker ? role.effort : saved('masterEffort', 'high') };
  const pickers = [['model', ['haiku', 'sonnet', 'opus'], 'Model of this agent. Changing it restarts the agent and keeps the conversation.'],
    ['effort', ['low', 'medium', 'high'], 'Thinking effort. Changing it restarts the agent and keeps the conversation.']].map(([key, values, title]) => {
    const picker = el('select', key);
    picker.title = title;
    for (const v of [...(role ? [] : ['']), ...values]) {
      const option = el('option', '', v || (key === 'model' ? 'default model' : 'default effort'));
      option.value = v;
      if (v) option.dataset.notr = '';
      picker.append(option);
    }
    picker.value = choice[key];
    return picker;
  });
  name.after(...pickers);
  maximize(null); // a terminal cannot size itself while hidden
  $('grid').append(box);
  $('grid').hidden = false; // visible before the terminal is measured
  $('empty').hidden = true;

  const term = new Terminal({ theme: TERM_THEMES[theme], minimumContrastRatio: 4.5, fontSize: termSize(), fontFamily: 'Cascadia Mono, Consolas, monospace' });
  const fit = new FitAddon.FitAddon();
  term.loadAddon(fit);
  // The slot is the panel's saved conversation: take the lowest free one.
  const used = new Set([...agents.values()].map((a) => a.slot));
  let slot = null;
  if (!role) {
    slot = 0;
    while (used.has(slot)) slot++;
  }
  const color = AGENT_COLORS[(id - 1) % AGENT_COLORS.length];
  box.style.setProperty('--agent', color);
  const agent = { shots: strip, term, fit, box, slot, role, color, state: box.querySelector('.state'), timer: 0, context: null, duration: 0 };
  agent.setContext = (value) => {
    agent.context = value;
    percent.textContent = `context ${value}%`;
    track.firstChild.style.width = `${value}%`;
  };
  agents.set(id, agent);
  showShots();
  if (role?.master) $('master').disabled = true;
  layout();

  const host = box.querySelector('.term');
  term.open(host);
  fit.fit();
  // Left to xterm, Ctrl+V sends a control character. Declined here, the browser pastes.
  term.attachCustomKeyEventHandler((e) => !(e.ctrlKey && !e.altKey && e.code === 'KeyV'));
  term.onData((d) => forge.input(id, d));
  term.onResize(({ cols, rows }) => forge.resize(id, cols, rows));
  new ResizeObserver(() => fit.fit()).observe(host);
  const zoom = () => {
    maximize(box.classList.contains('max') ? null : box);
    term.focus();
  };
  box.querySelector('.zoom').onclick = zoom;
  box.querySelector('.bar').ondblclick = (e) => { if (!e.target.closest('input, button, select')) zoom(); };
  box.querySelector('.close').onclick = () => {
    clearTimeout(agent.timer);
    forge.stop(id);
    term.dispose();
    box.remove();
    agents.delete(id);
    if (role?.master) $('master').disabled = false;
    layout();
  };

  const cwd = role?.project || project;
  const start = async () => {
    try {
      await forge.start(id, cwd, slot, term.cols, term.rows, role, choice.model, choice.effort);
      setState(agent, 'ready');
    } catch (e) {
      term.writeln(`Launch failed: ${e.message}`);
      setState(agent, 'error');
    }
  };
  for (const picker of pickers) picker.onchange = async () => {
    const key = picker.className;
    if (['working', 'waiting'].includes(box.dataset.state) && !confirm(localStorage.lang === 'en' ? 'This agent is busy. Restart it now?' : 'Cet agent travaille. Le relancer maintenant ?')) {
      picker.value = choice[key];
      return;
    }
    choice[key] = picker.value;
    if (role?.master) localStorage[key === 'model' ? 'masterModel' : 'masterEffort'] = picker.value;
    await agent.halt();
    await agent.resume();
  };
  // Closing is blocked meanwhile: a worker closed halfway through would never be reported as closed.
  const lock = (on) => { for (const c of [...pickers, box.querySelector('.close')]) c.disabled = on; };
  agent.halt = async () => {
    lock(true);
    clearTimeout(agent.timer);
    await forge.stopWait(id);
  };
  agent.resume = async () => {
    clearTimeout(agent.timer);
    agent.hooked = false;
    term.reset();
    if (role?.master) $('master').disabled = true;
    await start();
    lock(false);
  };
  await start();
}

// Brings the number of agents up to the requested count.
async function launch(count) {
  // The master and its workers do not count: this is the number of plain agents.
  const plain = () => [...agents.values()].filter((a) => !a.role).length;
  while (plain() < Math.min(count, 16)) await addAgent();
}

forge.onData((id, data) => {
  const agent = agents.get(id);
  if (!agent) return;
  agent.term.write(data);
  // Once a hook has reported, it decides the state. Until then, "busy" = recent output.
  if (agent.hooked) return;
  setState(agent, 'working');
  clearTimeout(agent.timer);
  agent.timer = setTimeout(() => setState(agent, 'idle'), 1500);
});

const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
forge.onTokens((id, t) => {
  const chip = document.querySelector(`[data-tokens="${id}"]`);
  if (!chip) return;
  chip.textContent = `tokens: ${short(t.input + t.output)}`;
  chip.title = `Input ${t.input}, output ${t.output}, cache ${t.cache} (cache reads and writes counted apart)`;
});

let workerList = []; // from the app: the real state of the master's workers, for the Tasks page
const approved = new Set(); // the user accepted these
forge.onWorkers((list) => {
  workerList = list;
  if (typeof view !== 'undefined' && view === 'tasks') renderPage();
});

forge.onStatus((id, state) => {
  const agent = agents.get(id);
  if (!agent || agent.state.textContent === 'stopped') return;
  agent.hooked = true;
  clearTimeout(agent.timer);
  setState(agent, state);
});

forge.onClose((id) => agents.get(id)?.box.querySelector('.close').click());

forge.onExit((id) => {
  const agent = agents.get(id);
  if (!agent) return;
  clearTimeout(agent.timer);
  setState(agent, 'stopped');
  if (agent.role?.master) $('master').disabled = false;
});

$('master').onclick = () => addAgent({ master: true, max: Number($('count').value) });
forge.onSpawn((spec) => addAgent(spec));

// Off until the user turns it on; remembered afterwards.
function showAuto() {
  const on = localStorage.autoPlan === '1';
  $('auto-plan').textContent = on ? 'Auto-accept: on' : 'Auto-accept: off';
  $('auto-plan').setAttribute('aria-pressed', String(on));
  $('auto-plan').classList.toggle('primary', on);
  forge.autoPlan(on);
}
$('auto-plan').onclick = () => {
  const on = localStorage.autoPlan !== '1';
  const question = localStorage.lang === 'en'
    ? 'Launch the master\'s plans without asking you? Workers start on their own and use your quota. Their permission requests still wait for you.'
    : 'Lancer les plans du maître sans te demander ? Les ouvriers démarrent seuls et consomment ton quota. Leurs demandes d\'autorisation t\'attendent toujours.';
  if (on && !confirm(question)) return;
  localStorage.autoPlan = on ? '1' : '';
  showAuto();
};
showAuto();
// Console text size, the same for every panel.
function termSize() { return Math.min(Math.max(Number(localStorage.termSize) || 13, 8), 28); }
function setTermSize(value) {
  localStorage.termSize = String(value);
  for (const a of agents.values()) {
    a.term.options.fontSize = termSize();
    if (a.box.offsetParent) a.fit.fit(); // a hidden panel is fitted when it shows again
  }
}

// The master's images sit above its usage bar.
let shots = [];
const thumbs = (list) => list.map((i) => {
    const img = Object.assign(document.createElement('img'), { src: i.url, alt: i.name, title: i.name });
    img.onclick = () => forge.openImage(i.file);
    return img;
  });
function showShots() {
  for (const a of agents.values()) if (a.role?.master) a.shots.replaceChildren(...thumbs(shots));
}
forge.onImages((list) => {
  shots = list;
  showShots();
});

// When a limit resets, on French time.
function resetTime(l) {
  return `reset ${new Date(l.resets_at * 1000).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })}`;
}

// What the overlay shows, read from this page once a second while it is open.
let overlayTimer = 0;
function overlayState() {
  const all = [...agents.values()];
  const quota = [['five_hour', '5 h'], ['seven_day', localStorage.lang === 'en' ? 'week' : 'semaine']]
    .filter(([key]) => limits[key] && limits[key].resets_at * 1000 > Date.now())
    .map(([key, label]) => `${label} ${Math.round(limits[key].used_percentage)}%${key === 'five_hour' ? ` (${resetTime(limits[key])})` : ''}`);
  if (today?.limit) quota.push(`max ${today.used}/${today.limit}%${today.level === 'ok' ? '' : ' (pause)'}`);
  if (localStorage.account) quota.push(accountName(localStorage.account));
  const lead = all.find((a) => a.role?.master && a.box.dataset.state !== 'stopped');
  let text = null;
  if (lead) {
    const buffer = lead.term.buffer.active;
    const lines = [];
    for (let i = Math.max(0, buffer.length - 60); i < buffer.length; i++) lines.push(buffer.getLine(i)?.translateToString(true) ?? '');
    // The terminal's full-width rules would wrap over several lines in the overlay.
    text = lines.join('\n').replace(/─{8,}/g, '─'.repeat(8)).trim();
  }
  forge.overlayState({ size: termSize(), en: localStorage.lang === 'en', quota, master: text, agents: all.map((a) => ({ name: a.box.querySelector('input').value, state: a.box.dataset.state || 'ready' })) });
}
$('overlay').onclick = () => forge.toggleOverlay();
forge.onOverlay((open) => {
  $('overlay').setAttribute('aria-pressed', String(open));
  $('overlay').classList.toggle('primary', open);
  clearInterval(overlayTimer);
  if (open) overlayTimer = setInterval(overlayState, 1000);
});

function showRights() {
  const on = localStorage.fullRights === '1';
  $('full-rights').textContent = on ? 'Worker rights: full' : 'Worker rights: ask me';
  $('full-rights').setAttribute('aria-pressed', String(on));
  $('full-rights').classList.toggle('primary', on);
  forge.fullRights(on);
}
$('full-rights').onclick = () => {
  const on = localStorage.fullRights !== '1';
  const question = localStorage.lang === 'en'
    ? 'Give workers full rights? They will run commands, edit files anywhere on this PC and change the place in Studio without asking. A mistake is not stopped.'
    : "Donner tous les droits aux ouvriers ? Ils lanceront des commandes, modifieront des fichiers n'importe où sur ce PC et la place dans Studio sans demander. Une erreur ne sera pas arrêtée.";
  if (on && !confirm(question)) return;
  localStorage.fullRights = on ? '1' : '';
  showRights();
};
showRights();
forge.onAutoApproved((count) => { $('top').textContent = `Plan auto-accepted: ${count} worker(s).`; });

function answerPlan(ok) {
  $('plan').close();
  forge.answerPlan(ok);
}
// tasks = null: the master is gone, drop the question.
forge.onPlan((tasks, max) => {
  if (!tasks) return $('plan').close();
  $('plan-title').textContent = `Master plan: ${tasks.length} worker(s), limit ${max}`;
  $('plan-tasks').replaceChildren(...tasks.map((t) => {
    const item = el('article');
    const head = el('header');
    head.append(el('strong', '', t.title), el('span', 'chip', t.role), el('span', 'chip', t.model), el('span', 'chip', `${t.effort} effort`));
    const brief = el('details');
    brief.open = true; // what gets approved is on screen
    brief.append(el('summary', '', 'Brief'), el('pre', '', t.brief));
    item.append(head, el('p', '', `Why: ${t.reason}`), brief);
    return item;
  }));
  $('plan').showModal();
  $('plan-no').focus(); // an Enter typed for a terminal must not approve
});
$('plan-yes').onclick = () => answerPlan(true);
$('plan-no').onclick = () => answerPlan(false);
$('plan').oncancel = () => forge.answerPlan(false);

// Where all the games live. Default D:\RobloxGames; changed in Setup.
const gamesRoot = () => localStorage.gamesRoot || 'D:\\RobloxGames';

$('open').onclick = async () => {
  const dir = await forge.pick(gamesRoot());
  if (!dir) return;
  localStorage.project = dir;
  remember(dir);
  openProject(dir);
};
for (const [id, call] of [['save-version', 'saveVersion'], ['restore-version', 'restoreVersion']]) {
  $(id).onclick = async () => {
    const msg = await forge[call](project);
    $('top').textContent = msg;
  };
}
$('add').onclick = () => {
  localStorage.count = $('count').value;
  launch(Number($('count').value));
};

const step = (by) => {
  $('count').value = Math.min(16, Math.max(1, Number($('count').value) + by));
};
$('less').onclick = () => step(-1);
$('more').onclick = () => step(1);

$('theme').onclick = () => {
  localStorage.theme = theme === 'dark' ? 'light' : 'dark';
  applyTheme(localStorage.theme);
};
// Until the user picks one, follow the Windows setting.
applyTheme(localStorage.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));

if (localStorage.count) $('count').value = localStorage.count;
if (localStorage.project) {
  remember(localStorage.project);
  openProject(localStorage.project);
}
layout();

// F-QOL-01: Ctrl+1..9 goes to that agent, Ctrl+0 shows the whole grid again.
addEventListener('keydown', (e) => {
  if (!e.ctrlKey || e.altKey || e.shiftKey || !/^[0-9]$/.test(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  showView('agents');
  if (e.key === '0') return maximize(null);
  const agent = [...agents.values()][Number(e.key) - 1];
  if (!agent) return;
  agent.term.focus();
}, true);

// F-QOL-07
$('open-folder').onclick = async () => { $('top').textContent = await forge.openFolder(project); };
$('open-obsidian').onclick = async () => { $('top').textContent = await forge.openObsidian(project); };
$('open-studio').onclick =async () => { $('top').textContent = await forge.openStudio(project); };

// F-QOL-03: favorite prompts. A click types the text into the focused agent (or the first one) without pressing Enter.
function favorites() {
  try { return JSON.parse(localStorage.favs || '[]'); } catch { return []; }
}
function drawFavorites() {
  const list = favorites();
  $('favs').replaceChildren(...list.map((text, i) => {
    const row = el('div', 'task');
    const use = el('button', 'grow', text.length > 40 ? `${text.slice(0, 40)}...` : text);
    use.title = text;
    use.onclick = () => {
      const target = [...agents.entries()].find(([, a]) => a.box.contains(document.activeElement)) || [...agents.entries()][0];
      if (!target) return;
      showView('agents');
      forge.input(target[0], text);
      target[1].term.focus();
    };
    const del = el('button', 'icon', 'x');
    del.title = 'Remove';
    del.setAttribute('aria-label', 'Remove this prompt');
    del.onclick = () => { localStorage.favs = JSON.stringify(list.filter((_, j) => j !== i)); drawFavorites(); };
    row.append(use, del);
    return row;
  }));
}
// F-GRID-05: a team preset is the plain agent count plus the master, if one is open. Workers come from the master's plan.
const preset = () => { try { return JSON.parse(localStorage[`team:${project}`] || 'null'); } catch { return null; } };
const showPreset = () => { $('load-team').disabled = !preset(); };
$('save-team').onclick = () => {
  const all = [...agents.values()];
  const master = all.find((a) => a.role?.master);
  localStorage[`team:${project}`] = JSON.stringify({ plain: all.filter((a) => !a.role).length, max: master ? master.role.max : 0 });
  showPreset();
  $('top').textContent = 'Team saved.';
};
$('load-team').onclick = async () => {
  const p = preset();
  if (!p) return;
  await launch(p.plain);
  if (p.max && !$('master').disabled) await addAgent({ master: true, max: p.max });
};
showPreset();
// F-GRID-06: one instruction to every agent that is not busy.
$('send-all').onclick = () => {
  const text = $('fav-text').value.trim();
  if (!text) return;
  const idle = [...agents.entries()].filter(([, a]) => a.state.textContent !== 'working');
  idle.forEach(([id]) => forge.input(id, `${text}\r`));
  $('top').textContent = `Sent to ${idle.length} of ${agents.size} agent(s).`;
};
$('fav-add').onclick = () => {
  const text = $('fav-text').value.trim();
  if (!text) return;
  localStorage.favs = JSON.stringify([...favorites(), text].slice(-20));
  $('fav-text').value = '';
  drawFavorites();
};
drawFavorites();
