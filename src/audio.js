const STORE_KEY = 'fresco_rheostat_mute', AMB_KEY = 'fresco_rheostat_ambience';
const safeGet = (k = STORE_KEY) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const safeSet = (v, k = STORE_KEY) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch {} };

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = safeGet(STORE_KEY);
    this.ambienceOn = safeGet(AMB_KEY);
    this.drone = null;
  }
  unlock() {
    if (this.muted || this.ctx) return;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try { this.ctx = new AC(); if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
    catch { this.ctx = null; }
  }
  toggleMute() {
    this.muted = !this.muted;
    safeSet(this.muted, STORE_KEY);
    if (this.muted && this.drone) this.drone.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    if (!this.muted) this.unlock();
    return this.muted;
  }
  toggleAmbience() {
    this.ambienceOn = !this.ambienceOn;
    safeSet(this.ambienceOn, AMB_KEY);
    if (this.ambienceOn && !this.muted) this.unlock();
    if (!this.ambienceOn && this.drone && this.ctx) this.drone.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
    return this.ambienceOn;
  }
  updateAmbience(dread = 0, blackout = false, active = false) {
    if (!this.ambienceOn || this.muted || !active || !this.ctx || this.ctx.state !== 'running') {
      if (this.drone && this.ctx) this.drone.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      return;
    }
    if (!this.drone) {
      const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
      o1.type = 'sine'; o1.frequency.value = 55;
      o2.type = 'triangle'; o2.frequency.value = 82.4;
      filter.type = 'lowpass'; filter.frequency.value = 180;
      gain.gain.value = 0.0001;
      o1.connect(filter); o2.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      o1.start(); o2.start();
      this.drone = { o1, o2, filter, gain };
    }
    const level = Math.min(0.045, 0.012 + dread * 0.025 + (blackout ? 0.012 : 0));
    const cutoff = 140 + dread * 220 + (blackout ? 60 : 0);
    this.drone.gain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.25);
    this.drone.filter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.25);
  }
  tone(freq, dur, type = 'sine', gain = 0.08, endFreq = null, delay = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }
  play(name) {
    if (this.muted) return;
    this.unlock();
    if (name === 'tick') this.tone(420, 0.05, 'triangle', 0.05, 510);
    else if (name === 'select') this.tone(300, 0.04, 'sine', 0.04, 360);
    else if (name === 'locked') this.tone(150, 0.16, 'square', 0.05, 72);
    else if (name === 'refill') { this.tone(340, 0.12, 'sine', 0.06, 520); this.tone(520, 0.14, 'sine', 0.05, 660, 0.06); }
    else if (name === 'deliver') { this.tone(523, 0.16, 'triangle', 0.07, 523); this.tone(659, 0.22, 'sine', 0.06, 659, 0.07); }
    else if (name === 'collision') { this.tone(140, 0.18, 'sawtooth', 0.08, 55); }
    else if (name === 'arc') { this.tone(860, 0.14, 'sawtooth', 0.06, 220); this.tone(640, 0.1, 'square', 0.04, 180, 0.04); }
    else if (name === 'clear') { this.tone(392, 0.22, 'triangle', 0.07); this.tone(494, 0.24, 'triangle', 0.07, null, 0.1); this.tone(587, 0.34, 'sine', 0.08, null, 0.2); }
    else if (name === 'fail') { this.tone(240, 0.28, 'sawtooth', 0.06, 120); this.tone(175, 0.38, 'triangle', 0.07, 92, 0.16); }
  }
}
