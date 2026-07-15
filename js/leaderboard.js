// Local leaderboard persisted in the browser via localStorage.
// No backend required -- scores are per-browser/device.

const Leaderboard = (() => {
  const KEY = 'pixelRexLeaderboard.v1';
  const MAX_ENTRIES = 10;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((entry) =>
        entry && typeof entry.name === 'string' && Number.isFinite(Number(entry.score))
      ).map((entry) => ({
        name: entry.name.replace(/[^a-z0-9 _-]/gi, '').trim().slice(0, 10).toUpperCase() || 'REX',
        score: Math.max(0, Math.floor(Number(entry.score))),
        world: Math.max(1, Math.floor(Number(entry.world) || 1)),
        date: Number(entry.date) || Date.now(),
      }));
    } catch (e) {
      return [];
    }
  }

  function save(entries) {
    try {
      localStorage.setItem(KEY, JSON.stringify(entries));
    } catch (e) {
      // storage unavailable (private mode / quota) -- fail silently
    }
  }

  function getAll() {
    return load().sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
  }

  function qualifies(score) {
    const entries = getAll();
    if (entries.length < MAX_ENTRIES) return score > 0;
    return score > entries[entries.length - 1].score;
  }

  function submit(name, score, world) {
    const entries = load();
    const safeName = (name || 'REX').replace(/[^a-z0-9 _-]/gi, '').trim().slice(0, 10).toUpperCase() || 'REX';
    entries.push({ name: safeName, score: Math.max(0, Math.floor(score)), world, date: Date.now() });
    const trimmed = entries.sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
    save(trimmed);
    return trimmed;
  }

  function clear() {
    save([]);
  }

  return { getAll, qualifies, submit, clear };
})();
