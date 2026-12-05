// Images the master talks about, read from its transcript: the terminal wraps and cuts long paths.
const fs = require('fs');
const path = require('path');

const EXT = 'png|jpe?g|gif|webp';
// Quoted paths may hold spaces; bare ones may not.
const FOUND = new RegExp('["\'\x60(<]([^"\'\x60()<>\\n]+\\.(?:' + EXT + '))["\'\x60)>]|([^\\s"\'\x60()<>|*?\\[\\]]+\\.(?:' + EXT + '))\\b', 'gi');

// What the master wrote, newest last. Tool results and the user's text are left out.
function mentions(text) {
  const out = [];
  for (const line of text.split('\n')) {
    let j;
    try { j = JSON.parse(line); } catch { continue; }
    if (j?.type !== 'assistant' || !Array.isArray(j.message?.content)) continue;
    for (const part of j.message.content) {
      if (part.type !== 'text') continue;
      for (const m of part.text.matchAll(FOUND)) out.push((m[1] || m[2]).replace(/^file:\/\/\/?/i, ''));
    }
  }
  return out;
}

// A full path, a path inside the game, or only a name found in one of the folders. Network paths are refused.
function resolve(name, folders) {
  const tries = path.isAbsolute(name) ? [name] : folders.map((f) => path.join(f, name));
  tries.push(...folders.map((f) => path.join(f, path.basename(name))));
  for (const file of tries) {
    if (/^[\\/]{2}/.test(file)) continue;
    try { if (fs.statSync(file).isFile()) return path.resolve(file); } catch { /* next */ }
  }
  return null;
}

// The latest images, newest first, each once.
function recentImages(text, folders, max = 8) {
  const files = [];
  for (const name of mentions(text).reverse()) {
    const file = resolve(name, folders);
    if (file && !files.includes(file)) files.push(file);
    if (files.length === max) break;
  }
  return files;
}

module.exports = { recentImages };
