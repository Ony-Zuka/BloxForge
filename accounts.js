// Extra Claude accounts: one CLAUDE_CONFIG_DIR each, holding its own login. '' is the user's usual one.
// BloxForge never reads or writes credentials: the user logs in inside a panel.
const fs = require('fs');
const path = require('path');

// root: where extra accounts live. shared: the usual account's conversations, linked into every extra one
// so a panel resumes where it was after a switch.
function createAccounts(root, shared) {
  const list = () => {
    try { return fs.readdirSync(root).filter((n) => /^\d+$/.test(n)).sort((a, b) => a - b); } catch { return []; }
  };
  const dir = (id) => (list().includes(id) ? path.join(root, id) : null);
  return {
    list,
    dir,
    add() {
      const id = String(Math.max(1, ...list().map(Number)) + 1);
      fs.mkdirSync(path.join(root, id), { recursive: true });
      fs.mkdirSync(shared, { recursive: true });
      fs.symlinkSync(shared, path.join(root, id, 'projects'), 'junction');
      return id;
    },
  };
}

module.exports = { createAccounts };
