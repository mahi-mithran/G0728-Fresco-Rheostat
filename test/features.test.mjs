import { Game, createState, loadLevel, step } from '../src/game.js';
import { LEVELS } from '../src/levels.js';
import { AudioEngine } from '../src/audio.js';
import { dreadTier, vignetteAlpha, blackoutWarn, blackoutFrac } from '../src/dread.js';
import { defaultStats, recordChapelClear, recordRunEnd } from '../src/storage.js';
import { adjust, smoothDials, speedBand, turnScale, dialsForRail, speedOf } from '../src/rheostats.js';
import { railMid, collisionWarnings, upcomingSpawns } from '../src/conveyors.js';
import { sameChargeRisks } from '../src/charges.js';
import { dryRemain, plasterPhase, canRefill } from '../src/plaster.js';

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// Feature 01: Rheostat dial needle smoothing
{
  const s = createState();
  loadLevel(s, 0);
  const d = s.dials[0];
  ok(d.displayValue === 0.5, 'F01: dial starts with displayValue matching value');
  adjust(d, 1); adjust(d, 1); adjust(d, 1); adjust(d, 1);
  ok(d.value > 0.5 && d.displayValue === 0.5, 'F01: adjust changes logical value before smoothing tick');
  smoothDials(s.dials, 0.05, false);
  ok(d.displayValue > 0.5 && d.displayValue < d.value, 'F01: smoothDials eases displayValue partway toward target');
  for (let i = 0; i < 40; i++) smoothDials(s.dials, 0.05, false);
  ok(d.displayValue === d.value, 'F01: displayValue settles cleanly onto target value');
  adjust(d, -1); adjust(d, -1);
  smoothDials(s.dials, 0.01, true);
  ok(d.displayValue === d.value, 'F01: reduced-effects instant mode snaps displayValue immediately');
  step(s, 0.05);
  ok(typeof d.displayValue === 'number', 'F01: step updates dial displayValue safely');
}

// Feature 02: Dial stiffness & speed-band feedback
{
  ok(speedBand(0) === 'HOLD' && speedBand(0.2) === 'SLOW' && speedBand(0.5) === 'STEADY' && speedBand(0.9) === 'FAST', 'F02: speedBand classifies dial speeds cleanly');
  ok(turnScale({ dryT: 0, dry: 40 }) === 1, 'F02: fresh plaster dial has full turn scale');
  ok(turnScale({ dryT: 20, dry: 40 }) === 1, 'F02: half-dried plaster still turns at full scale');
  const stiff = turnScale({ dryT: 36, dry: 40 });
  ok(stiff < 0.5 && stiff > 0.25, 'F02: nearly set plaster reduces turn scale accurately');
}

// Feature 03: Selected dial rail highlighting helper
{
  const s = createState();
  loadLevel(s, 3); // Crossing Chapel has shared rail f1
  ok(dialsForRail(s.dials, 'f1').length === 2, 'F03: shared rail f1 in L4 resolves both controlling dials');
  ok(dialsForRail(s.dials, 'f3').length === 1 && dialsForRail(s.dials, 'f3')[0].id === 'D3', 'F03: single rail f3 resolves D3');
  ok(dialsForRail(s.dials, 'missing').length === 0, 'F03: unknown rail returns empty list');
}

// Feature 04: Smooth dial selection reticle & lantern pan
{
  const s = createState();
  loadLevel(s, 1); // 3 dials
  ok(s.fx.selX === s.dials[0].x && s.fx.selY === s.dials[0].y, 'F04: lantern anchor initializes on first dial');
  s.sel = 2; step(s, 0.05);
  ok(s.fx.selX > s.dials[0].x && s.fx.selX < s.dials[2].x, 'F04: lantern anchor pans smoothly toward newly selected dial');
  s.reduced = true; step(s, 0.05);
  ok(s.fx.selX === s.dials[2].x && s.fx.selY === s.dials[2].y, 'F04: reduced effects snaps lantern anchor instantly');
}

// Feature 05: Conveyor live speed indicators
{
  const s = createState(); loadLevel(s, 3);
  const tMid = railMid(s.net.t);
  ok(tMid.x === 710 && tMid.y === 270 && tMid.ang === 0, 'F05: railMid computes trunk rail center and angle');
  const f1Mid = railMid(s.net.f1);
  ok(Math.abs(f1Mid.x - 290) < 0.1 && f1Mid.ang !== 0, 'F05: railMid computes angled feeder midpoint');
  ok(speedOf(s.dials, 'f1') === 60 && dialsForRail(s.dials, 'f1').length === 2, 'F05: shared rail speed product matches live badge math');
}

