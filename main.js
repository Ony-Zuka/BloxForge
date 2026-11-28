const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const pty = require('node-pty');

const local = path.join(os.homedir(), '.local', 'bin', 'claude.exe');
const CLAUDE = fs.existsSync(local) ? local : 'claude.exe';
const agents = new Map();
let win;

// Secrets no agent may read. Passed with --settings so the project's own settings file is left alone.
const DENY = ['Read(./.env)', 'Read(./.env.*)', 'Read(./**/.env)', 'Read(./**/.env.*)',
  'Read(./**/*.key)', 'Read(./**/*.pem)', 'Read(~/.ssh/**)'];

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };

const hasTranscript = (session) => {
  const root = path.join(os.homedir(), '.claude', 'projects');
  return fs.existsSync(root) && fs.readdirSync(root).some((d) => fs.existsSync(path.join(root, d, `${session}.jsonl`)));
};

// Each panel keeps its conversation: resume it if it exists, otherwise start it under a known id.
// ponytail: after /clear the panel resumes the earlier conversation. Track ids with a hook if it matters.
function sessionArgs(project, slot) {
  const file = path.join(app.getPath('userData'), 'sessions.json');
  const all = readJson(file);
  const saved = all[project]?.[slot];
  if (saved && hasTranscript(saved)) return ['--resume', saved];
  const session = crypto.randomUUID();
  (all[project] ??= {})[slot] = session;
  fs.writeFileSync(file, JSON.stringify(all));
  return ['--session-id', session];
}

// Copies our skills into the game project and returns the launch flags for its agents.
function prepare(project) {
  const skills = path.join(__dirname, 'skills');
  if (fs.existsSync(skills)) {
    fs.cpSync(skills, path.join(project, '.claude', 'skills'), {
      recursive: true,
      force: false, // never overwrite a skill the user edited in the project
      filter: (src) => path.basename(src) !== 'README.md',
    });
  }
  const config = path.join(app.getPath('userData'), 'mcp.json');
  fs.writeFileSync(config, JSON.stringify({
    mcpServers: { Roblox_Studio: { command: 'node', args: [path.join(__dirname, 'studio-lock.js')] } },
  }));
  const settings = path.join(app.getPath('userData'), 'settings.json');
  fs.writeFileSync(settings, JSON.stringify({ permissions: { deny: DENY } }));
  // Strict: only our MCP servers, so no unlocked Studio server or personal tool slips in.
  return ['--mcp-config', config, '--strict-mcp-config', '--settings', settings];
}

const send = (channel, ...args) => {
  if (win && !win.isDestroyed()) win.webContents.send(channel, ...args);
};

ipcMain.handle('pick', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.handle('start', (_e, id, project, slot, cols, rows) => {
  const term = pty.spawn(CLAUDE, [...prepare(project), ...sessionArgs(project, slot)], {
    cwd: project, cols, rows, name: 'xterm-256color', env: process.env,
  });
  agents.set(id, term);
  term.onData((d) => send('data', id, d));
  term.onExit(() => { agents.delete(id); send('exit', id); });
});

ipcMain.on('input', (_e, id, d) => agents.get(id)?.write(d));
ipcMain.on('resize', (_e, id, c, r) => agents.get(id)?.resize(c, r));
ipcMain.on('stop', (_e, id) => agents.get(id)?.kill());

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1600, height: 900, backgroundColor: '#100d17', title: 'BloxForge',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  win.loadFile('index.html');
  if (process.env.BLOXFORGE_SMOKE) smoke(process.env.BLOXFORGE_SMOKE);
});

app.on('window-all-closed', () => {
  for (const t of agents.values()) t.kill();
  app.quit();
});

// Self-test: BLOXFORGE_SMOKE=<project folder> starts 2 agents, saves dark and light screenshots there, quits.
function smoke(project) {
  win.webContents.once('did-finish-load', async () => {
    await win.webContents.executeJavaScript(`openProject(${JSON.stringify(project)}); launch(2)`);
    setTimeout(async () => {
      for (const theme of ['dark', 'light']) {
        await win.webContents.executeJavaScript(`applyTheme('${theme}'); document.querySelector('.agent textarea').focus()`);
        await new Promise((done) => setTimeout(done, 500));
        fs.writeFileSync(path.join(project, `smoke-${theme}.png`), (await win.webContents.capturePage()).toPNG());
      }
      console.log('agents alive:', agents.size);
      win.close();
    }, 12000);
  });
}
