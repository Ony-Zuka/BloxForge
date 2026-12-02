// Claude Code hook. node hook.js <working|waiting|idle> reports a state.
// node hook.js claim reads the tool call on stdin and exits 2 (blocks it) if another agent holds the file.
const net = require('net');

const { BLOXFORGE_TEAM_PIPE: pipe, BLOXFORGE_AGENT: agent } = process.env;
if (!pipe || !agent) process.exit(0);
const mode = process.argv[2];

function ask(args, done) {
  const socket = net.connect(pipe, () => socket.end(JSON.stringify({ tool: mode === 'claim' || mode === 'inbox' ? mode : 'status', args }) + '\n'));
  let text = '';
  socket.on('data', (d) => { text += d; });
  socket.on('error', () => process.exit(0));
  socket.on('close', () => done(text));
  setTimeout(() => process.exit(0), 2000);
}

if (mode === 'inbox') {
  let input = '';
  process.stdin.on('data', (d) => { input += d; });
  process.stdin.on('end', () => {
    let event = 'UserPromptSubmit';
    try { event = JSON.parse(input).hook_event_name || event; } catch { /* default */ }
    ask({ agent: Number(agent) }, (text) => {
      let messages = [];
      try { messages = JSON.parse(JSON.parse(text).text); } catch { /* none */ }
      if (messages.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: messages.join(String.fromCharCode(10)) } }));
      process.exit(0);
    });
  });
} else if (mode === 'claim') {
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
