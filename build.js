// Builds dist/BloxForge/BloxForge.exe: Electron's runtime, renamed, with the app inside.
// ponytail: no installer and no custom icon. Use electron-builder when it is time to sell.
const fs = require('fs');
const path = require('path');

const from = (...p) => path.join(__dirname, ...p);
const out = from('dist', 'BloxForge');
const app = path.join(out, 'resources', 'app');
const copy = (name, to = path.join(app, name)) => fs.cpSync(from(name), to, { recursive: true });

fs.rmSync(out, { recursive: true, force: true }); // fails while BloxForge is running
copy('node_modules/electron/dist', out);
fs.renameSync(path.join(out, 'electron.exe'), path.join(out, 'BloxForge.exe'));
for (const file of fs.readdirSync(__dirname)) {
  if (/\.(js|html|md)$|^package\.json$/.test(file) && !/^(test-|build\.js|README)/.test(file)) copy(file);
}
for (const dir of ['skills', 'assets', 'node_modules/@xterm', 'node_modules/node-pty']) if (fs.existsSync(from(dir))) copy(dir);
console.log(path.join(out, 'BloxForge.exe'));
