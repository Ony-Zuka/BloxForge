const $ = (id) => document.getElementById(id);
const agents = new Map(); // id -> { term, fit, box, state, timer }
let project = null;
let nextId = 1;

const TERM_THEMES = {
  dark: { background: '#0b0911', foreground: '#ece8f5', cursor: '#ff4fa3', selectionBackground: '#8b5cf655' },
  light: { background: '#f3f0f9', foreground: '#221c30', cursor: '#d6246e', selectionBackground: '#8b5cf640' },
};
let theme;

function applyTheme(name) {
  theme = name;
  document.documentElement.dataset.theme = name;
  $('theme').textContent = name === 'dark' ? 'Light' : 'Dark';
  for (const a of agents.values()) a.term.options.theme = TERM_THEMES[name];
}

function openProject(dir) {
  project = dir;
  $('path').textContent = dir;
  $('add').disabled = false;
  $('master').disabled = [...agents.values()].some((a) => a.role?.master);
}

function layout() {
  $('grid').style.gridTemplateColumns = `repeat(${Math.ceil(Math.sqrt(agents.size)) || 1}, minmax(0, 1fr))`;
}

function setState(agent, text, busy) {
  agent.state.textContent = text;
  agent.state.classList.toggle('busy', busy);
}

// role: { master, max } or { worker, title, model, effort, project }, nothing for a plain agent.
async function addAgent(role) {
  const id = nextId++;
  const box = document.createElement('section');
  box.className = 'agent';
  box.innerHTML = '<div class="bar"><input><span class="state"></span><button title="Close agent">x</button></div><div class="term"></div>';
  box.querySelector('input').value = role?.master ? 'Master'
    : role?.worker ? `${role.worker} ${role.title} (${role.model}, ${role.effort})` : `Agent ${id}`;
  $('grid').append(box);

  const term = new Terminal({ theme: TERM_THEMES[theme], minimumContrastRatio: 4.5, fontSize: 13, fontFamily: 'Cascadia Mono, Consolas, monospace' });
  const fit = new FitAddon.FitAddon();
  term.loadAddon(fit);
  // The slot is the panel's saved conversation: take the lowest free one.
  const used = new Set([...agents.values()].map((a) => a.slot));
  let slot = null;
  if (!role) {
    slot = 0;
    while (used.has(slot)) slot++;
  }
  const agent = { term, fit, box, slot, role, state: box.querySelector('.state'), timer: 0 };
  agents.set(id, agent);
  if (role?.master) $('master').disabled = true;
  layout();

  const host = box.querySelector('.term');
  term.open(host);
  fit.fit();
  term.onData((d) => forge.input(id, d));
  term.onResize(({ cols, rows }) => forge.resize(id, cols, rows));
  new ResizeObserver(() => fit.fit()).observe(host);
  box.querySelector('button').onclick = () => {
    forge.stop(id);
    term.dispose();
    box.remove();
    agents.delete(id);
    if (role?.master) $('master').disabled = false;
    layout();
  };

  try {
    await forge.start(id, role?.project || project, slot, term.cols, term.rows, role);
    setState(agent, 'ready', false);
  } catch (e) {
    term.writeln(`Launch failed: ${e.message}`);
    setState(agent, 'error', false);
  }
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
  // ponytail: "busy" = recent output. Use Claude Code hooks if this proves unreliable.
  setState(agent, 'working', true);
  clearTimeout(agent.timer);
  agent.timer = setTimeout(() => setState(agent, 'idle', false), 1500);
});

forge.onExit((id) => {
  const agent = agents.get(id);
  if (!agent) return;
  clearTimeout(agent.timer);
  setState(agent, 'stopped', false);
  if (agent.role?.master) $('master').disabled = false;
});

$('master').onclick = () => addAgent({ master: true, max: Number($('count').value) });
forge.onSpawn((spec) => addAgent(spec));

function answerPlan(ok) {
  $('plan').close();
  forge.answerPlan(ok);
}
// tasks = null: the master is gone, drop the question.
forge.onPlan((tasks, max) => {
  if (!tasks) return $('plan').close();
  $('plan-title').textContent = `Master plan: ${tasks.length} worker(s), limit ${max}`;
  $('plan-tasks').replaceChildren(...tasks.map((t) => {
    const item = document.createElement('article');
    for (const [tag, text] of [['strong', `${t.title} (${t.model}, ${t.effort})`], ['div', `Why: ${t.reason}`], ['pre', t.brief]]) {
      const el = document.createElement(tag);
      el.textContent = text;
      item.append(el);
    }
    return item;
  }));
  $('plan').showModal();
  $('plan-no').focus(); // an Enter typed for a terminal must not approve
});
$('plan-yes').onclick = () => answerPlan(true);
$('plan-no').onclick = () => answerPlan(false);
$('plan').oncancel = () => forge.answerPlan(false);

$('open').onclick = async () => {
  const dir = await forge.pick();
  if (!dir) return;
  localStorage.project = dir;
  openProject(dir);
};
$('add').onclick = () => {
  localStorage.count = $('count').value;
  launch(Number($('count').value));
};

$('theme').onclick = () => {
  localStorage.theme = theme === 'dark' ? 'light' : 'dark';
  applyTheme(localStorage.theme);
};
// Until the user picks one, follow the Windows setting.
applyTheme(localStorage.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));

if (localStorage.count) $('count').value = localStorage.count;
if (localStorage.project) openProject(localStorage.project);