// Feature 06: Node movement trails
{
  const s = createState(); loadLevel(s, 0); s.scene = 'playing'; s.pending = [];
  s.nodes = [{ id: 1, rail: 'f0', charge: 0, p: 40 }];
  step(s, 0.05);
  ok(s.fx.trails.length === 1, 'F06: moving node emits a fading trail dot');
  for (let i = 0; i < 12; i++) step(s, 0.05);
  ok(s.fx.trails.length > 0 && s.fx.trails.length <= 180, 'F06: trails fade and stay bounded');
  s.reduced = true; step(s, 0.05);
  ok(s.fx.trails.length === 0, 'F06: reduced effects clears and suppresses node trails');
  s.reduced = false; s.dials[0].value = 0; step(s, 0.05);
  ok(s.fx.trails.length === 0, 'F06: stopped rail emits no movement trail');
}

// Feature 07: Collision proximity warning indicators
{
  const s = createState(); loadLevel(s, 0);
  s.nodes = [{ id: 1, rail: 'f0', charge: 0, p: 100 }, { id: 2, rail: 'f0', charge: 1, p: 136 }, { id: 3, rail: 'f1', charge: 0, p: 105 }];
  const ws = collisionWarnings(s, 72);
  ok(ws.length === 1 && ws[0].dist === 36 && Math.abs(ws[0].urgency - 0.5) < 0.01, 'F07: detects same-rail nodes within warning range with urgency');
  s.nodes[1].p = 250;
  ok(collisionWarnings(s, 72).length === 0, 'F07: distant or separate-rail nodes emit no warning');
}

// Feature 08: Same-charge arc warning lightning
{
  const s = createState(); loadLevel(s, 0); s.scene = 'playing'; s.pending = [];
  s.nodes = [{ id: 1, rail: 'f0', charge: 1, p: 80 }, { id: 2, rail: 'f0', charge: 1, p: 240 }, { id: 3, rail: 'f1', charge: 1, p: 100 }];
  ok(sameChargeRisks(s).length === 1, 'F08: sameChargeRisks detects same-charge pair without mutating cooldowns');
  ok(Object.keys(s.cd).length === 0, 'F08: sameChargeRisks is side-effect free');
  step(s, 0.05);
  ok(s.fx.arcs.length === 1 && s.fx.arcs[0].l > 0, 'F08: arc hit spawns lightning bolt visual');
  for (let i = 0; i < 12; i++) step(s, 0.05);
  ok(s.fx.arcs.length === 0, 'F08: arc bolt fades out cleanly');
}

// Feature 09: Incoming node spawn & delivery feedback
{
  const s = createState(); loadLevel(s, 0); s.scene = 'playing';
  const ups = upcomingSpawns(s, 3);
  ok(ups.length === 1 && ups[0].rail === 'f0' && ups[0].remain === 1, 'F09: upcomingSpawns lists nodes arriving within 3s');
  s.pending = []; s.nodes = [{ id: 1, rail: 't', charge: 0, p: 375 }];
  step(s, 0.05);
  ok(s.fx.rings.length === 1 && s.fx.rings[0].c === '#ffe28a', 'F09: node delivery emits golden oculus ripple ring');
  for (let i = 0; i < 16; i++) step(s, 0.05);
  ok(s.fx.rings.length === 0, 'F09: delivery ripple ring decays cleanly');
}

// Feature 10: Plaster drying & hardening visual animation
{
  const fresh = { touched: false, locked: false, dryT: 0, dry: 40 };
  const drying = { touched: true, locked: false, dryT: 10, dry: 40 };
  const stiff = { touched: true, locked: false, dryT: 30, dry: 40 };
  const locked = { touched: true, locked: true, dryT: 40, dry: 40 };
  ok(plasterPhase(fresh) === 'FRESH' && dryRemain(fresh) === 40, 'F10: untouched dial reports FRESH phase');
  ok(plasterPhase(drying) === 'DRYING' && dryRemain(drying) === 30, 'F10: drying dial reports DRYING phase and remaining time');
  ok(plasterPhase(stiff) === 'STIFF' && dryRemain(stiff) === 10, 'F10: half-set dial reports STIFF phase');
  ok(plasterPhase(locked) === 'LOCKED' && dryRemain(locked) === 0, 'F10: locked dial reports LOCKED phase and 0s remaining');
  const s = createState(); loadLevel(s, 3); s.scene = 'playing'; s.pending = [];
  s.dials[0].touched = true; s.dials[0].dryT = s.dials[0].dry - 0.01;
  step(s, 0.05);
  ok(s.dials[0].locked && s.fx.rings.some(rg => rg.c === '#c9c2b2'), 'F10: locking a dial spawns lime-dust ring');
}

