// audio.js -- synthesised WebAudio only. No samples, no commercial music, no
// network. Every sound is an oscillator + gain envelope built in code. If the
// browser has no AudioContext (or the user muted), every call is a safe no-op.
export const AUDIO_ENABLED = true;

export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch { this.ctx = null; }
  }

  tone(freq, durMs, type = 'sine', vol = 0.12, slideTo = null) {
    if (!AUDIO_ENABLED || this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + durMs / 1000);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + durMs / 1000);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + durMs / 1000 + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  flipper() { this.tone(320, 60, 'square', 0.06, 520); }
  bumper() { this.tone(880, 90, 'sine', 0.12, 1320); }
  ramp() { this.tone(520, 180, 'triangle', 0.1, 1040); }
  target() { this.tone(660, 70, 'square', 0.08); }
  lock() { this.tone(440, 120, 'triangle', 0.1, 880); }
  whiteout() {
    this.tone(523, 300, 'sine', 0.12, 1046);
    setTimeout(() => this.tone(784, 300, 'sine', 0.1, 1568), 120);
  }
  drain() { this.tone(220, 300, 'sawtooth', 0.08, 110); }
  save() { this.tone(660, 150, 'sine', 0.1, 990); }
}
