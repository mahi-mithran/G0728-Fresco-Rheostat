import { LEVELS } from '../src/levels.js';
import { Game, createState, loadLevel, step } from '../src/game.js';
import { adjust } from '../src/rheostats.js';
import { dry, refill, stiffness } from '../src/plaster.js';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const stub = { scene() {}, hud() {} }, mk = () => { const g = new Game(stub, { draw() {} }); g.start(); return g; };
const run = (s, secs) => { for (let t = 0; t < secs && s.scene === 'playing'; t += 0.05) step(s, 0.05); };
const VALS = [0.3, 0.5, 0.7, 0.9, 1];
function solve(i) { // brute-force scripted solution; dial values set at t=0 (before any lock)
  const n = LEVELS[i].dials.length, idx = Array(n).fill(0);
  for (;;) {
    const s = createState(); loadLevel(s, i); s.scene = 'playing';
    s.dials.forEach((d, k) => { d.value = VALS[idx[k]]; d.touched = true; });
    run(s, 200); if (s.scene === 'levelDone' || s.scene === 'win') return s.dials.map(d => d.value);
    let k = 0; while (k < n && ++idx[k] === VALS.length) idx[k++] = 0; if (k === n) return null;
  }
}
const sols = LEVELS.map((_, i) => solve(i));
sols.forEach((v, i) => ok(v, `L${i + 1} winnable with dials ${JSON.stringify(v)} (all dials set at t=0, before locking, within ${LEVELS[i].time}s)`));
// full flow through the Game scene machine
let g = mk(); const seen = [];
for (let i = 0; i < 6; i++) {
  g.s.dials.forEach((d, k) => { d.value = sols[i][k]; d.touched = true; });
  let n = 0; while (g.s.scene === 'playing' && n++ < 5000) g.tick(0.05);
  seen.push(g.s.scene);
  if (g.s.scene === 'levelDone') { let m = 0; while (g.s.scene === 'levelDone' && m++ < 200) g.tick(0.05); }
}
ok(seen.slice(0, 5).every(x => x === 'levelDone') && g.s.scene === 'win', 'headless flow L1..L6 reaches win: ' + seen.join(','));
// game over: collisions
g = mk(); let s = g.s; s.health = 8; s.nodes = [{ id: 90, rail: 'f0', charge: 0, p: 100 }, { id: 91, rail: 'f0', charge: 1, p: 95 }]; run(s, 1);
ok(s.scene === 'over' && s.reason === 'collisions', 'game over by collisions');
// game over: arcs, and arc rule itself
g = mk(); s = g.s; s.nodes = [{ id: 90, rail: 'f0', charge: 0, p: 100 }, { id: 91, rail: 'f0', charge: 0, p: 200 }]; const h0 = s.health; run(s, 0.1);
ok(s.health < h0 && s.cause === 'arcs', 'two same-charge nodes on one rail cause an arc');
s.health = 10; s.cd = {}; s.nodes = [{ id: 90, rail: 'f0', charge: 0, p: 100 }, { id: 91, rail: 'f0', charge: 0, p: 200 }]; run(s, 1);
ok(s.scene === 'over' && s.reason === 'arcs', 'game over by arcs');
// collision rule: a node catching another
g = mk(); s = g.s; s.dials.forEach(d => { d.value = 1; }); s.nodes = [{ id: 90, rail: 'f0', charge: 0, p: 200 }, { id: 91, rail: 'f0', charge: 1, p: 150 }];
s.dials[0].value = 1; s.nodes[0].p = 160; s.nodes[1].p = 150; const h1 = s.health; run(s, 0.1);
ok(s.health < h1 && s.cause === 'collisions', 'node within contact distance triggers a collision');
// timeout
g = mk(); s = g.s; s.timeLeft = 0.2; s.pending = []; run(s, 1); ok(s.scene === 'over' && s.reason === 'time', 'game over by timeout');
// plaster
g = mk(); loadLevel(g.s, 3); g.s.scene = 'playing'; s = g.s; s.pending = []; const d = s.dials[0];
ok(!d.touched && d.dryT === 0, 'untouched dial does not dry'); adjust(d, 1); const v0 = d.value;
run(s, 10); ok(d.dryT > 9 && d.touched, 'touched dial dries over time');
const early = (() => { const x = { ...d, dryT: 0 }; const a = x.value; adjust(x, 1); return x.value - a; })();
const late = (() => { const x = { ...d, dryT: d.dry * 0.9 }; const a = x.value; adjust(x, 1); return x.value - a; })();
ok(late < early && stiffness({ dryT: 40, dry: 45 }) > 0.8, 'dial stiffens as plaster dries'); run(s, 40);
ok(d.locked && !adjust(d, 1) && d.value >= 0.5, 'dial locks fully and rejects changes'); const lockedVal = d.value;
ok(refill(s) && !d.locked && s.supply === 0, 'refill unlocks once'); d.touched = true; d.dryT = d.dry; d.locked = true;
ok(!refill(s) && d.locked && d.value === lockedVal, 'second refill refused when supply is empty');
// pause freezes
g = mk(); s = g.s; adjust(s.dials[0], 1); g.tick(2); g.act('pause'); const snap = JSON.stringify([s.nodes, s.dials.map(x => x.dryT), s.dread.v, s.timeLeft, s.t]);
for (let i = 0; i < 100; i++) g.tick(0.05); ok(g.s.scene === 'paused' && JSON.stringify([s.nodes, s.dials.map(x => x.dryT), s.dread.v, s.timeLeft, s.t]) === snap, 'pause freezes conveyors, plaster, dread and timers');
g.act('pause'); ok(g.s.scene === 'playing', 'resume works');
// restart / reset / menu
g.s.score = 500; g.s.health = 30; loadLevel(g.s, 2); g.act('restart'); ok(g.s.level === 0 && g.s.score === 0 && g.s.health === 100 && g.s.scene === 'playing', 'restart resets everything');
g.s.score = 100; g.act('adjust', { dir: 1 }); g.s.levelScore = 100; g.s.score = 900; g.s.health = 40; g.act('reset'); ok(g.s.score === 100 && g.s.health === 100 && g.s.nodes.length === 0, 'reset level restores level start state');
g.act('menu'); ok(g.s.scene === 'menu', 'return to menu');
// dial range
s = createState(); for (let i = 0; i < 100; i++) adjust(s.dials[0], 1); const hi = s.dials[0].value; s = createState(); for (let i = 0; i < 100; i++) adjust(s.dials[0], -1);
ok(hi <= 1 && s.dials[0].value >= 0, 'dial values stay within 0..1');
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
