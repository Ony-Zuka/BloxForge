// Home, game stats, and the screens that are not wired yet. Loaded before views.js.

// ---- Home ----
// Other domains come from the specification (13.2). Only Roblox exists today.
const TYPES = ['Website', 'Online shop', 'Mobile app', 'Godot or Unity', 'Short video and identity', 'Discord bot',
  'Browser extension', 'Desktop automation', '3D assets'];
let homeList = false; // false: project types. true: the Roblox projects.

const recent = () => {
  try { return JSON.parse(localStorage.projects || '[]'); } catch { return []; }
};
const folderName = (dir) => dir.split(/[\\/]/).filter(Boolean).pop() ?? dir;

function heading(title, text) {
  const head = el('header', 'head');
  head.append(el('h1', '', title), el('p', 'note', text));
  return head;
}

function button(text, onclick, cls) {
  const b = el('button', cls, text);
  if (onclick) b.onclick = onclick;
  else {
    b.disabled = true;
    b.title = 'Not connected yet';
  }
  return b;
}

function card(title, text, ...rest) {
  const box = el('article', 'card');
  box.append(el('h3', '', title), el('p', 'note', text), ...rest);
  return box;
}

function grid(...cards) {
  const box = el('div', 'cards');
  box.append(...cards);
  return box;
}

function homePage() {
  if (!homeList) {
    const roblox = el('button', 'card type', 'Roblox');
    roblox.append(el('span', 'note', 'Games, with agents, roadmap, map and stats.'));
    roblox.onclick = () => { homeList = true; renderPage(); };
    const later = TYPES.map((name) => {
      const b = button(name);
      b.className = 'card type';
      b.append(el('span', 'note', 'Coming soon'));
      return b;
    });
    return [heading('What are you building?', 'Pick a type of project.'), grid(roblox, ...later)];
  }
  const rows = recent().map((dir) => {
    const row = el('li');
    const forget = button('Remove', () => {
      localStorage.projects = JSON.stringify(recent().filter((d) => d !== dir));
      renderPage();
    });
    forget.title = 'Remove from this list. The folder is not touched.';
    row.append(el('span', 'name', folderName(dir)), el('span', 'note', dir), button('Open', () => {
      localStorage.project = dir;
      openProject(dir);
      showView('agents');
    }, 'primary'), forget);
    return row;
  });
  const list = el('ul', 'full');
  list.append(...rows);
  const actions = el('div', 'row');
  actions.append(button('All project types', () => { homeList = false; renderPage(); }),
    button('Open a game folder', () => $('open').click(), 'primary'));
  return [heading('Roblox projects', rows.length ? 'Your recent games.' : 'No game opened yet.'), actions, list];
}

// ---- Stats ----
// Figures are kept per game folder, so a failed read leaves the last ones on screen.
let statsBusy = false;
let statsError = '';
let statsRun = 0; // the newest read wins
const statsKey = () => `stats:${project}`;
const saved = () => {
  try { return JSON.parse(localStorage.getItem(statsKey())) || {}; } catch { return {}; }
};

async function refreshStats(input) {
  // A link typed by the user goes through even while an automatic read is running.
  if (!project || (statsBusy && input === undefined)) return;
  const key = statsKey();
  const before = saved();
  const text = input ?? before.last?.place;
  if (text === undefined) return; // an empty field still gets the hint
  const run = ++statsRun;
  statsBusy = true;
  const got = await forge.stats(text);
  if (run !== statsRun) return;
  statsBusy = false;
  if (key !== statsKey()) return; // another game was opened meanwhile
  statsError = got.error ?? '';
  if (!got.error) {
    const history = before.last?.place === got.place ? before.history ?? [] : [];
    // One point every 5 minutes at most, 2000 kept.
    if (!history.length || Date.now() - history.at(-1)[0] >= 300000) history.push([Date.now(), got.playing]);
    // Last visits and favorites read on each day, 60 days kept.
    const days = before.last?.place === got.place ? before.days ?? {} : {};
    days[dayOf(Date.now())] = [got.visits, got.favorites];
    const kept = Object.fromEntries(Object.entries(days).sort().slice(-60));
    localStorage.setItem(key, JSON.stringify({ last: got, at: Date.now(), history: history.slice(-2000), days: kept }));
  }
  if (view === 'stats') renderPage();
}
// Not while typing: redrawing the page would wipe the field.
setInterval(() => { if (view === 'stats' && !document.hidden && document.activeElement?.tagName !== 'INPUT') refreshStats(); }, 60000);

