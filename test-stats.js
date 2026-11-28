const assert = require('assert');
const { placeId, fetchStats } = require('./stats');

assert.equal(placeId(' 189707 '), '189707');
assert.equal(placeId('https://www.roblox.com/games/189707/Natural-Disaster-Survival'), '189707');
assert.equal(placeId('roblox.com/fr/games/189707'), '189707');
assert.equal(placeId('https://www.roblox.com/share?code=abc&type=ExperienceDetails'), null);
assert.equal(placeId('https://evil.example/games/1'), null);
assert.equal(placeId('1&universeIds=2'), null);

const answer = (body) => ({ ok: true, status: 200, json: async () => body, arrayBuffer: async () => new ArrayBuffer(4) });
const asked = [];
const fake = async (url) => {
  asked.push(url);
  if (url.includes('/universe?') || url.endsWith('/universe')) return answer({ universeId: 7 });
  if (url.includes('/votes')) return answer({ data: [{ upVotes: 9, downVotes: 1 }] });
  if (url.includes('/icons')) return answer({ data: [{ imageUrl: 'https://evil.example/x.png' }] });
  return answer({ data: [{ name: 'Obby', playing: 3, visits: 100, favoritedCount: 5, maxPlayers: 12 }] });
};

(async () => {
  const got = await fetchStats('189707', fake);
  assert.deepEqual([got.name, got.playing, got.visits, got.favorites, got.up, got.icon], ['Obby', 3, 100, 5, 9, null]);
  assert(!asked.some((u) => u.includes('evil')), 'an icon from another host is never fetched');
  assert((await fetchStats('nonsense', fake)).error);
  assert.match((await fetchStats('1', async () => ({ ok: false, status: 429 }))).error, /wait/);
  console.log('OK: game links read, figures parsed, other hosts and bad input refused');
})();
