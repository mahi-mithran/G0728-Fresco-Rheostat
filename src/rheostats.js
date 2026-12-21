export const STEP = 0.05, FINE = 0.01, BASE = 240;
export const clamp = v => Math.min(1, Math.max(0, v));
export const makeDials = lv => lv.dials.map(d => ({ ...d, value: 0.5, displayValue: 0.5, touched: false, dryT: 0, locked: false }));
export function smoothDials(dials, dt, instant = false) {
  const k = instant ? 1 : Math.min(1, dt * 14);
  for (const d of dials) {
    const dv = d.displayValue ?? d.value;
    d.displayValue = Math.abs(d.value - dv) < 0.001 || instant ? d.value : dv + (d.value - dv) * k;
  }
}
export const turnScale = d => { const st = d.dry > 0 ? d.dryT / d.dry : 0; return 1 - 0.7 * Math.max(0, (st - 0.5) / 0.5); };
export const speedBand = v => (v <= 0.02 ? 'HOLD' : v < 0.35 ? 'SLOW' : v < 0.75 ? 'STEADY' : 'FAST');
export function adjust(d, dir, fine) {
  if (d.locked) return false;
  const k = turnScale(d); // stiffer as plaster dries
  d.value = Math.round(clamp(d.value + dir * (fine ? FINE : STEP) * k) * 1000) / 1000;
  d.touched = true;
  return true;
}
export const dialsForRail = (dials, rail) => dials.filter(d => d.rails.includes(rail));
export const speedOf = (dials, rail) => dialsForRail(dials, rail).reduce((a, d) => a * d.value, 1) * BASE;
