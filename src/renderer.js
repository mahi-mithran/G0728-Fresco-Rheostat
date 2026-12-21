import { LEVELS } from './levels.js';
import { CHARGES, sameChargeRisks } from './charges.js';
import { posOn, railMid, collisionWarnings, upcomingSpawns } from './conveyors.js';
import { speedOf, speedBand, turnScale, dialsForRail } from './rheostats.js';
import { stiffness, dryRemain, plasterPhase, canRefill } from './plaster.js';
import { vignetteAlpha, blackoutWarn, blackoutFrac } from './dread.js';
const W = 960, H = 540;
export class Renderer {
  constructor(c) { this.x = c.getContext('2d'); this.bgLevel = -1; this.bg = null; }
  ensureBg(level, th) {
    if (this.bgLevel === level && this.bg) return this.bg;
    if (typeof document === 'undefined') return null;
    const oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    const ox = oc.getContext('2d');
    const g = ox.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]);
    ox.fillStyle = g; ox.fillRect(0, 0, W, H);
    ox.strokeStyle = 'rgba(255,255,255,.05)'; ox.lineWidth = 2;
    for (let i = 0; i < 9; i++) { ox.beginPath(); ox.moveTo(W / 2, -40); ox.quadraticCurveTo(i * 120, H * 0.6, i * 120, H); ox.stroke(); }
    this.bgLevel = level; this.bg = oc; return oc;
  }
  draw(s) {
    const x = this.x, lv = LEVELS[s.level], th = lv.theme, d = s.dread, sel = s.dials[s.sel];
    x.save(); x.clearRect(0, 0, W, H);
    if (s.fx.shake > 0 && !s.reduced) x.translate((Math.random() - 0.5) * s.fx.shake * 10, (Math.random() - 0.5) * s.fx.shake * 10);
    const bg = this.ensureBg(s.level, th);
    if (bg) x.drawImage(bg, 0, 0);
    else {
      const g0 = x.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, th.bg[0]); g0.addColorStop(1, th.bg[1]); x.fillStyle = g0; x.fillRect(-20, -20, W + 40, H + 40);
      x.strokeStyle = 'rgba(255,255,255,.05)'; x.lineWidth = 2;
      for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(W / 2, -40); x.quadraticCurveTo(i * 120, H * 0.6, i * 120, H); x.stroke(); }
    }
    let g;
    const lx = s.fx.selX ?? sel.x, ly = s.fx.selY ?? sel.y;
    for (let i = 0; i < 5; i++) this.face(120 + i * 180, 62, d.faces, lx);
    const R = lv.lantern * d.flick; g = x.createRadialGradient(lx, ly, R * 0.2, lx, ly, R);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + vignetteAlpha(s.health, d.v, s.reduced).toFixed(2) + ')'); x.fillStyle = g; x.fillRect(-20, -20, W + 40, H + 40);
    if (!s.reduced) {
      x.save(); x.fillStyle = th.glow;
      for (let i = 0; i < 18; i++) {
        const mx = (i * 57 + s.t * (6 + (i % 5) * 2)) % W;
        const my = (i * 83 + Math.sin(s.t * 0.5 + i) * 18 + H) % H;
        x.globalAlpha = 0.08 + 0.08 * Math.sin(s.t * 1.3 + i * 1.7);
        x.beginPath(); x.arc(mx, my, 1.4 + (i % 3) * 0.6, 0, 6.28); x.fill();
      }
      x.restore();
    }
    const lit = d.black > 0 ? 0.05 : 1; x.globalAlpha = lit;
    for (const r of Object.values(s.net)) {
      const active = sel.rails.includes(r.id), sp = speedOf(s.dials, r.id), cnt = dialsForRail(s.dials, r.id).length;
      if (active) {
        x.lineWidth = 20; x.strokeStyle = th.glow; x.globalAlpha = lit * 0.22;
        x.beginPath(); x.moveTo(r.x1, r.y1); x.lineTo(r.x2, r.y2); x.stroke();
        x.globalAlpha = lit;
      }
      x.lineWidth = 12; x.strokeStyle = active ? '#3c2e1d' : '#2a2118'; x.beginPath(); x.moveTo(r.x1, r.y1); x.lineTo(r.x2, r.y2); x.stroke();
      x.lineWidth = active ? 4 : 3; x.strokeStyle = active ? '#fff1c2' : th.glow; x.globalAlpha = lit * (active ? 0.92 : 0.65); x.setLineDash([10, 10]); x.lineDashOffset = s.reduced ? 0 : -s.t * sp / 4;
      x.beginPath(); x.moveTo(r.x1, r.y1); x.lineTo(r.x2, r.y2); x.stroke(); x.setLineDash([]);
      const mid = railMid(r);
      if (sp > 2) {
        const stepPx = 110, shift = s.reduced ? 0 : (s.t * sp * 0.45) % stepPx;
        x.strokeStyle = active ? '#fff1c2' : th.glow; x.lineWidth = 2; x.globalAlpha = lit * 0.65;
        for (let p = 45 + shift; p < r.len - 26; p += stepPx) {
          const pt = posOn(r, p);
          x.save(); x.translate(pt.x, pt.y); x.rotate(mid.ang);
          x.beginPath(); x.moveTo(-4, -5); x.lineTo(4, 0); x.lineTo(-4, 5); x.stroke();
          x.restore();
        }
      }
      const bx = r.id === 't' ? r.x2 - 58 : r.x1 + 32, by = r.y1 - 18;
      const lbl = Math.round(sp) + 'px' + (cnt > 1 ? ' ×' + cnt : '');
      x.globalAlpha = lit * 0.88; x.fillStyle = 'rgba(14,9,4,.82)'; x.fillRect(bx - 27, by - 9, 54, 15);
      x.strokeStyle = cnt > 1 ? '#ffd166' : 'rgba(255,255,255,.22)'; x.lineWidth = 1; x.strokeRect(bx - 27, by - 9, 54, 15);
      x.fillStyle = sp <= 2 ? '#9fa6b2' : active ? '#fff5cc' : '#e8d9a8'; x.font = 'bold 9px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(lbl, bx, by - 1); x.textBaseline = 'alphabetic'; x.globalAlpha = lit;
    }
    if (d.black <= 0) {
      x.save(); x.strokeStyle = '#ffe9a8'; x.globalAlpha = 0.26; x.lineWidth = 1.5; x.setLineDash([4, 5]);
      for (const rid of sel.rails) {
        const r = s.net[rid]; if (!r) continue;
        x.beginPath(); x.moveTo(sel.x, sel.y); x.lineTo((r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2); x.stroke();
      }
      x.setLineDash([]); x.restore();
    }
    x.strokeStyle = th.glow; x.lineWidth = 4; x.beginPath(); x.arc(900, 270, 22, 0, 6.28); x.stroke();
    if (s.total > 0 && s.delivered > 0) {
      x.strokeStyle = '#ffe9a8'; x.lineWidth = 3;
      x.beginPath(); x.arc(900, 270, 28, -Math.PI / 2, -Math.PI / 2 + (s.delivered / s.total) * 6.28); x.stroke();
    }
    if (s.fx.rings) for (const rg of s.fx.rings) {
      x.save(); x.globalAlpha = lit * Math.max(0, rg.l / rg.maxL); x.strokeStyle = rg.c; x.lineWidth = 2.5;
      x.beginPath(); x.arc(rg.x, rg.y, s.reduced ? rg.maxR * 0.65 : rg.r, 0, 6.28); x.stroke(); x.restore();
    }
    const seenRail = {};
    for (const up of upcomingSpawns(s, 3)) {
      if (seenRail[up.rail]) continue; seenRail[up.rail] = 1;
      const r = s.net[up.rail], c = CHARGES[up.charge]; if (!r) continue;
      const frac = 1 - up.remain / 3;
      x.save(); x.globalAlpha = lit * (0.45 + frac * 0.5);
      x.strokeStyle = c.color; x.lineWidth = 2; x.beginPath(); x.arc(r.x1 - 18, r.y1, 11, -Math.PI / 2, -Math.PI / 2 + frac * 6.28); x.stroke();
      x.fillStyle = c.color; x.beginPath(); x.arc(r.x1 - 18, r.y1, 6, 0, 6.28); x.fill();
      x.fillStyle = '#fff'; x.font = '8px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.sym, r.x1 - 18, r.y1 + 0.5);
      x.restore();
    }
    if (!s.reduced && s.fx.trails) {
      for (const tr of s.fx.trails) {
        const a = Math.max(0, tr.l / 0.36);
        x.globalAlpha = lit * a * 0.42; x.fillStyle = tr.c;
        x.beginPath(); x.arc(tr.x, tr.y, 3 + a * 4.5, 0, 6.28); x.fill();
      }
      x.globalAlpha = lit;
    }
    for (const [a, b] of sameChargeRisks(s)) {
      const pa = posOn(s.net[a.rail], a.p), pb = posOn(s.net[b.rail], b.p);
      x.save(); x.globalAlpha = lit * 0.65; x.strokeStyle = '#9fd2ff'; x.lineWidth = 2; x.setLineDash([5, 5]);
      x.beginPath(); x.moveTo(pa.x, pa.y); x.lineTo(pb.x, pb.y); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#c4e2ff'; x.font = 'bold 10px monospace'; x.textAlign = 'center';
      x.fillText('⚡ SAME', (pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - 12); x.restore();
    }
    if (s.fx.arcs) for (const ac of s.fx.arcs) {
      const alpha = Math.max(0, ac.l / 0.45), segs = 6;
      x.save(); x.globalAlpha = lit * alpha; x.strokeStyle = '#d9f0ff'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(ac.x1, ac.y1);
      for (let i = 1; i < segs; i++) {
        const t = i / segs, j = s.reduced ? 0 : Math.sin(s.t * 40 + i * 2.7) * 9;
        x.lineTo(ac.x1 + (ac.x2 - ac.x1) * t + j, ac.y1 + (ac.y2 - ac.y1) * t - j * 0.6);
      }
      x.lineTo(ac.x2, ac.y2); x.stroke(); x.restore();
    }
    for (const w of collisionWarnings(s)) {
      const pa = posOn(s.net[w.a.rail], w.a.p), pb = posOn(s.net[w.b.rail], w.b.p);
      const pulse = s.reduced ? 0.8 : 0.45 + 0.45 * Math.abs(Math.sin(s.t * (6 + w.urgency * 8)));
      x.save(); x.globalAlpha = lit * pulse * (0.4 + w.urgency * 0.6);
      x.strokeStyle = w.urgency > 0.6 ? '#ff6b6b' : '#ffb347'; x.lineWidth = 2.5;
      x.beginPath(); x.moveTo(pa.x, pa.y); x.lineTo(pb.x, pb.y); x.stroke();
      for (const q of [pa, pb]) { x.beginPath(); x.arc(q.x, q.y, 15 + w.urgency * 4, 0, 6.28); x.stroke(); }
      x.fillStyle = w.urgency > 0.6 ? '#ff9f9f' : '#ffd166'; x.font = 'bold 10px monospace'; x.textAlign = 'center';
      x.fillText('!', (pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - 14);
      x.restore();
    }
    for (const n of s.nodes) { const p = posOn(s.net[n.rail], n.p), c = CHARGES[n.charge]; x.fillStyle = c.color; x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, 10, 0, 6.28); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.sym, p.x, p.y + 1); }
    x.globalAlpha = d.black > 0 ? 0.18 : 1;
    if (d.black <= 0) {
      const pulse = s.reduced ? 0 : Math.sin(s.t * 4) * 2;
      x.save(); x.strokeStyle = 'rgba(255,244,200,.72)'; x.lineWidth = 2;
      x.beginPath(); x.arc(lx, ly, 49 + pulse, 0, 6.28); x.stroke(); x.restore();
    }
    s.dials.forEach((dl, i) => this.dial(dl, i === s.sel, canRefill(s, dl))); x.globalAlpha = 1;
    for (const p of s.fx.p) { x.globalAlpha = Math.max(0, p.l); x.fillStyle = p.c; x.fillRect(p.x, p.y, 3, 3); } x.globalAlpha = 1;
    x.font = 'bold 15px Georgia,serif'; x.textAlign = 'center';
    for (const f of s.fx.f) { x.globalAlpha = Math.min(1, f.l); x.fillStyle = f.color; x.fillText(f.text, f.x, f.y); } x.globalAlpha = 1;
    const bw = blackoutWarn(d, lv, s.reduced);
    if (bw > 0) {
      x.save(); x.fillStyle = 'rgba(20,10,5,.78)'; x.fillRect(W / 2 - 96, 14, 192, 22);
      x.strokeStyle = th.glow; x.lineWidth = 1; x.strokeRect(W / 2 - 96, 14, 192, 22);
      x.fillStyle = '#ffd9b3'; x.font = 'bold 11px Georgia,serif'; x.textAlign = 'center';
      x.fillText('Lantern dims in ' + Math.ceil(bw) + 's', W / 2, 29); x.restore();
    }
    if (d.black > 0) {
      x.fillStyle = 'rgba(0,0,0,.88)'; x.fillRect(-20, -20, W + 40, H + 40);
      x.save();
      for (let i = 0; i < s.dials.length; i++) {
        const dl = s.dials[i], isSel = i === s.sel;
        x.strokeStyle = isSel ? 'rgba(255,205,130,.55)' : 'rgba(180,150,110,.22)';
        x.lineWidth = isSel ? 2.5 : 1.5;
        x.beginPath(); x.arc(dl.x, dl.y, 34, 0, 6.28); x.stroke();
        if (isSel) {
          x.fillStyle = 'rgba(255,210,145,.55)'; x.font = 'bold 11px monospace'; x.textAlign = 'center';
          x.fillText(dl.id, dl.x, dl.y + 4);
        }
      }
      const bf = blackoutFrac(d, lv);
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(W / 2 - 110, 476, 220, 5);
      x.fillStyle = '#9a8a6a'; x.fillRect(W / 2 - 110, 476, 220 * bf, 5);
      x.font = 'bold 14px Georgia,serif'; x.textAlign = 'center'; x.fillText('Dark. Work from memory (' + Math.ceil(d.black) + 's)', W / 2, 497);
      x.restore();
    }
    if (d.wt > 0) {
      const wa = Math.min(1, d.wt);
      x.save(); x.font = 'italic 16px Georgia,serif'; x.textAlign = 'center';
      const tw = Math.min(W - 40, x.measureText(d.whisper).width + 26);
      x.globalAlpha = wa * 0.72; x.fillStyle = '#0d0703'; x.fillRect(W / 2 - tw / 2, 502, tw, 26);
      x.strokeStyle = th.glow; x.globalAlpha = wa * 0.35; x.lineWidth = 1; x.strokeRect(W / 2 - tw / 2, 502, tw, 26);
      x.globalAlpha = wa; x.fillStyle = 'rgba(245,232,200,1)'; x.fillText(d.whisper, W / 2, 520);
      x.restore();
    }
    x.restore();
  }
  face(cx, cy, turn, tx) {
    const x = this.x; x.globalAlpha = 0.18 + turn * 0.35; x.fillStyle = '#cdb68e'; x.beginPath(); x.ellipse(cx, cy, 32, 44, 0, 0, 6.28); x.fill();
    x.fillStyle = '#120a06'; for (const e of [-11, 11]) { x.beginPath(); x.ellipse(cx + e, cy - 6, 6, 4, 0, 0, 6.28); x.fill(); }
    x.fillStyle = '#e8dcc0'; for (const e of [-11, 11]) { x.beginPath(); x.arc(cx + e + Math.max(-3, Math.min(3, (tx - cx) / 120)) * turn, cy - 6, 1.5 + turn * 1.5, 0, 6.28); x.fill(); } x.globalAlpha = 1;
  }
  dial(d, sel, refillReady = false) {
    const x = this.x, st = stiffness(d), r = 34, a = Math.round(216 - st * 60), b = Math.round(190 - st * 30);
    const g = x.createRadialGradient(d.x, d.y, 4, d.x, d.y, r + 10);
    g.addColorStop(0, 'rgb(' + a + ',' + b + ',' + Math.round(150 + st * 20) + ')'); g.addColorStop(1, 'rgb(' + (a - 70) + ',' + (b - 70) + ',' + (110 + Math.round(st * 20)) + ')');
    x.fillStyle = g; x.beginPath(); x.arc(d.x, d.y, r + 10, 0, 6.28); x.fill();
    if (d.touched && !d.locked) {
      const rem = 1 - st;
      x.strokeStyle = st > 0.75 ? '#d06f5a' : st > 0.45 ? '#e0b168' : '#e8d9a8';
      x.lineWidth = 3.5; x.beginPath();
      x.arc(d.x, d.y, r + 7, -Math.PI / 2, -Math.PI / 2 + rem * 6.28); x.stroke();
    }
    if (st >= 0.3) {
      const cracks = d.locked ? 6 : st >= 0.8 ? 5 : st >= 0.55 ? 3 : 2;
      x.save(); x.strokeStyle = 'rgba(42,32,22,.68)'; x.lineWidth = 1.4;
      for (let i = 0; i < cracks; i++) {
        const ca = (i * 1.15 + 0.4), cr0 = r + 1, cr1 = r + 4 + st * 6;
        x.beginPath(); x.moveTo(d.x + Math.cos(ca) * cr0, d.y + Math.sin(ca) * cr0);
        x.lineTo(d.x + Math.cos(ca + 0.12) * ((cr0 + cr1) / 2), d.y + Math.sin(ca + 0.12) * ((cr0 + cr1) / 2));
        x.lineTo(d.x + Math.cos(ca - 0.06) * cr1, d.y + Math.sin(ca - 0.06) * cr1); x.stroke();
      }
      x.restore();
    }
    x.strokeStyle = d.locked ? '#777' : '#c9983a'; x.lineWidth = 6; x.beginPath(); x.arc(d.x, d.y, r, 0, 6.28); x.stroke();
    if (sel) {
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.5; x.setLineDash([6, 4]); x.beginPath(); x.arc(d.x, d.y, r + 14, 0, 6.28); x.stroke(); x.setLineDash([]);
      x.fillStyle = 'rgba(20,12,5,.82)'; x.fillRect(d.x - 36, d.y - r - 30, 72, 16);
      x.strokeStyle = '#ffe28a'; x.lineWidth = 1; x.strokeRect(d.x - 36, d.y - r - 30, 72, 16);
      x.fillStyle = '#ffe9a8'; x.font = 'bold 10px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(d.rails.join(','), d.x, d.y - r - 22);
      x.textBaseline = 'alphabetic';
    }
    const dv = d.displayValue ?? d.value, startA = -225 * Math.PI / 180, spanA = 270 * Math.PI / 180;
    const ang = startA + dv * spanA, band = speedBand(d.value), bandCol = d.locked ? '#888' : band === 'HOLD' ? '#9fa6b2' : band === 'SLOW' ? '#7fc8ff' : band === 'STEADY' ? '#ffd166' : '#ff8066';
    for (let i = 0; i <= 10; i++) {
      const ta = startA + (i / 10) * spanA, inner = i % 5 === 0 ? r - 8 : r - 5;
      x.strokeStyle = i / 10 <= dv + 0.001 ? bandCol : 'rgba(255,255,255,.18)';
      x.lineWidth = i % 5 === 0 ? 2 : 1;
      x.beginPath(); x.moveTo(d.x + Math.cos(ta) * inner, d.y + Math.sin(ta) * inner); x.lineTo(d.x + Math.cos(ta) * (r + 1), d.y + Math.sin(ta) * (r + 1)); x.stroke();
    }
    if (!d.locked && dv > 0.005) {
      x.strokeStyle = bandCol; x.lineWidth = 3; x.globalAlpha = 0.85;
      x.beginPath(); x.arc(d.x, d.y, r, startA, ang); x.stroke(); x.globalAlpha = 1;
    }
    x.strokeStyle = '#2b1d0c'; x.lineWidth = 4; x.beginPath(); x.moveTo(d.x, d.y); x.lineTo(d.x + Math.cos(ang) * (r - 6), d.y + Math.sin(ang) * (r - 6)); x.stroke();
    const scale = turnScale(d), phase = plasterPhase(d), remS = dryRemain(d);
    const sub = d.locked ? 'LOCKED' : Math.round(d.value * 100) + '% ' + band + (phase !== 'FRESH' && remS < 15 ? ' · ' + Math.ceil(remS) + 's' : '');
    const labelText = d.id + ' ' + sub;
    x.font = 'bold 12px Georgia,serif'; x.textAlign = 'center';
    const lw = x.measureText(labelText).width + 10;
    x.fillStyle = 'rgba(10,6,3,.72)'; x.fillRect(d.x - lw / 2, d.y + r + 11, lw, 16);
    x.fillStyle = d.locked ? '#d9d9d9' : '#f3e5c0'; x.fillText(labelText, d.x, d.y + r + 24);
    if (sel && refillReady) {
      x.fillStyle = '#f2e8cc'; x.font = 'bold 10px monospace'; x.textAlign = 'center';
      x.fillText('SPACE: REFILL', d.x, d.y + r + 42);
    }
    if (!d.locked && scale < 0.99) {
      const bw = 44; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(d.x - bw / 2, d.y + r + 29, bw, 4);
      x.fillStyle = scale < 0.5 ? '#ff8066' : '#e0b878'; x.fillRect(d.x - bw / 2, d.y + r + 29, bw * scale, 4);
    }
  }
}
