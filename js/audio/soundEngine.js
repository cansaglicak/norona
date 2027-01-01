/**
 * soundEngine.js
 * ------------------------------------------------------------
 * Harici telifli ses dosyası gerektirmeyen, tamamen Web Audio API ile
 * üretilen sakin, huzurlu ve dinlendirici 72 BPM ambiyans / elektrik
 * piyano motoru (Dm9 -> G13 -> Cmaj9 -> A9sus4).
 *
 * Gerçek zamanlı FFT (AnalyserNode) verisi ve yumuşak ritim nabzıyla
 * hem 3D beynin işitsel/duygusal ağlarını hem de Metro karakterinin
 * hareketlerini sıfır gecikmeyle senkronize eder.
 */

// Sakin, yumuşak caz/ambiyans akor dizisi: Dm9 -> G13 -> Cmaj9 -> A9sus4 (Hz)
const CHORD_PROGRESSION = [
  [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
  [196.0, 246.94, 329.63, 349.23, 440.0],  // G13
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  [110.0, 196.0, 246.94, 293.66, 392.0]    // A9sus4
];

// Huzurlu, dikkat dağıtmayan pentatonik keçe piyano melodisi (Hz)
const MELODY_NOTES = [
  523.25, 587.33, 659.25, 783.99, 880.0, 659.25, 587.33, 523.25,
  440.0, 523.25, 659.25, 587.33, 523.25, 392.0, 440.0, 523.25
];

// 72 BPM -> her dörtlük vuruş 0.8333 sn, her sekizlik adım 0.4167 sn (416 ms)
const BEAT_SEC = 60 / 72;
const BAR_SEC = BEAT_SEC * 4;

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.freqData = null;

    this.isPlaying = false;
    this.isAudible = false;
    this.isMuted = false;
    this.stepIndex = 0;
    this.timerId = null;
    this.smoothEnergy = 0;
    this.elapsedMusicSec = 0;
    this._playStartWall = 0;
    this.listeners = new Set();

    // 72 BPM -> her sekizlik nota ~416 ms (sakin, rahatlatıcı ritim)
    this.stepIntervalMs = 416;

    // Sıfır kare-başına çöp nesne (GC) için ön-ayrılmış durum & FFT önbellekleri
    this._lastFftTs = -1;
    this._rhythmState = {
      isPlaying: false,
      isAudible: false,
      currentTime: 0,
      energy: 0,
      sway: 0,
      beatPulse: 0,
      eighthPulse: 0
    };
    this._spectrumBars = [];
  }

  _ensureContext() {
    if (this.ctx) return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    // Sıcak ve yumuşak tını için alçak geçiren filtre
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
    this.isAudible = true;
    this._playStartWall = performance.now() - this.elapsedMusicSec * 1000;
    this._applyGain(this.isMuted ? 0.0001 : 0.42, 0.35);

    this._scheduleStep();
    this.timerId = window.setInterval(() => this._scheduleStep(), this.stepIntervalMs);
    this._emit();
  }

  async resume() {
    return this.start();
  }

  pause() {
    this.stop();
  }

  stop() {
    if (!this.isPlaying) return;
    this.elapsedMusicSec = this.getCurrentTime();
    this.isPlaying = false;
    this.isAudible = false;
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

  getCurrentTime() {
    if (this.isPlaying) {
      return Math.max(0, (performance.now() - this._playStartWall) / 1000);
    }
    return this.elapsedMusicSec;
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

    // Yumuşak kalp atışı / lo-fi ritim vuruşu (Serebellum tempo senkronu için)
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
      osc.onended = () => {
        osc.disconnect();
        subOsc.disconnect();
        gain.disconnect();
      };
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
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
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
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  /**
   * Aynı render karesinde getByteFrequencyData'nın 3 kez çağrılmasını önler (1x/kare önbellek).
   */
  _refreshFftIfNeeded() {
    if (!this.analyser || !this.freqData) return;
    const now = performance.now();
    if (now - this._lastFftTs < 12) return;
    this._lastFftTs = now;
    this.analyser.getByteFrequencyData(this.freqData);
  }

  /**
   * 3D Metro karakteri ve beyin görselleştirmesi için 72 BPM sakin ritim + canlı FFT durumu döner.
   * Ön-ayrılmış nesneyi günceller (0 GC tahsisi!).
   */
  getRhythmState() {
    const st = this._rhythmState;
    const audible = Boolean(this.isPlaying && this.isAudible);
    const curSec = this.getCurrentTime();
    const energy = this.getEnergy();

    st.isPlaying = audible;
    st.isAudible = audible;
    st.currentTime = curSec;
    st.energy = energy;

    if (!audible) {
      st.sway = 0;
      st.beatPulse = 0;
      st.eighthPulse = 0;
      return st;
    }

    const barPhase = (curSec % BAR_SEC) / BAR_SEC;
    const beatPhase = (curSec % BEAT_SEC) / BEAT_SEC;
    const eighthPhase = (curSec % (BEAT_SEC * 0.5)) / (BEAT_SEC * 0.5);

    st.sway = Math.sin(barPhase * Math.PI * 2);
    st.beatPulse = Math.exp(-beatPhase * 3.4);
    st.eighthPulse = Math.exp(-eighthPhase * 4.2);
    return st;
  }

  /**
   * Her render karesinde çağrılır; 0..1 arası yumuşatılmış ritim/ses enerjisi döner.
   */
  getEnergy() {
    if (!this.isPlaying || !this.analyser || !this.freqData) {
      this.smoothEnergy *= 0.88;
      if (this.smoothEnergy < 0.002) this.smoothEnergy = 0;
      return this.smoothEnergy;
    }

    this._refreshFftIfNeeded();

    // Bas ve orta frekansların ağırlıklı ortalaması (ritim + melodi tepkisi)
    let sum = 0;
    const count = 24;
    for (let i = 0; i < count; i++) {
      sum += this.freqData[i];
    }
    const raw = Math.min(1, (sum / (count * 255)) * 2.35);

    // Sessize alınmış olsa bile çalma modu açıksa hafif görsel nabız korunsun
    const effective = this.isMuted
      ? 0.18 + 0.16 * Math.sin(performance.now() * 0.0042)
      : raw;

    this.smoothEnergy += (effective - this.smoothEnergy) * 0.18;
    return this.smoothEnergy;
  }

  getSpectrumBars(barCount = 16) {
    if (this._spectrumBars.length !== barCount) {
      this._spectrumBars = new Array(barCount).fill(0.08);
    }
    const bars = this._spectrumBars;
    if (!this.isPlaying) {
      for (let i = 0; i < barCount; i++) bars[i] = 0.08;
      return bars;
    }

    if (!this.isMuted && this.analyser && this.freqData) {
      this._refreshFftIfNeeded();
      const step = Math.max(1, Math.floor(32 / barCount));
      for (let i = 0; i < barCount; i++) {
        const val = this.freqData[i * step] / 255;
        bars[i] = Math.max(0.1, Math.min(1, val * 1.45));
      }
      return bars;
    }

    const t = performance.now() * 0.004;
    for (let i = 0; i < barCount; i++) {
      bars[i] = 0.18 + 0.25 * (0.5 + 0.5 * Math.sin(t + i * 0.55));
    }
    return bars;
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _emit() {
    const state = {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted
    };
    this.listeners.forEach((cb) => cb(state));
  }
}
