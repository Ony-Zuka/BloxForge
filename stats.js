// Public Roblox figures for one game. No key, no sign-in. Runs in the main process.
// ponytail: these web endpoints are not a promised API. If Roblox changes them, change them here.

// A game link, or the Place ID alone. null when there is no ID to read (share links have none).
function placeId(text) {
  const t = String(text).trim();
  const match = /^(\d{1,20})$/.exec(t) || /^(?:https?:\/\/)?(?:www\.)?roblox\.com\/(?:[a-z]{2}\/)?games\/(\d{1,20})(?:[/?#]|$)/i.exec(t);
  return match ? match[1] : null;
}

async function fetchStats(text, fetchFn = fetch) {
  const place = placeId(text);
  if (!place) return { error: 'Paste a roblox.com/games/... link or the Place ID. Share links do not contain it.' };
  const get = async (url) => {
    const response = await fetchFn(url, { signal: AbortSignal.timeout(15000) });
    if (response.status === 429) throw new Error('Roblox asks to wait before asking again.');
    if (!response.ok) throw new Error(`Roblox answered ${response.status}.`);
    return response;
  };
  const json = async (url) => (await get(url)).json();
  try {
    const { universeId } = await json(`https://apis.roblox.com/universes/v1/places/${place}/universe`);
    if (!Number.isSafeInteger(universeId)) return { error: 'No game found for this ID.' };
    const [games, votes, icons] = await Promise.all([
      json(`https://games.roblox.com/v1/games?universeIds=${universeId}`),
      json(`https://games.roblox.com/v1/games/votes?universeIds=${universeId}`),
      json(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=150x150&format=Png`).catch(() => null),
    ]);
    const game = games.data?.[0];
    if (!game) return { error: 'No game found for this ID.' };
    const number = (v) => (Number.isFinite(v) ? v : 0);

    // The icon travels as data, so the page itself never talks to the network.
    let icon = null;
    const url = icons?.data?.[0]?.imageUrl;
    if (typeof url === 'string' && /^https:\/\/[a-z0-9-]+\.rbxcdn\.com\//i.test(url)) {
      try {
        const bytes = Buffer.from(await (await get(url)).arrayBuffer());
        if (bytes.length < 500000) icon = `data:image/png;base64,${bytes.toString('base64')}`;
      } catch { /* the figures matter, the picture does not */ }
    }

    return {
      place,
      name: String(game.name),
      description: String(game.description ?? ''),
      playing: number(game.playing),
      visits: number(game.visits),
      favorites: number(game.favoritedCount),
      up: number(votes.data?.[0]?.upVotes),
      down: number(votes.data?.[0]?.downVotes),
      maxPlayers: number(game.maxPlayers),
      updated: String(game.updated ?? ''),
      icon,
    };
  } catch (e) {
    return { error: e.message };
  }
}

module.exports = { placeId, fetchStats };
