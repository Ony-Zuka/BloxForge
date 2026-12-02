# BloxForge : cahier des charges

Version 1.0, brouillon à valider, 2026-11-28.

Mise à jour 2026-12-02 : le projet est annulé comme produit à vendre et devient un outil personnel, centré sur Roblox uniquement. Sont suspendus, pas supprimés : la vente, la protection, le prix, la licence, les blocs par domaine (13.2), la traduction, le mode simple pour débutant et le mode 100 % local pour un acheteur sans abonnement. Règle de tri : ne développer que ce qui aide l'auteur à faire des jeux Roblox.

État 2026-12-02, version Electron (le portage natif est abandonné) : construits, testés par `npm test` et le test de fumée, pas encore essayés avec de vrais agents : F-GRID-02, 03, F-QOL-05, F-COORD-01 à 04, 06, F-ORCH-03, F-TOK-01, F-VER-01, F-VAL-01, F-REV-01, F-RBX-01, F-TASK-01. F-QOL-01, 02, 03, 07, F-GRID-05, F-GRID-06, F-MASC-01, F-LOC-06 et 12 (budget de mémoire vidéo affiché, estimation ; aucun modèle chargé), F-MAP-01 (point de couleur par agent dont le nom cite la zone ou une tâche en cours ; la carte se redessine à l'ouverture de la vue), F-LOC-01 (carte, VRAM, RAM, disque, vérifié contre nvidia-smi), F-EXT-01 (page Setup, détection seule, rien n'est installé), F-EXT-04 (brief seulement, le graphe n'est pas construit par l'app), F-MEM-01 (forge/memory.md, vérifié avec un vrai agent), F-EXT-05 (ouvre une note de forge/ par obsidian://open?path=, format confirmé par la doc Obsidian ; non essayé avec Obsidian, le dossier doit être un vault), F-QOL-08, F-COORD-05 (studio_reserve, studio_release, libération après 5 minutes). Non faits : le reste des P2 et P3. Essai réel (2026-12-02) avec un vrai `claude -p` : le crochet de réservation de fichier (F-COORD-03) refuse bien une écriture sur un fichier tenu par un autre agent. Idem pour la messagerie entre agents (F-COORD-02) : un vrai agent a reçu et répété un message envoyé par un autre via le crochet UserPromptSubmit. Idem pour le rapport d'un ouvrier (report_done, report_playtest via le serveur MCP team.js) : un vrai agent les a appelés et le maître voit "done, shop ok". Un vrai maître qui propose 2 ouvriers avec une limite de 1 est refusé par l'app, sans demande d'approbation ni lancement. Essai réel avec Roblox Studio ouvert via studio-lock.js : 41 outils listés, studio_reserve et studio_release répondent, upload_image est refusé, et les outils bloqués sont maintenant retirés de la liste (38 outils). Un vrai agent claude -p, via studio-lock.js, a lu l'état du Studio ouvert (mode Edit) : la chaîne agent, proxy et Studio fonctionne en lecture. Pas de playtest ni de modification lancés. F-EXT-04 (construction du graphe) bloquée : sur cette machine `graphify update` échoue (graphify 0.9.92 sous Python 3.14 : "wrapper_descriptor object has no attribute __annotate__"), donc l'app ne le lance pas. Interface en français par défaut (i18n.js, bouton FR/EN), pages sur toute la largeur, icône via docs/ICON_PROMPT.md. Mesures du 2026-12-02 : rtk a économisé 20,0 % des tokens de sortie sur 3057 commandes (216 k sur 1,1 M, chiffre global rtk gain). headroom 0.45.0 installé via uv, mais `headroom wrap claude` échoue avec l'abonnement (erreur de modèle via le proxy, avec ou sans --model) : F-EXT-03 non branché. Confiance des dossiers : laissée à la boîte de dialogue de Claude Code, non écrite dans ~/.claude.json. Playtest Studio non fait : Studio n'était pas ouvert.

## 1. Contexte et objectifs

BloxForge est une application de bureau qui fait travailler plusieurs agents IA en parallèle sur un même jeu Roblox. Elle s'inspire du principe d'outils existants comme VibeStarter, sans en reprendre le code, les skills, le design ni la marque.

Objectifs :

1. Choisir librement le nombre d'agents simultanés.
2. Éviter que les agents se gênent entre eux.
3. Attribuer à chaque tâche le modèle et le niveau d'effort adaptés.
4. Consommer le moins de tokens possible sans perdre en qualité.
5. Posséder le projet : code et skills écrits pour BloxForge, dépôt privé.
6. Pouvoir vendre le produit à l'international.

Règle de propriété : aucun code ni skill tiers copié dans le dépôt. Les bibliothèques npm sous licence permissive sont admises (Electron, xterm.js, node-pty) et restent sous leur propre licence.

## 2. Périmètre

Inclus : grille d'agents, coordination, orchestration, outils Roblox, suivi de consommation, skills maison.

Exclu pour l'instant : machine virtuelle embarquée, banque d'assets partagée, collaboration à plusieurs personnes, services hébergés (wiki, bot Discord, analytics), macOS et Linux, système de paiement et de licence (à traiter avant la mise en vente).

## 3. Contraintes

- Windows 10 ou 11.
- Application native (demandé le 2026-11-28, à faire avec Opus) : interface sans technique web (ni Electron, ni HTML ou CSS, ni vue web embarquée). Cette exigence remplace, pour la version à construire, ce que ce document dit ailleurs d'Electron et de xterm.js.
  - La version actuelle (Electron, xterm.js, node-pty) reste la maquette de référence : mêmes écrans, thèmes, comportements et règles de sécurité.
  - Avant de réécrire : choisir la technologie et prouver par un prototype qu'un terminal fiable y affiche Claude Code (jusqu'à 16 à la fois), car c'est le plus gros risque.
  - Livrable : un `.exe` avec icône et installateur, sans Node.js à installer par l'acheteur si possible.
- Claude Code installé, connecté avec l'abonnement de l'utilisateur. BloxForge ne lit jamais les identifiants.
- Roblox Studio avec son serveur MCP intégré activé.
- Node.js installé (le proxy MCP est lancé avec `node`).
- Application, skills, messages et documentation utilisateur en anglais. Traductions ajoutées une fois le produit terminé.

## 4. État actuel (v0.1)

Vérifié :

- L'application démarre et lance 2 agents en grille, jusqu'à l'écran de confiance de Claude Code.
- Le verrou Studio fait attendre un second appel, testé avec un faux serveur (`npm test`).
- Le vrai MCP Studio répond à travers le proxy (initialisation et liste des outils).

Non vérifié :

- Un travail réel d'agent dans Studio.
- Deux agents en concurrence sur le vrai Studio.

Limites connues :

- Chaque agent s'arrête sur l'écran de confiance du dossier tant que celui-ci n'est pas approuvé.
- Le verrou couvre un appel d'outil, pas un playtest entier.
- Le statut d'un agent est deviné d'après la sortie du terminal.
- La reprise de conversation n'est pas encore vérifiée en vrai ; après `/clear`, un panneau reprend la conversation précédente.

Ajouté ensuite :

