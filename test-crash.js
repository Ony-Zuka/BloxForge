// npm run test:crash : terminals opening while others close. Passes at 400; at 4000 old and new node-pty both die, so that size proves nothing.
const pty = require(process.argv[2] || 'node-pty');
const total = Number(process.argv[3] || 400);
const mode = process.argv[4] || 'all'; // all, exit (no kill or resize), noresize, dll
let started = 0;
let ended = 0;
const open = () => {
  if (started >= total) return;
  const n = started++;
  const p = pty.spawn('cmd.exe', n % 4 || mode === 'exit' ? ['/c', 'exit'] : [], { cols: 80, rows: 24, useConptyDll: mode === 'dll' });
  p.onData(() => {});
  p.onExit(() => { if (ended % 250 === 0) require('fs').writeSync(1, 'at ' + ended + String.fromCharCode(10)); if (++ended === total) { console.log('OK:', total, 'terminals opened and closed'); process.exit(0); } open(); });
  if (!(n % 4) && mode !== 'exit') setTimeout(() => { try { if (mode !== 'noresize') p.resize(100, 30); p.kill(); } catch { /* already gone */ } }, 20 + (n % 7) * 15);
};
for (let i = 0; i < 12; i++) open();
setTimeout(() => { console.log('TIMEOUT', started, ended); process.exit(2); }, 520000);
