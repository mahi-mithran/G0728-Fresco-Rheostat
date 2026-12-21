import { Game } from './game.js';
import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { LEVELS } from './levels.js';
import { AudioEngine } from './audio.js';
import { canRefill } from './plaster.js';
import { loadStats, recordChapelClear, recordRunEnd } from './storage.js';
const $ = id => document.getElementById(id);
const OV = ['menu', 'paused', 'levelDone', 'over', 'win'];
const REASON = { collisions: 'Too many collisions. The tiles shattered.', arcs: 'Arc overload. Like charges shared a rail.', time: 'The night ran out before the fresco was done.' };
const TIP = {
  collisions: 'Tip: stagger feeder speeds before tiles meet at the trunk junction.',
  arcs: 'Tip: hold one feeder back with Shift + Left so matching symbols never share a rail.',
  time: 'Tip: raise the trunk dial slightly once tiles clear the merge.',
};
const stats = loadStats();
let lastSr = '';
const announce = msg => { const el = $('sr'); if (!el || !msg || msg === lastSr) return; lastSr = msg; el.textContent = msg; };
const renderMenuStats = () => {
  const el = $('menuStats'); if (!el) return;
  if (!stats.runs && !stats.bestScore && !stats.totalDelivered) { el.textContent = ''; return; }
  el.textContent = 'Best score: ' + stats.bestScore + ' · Wins: ' + stats.wins + '/' + stats.runs + ' · Tiles delivered: ' + stats.totalDelivered;
};
const ui = {
  scene(s) {
    OV.forEach(n => { $(n).hidden = n !== s.scene; });
    document.body.dataset.theme = String(s.level);
    if (s.scene === 'playing') announce('Chapel ' + (s.level + 1) + ': ' + LEVELS[s.level].name);
    else if (s.scene === 'paused') announce('Game paused');
    else if (s.scene === 'levelDone') announce('Chapel ' + (s.level + 1) + ' cleared. Bonus ' + s.bonus);
    else if (s.scene === 'over') announce('Run over. ' + (REASON[s.reason] || ''));
    else if (s.scene === 'win') announce('Victory. Final score ' + s.score);
    if (s.scene === 'menu') renderMenuStats();
    if (s.scene === 'paused') {
      $('pauseStats').innerHTML = '<span>Chapel</span><b>' + (s.level + 1) + ' · ' + LEVELS[s.level].name + '</b>'
        + '<span>Score</span><b>' + s.score + '</b>'
        + '<span>Nerve</span><b>' + Math.round(s.health) + '</b>'
        + '<span>Time left</span><b>' + Math.ceil(s.timeLeft) + 's</b>'
        + '<span>Delivered</span><b>' + s.delivered + ' / ' + s.total + '</b>'
        + '<span>Plaster left</span><b>' + s.supply + '</b>';
      $('fxPause').checked = s.reduced;
    }
    if (s.scene === 'levelDone') {
      const b = s.bonusBreak || { time: 0, clean: 0, nerve: 0 };
      const ch = recordChapelClear(stats, s.level, s.t, s.clean, s.delivered);
      $('doneTxt').textContent = LEVELS[s.level].name + ' cleared. Bonus +' + s.bonus + ' (score ' + s.score + ').' + (ch.newBest ? ' New best time: ' + ch.bestTime + 's!' : ' Best: ' + ch.bestTime + 's');
      $('doneBreak').innerHTML = '<span>Time bonus</span><b>+' + b.time + '</b><span>Clean run bonus</span><b>+' + b.clean + '</b><span>Nerve bonus</span><b>+' + b.nerve + '</b>';
    }
    if (s.scene === 'over') {
      recordRunEnd(stats, s.score, false);
      $('overTxt').textContent = REASON[s.reason] || 'The dome claims you.';
      $('overStats').innerHTML = '<span>Chapel</span><b>' + (s.level + 1) + ' · ' + LEVELS[s.level].name + '</b>'
        + '<span>Delivered</span><b>' + s.delivered + ' / ' + s.total + '</b>'
        + '<span>Elapsed</span><b>' + Math.round(s.t) + 's</b>'
        + '<span>Collisions / Arcs</span><b>' + (s.hits || 0) + ' / ' + (s.arcsCount || 0) + '</b>'
        + '<span>Peak dread</span><b>' + Math.round((s.peakDread || 0) * 100) + '%</b>';
      $('overTip').textContent = TIP[s.reason] || 'Tip: watch incoming spawn pips at the rail entrances.';
    }
    if (s.scene === 'win') {
      recordChapelClear(stats, s.level, s.t, s.clean, s.delivered);
      const rec = recordRunEnd(stats, s.score, true);
      $('winTxt').textContent = 'Dawn reaches the oculus. Final score ' + s.score + (rec.newRecord ? ' (New best!)' : '.');
      $('winStats').innerHTML = '<span>Best score</span><b>' + rec.bestScore + '</b><span>Runs won</span><b>' + stats.wins + ' / ' + stats.runs + '</b><span>Total delivered</span><b>' + stats.totalDelivered + '</b>';
    }
    $('winBox').classList.toggle('glow', s.scene === 'win' && !s.reduced);
    const b = document.querySelector('#' + s.scene + ' button'); (b || $('cv')).focus();
  },
  hud(s) {
    $('hLevel').textContent = (s.level + 1) + ' / ' + LEVELS.length; $('hScore').textContent = s.score; $('hHealth').textContent = Math.round(s.health);
    $('hTime').textContent = Math.ceil(s.timeLeft); $('hNodes').textContent = s.delivered + ' / ' + s.total + ' nodes'; $('hSupply').textContent = s.supply; $('hDread').value = s.dread.v;
    $('lvName').textContent = LEVELS[s.level].name;
    const rem = Math.max(0, s.total - s.delivered);
    $('objText').textContent = rem ? 'Goal: ' + rem + ' tile' + (rem === 1 ? '' : 's') + ' left' : 'Chapel complete';
    $('objHint').textContent = LEVELS[s.level].hint || '';
    const cb = $('cleanBadge'); cb.textContent = s.clean ? 'Clean run' : 'Hit taken'; cb.classList.toggle('dim', !s.clean);
    const sd = s.dials[s.sel];
    if (sd && $('touchDial')) $('touchDial').textContent = sd.id + (sd.locked ? ' LOCKED' : ' ' + Math.round(sd.value * 100) + '%');
    if ($('refillB')) $('refillB').disabled = !canRefill(s, sd);
    if (s.scene === 'levelDone') $('doneBar').style.width = Math.max(0, Math.min(100, (s.doneT / 5) * 100)) + '%';
    if (s.sfx && s.sfx.length) { while (s.sfx.length) audio.play(s.sfx.shift()); }
    audio.updateAmbience(s.dread.v, s.dread.black > 0, s.scene === 'playing');
  },
};
const audio = new AudioEngine();
const syncMuteBtn = () => {
  const b = $('muteBtn'); if (b) b.textContent = audio.muted ? 'Sound: Off' : 'Sound: On';
  const a = $('ambBtn'); if (a) a.textContent = audio.ambienceOn ? 'Ambience: On' : 'Ambience: Off';
};
syncMuteBtn();
const game = new Game(ui, new Renderer($('cv')));
const rmq = matchMedia('(prefers-reduced-motion: reduce)');
game.s.reduced = rmq.matches; $('fx').checked = game.s.reduced;
rmq.addEventListener?.('change', e => syncFx(e.matches));
document.addEventListener('visibilitychange', () => { if (document.hidden && game.s.scene === 'playing') { game.act('pause'); announce('Paused while tab hidden'); } });
let toastTimer = null, armedBtn = null, armTimer = null;
const showToast = msg => {
  const el = $('toast'); if (!el) return;
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 1600);
};
const disarm = () => {
  if (!armedBtn) return;
  armedBtn.textContent = armedBtn.dataset.origLabel; armedBtn.classList.remove('armed');
  armedBtn = null; clearTimeout(armTimer);
};
new Input($('cv'), document.body, (n, a) => {
  if (n === 'mute') { audio.toggleMute(); syncMuteBtn(); return; }
  if (n === 'ambience') { audio.toggleAmbience(); syncMuteBtn(); return; }
  if (n === 'toggleHelp') { const kh = $('keyHint'); if (kh) kh.hidden = !kh.hidden; return; }
  if (n === 'pick') { audio.unlock(); const i = game.s.dials.findIndex(d => Math.hypot(d.x - a.x, d.y - a.y) < 48); if (i >= 0) game.act('select', 100 + i); return; }
  audio.unlock();
  if (n === 'restart' && game.s.scene === 'over' && game.s.level > 0) {
    const btn = document.querySelector('#over [data-act="restart"]');
    if (btn && armedBtn !== btn) {
      btn.dataset.origLabel = btn.dataset.origLabel || btn.textContent;
      btn.textContent = 'Confirm restart?'; btn.classList.add('armed'); armedBtn = btn;
      clearTimeout(armTimer); armTimer = setTimeout(disarm, 3000);
      showToast('Click again to restart from Chapel 1');
      return;
    }
    disarm();
  }
  if (n === 'reset' && (game.s.scene === 'playing' || game.s.scene === 'paused' || game.s.scene === 'over')) {
    disarm(); showToast('Chapel ' + (game.s.level + 1) + ' reset');
  }
  game.act(n, a);
}, () => game.s.scene);
const syncFx = val => { game.s.reduced = val; $('fx').checked = val; if ($('fxPause')) $('fxPause').checked = val; };
$('fx').addEventListener('change', () => syncFx($('fx').checked));
$('fxPause').addEventListener('change', () => syncFx($('fxPause').checked));
game.run();
