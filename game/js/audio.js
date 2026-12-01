// audio.js — tiny WebAudio synth: every sound is generated, no audio files.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freqA, freqB, dur, type, vol) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqA, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* sound is decoration, never fatal */ }
  }

  noise(dur, vol) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(g);
      g.connect(this.master);
      src.start(t);
    } catch { /* ignore */ }
  }

  zap() { this.tone(880, 220, 0.09, 'square', 0.5); }
  enemyShot() { this.tone(320, 140, 0.12, 'sawtooth', 0.25); }
  boom(big) {
    this.noise(big ? 0.45 : 0.22, big ? 0.9 : 0.55);
    this.tone(big ? 160 : 220, 40, big ? 0.4 : 0.22, 'sine', 0.8);
  }
  hit() { this.tone(300, 60, 0.3, 'sawtooth', 0.7); this.noise(0.25, 0.6); }
  power() {
    this.tone(523, 523, 0.09, 'sine', 0.5);
    setTimeout(() => this.tone(659, 659, 0.09, 'sine', 0.5), 80);
    setTimeout(() => this.tone(784, 784, 0.14, 'sine', 0.5), 160);
  }
  bomb() { this.noise(0.7, 0.9); this.tone(90, 28, 0.6, 'sine', 0.9); }
  waveClear() {
    this.tone(440, 440, 0.1, 'triangle', 0.5);
    setTimeout(() => this.tone(554, 554, 0.1, 'triangle', 0.5), 100);
    setTimeout(() => this.tone(659, 659, 0.18, 'triangle', 0.5), 200);
  }
  graze() { this.tone(1400, 1800, 0.05, 'sine', 0.22); }
}
