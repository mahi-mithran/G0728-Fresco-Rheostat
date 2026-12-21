const KEY = 'fresco_rheostat_stats_v1';
export const defaultStats = () => ({ bestScore: 0, runs: 0, wins: 0, totalDelivered: 0, chapels: {} });

export function loadStats() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultStats();
    const p = JSON.parse(raw);
    return {
      bestScore: Number(p.bestScore) || 0,
      runs: Number(p.runs) || 0,
      wins: Number(p.wins) || 0,
      totalDelivered: Number(p.totalDelivered) || 0,
      chapels: p.chapels && typeof p.chapels === 'object' ? p.chapels : {},
    };
  } catch { return defaultStats(); }
}

export function saveStats(st) {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
}

export function recordChapelClear(st, level, elapsedSec, clean, delivered) {
  const prev = st.chapels[level] || { bestTime: null, clean: false, cleared: 0 };
  const t = Math.max(0, Math.round(elapsedSec * 10) / 10);
  const newBest = prev.bestTime === null || t < prev.bestTime;
  st.chapels[level] = {
    bestTime: newBest ? t : prev.bestTime,
    clean: prev.clean || !!clean,
    cleared: (prev.cleared || 0) + 1,
  };
  st.totalDelivered = (st.totalDelivered || 0) + Math.max(0, delivered || 0);
  saveStats(st);
  return { newBest, bestTime: st.chapels[level].bestTime };
}

export function recordRunEnd(st, score, won) {
  st.runs = (st.runs || 0) + 1;
  if (won) st.wins = (st.wins || 0) + 1;
  const newRecord = score > (st.bestScore || 0);
  if (newRecord) st.bestScore = score;
  saveStats(st);
  return { newRecord, bestScore: st.bestScore };
}
