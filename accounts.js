// Extra Claude accounts: one CLAUDE_CONFIG_DIR each, holding its own login. '' is the user's usual one.
// BloxForge never reads or writes credentials: the user logs in inside a panel.
const fs = require('fs');
const path = require('path');

// Everything else is the usual account's: folders are linked, so both see the same conversations and tools.
const FOLDERS = ['projects', 'file-history', 'plans', 'todos', 'tasks', 'skills', 'plugins', 'agents', 'commands', 'hooks', 'output-styles', 'tools'];
// Files are copied again before each use: Windows needs admin rights to link a file.
const FILES = ['CLAUDE.md', 'settings.json', 'keybindings.json'];

const KEPT = ['skipDangerousModePermissionPrompt'];
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };

// root: where extra accounts live. base: the usual account's folder (~/.claude).
function createAccounts(root, base) {
  const list = () => {
    try { return fs.readdirSync(root).filter((n) => /^\d+$/.test(n)).sort((a, b) => a - b); } catch { return []; }
  };
  const dir = (id) => (list().includes(id) ? path.join(root, id) : null);
  function share(id) {
    const to = dir(id);
    if (!to) return;
    for (const name of FOLDERS) {
      const link = path.join(to, name);
      const found = fs.lstatSync(link, { throwIfNoEntry: false });
      if (found?.isSymbolicLink()) continue;
      if (found) fs.renameSync(link, `${link}.old-${Date.now()}`); // kept, never deleted
      fs.mkdirSync(path.join(base, name), { recursive: true });
      fs.symlinkSync(path.join(base, name), link, 'junction');
    }
    for (const name of FILES) {
      if (!fs.existsSync(path.join(base, name))) continue;
      const target = path.join(to, name);
      // What the user accepted on this account is written in its own settings: the copy must not erase it.
      const kept = name === 'settings.json' ? Object.fromEntries(Object.entries(readJson(target)).filter(([k]) => KEPT.includes(k))) : {};
      fs.copyFileSync(path.join(base, name), target);
      if (Object.keys(kept).length) fs.writeFileSync(target, JSON.stringify({ ...readJson(target), ...kept }, null, 2));
    }
  }
  // The links go first, as links: what they point to belongs to the usual account.
  function remove(id) {
    const from = dir(id);
    if (!from) return;
    for (const name of fs.readdirSync(from)) {
      const entry = path.join(from, name);
      if (fs.lstatSync(entry).isSymbolicLink()) fs.unlinkSync(entry);
    }
    fs.rmSync(from, { recursive: true, force: true });
  }
  return {
    remove,
    list,
    dir,
    share,
    // Claude Code keeps the login in this file of the account's folder. Only its presence is checked.
    loggedIn: (id) => id === '' || (!!dir(id) && fs.existsSync(path.join(dir(id), '.credentials.json'))),
    add() {
      const id = String(Math.max(1, ...list().map(Number)) + 1);
      fs.mkdirSync(path.join(root, id), { recursive: true });
      share(id);
      return id;
    },
  };
}

module.exports = { createAccounts };
