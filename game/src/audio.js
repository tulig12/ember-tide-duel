// WebAudio synthesized sounds only — no audio files.
// Thump, block tick, whoosh, bell, KO boom, and a soft drum loop.

const AudioSys = {
  ctx: null,
  muted: false,
  drumStep: 0,
  nextDrum: 0,

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  // A short burst of filtered noise + a low sine thump.
  thump(big) {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(big ? 110 : 150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(big ? 0.5 : 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + 0.15);
    this.noise(t, 0.06, big ? 0.25 : 0.15, 900);
  },

  // Metallic tick for a blocked hit.
  tick() {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(2200, t);
    o.frequency.exponentialRampToValueAtTime(1400, t + 0.05);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + 0.07);
  },

  // Air whoosh for a swing or a jump.
  whoosh() {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.16, 0.1, 2400, 300);
  },

  // The round bell.
  bell() {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    for (const [freq, gain, dur] of [[880, 0.25, 0.9], [1318, 0.12, 0.6], [1760, 0.06, 0.4]]) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur);
    }
  },

  // The KO boom: deep sine drop plus noise crash.
  boom() {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 0.7);
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + 0.85);
    this.noise(t, 0.5, 0.3, 500);
  },

  // Filtered noise helper.
  noise(t, dur, vol, freq, freqEnd) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  },

  // Soft drum loop: a low kick and a brushed tick, called once per frame.
  drum(frame) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (this.nextDrum === 0) this.nextDrum = now + 0.05;
    const stepDur = 60 / 96 / 2; // 96 bpm, eighth notes
    while (this.nextDrum < now + 0.05) {
      const t = this.nextDrum;
      const step = this.drumStep % 8;
      if (step === 0 || step === 4) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(120, t);
        o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        o.connect(g).connect(this.ctx.destination);
        o.start(t);
        o.stop(t + 0.13);
      }
      if (step === 2 || step === 6) this.noise(t, 0.04, 0.05, 5000);
      this.drumStep++;
      this.nextDrum += stepDur;
    }
  },
};
