// French by default. Dictionary keyed by the English text; pages are rebuilt often, so an observer re-applies it.
// Untranslated strings stay English. window.untranslated() lists them (used to grow this table).
const FR = {
  'Console text size': 'Taille du texte de la console',
  'A small window kept on top, for a second screen. Left out of screen captures.': "Petite fenêtre toujours devant, pour un second écran. Absente des captures d'écran.", 'Overlay': 'Overlay',
  'Worker rights: full': 'Droits ouvriers : tous', 'Worker rights: ask me': 'Droits ouvriers : me demander',
  'Workers act without asking you. Applies to workers started afterwards.': 'Les ouvriers agissent sans te demander. Vaut pour ceux lancés ensuite.',
  'Claude account': 'Compte Claude', 'Main account': 'Compte principal', 'Add account': 'Ajouter un compte',
  'Switching restarts the open agents and keeps their conversations. Skills, plugins and settings follow your main account. A new account asks you to log in inside the first agent you launch.': "Changer de compte relance les agents ouverts en gardant leurs conversations. Compétences, plugins et réglages suivent ton compte principal. Un nouveau compte te demande de te connecter dans le premier agent lancé.",
  'Daily budget': 'Budget par jour', 'max today': "max aujourd'hui", 'max today, paused': "max aujourd'hui, en pause",
  'Each day of your week unlocks that much more of the weekly limit: with 14, up to 42% on the third day. The seventh day unlocks all that is left. 0 removes the limit.': "Chaque jour de ta semaine débloque cette part en plus de la limite hebdomadaire : avec 14, jusqu'à 42 % le troisième jour. Le septième jour débloque tout ce qui reste. 0 enlève la limite.",
  'Percent per day': 'Pourcentage par jour', 'Forced pause at': 'Pause forcée à', 'Week starts on': 'Ma semaine commence le', 'At': 'À',
  'Automatic': 'Automatique', 'Sunday': 'Dimanche', 'Monday': 'Lundi', 'Tuesday': 'Mardi', 'Wednesday': 'Mercredi', 'Thursday': 'Jeudi', 'Friday': 'Vendredi', 'Saturday': 'Samedi',
  'paused': 'en pause',
  'Auto-accept: on': 'Auto-accepter : oui', 'Auto-accept: off': 'Auto-accepter : non',
  "Launch the master's plans without asking you. Each one is kept in the Tasks page.": 'Lance les plans du maître sans te demander. Chacun est gardé dans la page Tâches.',
  'Auto-accepted plans': 'Plans acceptés automatiquement', 'Why this agent': 'Pourquoi cet agent', 'Reports': 'Rapports', 'No report.': 'Aucun rapport.', 'Playtest evidence': 'Preuve du test', 'None yet.': 'Aucun pour le moment.',
  // sidebar
  'Game': 'Jeu', 'No project': 'Aucun projet', 'Open game': 'Ouvrir un jeu', 'Home': 'Accueil', 'Agents': 'Agents',
  'Roadmap': 'Feuille de route', 'Specification': 'Cahier des charges', 'Map': 'Carte', 'Stats': 'Statistiques',
  'Tasks': 'Tâches', 'Changes': 'Changements', 'Usage': 'Utilisation', 'Skills': 'Compétences', 'Setup': 'Réglages',
  'Views': 'Vues', 'Launch': 'Lancer', 'Master': 'Maître', 'Folder': 'Dossier', 'Studio': 'Studio',
  'Save version': 'Sauver une version', 'Save team': 'Sauver l\'équipe', 'Start saved team': 'Lancer l\'équipe sauvée',
  'Restore': 'Restaurer', 'Prompts': 'Prompts', 'Add': 'Ajouter', 'Send to all': 'Envoyer à tous', 'Running': 'En cours',
  'One agent fewer': 'Un agent de moins', 'One agent more': 'Un agent de plus',
  'One agent that leads the others. Its worker limit is the Agents number.': 'Un agent qui dirige les autres. Sa limite d\'ouvriers est le nombre d\'agents.',
  'Open the game folder': 'Ouvrir le dossier du jeu', 'Open the forge/ notes in Obsidian': 'Ouvrir les notes forge/ dans Obsidian',
  'Open the game\'s place file in Roblox Studio': 'Ouvrir le fichier du jeu dans Roblox Studio',
  'Keep a copy of the game folder you can come back to': 'Garder une copie du dossier du jeu à laquelle revenir',
  'Remember how many agents and whether a master is running': 'Retenir le nombre d\'agents et si un maître tourne',
  'Start the saved team again': 'Relancer l\'équipe sauvée',
  'Go back to a saved version. Nothing is erased.': 'Revenir à une version sauvée. Rien n\'est effacé.',
  'A prompt to keep': 'Un prompt à garder', 'New favorite prompt': 'Nouveau prompt favori', 'Remove this prompt': 'Retirer ce prompt',
  'Send the text above, with Enter, to every agent that is not working': 'Envoyer le texte ci-dessus, avec Entrée, à chaque agent qui ne travaille pas',
  'Switch theme': 'Changer de thème', 'Light theme': 'Thème clair', 'Dark theme': 'Thème sombre',
  'No agent running': 'Aucun agent en cours',
  '1. Open your game folder.': '1. Ouvre le dossier de ton jeu.',
  '2. Pick a number of agents, then Launch.': '2. Choisis un nombre d\'agents, puis Lancer.',
  '3. Or start a Master and let it plan the work.': '3. Ou lance un Maître et laisse-le planifier le travail.',
  'Computer use preview. Press Esc to stop.': 'Aperçu de l\'utilisation de l\'ordinateur. Appuie sur Échap pour arrêter.',
  'Refuse and tell the master what to change if something is wrong. Each worker still asks you for its own permissions.': 'Refuse et dis au maître quoi changer si quelque chose ne va pas. Chaque ouvrier te demande quand même ses propres permissions.',
  'Refuse': 'Refuser', 'Approve and launch': 'Approuver et lancer', 'Approve': 'Approuver', 'Accept': 'Accepter', 'Redo': 'Refaire',
  'Compact': 'Compacter', 'Clear': 'Effacer', 'Checkpoint': 'Point de contrôle', 'Brief': 'Brief', 'Remove': 'Retirer',
  // home
  'Roblox projects': 'Projets Roblox', 'Your recent games.': 'Tes jeux récents.', 'No game opened yet.': 'Aucun jeu ouvert pour l\'instant.',
  'What are you building?': 'Que construis-tu ?', 'Pick a type of project.': 'Choisis un type de projet.',
  'All project types': 'Tous les types de projet', 'Open a game folder': 'Ouvrir un dossier de jeu', 'Coming soon': 'Bientôt',
  'Games, with agents, roadmap, map and stats.': 'Jeux, avec agents, feuille de route, carte et statistiques.',
  'Remove from this list. The folder is not touched.': 'Retirer de cette liste. Le dossier n\'est pas touché.',
  'Open': 'Ouvrir', 'Not connected yet': 'Pas encore connecté', 'Demo data': 'Données de démo',
  'Website': 'Site web', 'Online shop': 'Boutique en ligne', 'Mobile app': 'Application mobile', 'Godot or Unity': 'Godot ou Unity',
  'Short video and identity': 'Vidéo courte et identité', 'Discord bot': 'Bot Discord', 'Browser extension': 'Extension de navigateur',
  'Desktop automation': 'Automatisation du bureau', '3D assets': 'Assets 3D',
  // stats
  'Players online over time': 'Joueurs en ligne dans le temps', 'Open your game folder first.': 'Ouvre d\'abord le dossier de ton jeu.',
  'Game link or Place ID': 'Lien du jeu ou Place ID', 'Refresh': 'Actualiser', 'Show stats': 'Afficher les stats',
  'Public figures of a published game. No API key. Revenue and retention stay in the Roblox dashboard.': 'Chiffres publics d\'un jeu publié. Aucune clé d\'API. Revenus et rétention restent dans le tableau de bord Roblox.',
  'playing now': 'en ligne maintenant', 'players per server': 'joueurs par serveur', 'last update': 'dernière mise à jour', 'Players online': 'Joueurs en ligne',
  // usage, tasks, changes, skills
  '5-hour limit': 'Limite de 5 heures', 'Weekly limit': 'Limite hebdomadaire',
  'Limits shared by all agents, then each agent. Not read from Claude Code yet.': 'Limites partagées par tous les agents, puis chaque agent. Pas encore lues depuis Claude Code.',
  'Per agent: duration, tool actions, estimated tokens': 'Par agent : durée, actions d\'outils, tokens estimés',
  'Approved': 'Approuvé', 'No evidence given': 'Aucune preuve fournie',
  'What the workers are doing, from running to approved.': 'Ce que font les ouvriers, de l\'exécution à l\'approbation.',
  'No workers yet. Ask the master for a plan.': 'Aucun ouvrier pour l\'instant. Demande un plan au maître.',
  'Accept or redo what an agent changed, and go back to an earlier version.': 'Accepte ou refais ce qu\'un agent a changé, et reviens à une version précédente.',
  'Waiting for you': 'En attente de toi', 'History': 'Historique',
  'Switches have no effect yet: every shipped skill stays on.': 'Les interrupteurs n\'ont pas d\'effet pour l\'instant : chaque compétence fournie reste activée.',
  'Shipped with BloxForge': 'Fournies avec BloxForge', 'Yours': 'Les tiennes', 'No skill added yet.': 'Aucune compétence ajoutée.', 'Add a skill': 'Ajouter une compétence',
  'Coin pickup checks distance': 'Le ramassage de pièces vérifie la distance', 'First obstacle course': 'Premier parcours d\'obstacles',
  'Yesterday': 'Hier', 'Project created': 'Projet créé',
  'Design work that does not repeat itself': 'Un travail de design qui ne se répète pas',
  'Understand the game before changing it': 'Comprendre le jeu avant de le changer',
  'Work safely in Roblox Studio': 'Travailler en sécurité dans Roblox Studio', 'Prove a change works': 'Prouver qu\'un changement marche',
  // setup
  'This machine': 'Cette machine', 'Games folder': 'Dossier des jeux', 'context -': 'contexte -', 'Wait until the agent has answered and is idle.': "Attends que l'agent ait répondu et soit inactif.",
 'Limits shared by all agents, then each agent.': 'Limites partagées par tous les agents, puis chaque agent.', 'Limits appear after the first reply of an agent.': "Les limites apparaissent après la première réponse d'un agent.",
 'Per agent: duration, context, tokens': 'Par agent : durée, contexte, tokens', 'No agent open.': 'Aucun agent ouvert.',
 'Files changed since the last commit, and the saved versions of the game.': 'Fichiers modifiés depuis le dernier commit, et versions enregistrées du jeu.',
 'This game folder is not a git repository: no history to show.': "Ce dossier de jeu n'est pas un dépôt git : pas d'historique.", 'Changed files': 'Fichiers modifiés', 'No change.': 'Aucun changement.',
 'Save a version': 'Enregistrer une version', 'Restore a version': 'Restaurer une version', 'Read from the disk. Every agent can use them.': 'Lues sur le disque. Tous les agents peuvent les utiliser.',
 'In this game': 'Dans ce jeu', 'Your machine, your games folder and your tools.': 'Ta machine, ton dossier de jeux et tes outils.', 'used (5 h)': 'utilisés (5 h)', 'used (week)': 'utilisés (semaine)', 'default model': 'modèle défaut', 'default effort': 'effort défaut', 'Thinking effort. Changing it restarts the agent and keeps the conversation.': "Niveau de réflexion. Le changer relance l'agent et garde la conversation.", 'Model of this agent. Changing it restarts the agent and keeps the conversation.': "Modèle de cet agent. Le changer relance l'agent et garde la conversation.", 'Choose folder': 'Choisir le dossier', 'Not set. Pick the folder that holds all your games.': 'Non défini. Choisis le dossier qui contient tous tes jeux.', 'Your data': 'Tes données', 'Stored on this PC.': 'Stocké sur ce PC.', 'Change folder': 'Changer de dossier',
  'Mode': 'Mode', 'Subscription': 'Abonnement', 'Your Claude account.': 'Ton compte Claude.', 'Free keys': 'Clés gratuites',
  'Your own keys, off by default.': 'Tes propres clés, désactivées par défaut.', 'Local': 'Local',
  'Models on your graphics card.': 'Modèles sur ta carte graphique.', 'Choose': 'Choisir', 'Models': 'Modèles', 'Tools': 'Outils',
  'through Claude Code': 'via Claude Code', 'Free providers': 'Fournisseurs gratuits', 'not connected': 'non connecté',
  'Local models': 'Modèles locaux', 'none installed': 'aucun installé', 'Online: Opus, Sonnet, Haiku': 'En ligne : Opus, Sonnet, Haiku',
  'First start: your machine, where your data lives, and which models to use. Nothing is checked or installed yet.': 'Premier démarrage : ta machine, où vivent tes données et quels modèles utiliser. Rien n\'est vérifié ni installé pour l\'instant.',
  'Computer use': 'Utilisation de l\'ordinateur', 'See the halo and the stop hint. No agent controls anything.': 'Vois le halo et l\'indication d\'arrêt. Aucun agent ne contrôle rien.',
  'Preview the halo': 'Aperçu du halo', 'not installed': 'non installé', 'not found': 'introuvable', 'Checking...': 'Vérification...',
  'Free video memory': 'Mémoire vidéo libre', 'Free disk': 'Disque libre',
  // views
  'Copy the request for an agent': 'Copier la demande pour un agent', 'Copied. Paste it in an agent panel.': 'Copié. Colle-le dans un panneau d\'agent.',
  'nothing planned yet': 'rien de planifié', 'Export as image': 'Exporter en image', 'Map of the game': 'Carte du jeu',
  'No game open': 'Aucun jeu ouvert', 'The plan cannot be read': 'Le plan est illisible', 'No plan yet': 'Pas encore de plan',
  'This page follows forge/plan.json in your game folder. An agent can write it.': 'Cette page suit forge/plan.json dans le dossier de ton jeu. Un agent peut l\'écrire.',
  'Agent name': "Nom de l'agent", 'Maximize or restore': 'Agrandir ou restaurer', 'Close agent': "Fermer l'agent",
  'Demo data: nothing is read from this agent yet': "Données de démo : rien n'est encore lu depuis cet agent",
  'demo': 'démo', 'ready': 'prêt', 'idle': 'inactif', 'working': 'au travail', 'waiting': 'en attente', 'lead': 'chef', 'workers': 'ouvriers',
  'agent': 'agent', 'agents': 'agents', 'done': 'fait', 'in progress': 'en cours', 'to do': 'à faire', 'now': 'maintenant',
  'In progress': 'En cours', 'To review': 'À relire', 'running': 'en cours', 'found': 'trouvé', 'Team saved.': 'Équipe sauvée.',
  'Graphics card': 'Carte graphique', 'Video memory': 'Mémoire vidéo', 'RAM': 'RAM', 'visits': 'visites', 'favorites': 'favoris',
  'No note in forge/ yet (spec.md or memory.md).': 'Pas encore de note dans forge/ (spec.md ou memory.md).',
  'Check': 'Vérification', 'Model': 'Modèle', 'Image': 'Image', 'Zone': 'Zone', 'System': 'Système', 'Interface': 'Interface', 'Script': 'Script',
  'Gameplay': 'Gameplay', 'World': 'Monde', 'Content': 'Contenu', 'Progression': 'Progression', 'Economy': 'Économie',
  'No goal set': 'Aucun objectif défini', 'Other': 'Autre', 'Item': 'Élément',
};

