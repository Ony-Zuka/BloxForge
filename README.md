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

## Agent limits
Agents only get the locked Studio MCP server, cannot upload to Roblox or call Open Cloud through it, and cannot read `.env`, key files or `~/.ssh` with their file tools.

## Skills

`skills/` is copied into the game at launch. Compare with and without them: `node eval/run.js` (costs tokens).

## Master agent

`Master` opens one agent that leads workers. It proposes a plan (tasks, model, effort); workers start only after you approve it in the app. The `Agents` number is the limit of open workers. The master cannot type into a worker, so permission requests stay yours.
