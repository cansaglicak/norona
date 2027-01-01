/**
 * pianoEngine.js
 * ------------------------------------------------------------
 * Beethoven — Piano Sonata No. 14 in C# minor, Op. 27 No. 2
 * ("Moonlight Sonata" — I. Adagio sostenuto)
 *
 * Gerçek akustik konser piyanosu kaydı (Paul Pitman · Musopen Public Domain /
 * Wikimedia Commons) ile çalar:
 *  - Gerçek kaydedilmiş akustik piyano sesi (MP3 + OGG çoklu yedekli; internet
 *    yoksa otomatik olarak sıcak Web Audio keçe piyano sentezine geçer)
 *  - Başka bölüme geçildiğinde `pause()` ile duraklar ve geri dönüldüğünde
 *    `resume()` ile TAM KALDIĞI SANİYEDEN / NOTADAN devam eder!
 *  - 3B piyanodaki tuşların, IK ile hareket eden piyanist ellerinin, sustain
 *    pedalının ve nota sayfası çevirmenin senkronize olması için gerçek kayıt
 *    zamanına (`audio.currentTime`) bağlı canlı MIDI notalarını döner.
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Gerçek akustik konser piyanosu kayıt kaynakları (Public Domain · Wikimedia Commons)
const REAL_PIANO_SOURCES = [
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/eb/Ludwig_van_Beethoven_-_sonata_no._14_in_c_sharp_minor_%27moonlight%27%2C_op._27_no._2_-_i._adagio_sostenuto.ogg/Ludwig_van_Beethoven_-_sonata_no._14_in_c_sharp_minor_%27moonlight%27%2C_op._27_no._2_-_i._adagio_sostenuto.ogg.mp3",
  "https://upload.wikimedia.org/wikipedia/commons/e/eb/Ludwig_van_Beethoven_-_sonata_no._14_in_c_sharp_minor_%27moonlight%27%2C_op._27_no._2_-_i._adagio_sostenuto.ogg",
  "https://upload.wikimedia.org/wikipedia/commons/8/8e/Beethoven_Moonlight_1st_movement.ogg"
];

// Paul Pitman Adagio sostenuto kaydının ortalama üçleme sekizlik adım süresi (~52 BPM)
const REAL_AUDIO_STEP_SEC = 0.384;
const REAL_AUDIO_INTRO_OFFSET = 0.14;
// Ağ gecikmesi olsa bile en geç <= 2.3 sn içinde (3 sn sınırının altında!) müzik + animasyon başlar!
const MAX_START_WAIT_MS = 2300;

// Beethoven Moonlight Sonata (1. Bölüm) — 12 ölçülük ikonik açılış ve tema dizisi
const MOONLIGHT_MEASURES = [
  { bass: [37, 49], arps: [56, 61, 64, 56, 61, 64, 56, 61, 64, 56, 61, 64], melody: {} },
  { bass: [35, 47], arps: [56, 61, 64, 56, 61, 64, 56, 61, 64, 56, 61, 64], melody: {} },
  { bass: [33, 45], bassMid: [30, 42], arps: [57, 61, 64, 57, 61, 64, 57, 62, 66, 57, 62, 66], melody: {} },
  { bass: [32, 44], arps: [56, 60, 66, 56, 61, 64, 56, 61, 63, 54, 60, 63], melody: {} },
  { bass: [37, 49], arps: [52, 56, 61, 56, 61, 64, 56, 61, 64, 56, 61, 64], melody: { 9: 68, 11: 68 } },
  { bass: [39, 51], arps: [56, 60, 66, 56, 60, 66, 56, 60, 66, 56, 60, 66], melody: { 0: 68, 9: 68, 11: 68 } },
  { bass: [37, 49], bassMid: [33, 45], arps: [56, 61, 64, 56, 61, 64, 57, 61, 64, 57, 61, 64], melody: { 0: 68, 6: 69 } },
  { bass: [35, 47], bassMid: [40, 52], arps: [57, 59, 63, 57, 59, 63, 56, 59, 64, 56, 59, 64], melody: { 0: 68, 3: 66, 6: 64 } },
  { bass: [40, 52], arps: [55, 59, 64, 55, 59, 64, 55, 59, 64, 55, 59, 64], melody: { 0: 67, 9: 67, 11: 67 } },
  { bass: [42, 54], arps: [55, 59, 64, 55, 59, 64, 54, 59, 63, 54, 59, 63], melody: { 0: 67, 6: 66, 9: 66, 11: 66 } },
  { bass: [40, 52], bassMid: [36, 48], arps: [55, 59, 64, 55, 59, 64, 55, 60, 64, 57, 60, 64], melody: { 0: 67, 6: 67, 9: 69 } },
  { bass: [35, 47], bassMid: [32, 44], arps: [54, 59, 63, 54, 59, 63, 56, 60, 63, 56, 60, 66], melody: { 0: 66, 6: 68 } }
];

const TOTAL_STEPS = MOONLIGHT_MEASURES.length * 12;

export class PianoEngine {
  constructor() {
    // Gerçek ses kaydı yürütücüsü
    this.audio = null;
    this.sourceIndex = 0;
    this.useRealAudio = true;
    this.savedAudioTime = 0;
    this._syncTimerId = null;
    this._startWatchdogId = null;

    // Çevrimdışı yedek Web Audio sentez motoru
    this.ctx = null;
    this.masterGain = null;
    this.dryBus = null;
    this.synthTimerId = null;

    this.isPlaying = false;
    this.isMuted = false;
    this.stepIndex = 0;
    this.lastEmittedMeasure = -1;

    // 3B piyano senkronizasyon durumu (şarkı gerçekten çalana dek hiçbir tuş basılı başlamaz!)
    this.activeBassMidi = null;
    this.activeArpMidi = null;
    this.activeMelodyMidi = null;
    this.lastNoteTime = 0;
    this.currentMeasure = 1;
    this.currentSub = 0;
    this.pedalDown = false;

    this.listeners = new Set();
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _emit() {
    const state = {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      measure: this.currentMeasure,
      totalMeasures: MOONLIGHT_MEASURES.length
    };
    this.listeners.forEach((cb) => cb(state));
  }

  _initAudioElement() {
    if (this.audio) return;
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.loop = true;
    el.preload = 'auto';
    el.volume = this.isMuted ? 0 : 0.72;
    el.src = REAL_PIANO_SOURCES[this.sourceIndex];

    el.addEventListener('error', () => {
      // Sıradaki yedek gerçek piyano kaydını dene; hiçbiri erişilemezse çevrimdışı senteze düş
      this.sourceIndex++;
      if (this.sourceIndex < REAL_PIANO_SOURCES.length) {
        el.src = REAL_PIANO_SOURCES[this.sourceIndex];
        el.load();
        if (this.isPlaying) {
          el.play().catch(() => {});
        }
      } else {
        this.useRealAudio = false;
        if (this.isPlaying) {
          this._startSynthFallback();
        }
      }
    });

    el.addEventListener('playing', () => {
      if (this._startWatchdogId) {
        window.clearTimeout(this._startWatchdogId);
        this._startWatchdogId = null;
      }
      if (this.isPlaying && this.useRealAudio && el.currentTime < REAL_AUDIO_INTRO_OFFSET) {
        try { el.currentTime = REAL_AUDIO_INTRO_OFFSET; } catch { /* yoksay */ }
      }
    });

    this.audio = el;
  }

  /**
   * Kaldığı yerden (tam kaldığı saniye/notadan!) Moonlight Sonata'yı devam ettirir.
   * En fazla 2.3 saniye içinde (<= 3 sn kuralı!) müzik ve piyano animasyonu birlikte başlar!
   */
  resume() {
    if (this.isPlaying) return;
    this.isPlaying = true;

    // Eski kalan zamanlayıcıları tamamen temizle -> her tekrar başlatmada tutarlı davranış!
    if (this._startWatchdogId) {
      window.clearTimeout(this._startWatchdogId);
      this._startWatchdogId = null;
    }

    if (this.useRealAudio) {
      this._initAudioElement();
      if (this.audio) {
        this.audio.muted = this.isMuted;
        this.audio.volume = this.isMuted ? 0 : 0.72;
        const targetStart = Math.max(REAL_AUDIO_INTRO_OFFSET, this.savedAudioTime || 0);
        if (Math.abs(this.audio.currentTime - targetStart) > 0.20) {
          try {
            this.audio.currentTime = targetStart;
          } catch {
            // metadata henüz yüklenmediyse playing anında hizalanır
          }
        }
        const playPromise = this.audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (this.isPlaying && this.audio.error) {
              this.useRealAudio = false;
              this._startSynthFallback();
            }
          });
        }
      }

      // 2.3 saniyelik hazırlık bekçisi: ağ kaydı bu sürede ses vermezse anında sıcak keçe piyano motoru başlar!
      this._startWatchdogId = window.setTimeout(() => {
        this._startWatchdogId = null;
        if (!this.isPlaying || !this.useRealAudio) return;
        const audibleNow = Boolean(
          this.audio && !this.audio.paused && this.audio.readyState >= 2 && this.audio.currentTime >= REAL_AUDIO_INTRO_OFFSET
        );
        if (!audibleNow) {
          try { this.audio?.pause(); } catch { /* yoksay */ }
          this.useRealAudio = false;
          this._startSynthFallback();
          this._emit();
        }
      }, MAX_START_WAIT_MS);

      // Paneldeki Ölçü göstergesini gerçek ses kaydı ilerledikçe güncelle
      if (!this._syncTimerId) {
        this._syncTimerId = window.setInterval(() => {
          if (!this.isPlaying || !this.useRealAudio || !this.audio) return;
          if (this.audio.paused || this.audio.readyState < 2 || this.audio.currentTime < REAL_AUDIO_INTRO_OFFSET) return;
          if (this._startWatchdogId) {
            window.clearTimeout(this._startWatchdogId);
            this._startWatchdogId = null;
          }
          this.savedAudioTime = this.audio.currentTime;
          this._updateNotesFromRealTime(this.audio.currentTime);
          if (this.currentMeasure !== this.lastEmittedMeasure) {
            this.lastEmittedMeasure = this.currentMeasure;
            this._emit();
          }
        }, 140);
      }
    } else {
      this._startSynthFallback();
    }

    this._emit();
  }

  /**
   * Duraklatır — gerçek kaydın tam saniyesini (currentTime) korur ve tüm zamanlayıcıları temizler!
   */
  pause() {
    if (this._startWatchdogId) {
      window.clearTimeout(this._startWatchdogId);
      this._startWatchdogId = null;
    }
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.pedalDown = false;

    if (this.audio) {
      if (this.audio.currentTime >= REAL_AUDIO_INTRO_OFFSET) {
        this.savedAudioTime = this.audio.currentTime;
      }
      this.audio.pause();
    }
    if (this._syncTimerId) {
      window.clearInterval(this._syncTimerId);
      this._syncTimerId = null;
    }
    if (this.synthTimerId) {
      window.clearInterval(this.synthTimerId);
      this.synthTimerId = null;
    }
    this.activeBassMidi = null;
    this.activeArpMidi = null;
    this.activeMelodyMidi = null;
    this.lastNoteTime = 0;
    this._emit();
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.resume();
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.audio) {
      this.audio.muted = this.isMuted;
      this.audio.volume = this.isMuted ? 0 : 0.72;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0.0 : 0.42, this.ctx.currentTime, 0.05);
    }
    this._emit();
  }

  /**
   * Gerçek kayıt süresinden (audio.currentTime) anlık Beethoven Moonlight Sonata
   * ölçüsünü, bas/arpej/melodi MIDI notalarını ve tuş vuruş nabzını hesaplar.
   */
  _updateNotesFromRealTime(audioSec) {
    const songSec = Math.max(0, audioSec - REAL_AUDIO_INTRO_OFFSET);
    const rawStep = songSec / REAL_AUDIO_STEP_SEC;
    const step = Math.floor(rawStep) % TOTAL_STEPS;
    const frac = rawStep - Math.floor(rawStep);

    const mIdx = Math.floor(step / 12) % MOONLIGHT_MEASURES.length;
    const sub = step % 12;
    const measure = MOONLIGHT_MEASURES[mIdx];

    this.stepIndex = step;
    this.currentMeasure = mIdx + 1;
    this.currentSub = sub;
    // Sustain pedalı armoni değişiminden hemen önce (sub 10-11) nefes alarak kalkar, yeni ölçüde basılır
    this.pedalDown = sub <= 9;

    if (sub >= 6 && measure.bassMid) {
      this.activeBassMidi = measure.bassMid[0];
    } else if (measure.bass) {
      this.activeBassMidi = measure.bass[0];
    }
    this.activeArpMidi = measure.arps[sub];

    if (measure.melody && measure.melody[sub] != null) {
      this.activeMelodyMidi = measure.melody[sub];
    } else if (sub % 3 === 0) {
      this.activeMelodyMidi = null;
    }

    return Math.max(0, 1 - frac * 1.9);
  }

  // --- Çevrimdışı yedek Web Audio sentez motoru (yalnızca internet yoksa devreye girer) ---
  _ensureSynthContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0.0 : 0.40;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    this.dryBus = this.ctx.createGain();
    this.dryBus.gain.value = 0.85;
    this.dryBus.connect(lp);
    lp.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    return true;
  }

  _startSynthFallback() {
    if (!this._ensureSynthContext()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.synthTimerId) return;
    this._playSynthStep();
    this.synthTimerId = window.setInterval(() => this._playSynthStep(), 384);
  }

  _playSynthNote(midi, duration, velocity = 0.20) {
    if (!this.ctx || !this.dryBus) return;
    const now = this.ctx.currentTime;
    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.001, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(velocity, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(velocity * 0.25, now + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);
    osc.connect(g);
    osc2.connect(g2);
    g.connect(this.dryBus);
    g2.connect(this.dryBus);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  _playSynthStep() {
    const mIdx = Math.floor(this.stepIndex / 12) % MOONLIGHT_MEASURES.length;
    const sub = this.stepIndex % 12;
    const measure = MOONLIGHT_MEASURES[mIdx];
    this.currentMeasure = mIdx + 1;
    this.currentSub = sub;
    this.pedalDown = sub <= 9;

    if (sub === 0 && measure.bass) {
      this.activeBassMidi = measure.bass[0];
      measure.bass.forEach((m, i) => this._playSynthNote(m, 4.0, i === 0 ? 0.26 : 0.15));
    } else if (sub === 6 && measure.bassMid) {
      this.activeBassMidi = measure.bassMid[0];
      measure.bassMid.forEach((m, i) => this._playSynthNote(m, 2.4, i === 0 ? 0.24 : 0.14));
    }
    const arpMidi = measure.arps[sub];
    this.activeArpMidi = arpMidi;
    this._playSynthNote(arpMidi, 1.5, 0.15);
    if (measure.melody && measure.melody[sub] != null) {
      this.activeMelodyMidi = measure.melody[sub];
      this._playSynthNote(this.activeMelodyMidi, 2.6, 0.24);
    } else if (sub % 3 === 0) {
      this.activeMelodyMidi = null;
    }
    this.lastNoteTime = performance.now();
    this.stepIndex = (this.stepIndex + 1) % TOTAL_STEPS;
    if (sub === 0) this._emit();
  }

  getActiveNotes() {
    // Şarkı henüz başlamamışken, ses tamponlanırken veya duraklatılmışken KESİNLİKLE hiçbir tuş/pedal basılı dönmez!
    const audioAudible = this.isPlaying && (
      this.useRealAudio
        ? (Boolean(this.audio) && !this.audio.paused && this.audio.readyState >= 2 && this.audio.currentTime >= REAL_AUDIO_INTRO_OFFSET)
        : (this.lastNoteTime > 0)
    );

    if (!audioAudible) {
      return {
        isPlaying: false,
        bassMidi: null,
        arpMidi: null,
        melodyMidi: null,
        pulse: 0,
        measure: this.currentMeasure,
        sub: this.currentSub,
        pedalDown: false
      };
    }

    let pulse = 0;
    if (this.useRealAudio && this.audio) {
      pulse = this._updateNotesFromRealTime(this.audio.currentTime);
    } else {
      const age = (performance.now() - this.lastNoteTime) / 1000;
      pulse = Math.max(0, 1 - age * 2.5);
    }

    return {
      isPlaying: true,
      bassMidi: this.activeBassMidi,
      arpMidi: this.activeArpMidi,
      melodyMidi: this.activeMelodyMidi,
      pulse,
      measure: this.currentMeasure,
      sub: this.currentSub,
      pedalDown: Boolean(this.pedalDown)
    };
  }
}
