// Pure level data. fan() builds k feeder rails that merge onto one trunk rail "t".
const fan = (k, groups, o) => {
  const ys = [...Array(k)].map((_, i) => (k === 1 ? 270 : 110 + i * (320 / (k - 1))));
  const rails = ys.map((y, i) => ({ id: 'f' + i, x1: 60, y1: y, x2: 520, y2: 270, next: 't' }));
  rails.push({ id: 't', x1: 520, y1: 270, x2: 900, y2: 270 });
  const dd = [].concat(o.dry);
  const dials = groups.map((g, i) => {
    const r = rails.find(q => q.id === g[0]), tx = g[0] === 't' ? 700 : 150 + (i % 3) * 110;
    const ty = r.y1 + (r.y2 - r.y1) * ((tx - r.x1) / (r.x2 - r.x1));
    return { id: 'D' + (i + 1), rails: g, x: tx, y: ty + 34, dry: dd[i % dd.length] };
  });
  const nodes = [...Array(o.n)].map((_, i) => ({ rail: 'f' + (i % k), charge: o.ch[i % o.ch.length], at: 1 + i * o.gap }));
  return { rails, dials, nodes, time: Math.round(o.n * o.gap + 30), hit: o.hit || 15, arc: 12, ...o.fx };
};
export const LEVELS = [
  { name: 'The Lantern Stair', hint: 'Warm-up · keep tiles spaced cleanly', theme: { bg: ['#2b1a0b', '#0a0604'], glow: '#ffb347' },
    ...fan(2, [['f0', 'f1', 't']], { n: 3, gap: 4, ch: [0, 1], dry: 400, hit: 10, fx: { lantern: 340, faces: 0, blackout: 0, refills: 0 } }) },
  { name: 'Cold Blue Vault', hint: 'Same charges arc if they share a rail', theme: { bg: ['#0c1c33', '#04080f'], glow: '#7fb2ff' },
    ...fan(3, [['f0'], ['f1', 'f2'], ['t']], { n: 8, gap: 3.2, ch: [0, 1], dry: 70, hit: 12, fx: { lantern: 300, faces: 0, blackout: 0, refills: 0 } }) },
  { name: 'Sepia Plaster', hint: 'D2 dries in 10s · eyes stir above', theme: { bg: ['#32250f', '#0d0905'], glow: '#e0b878' },
    ...fan(3, [['f0', 'f1'], ['f2'], ['t']], { n: 9, gap: 3, ch: [0, 1, 2], dry: [60, 10, 45], fx: { lantern: 240, faces: 0.4, blackout: 0, refills: 0 } }) },
  { name: 'Crossing Chapel', hint: 'Shared rails multiply · 1 refill · short blackouts', theme: { bg: ['#3a0d14', '#12040a'], glow: '#ff6b6b' },
    ...fan(4, [['f0', 'f1'], ['f1', 'f2'], ['f3'], ['t']], { n: 10, gap: 3, ch: [0, 1, 2], dry: 45, fx: { lantern: 220, faces: 0.6, blackout: 4, refills: 1 } }) },
  { name: 'Ash Grey Choir', hint: 'Fast plaster · converging arcs · long blackouts', theme: { bg: ['#24262b', '#08090b'], glow: '#c9ccd6' },
    ...fan(3, [['f0'], ['f1'], ['f2'], ['f0', 't'], ['t']], { n: 12, gap: 2.8, ch: [0, 0, 1], dry: 22, fx: { lantern: 190, faces: 0.8, blackout: 7, refills: 1 } }) },
  { name: 'Dawn Gold Oculus', hint: 'Finale · 5 dials · 2 refills · faces turn near dawn', theme: { bg: ['#4a3512', '#120c04'], glow: '#ffd76a' }, finale: true,
    ...fan(5, [['f0', 'f1'], ['f2'], ['f3', 'f4'], ['f1', 'f3', 't'], ['t']], { n: 15, gap: 2.6, ch: [0, 1, 2, 1, 0], dry: 18, fx: { lantern: 170, faces: 1, blackout: 8, refills: 2 } }) },
];
