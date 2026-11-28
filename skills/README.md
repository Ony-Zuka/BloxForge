# BloxForge skills

One folder per skill, each with its `SKILL.md`, written in English, from scratch. They are copied into the game's `.claude/skills/` when agents launch. A copy you edited in the game is never overwritten; an unedited one follows the app's version.

| Skill | Role |
|---|---|
| `forge-method` | Questions, research, three directions, direction file, memory, self-check |
| `forge-explore` | Read the game and check APIs before changing |
| `forge-studio` | Safe use of the Studio tools, shared between agents |
| `forge-verify` | Prove it works, report honestly |

A skill stays only if it does better than a run without it: `node eval/run.js`.
