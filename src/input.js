// Reports actions only: handler(name, arg). Listeners are attached once by the constructor.
export class Input {
  constructor(canvas, root, handler, getScene) {
    const K = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
    addEventListener('keydown', e => {
      const sc = getScene(), k = e.key;
      if (k === 'Escape' || k === 'p' || k === 'P') return handler('pause');
      if (k === 'm' || k === 'M') return handler('mute');
      if (k === 'h' || k === 'H') return handler('toggleHelp');
      if (k === 'Enter' || (sc === 'levelDone' && k === ' ')) {
        if (sc === 'levelDone') { e.preventDefault(); return handler('continue'); }
        if (sc === 'over' && k === 'Enter') { e.preventDefault(); return handler('reset'); }
        if (sc === 'menu' && k === 'Enter') { e.preventDefault(); return handler('start'); }
      }
      if (sc !== 'playing') return;
      if (k >= '1' && k <= '9') { e.preventDefault(); handler('select', 100 + (Number(k) - 1)); }
      else if (k in K) { e.preventDefault(); handler('adjust', { dir: K[k], fine: e.shiftKey }); }
      else if (k === 'ArrowUp') { e.preventDefault(); handler('select', -1); }
      else if (k === 'ArrowDown') { e.preventDefault(); handler('select', 1); }
      else if (k === 'Tab') { e.preventDefault(); handler('select', e.shiftKey ? -1 : 1); }
      else if (k === ' ') { e.preventDefault(); handler('refill'); }
      else if (k === 'r' || k === 'R') handler('reset');
    });
    const T = { 'select-prev': ['select', -1], 'select-next': ['select', 1], slower: ['adjust', { dir: -1, fine: false }], faster: ['adjust', { dir: 1, fine: false }] };
    root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const t = T[b.dataset.act]; if (t) handler(t[0], t[1]); else handler(b.dataset.act); });
    let holdTimer = null, holdRepeat = null;
    const stopHold = () => { clearTimeout(holdTimer); clearInterval(holdRepeat); holdTimer = null; holdRepeat = null; };
    root.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-act="slower"],[data-act="faster"]');
      if (!b || b.disabled) return;
      stopHold();
      const act = T[b.dataset.act];
      holdTimer = setTimeout(() => { holdRepeat = setInterval(() => { if (getScene() === 'playing') handler(act[0], act[1]); }, 110); }, 280);
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(ev, stopHold);
    const pt = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * 960 / r.width, y: (e.clientY - r.top) * 540 / r.height }; };
    let drag = null;
    canvas.addEventListener('pointerdown', e => { const p = pt(e); drag = { y: p.y }; handler('pick', p); });
    addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('pointermove', e => { if (!drag) return; const p = pt(e); while (drag.y - p.y > 10) { handler('adjust', { dir: 1, fine: false }); drag.y -= 10; } while (p.y - drag.y > 10) { handler('adjust', { dir: -1, fine: false }); drag.y += 10; } });
    canvas.addEventListener('wheel', e => { e.preventDefault(); handler('adjust', { dir: e.deltaY < 0 ? 1 : -1, fine: e.shiftKey }); }, { passive: false });
  }
}
