---
name: forge-explore
description: Understand the open Roblox game and check current APIs before changing anything. Use at the start of any task that adds or edits scripts, instances or assets in a Roblox game, including small ones, and whenever you are about to write an engine API from memory.
---

# Explore, then change

Code written without looking at the game duplicates systems that already exist and breaks their conventions.

## Look first

With the Studio tools (see `forge-studio`):

1. `search_game_tree` for the overall layout, then narrow by path.
2. `script_search` (by name) and `script_grep` (by content) for the system you are about to touch.
3. `script_read` the scripts that matter, whole.
4. `inspect_instance` for properties and attributes you depend on.

Without Studio, read the project files on disk the same way.

Note what you found: where such code lives, naming, how remotes and data are handled. Follow it. If the existing way is unsafe, say so instead of silently copying or replacing it.

## Check the API

Roblox changes often, so memory is not proof.

1. `list_roblox_skills`, then `get_roblox_skill` for the area you are working in. These are Roblox's own current guides.
2. For a method, property or limit you are not sure of, read the page on `https://create.roblox.com/docs` with `http_get` (index: `https://create.roblox.com/docs/llms.txt`).

If you could not check something, write that it is unverified.

## Before editing

State in a few lines what you will change, where, and what could break.
