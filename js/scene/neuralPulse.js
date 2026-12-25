/**
 * neuralPulse.js
 * ------------------------------------------------------------
 * İnsan Konnektomu (Human Connectome / DTI) estetiğinde, düz mavi çizgi
 * yerine ince örülü akson demetleri ve içinden akan sıvı-ışık biyoelektrik
 * dalgaları:
 *  - Her bağlantı için kalın düz boru YOK: 3 adet saç teli inceliğinde
 *    (0.0021m), ortada organik olarak hafifçe ayrılıp hedef bölgede
 *    birleşen kavisli akson lifi demeti (fascicle)!
 *  - Özel hafif GLSL ShaderMaterial ile lifler sakin hâlde fısıltı gibi
 *    yarı saydam kalır; içlerinden çift tonlu (safir → buz-camgöbeği →
 *    inci beyazı) sıvı biyoelektrik aksiyon potansiyeli dalgaları akar!
 *  - Hedef nişangâhı gibi sert daireler yerine aktif bölge merkezlerinde
 *    yumuşak nefes alan biyoluminesan odak halesi ve lif çevresinde
 *    süzülen zarif mikro-sinaps kıvılcımları.
 *  - Intel UHD 630 dostu: tek paylaşılan hafif shader + tek Points çağrısı!
 */

import * as THREE from 'three';

const FIBERS_PER_LINK = 3;
const MOTES_PER_LINK = 8;
const MAX_LINKS = 10;
const MAX_MOTES = MAX_LINKS * MOTES_PER_LINK;

const FIBER_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FIBER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uFlow;
  uniform float uAudio;
  uniform float uOverload;
  uniform float uPhase;
  uniform float uDark;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uCoreColor;

  varying vec2 vUv;

  void main() {
    float x = vUv.x;

    // Uçlarda pürüzsüz sönümleme (sert kesim yok)
    float edgeFade = smoothstep(0.0, 0.08, x) * smoothstep(1.0, 0.92, x);

    // Monoton entegre edilen uFlow ile SIFIR sıçramalı, kadifemsi kesintisiz sıvı-ışık dalgaları!
    float flow1 = fract(x - uFlow + uPhase);
    float flow2 = fract(x - uFlow + uPhase + 0.50);

    // Uzun, ipeksi kuyruklu yumuşak aksiyon potansiyeli profili
    float d1 = min(flow1, 1.0 - flow1);
    float d2 = min(flow2, 1.0 - flow2);
    float tail1 = exp(-pow(max(0.0001, flow1 * 2.55), 1.45)) * smoothstep(0.75, 0.25, flow1);
    float tail2 = exp(-pow(max(0.0001, flow2 * 2.75), 1.45)) * smoothstep(0.75, 0.25, flow2);
    float head1 = exp(-d1 * d1 * 68.0);
    float head2 = exp(-d2 * d2 * 68.0);

    // Reels aşırı yüklemede hafif gerilimli ritim, diğerlerinde sakin organik akış
    float erratic = 1.0 + uOverload * 0.24 * sin(uTime * 4.5 + uPhase * 7.0 + x * 5.0);
    float pulse = clamp((head1 * 0.95 + tail1 * 0.78 + head2 * 0.85 + tail2 * 0.68) * erratic, 0.0, 1.45);

    // Lif boyunca çift tonlu sofistike renk geçişi
    vec3 baseCol = mix(uColorA, uColorB, 0.28 + 0.62 * x);
    vec3 col = mix(baseCol, uCoreColor, clamp(pulse * 0.62, 0.0, 0.86));
    col *= (1.0 + uAudio * 0.28);

    // Örülü lifler sürekli zarifçe görünür kalır; içinden uzun parlak dalgalar ağırbaşlıca akar
    float baseAlpha = (uDark > 0.5 ? 0.34 : 0.36) + 0.05 * sin(uTime * 1.4 + uPhase * 6.0);
    float pulseAlpha = pulse * (uDark > 0.5 ? 0.64 : 0.56);
    float alpha = clamp((baseAlpha + pulseAlpha) * edgeFade, 0.0, 0.96);

    gl_FragColor = vec4(col, alpha);
  }
