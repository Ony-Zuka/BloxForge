# BloxForge

A grid of Claude Code agents to build a Roblox game.

## Requirements
Windows 10/11, Node.js, Claude Code signed in, Roblox Studio with its MCP server enabled.

## Run
    npm install
    npm run build

Then double-click `dist/BloxForge/BloxForge.exe`. Build again after a code change. While working on the code: `npm start`.

## Test
    npm test

## Features
- `Master` opens one agent that leads workers. It proposes a plan (tasks, model, effort); workers start only after you approve it. It can follow up with workers and close them.
- Auto-accept for plans (off by default), with a history of what each worker did.
- Long plans kept in `forge/plan.json`, shown in the Roadmap page.
- Daily pace on the weekly usage limit: the team pauses when the day's share is reached.
- Extra Claude accounts, sharing conversations, skills and settings.
- Always-on-top overlay, left out of screen captures: agents, quota, master terminal and input.
- Thumbnails of the images the master mentions.

## Agent limits
Agents only get the locked Studio MCP server, cannot upload to Roblox or call Open Cloud through it, and cannot read `.env`, key files or `~/.ssh` with their file tools.

By default, permission requests stay yours. The `Worker rights` switch (off by default) runs new workers in bypass permissions mode: they then run commands and edit files without asking. Turn it on only if you accept that.

## Skills
`skills/` is copied into the game at launch. Compare with and without them: `node eval/run.js` (costs tokens).
