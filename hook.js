// Claude Code hook. node hook.js <working|waiting|idle> reports a state.
// node hook.js claim reads the tool call on stdin and exits 2 (blocks it) if another agent holds the file.
const net = require('net');

const { BLOXFORGE_TEAM_PIPE: pipe, BLOXFORGE_AGENT: agent } = process.env;
if (!pipe || !agent) process.exit(0);
const mode = process.argv[2];

function ask(args, done) {
  const socket = net.connect(pipe, () => socket.end(JSON.stringify({ tool: mode === 'claim' ? 'claim' : 'status', args }) + '\n'));
  let text = '';
  socket.on('data', (d) => { text += d; });
  socket.on('error', () => process.exit(0));
  socket.on('close', () => done(text));
  setTimeout(() => process.exit(0), 2000);
}

if (mode === 'claim') {
  let input = '';
  process.stdin.on('data', (d) => { input += d; });
  process.stdin.on('end', () => {
    let file;
    try { const j = JSON.parse(input); file = j.tool_input?.file_path || j.tool_input?.notebook_path; } catch { /* no file */ }
    if (!file) process.exit(0);
    ask({ agent: Number(agent), file }, (text) => {
      let r = {};
      try { r = JSON.parse(text); } catch { /* app unreachable: allow */ }
      if (r.isError) { process.stderr.write(r.text); process.exit(2); }
      process.exit(0);
    });
  });
} else {
  ask({ agent: Number(agent), state: mode }, () => process.exit(0));
}
