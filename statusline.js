// Status line wrapper: reports the subscription limits to the app, then passes the input on
// to the user's own status line (piped after this one). "quiet": there is none, print nothing.
const net = require('net');
let input = '';
process.stdin.on('data', (d) => { input += d; });
process.stdin.on('end', () => {
  if (process.argv[2] !== 'quiet') process.stdout.write(input);
  let limits;
  try { limits = JSON.parse(input).rate_limits; } catch { /* no input */ }
  const pipe = process.env.BLOXFORGE_TEAM_PIPE;
  if (!limits || !pipe) return;
  const socket = net.connect(pipe, () => socket.end(JSON.stringify({ tool: 'limits', args: limits }) + '\n'));
  socket.on('error', () => {});
  socket.resume();
  setTimeout(() => socket.destroy(), 1000).unref();
});
