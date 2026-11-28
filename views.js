// Roadmap, specification and map, all drawn from the game's forge/ files. Loaded after renderer.js.
const AREA_COLORS = ['#f08a3c', '#e0ad33', '#3dac6a', '#e0526a', '#7f8fb5', '#38a9c4', '#a678e0'];
const LABELS = { todo: 'to do', doing: 'in progress', done: 'done' };
const ASK = `Write or update forge/plan.json for this game, from what really exists in it and what we agreed to build.
Format: {"goal": "...", "milestones": ["in order"], "items": [{"title": "...", "area": "Gameplay | Economy | World | Progression | Content", "kind": "Script, Zone, Model, Interface...", "milestone": "one of milestones", "status": "todo | doing | done", "details": "optional"}]}
Mark done only what you checked. Also write the full specification in forge/spec.md. Keep both up to date as you work.`;

// One icon per branch theme, picked from the area's name (English or French). Drawn on a 24x24 grid.
const AREA_ICONS = [
  [/gameplay|jeu|combat|control/i, 'M7 8h10a5 5 0 0 1 0 10c-2 0-2-2-3-2h-4c-1 0-1 2-3 2A5 5 0 0 1 7 8zM8 11v4M6 13h4M16 12h.01M18 14h.01'],
  [/econom|shop|boutique|monet|money|coin/i, 'M5 6c0-4 14-4 14 0s-14 4-14 0zM5 6v6c0 4 14 4 14 0V6M5 12v6c0 4 14 4 14 0v-6'],
  [/world|monde|map|zone|environ|level design/i, 'M3 20l6-12 4 7 2-3 6 8zM9 8V3l4 2-4 2'],
  [/progress|quest|reward|level|recompense/i, 'M4 20h16M6 16v-4M11 16V9M16 16v-3M5 8l5-4 4 3 5-4M15 3h4v4'],
  [/content|contenu|\bart\b|asset|model|interface|\bui\b/i, 'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-2 3-4-1-5-5-8-9-8zM7.5 11h.01M10 7.5h.01M15 7.5h.01'],
  [/audio|sound|music|musique|\bson\b/i, 'M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
  [/social|multi|player|joueur|team/i, 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-9 14-9 14 0M17 4a4 4 0 0 1 0 7M19 15c2 1 3 3 3 6'],
  [/secur|data|donnee|server|serveur|save/i, 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4'],
];
const OTHER_ICON = 'M9 4a2 2 0 0 1 4 0v2h5v5h-2a2 2 0 0 0 0 4h2v5h-5v-2a2 2 0 0 0-4 0v2H4v-5h2a2 2 0 0 0 0-4H4V6h5z';
const areaIcon = (area) => AREA_ICONS.find(([pattern]) => pattern.test(area.normalize('NFD').replace(/\p{M}/gu, '')))?.[1] ?? OTHER_ICON;

let view = 'agents';
let plan = null; // parsed forge/plan.json, or { error }, or null when absent
let spec = null; // text of forge/spec.md

const SVG = 'http://www.w3.org/2000/svg';
const shape = (tag, attrs, text) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

function showView(name) {
  if (name === 'home') homeList = false;
  if (name === 'stats') statsError = '';
  view = name;
  for (const b of document.querySelectorAll('#views button')) b.setAttribute('aria-current', b.dataset.view === name);
  $('page').hidden = name === 'agents';
  // The terminals stay laid out under the page, so they keep their size. Keys must not reach them.
  $('grid').inert = $('empty').inert = name !== 'agents';
  if (name !== 'agents') document.activeElement?.blur();
  renderPage();
  if (name === 'stats') refreshStats();
}

function emptyPage(title, text) {
  const box = el('div', 'blank');
  const copy = el('button', 'primary', 'Copy the request for an agent');
  copy.onclick = async () => {
    await navigator.clipboard.writeText(ASK);
    copy.textContent = 'Copied. Paste it in an agent panel.';
  };
  box.append(el('h1', '', title), el('p', '', text), copy);
  return box;
}

function bar(percent) {
  const track = el('div', 'track');
  const fill = el('div', 'fill');
  fill.style.width = `${percent}%`;
  track.append(fill);
  return track;
}

function itemRow(item, detailed) {
  const row = el('li', item.status);
  row.append(el('i', `dot ${item.status === 'doing' ? 'working' : item.status === 'done' ? 'idle' : 'stopped'}`),
    el('span', 'name', item.title), el('span', 'chip', detailed ? `${item.area} · ${LABELS[item.status]}` : LABELS[item.status]));
  if (detailed && item.details) row.append(el('p', '', item.details));
  else row.title = item.details;
  return row;
}

function roadmap() {
  const all = progress(plan.items);
  const head = el('div', 'summary');
  head.append(el('h1', '', plan.goal), el('strong', '', `${all.percent}%`), bar(all.percent),
    el('p', '', `${all.done} of ${all.total} done, ${all.doing} in progress. The plan can change, so can this number.`));
  const line = el('ol', 'timeline');
  let current = false;
  for (const name of plan.milestones) {
    const items = plan.items.filter((i) => i.milestone === name);
    const p = progress(items);
    const done = p.total > 0 && p.done === p.total;
    const here = !done && !current && p.total > 0; // the first unfinished step
    current ||= here;
    const step = el('li', done ? 'step done' : here ? 'step here' : 'step');
    const title = el('h2', '', name);
    if (here) title.append(el('span', 'chip master', 'now'));
    title.append(el('em', '', p.total ? `${p.done}/${p.total}` : 'nothing planned yet'));
    const list = el('ul');
    list.append(...items.map((i) => itemRow(i, false)));
    step.append(title, bar(p.percent), list);
    line.append(step);
  }
  return [head, line];
}

function specification() {
  if (spec !== null) return [el('pre', 'doc', spec)];
  // No written specification yet: lay the plan out in full.
  return [el('h1', '', plan.goal), ...plan.milestones.flatMap((name) => {
    const list = el('ul', 'full');
    list.append(...plan.items.filter((i) => i.milestone === name).map((i) => itemRow(i, true)));
    return [el('h2', '', name), list];
  })];
}

// The game in the middle, then areas, then kinds, then items.
let box = [-620, -520, 1240, 1040];
function gameMap() {
  const svg = shape('svg', { class: 'map', viewBox: box.join(' '), role: 'img', 'aria-label': 'Map of the game' });
  const links = shape('g', {});
  const nodes = shape('g', {});
  svg.append(links, nodes);
  const at = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r];
  const link = ([x1, y1], [x2, y2], color) => links.append(shape('path', {
    d: `M${x1} ${y1} Q${(x1 + x2) / 2 + (y2 - y1) * 0.08} ${(y1 + y2) / 2 - (x2 - x1) * 0.08} ${x2} ${y2}`,
    stroke: color, 'stroke-width': 1.5, fill: 'none', opacity: 0.7,
  }));
  const node = ([x, y], r, attrs, tip) => {
    const c = shape('circle', { cx: x, cy: y, r, ...attrs });
    c.append(shape('title', {}, tip));
    nodes.append(c);
  };
  // A filled badge with the branch icon inside.
  const badge = ([x, y], size, color, d, tip) => {
    const g = shape('g', { transform: `translate(${x} ${y})` });
    g.append(shape('title', {}, tip),
      shape('rect', { x: -size / 2, y: -size / 2, width: size, height: size, rx: size * 0.32, fill: color }),
      shape('path', { d, class: 'glyph', transform: `scale(${(size * 0.66) / 24}) translate(-12 -12)` }));
    nodes.append(g);
  };
  const label = (x, y, text, cls) => nodes.append(shape('text', { x, y, class: cls, 'text-anchor': 'middle' }, text));

  const areas = [...new Set(plan.items.map((i) => i.area))].slice(0, 12);
  areas.forEach((area, a) => {
    const color = AREA_COLORS[a % AREA_COLORS.length];
    const sector = (Math.PI * 2) / areas.length;
    const angle = a * sector - Math.PI / 2;
    const hub = at(angle, 170);
    const inArea = plan.items.filter((i) => i.area === area);
    link([0, 0], hub, color);
    const kinds = [...new Set(inArea.map((i) => i.kind))].slice(0, 8);
    kinds.forEach((kind, k) => {
      const width = (sector * 0.9) / kinds.length;
      const middle = angle - sector * 0.45 + width * (k + 0.5);
      const group = at(middle, 300);
      const items = inArea.filter((i) => i.kind === kind);
      const p = progress(items);
      link(hub, group, color);
      badge(group, 28, color, areaIcon(area), `${kind}: ${p.done}/${p.total} done`);
      label(group[0], group[1] + 29, items.length > 1 ? `${kind} ×${items.length}` : kind, 'small');
      const shown = items.slice(0, 7);
      shown.forEach((item, n) => {
        const spread = shown.length > 1 ? (n / (shown.length - 1) - 0.5) * Math.min(width, 1) * 0.85 : 0;
        const leaf = at(middle + spread, n % 2 ? 470 : 410);
        link(group, leaf, color);
        // Filled: done. Ring: to do. Pulsing: in progress.
        node(leaf, 9, { fill: item.status === 'todo' ? 'var(--bg)' : color, stroke: color, 'stroke-width': 3, class: item.status },
          `${item.title} (${LABELS[item.status]})`);
      });
    });
    badge(hub, 48, color, areaIcon(area), `${area}: ${progress(inArea).done}/${inArea.length} done`);
    label(hub[0], hub[1] + 42, area, 'area');
  });
  node([0, 0], 36, { fill: '#8b5cf6' }, plan.goal);
  label(0, 5, `${progress(plan.items).percent}%`, 'center');
  label(0, 58, $('path').textContent, 'area');

  // Wheel zooms, drag moves, double click resets.
  const apply = () => svg.setAttribute('viewBox', box.join(' '));
  svg.onwheel = (e) => {
    e.preventDefault();
    const f = e.deltaY > 0 ? 1.15 : 1 / 1.15;
    const [x, y, w, h] = box;
    if (w * f < 200 || w * f > 5000) return;
    box = [x + (w * (1 - f)) / 2, y + (h * (1 - f)) / 2, w * f, h * f];
    apply();
  };
  svg.onpointerdown = (e) => svg.setPointerCapture(e.pointerId);
  svg.onpointermove = (e) => {
    if (!svg.hasPointerCapture(e.pointerId)) return;
    const unit = Math.max(box[2] / svg.clientWidth, box[3] / svg.clientHeight);
    box = [box[0] - e.movementX * unit, box[1] - e.movementY * unit, box[2], box[3]];
    apply();
  };
  svg.ondblclick = () => { box = [-620, -520, 1240, 1040]; apply(); };
  return [svg];
}

function renderPage() {
  const ready = plan && !plan.error;
  $('percent').textContent = ready ? `${progress(plan.items).percent}%` : '';
  if (view === 'agents') return;
  const page = $('page');
  page.className = view;
  if (PAGES[view]) return page.replaceChildren(...PAGES[view]()); // these need no plan
  if (!project) return page.replaceChildren(emptyPage('No game open', 'Open your game folder first.'));
  if (view === 'specification' && spec !== null) return page.replaceChildren(...specification());
  if (!ready) {
    return page.replaceChildren(emptyPage(plan ? 'The plan cannot be read' : 'No plan yet',
      plan ? plan.error : 'This page follows forge/plan.json in your game folder. An agent can write it.'));
  }
  page.replaceChildren(...{ roadmap, specification, map: gameMap }[view]());
}

forge.onGame((dir, planText, specText) => {
  if (dir !== project) return;
  const next = planText === null ? null : parsePlan(planText);
  // A file caught half written: keep what is on screen until it reads again.
  if (!(next?.error && plan && !plan.error)) plan = next;
  spec = specText;
  // Only the plan pages follow the files: redrawing another one would wipe what is being typed.
  if (PAGES[view]) $('percent').textContent = plan && !plan.error ? `${progress(plan.items).percent}%` : '';
  else renderPage();
});

for (const b of document.querySelectorAll('#views button')) b.onclick = () => showView(b.dataset.view);
showView(project ? 'agents' : 'home');
if (project) forge.watchGame(project);
