export const stiffness = d => Math.min(1, d.dryT / d.dry);
export const dryRemain = d => (d.locked ? 0 : Math.max(0, d.dry - d.dryT));
export const plasterPhase = d => {
  if (d.locked) return 'LOCKED';
  if (!d.touched || d.dryT <= 0) return 'FRESH';
  return stiffness(d) >= 0.5 ? 'STIFF' : 'DRYING';
};
export function dry(dials, dt) {
  const locked = [];
  for (const d of dials) if (d.touched && !d.locked) { d.dryT += dt; if (d.dryT >= d.dry) { d.locked = true; locked.push(d); } }
  return locked;
}
export const canRefill = (s, d = s.dials[s.sel]) => s.supply > 0 && !!d && (d.locked || d.dryT > 0);
export function refill(s) {
  const d = s.dials[s.sel];
  if (!canRefill(s, d)) return false;
  s.supply--; d.locked = false; d.dryT = 0; d.touched = false; return true;
}