const dayOf = (time) => new Date(time).toLocaleDateString('sv-SE'); // YYYY-MM-DD, local time

function sparkline(history) {
  const svg = shape('svg', { class: 'spark', viewBox: '0 0 600 90', preserveAspectRatio: 'none', role: 'img', 'aria-label': 'Players online over time' });
  const top = Math.max(1, ...history.map((p) => p[1]));
  const [first, last] = [history[0][0], history.at(-1)[0]];
  svg.append(shape('polyline', {
    points: history.map(([t, n]) => `${((t - first) / (last - first || 1)) * 600},${85 - (n / top) * 80}`).join(' '),
  }));
  return svg;
}

function statsPage() {
  if (!project) return [heading('Stats', 'Open your game folder first.')];
  const { last, at, history = [], days = {} } = saved();
  const form = el('form', 'row');
  const input = el('input', 'grow');
  input.placeholder = 'Game link or Place ID';
  input.setAttribute('aria-label', 'Game link or Place ID');
  input.value = last?.place ?? '';
  const submit = el('button', 'primary', statsBusy ? 'Reading...' : last ? 'Refresh' : 'Show stats');
  form.append(input, submit);
  form.onsubmit = (e) => {
    e.preventDefault();
    submit.textContent = 'Reading...';
    refreshStats(input.value);
  };
  const parts = [heading('Stats', 'Public figures of a published game. No API key. Revenue and retention stay in the Roblox dashboard.'), form];
  if (statsError) parts.push(el('p', 'warn', statsError));
  if (!last) return parts;

  const title = el('div', 'row');
  if (last.icon) {
    const img = el('img', 'gameicon');
    img.src = last.icon;
    img.alt = '';
    title.append(img);
  }
  const names = el('div', 'grow');
  names.append(el('h2', '', last.name), el('p', 'note', last.description.slice(0, 200)));
  title.append(names);
  const figure = (label, value, change) => {
    const box = el('article', 'card figure');
    box.append(el('strong', '', value), el('span', 'note', label));
    if (change) box.append(el('span', 'delta', change));
    return box;
  };
  const n = (v) => v.toLocaleString('en-US');
  // Compared with the newest earlier day on which the figures were read.
  const earlier = at && Object.keys(days).filter((d) => d < dayOf(at)).sort().at(-1);
  const since = (value, i) => {
    if (!earlier) return '';
    const diff = value - days[earlier][i];
    const yesterday = earlier === dayOf(new Date(at).setDate(new Date(at).getDate() - 1));
    return `${diff > 0 ? '+' : ''}${n(diff)} since ${yesterday ? 'yesterday' : earlier}`;
  };
  const votes = last.up + last.down;
  parts.push(title, grid(
    figure('playing now', n(last.playing)),
    figure('visits', n(last.visits), since(last.visits, 0)),
    figure('favorites', n(last.favorites), since(last.favorites, 1)),
    figure(`liked (${n(last.up)} up, ${n(last.down)} down)`, votes ? `${Math.floor((last.up / votes) * 100)}%` : '-'),
    figure('players per server', n(last.maxPlayers)),
    figure('last update', last.updated.slice(0, 10) || '-'),
  ));
  if (history.length > 1) parts.push(el('h2', '', 'Players online'), sparkline(history));
  parts.push(el('p', 'note', `Read ${new Date(at).toLocaleString('en-GB')}. Refreshed every minute while this page is open; the curve only holds what was read.${earlier ? '' : ' Daily change shows from the second day.'}`));
  return parts;
}