// Strings with numbers or names.
const FR_PATTERNS = [
  [/^Remove account (\d+)$/, (m) => `Supprimer le compte ${m[1]}`],
  [/^Account (\d+): not logged in$/, (m) => `Compte ${m[1]} : pas connecté`],
  [/^Account (\d+)$/, (m) => `Compte ${m[1]}`],
  [/^Plan auto-accepted: (\d+) worker\(s\)\.$/, (m) => `Plan accepté automatiquement : ${m[1]} ouvrier(s).`],
  [/^context (\d+)%$/, (m) => `contexte ${m[1]} %`],
  [/^Launch failed: (.*)$/, (m) => `Échec du lancement : ${m[1]}`],
  [/^Master plan: (\d+) worker\(s\), limit (\d+)$/, (m) => `Plan du maître : ${m[1]} ouvrier(s), limite ${m[2]}`],
  [/^Sent to (\d+) of (\d+) agent\(s\)\.$/, (m) => `Envoyé à ${m[1]} agent(s) sur ${m[2]}.`],
  [/^Request copied: (.*)$/, (m) => `Demande copiée : ${m[1]}`],
  [/^(\d+) of (\d+) done, (\d+) in progress\. The plan can change, so can this number\.$/, (m) => `${m[1]} sur ${m[2]} faits, ${m[3]} en cours. Le plan peut changer, ce nombre aussi.`],
  [/^installed: (.*)$/, (m) => `installé : ${m[1]}`],
  [/^Read (.*)\. Refreshed every minute while this page is open; the curve only holds what was read\.( Daily change shows from the second day\.)?$/,
    (m) => `Lu le ${m[1]}. Actualisé chaque minute tant que cette page est ouverte ; la courbe ne garde que ce qui a été lu.${m[2] ? ' La variation quotidienne s\'affiche dès le deuxième jour.' : ''}`],
  [/^context (\d+)%$/, (m) => `contexte ${m[1]}%`],
  [/^Why: (.*)$/, (m) => `Pourquoi : ${m[1]}`],
  [/^(\d+) task\(s\)$/, (m) => `${m[1]} tâche(s)`],
  [/^Today (\d+:\d+)$/, (m) => `Aujourd'hui ${m[1]}`],
  [/^(.*?) (?:\(|· )(done|in progress|to do)\)?$/, (m) => `${tr(m[1])} (${FR[m[2]]})`],
  [/^(.*): (\d+)\/(\d+) done$/, (m) => `${tr(m[1])} : ${m[2]}/${m[3]} faits`],
  [/^(Script|Zone|System|Model|Interface) ×(\d+)$/, (m) => `${tr(m[1])} ×${m[2]}`],
  [/^models up to about (.*) fit \(budget (.*), estimate\)$/, (m) => `modèles jusqu'à environ ${m[1]} (budget ${m[2]}, estimation)`],
  [/^liked \((.*) up, (.*) down\)$/, (m) => `aimé (${m[1]} pour, ${m[2]} contre)`],
  [/^Agent (\d+)$/, (m) => `Agent ${m[1]}`],
  [/^(.*) works here$/, (m) => `${m[1]} travaille ici`],
];

