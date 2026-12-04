export const makeDread = () => ({ v: 0, flick: 1, black: 0, nextBlack: 18, faces: 0, whisper: '', wt: 0 });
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
