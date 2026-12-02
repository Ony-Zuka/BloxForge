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

function heading(title, text, demo) {
  const head = el('header', 'head');
  const h1 = el('h1', '', title);
  if (demo) h1.append(el('span', 'chip demo', 'Demo data'));
  head.append(h1, el('p', 'note', text));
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

// ---- Screens not wired yet ----
// Everything fictitious is here, so wiring a screen means replacing its entry.
const DEMO = {
  context: [34, 61, 18, 72], // percent of context, one per panel in turn
  limits: [['5-hour limit', 42], ['Weekly limit', 18]],
  agents: [['Agent 1', '1 h 12', 148, '212k'], ['Agent 2', '38 min', 64, '96k'], ['w1 Shop', '9 min', 17, '31k']],
  tasks: {
    'To do': [['Daily reward', 'sonnet'], ['Ice zone', 'opus']],
    'In progress': [['Shop screen', 'sonnet', 'w1 Shop'], ['Tree models', 'haiku', 'Agent 2']],
    'To review': [['Data saving', 'opus', 'Agent 1']],
    Approved: [['Coin pickup', 'haiku', 'Agent 1'], ['Round timer', 'haiku', 'Agent 2']],
  },
  changes: [['Agent 1', 'ServerScriptService/CoinService', '+48 -6'], ['w1 Shop', 'StarterGui/Shop', '+212 -0'], ['Agent 2', 'Workspace/Forest', '36 parts']],
  history: [['Today 14:10', 'Coin pickup checks distance'], ['Today 11:02', 'First obstacle course'], ['Yesterday', 'Project created']],
  skills: [['forge-method', 'Design work that does not repeat itself'], ['forge-explore', 'Understand the game before changing it'],
    ['forge-studio', 'Work safely in Roblox Studio'], ['forge-verify', 'Prove a change works']],
  machine: [['Claude Code', 'found'], ['Roblox Studio', 'found'], ['Blender', 'not found'], ['Free video memory', '3.1 GB'], ['Free disk', '120 GB']],
};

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
  const i = DEMO.agents.findIndex(([n]) => n === name);
  node.classList.add('by-agent');
  node.style.setProperty('--agent', live?.color ?? AGENT_COLORS[Math.max(0, i)]);
}

function rows(list, ...actions) {
  const ul = el('ul', 'full');
  ul.append(...list.map(([name, ...rest]) => {
    const row = el('li');
    row.append(el('span', 'name', name), ...rest.map((v) => el('span', 'chip', String(v))), ...actions.map((a) => button(a)));
    if (DEMO.agents.some(([n]) => n === name)) paint(row, name);
    return row;
  }));
  return ul;
}

function usagePage() {
  return [heading('Usage', 'Limits shared by all agents, then each agent. Not read from Claude Code yet.', true),
    ...DEMO.limits.map(([label, p]) => meter(label, p)),
    el('h2', '', 'Per agent: duration, tool actions, estimated tokens'), rows(DEMO.agents, 'Checkpoint')];
}

// F-TASK-01: the columns follow the real state of the master's workers. A finished worker waits for you to approve it.
function tasksPage() {
  const column = (w) => (approved.has(w.name) ? 'Approved' : w.status === 'running' ? 'In progress' : 'To review');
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
  return [heading('Tasks', workerList.length ? 'What the workers are doing, from running to approved.' : 'No workers yet. Ask the master for a plan.'), grid(...columns)];
}

function changesPage() {
  return [heading('Changes', 'Accept or redo what an agent changed, and go back to an earlier version.', true),
    el('h2', '', 'Waiting for you'), rows(DEMO.changes, 'Accept', 'Redo'),
    el('h2', '', 'History'), rows(DEMO.history, 'Restore')];
}

function skillsPage() {
  const list = el('ul', 'full');
  list.append(...DEMO.skills.map(([name, text]) => {
    const row = el('li');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = true;
    box.disabled = true;
    box.title = 'Not connected yet';
    box.setAttribute('aria-label', name);
    row.append(box, el('span', 'name', name), el('span', 'note', text));
    return row;
  }));
  return [heading('Skills', 'Switches have no effect yet: every shipped skill stays on.', true),
    el('h2', '', 'Shipped with BloxForge'), list,
    el('h2', '', 'Yours'), el('p', 'note', 'No skill added yet.'), button('Add a skill')];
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
function machineRows() {
  const box = el('div');
  box.append(rows(DEMO.machine));
  forge.machine().then((list) => box.replaceChildren(rows(list)));
  return box;
}

// One folder for all games: Claude Code trusts it and everything inside, so no trust question per game.
async function pickGamesRoot() {
  const dir = await forge.pick(localStorage.gamesRoot);
  if (!dir) return;
  localStorage.gamesRoot = dir;
  await forge.trustFolder(dir);
  showView('setup');
}

function setupPage() {
  const mode = (title, text) => card(title, text, button('Choose'));
  return [heading('Setup', 'First start: your machine, where your data lives, and which models to use. Nothing is checked or installed yet.', true),
    el('h2', '', 'This machine'), machineRows(),
    el('h2', '', 'Games folder'), el('p', 'note', localStorage.gamesRoot || 'Not set. Pick the folder that holds all your games.'),
    button('Choose folder', pickGamesRoot),
    el('h2', '', 'Mode'), grid(mode('Subscription', 'Your Claude account.'), mode('Free keys', 'Your own keys, off by default.'), mode('Local', 'Models on your graphics card.')),
    el('h2', '', 'Models'), rows([['Online: Opus, Sonnet, Haiku', 'through Claude Code'], ['Free providers', 'not connected'], ['Local models', 'none installed']]),
    el('h2', '', 'Tools'), toolRows(),
    el('h2', '', 'Computer use'), el('p', 'note', 'See the halo and the stop hint. No agent controls anything.'),
    button('Preview the halo', () => haloPreview(true))];
}

const PAGES = { home: homePage, stats: statsPage, usage: usagePage, tasks: tasksPage, changes: changesPage, skills: skillsPage, setup: setupPage };
