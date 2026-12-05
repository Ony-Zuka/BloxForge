// The small window for a second screen. It only shows what the main page sends.
const $ = (id) => document.getElementById(id);
const line = (cls, ...parts) => {
  const div = document.createElement('div');
  div.className = cls;
  div.append(...parts.map((text) => Object.assign(document.createElement('span'), { textContent: text })));
  return div;
};
let en = false;

overlay.onState((s) => {
  en = s.en;
  const states = en ? {} : { working: 'travaille', waiting: 'attend ta réponse', idle: 'inactif', ready: 'prêt', stopped: 'arrêté', error: 'erreur' };
  $('quota').textContent = s.quota.join('  |  ') || (en ? 'Quota: after the first reply' : 'Quota : après la première réponse');
  $('agents').replaceChildren(...s.agents.map((a) => line(`agent ${a.state}`, a.name, states[a.state] || a.state)));
  const screen = $('screen');
  const atEnd = screen.scrollHeight - screen.scrollTop - screen.clientHeight < 30;
  screen.textContent = s.master ?? (en ? 'No master running.' : 'Aucun maître lancé.');
  if (atEnd) screen.scrollTop = screen.scrollHeight;
  $('text').placeholder = en ? 'Write to the master' : 'Écrire au maître';
  $('text').disabled = $('go').disabled = s.master === null;
});

$('send').onsubmit = async (e) => {
  e.preventDefault();
  const text = $('text').value.trim();
  if (!text) return;
  const refused = await overlay.send(text);
  const why = {
    waiting: en ? 'The master waits on a question: answer it in BloxForge.' : 'Le maître attend une réponse à une question : réponds dans BloxForge.',
    draft: en ? 'Something is already typed in the master panel.' : 'Un message est déjà en cours de saisie dans le panneau du maître.',
    none: en ? 'The master is not ready.' : "Le maître n'est pas prêt.",
  };
  $('note').textContent = why[refused] || '';
  $('note').hidden = !refused;
  if (!refused) $('text').value = '';
};
// The overlay keeps its own size: it is read from further away.
const size = (step) => {
  const value = Math.min(Math.max((Number(localStorage.overlaySize) || 11) + step, 8), 28);
  localStorage.overlaySize = String(value);
  $('screen').style.fontSize = `${value}px`;
};
size(0);
$('smaller').onclick = () => size(-1);
$('bigger').onclick = () => size(1);
$('close').onclick = () => window.close();
