# Recherche : skills et outils Roblox existants (2026-11-28)

Recherche faite par un sous-agent en lecture seule. Rien n'a été installé ni testé. Les licences et chiffres viennent de son rapport et n'ont pas été revérifiés. Règle : on reprend des idées, jamais du texte ni du code.

## Ce que Roblox fournit déjà

À compléter, pas à refaire.

- MCP Studio intégré : playtest, console, captures et vidéo, clavier et souris, exécution Luau, génération d'assets. https://create.roblox.com/docs/studio/mcp
- Skills de l'assistant Roblox (débogage, tests, simulateur d'appareils, profilage, analyse de scène, recherche dans la doc). https://create.roblox.com/docs/assistant/skills
- Documentation lisible par les agents (CC-BY-4.0) : https://create.roblox.com/docs/llms.txt

## Sources utiles pour les idées

| Source | Licence | Idée à retenir |
|---|---|---|
| https://github.com/Roblox/open-game-eval | MIT | Évaluations exécutables : mesurer nos skills avec et sans |
| https://github.com/m4bwav/roblox-agent | MIT | Un rapport unique de vérification ; une étape sautée n'est pas une réussite |
| https://github.com/szlay/roblox-base | MIT | Vérification automatique après chaque modification |
| https://github.com/reliasdomi/roblox-agent-skills | MIT | Simulation de l'économie ; chaque affirmation marquée vérifiée ou non |
| https://github.com/EL4CTEO/roblox-skills | MIT | Contrôle automatique des exemples de code et des API dépréciées |
| https://github.com/TemporaryLooker22/Stud-UI-Clean-Roblox | MIT | Interface : référence, construction, capture, comparaison |
| https://github.com/Donchitos/Claude-Code-Game-Studios | MIT | Bible artistique, fiches d'assets, audit mesuré |
| https://github.com/ProfRino/Blender-MCP-Assembly-Skill | aucune | 3D : prévoir les jonctions, contrôler les dimensions par script |
| https://github.com/ahujasid/mcp-for-blender | MIT | Pilotage de Blender ; vérifier la licence de chaque asset importé |
| https://github.com/JohnnyMorganz/luau-lsp, https://github.com/Kampfkarren/selene, https://github.com/JohnnyMorganz/StyLua | MIT, MPL-2.0 | Types, analyse et format du code |
| https://github.com/rojo-rbx/rojo, https://github.com/lune-org/lune | MPL-2.0 | Code sur disque et tests |

## À ne pas installer

Dépôts qui ressemblent à des pièges (pas de code source, boutons de téléchargement). Jugement fait sur la liste des fichiers : `yarik-contr/mcp-forge-studio-bridge`, `chandtheblues99-ai/studio-bridge-mcp`, `thryvaan-hub/pi-roblox-bridge`, `credoksopho1984/blender-ai-copilot-studio`, `fumbdendade19718/blender-ai-copilot-desk`.

## Ce qui est prouvé

- Faire explorer le projet avant de modifier va avec de meilleurs résultats (corrélation) : https://arxiv.org/abs/2610.02563
- Des skills bien écrits aident en moyenne, moins en développement logiciel, et certaines tâches régressent : https://arxiv.org/abs/2602.12670, https://arxiv.org/pdf/2604.04323
- Playtest en boucle, vérifications automatiques, comparaison de captures : plausibles, sans effet mesuré trouvé.

Conséquence : chaque skill est gardé seulement s'il fait mieux qu'un essai sans lui.

## Plan proposé des skills maison

| Lot | Skills |
|---|---|
| 1. Socle | Méthode commune (cahier des charges 9.1) ; vérifier son travail (playtest, console, capture) ; explorer puis consulter la doc ; usage du MCP Studio ; banc d'essai avec et sans |
| 2. Visuel | Direction artistique, icônes et miniatures ; interfaces et contrôle sur appareils |
| 3. Code | Vérification Luau automatique ; modèle de projet ; sécurité et données ; performance |
| 4. 3D | Modélisation Blender ; export vers Roblox avec contrôles ; squelettes et animation |
| 5. Jeu | Conception ; économie et simulation ; monétisation et règles ; onboarding ; effets ; son ; publication avec accord |

Les points faibles : le plaisir de jeu et la qualité du son demandent un jugement humain.

Des skills Blender, interface, effets, icônes et Roblox sont déjà installés sur le PC du développeur. Leur origine et leur licence sont à vérifier avant tout réemploi dans le produit.