// ---- Usage, tasks, changes, skills ----
function meter(label, percent) {
  const box = el('div', 'meter');
  const text = el('div', 'row');
  text.append(el('span', 'grow', label), el('b', '', `${percent}%`));
  box.append(text, bar(percent));
  return box;
}

// Marks a node with the color of the agent's panel.
function paint(node, name) {
  const live = [...agents.values()].find((a) => a.box.querySelector('input').value === name);
  if (!live) return;
  node.classList.add('by-agent');
  node.style.setProperty('--agent', live.color);
}

function rows(list) {
  const ul = el('ul', 'full');
  ul.append(...list.map(([name, ...rest]) => {
    const row = el('li');
    row.append(el('span', 'name', name), ...rest.map((v) => el('span', 'chip', String(v))));
    paint(row, name);
    return row;
  }));
  return ul;
}

// Filled when the app answers, so a page never shows made-up values meanwhile.
function later(promise, build) {
  const box = el('div');
  box.append(el('p', 'note', 'Checking...'));
  promise.then((value) => box.replaceChildren(...build(value)));
  return box;
}

function usagePage() {
  const meters = [['five_hour', '5-hour limit'], ['seven_day', 'Weekly limit']]
    .filter(([key]) => limits[key] && limits[key].resets_at * 1000 > Date.now())
    .map(([key, label]) => {
      const box = meter(label, Math.round(limits[key].used_percentage));
      if (key === 'five_hour') box.firstChild.insertBefore(el('span', 'note', resetTime(limits[key])), box.firstChild.lastChild);
      return box;
    });
  const list = [...agents.values()].map((a) => [a.box.querySelector('input').value, `${Math.round(a.duration / 60000)} min`,
    a.context === null ? 'context -' : `context ${a.context}%`, a.box.querySelector('[data-tokens]').textContent]);
  return [heading('Usage', 'Limits shared by all agents, then each agent.'),
    ...(meters.length ? meters : [el('p', 'note', 'Limits appear after the first reply of an agent.')]),
    el('h2', '', 'Per agent: duration, context, tokens'), list.length ? rows(list) : el('p', 'note', 'No agent open.')];
}

// F-TASK-01: the columns follow the real state of the master's workers. A finished worker waits for you to approve it.
function tasksPage() {
  const column = (w) => (approved.has(w.name) ? 'Approved' : w.status === 'running' || w.status === 'paused' ? 'In progress' : 'To review');
  const columns = ['In progress', 'To review', 'Approved'].map((name) => {
    const list = workerList.filter((w) => column(w) === name);
    return card(name, `${list.length} task(s)`, ...list.map((w) => {
      const task = el('div', 'task');
      task.append(el('span', 'grow', w.title), el('span', 'chip', w.model), el('span', 'chip', w.status));
      if (w.playtest) {
        const chip = el('span', 'chip', `playtest ${w.playtest.verdict}`);
        chip.title = w.playtest.evidence || 'No evidence given';
        task.append(chip);
      }
      paint(task, `${w.name} ${w.title}`);
      if (name === 'To review') {
        const reviewed = !w.sensitive || workerList.some((r) => r.role === 'reviewer' && r.status === 'done');
        const approve = button(reviewed ? 'Approve' : 'Needs a reviewer', () => { approved.add(w.name); renderPage(); });
        approve.disabled = !reviewed;
        task.append(approve);
        if (w.canRedo) task.append(button('Refuse', async () => { $('top').textContent = await forge.redoWorker(w.name); }));
      }
      return task;
    }));
  });
  return [heading('Tasks', workerList.length ? 'What the workers are doing, from running to approved.' : 'No workers yet. Ask the master for a plan.'), grid(...columns), el('h2', '', 'Auto-accepted plans'), planHistory()];
}

