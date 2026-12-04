export const stiffness = d => Math.min(1, d.dryT / d.dry);
export function dry(dials, dt) {
  const locked = [];
  for (const d of dials) if (d.touched && !d.locked) { d.dryT += dt; if (d.dryT >= d.dry) { d.locked = true; locked.push(d); } }
  return locked;
}
export function refill(s) {
  const d = s.dials[s.sel];
  if (s.supply <= 0 || (!d.locked && d.dryT <= 0)) return false;
  s.supply--; d.locked = false; d.dryT = 0; d.touched = false; return true;
}
