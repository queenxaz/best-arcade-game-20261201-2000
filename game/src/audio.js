// SoundEngine: every sound in NOVA SALVAGE is synthesized live with WebAudio.
// No audio files, no network. Oscillators for tones, filtered noise for explosions.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.started = false;
  }

  /** Create the AudioContext on first user gesture (browsers require it). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  /** A short oscillator blip with a pitch slide and an exponential decay. */
  tone(freqFrom, freqTo, duration, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqFrom), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  /** A burst of filtered white noise (explosions, impacts, whooshes). */
  noise(duration, filterFreq, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone(920, 240, 0.09, 'square', 0.10);
  }

  explosionBig() {
    this.noise(0.55, 900, 0.5);
    this.tone(160, 38, 0.5, 'sine', 0.45);
  }

  explosionSmall() {
    this.noise(0.28, 1400, 0.28);
    this.tone(320, 70, 0.22, 'triangle', 0.2);
  }

  /** Pickup blip: pitch climbs with the combo so streaks sound rewarding. */
  pickup(combo) {
    const base = 520 * Math.pow(1.059, Math.min(combo, 12));
    this.tone(base, base * 1.5, 0.12, 'sine', 0.16);
    this.tone(base * 2, base * 2.4, 0.09, 'sine', 0.07, 0.03);
  }

  nearMiss() {
    this.tone(1400, 1900, 0.08, 'sine', 0.08);
  }

  hit() {
    this.noise(0.4, 500, 0.5);
    this.tone(220, 40, 0.45, 'sawtooth', 0.3);
  }

  dash() {
    this.noise(0.22, 3200, 0.18);
    this.tone(300, 900, 0.18, 'sine', 0.1);
  }

  powerUp() {
    this.tone(440, 440, 0.1, 'sine', 0.16);
    this.tone(660, 660, 0.1, 'sine', 0.16, 0.09);
    this.tone(880, 880, 0.16, 'sine', 0.16, 0.18);
  }

  waveStart() {
    this.tone(392, 392, 0.12, 'triangle', 0.18);
    this.tone(523, 523, 0.12, 'triangle', 0.18, 0.11);
    this.tone(659, 659, 0.2, 'triangle', 0.18, 0.22);
  }

  gameOver() {
    this.tone(392, 392, 0.25, 'triangle', 0.2);
    this.tone(311, 311, 0.25, 'triangle', 0.2, 0.24);
    this.tone(233, 180, 0.6, 'triangle', 0.22, 0.48);
  }

  /** A slow neon pulse loop: bass root notes with a sparse pluck melody. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    // A minor-key loop: Am - F - C - G roots, plucked on top.
    const roots = [110, 87.31, 130.81, 98];
    const plucks = [440, 523.25, 659.25, 523.25, 440, 392, 523.25, 587.33];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const bar = Math.floor(this.musicStep / 4) % roots.length;
      const root = roots[bar];
      if (this.musicStep % 4 === 0) {
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = root;
        gain.gain.setValueAtTime(0.5, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.6);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t0);
        osc.stop(t0 + 1.7);
      }
      if (this.musicStep % 2 === 0) {
        const note = plucks[this.musicStep % plucks.length];
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = note;
        gain.gain.setValueAtTime(0.14, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t0);
        osc.stop(t0 + 0.55);
      }
      this.musicStep++;
    }, 300);
  }
}
