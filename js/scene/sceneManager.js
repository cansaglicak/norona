/**
 * sceneManager.js
 * ------------------------------------------------------------
 * Three.js WebGLRenderer, organik stüdyo ışıklandırması,
 * hafif arka plan parçacıkları ve optimize render döngüsü.
 */

import * as THREE from 'three';

const QUALITY_STORAGE_KEY = 'norona_quality_v1';

const QUALITY_PRESETS = {
  low: {
    tier: 0,
    maxPixelRatio: 1.0,
    minPixelRatio: 0.72,
    envScale: 0.76,
    perfLite: true,
    particles: false,
    lruSceneLimit: 1,
    videoInterval: 0.18
  },
  medium: {
    tier: 1,
    maxPixelRatio: 1.25,
    minPixelRatio: 0.88,
    envScale: 0.90,
    perfLite: true,
    particles: true,
    lruSceneLimit: 2,
    videoInterval: 0.12
  },
  high: {
    tier: 2,
    maxPixelRatio: 1.65,
    minPixelRatio: 1.10,
    envScale: 1.0,
    perfLite: false,
    particles: true,
    lruSceneLimit: 3,
    videoInterval: 0.10
  }
};

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.theme = 'dark';
    this.isPaused = false;
    this.clock = new THREE.Clock();
    this.elapsedTime = 0;
    this.updateCallbacks = [];
    this._qualityCallbacks = [];
    this.rafId = null;

    this.quality = 'medium';
    this._userLockedQuality = false;
    this.isLowPowerGPU = false;
    this.gpuRenderer = 'WebGL';
    this.maxPixelRatio = 1.25;
    this._perfFrames = 0;
    this._perfAccumSec = 0;
    this._slowStrikes = 0;
    this._fastStrikes = 0;
    this._currentPixelRatio = 1.0;
    this._ambientScale = 1.0;
    this._baseLightLevels = {
      hemi: 0.96,
      key: 1.62,
      rim: 1.15,
      fill: 0.58,
      env: 0.72
    };

    // Her karede tek sefer güncellenen ortak kamera frustum'u (0 tekrar matris çarpımı!)
    this.cameraFrustum = new THREE.Frustum();
    this._projScreenMatrix = new THREE.Matrix4();

    // Canlı performans telemetrisi (FPS, Min/Ort FPS, Frame Time, Draw Calls, Bellek)
    this._frameTimesMs = new Float32Array(120);
    this._frameTimeCursor = 0;
    this._frameTimeCount = 0;
    this._hudAccumSec = 0;
    this._hudVisible = false;
    this._hudEl = null;
    this._hudVals = null;
    this.perfStats = {
      currentFps: 60,
      avgFps: 60,
      minFps: 60,
      maxFps: 60,
      frameTimeMs: 16.6,
      p95FrameTimeMs: 16.6,
      drawCalls: 0,
      triangles: 0,
      geometries: 0,
      textures: 0,
      jsHeapMB: null,
      quality: 'medium',
      pixelRatio: 1.0,
      gpuRenderer: 'WebGL'
    };

    this._initRenderer();
    this._detectHardwareTier();
    this._initScene();
    this._initStudioEnvironment();
    this._initLights();
    this._initAmbientParticles();
    this._applyQualityProfile({ emit: false });
    this._bindEvents();
    this._exposePerfApi();
  }

  /**
   * Intel UHD/HD, Iris Xe, AMD Radeon Graphics (APU) ve mobil GPU'ları otomatik tanır;
   * varsa kullanıcının kayıtlı grafik profilini yükler, yoksa donanıma uygun
   * Düşük / Orta / Yüksek (low / medium / high) başlangıç profilini belirler.
   */
  _detectHardwareTier() {
    let rendererName = '';
    try {
      const gl = this.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        rendererName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      }
    } catch {
      // ignore
    }

    this.gpuRenderer = rendererName || 'WebGL';
    const mem = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;
    const isCoarseTouch =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches) &&
      Math.min(window.innerWidth, window.innerHeight) <= 900;
    const ultraLowGpu = /uhd|hd graphics|swiftshader|llvmpipe|mesa|mali-4|adreno 5/i.test(rendererName);
    const integratedGpu =
      /intel|iris|amd radeon\(tm\) graphics|radeon vega|renoir|cezanne|rembrandt|phoenix|mali|adreno|angle.*intel/i.test(
        rendererName
      );
    const discreteGpu = /nvidia|geforce|rtx|gtx|radeon rx|arc|apple m[2-9]/i.test(rendererName);

    let detected = 'medium';
    if (ultraLowGpu || (mem !== null && mem <= 4) || (isCoarseTouch && (mem === null || mem <= 6))) {
      detected = 'low';
    } else if (discreteGpu && !isCoarseTouch && (mem === null || mem >= 8)) {
      detected = 'high';
    } else if (integratedGpu || isCoarseTouch || (mem !== null && mem <= 8)) {
      detected = 'medium';
    }

    this.isLowPowerGPU = detected !== 'high';

    let saved = null;
    try {
      const v = localStorage.getItem(QUALITY_STORAGE_KEY);
      if (v === 'low' || v === 'medium' || v === 'high') saved = v;
    } catch {
      // ignore
    }

    if (saved) {
      this.quality = saved;
      this._userLockedQuality = true;
    } else {
      this.quality = detected;
      this._userLockedQuality = false;
    }

    const preset = QUALITY_PRESETS[this.quality] || QUALITY_PRESETS.medium;
    this.maxPixelRatio = preset.maxPixelRatio;
    this._currentPixelRatio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    this.renderer.setPixelRatio(this._currentPixelRatio);
  }

  getQuality() {
    return this.quality;
  }

  getQualityTier() {
    return (QUALITY_PRESETS[this.quality] || QUALITY_PRESETS.medium).tier;
  }

  getLruSceneLimit() {
    return (QUALITY_PRESETS[this.quality] || QUALITY_PRESETS.medium).lruSceneLimit ?? 2;
  }

  getVideoUpdateInterval() {
    return (QUALITY_PRESETS[this.quality] || QUALITY_PRESETS.medium).videoInterval ?? 0.12;
  }

  onQualityChange(callback) {
    if (typeof callback === 'function') {
      this._qualityCallbacks.push(callback);
    }
  }

  setQuality(level, { userChosen = false } = {}) {
    if (!QUALITY_PRESETS[level]) return;
    this.quality = level;
    if (userChosen) {
      this._userLockedQuality = true;
      try {
        localStorage.setItem(QUALITY_STORAGE_KEY, level);
      } catch {
        // ignore
      }
    }
    this._slowStrikes = 0;
    this._fastStrikes = 0;
    this._applyQualityProfile({ emit: true });
  }

  cycleQuality() {
    const order = ['low', 'medium', 'high'];
    const next = order[(order.indexOf(this.quality) + 1) % order.length];
    this.setQuality(next, { userChosen: true });
    return next;
  }

  /**
   * 3B modellerin görsel bütünlüğü düşük donanımda bile %100 korunur:
   * kalite profili hiçbir 3B nesneyi gizlemez/silmez; yalnızca çalışma zamanı
   * render ölçeği (DPR), CSS filtreleri ve bellek politikalarını optimize eder!
   */
  applyQualityToObject(_rootObj) {
    // Tüm 3B modeller her kalite düzeyinde eksiksiz görünür kalır.
  }

  _getViewportSize() {
    const w = Math.max(1, Math.round(this.canvas?.clientWidth || window.innerWidth || 360));
    const h = Math.max(1, Math.round(this.canvas?.clientHeight || window.innerHeight || 640));
    return { w, h };
  }

  _applyQualityProfile({ emit = true } = {}) {
    const preset = QUALITY_PRESETS[this.quality] || QUALITY_PRESETS.medium;
    this.isLowPowerGPU = preset.tier < 2;
    this.maxPixelRatio = preset.maxPixelRatio;
    this._currentPixelRatio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    const { w, h } = this._getViewportSize();
    this.renderer.setPixelRatio(this._currentPixelRatio);
    this.renderer.setSize(w, h, false);

    document.documentElement.classList.toggle('perf-lite', preset.perfLite);
    if (this.ambientParticles) {
      this.ambientParticles.visible = preset.particles;
    }
    if (this.scene) {
      this.applyQualityToObject(this.scene);
      this._applyAmbientScale();
    }

    if (emit) {
      for (const cb of this._qualityCallbacks) {
        cb(this.quality, preset.tier);
      }
    }
  }

  /**
   * Intel UHD / Iris Xe / AMD Radeon dahili GPU'larda kare hızını kararlı tutmak için
   * canlı FPS'i izler; 34 FPS altına inilirse DPR'yi yumuşakça düşürür, 54 FPS üstünde
   * kararlı kalırsa hedef DPR'ye hissettirmeden geri yükseltir (histerezisli DRS).
   */
  _monitorAdaptivePerformance(rawDelta) {
    if (rawDelta > 0.25 || rawDelta <= 0.0001) return; // Sekme duraklamasını yok say

    const frameMs = rawDelta * 1000;
    this._frameTimesMs[this._frameTimeCursor] = frameMs;
    this._frameTimeCursor = (this._frameTimeCursor + 1) % this._frameTimesMs.length;
    if (this._frameTimeCount < this._frameTimesMs.length) this._frameTimeCount++;

    this._perfFrames++;
    this._perfAccumSec += rawDelta;
    this._hudAccumSec += rawDelta;

    if (this._hudAccumSec >= 0.45) {
      this._hudAccumSec = 0;
      this._updatePerfTelemetry();
    }

    if (this._perfAccumSec < 1.8) return;

    const avgFps = this._perfFrames / this._perfAccumSec;
    this._perfFrames = 0;
    this._perfAccumSec = 0;

    const preset = QUALITY_PRESETS[this.quality] || QUALITY_PRESETS.medium;
    const ceilingPr = Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio);

    if (avgFps < 34) {
      this._fastStrikes = 0;
      this._slowStrikes++;
      if (this._slowStrikes >= 2) {
        this._slowStrikes = 0;
        if (!this._userLockedQuality && this.quality === 'high') {
          this.setQuality('medium', { userChosen: false });
          return;
        }
        if (!this._userLockedQuality && this.quality === 'medium' && avgFps < 28) {
          this.setQuality('low', { userChosen: false });
          return;
        }
        const nextPr = Math.max(
          preset.minPixelRatio,
          Number((this._currentPixelRatio - 0.10).toFixed(2))
        );
        if (nextPr < this._currentPixelRatio - 0.01) {
          this._currentPixelRatio = nextPr;
          const { w, h } = this._getViewportSize();
          this.renderer.setPixelRatio(this._currentPixelRatio);
          this.renderer.setSize(w, h, false);
        }
        if (this.ambientParticles && avgFps < 25) {
          this.ambientParticles.visible = false;
        }
      }
    } else if (avgFps > 54) {
      this._slowStrikes = 0;
      this._fastStrikes++;
      if (this._fastStrikes >= 3 && this._currentPixelRatio < ceilingPr - 0.02) {
        this._fastStrikes = 0;
        this._currentPixelRatio = Math.min(
          ceilingPr,
          Number((this._currentPixelRatio + 0.08).toFixed(2))
        );
        const { w, h } = this._getViewportSize();
        this.renderer.setPixelRatio(this._currentPixelRatio);
        this.renderer.setSize(w, h, false);
      }
    } else {
      this._slowStrikes = 0;
      this._fastStrikes = 0;
    }
  }

  _updatePerfTelemetry() {
    const n = this._frameTimeCount;
    if (n === 0) return;

    let sumMs = 0;
    let maxMs = 0;
    let minMs = 1e9;
    const sorted = [];
    for (let i = 0; i < n; i++) {
      const v = this._frameTimesMs[i];
      sumMs += v;
      if (v > maxMs) maxMs = v;
      if (v < minMs) minMs = v;
      sorted.push(v);
    }
    sorted.sort((a, b) => a - b);
    const p95Ms = sorted[Math.min(n - 1, Math.floor(n * 0.95))];
    const avgMs = sumMs / n;
    const lastMs = this._frameTimesMs[(this._frameTimeCursor - 1 + this._frameTimesMs.length) % this._frameTimesMs.length];

    const info = this.renderer.info;
    const heap =
      typeof performance !== 'undefined' && performance.memory
        ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
        : null;

    const st = this.perfStats;
    st.currentFps = Math.round(1000 / Math.max(1, lastMs));
    st.avgFps = Math.round(1000 / Math.max(1, avgMs));
    st.minFps = Math.round(1000 / Math.max(1, p95Ms));
    st.maxFps = Math.round(1000 / Math.max(1, minMs));
    st.frameTimeMs = Number(avgMs.toFixed(1));
    st.p95FrameTimeMs = Number(p95Ms.toFixed(1));
    st.drawCalls = info.render.calls;
    st.triangles = info.render.triangles;
    st.geometries = info.memory.geometries;
    st.textures = info.memory.textures;
    st.jsHeapMB = heap;
    st.quality = this.quality;
    st.pixelRatio = Number(this._currentPixelRatio.toFixed(2));
    st.gpuRenderer = this.gpuRenderer;

    if (this._hudVisible && this._hudVals) {
      const v = this._hudVals;
      v.fps.textContent = `${st.avgFps} (min ${st.minFps})`;
      v.fps.className = `perf-hud-val ${st.avgFps >= 50 ? 'is-good' : st.avgFps >= 34 ? 'is-warn' : 'is-bad'}`;
      v.ft.textContent = `${st.frameTimeMs} ms (p95 ${st.p95FrameTimeMs})`;
      v.calls.textContent = `${st.drawCalls}`;
      v.tris.textContent = `${(st.triangles / 1000).toFixed(1)}K`;
      v.res.textContent = `${st.geometries} geo · ${st.textures} tex`;
      v.mem.textContent = st.jsHeapMB !== null ? `${st.jsHeapMB} MB` : '—';
      v.dpr.textContent = `${st.quality.toUpperCase()} · ${st.pixelRatio}x`;
    }
  }

  getPerfStats() {
    this._updatePerfTelemetry();
    return { ...this.perfStats };
  }

  resetPerfStats() {
    this._frameTimeCursor = 0;
    this._frameTimeCount = 0;
    this._perfFrames = 0;
    this._perfAccumSec = 0;
  }

  togglePerfHud(forceState = null) {
    const next = typeof forceState === 'boolean' ? forceState : !this._hudVisible;
    this._hudVisible = next;
    if (next && !this._hudEl && typeof document !== 'undefined') {
      const el = document.createElement('div');
      el.className = 'perf-hud';
      el.id = 'perf-hud';
      el.innerHTML = `
        <div class="perf-hud-head">
          <span>NÖRONA PERF</span>
          <button type="button" class="perf-hud-close" aria-label="Kapat">×</button>
        </div>
        <div class="perf-hud-grid">
          <span class="perf-hud-key">FPS (Ort/Min)</span><span class="perf-hud-val" data-k="fps">--</span>
          <span class="perf-hud-key">Kare Süresi</span><span class="perf-hud-val" data-k="ft">--</span>
          <span class="perf-hud-key">Draw Calls</span><span class="perf-hud-val" data-k="calls">--</span>
          <span class="perf-hud-key">Üçgen</span><span class="perf-hud-val" data-k="tris">--</span>
          <span class="perf-hud-key">GPU Kaynak</span><span class="perf-hud-val" data-k="res">--</span>
          <span class="perf-hud-key">JS Bellek</span><span class="perf-hud-val" data-k="mem">--</span>
          <span class="perf-hud-key">Profil · DPR</span><span class="perf-hud-val" data-k="dpr">--</span>
        </div>
      `;
      el.querySelector('.perf-hud-close')?.addEventListener('click', () => this.togglePerfHud(false));
      document.body.appendChild(el);
      this._hudEl = el;
      this._hudVals = {
        fps: el.querySelector('[data-k="fps"]'),
        ft: el.querySelector('[data-k="ft"]'),
        calls: el.querySelector('[data-k="calls"]'),
        tris: el.querySelector('[data-k="tris"]'),
        res: el.querySelector('[data-k="res"]'),
        mem: el.querySelector('[data-k="mem"]'),
        dpr: el.querySelector('[data-k="dpr"]')
      };
    }
    if (this._hudEl) {
      this._hudEl.hidden = !this._hudVisible;
      if (this._hudVisible) this._updatePerfTelemetry();
    }
    return this._hudVisible;
  }

  _exposePerfApi() {
    if (typeof window === 'undefined') return;
    window.__NORONA_PERF__ = {
      getStats: () => this.getPerfStats(),
      resetStats: () => this.resetPerfStats(),
      toggleHud: (v) => this.togglePerfHud(v),
      setQuality: (q) => this.setQuality(q, { userChosen: true })
    };
  }

  /**
   * Harici HDRI dosyası gerektirmeden, PMREMGenerator ile medikal
   * stüdyo yumuşak ışık kutusu (IBL) yansıma ortamı üretir.
   * Yakınlaştırmada PBR yüzeyin sinematik ve keskin görünmesini sağlar.
   */
  _initStudioEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#1B1516');

    const panelGeo = new THREE.PlaneGeometry(1, 1);
    const makeSoftbox = (colorHex, intensity, pos, scale, lookAt = [0, 0, 0]) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(intensity),
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.position.set(...pos);
      mesh.scale.set(...scale);
      mesh.lookAt(...lookAt);
      envScene.add(mesh);
    };

    // Üst geniş medikal stüdyo softbox
    makeSoftbox('#FFF7F6', 2.4, [0, 6, 1.5], [10, 8, 1]);
    // Sağ-ön ana yumuşak stüdyo ışığı (lateral profilde girüs kabartılarını parlatır)
    makeSoftbox('#FFF0F2', 2.1, [6, 3.5, 4], [7, 6, 1]);
    // Sol-arka sıcak pembe-kehribar kenar (rim) yansıması
    makeSoftbox('#FFD8DE', 1.4, [-6, 2.5, -4], [8, 6, 1]);
    // Alt yumuşak sıcak dolgu (koyu ölü gölgeleri önler)
    makeSoftbox('#6E4A4E', 0.9, [0, -5.5, 0], [12, 12, 1]);

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = 0.72;

    panelGeo.dispose();
    envScene.traverse((obj) => {
      if (obj.isMesh && obj.material) obj.material.dispose();
    });
    pmrem.dispose();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });

    const { w, h } = this._getViewportSize();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = false;
  }

  _initScene() {
    this.scene = new THREE.Scene();

    const { w, h } = this._getViewportSize();
    this.camera = new THREE.PerspectiveCamera(
      38,
      w / h,
      0.03,
      420
    );
    this.camera.position.set(3.82, 0.14, 0.36);
  }

  _initLights() {
    // 1. Organik yumuşak ortam ışığı
    this.hemiLight = new THREE.HemisphereLight(0xfff5f5, 0x3b2224, 0.85);
    this.scene.add(this.hemiLight);

    // 2. Ana sıcak stüdyo ışığı (lateral profilde girüsleri heykelsi çıkarır)
    this.keyLight = new THREE.DirectionalLight(0xfff8f6, 1.45);
    this.keyLight.position.set(4.5, 5.2, 3.2);
    this.scene.add(this.keyLight);

    // 3. Arka kontur (rim) ışığı — kıvrım siluetini arka plandan ayırır
    this.rimLight = new THREE.DirectionalLight(0xffd6dc, 0.95);
    this.rimLight.position.set(-4.5, 2.8, -3.5);
    this.scene.add(this.rimLight);

    // 4. Yumuşak alt dolgu (serebellum folia çizgileri ve beyin sapı için)
    this.fillLight = new THREE.DirectionalLight(0xd9bcc2, 0.52);
    this.fillLight.position.set(2.0, -3.2, -2.5);
    this.scene.add(this.fillLight);

    // 5. İç çekirdek (limbik sistem) için merkezî sıcak nokta ışığı
    this.coreLight = new THREE.PointLight(0xf29d4b, 0.0, 3.2, 1.8);
    this.coreLight.position.set(0, 0.05, 0);
    this.scene.add(this.coreLight);

    // 6. TÜM DİORAMALAR İÇİN ORTAK SABİT 2 NOKTA IŞIK!
    // Sahneler arası geçişte NUM_POINT_LIGHTS sayısı ASLA değişmez -> 0 shader derleme takılması!
    this.dioramaLightA = new THREE.PointLight(0xfff1da, 0.0, 9.0, 1.5);
    this.dioramaLightA.position.set(0, 1.2, 0);
    this.scene.add(this.dioramaLightA);

    this.dioramaLightB = new THREE.PointLight(0xffd08a, 0.0, 6.0, 1.6);
    this.dioramaLightB.position.set(-1.0, 0.8, 0.2);
    this.scene.add(this.dioramaLightB);
  }

  /**
   * Aktif aktivite sahnesine göre ortak sabit ışıkları konumlandırır ve
   * loş akşam sahneleri için genel ortam ışık seviyesini (ambientScale) ayarlar
   * (sıfır shader yeniden derleme!).
   */
  setDioramaLights(cfgA = null, cfgB = null, ambientScale = 1.0) {
    this._ambientScale = THREE.MathUtils.clamp(ambientScale ?? 1.0, 0.08, 1.2);
    this._applyAmbientScale();

    if (cfgA && cfgA.intensity > 0.001) {
      this.dioramaLightA.color.set(cfgA.color);
      this.dioramaLightA.intensity = cfgA.intensity;
      this.dioramaLightA.distance = cfgA.distance ?? 8.5;
      this.dioramaLightA.decay = cfgA.decay ?? 1.5;
      this.dioramaLightA.position.set(cfgA.pos[0], cfgA.pos[1], cfgA.pos[2]);
    } else {
      this.dioramaLightA.intensity = 0;
    }

    if (cfgB && cfgB.intensity > 0.001) {
      this.dioramaLightB.color.set(cfgB.color);
      this.dioramaLightB.intensity = cfgB.intensity;
      this.dioramaLightB.distance = cfgB.distance ?? 5.5;
      this.dioramaLightB.decay = cfgB.decay ?? 1.6;
      this.dioramaLightB.position.set(cfgB.pos[0], cfgB.pos[1], cfgB.pos[2]);
    } else {
      this.dioramaLightB.intensity = 0;
    }
  }

  _applyAmbientScale() {
    const s = this._ambientScale;
    const b = this._baseLightLevels;
    const qEnv = (QUALITY_PRESETS[this.quality] || QUALITY_PRESETS.medium).envScale;
    this.hemiLight.intensity = b.hemi * s;
    this.keyLight.intensity = b.key * s;
    this.rimLight.intensity = b.rim * s;
    this.fillLight.intensity = b.fill * s;
    this.scene.environmentIntensity = b.env * qEnv * (0.24 + 0.76 * s);
  }

  /**
   * Açılış yükleme ekranı kapanmadan tüm sahnedeki GPU shader programlarını
   * bir kez önceden derler (ilk tıklamada/dalışta takılmayı sıfırlar!).
   */
  prewarmShaders() {
    this.renderer.compile(this.scene, this.camera);
  }

  _initAmbientParticles() {
    const count = this.isLowPowerGPU ? 36 : 56;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const radius = 2.0 + Math.random() * 3.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.75;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      scales[i] = 0.4 + Math.random() * 0.9;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

    // Yumuşak yuvarlak ışık dokusu (harici PNG gerektirmez)
    const sprite = this._createSoftDotTexture();

    this.particleMaterial = new THREE.PointsMaterial({
      size: 0.036,
      map: sprite,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color('#E9B98A')
    });

    this.ambientParticles = new THREE.Points(geometry, this.particleMaterial);
    this.scene.add(this.ambientParticles);
  }

  _createSoftDotTexture() {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.38, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  setTheme(theme) {
    this.theme = theme;
    const isDark = theme === 'dark';

    if (isDark) {
      this.hemiLight.color.setHex(0xf4f8ff);
      this.hemiLight.groundColor.setHex(0x162030);
      this.keyLight.color.setHex(0xfff4eb);
      this.rimLight.color.setHex(0x9bc8ee);
      this.fillLight.color.setHex(0x8fb5d8);
      this._baseLightLevels = { hemi: 0.96, key: 1.62, rim: 1.15, fill: 0.58, env: 0.72 };
      this.renderer.toneMappingExposure = 1.04;

      this.particleMaterial.color.set('#9EC5E8');
      this.particleMaterial.opacity = 0.24;
      this.particleMaterial.blending = THREE.AdditiveBlending;
    } else {
      // Yumuşak kırık beyaz & sıcak taş atlas ışıklandırması (parlama yapmaz, seçili lobları net ayırır!)
      this.hemiLight.color.setHex(0xfbf8f2);
      this.hemiLight.groundColor.setHex(0xb0a89b);
      this.keyLight.color.setHex(0xfffaf2);
      this.rimLight.color.setHex(0xa8c2dc);
      this.fillLight.color.setHex(0xd6cfc2);
      this._baseLightLevels = { hemi: 1.06, key: 1.44, rim: 0.88, fill: 0.56, env: 0.56 };
      this.renderer.toneMappingExposure = 0.98;

      this.particleMaterial.color.set('#7D766B');
      this.particleMaterial.opacity = 0.18;
      this.particleMaterial.blending = THREE.NormalBlending;
    }
    this._applyAmbientScale();
    this.particleMaterial.needsUpdate = true;
  }

  setCoreLightIntensity(intensity, colorHex = null) {
    this.coreLight.intensity = intensity;
    if (colorHex) {
      this.coreLight.color.set(colorHex);
    }
  }

  onUpdate(callback) {
    this.updateCallbacks.push(callback);
  }

  _bindEvents() {
    this._onResize = () => {
      const { w, h } = this._getViewportSize();
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.maxPixelRatio));
      this.renderer.setSize(w, h, false);
    };
    this._onOrientationChange = () => {
      this._onResize();
      window.setTimeout(this._onResize, 140);
    };
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onOrientationChange);
    window.visualViewport?.addEventListener('resize', this._onResize);

    // Sekme arka plana alındığında GPU tüketimini durdur
    this._onVisibility = () => {
      this.isPaused = document.hidden;
      if (!this.isPaused) {
        this.clock.getDelta();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    // F9 ile canlı performans istatistik kutusunu aç/kapat
    this._onKeyDown = (e) => {
      if (e.key === 'F9') {
        e.preventDefault();
        this.togglePerfHud();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
  }

  start() {
    if (this.rafId !== null) return;
    this.clock.start();

    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      if (this.isPaused) return;

      const rawDelta = this.clock.getDelta();
      const delta = Math.min(rawDelta, 0.05);
      this.elapsedTime += delta;
      this._monitorAdaptivePerformance(rawDelta);

      if (this.ambientParticles && this.ambientParticles.visible) {
        this.ambientParticles.rotation.y = this.elapsedTime * 0.018;
        this.ambientParticles.rotation.x = Math.sin(this.elapsedTime * 0.07) * 0.04;
      }

      // Ortak kamera frustum'unu kare başında bir kez hesapla (tüm sahneler sıfır maliyetle kullanır!)
      this.camera.updateMatrixWorld();
      this._projScreenMatrix.multiplyMatrices(
        this.camera.projectionMatrix,
        this.camera.matrixWorldInverse
      );
      this.cameraFrustum.setFromProjectionMatrix(this._projScreenMatrix);

      for (let i = 0; i < this.updateCallbacks.length; i++) {
        this.updateCallbacks[i](delta, this.elapsedTime);
      }

      this.renderer.render(this.scene, this.camera);
    };

    tick();
  }

  dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onOrientationChange);
    window.visualViewport?.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('keydown', this._onKeyDown);
    if (this._hudEl && this._hudEl.parentNode) {
      this._hudEl.parentNode.removeChild(this._hudEl);
    }
    this.renderer.dispose();
  }
}
