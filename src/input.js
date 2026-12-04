// Reports actions only: handler(name, arg). Listeners are attached once by the constructor.
export class Input {
  constructor(canvas, root, handler, getScene) {
    const K = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
    addEventListener('keydown', e => {
      const sc = getScene();
      if (e.key === 'Escape') return handler('pause');
      if (sc !== 'playing') return;
      if (e.key in K) { e.preventDefault(); handler('adjust', { dir: K[e.key], fine: e.shiftKey }); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); handler('select', -1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); handler('select', 1); }
      else if (e.key === 'Tab') { e.preventDefault(); handler('select', e.shiftKey ? -1 : 1); }
      else if (e.key === ' ') { e.preventDefault(); handler('refill'); }
      else if (e.key === 'r' || e.key === 'R') handler('reset');
    });
    const T = { 'select-prev': ['select', -1], 'select-next': ['select', 1], slower: ['adjust', { dir: -1, fine: false }], faster: ['adjust', { dir: 1, fine: false }] };
    root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const t = T[b.dataset.act]; if (t) handler(t[0], t[1]); else handler(b.dataset.act); });
    const pt = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * 960 / r.width, y: (e.clientY - r.top) * 540 / r.height }; };
    let drag = null;
    canvas.addEventListener('pointerdown', e => { const p = pt(e); drag = { y: p.y }; handler('pick', p); });
    addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('pointermove', e => { if (!drag) return; const p = pt(e); while (drag.y - p.y > 10) { handler('adjust', { dir: 1, fine: false }); drag.y -= 10; } while (p.y - drag.y > 10) { handler('adjust', { dir: -1, fine: false }); drag.y += 10; } });
    canvas.addEventListener('wheel', e => { e.preventDefault(); handler('adjust', { dir: e.deltaY < 0 ? 1 : -1, fine: e.shiftKey }); }, { passive: false });
  }
}
