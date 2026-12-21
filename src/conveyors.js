export const makeNet = lv => Object.fromEntries(lv.rails.map(r => [r.id, { ...r, len: Math.hypot(r.x2 - r.x1, r.y2 - r.y1) }]));
export function posOn(r, p) {
  const t = Math.min(1, Math.max(0, p / r.len));
  return { x: r.x1 + (r.x2 - r.x1) * t, y: r.y1 + (r.y2 - r.y1) * t };
}
export function railMid(r) {
  return { x: (r.x1 + r.x2) / 2, y: (r.y1 + r.y2) / 2, ang: Math.atan2(r.y2 - r.y1, r.x2 - r.x1) };
}
export function upcomingSpawns(s, windowSec = 3) {
  return s.pending
    .filter(n => n.at >= s.t && n.at - s.t <= windowSec)
    .map(n => ({ ...n, remain: n.at - s.t }));
}
export function collisionWarnings(s, range = 72) {
  const out = [], by = {};
  for (const n of s.nodes) (by[n.rail] ??= []).push(n);
  for (const l of Object.values(by)) {
    l.sort((a, b) => a.p - b.p);
    for (let i = 1; i < l.length; i++) {
      const dist = l[i].p - l[i - 1].p;
      if (dist < range) out.push({ a: l[i - 1], b: l[i], dist, urgency: Math.min(1, Math.max(0, 1 - dist / range)) });
    }
  }
  return out;
}
export function moveNodes(s, dt, speedOf) {
  const ev = [];
  s.pending = s.pending.filter(n => {
    if (n.at <= s.t) { s.nodes.push({ id: n.id, rail: n.rail, charge: n.charge, p: 0 }); return false; }
    return true;
  });
  for (const n of s.nodes) {
    n.p += speedOf(n.rail) * dt;
    let r = s.net[n.rail];
    while (n.p >= r.len) {
      if (r.next) { n.p -= r.len; n.rail = r.next; r = s.net[n.rail]; }
      else { n.done = true; ev.push({ type: 'deliver', x: r.x2, y: r.y2 }); break; }
    }
  }
  s.nodes = s.nodes.filter(n => !n.done);
  const by = {};
  for (const n of s.nodes) (by[n.rail] ??= []).push(n);
  for (const l of Object.values(by)) {
    l.sort((a, b) => a.p - b.p);
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i];
      if (b.p - a.p >= 16) continue;
      const k = 'col' + Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id);
      if ((s.cd[k] || 0) > s.t) continue;
      s.cd[k] = s.t + 1.5; a.p = Math.max(0, a.p - 30);
      const q = posOn(s.net[b.rail], b.p); ev.push({ type: 'collision', x: q.x, y: q.y });
    }
  }
  return ev;
}
