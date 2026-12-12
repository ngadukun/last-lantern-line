// audio.js — every sound is synthesized with WebAudio: no audio files.
// A soft fog-horn pad loops under card snaps, hits, coins and stingers.
// Press M to mute.
"use strict";
const Sound = {
  ctx: null, muted: false, padNodes: null,
  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    return true;
  },
  tone(freq, dur, type, gain, slideTo, delay) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },
  noise(dur, gain, delay) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const g = this.ctx.createGain(); g.gain.value = gain || 0.1;
    const f = this.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1400;
    src.connect(f); f.connect(g); g.connect(this.ctx.destination);
    src.start(t0);
  },
  card()  { this.noise(0.09, 0.06); this.tone(620, 0.08, "triangle", 0.05, 880); },
  hit()   { this.noise(0.16, 0.16); this.tone(150, 0.18, "square", 0.08, 60); },
  bigHit(){ this.noise(0.3, 0.22); this.tone(90, 0.35, "square", 0.13, 40); },
  block() { this.tone(340, 0.14, "triangle", 0.1, 300); this.tone(510, 0.12, "sine", 0.06); },
  coin()  { this.tone(1180, 0.09, "square", 0.05); this.tone(1560, 0.16, "square", 0.05, null, 0.07); },
  heal()  { this.tone(523, 0.22, "sine", 0.08); this.tone(784, 0.3, "sine", 0.08, null, 0.12); },
  burn()  { this.noise(0.35, 0.09); this.tone(220, 0.3, "sawtooth", 0.04, 90); },
  select(){ this.tone(740, 0.06, "triangle", 0.05); },
  turn()  { this.tone(392, 0.16, "triangle", 0.08); this.tone(587, 0.2, "triangle", 0.08, null, 0.1); },
  win()   { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.42, "triangle", 0.11, null, i * 0.15)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.55, "sine", 0.11, null, i * 0.22)); },
  startPad() {
    if (this.muted || this.padNodes || !this.ensure()) return;
    const g = this.ctx.createGain(); g.gain.value = 0.028; g.connect(this.ctx.destination);
    const oscs = [110, 164.8, 220].map(f => {
      const o = this.ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
      o.connect(g); o.start(); return o;
    });
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = this.ctx.createGain(); lg.gain.value = 0.014;
    lfo.connect(lg); lg.connect(g.gain); lfo.start();
    this.padNodes = { g, oscs, lfo };
  },
  toggleMute() {
    this.muted = !this.muted;
    if (this.padNodes) this.padNodes.g.gain.value = this.muted ? 0 : 0.028;
    return this.muted;
  }
};