// Why something went wrong: what was asked, why that agent, and what it reported.
function planHistory() {
  if (!project) return el('p', 'note', 'Open your game folder first.');
  return later(forge.planHistory(project), (plans) => (plans.length ? plans.map((p) => {
    const box = el('article', 'card');
    box.append(el('h3', '', new Date(p.time).toLocaleString()), ...p.workers.map((w) => {
      const item = el('details');
      const head = el('summary');
      head.append(el('strong', '', `${w.name} ${w.title}`), ' ', el('span', 'chip', w.role), el('span', 'chip', `${w.model}/${w.effort}`), el('span', 'chip', w.status));
      if (w.playtest) head.append(el('span', 'chip', `playtest ${w.playtest.verdict}`));
      const text = (value) => {
        const pre = el('pre', 'log', value);
        pre.dataset.notr = '';
        return pre;
      };
      item.append(head, el('p', 'note', 'Why this agent'), text(w.reason), el('p', 'note', 'Brief'), text(w.brief),
        el('p', 'note', 'Reports'), ...(w.reports.length ? w.reports.map((r) => text(`[${r.status}] ${r.text}`)) : [el('p', 'note', 'No report.')]));
      if (w.playtest?.evidence) item.append(el('p', 'note', 'Playtest evidence'), text(w.playtest.evidence));
      return item;
    }));
    return box;
  }) : [el('p', 'note', 'None yet.')]));
}

function changesPage() {
  const head = heading('Changes', 'Files changed since the last commit, and the saved versions of the game.');
  if (!project) return [head, el('p', 'note', 'Open your game folder first.')];
  return [head, later(forge.history(project), (got) => {
    if (!got) return [el('p', 'note', 'This game folder is not a git repository: no history to show.')];
    const act = (call) => async () => { const text = await call(project); renderPage(); $('top').textContent = text; };
    return [
      el('h2', '', 'Changed files'), got.changed.length ? rows(got.changed.map((l) => [l.slice(3), l.slice(0, 2).trim()])) : el('p', 'note', 'No change.'),
      el('h2', '', 'History'), got.versions.length ? rows(got.versions.map((v) => [v.label, new Date(v.time).toLocaleString()])) : el('p', 'note', 'No saved version yet.'),
      button('Save a version', act(forge.saveVersion)), button('Restore a version', act(forge.restoreVersion)),
    ];
  })];
}

function skillsPage() {
  const list = (items) => {
    const ul = el('ul', 'full');
    ul.append(...items.map(([name, text]) => {
      const row = el('li');
      row.append(el('span', 'name', name), el('span', 'note', text));
      return row;
    }));
    return ul;
  };
  return [heading('Skills', 'Read from the disk. Every agent can use them.'), later(forge.skills(project), ({ shipped, own }) => [
    el('h2', '', 'Shipped with BloxForge'), list(shipped),
    el('h2', '', 'In this game'), own.length ? list(own) : el('p', 'note', 'No skill added yet.'),
  ])];
}

// Preview inside this window only. The real one has to sit around the whole screen.
function haloPreview(on) {
  $('halo').hidden = !on;
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('halo').hidden) {
    e.preventDefault();
    e.stopPropagation();
    haloPreview(false);
  }
}, true);

// F-EXT-01: present or absent, with the version. Nothing is installed from here.
function toolRows() {
  const box = el('ul', 'full');
  box.append(el('li', '', 'Checking...'));
  forge.tools().then((list) => box.replaceChildren(...list.map(([name, version]) => {
    const row = el('li');
    row.append(el('span', 'name', name), el('span', 'chip', version ? `installed: ${version}` : 'not installed'));
    return row;
  })));
  return box;
}

// F-LOC-01: the real machine, read when the page opens.
const machineRows = () => later(forge.machine(), (list) => [rows(list)]);

// One folder for all games: Claude Code trusts it and everything inside, so no trust question per game.
async function pickGamesRoot() {
  const dir = await forge.pick(gamesRoot());
  if (!dir) return;
  localStorage.gamesRoot = dir;
  await forge.trustFolder(dir);
  showView('setup');
}

