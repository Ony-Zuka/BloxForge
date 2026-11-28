# BloxForge

A grid of Claude Code agents to build a Roblox game.

## Requirements
Windows 10/11, Node.js, Claude Code signed in, Roblox Studio with its MCP server enabled.

## Run
Double-click `BloxForge.bat`, or:

    npm install
    npm start

## Test
    npm test

## Agent limits
Agents only get the locked Studio MCP server, cannot upload to Roblox or call Open Cloud through it, and cannot read `.env`, key files or `~/.ssh` with their file tools.
