/**
 * sceneManager.js
 * ------------------------------------------------------------
 * Three.js WebGLRenderer, organik stüdyo ışıklandırması,
 * hafif arka plan parçacıkları ve optimize render döngüsü.
 */

import * as THREE from 'three';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.theme = 'dark';
    this.isPaused = false;
    this.clock = new THREE.Clock();
    this.elapsedTime = 0;
    this.updateCallbacks = [];
    this.rafId = null;

    this.isLowPowerGPU = false;
    this.maxPixelRatio = 1.5;
    this._perfFrames = 0;
    this._perfAccumSec = 0;
    this._slowStrikes = 0;
    this._currentPixelRatio = 1.0;

    this._initRenderer();
    this._detectHardwareTier();
    this._initScene();
    this._initStudioEnvironment();
    this._initLights();
    this._initAmbientParticles();
    this._bindEvents();
  }

  /**
   * Intel UHD 630 gibi dahili ekran kartlarını otomatik tanır ve
   * çözünürlük ölçeği + CSS cam bulanıklığını akıcı 60 FPS için dengeler.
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

    const lowMemory = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 8;
    const integratedGpu = /intel|uhd|hd graphics|iris|swiftshader|llvmpipe|mesa|mali|adreno|angle.*intel/i.test(
      rendererName
    );
    this.isLowPowerGPU = integratedGpu || lowMemory;
    this.maxPixelRatio = this.isLowPowerGPU ? 1.15 : 1.5;
    this._currentPixelRatio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    this.renderer.setPixelRatio(this._currentPixelRatio);

    if (this.isLowPowerGPU) {
      document.documentElement.classList.add('perf-lite');
    }
  }

  /**
   * Tanınmayan veya eski tüm bilgisayarlarda bile akıcılığı korumak için
   * canlı kare hızını (FPS) izler; 36 FPS altına inilirse çözünürlük ölçeğini
   * ve cam bulanıklığını hissettirmeden kademeli optimize eder.
   */
  _monitorAdaptivePerformance(rawDelta) {
    if (rawDelta > 0.25) return; // Sekme/pencere duraklamasını yok say
    this._perfFrames++;
    this._perfAccumSec += rawDelta;
    if (this._perfAccumSec < 1.5) return;

    const avgFps = this._perfFrames / this._perfAccumSec;
    this._perfFrames = 0;
    this._perfAccumSec = 0;

    if (avgFps < 36) {
      this._slowStrikes++;
      if (this._slowStrikes >= 2) {
        this._slowStrikes = 0;
        if (!document.documentElement.classList.contains('perf-lite')) {
          document.documentElement.classList.add('perf-lite');
        }
        const nextPr = Math.max(0.85, Number((this._currentPixelRatio - 0.15).toFixed(2)));
        if (nextPr < this._currentPixelRatio - 0.01) {
          this._currentPixelRatio = nextPr;
          this.maxPixelRatio = Math.min(this.maxPixelRatio, nextPr);
          this.renderer.setPixelRatio(this._currentPixelRatio);
          this.renderer.setSize(window.innerWidth, window.innerHeight, false);
        }
        if (this.ambientParticles && avgFps < 26) {
          this.ambientParticles.visible = false;
        }
      }
    } else if (avgFps > 50) {
      this._slowStrikes = 0;
    }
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

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = false;
  }

  _initScene() {
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      38,
      window.innerWidth / window.innerHeight,
      0.1,
      120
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
   * Aktif aktivite sahnesine göre ortak sabit ışıkları konumlandırır (sıfır shader yeniden derleme!).
   */
  setDioramaLights(cfgA = null, cfgB = null) {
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
      this.hemiLight.color.setHex(0xfff4e6);
      this.hemiLight.groundColor.setHex(0x281e1a);
      this.hemiLight.intensity = 0.95;

      this.keyLight.color.setHex(0xfff0dc);
      this.keyLight.intensity = 1.62;

      this.rimLight.color.setHex(0xe5a270);
      this.rimLight.intensity = 1.2;

      this.fillLight.color.setHex(0x9ab4c8);
      this.fillLight.intensity = 0.55;

      this.scene.environmentIntensity = 0.72;
      this.renderer.toneMappingExposure = 1.04;

      this.particleMaterial.color.set('#E9B98A');
      this.particleMaterial.opacity = 0.28;
      this.particleMaterial.blending = THREE.AdditiveBlending;
    } else {
      // Açık sıcak bilim atlası (kağıt/parşömen) ışıklandırması
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xcabca9);
      this.hemiLight.intensity = 1.28;

      this.keyLight.color.setHex(0xfffaf2);
      this.keyLight.intensity = 1.5;

      this.rimLight.color.setHex(0xd48f62);
      this.rimLight.intensity = 0.92;

      this.fillLight.color.setHex(0xc4d4e0);
      this.fillLight.intensity = 0.65;

      this.scene.environmentIntensity = 0.65;
      this.renderer.toneMappingExposure = 1.0;

      this.particleMaterial.color.set('#9E7F65');
      this.particleMaterial.opacity = 0.22;
      this.particleMaterial.blending = THREE.NormalBlending;
    }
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
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.maxPixelRatio));
      this.renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', this._onResize);

    // Sekme arka plana alındığında GPU tüketimini durdur
    this._onVisibility = () => {
      this.isPaused = document.hidden;
      if (!this.isPaused) {
        this.clock.getDelta();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibility);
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

      if (this.ambientParticles) {
        this.ambientParticles.rotation.y = this.elapsedTime * 0.018;
        this.ambientParticles.rotation.x = Math.sin(this.elapsedTime * 0.07) * 0.04;
      }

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
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.renderer.dispose();
  }
}