`;

export class NeuralPulseSystem {
  constructor(parentGroup, brainModel) {
    this.parentGroup = parentGroup;
    this.brainModel = brainModel;

    this.group = new THREE.Group();
    this.group.renderOrder = 6;
    this.parentGroup.add(this.group);

    this.activeLinks = [];
    this.fiberMeshes = [];
    this.hubNodes = [];

    this.theme = 'dark';
    this.audioEnergy = 0;
    this.calmFactor = 0;
    this.pulseMode = 'harmonic'; // 'harmonic' | 'focused' | 'vital' | 'overload'
    this._flowPhase = 0; // Monoton entegre faz -> hız değişse bile 0 sıçrama / 0 kasma!

    this._moteSprite = this._createSoftMoteSprite();
    this._hubSprite = this._createOrganicHubSprite();
    this._tmpPoint = new THREE.Vector3();
    this._tmpColA = new THREE.Color();
    this._tmpColB = new THREE.Color();
    this._tmpCore = new THREE.Color('#F5FAFF');
    this._tmpCalmA = new THREE.Color('#2B9694');
    this._tmpCalmB = new THREE.Color('#8CF2E4');
    this._tmpWork = new THREE.Color();

    this._initMotePoints();
  }

  _initMotePoints() {
    const positions = new Float32Array(MAX_MOTES * 3);
    const colors = new Float32Array(MAX_MOTES * 3);

    this.moteGeometry = new THREE.BufferGeometry();
    this.moteGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.moteGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.moteGeometry.setDrawRange(0, 0);

    this.moteMaterial = new THREE.PointsMaterial({
      size: 0.046,
      map: this._moteSprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending
    });

    this.motePoints = new THREE.Points(this.moteGeometry, this.moteMaterial);
    this.motePoints.renderOrder = 8;
    this.group.add(this.motePoints);
  }

  _createSoftMoteSprite() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.22, 'rgba(220, 245, 255, 0.85)');
    g.addColorStop(0.55, 'rgba(130, 200, 255, 0.22)');
    g.addColorStop(1.0, 'rgba(90, 170, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Sert hedef dairesi yerine yumuşak, organik biyoluminesan sinaps halesi.
   */
  _createOrganicHubSprite() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;

    const outer = ctx.createRadialGradient(c, c, 2, c, c, c * 0.92);
    outer.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
    outer.addColorStop(0.16, 'rgba(215, 242, 255, 0.58)');
    outer.addColorStop(0.42, 'rgba(130, 205, 255, 0.18)');
    outer.addColorStop(0.75, 'rgba(90, 175, 255, 0.04)');
    outer.addColorStop(1.0, 'rgba(90, 175, 255, 0.0)');
    ctx.fillStyle = outer;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  _getModePalette() {
    const isDark = this.theme === 'dark';
    if (this.pulseMode === 'vital') {
      // Yürüyüş: derin okyanus yeşili -> ferah deniz köpüğü turkuaz
      return {
        colA: isDark ? '#2B9E96' : '#197870',
        colB: isDark ? '#7CEAD8' : '#26A695',
        core: isDark ? '#E8FFF9' : '#166E66'
      };
    }
    if (this.pulseMode === 'overload') {
      // Reels: keskin magenta-kızıl -> parlak mercan-gül uyarısı
      return {
        colA: isDark ? '#C9245B' : '#A81845',
        colB: isDark ? '#FF6B8E' : '#DB2757',
        core: isDark ? '#FFE2EC' : '#B51744'
      };
    }
    if (this.pulseMode === 'focused') {
      // Ders Çalışmak: derin gök-petrol -> parlak camgöbeği + şampanya inci çekirdek
      return {
        colA: isDark ? '#2A7EC4' : '#1B5E96',
        colB: isDark ? '#74D8F8' : '#2688B8',
        core: isDark ? '#FFF6E8' : '#1C6B99'
      };
    }
    // harmonic (Müzik & Varsayılan): derin safir-indigo -> buz-camgöbeği -> inci beyazı!
    return {
      colA: isDark ? '#3B6EE8' : '#2156B8',
      colB: isDark ? '#6ED8FF' : '#2882CC',
      core: isDark ? '#F0FAFF' : '#1D5CA8'
    };
  }

  setTheme(theme) {
    this.theme = theme;
    const isDark = theme === 'dark';
    const blend = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;

    this.moteMaterial.blending = blend;
    this.moteMaterial.opacity = isDark ? 0.90 : 0.80;
    this.moteMaterial.needsUpdate = true;

    for (const f of this.fiberMeshes) {
      f.material.blending = blend;
      f.material.uniforms.uDark.value = isDark ? 1.0 : 0.0;
      f.material.needsUpdate = true;
    }
    for (const h of this.hubNodes) {
      h.glow.material.blending = blend;
      h.glow.material.needsUpdate = true;
    }
    this._syncColors();
  }

  setAudioEnergy(energy) {
    this.audioEnergy = energy;
  }

  setCalmFactor(factor) {
    this.calmFactor = factor;
  }

  setPulseMode(mode = 'harmonic') {
    this.pulseMode = mode;
    this._syncColors();
  }

  setVisible(visible) {
    this.group.visible = Boolean(visible);
  }

  _syncColors() {
    const pal = this._getModePalette();
    this._tmpColA.set(pal.colA);
    this._tmpColB.set(pal.colB);
    this._tmpCore.set(pal.core);

    if (this.calmFactor > 0.01) {
      this._tmpColA.lerp(this._tmpCalmA, this.calmFactor * 0.80);
      this._tmpColB.lerp(this._tmpCalmB, this.calmFactor * 0.80);
    }

    for (const f of this.fiberMeshes) {
      f.material.uniforms.uColorA.value.copy(this._tmpColA);
      f.material.uniforms.uColorB.value.copy(this._tmpColB);
      f.material.uniforms.uCoreColor.value.copy(this._tmpCore);
    }
    for (const h of this.hubNodes) {
      h.glow.material.color.copy(this._tmpColB);
    }
  }

  _clearExisting() {
    for (const f of this.fiberMeshes) {
      this.group.remove(f);
      f.geometry.dispose();
      f.material.dispose();
    }
    for (const h of this.hubNodes) {
      this.group.remove(h.glow);
      h.glow.material.dispose();
    }
    this.fiberMeshes = [];
    this.hubNodes = [];
    this.activeLinks = [];
  }

  /**
   * İki anatomik bölge arasında 3 adet saç teli inceliğinde, organik olarak
   * hafifçe ayrılıp yeniden birleşen kavisli akson lifi demeti (fascicle) örer.
   */
  _buildFascicle(start, end, linkIdx, pal, isDark) {
    const blend = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
    const dir = end.clone().sub(start);
    const len = dir.length();
    if (len < 0.001) return;

    // İki ortogonal yan eksen (lif demetini 3B uzayda zarifçe yaymak için)
    const upRef = Math.abs(dir.y / len) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const sideU = new THREE.Vector3().crossVectors(dir, upRef).normalize();
    const sideV = new THREE.Vector3().crossVectors(dir, sideU).normalize();

    const midBase = start.clone().add(end).multiplyScalar(0.5);
    const radial = midBase.clone().normalize();
    if (radial.lengthSq() < 0.01) radial.set(0, 1, 0);

    const curves = [];

    for (let fi = 0; fi < FIBERS_PER_LINK; fi++) {
      const ang = (fi / FIBERS_PER_LINK) * Math.PI * 2 + linkIdx * 0.7;
      const spread = 0.036 + (fi % 2) * 0.016; // Ortada hafif zarif demet açıklığı
      const archLift = 0.16 + (fi - 1) * 0.025;

      // 5 kontrollü organik S-kavisli akson yolu (uçlarda birleşir, ortada zarifçe açılır!)
      const p1 = start.clone().lerp(end, 0.28)
        .addScaledVector(radial, archLift * 0.72)
        .addScaledVector(sideU, Math.cos(ang) * spread * 0.75)
        .addScaledVector(sideV, Math.sin(ang) * spread * 0.75);

      const p2 = midBase.clone()
        .addScaledVector(radial, archLift)
        .addScaledVector(sideU, Math.cos(ang + 0.55) * spread)
        .addScaledVector(sideV, Math.sin(ang + 0.55) * spread);
      p2.y += 0.03;

      const p3 = start.clone().lerp(end, 0.72)
        .addScaledVector(radial, archLift * 0.72)
        .addScaledVector(sideU, Math.cos(ang + 1.1) * spread * 0.75)
        .addScaledVector(sideV, Math.sin(ang + 1.1) * spread * 0.75);

      const curve = new THREE.CatmullRomCurve3([start.clone(), p1, p2, p3, end.clone()]);
      curves.push(curve);

      // Saç teli inceliğinde lif geometrisi (orta lif çok hafif daha belirgin)
      const radius = fi === 0 ? 0.0024 : 0.0017;
      const geo = new THREE.TubeGeometry(curve, 36, radius, 5, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: FIBER_VERTEX_SHADER,
        fragmentShader: FIBER_FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uFlow: { value: this._flowPhase },
          uAudio: { value: 0 },
          uOverload: { value: 0 },
          uPhase: { value: linkIdx * 0.31 + fi * 0.19 },
          uDark: { value: isDark ? 1.0 : 0.0 },
          uColorA: { value: new THREE.Color(pal.colA) },
          uColorB: { value: new THREE.Color(pal.colB) },
          uCoreColor: { value: new THREE.Color(pal.core) }
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: blend
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 6;
      this.group.add(mesh);
      this.fiberMeshes.push(mesh);
    }

    this.activeLinks.push({
      curves,
      phaseOffset: linkIdx * 0.29,
      speed: 0.38 + (linkIdx % 3) * 0.05
    });
  }

  setPathways(pairs = []) {
    this._clearExisting();
    if (!pairs.length) {
      this.moteGeometry.setDrawRange(0, 0);
      return;
    }

    const pal = this._getModePalette();
    const isDark = this.theme === 'dark';
    const seenPositions = [];

    const addHubIfUnique = (pos) => {
      for (const prev of seenPositions) {
        if (prev.distanceToSquared(pos) < 0.002) return;
      }
      seenPositions.push(pos.clone());
    };

    let linkIdx = 0;
    for (const pair of pairs) {
      if (linkIdx >= MAX_LINKS) break;
      const [fromId, toId] = pair;
      const start = this.brainModel.getCentroid(fromId);
      const end = this.brainModel.getCentroid(toId);

      this._buildFascicle(start, end, linkIdx++, pal, isDark);
      addHubIfUnique(start);
      addHubIfUnique(end);

      // Temporal lob iki yarıkürede simetrik -> işitme demetini sol yarıkürede de zarifçe ör!
      if ((fromId === 'temporal' || toId === 'temporal') && linkIdx < MAX_LINKS) {
        const sMir = start.clone();
        const eMir = end.clone();
        if (fromId === 'temporal') sMir.x = -sMir.x;
        if (toId === 'temporal') eMir.x = -eMir.x;
        this._buildFascicle(sMir, eMir, linkIdx++, pal, isDark);
        addHubIfUnique(sMir);
        addHubIfUnique(eMir);
      }
    }

    // Aktif bölge düğümlerinde sert halka yerine yumuşak, nefes alan organik biyoluminesan odak
    const blend = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
    seenPositions.forEach((pos, idx) => {
      const hMat = new THREE.SpriteMaterial({
        map: this._hubSprite,
        color: new THREE.Color(pal.colB),
        transparent: true,
        opacity: isDark ? 0.65 : 0.48,
        depthTest: false,
        depthWrite: false,
        blending: blend
      });
      const glow = new THREE.Sprite(hMat);
      glow.position.copy(pos);
      glow.scale.setScalar(0.14);
      glow.renderOrder = 7;
      this.group.add(glow);
      this.hubNodes.push({ glow, phase: idx * 0.95 });
    });

    this.moteGeometry.setDrawRange(0, this.activeLinks.length * MOTES_PER_LINK);
  }

  update(delta, elapsedTime) {
    if (!this.activeLinks.length || !this.group.visible) return;

    const isOverload = this.pulseMode === 'overload';
    const isVital = this.pulseMode === 'vital';
    const isFocused = this.pulseMode === 'focused';
    const isDark = this.theme === 'dark';

    this._syncColors();

    // Ağırbaşlı, sakin ve gözle rahatça takip edilen akış hızları (monoton faz entegrasyonu -> 0 kasma!)
    const modeSpeed = isOverload ? 0.34 : isVital ? 0.14 : isFocused ? 0.18 : 0.21;
    const speedEff =
      modeSpeed * (1.0 + this.audioEnergy * 0.22) * (1.0 - this.calmFactor * 0.30);
    const safeDt = Math.min(Math.max(delta || 0.016, 0), 0.05);
    this._flowPhase = (this._flowPhase + safeDt * speedEff) % 1000.0;

    // 1. Örülü akson liflerinin içinden akan GLSL biyoelektrik dalgalarını güncelle
    for (const f of this.fiberMeshes) {
      const u = f.material.uniforms;
      u.uTime.value = elapsedTime;
      u.uFlow.value = this._flowPhase;
      u.uAudio.value = this.audioEnergy;
      u.uOverload.value = isOverload ? 1.0 : 0.0;
    }

    // 2. Sürekli görünür, yumuşak nefes alan sinaps düğüm haleleri
    for (const hub of this.hubNodes) {
      const freq = isOverload ? 2.6 : isVital ? 1.0 : isFocused ? 1.3 : 1.5;
      const breath = 0.5 + 0.5 * Math.sin(elapsedTime * freq + hub.phase);
      const sz = 0.125 + breath * (isOverload ? 0.040 : 0.026) + this.audioEnergy * 0.022;
      hub.glow.scale.setScalar(sz);
      hub.glow.material.opacity = (0.58 + breath * 0.28) * (isDark ? 1.0 : 0.76);
    }

    // 3. Lif demeti boyunca ağırbaşlıca süzülen zarif mikro-sinaps kıvılcımları
    const posAttr = this.moteGeometry.getAttribute('position');
    const colAttr = this.moteGeometry.getAttribute('color');
    this.moteMaterial.size = (isOverload ? 0.050 : 0.045) + this.audioEnergy * 0.014;

    let writeIdx = 0;
    for (let li = 0; li < this.activeLinks.length; li++) {
      const link = this.activeLinks[li];
      for (let m = 0; m < MOTES_PER_LINK; m++) {
        const curve = link.curves[m % link.curves.length];
        let t = (this._flowPhase * (0.90 + (m % 3) * 0.06) + link.phaseOffset + m / MOTES_PER_LINK) % 1;
        if (t < 0) t += 1;

        curve.getPointAt(t, this._tmpPoint);
        const drift = Math.sin(elapsedTime * 1.6 + m * 1.7 + li) * 0.006;
        posAttr.setXYZ(
          writeIdx,
          this._tmpPoint.x + drift,
          this._tmpPoint.y + Math.cos(elapsedTime * 1.4 + m) * 0.005,
          this._tmpPoint.z - drift
        );

        const env = Math.sin(t * Math.PI);
        const br = (0.42 + 0.58 * env) * (0.80 + 0.20 * Math.sin(elapsedTime * 2.2 + m * 1.4));
        this._tmpWork.copy(this._tmpColB).lerp(this._tmpCore, 0.45 + 0.35 * env);
        colAttr.setXYZ(
          writeIdx,
          Math.min(1, this._tmpWork.r * br),
          Math.min(1, this._tmpWork.g * br),
          Math.min(1, this._tmpWork.b * br)
        );
        writeIdx++;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }
}
