// F-VER-01: snapshots of the game folder kept as hidden git refs (refs/bloxforge/...).
// They never touch the user's branches or index, and restoring first takes a snapshot, so no version is lost.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const git = (cwd, args, env = {}) => execFileSync('git', args, {
  cwd, env: { ...process.env, ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
}).trim();

function snapshot(cwd, label = 'snapshot') {
  git(cwd, ['rev-parse', '--git-dir']); // throws when the folder is not a git repository
  const index = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bf-index-')), 'index');
  try {
    const env = { GIT_INDEX_FILE: index };
    git(cwd, ['add', '-A'], env);
    const tree = git(cwd, ['write-tree'], env);
    const parents = [];
    try { parents.push('-p', git(cwd, ['rev-parse', '--verify', '-q', 'HEAD'])); } catch { /* no commit yet */ }
    const msg = `BloxForge: ${String(label).replace(/[\r\n]+/g, ' ').slice(0, 100)}`;
    const commit = git(cwd, ['-c', 'user.name=BloxForge', '-c', 'user.email=bloxforge@localhost', 'commit-tree', tree, ...parents, '-m', msg], env);
    git(cwd, ['update-ref', `refs/bloxforge/${Date.now()}-${commit.slice(0, 7)}`, commit]);
    return commit;
  } finally {
    fs.rmSync(path.dirname(index), { recursive: true, force: true });
  }
}

function list(cwd) {
  const out = git(cwd, ['for-each-ref', '--sort=-refname', '--count=30', '--format=%(refname)|%(objectname)|%(contents:subject)', 'refs/bloxforge/']);
  return out ? out.split('\n').map((l) => { const [ref, commit, label] = l.split('|'); return { ref, commit, label, time: Number(ref.split('/').pop().split('-')[0]) }; }) : [];
}

// Puts a version's files back. Files created since stay: nothing is deleted.
function restore(cwd, commit) {
  if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new Error('Bad version');
  snapshot(cwd, 'before restore');
  git(cwd, ['checkout', commit, '--', '.']);
}

// Files modified since the last commit, as git shows them. Not trimmed: the first column can be a space.
function changed(cwd) {
  const out = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  return out.split('\n').filter(Boolean).slice(0, 200);
}

module.exports = { snapshot, list, restore, changed };
