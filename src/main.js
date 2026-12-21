import { Game } from './game.js';
import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { LEVELS } from './levels.js';
const $ = id => document.getElementById(id);
const OV = ['menu', 'paused', 'levelDone', 'over', 'win'];
const REASON = { collisions: 'Too many collisions. The tiles shattered.', arcs: 'Arc overload. Like charges shared a rail.', time: 'The night ran out before the fresco was done.' };
const ui = {
  scene(s) {
    OV.forEach(n => { $(n).hidden = n !== s.scene; });
    document.body.dataset.theme = String(s.level);
    if (s.scene === 'levelDone') $('doneTxt').textContent = 'Bonus +' + s.bonus + '. Next chapel in 5 seconds.';
    if (s.scene === 'over') $('overTxt').textContent = REASON[s.reason] || 'The dome claims you.';
    if (s.scene === 'win') $('winTxt').textContent = 'Dawn reaches the oculus. Final score ' + s.score + '.';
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
  },
};
const game = new Game(ui, new Renderer($('cv')));
game.s.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; $('fx').checked = game.s.reduced;
new Input($('cv'), document.body, (n, a) => {
  if (n === 'pick') { const i = game.s.dials.findIndex(d => Math.hypot(d.x - a.x, d.y - a.y) < 48); if (i >= 0) game.act('select', 100 + i); }
  else game.act(n, a);
}, () => game.s.scene);
$('fx').addEventListener('change', () => { game.s.reduced = $('fx').checked; });
game.run();