function budgetInputs() {
  const field = (label, key, input, value) => {
    input.value = value;
    input.setAttribute('aria-label', label);
    input.onchange = () => {
      localStorage[key.startsWith('week') ? weekKey(key) : key] = input.value;
      forge.dailyBudget(budgetSettings());
    };
    const line = el('label', 'note', label + ' ');
    line.style.display = 'block';
    line.append(input);
    return line;
  };
  const number = () => Object.assign(el('input'), { type: 'number', min: 0, max: 100 });
  const days = el('select');
  days.append(...['Automatic', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    .map((name, i) => Object.assign(el('option', '', name), { value: i ? String(i - 1) : '' })));
  const now = budgetSettings();
  return [
    field('Percent per day', 'dailyBudget', number(), now.daily),
    field('Forced pause at', 'pauseAt', number(), now.pause),
    field('Week starts on', 'weekDay', days, localStorage[weekKey('weekDay')] || ''),
    field('At', 'weekTime', Object.assign(el('input'), { type: 'time' }), now.weekTime),
  ];
}

function accountRows() {
  const found = forge.accounts().then(async (ids) => [ids, await Promise.all(ids.map((id) => forge.loggedIn(id)))]);
  return later(found, ([ids, logged]) => {
    const current = localStorage.account || '';
    const buttons = ['', ...ids].map((id) => {
      const b = button(accountName(id), async () => { await switchAccount(id); await showAccounts(); renderPage(); });
      if (id === current) b.className = 'primary';
      return b;
    });
    const missing = ids.filter((_id, i) => !logged[i]).map((id) => el('p', 'note', `${accountName(id)}: not logged in`));
    // The account in use cannot be removed: switch away first.
    const removals = ids.filter((id) => id !== current).map((id) => button(`Remove account ${id}`, async () => {
      if (!await forge.removeAccount(id)) return;
      delete localStorage[`weekDay${id}`];
      delete localStorage[`weekTime${id}`];
      await showAccounts();
      renderPage();
    }));
    return [...missing, ...buttons, button('Add account', async () => { await switchAccount(await forge.addAccount()); await showAccounts(); renderPage(); }), ...removals];
  });
}

function termSizeInput() {
  const input = Object.assign(el('input'), { type: 'number', min: 8, max: 28, value: termSize() });
  input.setAttribute('aria-label', 'Console text size');
  input.onchange = () => {
    setTermSize(input.value);
    input.value = termSize();
  };
  return input;
}

function setupPage() {
  return [heading('Setup', 'Your machine, your games folder and your tools.'),
    el('h2', '', 'This machine'), machineRows(),
    el('h2', '', 'Claude account'), el('p', 'note', 'Switching restarts the open agents and keeps their conversations. Skills, plugins and settings follow your main account. A new account asks you to log in inside the first agent you launch.'), accountRows(),
    el('h2', '', 'Daily budget'), el('p', 'note', 'Each day of your week unlocks that much more of the weekly limit: with 14, up to 42% on the third day. The seventh day unlocks all that is left. 0 removes the limit.'), ...budgetInputs(),
    el('h2', '', 'Console text size'), termSizeInput(),
    el('h2', '', 'Games folder'), el('p', 'note', gamesRoot()),
    button('Choose folder', pickGamesRoot),
    el('h2', '', 'Models'), rows([['Online: Opus, Sonnet, Haiku', 'through Claude Code']]),
    el('h2', '', 'Tools'), toolRows(),
    el('h2', '', 'Computer use'), el('p', 'note', 'See the halo and the stop hint. No agent controls anything.'),
    button('Preview the halo', () => haloPreview(true))];
}

const PAGES = { home: homePage, stats: statsPage, usage: usagePage, tasks: tasksPage, changes: changesPage, skills: skillsPage, setup: setupPage };
