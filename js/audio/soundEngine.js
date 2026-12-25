/**
 * soundEngine.js
 * ------------------------------------------------------------
 * Harici MP3 dosyası gerektirmeyen, tamamen Web Audio API ile
 * sentezlenen sıcak lo-fi / ambiyans elektrik piyano motoru.
 * Gerçek zamanlı FFT (AnalyserNode) verisiyle 3D beyni ritme
 * duyarlı olarak besler.
 */

// Sıcak caz/lo-fi akor dizisi: Dm9 -> G13 -> Cmaj9 -> A7sus4 (Hz)
const CHORD_PROGRESSION = [
  [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
  [196.0, 246.94, 329.63, 349.23, 440.0],  // G13
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  [110.0, 196.0, 246.94, 293.66, 392.0]    // A9sus4
];

// Yumuşak pentatonik melodi notaları (Hz)
const MELODY_NOTES = [
  523.25, 587.33, 659.25, 783.99, 880.0, 659.25, 587.33, 523.25,
  440.0, 523.25, 659.25, 587.33, 523.25, 392.0, 440.0, 523.25
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.freqData = null;

    this.isPlaying = false;
    this.isMuted = false;
    this.stepIndex = 0;
    this.timerId = null;
    this.smoothEnergy = 0;
    this.listeners = new Set();

    // 72 BPM -> her sekizlik nota ~416 ms (rahatlatıcı, akıcı ritim)
    this.stepIntervalMs = 416;
  }

  _ensureContext() {
    if (this.ctx) return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    // Sıcak lo-fi tonu için yumuşak alçak geçiren filtre
    this.warmFilter = this.ctx.createBiquadFilter();
    this.warmFilter.type = 'lowpass';
    this.warmFilter.frequency.value = 2100;
    this.warmFilter.Q.value = 0.7;

    // Hafif mekân derinliği için yumuşak yankı (delay)
    this.delay = this.ctx.createDelay(1.0);
    this.delay.delayTime.value = 0.31;
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.24;
    this.delayWet = this.ctx.createGain();
    this.delayWet.gain.value = 0.22;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.82;
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

    // Sinyal zinciri
    this.warmFilter.connect(this.masterGain);
    this.warmFilter.connect(this.delay);
    this.delay.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delay);
    this.delay.connect(this.delayWet);
    this.delayWet.connect(this.masterGain);

    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  async start() {
    this._ensureContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (this.isPlaying) return;
    this.isPlaying = true;
    this._applyGain(this.isMuted ? 0.0001 : 0.42, 0.35);

    this._scheduleStep();
    this.timerId = window.setInterval(() => this._scheduleStep(), this.stepIntervalMs);
    this._emit();
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this._applyGain(0.0001, 0.25);
    this._emit();
  }

  togglePlay() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.start();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isPlaying) {
      this._applyGain(this.isMuted ? 0.0001 : 0.42, 0.2);
    }
    this._emit();
  }

  _applyGain(target, fadeSec) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, fadeSec * 0.35);
  }

  _scheduleStep() {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const step = this.stepIndex;

    // Her 8 adımda bir yeni sıcak elektrik piyano akoru
    if (step % 8 === 0) {
      const chordIdx = Math.floor(step / 8) % CHORD_PROGRESSION.length;
      this._playWarmChord(CHORD_PROGRESSION[chordIdx], now, 3.1);
    }

    // Yumuşak kalp atışı / lo-fi ritim vuruşu (Serebellum senkronu için)
    if (step % 4 === 0 || step % 8 === 5) {
      this._playSoftPulseKick(now, step % 4 === 0 ? 0.28 : 0.14);
    }

    // Sıcak melodi kıvılcımları (Temporal + Limbik aktivite hissi)
    if (step % 2 === 0 || step % 8 === 3) {
      const noteFreq = MELODY_NOTES[step % MELODY_NOTES.length];
      this._playFeltNote(noteFreq, now, 0.85, step % 4 === 0 ? 0.11 : 0.075);
    }

    this.stepIndex = (this.stepIndex + 1) % 32;
  }

  _playWarmChord(freqs, startTime, duration) {
    freqs.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const subOsc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      subOsc.type = 'sine';
      // Hafif organik akort kayması (mekanik olmayan canlı tını)
      osc.frequency.setValueAtTime(freq, startTime);
      subOsc.frequency.setValueAtTime(freq * 1.0018, startTime);

      const peak = i === 0 ? 0.11 : 0.068;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.08 + i * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc.connect(gain);
      subOsc.connect(gain);
      gain.connect(this.warmFilter);

      osc.start(startTime + i * 0.018);
      subOsc.start(startTime + i * 0.018);
      osc.stop(startTime + duration + 0.05);
      subOsc.stop(startTime + duration + 0.05);
    });
  }

  _playFeltNote(freq, startTime, duration, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0006, startTime + duration);

    osc.connect(gain);
    gain.connect(this.warmFilter);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  _playSoftPulseKick(startTime, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(108, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.16);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.24);

    osc.connect(gain);
    gain.connect(this.warmFilter);

    osc.start(startTime);
    osc.stop(startTime + 0.26);
  }

  /**
   * Her render karesinde çağrılır; 0..1 arası yumuşatılmış ritim/ses enerjisi döner.
   */
  getEnergy() {
    if (!this.isPlaying || !this.analyser || !this.freqData) {
      this.smoothEnergy *= 0.9;
      return this.smoothEnergy;
    }

    this.analyser.getByteFrequencyData(this.freqData);

    // Bas ve orta frekansların ağırlıklı ortalaması (ritim + melodi tepkisi)
    let sum = 0;
    const count = 24;
    for (let i = 0; i < count; i++) {
      sum += this.freqData[i];
    }
    const raw = Math.min(1, (sum / (count * 255)) * 2.35);

    // Sessize alınmış olsa bile çalma modu açıksa hafif görsel nabız korunsun
    const effective = this.isMuted
      ? 0.2 + 0.18 * Math.sin(performance.now() * 0.0045)
      : raw;

    this.smoothEnergy += (effective - this.smoothEnergy) * 0.18;
    return this.smoothEnergy;
  }

  getSpectrumBars(barCount = 16) {
    const bars = new Array(barCount).fill(0.08);
    if (!this.isPlaying) return bars;

    if (this.isMuted || !this.analyser || !this.freqData) {
      const t = performance.now() * 0.004;
      return bars.map((_, i) => 0.14 + 0.22 * (Math.sin(t + i * 0.6) * 0.5 + 0.5));
    }

    this.analyser.getByteFrequencyData(this.freqData);
    for (let i = 0; i < barCount; i++) {
      const bin = Math.min(this.freqData.length - 1, Math.floor(i * 1.4) + 1);
      bars[i] = Math.max(0.08, Math.min(1, (this.freqData[bin] / 255) * 1.85));
    }
    return bars;
  }

  onChange(fn) {
    this.listeners.add(fn);
  }

  _emit() {
    const state = { isPlaying: this.isPlaying, isMuted: this.isMuted };
    this.listeners.forEach((fn) => fn(state));
  }
}