- Le proxy bloque `upload_image` et `open_cloud_invoke` (vérifié avec un faux serveur) et se ferme proprement si l'agent disparaît.
- Les agents sont lancés avec `--strict-mcp-config` : ils ne chargent que le MCP Studio verrouillé, pas les serveurs MCP personnels.
- Règles d'exclusion des fichiers secrets (S-04), reprise de la conversation de chaque panneau, dernier projet et nombre d'agents mémorisés, lanceur `dist/BloxForge/BloxForge.exe` (`npm run build` ; dossier non installable, icône Electron : installateur et icône à faire avant la vente), barre de titre aux couleurs de l'app.
- Deux clients simultanés sur le vrai MCP Studio, Studio fermé : les deux répondent. Studio ouvert : non testé.

## 5. Architecture cible

| Composant | Rôle |
|---|---|
| Processus principal Electron | Lance les agents, applique les règles, conserve l'état |
| Panneaux | Un terminal par agent, avec nom, rôle, modèle, statut |
| Serveur MCP `bloxforge` | Annuaire, messages, réservations, tâches, lancement d'ouvriers |
| Proxy MCP Studio | File d'attente, réservation, blocage des outils sensibles |
| Hooks Claude Code | Statut, remise des messages, contrôle avant écriture |
| Dossier `skills/` | Skills maison copiés dans le jeu |
| Données du projet | Tâches, mémoire, consommation, historique, stockées sur disque |

## 6. Exigences fonctionnelles

Priorité : P1 indispensable, P2 importante, P3 plus tard. Les mécanismes marqués "à vérifier" demandent un essai avant d'être retenus.

### 6.1 Grille et confort (lot 1)

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-GRID-01 | P1 | Choisir de 1 à 16 agents | Le nombre demandé s'affiche en grille |
| F-GRID-02 | P1 | Statut fiable via hooks (à vérifier) : travaille, attend une réponse, terminé | Le statut correspond à l'état réel dans les trois cas |
| F-GRID-03 | P2 | Notification Windows quand un agent attend ou termine | Notification reçue, application en arrière-plan |
| F-GRID-04 | P1 | Reprendre les conversations après redémarrage (`--resume`) | Après relance, chaque panneau retrouve sa session |
| F-GRID-05 | P2 | Presets d'équipe avec rôles et disposition | Une équipe enregistrée se relance en un clic |
| F-GRID-06 | P3 | Agrandir un panneau, envoyer une consigne à tous | La consigne arrive dans chaque terminal actif |

### 6.2 Coordination (lot 2)

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-COORD-01 | P1 | Annuaire des agents et de leur tâche en cours | Un agent peut lister les autres |
| F-COORD-02 | P1 | Messages entre agents, remis par hook (à vérifier) | Le destinataire reçoit le message entre deux actions |
| F-COORD-03 | P1 | Réserver un script ou une zone du jeu | Une seconde réservation est refusée avec le nom du détenteur |
| F-COORD-04 | P1 | Refuser une modification d'une ressource réservée (hook avant outil, à vérifier) | L'écriture échoue, côté fichiers et côté Studio |
| F-COORD-05 | P1 | Réserver Studio pour une suite d'appels (playtest), file visible | Aucun autre agent n'agit dans Studio pendant la réservation |
| F-COORD-06 | P1 | Libération automatique si un agent meurt ou reste inactif | La réservation disparaît sans intervention |

### 6.3 Chef d'équipe et routage (lot 3)

Le chef ne peut pas ouvrir de panneau lui-même. L'application expose un outil `spawn_worker(tâche, modèle, effort)` puis lance `claude --model X --effort Y` avec un brief court. Les options `--model` et `--effort` (`low`, `medium`, `high`, `xhigh`, `max`) ont été constatées dans `claude --help`.

Table de routage par défaut, modifiable :

| Type de tâche | Modèle | Effort |
|---|---|---|
| Recherche, lecture, renommage | haiku (alias à vérifier) | low |
| Fonction ou correction bornée, interface | sonnet | medium |
| Architecture, DataStore, achats, sécurité, bug tenace | opus | high |

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-ORCH-01 | P1 | Découper un objectif en tâches avec modèle et effort | Chaque tâche affiche son choix et sa raison |
| F-ORCH-02 | P1 | L'utilisateur approuve ou change le plan avant lancement | Aucun ouvrier ne démarre sans accord |
| F-ORCH-03 | P1 | Montée d'un niveau après deux échecs | La troisième tentative utilise le niveau supérieur |
| F-ORCH-04 | P1 | Nombre maximal d'ouvriers fixé par l'utilisateur | La limite n'est jamais dépassée |
| F-ORCH-05 | P1 | Le chef ne peut jamais répondre à une demande de permission d'un ouvrier | Seul l'utilisateur valide ; aucun texte du chef n'est tapé pendant qu'une demande est affichée |
| F-TASK-01 | P2 | Tableau : à faire, en cours, à relire, validé | Le tableau suit l'état réel des ouvriers |

Agent maître : première version construite (F-ORCH-01, 02, 04, 05). La montée de niveau (F-ORCH-03) est une simple consigne au chef, non imposée par l'application. Tableau des tâches (F-TASK-01) non construit. Essayé avec un vrai Claude (haiku) pour les outils, pas encore avec un vrai travail. Limites : un chef repris garde son ancienne consigne (master-prompt.md modifié non relu) ; les noms d'ouvriers repartent à w1 à chaque lancement de l'application.

#### Rôles des agents (réfléchi le 2026-12-02, à valider)

Aujourd'hui le chef choisit seulement un modèle et un effort par tâche. Proposition : le chef choisit d'abord un rôle, et le rôle fixe le modèle par défaut, les outils permis, les skills chargés et les droits d'écriture. Un agent n'a que ce dont son rôle a besoin (F-TOK-03).

| Rôle | Modèle, effort | Fait | Ne fait pas | Skills et outils |
|---|---|---|---|---|
| Chef | sonnet, high (opus pour un gros plan) | Pose les questions, découpe, choisit les rôles, vérifie les rapports, parle à l'utilisateur | Écrire du code du jeu (sauf une retouche), répondre à une permission d'un ouvrier | forge-method, graphe graphify, `propose_workers`, `get_workers` |
| Éclaireur | haiku, low | Lit, cherche, compte, dresse la carte du jeu, résume les logs | Écrire quoi que ce soit | forge-explore, graphify, rtk. Lecture seule |
| Codeur | sonnet, medium (opus, high pour DataStore, achats, RemoteEvents, anti-triche, bug tenace) | Scripts Luau, corrections, interface de jeu (HUD, boutique, mobile) | Toucher un script réservé par un autre, valider son propre travail | luau-strict-typing, roblox-architecture, roblox-ui, roblox-security, roblox-datastores selon la tâche. Réserve ses scripts |
| Constructeur | sonnet, medium | Construit dans Studio : maps, objets, réglages | Écrire des scripts, agir pendant une réservation de Studio | forge-studio, outils Studio du proxy. Réserve la zone du jeu |
| Testeur | sonnet, low | Playtest et verdict réussi, échoué ou non concluant, avec les erreurs | Corriger lui-même | forge-verify, roblox-testing. Réserve Studio le temps du test |
| Relecteur | sonnet, medium (opus pour la sécurité) | Audit en lecture seule avec fichier et ligne | Écrire, relire un code qu'il a produit | roblox-reviewer. Lecture seule |
| Artiste | sonnet, medium | Images, icônes, modèles 3D, textures, préparation à l'export | Envoyer un asset à Roblox sans accord | skills d'art et Blender, `roblox-asset-upload` après accord |

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-ROLE-01 | P1 | Chaque tâche proposée porte un rôle, le modèle et l'effort en découlent par défaut, l'utilisateur peut les changer | Le plan affiche le rôle, le modèle et la raison |
| F-ROLE-02 | P1 | Un rôle en lecture seule ne peut pas écrire (jeu ni fichiers), imposé par l'application et non par une consigne | Une écriture tentée par un Éclaireur ou un Relecteur est refusée |
| F-ROLE-03 | P1 | Un seul écrivain par ressource, le Relecteur et le Testeur ne sont jamais l'auteur du travail qu'ils jugent | Le chef ne peut pas lancer l'auteur comme relecteur de sa propre tâche |
| F-ROLE-04 | P2 | Outils et skills chargés selon le rôle (`--strict-mcp-config`) | Un Codeur ne charge ni les outils de montage ni ceux d'art |
| F-ROLE-05 | P2 | Ordre type d'une fonction : Éclaireur, Codeur, Testeur, Relecteur | Chaque étape reçoit le rapport de la précédente par le chef |
| F-ROLE-06 | P2 | Rôles modifiables par l'utilisateur (ajouter, retirer, changer le modèle) | Un rôle ajouté apparaît dans le choix du chef |