const FR_VALUES = new Set(Object.values(FR));
let lang = 'fr';
try { lang = localStorage.lang === 'en' ? 'en' : 'fr'; } catch { /* default */ }
const seen = new Set();
const originals = new WeakMap(); // node or element -> { text, attrs }
const ATTRS = ['placeholder', 'title', 'aria-label'];
let applying = false;

function tr(text) {
  const key = text.trim();
  if (!key || /^[\d\s.,:%/+\-]+$/.test(key)) return text;
  let out = FR[key];
  if (out === undefined) for (const [re, fn] of FR_PATTERNS) { const m = key.match(re); if (m) { out = fn(m); break; } }
  if (out === undefined && FR_VALUES.has(key)) return text;
  if (out === undefined) { if (key.length < 120 && !/[{}]|^(.)\1{5,}$/.test(key)) seen.add(key); return text; }
  return text.replace(key, out);
}

const skip = (node) => node.parentElement?.closest('.xterm, script, style, [data-notr]');

function walk(root) {
  if (root.nodeType === 3) return one(root);
  if (root.nodeType !== 1 || root.closest('.xterm, [data-notr]')) return;
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = it.currentNode; n; n = it.nextNode()) {
    if (n.nodeType === 3) one(n);
    else if (n.closest('.xterm, [data-notr]')) { /* leave */ } else attrs(n);
  }
}

