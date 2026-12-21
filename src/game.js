import { LEVELS } from './levels.js';
import { makeDials, adjust, speedOf, smoothDials } from './rheostats.js';
import { makeNet, moveNodes, posOn } from './conveyors.js';
import { CHARGES, arcPairs } from './charges.js';
import { dry, refill } from './plaster.js';
import { makeDread, bump, whisper, updateDread } from './dread.js';

const WHISPERS = ['Something shifts above you.', 'The painted eyes follow your lantern.', 'Plaster creaks under the scaffold.', 'Do not let them touch.'];
export function loadLevel(s, i) {
  const lv = LEVELS[i];
  Object.assign(s, { level: i, health: 100, t: 0, timeLeft: lv.time, delivered: 0, total: lv.nodes.length, dials: makeDials(lv), sel: 0, supply: lv.refills || 0,
    nodes: [], pending: lv.nodes.map((n, k) => ({ ...n, id: k })), net: makeNet(lv), dread: makeDread(), cd: {}, clean: true, cause: '', reason: '',
    levelScore: s.score, fx: { p: [], f: [], trails: [], arcs: [], rings: [], shake: 0, selX: 0, selY: 0 }, sfx: [], doneT: 0, bonus: 0, peakDread: 0, hits: 0, arcsCount: 0 });
  s.fx.selX = s.dials[0].x; s.fx.selY = s.dials[0].y;
  whisper(s.dread, i === 0 ? 'Turn the brass dial before the plaster sets.' : WHISPERS[i % 4]);
}
export function createState() { const s = { scene: 'menu', score: 0, reduced: false }; loadLevel(s, 0); return s; }
const burst = (s, x, y, c, n = 12) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 90; s.fx.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.7, c }); } };
const float = (s, x, y, text, color) => s.fx.f.push({ x, y, text, color, l: 1.6 });
function hurt(s, amt, cause, x, y, label) {
  s.health -= amt; s.cause = cause; s.clean = false; bump(s.dread, cause === 'arcs' ? 0.18 : 0.14);
  if (cause === 'arcs') s.arcsCount = (s.arcsCount || 0) + 1; else s.hits = (s.hits || 0) + 1;
  s.sfx?.push(cause === 'arcs' ? 'arc' : 'collision');
  s.fx.shake = 0.6; burst(s, x, y, cause === 'arcs' ? '#9fd2ff' : '#ffb347'); float(s, x, y - 16, label, '#ff8a80');
  whisper(s.dread, cause === 'arcs' ? 'Like charges shriek on the same rail.' : 'Tiles grind together. It hears you.');
}
export function step(s, dt) {
  const lv = LEVELS[s.level];
  s.t += dt; s.timeLeft -= dt;
  for (const d of dry(s.dials, dt)) {
    whisper(s.dread, 'The plaster sets. ' + d.id + ' will not move.');
    float(s, d.x, d.y - 48, 'LOCKED', '#ddd');
    burst(s, d.x, d.y, '#c9c2b2', 14);
    s.fx.rings.push({ x: d.x, y: d.y, r: 24, maxR: 58, c: '#c9c2b2', l: 0.55, maxL: 0.55 });
    s.sfx?.push('locked');
  }
  smoothDials(s.dials, dt, s.reduced);
  const sd = s.dials[s.sel], sk = s.reduced ? 1 : Math.min(1, dt * 12);
  s.fx.selX += (sd.x - s.fx.selX) * sk; s.fx.selY += (sd.y - s.fx.selY) * sk;
  for (const e of moveNodes(s, dt, r => speedOf(s.dials, r))) {
    if (e.type === 'deliver') { s.delivered++; s.score += 100; burst(s, e.x, e.y, '#ffe28a'); s.fx.rings.push({ x: e.x, y: e.y, r: 16, maxR: 62, c: '#ffe28a', l: 0.7, maxL: 0.7 }); float(s, e.x, e.y - 20, '+100', '#ffe28a'); s.sfx?.push('deliver'); }
    else hurt(s, lv.hit, 'collisions', e.x, e.y, 'COLLISION');
  }
  for (const [a, b] of arcPairs(s)) {
    const q = posOn(s.net[a.rail], a.p), q2 = posOn(s.net[b.rail], b.p);
    s.fx.arcs.push({ x1: q.x, y1: q.y, x2: q2.x, y2: q2.y, l: 0.45 });
    hurt(s, lv.arc, 'arcs', q.x, q.y, 'ARC');
  }
  updateDread(s.dread, dt, lv, s.health, s.reduced, s.t, lv.finale && s.total - s.delivered <= 4);
  if (s.dread.v > (s.peakDread || 0)) s.peakDread = s.dread.v;
  if (!s.reduced) {
    for (const n of s.nodes) {
      if (speedOf(s.dials, n.rail) <= 10) continue;
      const q = posOn(s.net[n.rail], n.p);
      s.fx.trails.push({ x: q.x, y: q.y, c: CHARGES[n.charge].color, l: 0.36 });
    }
    if (s.fx.trails.length > 180) s.fx.trails.splice(0, s.fx.trails.length - 180);
  } else if (s.fx.trails.length) s.fx.trails.length = 0;
  for (const rg of s.fx.rings) { rg.l -= dt; rg.r = 16 + (rg.maxR - 16) * (1 - rg.l / rg.maxL); }
  s.fx.rings = s.fx.rings.filter(rg => rg.l > 0);
  for (const ac of s.fx.arcs) ac.l -= dt;
  s.fx.arcs = s.fx.arcs.filter(ac => ac.l > 0);
  for (const tr of s.fx.trails) tr.l -= dt;
  s.fx.trails = s.fx.trails.filter(tr => tr.l > 0);
  for (const p of s.fx.p) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }
  s.fx.p = s.fx.p.filter(p => p.l > 0);
  for (const f of s.fx.f) { f.y -= 20 * dt; f.l -= dt; }
  s.fx.f = s.fx.f.filter(f => f.l > 0); s.fx.shake = Math.max(0, s.fx.shake - dt * 2);
  if (s.health <= 0) { s.health = 0; s.scene = 'over'; s.reason = s.cause; s.sfx?.push('fail'); }
  else if (s.delivered >= s.total) {
    s.bonusBreak = { time: Math.round(s.timeLeft * 5), clean: s.clean ? 200 : 0, nerve: Math.round(s.health * 2) };
    s.bonus = s.bonusBreak.time + s.bonusBreak.clean + s.bonusBreak.nerve;
    s.score += s.bonus; s.scene = s.level >= LEVELS.length - 1 ? 'win' : 'levelDone'; s.doneT = 5;
    burst(s, 900, 270, '#ffe9a8', 24);
    s.fx.rings.push({ x: 900, y: 270, r: 22, maxR: 120, c: '#ffe9a8', l: 0.9, maxL: 0.9 });
    s.sfx?.push('clear');
  } else if (s.timeLeft <= 0) { s.timeLeft = 0; s.scene = 'over'; s.reason = 'time'; s.sfx?.push('fail'); }
}
export class Game {
  constructor(ui, renderer) { this.ui = ui; this.rd = renderer; this.s = createState(); this.shown = null; this.last = 0; this.running = false; }
  run() { // the only requestAnimationFrame loop; run() is idempotent
    if (this.running) return; this.running = true;
    const f = ts => { const dt = Math.min(0.05, (ts - this.last) / 1000 || 0); this.last = ts; this.tick(dt); this.rd.draw(this.s); this.ui.hud(this.s); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  tick(dt) {
    const s = this.s;
    if (s.scene === 'playing') step(s, dt);
    else if (s.scene === 'levelDone') { s.doneT -= dt; if (s.doneT <= 0) this.next(); }
    if (s.scene !== this.shown) { this.shown = s.scene; this.ui.scene(s); }
  }
  start() { const r = this.s.reduced; this.s = createState(); this.s.reduced = r; this.s.scene = 'playing'; }
  next() { const s = this.s; if (s.level + 1 >= LEVELS.length) s.scene = 'win'; else { loadLevel(s, s.level + 1); s.scene = 'playing'; } }
  resetLevel() {
    const s = this.s, sc = s.levelScore; s.score = sc; loadLevel(s, s.level); s.scene = 'playing';
    float(s, 480, 200, 'CHAPEL RESET', '#ffe9a8');
  }
  act(name, arg) {
    const s = this.s, play = s.scene === 'playing';
    if (name === 'start' || name === 'restart') this.start();
    else if (name === 'continue') this.next();
    else if (name === 'menu') s.scene = 'menu';
    else if (name === 'toggleFx') s.reduced = !s.reduced;
    else if (name === 'pause') { if (play) s.scene = 'paused'; else if (s.scene === 'paused') s.scene = 'playing'; }
    else if (name === 'reset' && (play || s.scene === 'paused' || s.scene === 'over')) this.resetLevel();
    else if (play && name === 'select') {
      if (arg >= 100) { const idx = arg - 100; if (idx < 0 || idx >= s.dials.length) return; s.sel = idx; }
      else s.sel = (s.sel + arg + s.dials.length) % s.dials.length;
      s.sfx?.push('select');
    }
    else if (play && name === 'adjust') { if (adjust(s.dials[s.sel], arg.dir, arg.fine)) s.sfx?.push('tick'); else { const d = s.dials[s.sel]; float(s, d.x, d.y - 48, 'LOCKED', '#ddd'); s.sfx?.push('locked'); } }
    else if (play && name === 'refill') {
      const d = s.dials[s.sel];
      if (refill(s)) {
        float(s, d.x, d.y - 48, 'FRESH PLASTER', '#e8d9a8');
        burst(s, d.x, d.y, '#f2e8cc', 10);
        s.fx.rings.push({ x: d.x, y: d.y, r: 18, maxR: 56, c: '#f2e8cc', l: 0.5, maxL: 0.5 });
        s.sfx?.push('refill');
      } else float(s, d.x, d.y - 48, s.supply <= 0 ? 'NO PLASTER' : 'STILL FRESH', s.supply <= 0 ? '#ff9f9f' : '#c9c2b2');
    }
  }
}
