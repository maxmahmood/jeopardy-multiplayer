// Procedural Web Audio API sound engine (zero external audio files)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, duration = 0.14, type = 'sine', gainVal = 0.14, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  clueReveal() {
    this._tone(440, 0.1, 'triangle', 0.12, 0);
    this._tone(587.33, 0.14, 'triangle', 0.12, 0.07);
  }

  buzzOpen() {
    this._tone(880, 0.12, 'sine', 0.14, 0);
  }

  buzzLock() {
    this._tone(660, 0.09, 'square', 0.1, 0);
    this._tone(990, 0.14, 'square', 0.1, 0.06);
  }

  lockoutError() {
    this._tone(165, 0.18, 'sawtooth', 0.12, 0);
  }

  correctChime() {
    this._tone(523.25, 0.12, 'triangle', 0.15, 0);
    this._tone(659.25, 0.12, 'triangle', 0.15, 0.09);
    this._tone(783.99, 0.22, 'triangle', 0.16, 0.18);
  }

  wrongBuzz() {
    this._tone(220, 0.18, 'sawtooth', 0.12, 0);
    this._tone(185, 0.24, 'sawtooth', 0.12, 0.14);
  }

  dailyDoubleFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.12, 'triangle', 0.16, i * 0.08));
  }

  podiumWin() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, i) => this._tone(n, 0.35, 'triangle', 0.14, i * 0.1));
  }
}

export const sound = new SoundEngine();
