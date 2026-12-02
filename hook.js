// Claude Code hook: tells the app what this agent is doing. Usage: node hook.js <working|waiting|idle>
const net = require('net');

const { BLOXFORGE_TEAM_PIPE: pipe, BLOXFORGE_AGENT: agent } = process.env;
if (!pipe || !agent) process.exit(0);
const socket = net.connect(pipe, () => socket.end(JSON.stringify({ tool: 'status', args: { agent: Number(agent), state: process.argv[2] } }) + '\n'));
socket.on('error', () => process.exit(0));
socket.on('close', () => process.exit(0));
socket.resume();
setTimeout(() => process.exit(0), 2000);