// Feature 11: Plaster refill availability & feedback indicators
{
  const g = new Game({ scene() {}, hud() {} }, { draw() {} });
  g.start(); loadLevel(g.s, 3); g.s.scene = 'playing'; // 1 refill supply
  ok(!canRefill(g.s), 'F11: fresh untouched dial cannot be refilled');
  g.act('refill');
  ok(g.s.fx.f.some(f => f.text === 'STILL FRESH'), 'F11: refilling fresh dial shows STILL FRESH feedback');
  g.s.dials[0].touched = true; g.s.dials[0].dryT = 15;
  ok(canRefill(g.s), 'F11: drying dial with supply reports canRefill true');
  g.act('refill');
  ok(g.s.supply === 0 && g.s.fx.rings.some(rg => rg.c === '#f2e8cc'), 'F11: refill spawns fresh plaster wash ring');
  g.act('refill');
  ok(g.s.fx.f.some(f => f.text === 'NO PLASTER'), 'F11: refilling with empty supply shows NO PLASTER feedback');
}

// Feature 12: Chapel objective hints metadata
{
  ok(LEVELS.length === 6 && LEVELS.every(lv => typeof lv.hint === 'string' && lv.hint.length > 8), 'F12: all 6 chapels define objective hint text');
}

// Feature 13: Level completion bonus breakdown & celebration
{
  const s = createState(); loadLevel(s, 0); s.scene = 'playing'; s.pending = [];
  s.delivered = s.total - 1; s.nodes = [{ id: 1, rail: 't', charge: 0, p: 375 }]; s.timeLeft = 20; s.health = 90; s.clean = true;
  step(s, 0.05);
  ok(s.scene === 'levelDone' && s.bonusBreak && s.bonusBreak.time + s.bonusBreak.clean + s.bonusBreak.nerve === s.bonus, 'F13: bonus breakdown sums exactly to total bonus');
  ok(s.bonusBreak.clean === 200 && s.fx.rings.some(rg => rg.maxR === 120), 'F13: clean completion grants clean bonus and celebration ring');
}

// Feature 14: Failure summary stats tracking
{
  const s = createState(); loadLevel(s, 0); s.scene = 'playing'; s.pending = [];
  s.nodes = [{ id: 1, rail: 'f0', charge: 0, p: 100 }, { id: 2, rail: 'f0', charge: 0, p: 105 }];
  step(s, 0.05);
  ok(s.hits >= 1 && s.arcsCount >= 1 && s.peakDread > 0, 'F14: failure diagnostics track hits, arcs, and peak dread');
}

// Feature 15: Pause freezes extended visual FX too
{
  const g = new Game({ scene() {}, hud() {} }, { draw() {} });
  g.start(); g.s.pending = []; g.s.nodes = [{ id: 1, rail: 'f0', charge: 0, p: 40 }];
  g.tick(0.05);
  g.s.fx.rings.push({ x: 900, y: 270, r: 20, maxR: 60, c: '#ffe28a', l: 0.5, maxL: 0.5 });
  g.act('pause');
  const fxSnap = JSON.stringify([g.s.fx.trails, g.s.fx.rings, g.s.fx.selX]);
  for (let i = 0; i < 20; i++) g.tick(0.05);
  ok(g.s.scene === 'paused' && JSON.stringify([g.s.fx.trails, g.s.fx.rings, g.s.fx.selX]) === fxSnap, 'F15: pause freezes trails, rings, and lantern pan');
}

// Feature 16: Reset level confirmation toast & state restoration
{
  const g = new Game({ scene() {}, hud() {} }, { draw() {} });
  g.start(); g.s.score = 250; loadLevel(g.s, 1); g.s.scene = 'playing'; g.s.score = 500;
  g.resetLevel();
  ok(g.s.score === 250 && g.s.nodes.length === 0 && g.s.fx.f.some(f => f.text === 'CHAPEL RESET'), 'F16: resetLevel restores score and shows CHAPEL RESET float');
}

// Feature 17: Procedural Web Audio SFX engine
{
  const ae = new AudioEngine();
  const m0 = ae.muted;
  ae.toggleMute();
  ok(ae.muted === !m0, 'F17: AudioEngine toggles mute flag cleanly');
  ae.toggleMute();
  ae.play('tick'); ae.play('deliver'); ae.play('arc');
  const s = createState(); loadLevel(s, 0); s.scene = 'playing'; s.pending = [];
  s.delivered = s.total - 1; s.nodes = [{ id: 1, rail: 't', charge: 0, p: 375 }];
  step(s, 0.05);
  ok(s.sfx.includes('deliver') && s.sfx.includes('clear'), 'F17: gameplay queues deliver and clear SFX events');
}

