/**
 * brainModel.js
 * ------------------------------------------------------------
 * Gerçek insan MRI dış pial yüzeyi (lh.pial + rh.pial, 196K üçgen) +
 * ayrı Serebellum (44K üçgen) + Beyin Sapı (8K üçgen).
 *
 * Yakınlaştırmada bile sıfır bulanıklık ve sinematik medikal 3D
 * kalitesi için:
 *  - MeshPhysicalMaterial (clearcoat + sheen + PMREM stüdyo yansıması)
 *  - Dış zarf derinliğine dayalı lekesiz sulkus gölgelendirmesi (AO)
 *  - Piksel başına sonsuz çözünürlüklü 3D FBM doku mikro-kabartısı &
 *    çok ince organik kılcal doku detayları
 *  - Serebellum için 3D ışık-gölge kabartmalı ince yatay folia çizgileri
 *  - İç Limbik Sistem (limbic.glb) başlangıçta tamamen gizlidir.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LOBES_DATA, LOBES_ORDER } from '../data/lobesData.js?v=v25';

const CEREBRAL_LOBES = ['frontal', 'parietal', 'temporal', 'occipital'];

const ANATOMICAL_CENTROIDS = {
  frontal: new THREE.Vector3(0.0, 0.24, 0.50),
  parietal: new THREE.Vector3(0.0, 0.48, -0.22),
  temporal: new THREE.Vector3(0.48, -0.18, -0.02),
  occipital: new THREE.Vector3(0.0, 0.04, -0.74),
  cerebellum: new THREE.Vector3(0.0, -0.44, -0.48),
  brainstem: new THREE.Vector3(0.0, -0.52, -0.18),
  limbic: new THREE.Vector3(0.0, -0.06, 0.04)
};

// GLSL ultra-hafif, Intel UHD 630 dostu 3D Value Noise + 2-oktav FBM + tek-geçişli kılcal doku
const GLSL_ORGANIC_NOISE = `
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float vnoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i);
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);

  return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}

float fbm2(vec3 p) {
  return vnoise3(p) * 0.64 + vnoise3(p * 2.13 + 3.7) * 0.36;
}
`;

export class BrainModel {
  constructor(scene, sceneManager) {
    this.scene = scene;
    this.sceneManager = sceneManager;

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.cerebrumMesh = null;
    this.cerebrumDepthShell = null;
    this.cerebellumMesh = null;
    this.brainstemMesh = null;
    this.limbicMesh = null;

    this.cerebrumUniforms = null;
    this.cerebellumUniforms = null;
    this.brainstemUniforms = null;

    this.regionCentroids = {};
    this.regionStates = {};

    this.theme = 'dark';
    this.activeRegions = new Set();
    this.hoveredRegion = null;
    this.translucentCortex = false;
    this.outerOpacity = 1.0;
    this.limbicOpacity = 0.0;

    this.audioEnergy = 0;
    this.calmFactor = 0;
    this.targetCalmFactor = 0;
    this.harmonicFactor = 0;
    this.targetHarmonicFactor = 0;
    this.focusedFactor = 0;
    this.targetFocusedFactor = 0;
    this.overloadFactor = 0;
    this.targetOverloadFactor = 0;
    this.fatigueFactor = 0;
    this.targetFatigueFactor = 0;
    this.breathScaleOffset = 0;

    // Beynin içine dalış geçişi (DiveTransition) ölçek & görünürlük durumu
    this._diveAlpha = 1.0;
    this._diveScale = 1.0;
    this._diveRotY = 0;
    this._diveOffset = new THREE.Vector3();

    // Sağ bilgi paneliyle ferah boşluk bırakan dengeli ölçek
    this._brainScale = 0.78;
    this._tmpLocalPt = new THREE.Vector3();
    this._tmpColor = new THREE.Color();
    this._tmpCalmColor = new THREE.Color('#5FB5A6');

    for (const id of LOBES_ORDER) {
      this.regionStates[id] = {
        activeCurrent: 0,
        hoverCurrent: 0
      };
      this.regionCentroids[id] = ANATOMICAL_CENTROIDS[id]
        .clone()
        .multiplyScalar(this._brainScale);
    }
  }

  async load(modelUrl = './assets/models/brain.glb?v=opt1', onProgress = null) {
    const gltfLoader = new GLTFLoader();

    const outerGltf = await new Promise((resolve, reject) => {
      gltfLoader.load(
        modelUrl,
        resolve,
        (xhr) => {
          if (onProgress && xhr.lengthComputable) {
            onProgress(Math.min(82, Math.round((xhr.loaded / xhr.total) * 82)));
          }
        },
        reject
      );
    });

    this._setupOuterMRIBrain(outerGltf.scene);

    try {
      const limbicGltf = await new Promise((resolve, reject) => {
        gltfLoader.load('./assets/models/limbic.glb?v=hd6', resolve, undefined, reject);
      });
      this._setupInnerLimbicCore(limbicGltf.scene);
    } catch (err) {
      console.warn('İç limbik çekirdek yüklenemedi:', err);
    }

    if (onProgress) onProgress(100);
    this.setTheme(this.theme);

    return {
      centroids: this.regionCentroids,
      meshes: [this.cerebrumMesh, this.cerebellumMesh, this.brainstemMesh, this.limbicMesh].filter(Boolean)
    };
  }

  _setupOuterMRIBrain(loadedScene) {
    loadedScene.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;
      const part = child.userData?.part || child.name;
      const geo = child.geometry.clone();
      geo.computeBoundingSphere();

      if (part === 'cerebrum') {
        const mat = this._createCerebrumMaterial();
        this.cerebrumMesh = new THREE.Mesh(geo, mat);
        this.cerebrumMesh.name = 'mri_cerebrum';
        this.cerebrumMesh.scale.setScalar(this._brainScale);
        this.cerebrumMesh.renderOrder = 4;
        this.rootGroup.add(this.cerebrumMesh);

        // X-Ray ("İç Yapı") için tek-yüzey cam derinlik ön-geçişi (depth pre-pass):
        // transparent: true ile limbicMesh (order=1) SONRASINDA, cerebrumMesh (order=4)
        // ÖNCESİNDE çalışır -> 196K kıvrımın üst üste binip bozulmasını %100 engeller!
        const depthShellMat = new THREE.MeshBasicMaterial({
          transparent: true,
          colorWrite: false,
          depthWrite: true,
          depthTest: true,
          side: THREE.FrontSide,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1
        });
        this.cerebrumDepthShell = new THREE.Mesh(geo, depthShellMat);
        this.cerebrumDepthShell.name = 'mri_cerebrum_depth_shell';
        this.cerebrumDepthShell.scale.setScalar(this._brainScale);
        this.cerebrumDepthShell.renderOrder = 3;
        this.cerebrumDepthShell.visible = false;
        this.rootGroup.add(this.cerebrumDepthShell);
      } else if (part === 'cerebellum') {
        const mat = this._createPartMaterial('cerebellum', true);
        this.cerebellumMesh = new THREE.Mesh(geo, mat);
        this.cerebellumMesh.name = 'mri_cerebellum';
        this.cerebellumMesh.scale.setScalar(this._brainScale);
        this.cerebellumMesh.renderOrder = 2;
        this.rootGroup.add(this.cerebellumMesh);
      } else if (part === 'brainstem') {
        // MRI referans sınır kutusuna (refBox) milimetrik hizalanmış, 3 anatomik bölümlü
        // (Orta Beyin / Pons + Orta Serebellar Pedinküller / Medulla Oblongata) heykelsi beyin sapı!
        geo.computeBoundingBox();
        const anatStemGeo = this._buildAnatomicalBrainstemGeometry(geo.boundingBox);
        const mat = this._createPartMaterial('brainstem', false);
        this.brainstemMesh = new THREE.Mesh(anatStemGeo, mat);
        this.brainstemMesh.name = 'mri_brainstem';
        this.brainstemMesh.scale.setScalar(this._brainScale);
        this.brainstemMesh.renderOrder = 2;
        this.rootGroup.add(this.brainstemMesh);
      }
    });
  }

  /**
   * Nöroanatomi atlası (Gray's Anatomy / Netter) oranlarına göre tek parça,
   * kesintisiz ve anatomik yüzey detaylı 3B insan beyin sapı üretir:
   *  - Üst (t ∈ [0.76, 1.00]): Orta Beyin (Mesencephalon) — önde iki serebral pedinkül
   *    (crus cerebri) + interpedinküler fossa, arkada 4'lü tektum (superior & inferior kollikulus).
   *  - Orta (t ∈ [0.44, 0.76]): Pons — karakteristik ön transvers şişkinlik, orta baziler oluk
   *    (sulcus basilaris) ve beyinciğe uzanan orta serebellar pedinküller (brachium pontis).
   *  - Alt (t ∈ [0.14, 0.44]): Medulla Oblongata — pontomedüller oluk, önde piramitler &
   *    anterior median fissür, yanlarda oliver kabartılar (oliva), altta servikal omurilik geçişi.
   */
  _buildAnatomicalBrainstemGeometry(refBox) {
    const cx = (refBox.min.x + refBox.max.x) * 0.5;
    const cz = (refBox.min.z + refBox.max.z) * 0.5;
    const refH = Math.max(0.32, refBox.max.y - refBox.min.y);
    const refW = Math.max(0.16, refBox.max.x - refBox.min.x);
    const refD = Math.max(0.16, refBox.max.z - refBox.min.z);

    // Alt servikal geçişi hafifçe doğal uzatırken üst sınırı diensefalona tam kenetle
    const yBot = refBox.min.y - refH * 0.08;
    const yTop = refBox.max.y + refH * 0.02;
    const totalH = yTop - yBot;
    const baseRx = refW * 0.34;
    const baseRz = refD * 0.34;

    const uSegs = 72; // Çevresel çözünürlük (piramit, oliva, kollikulus & baziler oluk net!)
    const vSegs = 68; // Dikey çözünürlük (pontomedüller & superior pontin oluklar net!)
    const ringVerts = uSegs + 1;

    const positions = [];
    const colors = [];
    const uvs = [];
    const indices = [];

    const gauss = (x, mu, sigma) => {
      const d = (x - mu) / sigma;
      return Math.exp(-0.5 * d * d);
    };
    const clamp01 = (v) => Math.max(0, Math.min(1, v));

    // Merkez eksen eğrisi: gerçek beyin sapı alttan üste doğru hafifçe öne (+Z) eğimlidir
    const axisZ = (t) => {
      const tilt = (t - 0.5) * refD * 0.42;
      const ponsFwd = gauss(t, 0.61, 0.14) * refD * 0.12;
      const cordBack = gauss(t, 0.05, 0.14) * -refD * 0.06;
      return cz + tilt + ponsFwd + cordBack;
    };

    for (let iv = 0; iv <= vSegs; iv++) {
      const t = iv / vSegs; // 0 = servikal omurilik geçişi, 1 = orta beyin üst sınırı
      const y = yBot + t * totalH;
      const az = axisZ(t);

      // Uçlarda pürüzsüz kapalı kubbe (sıfır keskin kesik uç!)
      const capBottom = Math.min(1, Math.pow(t / 0.035, 0.55));
      const capTop = Math.min(1, Math.pow((1 - t) / 0.035, 0.55));
      const capMul = iv === 0 || iv === vSegs ? 0.002 : Math.min(capBottom, capTop);

      // Bölgesel temel en (rx) ve derinlik (rz) profili (Gray's Anatomy oranları)
      const cordProf = 0.56 + 0.12 * clamp01(t / 0.16);
      const medWiden = gauss(t, 0.34, 0.15) * 0.32;
      const ponsEnv = gauss(t, 0.60, 0.125);
      const midEnv = gauss(t, 0.88, 0.11);

      // Keskin ama organik anatomik geçiş olukları
      const pmSulcus = gauss(t, 0.445, 0.024); // Pontomedüller oluk
      const spSulcus = gauss(t, 0.765, 0.022); // Superior pontin oluk

      const rxBase = baseRx * (cordProf + medWiden + ponsEnv * 0.66 + midEnv * 0.34 - pmSulcus * 0.12 - spSulcus * 0.10);
      const rzBase = baseRz * (cordProf * 0.90 + medWiden * 0.82 + ponsEnv * 0.56 + midEnv * 0.24 - pmSulcus * 0.14 - spSulcus * 0.10);

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        // theta = 0 -> +Z (ön/ventral), +PI/2 -> +X (sağ), PI -> -Z (arka/dorsal)
        const theta = u * Math.PI * 2;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const absSin = Math.abs(sinT);
        // Ön ve arka maskeler
        const frontMask = Math.max(0, cosT);
        const backMask = Math.max(0, -cosT);

        // Açısal mesafe yardımcı fonksiyonu (radyan)
        const angDiff = (a, b) => {
          let d = a - b;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          return d;
        };

        let rModX = 0;
        let rModZ = 0;
        let aoVal = 0.76; // Vertex color R kanalı: sulkus & anatomik kabartı derinliği

        // === 1. MEDULLA OBLONGATA & SERVİKAL GEÇİŞ (t ∈ [0.00, 0.45]) ===
        const medZone = gauss(t, 0.29, 0.13);
        const lowerZone = clamp01(1 - (t - 0.10) / 0.35);

        // Anterior median fissür (ön orta dikey oluk)
        const antMidline = gauss(angDiff(theta, 0), 0, 0.16);
        const antFissure = antMidline * (medZone * 0.18 + lowerZone * 0.08);
        rModZ -= antFissure;
        aoVal -= antFissure * 1.45;

        // Çift ön piramitler (Pyramids — theta ≈ ±0.38 rad)
        const pyrAng = gauss(Math.abs(angDiff(theta, 0)), 0.38, 0.20);
        const pyramids = pyrAng * gauss(t, 0.29, 0.115) * 0.22;
        rModZ += pyramids;
        aoVal += pyramids * 0.42;

        // Çift yan oliver cisimcikler (Olives — theta ≈ ±0.92 rad, üst medulla)
        const oliveAng = gauss(Math.abs(angDiff(theta, 0)), 0.92, 0.19);
        const olives = oliveAng * gauss(t, 0.34, 0.068) * 0.21;
        rModX += olives * 0.85;
        rModZ += olives * 0.45;
        aoVal += olives * 0.40;
        // Preoliver oluk (piramit ile oliva arası ince çizgi)
        const preOlive = gauss(Math.abs(angDiff(theta, 0)), 0.65, 0.09) * gauss(t, 0.33, 0.075) * 0.09;
        rModZ -= preOlive;
        aoVal -= preOlive * 1.4;

        // Arka median sulkus & dördüncü ventrikül tabanı hafif düzleşmesi
        const postMid = gauss(angDiff(theta, Math.PI), 0, 0.17);
        const postSulcus = postMid * (lowerZone * 0.10 + medZone * 0.08);
        rModZ -= postSulcus;
        aoVal -= postSulcus * 1.2;

        // === 2. PONS & ORTA SEREBELLAR PEDİNKÜLLER (t ∈ [0.44, 0.77]) ===
        // Belirgin yuvarlak ön pons karnı (+Z çıkıntı)
        const ponsBelly = Math.pow(frontMask, 1.35) * ponsEnv * 0.48;
        rModZ += ponsBelly;
        aoVal += ponsBelly * 0.32;

        // Pons orta çizgisindeki baziler arter oluğu (Sulcus basilaris)
        const basilarGroove = gauss(angDiff(theta, 0), 0, 0.21) * ponsEnv * 0.15;
        rModZ -= basilarGroove;
        aoVal -= basilarGroove * 1.55;

        // Ponsun iki yanında beyinciğe (-Z, ±X) uzanan Orta Serebellar Pedinküller (Brachium pontis)
        const mcpAng = gauss(Math.abs(angDiff(theta, Math.PI)), 1.02, 0.34); // theta ≈ ±2.12 rad (arka-yan)
        const mcpEnv = gauss(t, 0.59, 0.105);
        const mcpBridge = mcpAng * mcpEnv * 0.56;
        rModX += mcpBridge * 0.78;
        rModZ += mcpBridge * 0.82;
        aoVal += mcpBridge * 0.16;

        // Pontomedüller & superior pontin oluk derinleştirmesi (ön ve yanlarda net!)
        const pmFront = pmSulcus * (0.35 + 0.65 * frontMask);
        const spFront = spSulcus * (0.35 + 0.65 * frontMask);
        rModZ -= (pmFront * 0.16 + spFront * 0.13);
        aoVal -= (pmFront * 0.46 + spFront * 0.40);

        // === 3. ORTA BEYİN / MESENCEPHALON (t ∈ [0.76, 1.00]) ===
        // Önde yukarı doğru açılan çift Serebral Pedinkül (Crus cerebri — theta ≈ ±0.64 rad)
        const crusAng = gauss(Math.abs(angDiff(theta, 0)), 0.62, 0.28);
        const crusEnv = gauss(t, 0.89, 0.095);
        const crus = crusAng * crusEnv * 0.34;
        rModX += crus * 0.68;
        rModZ += crus * 0.76;
        aoVal += crus * 0.34;

        // İki serebral pedinkül arasındaki derin İnterpedinküler Fossa (theta = 0)
        const ipFossa = gauss(angDiff(theta, 0), 0, 0.26) * crusEnv * 0.30;
        rModZ -= ipFossa;
        aoVal -= ipFossa * 1.35;

        // Arkada Tektum / Corpora Quadrigemina (2 üst + 2 alt kollikulus kabartısı!)
        const colAng = gauss(Math.abs(angDiff(theta, Math.PI)), 0.42, 0.22);
        const infCol = colAng * gauss(t, 0.815, 0.036) * 0.22;
        const supCol = colAng * gauss(t, 0.905, 0.038) * 0.24;
        const colMidGroove = gauss(angDiff(theta, Math.PI), 0, 0.13) * gauss(t, 0.86, 0.08) * 0.10;
        rModZ += (infCol + supCol - colMidGroove);
        aoVal += (infCol + supCol) * 0.50 - colMidGroove * 1.3;

        // Arka pons / dördüncü ventrikül tavanı altında hafif içbükey geçiş
        const fourthVent = Math.pow(backMask, 1.8) * gauss(t, 0.58, 0.12) * 0.10;
        rModZ -= fourthVent;
        aoVal -= fourthVent * 0.6;

        // Hafif organik yüzey varyasyonu (aşırı geometrik görünümü kırar)
        const subtleRipple = Math.sin(t * 42.0 + theta * 2.0) * 0.008 * ponsEnv;

        const rx = Math.max(0.002, (rxBase * (1 + rModX + subtleRipple)) * capMul);
        const rz = Math.max(0.002, (rzBase * (1 + rModZ + subtleRipple)) * capMul);

        // Serebral pedinküller üstte hafifçe dışa (laterale) açılır
        const peduncleSpread = crus * baseRx * 0.32 * Math.sign(sinT || 1);

        const vx = cx + sinT * rx + peduncleSpread * capMul;
        const vz = az + cosT * rz;

        positions.push(vx, y, vz);
        const cVal = clamp01(aoVal);
        colors.push(cVal, cVal, cVal);
        uvs.push(u, t);
      }
    }

    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * ringVerts + iu;
        const b = a + 1;
        const c = (iv + 1) * ringVerts + iu;
        const d = c + 1;
        indices.push(a, b, d);
        indices.push(a, d, c);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    return geom;
  }

  /**
   * Intel UHD 630 için 4x hızlandırılmış yüksek kaliteli medikal PBR materyali:
   * MeshStandardMaterial + PMREM stüdyo yansıması + 4-örnekli ortak 3D gürültü
   * (hem renk hem mikro-kabartı aynı gürültüden üretilir -> aynı netlik, 4x az GPU yükü!).
   */
  _createCerebrumMaterial() {
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: 0.40,
      metalness: 0.0,
      envMapIntensity: 0.90,
      vertexColors: true,
      // transparent: true başlangıçta derlenir (#define OPAQUE eklenmez!) ->
      // "İç Yapı" X-ray geçişinde 0 ms shader derleme + gerçek cam şeffaflığı!
      transparent: true,
      opacity: 1.0,
      depthWrite: true
    });

    const uniforms = {
      uTime: { value: 0 },
      uAudio: { value: 0 },
      uCalm: { value: 0 },
      uHarmonic: { value: 0 },
      uFocused: { value: 0 },
      uOverload: { value: 0 },
      uFatigue: { value: 0 },
      uTranslucent: { value: 0 },
      uIsDark: { value: 1 },
      uAnyActive: { value: 0 },
      uActiveWeights: { value: [0, 0, 0, 0] },
      uHoverWeights: { value: [0, 0, 0, 0] },
      uLobeColors: {
        value: CEREBRAL_LOBES.map((id) => new THREE.Color(LOBES_DATA[id].colorDark))
      },
      uSulcusColor: { value: new THREE.Color('#340E13') },
      uMidColor: { value: new THREE.Color('#D56A75') },
      uGyrusColor: { value: new THREE.Color('#EE9EA7') },
      uCapillaryColor: { value: new THREE.Color('#8E2B38') },
      uCalmColor: { value: new THREE.Color('#4BC9C4') },
      uBlueTint: { value: new THREE.Color('#54B2FF') },
      uRimColor: { value: new THREE.Color('#FFD2D8') }
    };

    this.cerebrumUniforms = uniforms;

    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          varying vec3 vAnatPos;
          varying float vSulcus;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vAnatPos = position;
          #ifdef USE_COLOR
            vSulcus = color.r;
          #else
            vSulcus = 0.7;
          #endif
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform float uTime;
          uniform float uAudio;
          uniform float uCalm;
          uniform float uHarmonic;
          uniform float uFocused;
          uniform float uOverload;
          uniform float uFatigue;
          uniform float uTranslucent;
          uniform float uIsDark;
          uniform float uAnyActive;
          uniform float uActiveWeights[4];
          uniform float uHoverWeights[4];
          uniform vec3 uLobeColors[4];
          uniform vec3 uSulcusColor;
          uniform vec3 uMidColor;
          uniform vec3 uGyrusColor;
          uniform vec3 uCapillaryColor;
          uniform vec3 uCalmColor;
          uniform vec3 uBlueTint;
          uniform vec3 uRimColor;
          varying vec3 vAnatPos;
          varying float vSulcus;

          ${GLSL_ORGANIC_NOISE}

          void computeCerebralLobes(vec3 p, out float w[4]) {
            float ax = abs(p.x);
            float y = p.y;
            float z = p.z;

            // 2: Temporal Lob — Sylvius yarığı altında, iki yan yarıküre
            float sylvianY = -0.02 - 0.42 * z;
            float tY = smoothstep(sylvianY + 0.06, sylvianY - 0.06, y);
            float tX = smoothstep(0.19, 0.31, ax);
            float tZ = smoothstep(-0.58, -0.42, z) * smoothstep(0.45, 0.30, z);
            float wTemporal = clamp(tY * tX * tZ, 0.0, 1.0);

            float rest = 1.0 - wTemporal;

            // 0: Frontal Lob — Santral sulkusun önünde
            float centralPlane = z + 0.38 * y - 0.14;
            float wFrontal = rest * smoothstep(-0.06, 0.06, centralPlane);

            float back = clamp(rest - wFrontal, 0.0, 1.0);

            // 3: Oksipital Lob — Parieto-oksipital sulkusun arkasında
            float occPlane = (z - 0.50 * y) + 0.54;
            float wOccipital = back * smoothstep(0.06, -0.06, occPlane);

            // 1: Parietal Lob
            float wParietal = clamp(back - wOccipital, 0.0, 1.0);

            w[0] = wFrontal;
            w[1] = wParietal;
            w[2] = wTemporal;
            w[3] = wOccipital;
          }
          `
        )
        .replace(
          '#include <color_fragment>',
          `
          // Intel UHD 630 dostu 4-örnekli yüksek netlikli organik doku & ince kılcal alanları
          float fbmMacro = vnoise3(vAnatPos * 12.0);
          float fbmFine = fbm2(vAnatPos * 42.0);
          float capNoise = vnoise3(vAnatPos * 16.5 + vec3(fbmMacro * 1.4, -fbmMacro * 1.1, fbmMacro * 0.9));
          float caps = pow(1.0 - abs(capNoise * 2.0 - 1.0), 9.0);

          // Sulkus derinliğini ince organik gürültüyle keskinleştir
          float ao = clamp(vSulcus + (fbmMacro - 0.5) * 0.045, 0.0, 1.0);
          float crevice = smoothstep(0.03, 0.44, ao);
          float crown = smoothstep(0.36, 0.94, ao);

          // Referans görseldeki zengin, canlı gül-mercan pembe + derin bordo sulkuslar
          vec3 tissueColor = mix(uSulcusColor, uMidColor, crevice);
          tissueColor = mix(tissueColor, uGyrusColor, crown);

          // Doğal canlı biyolojik doku derinliği
          tissueColor *= 0.92 + 0.14 * fbmMacro;
          tissueColor *= 0.95 + 0.09 * fbmFine;

          // Zarif, piksel keskinliğinde ince kılcal damar izleri
          float capMask = caps * (0.28 + 0.62 * (1.0 - crown)) * smoothstep(0.02, 0.15, ao);
          tissueColor = mix(tissueColor, uCapillaryColor, clamp(capMask * 0.60, 0.0, 0.46));

          float lobeW[4];
          computeCerebralLobes(vAnatPos, lobeW);

          float activeMask = 0.0;
          float hoverMask = 0.0;
          vec3 activeTint = vec3(0.0);
          vec3 hoverTint = vec3(0.0);

          for (int i = 0; i < 4; i++) {
            float a = lobeW[i] * uActiveWeights[i];
            float h = lobeW[i] * uHoverWeights[i];
            activeMask += a;
            hoverMask += h;
            activeTint += uLobeColors[i] * a;
            hoverTint += uLobeColors[i] * h;
          }

          activeMask = clamp(activeMask, 0.0, 1.0);
          hoverMask = clamp(hoverMask, 0.0, 1.0);

          if (activeMask > 0.001) activeTint /= activeMask;
          if (hoverMask > 0.001) hoverTint /= hoverMask;

          vec3 effectiveTint = mix(activeTint, uBlueTint, uHarmonic * 0.78);
          effectiveTint = mix(effectiveTint, uCalmColor, uCalm * 0.68);
          // Reels aşırı uyarım: keskin kırmızı-mor dopamin dalgası
          vec3 overloadCol = vec3(0.95, 0.24, 0.42);
          effectiveTint = mix(effectiveTint, overloadCol, uOverload * 0.65);

          // Reels 3. aşama: Frontal lob yorgunluğu (soğuk soluk mor-gri titreşimli sönükleşme!)
          float frontalFatigueMask = lobeW[0] * uFatigue;
          vec3 fatigueTint = vec3(0.46, 0.42, 0.62);
          float fatigueFlicker = 0.72 + 0.28 * sin(uTime * 5.2 + vAnatPos.x * 6.0);
          effectiveTint = mix(effectiveTint, fatigueTint * fatigueFlicker, frontalFatigueMask * 0.85);

          // Açık temada seçili lobu çevre dokudan ilk bakışta ayır: pasif lobları nazikçe yumuşat,
          // seçili lobu zengin doygun renk + sulkus sınır konturuyla belirgin biçimde öne çıkar!
          float isLight = 1.0 - uIsDark;
          float passiveMask = clamp(1.0 - activeMask, 0.0, 1.0) * uAnyActive * (1.0 - uTranslucent);
          float luma = dot(tissueColor, vec3(0.299, 0.587, 0.114));
          vec3 mutedTissue = mix(tissueColor, vec3(luma) * vec3(1.03, 0.96, 0.94), isLight * 0.48 + uIsDark * 0.16);
          vec3 baseTissue = mix(tissueColor, mutedTissue, passiveMask);

          // Lob geçiş sınırında net, ince kontur bandı (yalnızca renge bağlı kalmayan mimari seçim vurgusu!)
          float lobeEdgeBand = smoothstep(0.06, 0.46, activeMask) * smoothstep(0.94, 0.50, activeMask);

          float activeTintAmt = activeMask * (uIsDark > 0.5 ? 0.56 : 0.84) * (1.0 - uTranslucent * 0.32);
          vec3 richActiveCol = mix(tissueColor * (isLight > 0.5 ? 0.86 : 1.0), effectiveTint, isLight > 0.5 ? 0.86 : 0.78);
          // Koyu sulkus oluklarını seçili lobun kendi derin tonuyla koru (kıvrımlar açık modda da jilet gibi!)
          vec3 activeShaded = richActiveCol * mix(0.46, 1.06, crevice);
          vec3 finalBase = mix(baseTissue, activeShaded, activeTintAmt);
          // Seçili lob sınırına ince koyu-doygun kontur çizgisi
          finalBase = mix(finalBase, effectiveTint * (isLight > 0.5 ? 0.55 : 1.15), lobeEdgeBand * (isLight > 0.5 ? 0.62 : 0.25) * (1.0 - uTranslucent));
          // Üzerine gelme (hover) seçili durumdan net biçimde ayrışır: hafif parlak önizleme tonu
          float hoverOnly = clamp(hoverMask * (1.0 - activeMask * 0.85), 0.0, 1.0);
          finalBase = mix(finalBase, mix(hoverTint, vec3(1.0), isLight * 0.18), hoverOnly * (isLight > 0.5 ? 0.34 : 0.24));

          // "İç Yapı" X-ray cam modunda da beynin doğal canlı rengini koruyup hafif mavimsi cam parıltısı ekle
          vec3 glassBase = mix(tissueColor * 0.85, vec3(0.48, 0.76, 0.98), 0.32);
          finalBase = mix(finalBase, glassBase, uTranslucent * 0.34);

          diffuseColor.rgb = finalBase;
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          // Sulkus içi mat, girüs tepeleri yumuşak canlı saten (mikro gürültüyle kırılmış!)
          roughnessFactor = clamp(mix(0.88, 0.38, crown) + (fbmFine - 0.5) * 0.10, 0.26, 0.95);
          `
        )
        // Önceden hesaplanan doku gürültüsünü paylaşan ultra-hızlı mikro-kabartı normali (ekstra gürültü maliyeti 0!)
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          float microHeight = fbmMacro * 0.45 + fbmFine * 0.55 - capMask * 0.24;
          vec3 dPosX = dFdx(vViewPosition);
          vec3 dPosY = dFdy(vViewPosition);
          float dBdx = dFdx(microHeight);
          float dBdy = dFdy(microHeight);
          vec3 r1 = cross(dPosY, normal);
          vec3 r2 = cross(normal, dPosX);
          float det = dot(dPosX, r1);
          if (abs(det) > 1e-6) {
            vec3 surfGrad = sign(det) * (dBdx * r1 + dBdy * r2);
            normal = normalize(normal - surfGrad * 0.13 * crevice);
          }
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>

          vec3 viewDir = normalize(vViewPosition);
          float ndotv = clamp(abs(dot(normalize(normal), viewDir)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.5);

          // Organik yüzey altı sıcak pembe ışık yayılımı (subsurface wrap)
          float sssWrap = pow(clamp(1.0 - ndotv * 0.62, 0.0, 1.0), 2.1) * crevice;
          vec3 sssTint = vec3(0.90, 0.34, 0.40);

          // === AKTİVİTEYE ÖZGÜ, BİLİMSEL VE ABARTISIZ KORTİKAL ETKİ DALGALARI ===
          // 1. Müzik (uHarmonic): İki yan Temporal işitme korteksinden ritimle yayılan sıcak akustik halkalar!
          float distTemp = length(vec3(abs(vAnatPos.x) - 0.48, vAnatPos.y + 0.14, vAnatPos.z + 0.02));
          float musicWave = pow(max(0.0001, 0.5 + 0.5 * sin(distTemp * 13.0 - uTime * 3.8)), 2.6);

          // 2. Ders Çalışma (uFocused): Arkadan (Oksipital) öne (Prefrontal) kararlı ve düzenli veri akışı!
          float studyWave = pow(max(0.0001, 0.5 + 0.5 * sin(vAnatPos.z * 9.5 - uTime * 2.5)), 3.0);

          // 3. Yürüyüş / Nefes (uCalm): Aşağıdan yukarıya sakin, geniş, oksijenlendirici dingin dalga!
          float calmWave = pow(max(0.0001, 0.5 + 0.5 * sin(vAnatPos.y * 5.2 - uTime * 1.45)), 1.8);

          // 4. Reels Aşırı Yükleme (uOverload): Düzensiz ve keskin değişken-ödül dopamin sıçramaları!
          float erraticSpike =
            pow(max(0.0001, 0.5 + 0.5 * sin(uTime * 7.2 + vAnatPos.z * 9.0)), 5.0) * 0.7 +
            pow(max(0.0001, 0.5 + 0.5 * sin(uTime * 11.4 - vAnatPos.x * 7.5)), 6.0) * 0.55;

          // Varsayılan yumuşak nöral dalga (Lobları Keşfet / Giriş için)
          float defaultWave = pow(max(0.0001, 0.5 + 0.5 * sin(vAnatPos.z * 7.0 + vAnatPos.y * 4.0 - uTime * 2.2)), 2.4);

          float modeSum = clamp(uHarmonic + uFocused + uCalm + uOverload, 0.0, 1.0);
          float patternWave = mix(
            defaultWave,
            (musicWave * uHarmonic + studyWave * uFocused + calmWave * uCalm + erraticSpike * uOverload) / max(0.001, uHarmonic + uFocused + uCalm + uOverload),
            modeSum
          );

          // Sulkus olukları boyunca uzanan yumuşak, anatomik biyoelektrik ışıma (kıvrımları korur, sert kontrast yapmaz!)
          float sulcusBand = (1.0 - crown) * smoothstep(0.03, 0.50, ao);
          float sulcusGlow = sulcusBand * (0.28 + 0.72 * patternWave);

          // Reels 3. aşama: Frontal yorgunlukta sönükleşen ve düzensiz titreşen ön lob kontrastı
          float overloadPulse = 1.0 + uOverload * (0.20 + 0.62 * erraticSpike);
          float audioBoost = 1.0 + uAudio * (0.55 + 0.45 * uHarmonic);
          float fatigueDim = 1.0 - lobeW[0] * uFatigue * 0.66;
          float calmSoft = 1.0 - uCalm * 0.22;

          // Aktif lob üzerinde net, medikal kalitede kenar & yüzey ışıması (açık temada konturlu + yüksek kontrastlı!)
          float themeGlowBoost = uIsDark > 0.5 ? 1.18 : 0.82;
          float baseGlow =
            activeMask *
            (0.32 + 0.68 * fresnel) *
            (0.56 + 0.44 * crevice) *
            (0.76 + 0.48 * patternWave) *
            themeGlowBoost *
            overloadPulse *
            audioBoost *
            fatigueDim;

          float veinGlow =
            activeMask *
            sulcusGlow *
            (0.76 + 0.28 * uFocused + 0.24 * uHarmonic) *
            themeGlowBoost *
            calmSoft *
            overloadPulse *
            audioBoost *
            fatigueDim;

          // Seçili lobun dış kenarında ve sınır çizgisinde kontrollü kontur parıltısı
          float rimSelect = activeMask * pow(1.0 - ndotv, 1.95) * (0.55 + 0.25 * sin(uTime * 2.6));
          float contourAccent = lobeEdgeBand * (uIsDark > 0.5 ? 0.42 : 0.36);

          vec3 highlightCore = mix(effectiveTint, vec3(0.95, 0.98, 1.0), uIsDark > 0.5 ? 0.36 : 0.16);

          float hoverGlow = hoverOnly * (0.16 + 0.36 * fresnel);
          float softRim = fresnel * (uIsDark > 0.5 ? 0.10 : 0.04) * (1.0 - uTranslucent);
          vec3 glassRimCol = mix(vec3(0.42, 0.80, 1.0), vec3(1.0, 0.44, 0.58), uOverload * 0.70);

          totalEmissiveRadiance += sssTint * sssWrap * (1.0 - uTranslucent) * (uIsDark > 0.5 ? 0.10 : 0.05);
          totalEmissiveRadiance += effectiveTint * (baseGlow + rimSelect * (uIsDark > 0.5 ? 0.42 : 0.52) + contourAccent) * (1.0 - uTranslucent * 0.45);
          totalEmissiveRadiance += highlightCore * veinGlow * (1.0 - uTranslucent * 0.45);
          totalEmissiveRadiance += hoverTint * hoverGlow;
          totalEmissiveRadiance += uRimColor * softRim;
          totalEmissiveRadiance += glassRimCol * uTranslucent * (0.08 + 0.62 * fresnel);
          `
        );
    };

    material.customProgramCacheKey = () => 'mri_pial_std_v30';
    return material;
  }

  /**
   * Serebellum (44K gerçek 3D folia kabartması) ve Beyin Sapı için hafif MeshStandardMaterial.
   */
  _createPartMaterial(regionId, isCerebellum) {
    const info = LOBES_DATA[regionId];
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: isCerebellum ? 0.50 : 0.54,
      metalness: 0.0,
      envMapIntensity: 0.82,
      vertexColors: true,
      transparent: false,
      opacity: 1.0,
      depthWrite: true
    });

    const uniforms = {
      uTime: { value: 0 },
      uActive: { value: 0 },
      uHover: { value: 0 },
      uAudio: { value: 0 },
      uCalm: { value: 0 },
      uIsDark: { value: 1 },
      uAnyActive: { value: 0 },
      uAccentColor: { value: new THREE.Color(info.colorDark) },
      uDeepColor: { value: new THREE.Color(isCerebellum ? '#321515' : '#4E2E2B') },
      uLightColor: { value: new THREE.Color(isCerebellum ? '#B57B73' : '#AF8077') },
      uCalmColor: { value: new THREE.Color('#5FB5A6') },
      uRimColor: { value: new THREE.Color('#F5D0D4') },
      uIsCerebellum: { value: isCerebellum ? 1.0 : 0.0 }
    };

    if (isCerebellum) {
      this.cerebellumUniforms = uniforms;
    } else {
      this.brainstemUniforms = uniforms;
    }

    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          varying vec3 vAnatPos;
          varying float vSulcus;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vAnatPos = position;
          #ifdef USE_COLOR
            vSulcus = color.r;
          #else
            vSulcus = 0.7;
          #endif
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform float uTime;
          uniform float uActive;
          uniform float uHover;
          uniform float uAudio;
          uniform float uCalm;
          uniform float uIsDark;
          uniform float uAnyActive;
          uniform vec3 uAccentColor;
          uniform vec3 uDeepColor;
          uniform vec3 uLightColor;
          uniform vec3 uCalmColor;
          uniform vec3 uRimColor;
          uniform float uIsCerebellum;
          varying vec3 vAnatPos;
          varying float vSulcus;

          ${GLSL_ORGANIC_NOISE}
          `
        )
        .replace(
          '#include <color_fragment>',
          `
          // 2-örnekli hafif organik doku (Intel UHD 630 dostu!)
          float fbmMacro = vnoise3(vAnatPos * 16.0);
          float fbmMicro = vnoise3(vAnatPos * 52.0);

          float rawAo = clamp(vSulcus, 0.0, 1.0);
          float cbCrevice = smoothstep(0.06, 0.58, rawAo);
          float cbCrown = smoothstep(0.45, 0.96, rawAo);
          float bsShade = smoothstep(0.08, 0.92, rawAo);

          float detail = mix(bsShade, cbCrevice * 0.65 + cbCrown * 0.35, uIsCerebellum);
          vec3 tissue = mix(uDeepColor, uLightColor, detail);
          tissue *= 0.93 + 0.13 * fbmMacro;
          tissue *= 0.96 + 0.08 * fbmMicro;

          // Beyin sapında Pons bölgesinde yatay pontin lifler, Medulla boyunca ince dikey sinir yolları
          float isPonsZone = smoothstep(-0.55, -0.35, vAnatPos.y) * smoothstep(-0.08, -0.25, vAnatPos.y);
          float pontineTracts = 0.96 + 0.07 * sin(vAnatPos.y * 165.0 + fbmMacro * 3.0);
          float medullaTracts = 0.96 + 0.07 * sin(vAnatPos.x * 160.0 + vAnatPos.z * 90.0 + fbmMacro * 2.5);
          float bsFibers = mix(medullaTracts, pontineTracts, isPonsZone);
          tissue *= mix(bsFibers, 1.0, uIsCerebellum);

          vec3 effectiveTint = mix(uAccentColor, uCalmColor, uCalm * 0.68);

          // Açık temada başka bir lob seçiliyken pasif parça hafifçe sadeleşir; seçiliyken doygun renk & kenar vurgusuyla net ayrışır!
          float isLight = 1.0 - uIsDark;
          float passiveMask = clamp(1.0 - uActive, 0.0, 1.0) * uAnyActive;
          float pLuma = dot(tissue, vec3(0.299, 0.587, 0.114));
          vec3 mutedPart = mix(tissue, vec3(pLuma) * vec3(1.03, 0.96, 0.94), isLight * 0.46 + uIsDark * 0.14);
          vec3 basePart = mix(tissue, mutedPart, passiveMask);

          float partTintAmt = uActive * (uIsDark > 0.5 ? 0.52 : 0.82);
          vec3 activePartCol = mix(tissue * (isLight > 0.5 ? 0.88 : 1.0), effectiveTint, isLight > 0.5 ? 0.84 : 0.74);
          activePartCol *= mix(0.52, 1.06, detail);
          diffuseColor.rgb = mix(basePart, activePartCol, partTintAmt);
          float partHoverOnly = clamp(uHover * (1.0 - uActive * 0.85), 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uAccentColor, vec3(1.0), isLight * 0.16), partHoverOnly * (isLight > 0.5 ? 0.32 : 0.22));
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          roughnessFactor = clamp(mix(0.86, 0.42, detail) + (fbmMicro - 0.5) * 0.10, 0.30, 0.94);
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          float partH = fbmMacro * 0.45 + fbmMicro * 0.55 + (1.0 - uIsCerebellum) *
            mix(sin(vAnatPos.x * 160.0 + vAnatPos.z * 90.0), sin(vAnatPos.y * 165.0), isPonsZone) * 0.06;
          vec3 dPx = dFdx(vViewPosition);
          vec3 dPy = dFdy(vViewPosition);
          vec3 c1 = cross(dPy, normal);
          vec3 c2 = cross(normal, dPx);
          float dt = dot(dPx, c1);
          if (abs(dt) > 1e-6) {
            vec3 sg = sign(dt) * (dFdx(partH) * c1 + dFdy(partH) * c2);
            normal = normalize(normal - sg * (uIsCerebellum > 0.5 ? 0.10 : 0.085));
          }
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>
          vec3 viewDir = normalize(vViewPosition);
          float ndotv = clamp(abs(dot(normalize(normal), viewDir)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.55);

          // Serebellum folia kıvrımları ve Beyin Sapı lifleri boyunca zarif enerji dalgası
          float waveSpeed = mix(2.6, 1.5, uCalm);
          float wave = mix(0.68, 1.38, pow(max(0.0001, 0.5 + 0.5 * sin(vAnatPos.y * 9.5 - uTime * waveSpeed)), 2.2));
          float foliaGlow = (1.0 - detail) * uIsCerebellum * 0.56 * wave;
          float audioBoost = 1.0 + uAudio * 0.75;
          float partGlowBoost = uIsDark > 0.5 ? 1.16 : 0.84;
          float partRimSelect = uActive * pow(1.0 - ndotv, 1.95) * (0.55 + 0.25 * sin(uTime * 2.6));

          totalEmissiveRadiance += effectiveTint * (uActive * ((0.30 + 0.62 * fresnel) * wave + foliaGlow) * partGlowBoost + partRimSelect * (uIsDark > 0.5 ? 0.40 : 0.54)) * audioBoost;
          totalEmissiveRadiance += uAccentColor * partHoverOnly * (0.16 + 0.34 * fresnel);
          totalEmissiveRadiance += uRimColor * fresnel * (uIsDark > 0.5 ? 0.08 : 0.04);
          `
        );
    };

    material.customProgramCacheKey = () => `mri_part_std_${regionId}_v30`;
    return material;
  }

  _setupInnerLimbicCore(loadedScene) {
    let geo = null;
    loadedScene.traverse((child) => {
      if (child.isMesh && child.geometry && !geo) {
        geo = child.geometry.clone();
      }
    });
    if (!geo) return;
    geo.computeBoundingSphere();

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4DA8FF'),
      emissive: new THREE.Color('#2E86E5'),
      emissiveIntensity: 0.58,
      roughness: 0.34,
      metalness: 0.04,
      transparent: true,
      opacity: 0.0,
      depthWrite: true
    });

    this.limbicMesh = new THREE.Mesh(geo, mat);
    this.limbicMesh.name = 'mri_limbic';
    this.limbicMesh.scale.setScalar(this._brainScale);
    this.limbicMesh.renderOrder = 1;
    this.limbicMesh.visible = false;
    this.rootGroup.add(this.limbicMesh);
  }

  classifyWorldPoint(worldPoint, hitMesh) {
    if (hitMesh === this.limbicMesh) return 'limbic';
    if (hitMesh === this.cerebellumMesh) return 'cerebellum';
    if (hitMesh === this.brainstemMesh) return 'brainstem';
    if (hitMesh !== this.cerebrumMesh) return null;

    this._tmpLocalPt.copy(worldPoint);
    this.cerebrumMesh.worldToLocal(this._tmpLocalPt);

    const p = this._tmpLocalPt;
    const ax = Math.abs(p.x);
    const y = p.y;
    const z = p.z;

    const sylvianY = -0.02 - 0.42 * z;
    if (y < sylvianY && ax > 0.25 && z > -0.50 && z < 0.38) {
      return 'temporal';
    }
    if (z + 0.38 * y > 0.14) {
      return 'frontal';
    }
    if (z - 0.50 * y < -0.54) {
      return 'occipital';
    }
    return 'parietal';
  }

  setTheme(theme) {
    this.theme = theme;
    const isDark = theme === 'dark';

    if (this.cerebrumUniforms) {
      const u = this.cerebrumUniforms;
      u.uIsDark.value = isDark ? 1.0 : 0.0;
      u.uRimColor.value.set(isDark ? '#FFD0D6' : '#FFEEF0');
      u.uSulcusColor.value.set(isDark ? '#27080D' : '#320B12');
      u.uMidColor.value.set(isDark ? '#CF5F6C' : '#D46673');
      u.uGyrusColor.value.set(isDark ? '#EC949E' : '#EF9AA4');
      u.uCapillaryColor.value.set(isDark ? '#781D2B' : '#892534');
      CEREBRAL_LOBES.forEach((id, idx) => {
        const info = LOBES_DATA[id];
        u.uLobeColors.value[idx].set(isDark ? info.colorDark : info.colorLight);
      });
    }

    if (this.cerebellumUniforms) {
      const u = this.cerebellumUniforms;
      u.uIsDark.value = isDark ? 1.0 : 0.0;
      u.uAccentColor.value.set(
        isDark ? LOBES_DATA.cerebellum.colorDark : LOBES_DATA.cerebellum.colorLight
      );
      u.uDeepColor.value.set(isDark ? '#291011' : '#361617');
      u.uLightColor.value.set(isDark ? '#AE716A' : '#B77A72');
    }

    if (this.brainstemUniforms) {
      const u = this.brainstemUniforms;
      u.uIsDark.value = isDark ? 1.0 : 0.0;
      u.uAccentColor.value.set(
        isDark ? LOBES_DATA.brainstem.colorDark : LOBES_DATA.brainstem.colorLight
      );
      u.uDeepColor.value.set(isDark ? '#452624' : '#56332F');
      u.uLightColor.value.set(isDark ? '#A8776D' : '#B38278');
    }
  }

  setActiveRegions(regionIds = []) {
    this.activeRegions = new Set(regionIds);
  }

  setHoveredRegion(regionId) {
    this.hoveredRegion = regionId;
  }

  setTranslucentCortex(enabled) {
    this.translucentCortex = Boolean(enabled);
  }

  setAudioEnergy(energy) {
    this.audioEnergy = THREE.MathUtils.clamp(energy, 0, 1);
  }

  setCalmFactor(factor) {
    this.targetCalmFactor = THREE.MathUtils.clamp(factor, 0, 1);
  }

  /**
   * Aktivitenin beyin üzerindeki görsel etki modunu ayarlar:
   * 'normal' | 'harmonic' (müzik) | 'focused' (ders) | 'calm' (yürüyüş/nefes)
   * | 'overload' (Reels dopamin) | 'fatigue' (Frontal yorgunluk)
   */
  setEffectMode(mode = 'normal') {
    this.targetHarmonicFactor = mode === 'harmonic' ? 1.0 : 0.0;
    this.targetFocusedFactor = mode === 'focused' ? 1.0 : 0.0;
    this.targetCalmFactor = mode === 'calm' ? 0.82 : 0.0;
    this.targetOverloadFactor = mode === 'overload' ? 1.0 : mode === 'fatigue' ? 0.48 : 0.0;
    this.targetFatigueFactor = mode === 'fatigue' ? 1.0 : 0.0;
  }

  setDiveTransform(alpha, scaleMul = 1.0, offsetVec = null, rotY = 0) {
    this._diveAlpha = THREE.MathUtils.clamp(alpha, 0, 1);
    this._diveScale = scaleMul;
    this._diveRotY = rotY;
    if (offsetVec) {
      this._diveOffset.copy(offsetVec);
    }
    this.rootGroup.visible = this._diveAlpha > 0.015;
  }

  setBreathScaleOffset(offset) {
    this.breathScaleOffset = offset;
  }

  getCentroid(regionId) {
    return this.regionCentroids[regionId]
      ? this.regionCentroids[regionId].clone()
      : new THREE.Vector3();
  }

  getRaycastTargets() {
    if (this.translucentCortex && this.limbicMesh && this.limbicMesh.visible) {
      return [
        this.limbicMesh,
        this.cerebellumMesh,
        this.brainstemMesh,
        this.cerebrumMesh
      ].filter(Boolean);
    }
    return [this.cerebrumMesh, this.cerebellumMesh, this.brainstemMesh].filter(Boolean);
  }

  update(delta, elapsedTime) {
    const smooth = 1 - Math.exp(-delta * 6.5);
    this.calmFactor = THREE.MathUtils.lerp(this.calmFactor, this.targetCalmFactor, delta * 2.4);
    this.harmonicFactor = THREE.MathUtils.lerp(this.harmonicFactor, this.targetHarmonicFactor, delta * 3.0);
    this.focusedFactor = THREE.MathUtils.lerp(this.focusedFactor, this.targetFocusedFactor, delta * 3.0);
    this.overloadFactor = THREE.MathUtils.lerp(this.overloadFactor, this.targetOverloadFactor, delta * 3.2);
    this.fatigueFactor = THREE.MathUtils.lerp(this.fatigueFactor, this.targetFatigueFactor, delta * 2.8);

    if (!this.rootGroup.visible) return;

    const idleFloat = Math.sin(elapsedTime * 0.85) * 0.013;
    const breathScale =
      (1.0 + Math.sin(elapsedTime * 0.85) * 0.0028 + this.breathScaleOffset) *
      this._diveScale;
    this.rootGroup.position.set(
      this._diveOffset.x,
      this._diveOffset.y + idleFloat * this._diveAlpha,
      this._diveOffset.z
    );
    this.rootGroup.rotation.y = this._diveRotY;
    this.rootGroup.scale.setScalar(breathScale);

    const showInner = this.translucentCortex;
    const targetOuterOpacity = (showInner ? 0.26 : 1.0) * this._diveAlpha;
    const targetLimbicOpacity = (showInner ? 0.96 : 0.0) * this._diveAlpha;

    this.outerOpacity = THREE.MathUtils.lerp(this.outerOpacity, targetOuterOpacity, smooth);
    this.limbicOpacity = THREE.MathUtils.lerp(this.limbicOpacity, targetLimbicOpacity, smooth);

    if (this.cerebrumMesh) {
      const mat = this.cerebrumMesh.material;
      const isGlass = this.outerOpacity < 0.985;
      mat.opacity = this.outerOpacity;
      mat.depthWrite = !isGlass;
      if (this.cerebrumDepthShell) {
        this.cerebrumDepthShell.visible = isGlass && this.outerOpacity > 0.02;
      }
    }

    for (const partMesh of [this.cerebellumMesh, this.brainstemMesh]) {
      if (!partMesh) continue;
      const pmat = partMesh.material;
      pmat.opacity = 1.0;
    }

    if (this.limbicMesh) {
      const visibleNow = this.limbicOpacity > 0.02;
      this.limbicMesh.visible = visibleNow;
      if (visibleNow) {
        const lmat = this.limbicMesh.material;
        lmat.opacity = this.limbicOpacity;

        const limbicActive = this.activeRegions.has('limbic');
        const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 2.8);
        const baseColor = this._tmpColor.set(
          this.overloadFactor > 0.35
            ? '#FF3B66'
            : this.focusedFactor > 0.35
              ? '#4CC4F0'
              : this.theme === 'dark' ? '#4FAFFF' : '#2578D4'
        );
        if (this.calmFactor > 0.01) {
          baseColor.lerp(this._tmpCalmColor, this.calmFactor * 0.72);
        }
        lmat.color.copy(baseColor);
        lmat.emissive.copy(baseColor);
        const overloadSpike = this.overloadFactor * (0.50 + 0.55 * Math.abs(Math.sin(elapsedTime * 9.5)));
        lmat.emissiveIntensity = limbicActive
          ? (0.64 + pulse * 0.32 + overloadSpike * 0.58) * (1.0 + this.audioEnergy * 0.80)
          : 0.34;
      }
    }

    const targetCoreLight = showInner ? 1.85 + this.audioEnergy * 0.90 + this.overloadFactor * 0.45 : 0.0;
    const coreColor =
      this.overloadFactor > 0.35
        ? '#FF426A'
        : this.calmFactor > 0.35
          ? '#52D4C6'
          : this.focusedFactor > 0.35
            ? '#52C4F5'
            : '#58B4FF';
    this.sceneManager.setCoreLightIntensity(
      THREE.MathUtils.lerp(this.sceneManager.coreLight.intensity, targetCoreLight, smooth),
      coreColor
    );

    for (let i = 0; i < CEREBRAL_LOBES.length; i++) {
      const id = CEREBRAL_LOBES[i];
      const st = this.regionStates[id];
      st.activeCurrent = THREE.MathUtils.lerp(
        st.activeCurrent,
        this.activeRegions.has(id) ? 1.0 : 0.0,
        smooth
      );
      st.hoverCurrent = THREE.MathUtils.lerp(
        st.hoverCurrent,
        this.hoveredRegion === id ? 1.0 : 0.0,
        smooth
      );
      if (this.cerebrumUniforms) {
        this.cerebrumUniforms.uActiveWeights.value[i] = st.activeCurrent;
        this.cerebrumUniforms.uHoverWeights.value[i] = st.hoverCurrent;
      }
    }

    const anyActiveTarget = this.activeRegions.size > 0 ? 1.0 : 0.0;
    this._anyActiveCurrent = THREE.MathUtils.lerp(this._anyActiveCurrent ?? 0, anyActiveTarget, smooth);

    if (this.cerebrumUniforms) {
      this.cerebrumUniforms.uTime.value = elapsedTime;
      this.cerebrumUniforms.uAudio.value = this.audioEnergy;
      this.cerebrumUniforms.uCalm.value = this.calmFactor;
      this.cerebrumUniforms.uHarmonic.value = this.harmonicFactor;
      this.cerebrumUniforms.uFocused.value = this.focusedFactor;
      this.cerebrumUniforms.uOverload.value = this.overloadFactor;
      this.cerebrumUniforms.uFatigue.value = this.fatigueFactor;
      this.cerebrumUniforms.uTranslucent.value = showInner ? 1.0 : 0.0;
      this.cerebrumUniforms.uAnyActive.value = this._anyActiveCurrent;
    }

    for (const [id, u] of [
      ['cerebellum', this.cerebellumUniforms],
      ['brainstem', this.brainstemUniforms]
    ]) {
      if (!u) continue;
      const st = this.regionStates[id];
      st.activeCurrent = THREE.MathUtils.lerp(
        st.activeCurrent,
        this.activeRegions.has(id) ? 1.0 : 0.0,
        smooth
      );
      st.hoverCurrent = THREE.MathUtils.lerp(
        st.hoverCurrent,
        this.hoveredRegion === id ? 1.0 : 0.0,
        smooth
      );
      u.uTime.value = elapsedTime;
      u.uActive.value = st.activeCurrent;
      u.uHover.value = st.hoverCurrent;
      u.uAnyActive.value = this._anyActiveCurrent;
      u.uAudio.value = this.audioEnergy;
      u.uCalm.value = this.calmFactor;
    }
  }
}
