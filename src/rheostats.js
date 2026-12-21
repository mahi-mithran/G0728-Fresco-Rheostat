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
export function adjust(d, dir, fine) {
  if (d.locked) return false;
  const st = d.dryT / d.dry, k = 1 - 0.7 * Math.max(0, (st - 0.5) / 0.5); // stiffer as plaster dries
  d.value = Math.round(clamp(d.value + dir * (fine ? FINE : STEP) * k) * 1000) / 1000;
  d.touched = true;
  return true;
}
export const speedOf = (dials, rail) => dials.filter(d => d.rails.includes(rail)).reduce((a, d) => a * d.value, 1) * BASE;