// Feature 18: Optional atmospheric dread drone
{
  const ae = new AudioEngine();
  const a0 = ae.ambienceOn;
  ae.toggleAmbience();
  ok(ae.ambienceOn === !a0, 'F18: ambience toggle switches cleanly');
  ae.updateAmbience(0.6, true, true);
  ae.updateAmbience(0, false, false);
  ae.toggleAmbience();
  ok(ae.ambienceOn === a0, 'F18: updateAmbience runs safely without AudioContext');
}

// Feature 19: Improved horror ambience helpers
{
  ok(dreadTier(0.1) === 'CALM' && dreadTier(0.4) === 'UNEASY' && dreadTier(0.7) === 'WATCHED' && dreadTier(0.9) === 'DREAD', 'F19: dreadTier classifies horror tension levels');
  ok(vignetteAlpha(20, 0.9, false) > vignetteAlpha(100, 0, false), 'F19: vignette tightens as dread rises and nerve falls');
  ok(vignetteAlpha(10, 1, true) === 0.68, 'F19: reduced effects holds vignette steady');
}

// Feature 20: Blackout warning & countdown helpers
{
  const lv = { blackout: 4 };
  ok(blackoutWarn({ black: 0, nextBlack: 3.2 }, lv, false) === 3.2, 'F20: blackoutWarn triggers within 4s of blackout');
  ok(blackoutWarn({ black: 0, nextBlack: 3.2 }, lv, true) === 0, 'F20: reduced effects disables blackout warning');
  ok(blackoutFrac({ black: 2 }, lv) === 0.5 && blackoutFrac({ black: 0 }, lv) === 0, 'F20: blackoutFrac returns remaining darkness ratio');
}

// Feature 21: Direct dial selection bounds safety
{
  const g = new Game({ scene() {}, hud() {} }, { draw() {} });
  g.start(); loadLevel(g.s, 1); g.s.scene = 'playing'; // 3 dials
  g.act('select', 102);
  ok(g.s.sel === 2, 'F21: direct key selects dial D3 (index 2)');
  g.act('select', 104);
  ok(g.s.sel === 2, 'F21: out-of-range direct dial key is safely ignored');
  g.act('select', 1);
  ok(g.s.sel === 0, 'F21: relative select still wraps cleanly');
}

// Feature 22: Touch readout & refill button availability edge states
{
  const s = createState(); loadLevel(s, 0);
  ok(!canRefill(s, s.dials[0]), 'F22: refill button disabled when level has zero supply');
  loadLevel(s, 3); s.dials[0].locked = true;
  ok(canRefill(s, s.dials[0]), 'F22: refill button enabled when selected dial is locked and supply > 0');
}

// Feature 24: Persistent score & chapel stats logic
{
  const st = defaultStats();
  const c1 = recordChapelClear(st, 0, 18.4, true, 3);
  ok(c1.newBest && c1.bestTime === 18.4 && st.chapels[0].clean === true, 'F24: first chapel clear sets best time and clean flag');
  const c2 = recordChapelClear(st, 0, 22.1, false, 3);
  ok(!c2.newBest && st.chapels[0].bestTime === 18.4 && st.chapels[0].clean === true && st.totalDelivered === 6, 'F24: slower run preserves best time, clean flag, and adds delivered count');
  const r1 = recordRunEnd(st, 1200, false);
  const r2 = recordRunEnd(st, 900, true);
  ok(r1.newRecord && !r2.newRecord && st.bestScore === 1200 && st.runs === 2 && st.wins === 1, 'F24: run end tracks high score, runs, and wins');
}

// Feature 25: Renderer background layer caching
{
  const fakeCtx = () => ({ clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, arc() {}, ellipse() {}, stroke() {}, fill() {}, fillRect() {}, strokeRect() {}, fillText() {}, setLineDash() {}, drawImage() {}, measureText: t => ({ width: t.length * 7 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) });
  const { Renderer } = await import('../src/renderer.js');
  const r = new Renderer({ getContext: fakeCtx });
  const s = createState(); loadLevel(s, 0);
  r.draw(s);
  const c0 = r.bg;
  r.draw(s);
  ok(r.bgLevel === 0 && r.bg === c0, 'F25: Renderer caches dome background layer per chapel');
  loadLevel(s, 1); r.draw(s);
  ok(r.bgLevel === 1 && (typeof document === 'undefined' || r.bg !== c0), 'F25: Renderer refreshes cached layer when chapel changes');
}

console.log(fails ? fails + ' FAILED' : 'ALL FEATURE TESTS PASSED');
process.exit(fails ? 1 : 0);
