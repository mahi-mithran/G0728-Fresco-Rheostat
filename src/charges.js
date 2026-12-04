export const CHARGES = [{ name: 'red', color: '#e0524d', sym: '●' }, { name: 'blue', color: '#4f93ec', sym: '▲' }, { name: 'green', color: '#5cc47a', sym: '■' }];
export function arcPairs(s) {
  const out = [], by = {};
  for (const n of s.nodes) (by[n.rail] ??= []).push(n);
  for (const l of Object.values(by)) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = l[i], b = l[j];
    if (a.charge !== b.charge) continue;
    const k = 'arc' + Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id);
    if ((s.cd[k] || 0) > s.t) continue;
    s.cd[k] = s.t + 1.5; out.push([a, b]);
  }
  return out;
}
