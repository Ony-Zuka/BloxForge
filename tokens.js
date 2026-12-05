// F-TOK-01: tokens used by one conversation, summed from Claude Code's own transcript file.
const fs = require('fs');
const os = require('os');
const path = require('path');

function findTranscript(session) {
  const root = path.join(os.homedir(), '.claude', 'projects');
  if (!fs.existsSync(root)) return null;
  for (const d of fs.readdirSync(root)) {
    const file = path.join(root, d, `${session}.jsonl`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

// Each assistant message can be written several times while streaming: the last usage per id wins.
function sumUsage(text) {
  const byId = new Map();
  for (const line of text.split('\n')) {
    let j;
    try { j = JSON.parse(line); } catch { continue; }
    const u = j?.message?.usage;
    if (j?.type === 'assistant' && u) byId.set(j.message.id || j.uuid, u);
  }
  const total = { input: 0, output: 0, cache: 0 };
  for (const u of byId.values()) {
    total.input += u.input_tokens || 0;
    total.output += u.output_tokens || 0;
    total.cache += (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
  }
  return total;
}

function sessionTokens(session) {
  const file = findTranscript(session);
  if (!file) return null;
  try { return sumUsage(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

module.exports = { sumUsage, sessionTokens, findTranscript };
