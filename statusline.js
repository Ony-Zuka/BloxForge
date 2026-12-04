// Status line wrapper: reports the limits, context and duration to the app, then passes the input on
// to the user's own status line (piped after this one). "quiet": there is none, print nothing.
const net = require('net');
let input = '';
process.stdin.on('data', (d) => { input += d; });
process.stdin.on('end', () => {
  if (process.argv[2] !== 'quiet') process.stdout.write(input);
  let data;
  try { data = JSON.parse(input); } catch { return; }
  const pipe = process.env.BLOXFORGE_TEAM_PIPE;
  if (!pipe) return;
  const args = { limits: data.rate_limits, account: process.env.BLOXFORGE_ACCOUNT || '', agent: Number(process.env.BLOXFORGE_AGENT),
    context: data.context_window?.used_percentage, duration: data.cost?.total_duration_ms };
  const socket = net.connect(pipe, () => socket.end(JSON.stringify({ tool: 'limits', args }) + '\n'));
  socket.on('error', () => {});
  socket.resume();
  setTimeout(() => socket.destroy(), 1000).unref();
});