Règles : trois échecs d'un rôle montent d'un niveau de modèle (F-ORCH-03). Un seul agent agit dans Studio à la fois (F-COORD-05). Le nombre de rôles actifs reste sous le maximum fixé par l'utilisateur. Le rôle Artiste peut rester désactivé tant qu'aucun besoin ne se présente.

Simplification (usage personnel, Roblox seul) : 6 rôles au lieu de 10. L'interface de jeu et les tâches de sécurité passent au Codeur (modèle relevé si besoin). Le Scribe n'est plus un agent : l'application tient `forge/plan.json`, `forge/spec.md`, le graphe graphify et les checkpoints elle-même, sans token.

### 6.4 Roblox (lot 4)

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-RBX-01 | P1 | Playtest piloté par l'agent avec verdict réussi, échoué ou non concluant | Verdict accompagné des erreurs de la sortie Studio |
| F-RBX-02 | P2 | Scénarios de test enregistrés et rejouables | Un scénario se relance d'une phrase |
| F-RBX-03 | P2 | Modèle de projet : sauvegarde, achats, base d'interface | Un nouveau jeu démarre et passe son playtest |
| F-RBX-04 | P2 | Audits : sécurité des RemoteEvents, performance, interface mobile | Rapport avec fichier et ligne ou objet concerné |
| F-RBX-05 | P3 | Plusieurs instances Studio, un verrou par place | Deux places avancent en parallèle |
| F-RBX-06 | P3 | Open Cloud : publication, envoi d'assets, developer products, exécution Luau | Chaque action demande un accord explicite |

### 6.5 Qualité et suivi (lot 5)

Affichage construit (2026-11-28), forme seulement :

- Fichiers lus dans le dossier du jeu : `forge/plan.json` (exemple : `docs/plan.example.json`) et `forge/spec.md` (texte libre). Format proposé, à revoir si besoin.
- Pages Roadmap, Specification et Map, relues chaque seconde. La roadmap, la carte et le pourcentage viennent de `plan.json`, sans IA. Seul « done » compte dans le pourcentage.
- Carte : une icône par thème de branche, choisie d'après le nom du domaine (pièce de puzzle si inconnu).
- Sans plan, un bouton copie la demande à coller dans un agent.
- Reste à faire (logique) : un skill qui fait tenir ces fichiers à jour par les agents (non testé avec un vrai agent), la génération de la carte à partir du jeu, l'agent actif par zone.

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-REV-01 | P1 | Relecteur automatique sur le code sensible | Tâche non validée tant que les problèmes graves restent |
| F-VAL-01 | P1 | Accepter ou refaire avant application | Un refus laisse le jeu inchangé |
| F-VER-01 | P1 | Historique et retour à une version | La restauration n'efface aucune version |
| F-MEM-01 | P2 | Mémoire partagée : décisions et conventions | Un nouvel agent la reçoit sans réexplorer |
| F-MAP-01 | P2 | Carte du jeu générée sans IA, avec l'agent actif par zone | La carte reflète le jeu après chaque modification |
| F-PLAN-01 | P1 | Roadmap verticale du jeu : étapes, fait, en cours, à faire, pourcentage vers l'objectif, plan modifiable | Une modification du plan apparaît à l'écran sans relancer l'app |
| F-PLAN-02 | P1 | Un agent rédige le cahier des charges complet ; la forme simplifiée (roadmap) en est tirée automatiquement | Après une tâche terminée, le plan est à jour sans saisie du client |
| F-BUG-01 | P3 | Chasseur de bugs sur durée limitée | Rapport reproductible, aucune modification non approuvée |
| F-CAP-01 | P3 | Coller une capture, entourer un problème | L'agent reçoit l'image annotée |
| F-MOB-01 | P3 | Suivi et validation depuis le téléphone | Accès authentifié, aucun port ouvert sans accord |
| F-KIT-01 | P3 | Kit de lancement : icône, miniatures, vidéo courte | Fichiers produits avec les logiciels choisis par l'utilisateur |
| F-3D-01 | P3 | Modèles 3D avec le logiciel 3D choisi par l'utilisateur | Modèle prévisualisé avant import |

Reporté, à réexaminer : synchro TypeScript vers Luau, mode maintenance, aperçu d'animations et d'interfaces hors Studio, génération de musique et de sons, dictée vocale.

