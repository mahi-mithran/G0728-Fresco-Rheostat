export const makeDread = () => ({ v: 0, flick: 1, black: 0, nextBlack: 18, faces: 0, whisper: '', wt: 0 });
export const dreadTier = v => (v < 0.25 ? 'CALM' : v < 0.55 ? 'UNEASY' : v < 0.8 ? 'WATCHED' : 'DREAD');
export const vignetteAlpha = (health, dreadV, reduced) => reduced ? 0.68 : Math.min(0.92, 0.72 + dreadV * 0.14 + Math.max(0, 50 - health) / 50 * 0.08);
export const blackoutWarn = (d, lv, reduced) => (!reduced && lv.blackout > 0 && d.black <= 0 && d.nextBlack <= 4 ? Math.max(0, d.nextBlack) : 0);
export const blackoutFrac = (d, lv) => (lv.blackout > 0 && d.black > 0 ? Math.min(1, d.black / lv.blackout) : 0);
export const bump = (d, a) => { d.v = Math.min(1, d.v + a); };
export const whisper = (d, text) => { d.whisper = text; d.wt = 3.2; };
export function updateDread(d, dt, lv, health, reduced, t, climax) {
  d.v = Math.max(0, d.v - 0.012 * dt);
  d.faces = climax ? 1 : Math.min(1, lv.faces * (0.3 + d.v));
  d.flick = reduced || health >= 50 ? 1 : 1 - 0.15 * Math.abs(Math.sin(t * 2)) * (1 - health / 50); // gentle, slow
  if (d.black > 0) d.black -= dt;
  else if (!reduced && lv.blackout) { d.nextBlack -= dt; if (d.nextBlack <= 0) { d.black = lv.blackout; d.nextBlack = 20; whisper(d, 'The lights die. Keep the dials where you remember them.'); } }
  if (d.wt > 0) d.wt -= dt;
}