function one(node) {
  if (skip(node)) return;
  const cur = node.nodeValue;
  const o = originals.get(node);
  const base = o && (cur === o.fr || cur === o.en) ? o.en : cur;
  const next = lang === 'fr' ? tr(base) : base;
  if (next !== cur) node.nodeValue = next;
  originals.set(node, { en: base, fr: next });
}

function attrs(el) {
  for (const a of ATTRS) {
    const cur = el.getAttribute(a);
    if (cur == null) continue;
    const key = `data-en-${a}`;
    const prev = el.getAttribute(key);
    const base = prev !== null && (cur === tr(prev) || cur === prev) ? prev : cur;
    const next = lang === 'fr' ? tr(base) : base;
    if (base !== cur || prev === null) el.setAttribute(key, base);
    if (next !== cur) el.setAttribute(a, next);
  }
}

function run(fn) {
  applying = true;
  try { fn(); } finally { applying = false; }
}

const obs = new MutationObserver((list) => {
  if (applying) return;
  run(() => {
    for (const m of list) {
      if (m.type === 'characterData') one(m.target);
      else if (m.type === 'attributes') { if (!m.target.closest('.xterm')) attrs(m.target); }
      else m.addedNodes.forEach((n) => walk(n));
    }
  });
});

function setLang(next) {
  lang = next;
  try { localStorage.lang = next; } catch { /* no storage */ }
  document.documentElement.lang = next;
  run(() => walk(document.body));
  const b = document.getElementById('lang');
  if (b) b.textContent = next === 'fr' ? 'FR' : 'EN';
}

window.untranslated = () => [...seen];
addEventListener('DOMContentLoaded', () => {
  const b = document.getElementById('lang');
  if (b) b.onclick = () => setLang(lang === 'fr' ? 'en' : 'fr');
  setLang(lang);
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
});