### 6.6 Accueil, statistiques et confort (demandé)

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-HOME-01 | P1 | Accueil avec types de projets ; Roblox ouvre la liste de nos jeux récents | Un jeu se rouvre en un clic |
| F-STAT-01 | P2 | Statistiques publiques d'un jeu à partir de son lien ou Place ID, sans clé API | Joueurs, visites, favoris et votes affichés avec l'heure de lecture |
| F-STAT-02 | P3 | Place ID récupéré depuis Studio : un agent écrit `forge/game.json` (`{"placeId": 123}`), l'application le lit | Aucune saisie pour un jeu publié ouvert dans Studio |
| F-QOL-01 | P2 | Raccourcis clavier : aller à l'agent 1 à 9, agrandir, lancer | Chaque raccourci marche depuis un terminal sans gêner la saisie |
| F-QOL-02 | P2 | Renommer un agent (le titre du panneau est déjà modifiable, mais n'est pas enregistré) | Le nom revient après redémarrage |
| F-QOL-03 | P2 | Prompts favoris à coller en un clic | Le texte arrive dans le terminal choisi sans être envoyé tout seul |
| F-QOL-04 | P3 | Recherche dans un terminal (demande le paquet `@xterm/addon-search`, accord avant installation) | Une ancienne ligne se retrouve |
| F-QOL-05 | P1 | Confirmation avant de fermer si des agents travaillent | Aucune fermeture silencieuse pendant un travail |
| F-QOL-06 | P2 | Notification quand un agent termine : voir F-GRID-03 | Voir F-GRID-03 |
| F-QOL-07 | P2 | Boutons « ouvrir le dossier du jeu » et « ouvrir Studio » | Les deux s'ouvrent en un clic |
| F-QOL-08 | P2 | Depuis la roadmap ou la carte, cliquer une tâche copie sa demande pour un agent | La demande contient titre, domaine et détails |
| F-STAT-03 | P2 | Évolution jour par jour des visites et favoris | L'écart avec le dernier jour lu s'affiche sur la carte |
| F-QOL-09 | P2 | Une couleur par agent, sur son panneau, la liste, ses tâches et ses changements | La même couleur partout pour un agent |
| F-QOL-10 | P2 | Exporter la roadmap en image | Un PNG avec tous les jalons, dans le thème affiché |

F-STAT-03, F-QOL-09 et F-QOL-10 : construits (2026-11-28) ; les tâches et changements restent des données de démonstration.

F-HOME-01 et F-STAT-01 : construits (2026-11-28). F-STAT-02 et F-QOL : à faire (session avec Opus).

### 6.7 Mascotte par agent (demandé, à faire avec Opus)

Une petite mascotte en pixel art sur chaque panneau d'agent. Référence de comportement : la barre d'état « Desktop Status Bar » du plugin Token Optimizer. Elle remplace le pied de panneau de démonstration.

| ID | Priorité | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-MASC-01 | P2 | Une mascotte par agent, dans la couleur de l'agent (F-QOL-09) | Chaque panneau a la sienne |
| F-MASC-02 | P2 | Poses selon ce que fait l'agent : réveil, attente, réflexion, lecture, saisie, gros travail, sous-agents, permission demandée, écriture, compactage, terminé, arrêté, erreur, cache froid, sieste | La pose suit l'état réel, avec un texte alternatif |
| F-MASC-03 | P2 | Humeur selon la santé de la session (yeux, goutte de sueur) ; elle regarde vers la souris au survol | Visible quand la session se dégrade |
| F-MASC-04 | P2 | Cinq repères avec détail au survol : qualité, remplissage du contexte, compte à rebours du cache, limite 5 h, limite hebdomadaire | Valeurs réelles ; toute estimation est signalée ; une valeur inconnue n'est pas affichée |
| F-MASC-05 | P2 | Une phrase sur le plus urgent, avec au plus un bouton | Jamais deux alertes à la fois |
| F-MASC-06 | P2 | Boutons Nettoyer (compacter), Repartir à neuf (second clic : checkpoint, effacement, reprise), Garder le cache chaud (manuel, jamais automatique, consomme un peu d'usage) | Aucune action sans clic ; Master ne les déclenche pas pour un worker |
| F-MASC-07 | P3 | Ligne dépliable : branche, durée, appels d'outils, compactages, dernier checkpoint, tokens économisés | Dépliée par une flèche |
| F-MASC-08 | P2 | Désactivable : mascotte entière, animations seules, taille réduite ; choix mémorisés | Réglages dans Setup, effet immédiat ; animations coupées si Windows demande moins de mouvement |

Contraintes :

- Personnage original. La mascotte de Token Optimizer est Clawd, celle d'Anthropic : ne pas la reprendre ni l'imiter dans un produit vendu.
- Ne copier ni code ni dessins du plugin : sa licence est PolyForm Noncommercial 1.0.0 (avec une permission limitée pour les petites entreprises). Réécrire à partir du comportement décrit ici.
- À vérifier avant de construire : quelles données Claude Code expose réellement pour chaque agent (hooks, ligne d'état, fichiers de session), sans lire d'identifiants.

## 7. Économie de tokens et qualité

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-TOK-01 | P1 | Compteur par agent et par tâche (source à vérifier : transcriptions de session ou hooks) | Chiffres affichés et marqués comme estimations |
| F-TOK-02 | P1 | Une tâche, une session neuve avec brief court | Le brief tient sur un écran |
| F-TOK-03 | P1 | Serveurs MCP limités au rôle (`--strict-mcp-config`) | Un agent code ne charge pas les serveurs de montage |
| F-TOK-04 | P1 | Skills courts, détails chargés à la demande | Fichier principal de moins de 150 lignes |
| F-TOK-05 | P2 | Carte du jeu et mémoire utilisées comme index | Moins de fichiers lus pour une même tâche |
| F-TOK-06 | P2 | Logs et résultats de tests filtrés | Seules les erreurs utiles atteignent l'agent |
| F-TOK-07 | P2 | Vérifications sans IA d'abord (analyse Luau, tests) | L'IA n'intervient qu'en cas d'échec |
| F-TOK-08 | P2 | Réponses courtes, code et erreurs intacts | Règle présente dans le prompt ajouté aux agents |

Mesure de la qualité : une série fixe de tâches de référence, jouée avant et après chaque réglage d'économie. Un réglage est gardé seulement si le taux de réussite ne baisse pas.

Constat à traiter : les agents héritent des skills globaux de l'utilisateur et de son `CLAUDE.md` global, ce qui consomme du contexte. L'option `--disable-slash-commands` désactive tous les skills, y compris ceux de BloxForge, et ne convient donc pas.

### Outils externes d'économie et de mémoire (demandé le 2026-12-02)

Le projet devient personnel (usage de l'auteur seul, pas de vente pour l'instant). Les contraintes de licence commerciale sont donc suspendues pour ces outils, mais restent à revérifier si le projet est vendu un jour. Les outils sont installés sur la machine, jamais embarqués dans l'exe. BloxForge les détecte, affiche leur état et ne télécharge rien sans accord.

| Outil | État sur la machine (2026-12-02) | Rôle dans BloxForge |
|---|---|---|
| rtk 1.2.1 | Installé, référencé dans `~/.claude/settings.json` | Filtre la sortie des commandes shell que lisent les agents. Les agents lancent `claude.exe` avec la configuration utilisateur, donc ils en profitent déjà (à confirmer par une mesure) |
| headroom | Non installé | Compresse le contexte envoyé au modèle, par un proxy local (`headroom wrap claude`). Demande Python 3.11 ou plus, déjà présent (3.14) |
| graphify | Installé (skill et commande `graphify`) | Graphe de connaissances du jeu (`graphify-out/graph.json`), interrogé par les agents au lieu de relire les fichiers (F-TOK-05) |
| Obsidian | Non installé | Lecture et édition de `forge/plan.json` et `forge/spec.md` comme un vault, ouverture depuis un bouton |

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-EXT-01 | P2 | Page de réglages « Outils » : présent ou absent, version, bouton d'installation avec accord | Rien n'est téléchargé sans clic de l'utilisateur |
| F-EXT-02 | P2 | Mesurer l'effet de rtk par tâche de référence : tokens lus avant et après | Chiffres affichés comme estimations, rtk gardé seulement si la qualité ne baisse pas |
| F-EXT-03 | P3 | headroom en option par agent : lancement via le proxy, désactivable | Un agent sans l'option se lance comme avant. À tester avec un abonnement Claude avant tout usage, car le passage par un proxy n'est pas vérifié |
| F-EXT-04 | P2 | Construire ou mettre à jour le graphe graphify à l'ouverture d'un projet, et l'indiquer dans le brief des agents | Un agent lit le graphe avant de parcourir les dossiers |
| F-EXT-05 | P3 | Bouton « Ouvrir dans Obsidian » sur le projet | Le vault s'ouvre sur le dossier `forge/` (format du lien à vérifier) |

À vérifier avant de développer : commandes exactes de graphify (lire son dépôt), compatibilité de headroom avec un abonnement Claude Code, conflit éventuel entre rtk et headroom (les deux réduisent la sortie des outils).

### Délégation à des modèles gratuits (proposition à valider)

- F-FREE-01 (P3) : outil `ask_free` pour les tâches simples (résumés de logs, textes du jeu, traductions). Critère : le code sensible n'est jamais délégué et Claude vérifie le résultat.
- F-FREE-02 (P3) : chaque utilisateur saisit ses propres clés, stockées dans le gestionnaire d'identifiants Windows. Critère : aucune clé dans le dépôt ni visible des agents.
- F-FREE-03 (P3) : envoi de code à un tiers désactivé par défaut, avec avertissement.

### Modèle local (proposition à valider)

L'application détecte la carte graphique et la mémoire, propose un modèle adapté et l'installe via Ollama après accord. Il sert de sous-agent, pas de chef d'équipe : la direction reste à Claude.

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-LOC-01 | P2 | Détection de la carte graphique, de la mémoire vidéo, de la RAM et du disque libre | Le profil affiché correspond à la machine |
| F-LOC-02 | P2 | Installation d'Ollama et du modèle après accord, avec taille et licence affichées | Aucun téléchargement sans accord |
| F-LOC-03 | P2 | Test de capacité à l'installation (vitesse, tâches de référence) qui fixe les types de tâches autorisés | Un modèle qui échoue à une catégorie ne la reçoit pas |
| F-LOC-04 | P2 | Sous-agent local appelé par un outil, résultat vérifié par Claude | Deux échecs renvoient la tâche à Claude |
| F-LOC-05 | P3 | Seuls des modèles à licence compatible avec un usage commercial sont proposés | Licence vérifiée sur la fiche de chaque modèle |
| F-LOC-06 | P1 | Le modèle tient entièrement dans la mémoire vidéo libre, Roblox Studio ouvert, avec une marge (20 % de la mémoire vidéo totale par défaut, réglable). Aucun débordement sur la RAM | Pendant une tâche, le modèle est à 100 % sur la carte graphique et la marge reste libre |
| F-LOC-07 | P1 | Mémoire vidéo libre mesurée avant chaque chargement : modèle plus petit si besoin, sinon agent local désactivé et tâche rendue à Claude | Avec la mémoire occupée, aucun chargement ne dépasse le budget |
| F-LOC-08 | P2 | Modèle déchargé après inactivité, bouton d'arrêt immédiat, une seule tâche locale à la fois | La mémoire vidéo est rendue après le délai ou l'arrêt |

Machine de développement : RTX 3060 portable 6 Go, 32 Go de RAM, Ryzen 7 5800H, Ollama non installé. Avec Studio ouvert et la marge, le budget restant est faible : seuls de très petits modèles sont envisageables, et l'agent local peut rester désactivé.

### Catalogue, moteurs et mode 100 % local (proposition à valider)

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-LOC-09 | P2 | Catalogue de modèles ouverts filtré par mémoire vidéo libre et licence, mis à jour sans nouvelle version | Ajouter un modèle au catalogue suffit à le proposer |
| F-LOC-10 | P2 | Réutiliser un moteur déjà installé (Ollama, LM Studio), sinon installer llama.cpp après accord | L'application fonctionne dans les deux cas |
| F-LOC-11 | P2 | Mode 100 % local, sans abonnement : chef d'équipe et agents sur des modèles locaux, mêmes coordination, verrous, tâches et validations | Un utilisateur sans compte en ligne termine une tâche de référence |
| F-LOC-12 | P2 | Annonce honnête des limites selon la machine, avant installation | La configuration affiche ce qui est possible et ce qui ne l'est pas |

En mode 100 % local, le chef d'équipe est local, par exception à la règle ci-dessus. Plusieurs agents partagent un seul modèle chargé et passent à tour de rôle si la mémoire l'impose.

À vérifier avant de développer : quel programme agent pilote les modèles locaux. Un agent open source (par exemple OpenCode, licence à vérifier) évite de dépendre de Claude Code, dont l'usage avec d'autres modèles dans un produit vendu doit être confronté aux conditions d'Anthropic.

## 8. Sécurité

- S-01 : mode de permission normal par défaut, jamais de contournement automatique.
- S-02 : aucune écriture irréversible, aucun envoi d'asset, aucune publication sans accord. Le proxy filtre les outils sensibles du MCP Studio (par exemple `upload_image`).
- S-03 : clés Open Cloud dans le gestionnaire d'identifiants Windows, jamais transmises aux agents ni écrites dans le dépôt.
- S-04 : les agents n'accèdent pas aux fichiers `.env` ni aux clés SSH. Moyen prévu pour Claude Code : l'application passe des règles `permissions.deny` (par exemple `Read(./.env)`) à chaque agent par `--settings`, sans toucher aux réglages du projet ni demander quoi que ce soit à l'utilisateur. Limite : ces règles n'empêchent pas un script de lire le fichier, et les autres agents demandent leur propre protection.
- S-05 : fenêtre Electron sans accès Node côté interface, politique de contenu stricte.
- S-06 : le contenu venant du jeu, du web ou d'un autre agent est une donnée, pas un ordre. Un message entre agents ne vaut pas accord de l'utilisateur.

## 9. Skills (proposition à valider ensemble)

Tous écrits depuis zéro.

- Sujets à couvrir : architecture, sécurité, DataStores, performance, tests, interface, typage Luau, boutique, vêtements, direction artistique, icônes, logo, effets, export Roblox, modélisation 3D.
- Nouveaux : playtest avec verdict, coordination entre agents, réseau et RemoteEvents, monétisation, économie et équilibrage, onboarding, construction de maps, checklist de publication, chef d'équipe et routage.
- Aucun logiciel imposé : les skills fournis décrivent un métier, pas une application (voir section 15).

Socle écrit (2026-11-28) : forge-method, forge-explore, forge-studio, forge-verify, et le banc `node eval/run.js`. Premier essai (2 demandes, 1 tour, sonnet) : écart faible, Claude pose déjà des questions sans skill. Variété et qualité du résultat non mesurées. Non construit : la mémoire commune à tous les jeux ; `forge/history.md` ne vaut que pour un jeu, donc deux jeux différents peuvent recevoir les mêmes propositions.

### 9.1 Méthode commune à tous les skills (demandé)

Une demande répétée cent fois ne doit pas donner cent fois le même résultat. Chaque domaine d'un jeu Roblox (icônes, interfaces, modèles 3D, maps, animations, effets, son, code, économie, etc.) suit le même déroulé :

1. Questions : seulement ce qui n'est pas déjà connu (genre du jeu, public, plateforme, ambiance, références), avec des choix proposés et une option « choisis pour moi ».
2. Recherche : étudier des références du genre pour en tirer des principes, sans copier.
3. Directions : proposer trois pistes réellement différentes ; l'utilisateur choisit ou mélange.
4. Fiche de direction par jeu : style, couleurs, formes, polices, règles. Cohérence à l'intérieur d'un jeu, différence d'un jeu à l'autre.
5. Mémoire des choix déjà faits, pour ne pas les reproposer par défaut.
6. Organisation et ergonomie : rangement, nommage, lisibilité, tailles sur téléphone.
7. Contrôle : l'agent regarde son résultat (capture, playtest, mesures), le critique et corrige avant de le présenter.

La méthode est écrite une seule fois et partagée par les skills de domaine. Elle réduit la répétition sans la garantir : à mesurer sur des essais.

## 10. Risques

| Risque | Réponse |
|---|---|
| Limites d'usage de l'abonnement avec plusieurs agents | Compteur, plafond d'agents, routage |
| Roblox annonce son propre agent de playtest | Garder F-RBX-01 simple |
| Informations sur le MCP Studio et Open Cloud issues du web, non testées | Essai avant chaque lot Roblox |
| Hooks et remise des messages non essayés | Prototype au début du lot 2 |
| Conditions d'Anthropic et des fournisseurs d'IA pour un produit vendu | Vérifier avant toute mise en vente |
| Nom BloxForge proche du vocabulaire Roblox, disponibilité non vérifiée | Recherche de marque avant la vente |
| Données des acheteurs et droit de la vente | Politique de confidentialité, conditions de vente, avis d'un professionnel |

## 11. Questions ouvertes

1. Source de vérité du jeu : **décidé**, le code vit sur disque et se synchronise vers Studio. La synchro (outil existant ou maison) reste à choisir au jalon J0.
2. Faut-il isoler les agents des skills et du `CLAUDE.md` globaux ?
3. Liste finale des skills.
4. Modèle de vente : **achat unique**, offres provisoires en 14.12.

## 12. Jalons

| Jalon | Contenu | Terminé quand |
|---|---|---|
| J0 | Synchro disque vers Studio, essai réel à 2 agents | Un fichier modifié apparaît dans Studio, aucun conflit d'appel |
| J1 | Grille et confort | F-GRID-01 à 04 validées |
| J2 | Coordination | Deux agents visant le même script : un seul passe |
| J3 | Chef d'équipe, tâches, compteur | Un objectif est découpé, approuvé, exécuté, mesuré |
| J4 | Playtest, modèle de projet, premiers skills | Un petit jeu est construit et passe son playtest |
| J5 | Relecteur, versions, mémoire, carte | Critères P1 et P2 des sections 6.5 et 7 validés |
| Ensuite | Exigences P3 | Au cas par cas |

## 13. Idées en discussion (propositions à valider)

Rien dans cette section n'est décidé ni à développer pour l'instant. Si elle est retenue, les sections 1, 2, 7 et 9 seront à ajuster.

### 13.1 Adaptateurs d'agents

- Un module par programme agent (Claude Code, OpenCode, Codex) : lancement, modèle et effort, branchement MCP, statut, reprise, comptage, blocage d'actions.
- Les protections sont imposées par BloxForge (proxy MCP, copie de travail séparée, validation avant application). Les hooks ne sont qu'un complément.
- Interface à prévoir dès le jalon J1.

### 13.2 Blocs par domaine (vision large)

- Un outil général : un noyau commun et un bloc par domaine. Roblox d'abord, les autres bien plus tard.
- Domaines envisagés : site web, boutique en ligne, mobile, Godot ou Unity, vidéo courte et identité visuelle, bots Discord, extensions de navigateur, automatisation de bureau, assets 3D.
- Un seul bloc actif par projet, pour éviter les skills lourds ou contradictoires.
- Séparer le code propre à Roblox du noyau (aujourd'hui `main.js` branche directement le MCP Studio).
- Nom général possible, BloxForge devenant le bloc Roblox.

### 13.3 Modèle économique et protection

- Application et mode local gratuits, blocs payants.
- Vente via un revendeur officiel (Paddle ou Lemon Squeezy, conditions à vérifier).
- Un acheteur ne doit pouvoir ni partager ni revendre un bloc : licence limitée à un nombre de machines, blocs chiffrés, marquage propre à chaque acheteur, mises à jour réservées aux acheteurs, conditions de licence.
- Limite : aucune protection n'est totale.

### 13.4 Écran des skills

- Skills fournis : nom, description et interrupteur. Contenu ni visible ni modifiable.
- Skills de l'utilisateur : ajouter, modifier, supprimer, activer. En cas de conflit, celui de l'utilisateur gagne. Il peut aussi compléter un skill fourni.
- Réglages par projet, avec avertissement sur le coût en tokens.
- Les skills payants ne doivent pas être copiés en clair dans `.claude/skills/` (la version v0.1 copie en clair). Piste à essayer : les servir à la demande par un outil BloxForge.
- Risque : un skill de l'utilisateur peut servir à faire recopier les nôtres.

### 13.5 Commandes des panneaux

Déplacer, agrandir et redémarrer un panneau, taille du texte, consigne envoyée à tous, pause générale, notes.

### 13.6 Barre d'usage

- Par agent : contexte utilisé, durée, nombre d'actions d'outils, tokens estimés.
- Globalement : limite sur 5 heures et limite hebdomadaire, communes à tous les agents.
- Boutons Compact, Clear et Checkpoint sur chaque console. Le checkpoint (objectif, décisions, fichiers, reste à faire) est sauvegardé avant tout effacement et réinjectable.
- Alerte ou checkpoint automatique vers 70 % de contexte. Jamais de Clear automatique sans accord.
- Limite proche : moins d'agents, ou modèles gratuits et locaux.
- Compteur écrit par nous, sans code tiers. Données exposées par Claude Code à vérifier.

### 13.7 Autres sujets à discuter

Prix, installation pour un débutant, mises à jour de l'application, système de licence.

## 14. Produit, vente et exploitation

Informations du web consultées le 2026-11-28. Les points "à vérifier" ne sont pas confirmés.

### 14.1 Public visé (décidé)

Tout le monde : débutants, développeurs confirmés, créateurs de sites. Conséquence proposée : un mode simple par défaut, pensé pour un débutant, et un mode avancé qui montre tous les réglages.

### 14.2 Concurrents et différence

| Produit | Constat |
|---|---|
| VibeStarter | 147 € TTC une fois, options 29 et 59 € par mois. Machine Linux embarquée, 5 agents pris en charge (Claude Code, Codex, Grok Build, Antigravity, OpenCode), playtests, Blender, banque d'assets, Windows et macOS |
| open-ro | Annoncé gratuit, open source, local, modèle au choix (à vérifier) |
| RoAgent | Application et plugin Studio, abonnement Claude ou ChatGPT (à vérifier) |
| Superbullet AI | Application Windows, plugin Studio et Rojo (à vérifier) |
| Rebirth | 25 $ par mois avec crédits (à vérifier) |

Différence proposée, à valider : application gratuite et blocs payants ; plusieurs domaines et pas seulement Roblox ; choix du modèle et de l'effort par tâche avec économie de tokens ; mode local adapté à la machine ; skills de l'utilisateur ajoutables et skills fournis désactivables ; installation légère, sans machine virtuelle.

Les modèles gratuits ou locaux ne suffisent pas à se différencier : VibeStarter et open-ro en proposent déjà une forme.

### 14.3 Parcours utilisateur

Reporté : à rédiger une fois les fonctions en place.

### 14.4 Écrans (proposition)

| Écran | Contenu |
|---|---|
| Premier démarrage | Vérification de la machine et des outils manquants, emplacement des données, mode (abonnement, gratuit, local) |
| Accueil | Projets récents, nouveau projet, bloc du projet |
| Espace de travail | Grille d'agents, barre d'usage, commandes des panneaux |
| Tâches | Plan à approuver, tableau d'avancement |
| Changements | Modifications par agent, accepter ou refaire, historique et retour en arrière |
| Skills et blocs | Liste, interrupteurs, skills personnels, blocs achetés |
| Modèles | Modèles en ligne, clés gratuites, modèles locaux |
| Réglages | Données, performance, permissions, langue, mises à jour, licence |
| Aide | Documentation, journal d'erreurs, signaler un bug |

### 14.5 Performance et fiabilité (décidé : optimiser au maximum)

Cibles proposées, à mesurer avant d'être figées :

- Démarrage de l'application en moins de 3 secondes sur la machine de développement.
- Mémoire et processeur de l'application et de chaque agent mesurés et affichés.
- Nombre d'agents conseillé selon la RAM libre, avec avertissement au-delà.
- Panneaux non visibles : affichage suspendu, agent toujours actif.
- Plantage ou redémarrage : reprise des sessions, des tâches et des réservations libérées.
- Sauvegarde automatique du projet avant tout travail d'agent (à avancer avant J5).

### 14.6 Données (décidé : choix de l'utilisateur)

- Emplacement choisi au premier démarrage, modifiable ensuite dans les réglages.
- Au changement, proposition de déplacer les fichiers : copie, vérification, puis suppression de l'ancien emplacement après accord.
- Proposition de stockage : tâches, mémoire, consommation, checkpoints, historique et réglages en local. Les clés restent dans le gestionnaire d'identifiants Windows et ne sont pas déplacées.
- Aucun envoi à un serveur par défaut. Export et suppression complète possibles.

### 14.7 Tests (décidé : faits par nous)

Liste de vérification et tâches de référence jouées avant chaque version, dont une installation sur un PC sans outils de développement.

### 14.8 Site web

Reporté à la fin. Contenu prévu : présentation, démonstration, téléchargement, achat, compte acheteur, documentation, support.

### 14.9 Distribution (recommandation)

- Un seul installateur `.exe` (outil envisagé : electron-builder, à vérifier avec node-pty).
- Ne pas exiger Node.js chez l'acheteur : lancer le proxy avec le Node d'Electron (à essayer).
- Claude Code, Roblox Studio et les modèles : détectés, installés par leurs sources officielles après accord.
- Signature Windows : reportée (décidé). Sans signature, Windows affiche un avertissement « éditeur inconnu » à l’installation ; à expliquer aux acheteurs et à réexaminer avant la vente.
- Mises à jour automatiques depuis un emplacement de téléchargement public, le dépôt de code restant privé.
- Licences des blocs gérées par le revendeur officiel si son service le permet (à vérifier), avec un délai d'utilisation hors ligne.

### 14.10 Juridique (recommandation, à confirmer par un professionnel)

- Statut : commencer en micro-entreprise, après vérification des plafonds et des conditions.
- Vendre via un revendeur officiel qui encaisse et gère la TVA internationale (à vérifier).
- Obligations : mentions légales, conditions de vente, politique de confidentialité, information sur le droit de rétractation. Pour un contenu numérique, la renonciation exige un accord exprès de l'acheteur.
- Mineurs : le public Roblox est jeune. Prévoir l'accord parental pour l'achat et vérifier l'âge minimal exigé par chaque fournisseur d'IA.
- Marque : vérifier le nom, ne pas utiliser les noms ou logos de Roblox ou d'Anthropic dans le nom du produit.
- Règles d'Anthropic (https://code.claude.com/docs/en/legal-and-compliance) : lancer le programme Claude Code officiel non modifié ; l'utilisateur se connecte lui-même ; ne jamais lire, stocker ou relayer ses jetons ; ne pas proposer de connexion Claude.ai dans l'application ; ne pas payer ni revendre l'usage. À relire avant la vente.

### 14.11 Budget et planning

Reporté, au cas par cas. Postes à prévoir : domaine, hébergement, commission du revendeur.

### 14.12 Offres et prix (retenus pour l'instant)

Achat unique, prix TTC à tester avec les bêta-testeurs.

| | Gratuit | Créateur 59 € | Pro 119 € | Studio 199 € |
|---|---|---|---|---|
| Agents en grille, coordination | oui | oui | oui | oui |
| Mode local, skills personnels | oui | oui | oui | oui |
| Sauvegarde, retour en arrière, protections, compteur de tokens | oui | oui | oui | oui |
| Blocs inclus | aucun | 1 au choix | 1 au choix | tous |
| Playtest automatique, modèles de projet | non | oui | oui | oui |
| Chef d'équipe, routage des modèles | non | non | oui | oui |
| Relecteur de code, mémoire, carte | non | non | oui | oui |
| Chasseur de bugs, suivi sur téléphone | non | non | non | oui |
| Kit de lancement, modèles 3D | non | non | non | oui |
| PC par licence | sans limite | 2 | 2 | 3 |

- Passage à l'offre supérieure en payant la différence.
- 12 mois de mises à jour inclus, renouvellement facultatif (prix à fixer). Sans renouvellement, le produit continue de fonctionner.
- Au lancement, vendre seulement Créateur et Pro : Studio dépend de fonctions tardives et d'au moins deux blocs.

### 14.13 Anti-partage avec serveur sur le PC du vendeur (en attente)

Non décidé : à revoir plus tard. La piste ci-dessous est la dernière envisagée ; les autres sont un serveur en ligne ou aucun serveur (licences gérées par le revendeur).

Objectif : protections côté serveur, sans frais d'hébergement. Le serveur tourne sur le PC du vendeur. L'acheteur utilise son abonnement, ses clés ou son modèle local : aucune IA payée par nous.

Concerne les offres payantes ; l'offre gratuite ne demande ni compte ni connexion.

Protections :

- Compte créé à l'achat, connexion par lien à usage unique valable 10 minutes (service d'envoi d'e-mails à choisir).
- PC par licence selon le tableau 14.12, libération d'un ancien PC, au plus 4 PC différents sur 30 jours.
- Vérification en ligne à chaque démarrage, 24 heures hors ligne au maximum.
- Fonctions sensibles exécutées et skills servis par morceaux depuis le serveur.
- Blocs chiffrés, marquage par acheteur, détection d'abus, mises à jour réservées aux licences valides, code durci.
- Partage et revente interdits, remboursement sous 14 jours qui coupe l'accès.

Exigences pour le serveur :

- Aucun port ouvert sur la box : accès par un tunnel sortant (Cloudflare Tunnel ou Tailscale Funnel ; gratuité, adresse fixe, nom de domaine et usage commercial à vérifier).
- Serveur isolé du reste du PC (compte Windows dédié ou machine virtuelle), sans accès aux fichiers personnels.
- Données des acheteurs réduites au minimum, sauvegardées et chiffrées.
- Clé secrète de signature hors de l'application et de GitHub.
- Adresse, clés et base de données réglables, pour déménager en ligne sans changer le code.

Risques acceptés : PC éteint, coupure ou mise à jour de Windows bloque les offres payantes (immédiatement pour une connexion, après 24 heures pour les autres) ; une faille du serveur expose le PC ; les obligations sur les données des acheteurs restent. Un skill lu par l'IA peut être recopié.

## 15. Computer use et neutralité des logiciels (demandé)

### 15.1 Aucun logiciel imposé

Les skills et les blocs fonctionnent avec le logiciel choisi par l'utilisateur (par exemple Photoshop ou autre). PhotoCraft, FilmCraft et EffectCraft ne sont pas utilisés par le produit. Les skills décrivent le métier et le résultat attendu ; le pilotage passe par l'outil disponible : serveur MCP ou API du logiciel, sinon computer use.

### 15.2 Affichage pendant le computer use

| ID | Pri. | Exigence | Critère d'acceptation |
|---|---|---|---|
| F-CU-01 | P2 | Halo de couleur autour de l'écran tant que l'agent contrôle le PC | Visible pendant le contrôle, absent sinon |
| F-CU-02 | P2 | Application réduite en vue compacte pendant le contrôle | Elle ne masque pas la zone de travail |
| F-CU-03 | P2 | Halo et vue compacte absents des captures de l'agent et laissant passer ses clics (à vérifier sous Windows) | Une capture montre l'écran sans eux |
| F-CU-04 | P1 | Indication à l'écran : Échap arrête immédiatement | L'appui arrête toute action en cours, même application en arrière-plan |
| F-CU-05 | P1 | Un Échap envoyé par l'agent n'est pas confondu avec celui de l'utilisateur | L'agent peut utiliser Échap sans s'arrêter, l'utilisateur garde l'arrêt |
| F-CU-06 | P1 | Désactivé par défaut, applications autorisées une par une, un seul agent à la fois | Aucune action hors des applications autorisées |
| F-CU-07 | P1 | Accord avant toute action irréversible ; ni mots de passe ni paiements | Ces actions sont arrêtées avant exécution |

Outil de pilotage sous Windows et sa licence à vérifier.

## 16. Style visuel (retenu)

- Thème sombre et thème clair, au choix de l’utilisateur.
- Dégradé rose vers violet (`#ff4fa3` vers `#8b5cf6`) en couleur d’accent : logo, barre d’usage, contour des agents actifs, halo du computer use.
- Bouton principal avec un dégradé plus foncé (`#d6246e` vers `#7c3aed`) pour la lisibilité du texte blanc.
- Menu à gauche, barre d’usage en haut, agents en grille, coins arrondis.

Le nom du produit reste à choisir.

Interface (2026-11-28) : menu à gauche, barre du haut (agents, au travail, workers), pastilles d'état, badges de rôle, agrandissement d'un panneau, écran vide guidé, plan du maître en cartes. Vérifié par captures avec 4 panneaux sur l'écran de confiance du dossier, sans travail réel.

Pas fait, car cela demande de la logique (réservé à une session avec Opus) :

- Barre d'usage : aucune donnée d'usage n'arrive à l'interface.
- État fiable, dont « attend une réponse » (F-GRID-02) : l'état actuel vient de la seule sortie du terminal.
- Presets d'équipe (F-GRID-05), consigne à tous (F-GRID-06), dépôt d'images (17.4).

Écrans de démonstration (2026-11-28), valeurs fictives marquées « Demo data », boutons sans effet, données dans `DEMO` (`pages.js`). À brancher (session avec Opus) :

- Barre de contexte et boutons Compact, Clear, Checkpoint sous chaque panneau, limites dans la page Usage (13.6).
- Tableau des tâches (F-TASK-01).
- Changements : accepter, refaire, historique (F-VAL-01, F-VER-01).
- Skills et interrupteurs (13.4).
- Premier démarrage et modèles (14.4) : rien n'est vérifié, installé ni téléchargé.
- Computer use (15.2) : aperçu dans la fenêtre seulement. Le vrai halo autour de l'écran demande une fenêtre transparente séparée.

## 17. Multi-marque (demandé)

### 17.1 Besoin

L'utilisateur qui possède plusieurs agents (par exemple Claude Code et Codex) les utilise ensemble et compose son interface : quel agent, à quel endroit, à quelle taille. La disposition est enregistrée par projet.

Ordre proposé : Claude Code, puis Codex, puis Antigravity.

### 17.2 Portabilité (d'après les documentations, rien n'est testé)

| Élément | Autres marques |
|---|---|
| Grille et terminaux | Tout outil en ligne de commande |
| Skills (`SKILL.md`) | Standard ouvert repris par Codex et Antigravity ; dossier `.agents/skills` au lieu de `.claude/skills` |
| Verrou Studio et serveurs MCP | Oui, avec un fichier de configuration propre à chaque agent |
| Plugins | Pas tels quels, le format varie selon l'éditeur |
| Règles d'exclusion (S-04), choix du modèle et de l'effort | À refaire pour chaque agent |

Les skills sont écrits sans dépendre des outils d'une marque.

### 17.3 Communication entre agents de marques différentes

Possible en principe : un serveur MCP de BloxForge, branché sur tous les agents, porte l'annuaire, les messages et les réservations (F-COORD). La remise d'un message entre deux actions dépend des hooks de chaque agent (à vérifier pour Codex). S-06 s'applique.

### 17.4 Images

- Envoyer une image à un agent comme référence visuelle (coller ou glisser dans le panneau) : Claude Code lit les images ; Codex les accepte aussi d'après des guides tiers (à vérifier).
- Génération d'images : Codex en proposerait une (compétence `imagegen`, d'après des guides tiers, à vérifier). Claude ne génère pas d'images. Idée : un agent demande l'image à Codex par la messagerie, puis la reçoit sous forme de fichier dans le projet.
- Une image générée n'est pas envoyée sur Roblox sans accord (S-02).
- Le terminal seul n'affiche pas les images (sous Windows, Claude Code colle une image avec Alt+V et montre une étiquette). L'application prévoit une zone où déposer ou coller une image, avec sa miniature à côté du panneau, et transmet le fichier à l'agent. Les images générées s'affichent au même endroit.

### 17.5 À vérifier avant de proposer aux acheteurs

- Conditions d'OpenAI sur le lancement du CLI Codex par une application tierce : réponse non trouvée.
- Conditions d'Antigravity : elles interdisent l'accès au service par un logiciel tiers ; le cas du lancement du CLI officiel n'est pas tranché.
- Essai réel de portabilité avec Codex (à faire quand le développement reprendra) : lancement dans un panneau, lecture d'un skill, passage par le verrou Studio, réception d'une image.


## Sources

- https://docs.vibestarter.pro/en/decouvrir/fonctionnalites/
- https://docs.vibestarter.pro/application/premiers-pas/connexion/
- https://vibestarter.pro/cgu
- https://create.roblox.com/docs/studio/mcp
- https://create.roblox.com/docs/studio/mcp-open-cloud
- https://devforum.roblox.com/t/assistant-updates-studio-built-in-mcp-server-and-playtest-automation/4474643
- https://about.roblox.com/newsroom/2026/07/build-without-limits-on-roblox
- https://code.claude.com/docs/en/hooks-guide
- https://developers.openai.com/codex/skills
- https://antigravity.google/docs/skills
- https://antigravity.google/terms
- https://openai.com/policies/sign-in-with-chatgpt-terms/
- https://codex.danielvaughan.com/2026/06/04/codex-cli-visual-workflows-image-input-gpt-image-2-generation-asset-pipelines-v0137/
- https://code.claude.com/docs/en/interactive-mode
- https://code.claude.com/docs/en/common-workflows
