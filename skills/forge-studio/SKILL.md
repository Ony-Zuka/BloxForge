---
name: forge-studio
description: How to work safely in Roblox Studio through the Roblox_Studio tools, alone or next to other agents. Use before the first Studio tool call of a task, and when a Studio call fails, freezes or is blocked.
---

# Working in Studio

## Pick the right Studio

Call `list_roblox_studios` first. Every other call needs the `studio_id`. If more than one place is open, or the name does not clearly match the user's game, ask which one before modifying anything.

`get_studio_state` tells whether a playtest is running and which data models exist (`Edit`, `Client`, `Server`).

## Edit

- Scripts: `multi_edit`. Read the script first.
- Instances: `execute_luau` in `Edit`. Studio is frozen until the code yields, so split heavy work into chunks and call `task.wait()` between them.
- Changes made during a playtest are lost when it stops. Make real changes in `Edit`.

## Share Studio with other agents

Other agents may be using the same Studio. Calls are queued one at a time, but a series of calls is not protected.

- Do not start or stop a playtest you did not need or did not start.
- Re-read a script just before editing it.
- Stay inside the part of the game given to you. If you need another part, say so.

## What stays with the user

BloxForge blocks uploads and calls to Roblox web services. When a call is blocked, do not look for another way: tell the user what to do by hand.

Saving (`save_place`) only when the user asked. Publishing is always the user's action.
