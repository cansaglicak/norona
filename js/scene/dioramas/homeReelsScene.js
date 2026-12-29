/**
 * homeReelsScene.js
 * ------------------------------------------------------------
 * 360° DOLU VE YAŞAYAN GECE ŞEHİR MAHALLESİ + FERAH OTURMA ODASI (Reels Kaydırma):
 *  - Genişletilmiş ferah salon (4.8m x 4.4m x 2.60m):
 *      · Koltuk Kuzey duvarında, Televizyon ve ceviz TV ünitesi TAM KARŞISINDA
 *        (Güney duvarında!), oda kapısı Doğu duvarında!
 *      · Orta sehpa gerçek oturma yüksekliğinde (y = 0.47m), sehpa üstü detaylar,
 *        yan sehpa + sıcak abajur, Doğu duvarı kitaplığı, yüzer raf ve TV soundbar!
 *  - Sıfır koltuk-bacak iç içe geçmesi + sağ el gerçekten parlayan Reels ekranına DEĞER!
 *  - 360° DOLU ŞEHİR ÇEVRESİ (Sıfır boş zemin, sıfır çakışma!):
 *      · 4 kenarlı asfalt cadde ağı (Batı Ana Bulvar + Güney, Kuzey & Doğu sokakları),
 *        temiz kavşak asfaltları ve beyaz yaya geçitleri!
 *      · Kendi imar adamızda: 3 katlı tuğla apartmanımız, ön bahçe peyzajı + giriş yolu,
 *        bitişik komşu apartman & ışıklı zemin kat mahalle kafesi (dış masalarıyla),
 *        arka cep parkı (banklar & ağaçlar) ve Batı bulvarında ışıklı otobüs durağı!
 *      · Çevre adalarda 16 adet aynı kat ölçeğinde (2.68m/kat) 3D balkon/silmeli,
 *        ışıklı vitrin & tenteli şehir apartmanı, sokak ağaçları, 22 sıcak sokak lambası,
 *        akan 7 gece aracı, park halindeki araçlar ve kaldırımlarda yürüyen akşam yayaları!
 */

import * as THREE from 'three';
import {
  createPhysicalMat,
  createWoodFloorTexture,
  createFabricTexture,
  createNightCityPanoramaTexture,
  createScaledApartmentFacadeTexture,
  createUrbanBrickTexture,
  createAsphaltRoadTexture,
  buildRealisticCityCar
} from './dioramaMaterials.js?v=v17';
import { buildBackgroundPassenger } from '../characterBuilder.js?v=v2';

export function buildHomeReelsScene() {
  const group = new THREE.Group();
  group.name = 'scene_reels';

  const woodTex = createWoodFloorTexture();
  const sofaTex = createFabricTexture('#4B4558', 'rgba(20, 18, 28, 0.25)');
  const rugTex = createFabricTexture('#343040', 'rgba(18, 16, 26, 0.3)');
  const nightSkyTex = createNightCityPanoramaTexture();
  const brickTex = createUrbanBrickTexture();
  const roadTex = createAsphaltRoadTexture();
  const crossRoadTex = roadTex.clone();
  crossRoadTex.repeat.set(17, 1);
  crossRoadTex.needsUpdate = true;

  // Gerçekçi akşam şehir ufku sisi (sıfır shader yeniden derleme — uzak binalar sise yumuşakça erir!)
  const HORIZON_MIST_SRGB = new THREE.Vector3(0x14 / 255, 0x1b / 255, 0x29 / 255);
  function applyReelsHorizonFade(mat) {
    if (!mat || mat.userData._reelsHorizonFade) return mat;
    mat.userData._reelsHorizonFade = true;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uHorizonCol = { value: HORIZON_MIST_SRGB };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vReelsWPos;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvReelsWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vReelsWPos;\nuniform vec3 uHorizonCol;')
        .replace(
          '#include <dithering_fragment>',
          `
          float rDist = length(vReelsWPos.xz);
          float rFog = smoothstep(26.0, 48.0, rDist);
          rFog = rFog * rFog * (3.0 - 2.0 * rFog);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uHorizonCol, rFog);
          #include <dithering_fragment>
          `
        );
    };
    mat.customProgramCacheKey = () => `${mat.type}_reels_horizon_v31`;
    return mat;
  }

  function applyHorizonFadeToSubtree(root) {
    const seen = new Set();
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m && !seen.has(m)) {
          seen.add(m);
          applyReelsHorizonFade(m);
        }
      });
    });
  }

  const floorMat = createPhysicalMat('#A8988A', 0.62, 0.04, { map: woodTex });
  const wallMat = createPhysicalMat('#2D2A38', 0.86, 0.0);
  const exteriorMat = createPhysicalMat('#FFFFFF', 0.88, 0.04, { map: brickTex });
  const concreteTrimMat = createPhysicalMat('#454354', 0.82, 0.06);
  const ceilingMat = createPhysicalMat('#262331', 0.88, 0.0);
  const trimMat = createPhysicalMat('#464254', 0.68, 0.02);
  const sofaMat = createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: sofaTex });
  const cushionMat = createPhysicalMat('#9E4B5D', 0.84, 0.0);
  const blanketMat = createPhysicalMat('#D8B58A', 0.88, 0.0);
  const woodFurnitureMat = createPhysicalMat('#6E4E39', 0.62, 0.04);
  const brassMat = createPhysicalMat('#CFA458', 0.32, 0.72);
  const curtainMat = createPhysicalMat('#6E6B84', 0.86, 0.0, { opacity: 0.82 });
  const balconyMetal = createPhysicalMat('#222430', 0.42, 0.65);
  const glassMat = new THREE.MeshBasicMaterial({
    color: '#7E9AC4',
    transparent: true,
    opacity: 0.10,
    depthWrite: false
  });

  // GENİŞLETİLMİŞ FERAH SALON ÖLÇÜLERİ (4.8m x 4.4m x 2.60m)
  const ROOM_W = 4.8;
  const ROOM_D = 4.4;
  const ROOM_H = 2.60;
  const halfW = ROOM_W / 2; // 2.40
  const zMin = -1.95;
  const zMax = zMin + ROOM_D; // +2.45
  const zCenter = (zMin + zMax) * 0.5; // +0.25
  const STREET_Y = -5.40; // Zemin katın 2 kat altı -> 3. kat şehir dairesi!

  // --- 1. 360° YILDIZLI GECE GÖKYÜZÜ + AKŞAM UFUK SİSİ + GENİŞ ŞEHİR CADDE AĞI ---
  const nightDome = new THREE.Mesh(
    new THREE.SphereGeometry(68, 36, 20),
    new THREE.MeshBasicMaterial({
      map: nightSkyTex,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  nightDome.position.set(0, 2.0, 0);
  nightDome.renderOrder = -10;
  group.add(nightDome);

  // Ufuk hizasında binaların eridiği akşam sisi halkası (metrodaki gerçekçi derinlik hissi!)
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 4;
  mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d');
  const mGrad = mctx.createLinearGradient(0, 0, 0, 128);
  mGrad.addColorStop(0.0, 'rgba(20, 27, 41, 0.0)');
  mGrad.addColorStop(0.32, 'rgba(20, 27, 41, 0.45)');
  mGrad.addColorStop(0.55, 'rgba(20, 27, 41, 1.0)');
  mGrad.addColorStop(1.0, 'rgba(20, 27, 41, 1.0)');
  mctx.fillStyle = mGrad;
  mctx.fillRect(0, 0, 4, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);
  const horizonMistRing = new THREE.Mesh(
    new THREE.CylinderGeometry(54, 54, 44, 36, 1, true),
    new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  horizonMistRing.position.set(0, 12, 0);
  horizonMistRing.renderOrder = -9;
  group.add(horizonMistRing);

  const cityGround = new THREE.Mesh(
    new THREE.CircleGeometry(66, 48),
    applyReelsHorizonFade(createPhysicalMat('#141722', 0.94, 0.0))
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, STREET_Y, 0);
  group.add(cityGround);

  // Ortak mahalle malzemeleri ve paylaşılan hafif geometriler (Intel UHD 630 dostu!)
  const roadMat = applyReelsHorizonFade(createPhysicalMat('#FFFFFF', 0.86, 0.04, { map: crossRoadTex }));
  const asphaltDarkMat = applyReelsHorizonFade(createPhysicalMat('#232630', 0.90, 0.02));
  const crosswalkMat = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#D6D9E2' }));
  const swMat = applyReelsHorizonFade(createPhysicalMat('#2E323F', 0.88, 0.0));
  const parkGrassMat = applyReelsHorizonFade(createPhysicalMat('#2A4A38', 0.90, 0.0));
  const hedgeMat = applyReelsHorizonFade(createPhysicalMat('#244332', 0.88, 0.0));
  const treeTrunkMat = applyReelsHorizonFade(createPhysicalMat('#4A382B', 0.90, 0.0));
  const treeCrownMat = applyReelsHorizonFade(createPhysicalMat('#2A4E3A', 0.86, 0.0));
  const benchWoodMat = applyReelsHorizonFade(createPhysicalMat('#74523B', 0.72, 0.02));
  const shopGlowWarm = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFE0A2' }));
  const shopGlowCafe = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFD18A' }));
  const shopGlowMint = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#C8F0E2' }));
  const lampOrbMat = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFD892' }));
  const headGlowMat = new THREE.MeshBasicMaterial({ color: '#FFF4CE' });
  const tailGlowMat = new THREE.MeshBasicMaterial({ color: '#FF3648' });
  const carGlassMat = createPhysicalMat('#171F2E', 0.14, 0.6);
  const awningMats = [
    applyReelsHorizonFade(createPhysicalMat('#8F3442', 0.78, 0.04)),
    applyReelsHorizonFade(createPhysicalMat('#2A5C4A', 0.78, 0.04)),
    applyReelsHorizonFade(createPhysicalMat('#354B6E', 0.78, 0.04)),
    applyReelsHorizonFade(createPhysicalMat('#8F6232', 0.78, 0.04))
  ];

  // 4 Ana İç Cadde + 4 Dış Çevre Bulvarı (104m uzunluk -> ufka kadar kesintisiz şehir!)
  const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(104, 5.2), roadMat);
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.rotation.z = Math.PI / 2;
  westRoad.position.set(-7.6, STREET_Y + 0.03, 0);
  group.add(westRoad);

  const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(104, 4.6), roadMat);
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.rotation.z = Math.PI / 2;
  eastRoad.position.set(10.0, STREET_Y + 0.03, 0);
  group.add(eastRoad);

  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(104, 5.0), roadMat);
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, STREET_Y + 0.04, 8.8);
  group.add(southRoad);

  const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(104, 4.6), roadMat);
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, STREET_Y + 0.04, -8.6);
  group.add(northRoad);

  // Dış çevre caddeleri (Batı -25.0, Doğu +25.0, Güney +24.0, Kuzey -24.0)
  [-25.0, 25.0].forEach((rx) => {
    const outerNS = new THREE.Mesh(new THREE.PlaneGeometry(104, 4.6), roadMat);
    outerNS.rotation.x = -Math.PI / 2;
    outerNS.rotation.z = Math.PI / 2;
    outerNS.position.set(rx, STREET_Y + 0.03, 0);
    group.add(outerNS);
  });
  [-24.0, 24.0].forEach((rz) => {
    const outerEW = new THREE.Mesh(new THREE.PlaneGeometry(104, 4.6), roadMat);
    outerEW.rotation.x = -Math.PI / 2;
    outerEW.position.set(0, STREET_Y + 0.04, rz);
    group.add(outerEW);
  });

  // Dış kavşak asfalt yamaları
  [-25.0, -7.6, 10.0, 25.0].forEach((ix) => {
    [-24.0, -8.6, 8.8, 24.0].forEach((iz) => {
      if ((ix === -7.6 || ix === 10.0) && (iz === -8.6 || iz === 8.8)) return;
      const oPad = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 5.1), asphaltDarkMat);
      oPad.rotation.x = -Math.PI / 2;
      oPad.position.set(ix, STREET_Y + 0.052, iz);
      group.add(oPad);
    });
  });

  // 4 Kavşak asfalt karesi + sarı yol çizgilerini kapatan temiz yaya geçidi zeminleri & beyaz şeritler!
  const zebraGeoX = new THREE.PlaneGeometry(0.40, 1.35);
  zebraGeoX.rotateX(-Math.PI / 2);
  const zebraGeoZ = new THREE.PlaneGeometry(1.35, 0.40);
  zebraGeoZ.rotateX(-Math.PI / 2);

  [
    { x: -7.6, z: 8.8, w: 5.3, d: 5.1 },
    { x: -7.6, z: -8.6, w: 5.3, d: 4.7 },
    { x: 10.0, z: 8.8, w: 4.7, d: 5.1 },
    { x: 10.0, z: -8.6, w: 4.7, d: 4.7 }
  ].forEach((inter) => {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(inter.w, inter.d), asphaltDarkMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(inter.x, STREET_Y + 0.055, inter.z);
    group.add(pad);

    // Yaya geçidi altındaki sarı kesikli çizgileri tamamen örten koyu asfalt bantları
    const cwBackS = new THREE.Mesh(new THREE.PlaneGeometry(inter.w - 0.15, 1.85), asphaltDarkMat);
    cwBackS.rotation.x = -Math.PI / 2;
    cwBackS.position.set(inter.x, STREET_Y + 0.058, inter.z - inter.d * 0.5 - 0.85);
    group.add(cwBackS);

    const cwBackW = new THREE.Mesh(new THREE.PlaneGeometry(1.85, inter.d - 0.15), asphaltDarkMat);
    cwBackW.rotation.x = -Math.PI / 2;
    cwBackW.position.set(inter.x + inter.w * 0.5 + 0.85, STREET_Y + 0.058, inter.z);
    group.add(cwBackW);

    // Kavşak girişlerinde tertemiz beyaz yaya geçidi şeritleri (içinde sarı çizgi olmaz!)
    [-1.4, -0.45, 0.45, 1.4].forEach((off) => {
      const zS = new THREE.Mesh(zebraGeoX, crosswalkMat);
      zS.position.set(inter.x + off, STREET_Y + 0.065, inter.z - inter.d * 0.5 - 0.85);
      group.add(zS);
      const zW = new THREE.Mesh(zebraGeoZ, crosswalkMat);
      zW.position.set(inter.x + inter.w * 0.5 + 0.85, STREET_Y + 0.065, inter.z + off);
      group.add(zW);
    });
  });

  // --- 2. TÜM İMAR ADALARININ YÜKSELTİLMİŞ KALDIRIM PLATFORMLARI (SIFIR BOŞ ZEMİN!) ---
  const addSidewalkBlock = (x0, x1, z0, z1) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), swMat);
    pad.position.set((x0 + x1) * 0.5, STREET_Y + 0.07, (z0 + z1) * 0.5);
    group.add(pad);
  };

  // Merkez adamız (bizim apartman + komşu kafe apartmanı + ön bahçe + arka cep parkı)
  addSidewalkBlock(-5.0, 7.7, -6.3, 6.3);
  // Batı karşı adalar (Merkez-Batı, Kuzey-Batı, Güney-Batı)
  addSidewalkBlock(-22.7, -10.2, -6.3, 6.3);
  addSidewalkBlock(-22.7, -10.2, -21.7, -10.9);
  addSidewalkBlock(-22.7, -10.2, 11.3, 21.7);
  // Güney ve Kuzey adaları
  addSidewalkBlock(-5.0, 7.7, 11.3, 21.7);
  addSidewalkBlock(-5.0, 7.7, -21.7, -10.9);
  // Doğu adaları (Merkez-Doğu, Kuzey-Doğu, Güney-Doğu)
  addSidewalkBlock(12.3, 22.7, -6.3, 6.3);
  addSidewalkBlock(12.3, 22.7, -21.7, -10.9);
  addSidewalkBlock(12.3, 22.7, 11.3, 21.7);
  // Dış halka şehir adaları (360° ufka kadar dolu imar dokusu!)
  addSidewalkBlock(-42.0, -27.3, -21.7, 21.7);
  addSidewalkBlock(27.3, 42.0, -21.7, 21.7);
  addSidewalkBlock(-22.7, 22.7, 26.3, 42.0);
  addSidewalkBlock(-22.7, 22.7, -42.0, -26.3);

  // Paylaşılan sokak lambaları & sokak ağaçları & banklar
  const lampPoleGeo = new THREE.CylinderGeometry(0.04, 0.06, 3.6, 7);
  const lampOrbGeo = new THREE.SphereGeometry(0.13, 8, 6);
  const trunkGeo = new THREE.CylinderGeometry(0.09, 0.13, 1.55, 6);
  const crownGeo = new THREE.DodecahedronGeometry(0.82, 1);

  function addStreetLamp(x, z, armDx = 0, armDz = 0) {
    const pole = new THREE.Mesh(lampPoleGeo, balconyMetal);
    pole.position.set(x, STREET_Y + 1.94, z);
    group.add(pole);
    const orb = new THREE.Mesh(lampOrbGeo, lampOrbMat);
    orb.position.set(x + armDx, STREET_Y + 3.68, z + armDz);
    group.add(orb);
  }

  function addStreetTree(x, z, scale = 1.0) {
    const trunk = new THREE.Mesh(trunkGeo, treeTrunkMat);
    trunk.scale.setScalar(scale);
    trunk.position.set(x, STREET_Y + 0.14 + 0.77 * scale, z);
    group.add(trunk);
    const crown = new THREE.Mesh(crownGeo, treeCrownMat);
    crown.scale.set(scale, scale * 1.08, scale);
    crown.position.set(x, STREET_Y + 0.14 + 1.95 * scale, z);
    group.add(crown);
  }

  function addParkBench(x, z, rotY = 0) {
    const bGrp = new THREE.Group();
    bGrp.position.set(x, STREET_Y + 0.14, z);
    bGrp.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 0.42), benchWoodMat);
    seat.position.set(0, 0.42, 0);
    bGrp.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.34, 0.05), benchWoodMat);
    back.position.set(0, 0.66, -0.18);
    back.rotation.x = -0.15;
    bGrp.add(back);
    [-0.48, 0.48].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.38), balconyMetal);
      leg.position.set(lx, 0.21, 0);
      bGrp.add(leg);
    });
    group.add(bGrp);
  }

  // Tüm caddeler boyunca sıcak ışıklı sokak lambaları
  [-28, -15, -4.5, 4.5, 15, 28].forEach((lz) => {
    addStreetLamp(-4.55, lz, -0.32, 0);
    addStreetLamp(-10.65, lz, 0.32, 0);
    addStreetLamp(7.25, lz, 0.30, 0);
    addStreetLamp(12.75, lz, -0.30, 0);
  });
  [-20, -1.8, 4.4, 20].forEach((lx) => {
    addStreetLamp(lx, 5.85, 0, 0.30);
    addStreetLamp(lx, 11.75, 0, -0.30);
    addStreetLamp(lx, -5.85, 0, -0.30);
    addStreetLamp(lx, -11.35, 0, 0.30);
  });

  // Sokak ve mahalle ağaçları (park araçlarından, yollardan ve yaya geçişlerinden 100% temiz!)
  [
    [-4.3, -5.3, 0.95], [-4.3, 0.95, 0.85], [-10.9, -5.3, 1.0], [-10.9, 5.3, 1.05],
    [-10.9, -12.0, 0.95], [-10.9, 12.2, 1.0], [-3.6, 4.3, 0.92],
    [-4.0, 12.2, 1.0], [6.6, 12.2, 0.95], [6.8, -5.3, 1.0], [13.0, -5.2, 0.95],
    [13.0, 5.2, 1.0], [-3.6, -12.0, 0.95], [6.8, -12.0, 0.95],
    // Dış bulvar ağaçları
    [-22.0, -5.2, 1.0], [-22.0, 5.2, 1.05], [-22.0, 14.5, 0.95], [-22.0, -14.5, 1.0],
    [22.0, -5.2, 1.0], [22.0, 5.2, 1.0], [22.0, 14.5, 0.95], [22.0, -14.5, 0.95],
    [-4.0, 21.0, 1.0], [6.8, 21.0, 0.95], [-4.0, -21.0, 0.95], [6.8, -21.0, 1.0],
    // Arka cep parkı ağaçları
    [-2.4, -4.7, 1.1], [2.4, -4.9, 1.0], [5.4, -4.4, 0.92]
  ].forEach(([tx, tz, sc]) => addStreetTree(tx, tz, sc));

  // --- 3. MERKEZ ADAMIZDAKİ MAHALLE DETAYLARI (ÖN BAHÇE, KAFE TERASI, ARKA PARK, OTOBÜS DURAĞI!) ---
  // 3A. Apartmanımızın ön bahçe çimleri, çit/bordür ve sıcak bahçe babaları (z ∈ [+2.8, +5.0])
  [[-2.05, 3.85, 2.0, 2.0], [2.05, 3.85, 1.9, 2.0]].forEach(([gx, gz, gw, gd]) => {
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.08, gd), parkGrassMat);
    lawn.position.set(gx, STREET_Y + 0.18, gz);
    group.add(lawn);
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(gw - 0.15, 0.42, 0.30), hedgeMat);
    hedge.position.set(gx, STREET_Y + 0.39, gz + gd * 0.5 - 0.18);
    group.add(hedge);
  });
  // Giriş yolu taş yürüme bandı + iki yanında sıcak bahçe lambası
  const entryPath = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.03, 3.6), concreteTrimMat);
  entryPath.position.set(0, STREET_Y + 0.155, 4.45);
  group.add(entryPath);
  [-0.86, 0.86].forEach((bx) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.62, 8), balconyMetal);
    bollard.position.set(bx, STREET_Y + 0.45, 4.95);
    group.add(bollard);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), lampOrbMat);
    cap.position.set(bx, STREET_Y + 0.78, 4.95);
    group.add(cap);
  });

  // 3B. Arka Cep Parkı (apartmanımızın Kuzey tarafı: x ∈ [-3.4, +6.2], z ∈ [-5.7, -2.8])
  const backParkLawn = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.08, 2.8), parkGrassMat);
  backParkLawn.position.set(1.4, STREET_Y + 0.18, -4.25);
  group.add(backParkLawn);
  const backParkPath = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 2.85), concreteTrimMat);
  backParkPath.position.set(0.1, STREET_Y + 0.185, -4.25);
  group.add(backParkPath);
  addParkBench(-1.2, -3.55, 0);
  addParkBench(3.6, -3.55, 0);

  // 3C. Batı Bulvarı İETT / Mahalle Otobüs Durağı (x = -4.35, z = +2.65, ışıklı şehir panolu!)
  const busStop = new THREE.Group();
  busStop.position.set(-4.35, STREET_Y + 0.14, 2.65);
  const bsBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 2.30), balconyMetal);
  bsBack.position.set(0.38, 1.08, 0);
  busStop.add(bsBack);
  const bsAdGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.55), shopGlowWarm);
  bsAdGlow.rotation.y = -Math.PI / 2;
  bsAdGlow.position.set(0.33, 1.15, -0.42);
  busStop.add(bsAdGlow);
  const bsRoof = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 2.55), balconyMetal);
  bsRoof.position.set(0.0, 2.20, 0);
  busStop.add(bsRoof);
  [-1.08, 1.08].forEach((bz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.18, 6), balconyMetal);
    post.position.set(-0.36, 1.09, bz);
    busStop.add(post);
  });
  const bsBench = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 1.65), benchWoodMat);
  bsBench.position.set(0.16, 0.46, 0.15);
  busStop.add(bsBench);
  // Durakta bekleyen yolcu
  const waiter = buildBackgroundPassenger({
    gender: 'male',
    coatHex: '#3B546B',
    pantsHex: '#252932',
    hairHex: '#2A211C'
  });
  waiter.root.position.set(0.08, 0.0, 0.25);
  waiter.root.rotation.y = -Math.PI / 2;
  waiter.parts.hips.position.set(0, 0.50, 0);
  waiter.parts.leftLeg.hip.rotation.set(-1.42, 0.06, 0);
  waiter.parts.leftLeg.knee.rotation.set(1.42, 0, 0);
  waiter.parts.rightLeg.hip.rotation.set(-1.42, -0.06, 0);
  waiter.parts.rightLeg.knee.rotation.set(1.42, 0, 0);
  busStop.add(waiter.root);
  group.add(busStop);

  // 3D. Komşu Apartman Önü Açık Kafe Masaları (x ∈ [+3.9, +6.4], z ∈ [+3.4, +4.9])
  [[4.35, 3.85], [5.85, 3.85]].forEach(([cx, cz]) => {
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12), benchWoodMat);
    tTop.position.set(cx, STREET_Y + 0.86, cz);
    group.add(tTop);
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 6), balconyMetal);
    tLeg.position.set(cx, STREET_Y + 0.50, cz);
    group.add(tLeg);
    // Minik sıcak masa mumu/lambası
    const candle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), lampOrbMat);
    candle.position.set(cx, STREET_Y + 0.93, cz);
    group.add(candle);
    [-0.52, 0.52].forEach((dx) => {
      const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), benchWoodMat);
      chSeat.position.set(cx + dx, STREET_Y + 0.56, cz);
      group.add(chSeat);
      const chLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), balconyMetal);
      chLeg.position.set(cx + dx, STREET_Y + 0.35, cz);
      group.add(chLeg);
    });
  });

  // --- 4. AKAN GECE TRAFİĞİ (7 GERÇEKÇİ LASTİKLİ ARAÇ) + PARK HALİNDEKİ MAHALLE ARAÇLARI (4 ARAÇ) ---
  function buildCityCar(colorHex, lightsOn = true) {
    return buildRealisticCityCar(colorHex, { lightsOn });
  }

  const movingCars = [];
  [
    // Batı Ana Bulvarı
    { axis: 'z', fixed: -8.85, pos: -26, dir: 1, speed: 5.0, col: '#3B4F6B' },
    { axis: 'z', fixed: -8.85, pos: 4, dir: 1, speed: 5.0, col: '#D4A838' },
    { axis: 'z', fixed: -8.85, pos: 28, dir: 1, speed: 5.0, col: '#485E56' },
    { axis: 'z', fixed: -6.35, pos: 18, dir: -1, speed: 5.4, col: '#6E3C46' },
    { axis: 'z', fixed: -6.35, pos: -10, dir: -1, speed: 5.4, col: '#CFD5DC' },
    // Doğu Sokak
    { axis: 'z', fixed: 8.85, pos: -20, dir: 1, speed: 4.5, col: '#D4A838' },
    { axis: 'z', fixed: 11.15, pos: 14, dir: -1, speed: 4.8, col: '#3E526B' },
    // Güney Caddesi
    { axis: 'x', fixed: 10.0, pos: -24, dir: 1, speed: 4.8, col: '#D4A838' },
    { axis: 'x', fixed: 10.0, pos: 12, dir: 1, speed: 4.8, col: '#CFD5DC' },
    { axis: 'x', fixed: 7.6, pos: 20, dir: -1, speed: 5.1, col: '#3A5E56' },
    { axis: 'x', fixed: 7.6, pos: -14, dir: -1, speed: 5.1, col: '#84464C' },
    // Kuzey Caddesi
    { axis: 'x', fixed: -7.5, pos: -16, dir: 1, speed: 4.6, col: '#485258' },
    { axis: 'x', fixed: -9.7, pos: 18, dir: -1, speed: 4.9, col: '#D4A838' }
  ].forEach((cd) => {
    const car = buildCityCar(cd.col);
    applyHorizonFadeToSubtree(car);
    if (cd.axis === 'z') {
      car.position.set(cd.fixed, STREET_Y + 0.06, cd.pos);
      car.rotation.y = cd.dir > 0 ? 0 : Math.PI;
    } else {
      car.position.set(cd.pos, STREET_Y + 0.06, cd.fixed);
      car.rotation.y = cd.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    Object.assign(car.userData, { axis: cd.axis, dir: cd.dir, speed: cd.speed, pos: cd.pos });
    group.add(car);
    movingCars.push(car);
  });

  // Park halindeki 7 mahalle aracı (kaldırımda değil, dış çevre caddelerinin asfalt sağ şerit kenarında!)
  [
    { x: -23.65, z: -16.5, rotY: 0, col: '#7A4A42' },
    { x: -23.65, z: 1.5, rotY: 0, col: '#556070' },
    { x: -23.65, z: 16.5, rotY: 0, col: '#3E5468' },
    { x: 23.65, z: -16.0, rotY: Math.PI, col: '#3E5860' },
    { x: 23.65, z: 16.0, rotY: Math.PI, col: '#C4C8D0' },
    { x: 1.5, z: 22.65, rotY: Math.PI / 2, col: '#4A5C52' },
    { x: 1.5, z: -22.65, rotY: -Math.PI / 2, col: '#845044' }
  ].forEach((pk) => {
    const pCar = buildCityCar(pk.col, false);
    applyHorizonFadeToSubtree(pCar);
    pCar.position.set(pk.x, STREET_Y + 0.06, pk.z);
    pCar.rotation.y = pk.rotY;
    group.add(pCar);
  });

  // --- 5. KALDIRIMLARDA YÜRÜYEN 4 AKŞAM YAYASI (SIFIR YOL / AĞAÇ / ARAÇ ÇAKIŞMASI!) ---
  const streetPedestrians = [];
  [
    // Batı kaldırımında yürüyen (x = -4.25, z ∈ [-4.4, +0.1] -> ağaç & duraktan tamamen temiz!)
    { axis: 'z', fixed: -4.25, min: -4.4, max: 0.1, pos: -2.2, dir: 1, speed: 0.72, gender: 'female', coat: '#B86A54' },
    // Karşı Batı kafe kaldırımında yürüyen (x = -10.85, z ∈ [-4.1, +4.1])
    { axis: 'z', fixed: -10.85, min: -4.1, max: 4.1, pos: 1.8, dir: -1, speed: 0.68, gender: 'male', coat: '#4D6178' },
    // Güney apartman önü kaldırımında yürüyen (z = +5.65, x ∈ [-3.6, +2.3])
    { axis: 'x', fixed: 5.65, min: -3.6, max: 2.3, pos: -1.0, dir: 1, speed: 0.76, gender: 'female', coat: '#6F5878' },
    // Doğu sokak kaldırımında yürüyen (x = +7.35, z ∈ [-4.1, +4.1])
    { axis: 'z', fixed: 7.35, min: -4.1, max: 4.1, pos: 0.5, dir: -1, speed: 0.65, gender: 'male', coat: '#4E6B5D' },
    // Güney karşı kaldırımda yürüyen
    { axis: 'x', fixed: 11.85, min: -4.2, max: 5.8, pos: 2.4, dir: -1, speed: 0.70, gender: 'male', coat: '#586A80' },
    // Kuzey karşı kaldırımda yürüyen
    { axis: 'x', fixed: -11.45, min: -4.2, max: 5.8, pos: -2.0, dir: 1, speed: 0.66, gender: 'female', coat: '#9E5860' },
    // Doğu karşı sokak kaldırımında yürüyen
    { axis: 'z', fixed: 12.95, min: -4.2, max: 4.2, pos: -1.5, dir: 1, speed: 0.72, gender: 'female', coat: '#6A7B64' },
    // Batı güney-batı kaldırımında yürüyen
    { axis: 'z', fixed: -10.85, min: 12.8, max: 20.0, pos: 15.0, dir: 1, speed: 0.68, gender: 'male', coat: '#6B5C4E' }
  ].forEach((pd, pi) => {
    const ch = buildBackgroundPassenger({
      gender: pd.gender,
      coatHex: pd.coat,
      pantsHex: '#272B34',
      hairHex: '#2B201A'
    });
    applyHorizonFadeToSubtree(ch.root);
    if (pd.axis === 'z') {
      ch.root.position.set(pd.fixed, STREET_Y + 0.14, pd.pos);
      ch.root.rotation.y = pd.dir > 0 ? 0 : Math.PI;
    } else {
      ch.root.position.set(pd.pos, STREET_Y + 0.14, pd.fixed);
      ch.root.rotation.y = pd.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    group.add(ch.root);
    streetPedestrians.push({ ch, ...pd, phase: pi * 1.5 });
  });

  // --- 6. 41 ADET AYNI KAT ÖLÇEĞİNDE (2.68m/kat!) GERÇEKÇİ 3D ŞEHİR APARTMANI + ZEMİN DÜKKANLARI! ---
  const aptTex3F = createScaledApartmentFacadeTexture(1, '#2D2A39', 3);
  const aptTex4F = createScaledApartmentFacadeTexture(2, '#343040', 4);
  const aptTex5F = createScaledApartmentFacadeTexture(3, '#27293A', 5);
  const aptTexWarm = createScaledApartmentFacadeTexture(5, '#3C323B', 4);
  const sideMat3F = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ map: aptTex3F }));
  const sideMat4F = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ map: aptTex4F }));
  const sideMat5F = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ map: aptTex5F }));
  const sideMatWarm = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ map: aptTexWarm }));
  const roofDarkMat = applyReelsHorizonFade(createPhysicalMat('#1C1D2A', 0.85, 0.08));
  const outerLedgeMat = applyReelsHorizonFade(createPhysicalMat('#454354', 0.82, 0.06));
  const beacons = [];

  const neighborApts = [
    // BİZİM ADADA BİTİŞİK KOMŞU APARTMAN + ZEMİN MAHALLE KAFESİ (x = +5.15, z = +0.25!)
    { x: 5.15, z: 0.25, dx: 3.8, dz: 5.1, floors: 4, mat: sideMatWarm, shop: 'south', shopGlow: shopGlowCafe, awn: 0, beacon: false },

    // BATI PENCEREMİZİN TAM KARŞISINDAKİ ANA BULVAR BLOKU (x = -14.2 & ikinci sıra -19.6!)
    { x: -14.2, z: -3.2, dx: 4.8, dz: 4.8, floors: 4, mat: sideMat4F, shop: 'east', shopGlow: shopGlowWarm, awn: 1, beacon: false },
    { x: -14.3, z: 2.7, dx: 5.0, dz: 5.2, floors: 5, mat: sideMat5F, shop: 'east', shopGlow: shopGlowCafe, awn: 0, beacon: true },
    { x: -19.6, z: -2.4, dx: 4.4, dz: 5.4, floors: 5, mat: sideMat5F, shop: null, beacon: false },
    { x: -19.6, z: 3.4, dx: 4.4, dz: 4.6, floors: 4, mat: sideMatWarm, shop: null, beacon: false },

    // KUZEY-BATI & GÜNEY-BATI KÖŞE BLOKLARI
    { x: -14.2, z: -14.6, dx: 5.0, dz: 5.0, floors: 4, mat: sideMat4F, shop: 'east', shopGlow: shopGlowMint, awn: 2, beacon: false },
    { x: -19.6, z: -15.0, dx: 4.4, dz: 5.2, floors: 5, mat: sideMat5F, shop: null, beacon: true },
    { x: -14.2, z: 14.8, dx: 5.0, dz: 5.0, floors: 4, mat: sideMatWarm, shop: 'east', shopGlow: shopGlowWarm, awn: 3, beacon: false },
    { x: -19.6, z: 15.2, dx: 4.4, dz: 4.8, floors: 5, mat: sideMat4F, shop: null, beacon: false },

    // GÜNEY KARŞI CADDE APARTMANLARI (z = +15.0)
    { x: -1.4, z: 15.0, dx: 5.2, dz: 5.0, floors: 4, mat: sideMat4F, shop: 'north', shopGlow: shopGlowWarm, awn: 1, beacon: false },
    { x: 4.6, z: 15.0, dx: 5.0, dz: 4.8, floors: 5, mat: sideMat5F, shop: 'north', shopGlow: shopGlowCafe, awn: 0, beacon: true },

    // KUZEY KARŞI CADDE APARTMANLARI (z = -14.6)
    { x: -1.5, z: -14.6, dx: 5.4, dz: 5.0, floors: 5, mat: sideMat5F, shop: 'south', shopGlow: shopGlowWarm, awn: 2, beacon: true },
    { x: 4.6, z: -14.6, dx: 4.8, dz: 4.8, floors: 4, mat: sideMat3F, shop: 'south', shopGlow: shopGlowMint, awn: 3, beacon: false },

    // DOĞU KARŞI SOKAK BLOKLARI (x = +16.4)
    { x: 16.2, z: -2.8, dx: 5.0, dz: 5.0, floors: 4, mat: sideMat4F, shop: 'west', shopGlow: shopGlowWarm, awn: 2, beacon: false },
    { x: 16.2, z: 3.0, dx: 5.0, dz: 5.0, floors: 5, mat: sideMat5F, shop: 'west', shopGlow: shopGlowCafe, awn: 1, beacon: true },
    { x: 16.6, z: -14.8, dx: 5.0, dz: 5.0, floors: 4, mat: sideMatWarm, shop: null, beacon: false },
    { x: 16.6, z: 15.0, dx: 5.0, dz: 5.0, floors: 4, mat: sideMat4F, shop: null, beacon: false },

    // === METROYU ARATMAYAN GENİŞ DIŞ ŞEHİR HALKASI (24 EK APARTMAN — 360° DOLU UFUK!) ===
    // Batı dış bulvar (x = -31.5 & -38.0)
    { x: -31.2, z: -16.0, dx: 5.4, dz: 5.6, floors: 5, mat: sideMat5F, shop: 'east', shopGlow: shopGlowWarm, awn: 0, beacon: false },
    { x: -31.2, z: -8.0, dx: 5.2, dz: 5.4, floors: 4, mat: sideMat4F, shop: 'east', shopGlow: shopGlowCafe, awn: 1, beacon: false },
    { x: -31.2, z: 0.2, dx: 5.6, dz: 5.6, floors: 5, mat: sideMatWarm, shop: 'east', shopGlow: shopGlowWarm, awn: 2, beacon: true },
    { x: -31.2, z: 8.4, dx: 5.2, dz: 5.4, floors: 4, mat: sideMat3F, shop: 'east', shopGlow: shopGlowMint, awn: 3, beacon: false },
    { x: -31.2, z: 16.4, dx: 5.4, dz: 5.6, floors: 5, mat: sideMat5F, shop: 'east', shopGlow: shopGlowWarm, awn: 0, beacon: false },
    { x: -38.0, z: -12.0, dx: 5.2, dz: 6.0, floors: 5, mat: sideMat4F, shop: null, beacon: false },
    { x: -38.0, z: 0.0, dx: 5.4, dz: 6.0, floors: 5, mat: sideMat5F, shop: null, beacon: false },
    { x: -38.0, z: 12.0, dx: 5.2, dz: 6.0, floors: 4, mat: sideMatWarm, shop: null, beacon: false },

    // Doğu dış bulvar (x = +31.2 & +38.0)
    { x: 31.2, z: -15.5, dx: 5.4, dz: 5.6, floors: 4, mat: sideMat4F, shop: 'west', shopGlow: shopGlowWarm, awn: 2, beacon: false },
    { x: 31.2, z: -7.5, dx: 5.2, dz: 5.4, floors: 5, mat: sideMat5F, shop: 'west', shopGlow: shopGlowCafe, awn: 0, beacon: true },
    { x: 31.2, z: 0.6, dx: 5.4, dz: 5.6, floors: 4, mat: sideMatWarm, shop: 'west', shopGlow: shopGlowMint, awn: 1, beacon: false },
    { x: 31.2, z: 8.8, dx: 5.4, dz: 5.4, floors: 5, mat: sideMat4F, shop: 'west', shopGlow: shopGlowWarm, awn: 3, beacon: false },
    { x: 31.2, z: 16.5, dx: 5.2, dz: 5.4, floors: 4, mat: sideMat3F, shop: 'west', shopGlow: shopGlowCafe, awn: 2, beacon: false },
    { x: 38.0, z: -6.0, dx: 5.2, dz: 6.2, floors: 5, mat: sideMat5F, shop: null, beacon: false },
    { x: 38.0, z: 6.5, dx: 5.2, dz: 6.2, floors: 5, mat: sideMat4F, shop: null, beacon: false },

    // Güney dış bulvar (z = +30.5 & +37.5)
    { x: -16.5, z: 30.5, dx: 5.6, dz: 5.2, floors: 5, mat: sideMat5F, shop: 'north', shopGlow: shopGlowWarm, awn: 1, beacon: false },
    { x: -8.0, z: 30.5, dx: 5.6, dz: 5.2, floors: 4, mat: sideMatWarm, shop: 'north', shopGlow: shopGlowCafe, awn: 0, beacon: false },
    { x: 1.0, z: 30.5, dx: 5.8, dz: 5.4, floors: 5, mat: sideMat4F, shop: 'north', shopGlow: shopGlowWarm, awn: 2, beacon: true },
    { x: 9.8, z: 30.5, dx: 5.4, dz: 5.2, floors: 4, mat: sideMat3F, shop: 'north', shopGlow: shopGlowMint, awn: 3, beacon: false },
    { x: 17.8, z: 30.5, dx: 5.4, dz: 5.2, floors: 5, mat: sideMat5F, shop: 'north', shopGlow: shopGlowWarm, awn: 1, beacon: false },

    // Kuzey dış bulvar (z = -30.5)
    { x: -16.5, z: -30.5, dx: 5.6, dz: 5.2, floors: 4, mat: sideMat4F, shop: 'south', shopGlow: shopGlowWarm, awn: 3, beacon: false },
    { x: -8.0, z: -30.5, dx: 5.4, dz: 5.2, floors: 5, mat: sideMat5F, shop: 'south', shopGlow: shopGlowCafe, awn: 2, beacon: true },
    { x: 1.0, z: -30.5, dx: 5.8, dz: 5.4, floors: 4, mat: sideMatWarm, shop: 'south', shopGlow: shopGlowWarm, awn: 0, beacon: false },
    { x: 10.0, z: -30.5, dx: 5.4, dz: 5.2, floors: 5, mat: sideMat4F, shop: 'south', shopGlow: shopGlowMint, awn: 1, beacon: false },
    { x: 18.0, z: -30.5, dx: 5.4, dz: 5.2, floors: 4, mat: sideMat3F, shop: 'south', shopGlow: shopGlowWarm, awn: 2, beacon: false }
  ];

  neighborApts.forEach((ap, idx) => {
    const h = ap.floors * 2.68;
    const aGrp = new THREE.Group();
    aGrp.position.set(ap.x, STREET_Y + 0.14, ap.z);

    const sideMat = ap.mat;
    const bMesh = new THREE.Mesh(
      new THREE.BoxGeometry(ap.dx, h, ap.dz),
      [sideMat, sideMat, roofDarkMat, roofDarkMat, sideMat, sideMat]
    );
    bMesh.position.set(0, h / 2, 0);
    aGrp.add(bMesh);

    // Gerçek 3D çıkıntılı kat silmeleri
    for (let f = 1; f <= ap.floors; f++) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(ap.dx + 0.22, 0.13, ap.dz + 0.22), outerLedgeMat);
      ledge.position.set(0, f * 2.68, 0);
      aGrp.add(ledge);
    }

    // Zemin kat ışıklı mahalle dükkanı vitrini & renkli tenteleri
    if (ap.shop) {
      const awnMat = awningMats[ap.awn % awningMats.length];
      if (ap.shop === 'east' || ap.shop === 'west') {
        const sSign = ap.shop === 'east' ? 1 : -1;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(ap.dz * 0.72, 1.55), ap.shopGlow);
        win.rotation.y = sSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        win.position.set(sSign * (ap.dx * 0.5 + 0.03), 0.98, 0);
        aGrp.add(win);
        const awn = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, ap.dz * 0.78), awnMat);
        awn.position.set(sSign * (ap.dx * 0.5 + 0.30), 1.88, 0);
        awn.rotation.z = -sSign * 0.22;
        aGrp.add(awn);
      } else {
        const sSign = ap.shop === 'south' ? 1 : -1;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(ap.dx * 0.72, 1.55), ap.shopGlow);
        if (sSign < 0) win.rotation.y = Math.PI;
        win.position.set(0, 0.98, sSign * (ap.dz * 0.5 + 0.03));
        aGrp.add(win);
        const awn = new THREE.Mesh(new THREE.BoxGeometry(ap.dx * 0.78, 0.14, 0.65), awnMat);
        awn.position.set(0, 1.88, sSign * (ap.dz * 0.5 + 0.30));
        awn.rotation.x = sSign * 0.22;
        aGrp.add(awn);
      }
    }

    // Çatı mekanik odası & klima ünitesi
    const pent = new THREE.Mesh(new THREE.BoxGeometry(ap.dx * 0.40, 0.78, ap.dz * 0.40), roofDarkMat);
    pent.position.set(-ap.dx * 0.12, h + 0.39, ap.dz * 0.08);
    aGrp.add(pent);
    const acUnit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.48), concreteTrimMat);
    acUnit.position.set(ap.dx * 0.22, h + 0.21, -ap.dz * 0.20);
    aGrp.add(acUnit);

    if (ap.beacon) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.2, 6), concreteTrimMat);
      ant.position.set(-ap.dx * 0.12, h + 1.32, ap.dz * 0.08);
      aGrp.add(ant);
      const bl = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 8, 6),
        new THREE.MeshBasicMaterial({ color: '#FF4B5C', transparent: true, opacity: 0.9 })
      );
      bl.position.set(-ap.dx * 0.12, h + 1.96, ap.dz * 0.08);
      bl.userData.phase = idx * 1.5;
      aGrp.add(bl);
      beacons.push(bl);
    }
    group.add(aGrp);
  });

  // --- 7. KENDİ APARTMANIMIZIN ALT 2 GERÇEK 3D KATI (BİREBİR AYNI KAT YÜKSEKLİĞİ & BALKONLAR!) ---
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.14, ROOM_D + 0.30), floorMat);
  floor.position.set(0, -0.07, zCenter);
  group.add(floor);

  const slabEdge = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.46, 0.18, ROOM_D + 0.46), concreteTrimMat);
  slabEdge.position.set(0, -0.22, zCenter);
  group.add(slabEdge);

  const lowerWinLitMat = new THREE.MeshBasicMaterial({ color: '#FFDCA0' });
  const lowerWinDimMat = new THREE.MeshBasicMaterial({ color: '#1B2438' });

  [0, 1].forEach((flIdx) => {
    const flTop = -0.22 - flIdx * 2.60;
    const flCenterY = flTop - 1.30;

    const flBody = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 2.54, ROOM_D + 0.30), exteriorMat);
    flBody.position.set(0, flCenterY, zCenter);
    group.add(flBody);

    const flLedge = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.46, 0.16, ROOM_D + 0.46), concreteTrimMat);
    flLedge.position.set(0, flTop - 2.60, zCenter);
    group.add(flLedge);

    const wMat = flIdx === 0 ? lowerWinLitMat : lowerWinDimMat;
    const lowWin = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 1.28), wMat);
    lowWin.rotation.y = -Math.PI / 2;
    lowWin.position.set(-halfW - 0.165, flCenterY + 0.12, 0.15);
    group.add(lowWin);

    const lowBalc = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.96), concreteTrimMat);
    lowBalc.position.set(-halfW - 0.36, flCenterY - 0.56, 0.15);
    group.add(lowBalc);
    const lowRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.92), balconyMetal);
    lowRail.position.set(-halfW - 0.60, flCenterY - 0.12, 0.15);
    group.add(lowRail);

    if (flIdx === 0) {
      const sWin = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.24), lowerWinLitMat);
      sWin.position.set(0, flCenterY + 0.12, zMax + 0.165);
      group.add(sWin);
    } else {
      const lobbyDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.05), lowerWinLitMat);
      lobbyDoor.position.set(0, STREET_Y + 1.18, zMax + 0.165);
      group.add(lobbyDoor);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.10, 0.72), concreteTrimMat);
      awning.position.set(0, STREET_Y + 2.28, zMax + 0.48);
      group.add(awning);
    }
  });

  // Alt kat dış köşe kolonları (her zaman görünür) + üst kat köşe kolonları (kesit duvarlarla gizlenir!)
  const upperCornerCols = [];
  [
    { x: -halfW - 0.16, z: zMin - 0.16, wA: 'n', wB: 'w' },
    { x: halfW + 0.16, z: zMin - 0.16, wA: 'n', wB: 'e' },
    { x: -halfW - 0.16, z: zMax + 0.16, wA: 's', wB: 'w' },
    { x: halfW + 0.16, z: zMax + 0.16, wA: 's', wB: 'e' }
  ].forEach((c) => {
    const lowCol = new THREE.Mesh(new THREE.BoxGeometry(0.20, 5.4, 0.20), concreteTrimMat);
    lowCol.position.set(c.x, -2.85, c.z);
    group.add(lowCol);
    const upCol = new THREE.Mesh(new THREE.BoxGeometry(0.20, ROOM_H + 0.30, 0.20), concreteTrimMat);
    upCol.position.set(c.x, ROOM_H * 0.5, c.z);
    group.add(upCol);
    upperCornerCols.push({ mesh: upCol, wA: c.wA, wB: c.wB });
  });

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.25, 0.018, 2.75),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: rugTex })
  );
  rug.position.set(0.05, 0.009, 0.18);
  group.add(rug);

  // --- 8. KUZEY DUVARI (Z = -1.95) — KOLTUK ARKASI POSTER + YÜZER RAF ---
  const northWall = new THREE.Group();
  const nSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  nSlab.position.set(0, ROOM_H / 2, zMin - 0.07);
  northWall.add(nSlab);
  const nExt = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, ROOM_H, 0.02), exteriorMat);
  nExt.position.set(0, ROOM_H / 2, zMin - 0.145);
  northWall.add(nExt);
  const nBase = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.11, 0.03), trimMat);
  nBase.position.set(0, 0.055, zMin + 0.015);
  northWall.add(nBase);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 0.03), woodFurnitureMat);
  frame.position.set(0.08, 1.72, zMin + 0.02);
  northWall.add(frame);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.54), createPhysicalMat('#212744', 0.8));
  poster.position.set(0.08, 1.72, zMin + 0.038);
  northWall.add(poster);
  const posterMoon = new THREE.Mesh(new THREE.CircleGeometry(0.10, 18), createPhysicalMat('#E5C399', 0.72));
  posterMoon.position.set(0.24, 1.82, zMin + 0.042);
  northWall.add(posterMoon);

  // Yüzer duvar rafı + minik saksı & kitaplar (sağ üstte, sıcak salon dokusu)
  const floatShelf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.038, 0.20), woodFurnitureMat);
  floatShelf.position.set(1.42, 1.66, zMin + 0.10);
  northWall.add(floatShelf);
  const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.09, 10), createPhysicalMat('#C27D5E', 0.72));
  miniPot.position.set(1.18, 1.725, zMin + 0.10);
  northWall.add(miniPot);
  const miniPlant = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), hedgeMat);
  miniPlant.position.set(1.18, 1.80, zMin + 0.10);
  northWall.add(miniPlant);
  ['#4A6B82', '#9E545A', '#D4A85A'].forEach((col, bi) => {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.17 + (bi % 2) * 0.03, 0.13), createPhysicalMat(col, 0.75));
    bk.position.set(1.52 + bi * 0.055, 1.765 + (bi % 2) * 0.015, zMin + 0.10);
    northWall.add(bk);
  });
  group.add(northWall);

  // --- 9. BATI DUVARI (X = -2.40) — BÜYÜK BALKON PENCERESİ & 3D BALKON TERASI! ---
  const westWall = new THREE.Group();
  const winZ = 0.15;
  const winW = 1.68;
  const winH = 1.28;
  const winY = 1.46;
  const xMidW = -halfW - 0.07;

  const wLower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, ROOM_D), wallMat);
  wLower.position.set(xMidW, 0.41, zCenter);
  westWall.add(wLower);
  const wUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.50, ROOM_D), wallMat);
  wUpper.position.set(xMidW, 2.35, zCenter);
  westWall.add(wUpper);
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.32, 1.26), wallMat);
  wBack.position.set(xMidW, 1.46, zMin + 0.63);
  westWall.add(wBack);
  const wFront = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.32, 1.46), wallMat);
  wFront.position.set(xMidW, 1.46, zMax - 0.73);
  westWall.add(wFront);

  const wExtL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.82, ROOM_D), exteriorMat);
  wExtL.position.set(xMidW - 0.075, 0.41, zCenter);
  westWall.add(wExtL);
  const wExtU = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.50, ROOM_D), exteriorMat);
  wExtU.position.set(xMidW - 0.075, 2.35, zCenter);
  westWall.add(wExtU);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, winW + 0.14), trimMat);
  sill.position.set(-halfW - 0.02, winY - winH / 2 - 0.02, winZ);
  westWall.add(sill);
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.04), trimMat);
  mullionV.position.set(xMidW, winY, winZ);
  westWall.add(mullionV);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, winW), trimMat);
  mullionH.position.set(xMidW, winY + 0.12, winZ);
  westWall.add(mullionH);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(xMidW + 0.02, winY, winZ);
  westWall.add(winGlass);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, winW + 0.44, 8), trimMat);
  rod.rotation.x = Math.PI / 2;
  rod.position.set(-halfW + 0.09, winY + winH / 2 + 0.14, winZ);
  westWall.add(rod);
  [-0.90, 0.90].forEach((dz) => {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.10, 1.66, 10), curtainMat);
    drape.scale.set(0.55, 1.0, 1.25);
    drape.position.set(-halfW + 0.09, winY - 0.04, winZ + dz);
    westWall.add(drape);
  });

  const bFloor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.96), concreteTrimMat);
  bFloor.position.set(-halfW - 0.36, 0.72, winZ);
  westWall.add(bFloor);
  const bTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.038, 1.92), balconyMetal);
  bTopRail.position.set(-halfW - 0.60, 1.16, winZ);
  westWall.add(bTopRail);
  for (let i = 0; i < 9; i++) {
    const bz = winZ - 0.92 + (i / 8) * 1.84;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 6), balconyMetal);
    bar.position.set(-halfW - 0.60, 0.94, bz);
    westWall.add(bar);
  }
  group.add(westWall);

  // --- 10. DOĞU DUVARI (X = +2.40) — SALON KAPISI, KİTAPLIK & DUVAR APLİĞİ ---
  const eastWall = new THREE.Group();
  const xMidE = halfW + 0.07;

  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D), wallMat);
  eSlab.position.set(xMidE, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);
  const eExt = new THREE.Mesh(new THREE.BoxGeometry(0.02, ROOM_H, ROOM_D), exteriorMat);
  eExt.position.set(xMidE + 0.075, ROOM_H / 2, zCenter);
  eastWall.add(eExt);
  const eBase = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, ROOM_D), trimMat);
  eBase.position.set(halfW - 0.015, 0.055, zCenter);
  eastWall.add(eBase);

  // Salon kapısı Doğu duvarında
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.04, 0.96), woodFurnitureMat);
  doorPanel.position.set(halfW - 0.01, 1.02, 1.15);
  eastWall.add(doorPanel);
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 1.08), trimMat);
  doorFrameTop.position.set(halfW - 0.01, 2.07, 1.15);
  eastWall.add(doorFrameTop);
  const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  doorHandle.position.set(halfW - 0.05, 0.98, 0.80);
  eastWall.add(doorHandle);

  // Doğu duvarı şık dikey salon kitaplığı (kapıdan ve yan sehpadan temiz boşluklu!)
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.72, 0.86), woodFurnitureMat);
  shelfFrame.position.set(halfW - 0.15, 0.86, -1.20);
  eastWall.add(shelfFrame);
  const shelfColors = ['#4B6882', '#9C4D59', '#C99B52', '#4E705D', '#765D87'];
  [0.36, 0.78, 1.20, 1.56].forEach((sy, ri) => {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.78), wallMat);
    slot.position.set(halfW - 0.18, sy, -1.20);
    eastWall.add(slot);
    for (let bi = 0; bi < 6; bi++) {
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.19 + ((bi + ri) % 3) * 0.025, 0.07),
        createPhysicalMat(shelfColors[(bi + ri) % shelfColors.length], 0.76)
      );
      bk.position.set(halfW - 0.19, sy - 0.04, -1.46 + bi * 0.10);
      eastWall.add(bk);
    }
  });

  // Duvar apliği
  const sconce = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 10, 8),
    createPhysicalMat('#F3CE9B', 0.4, 0.0, { emissive: new THREE.Color('#D48D4C'), emissiveIntensity: 0.7 })
  );
  sconce.position.set(halfW - 0.07, 1.66, -0.30);
  eastWall.add(sconce);
  group.add(eastWall);

  // --- 11. GÜNEY DUVARI (Z = +2.45) — KOLTUĞUN TAM KARŞISINDA TV ÜNİTESİ & GENİŞ TV! ---
  const southWall = new THREE.Group();
  const zMidS = zMax + 0.07;

  const sSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  sSlab.position.set(0, ROOM_H / 2, zMidS);
  southWall.add(sSlab);
  const sExt = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, ROOM_H, 0.02), exteriorMat);
  sExt.position.set(0, ROOM_H / 2, zMidS + 0.075);
  southWall.add(sExt);
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.11, 0.03), trimMat);
  sBase.position.set(0, 0.055, zMax - 0.015);
  southWall.add(sBase);

  // Ceviz TV Medya Ünitesi — KOLTUĞUN TAM KARŞISINDA!
  const tvConsole = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.46, 0.42), woodFurnitureMat);
  tvConsole.position.set(0.08, 0.25, zMax - 0.24);
  southWall.add(tvConsole);
  [-0.55, 0.08, 0.71].forEach((tx) => {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.02), brassMat);
    pull.position.set(tx, 0.32, zMax - 0.46);
    southWall.add(pull);
  });
  // Soundbar + seramik vazo
  const soundbar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.065, 0.11), createPhysicalMat('#1A1C24', 0.32, 0.5));
  soundbar.position.set(0.08, 0.515, zMax - 0.24);
  southWall.add(soundbar);
  const tvVase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.22, 10), createPhysicalMat('#C8B4A0', 0.55));
  tvVase.position.set(0.82, 0.59, zMax - 0.24);
  southWall.add(tvVase);

  const tvFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.84, 0.048),
    createPhysicalMat('#111218', 0.24, 0.48)
  );
  tvFrame.position.set(0.08, 1.18, zMax - 0.045);
  southWall.add(tvFrame);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.40, 0.76),
    createPhysicalMat('#1A1D28', 0.16, 0.35)
  );
  tvScreen.rotation.y = Math.PI;
  tvScreen.position.set(0.08, 1.18, zMax - 0.072);
  southWall.add(tvScreen);
  const tvLed = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), new THREE.MeshBasicMaterial({ color: '#FF3B48' }));
  tvLed.position.set(-0.56, 0.78, zMax - 0.075);
  southWall.add(tvLed);

  const tvPot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 12), createPhysicalMat('#5B5368', 0.72));
  tvPot.position.set(-1.42, 0.16, zMax - 0.34);
  southWall.add(tvPot);
  const tvLeafMat = createPhysicalMat('#365B46', 0.76);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.45, 6), tvLeafMat);
    stem.position.set(-1.42 + Math.cos(a) * 0.04, 0.46, zMax - 0.34 + Math.sin(a) * 0.04);
    stem.rotation.z = -Math.cos(a) * 0.25;
    southWall.add(stem);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), tvLeafMat);
    lf.scale.set(0.9, 1.25, 0.4);
    lf.position.set(-1.42 + Math.cos(a) * 0.11, 0.68 + (i % 2) * 0.12, zMax - 0.34 + Math.sin(a) * 0.11);
    southWall.add(lf);
  }
  group.add(southWall);

  // --- 12. ÇATI TERASI & PARAPET ---
  const ceilingGroup = new THREE.Group();
  const ceilSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.36, 0.14, ROOM_D + 0.36), ceilingMat);
  ceilSlab.position.set(0, ROOM_H + 0.07, zCenter);
  ceilingGroup.add(ceilSlab);

  const parH = 0.42;
  const parN = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.44, parH, 0.14), exteriorMat);
  parN.position.set(0, ROOM_H + 0.14 + parH / 2, zMin - 0.14);
  ceilingGroup.add(parN);
  const parS = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.44, parH, 0.14), exteriorMat);
  parS.position.set(0, ROOM_H + 0.14 + parH / 2, zMax + 0.14);
  ceilingGroup.add(parS);
  const parW = new THREE.Mesh(new THREE.BoxGeometry(0.14, parH, ROOM_D + 0.44), exteriorMat);
  parW.position.set(-halfW - 0.14, ROOM_H + 0.14 + parH / 2, zCenter);
  ceilingGroup.add(parW);
  const parE = new THREE.Mesh(new THREE.BoxGeometry(0.14, parH, ROOM_D + 0.44), exteriorMat);
  parE.position.set(halfW + 0.14, ROOM_H + 0.14 + parH / 2, zCenter);
  ceilingGroup.add(parE);

  const roofBox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.65, 1.05), concreteTrimMat);
  roofBox.position.set(0.95, ROOM_H + 0.46, zMin + 0.85);
  ceilingGroup.add(roofBox);
  group.add(ceilingGroup);

  // --- 13. KOLTUK + YAN SEHPA + GERÇEK BOYUTTA ORTA SEHPA + LAMBADER ---
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.32, 0.82), sofaMat);
  sofaBase.position.set(0.08, 0.18, -1.37);
  group.add(sofaBase);

  [-0.43, 0.59].forEach((cx) => {
    const seatCush = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.14, 0.76), sofaMat);
    seatCush.position.set(cx, 0.40, -1.34);
    group.add(seatCush);
  });

  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 0.22), sofaMat);
  sofaBack.position.set(0.08, 0.74, -1.72);
  sofaBack.rotation.x = -0.10;
  group.add(sofaBack);

  [-0.98, 1.14].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.40, 0.82), sofaMat);
    arm.position.set(ax, 0.50, -1.36);
    group.add(arm);
  });

  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.54), blanketMat);
  blanket.position.set(1.14, 0.46, -1.26);
  group.add(blanket);

  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), cushionMat);
  pillow.scale.set(1.15, 0.95, 0.44);
  pillow.position.set(-0.56, 0.62, -1.50);
  pillow.rotation.z = 0.22;
  group.add(pillow);

  // Koltuk yanı yuvarlak yan sehpa + sıcak abajur
  const sideTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 16), woodFurnitureMat);
  sideTop.position.set(1.62, 0.50, -1.35);
  group.add(sideTop);
  const sideStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.48, 10), trimMat);
  sideStem.position.set(1.62, 0.24, -1.35);
  group.add(sideStem);
  const tableLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.14, 10), createPhysicalMat('#C29874', 0.5));
  tableLampBase.position.set(1.62, 0.59, -1.35);
  group.add(tableLampBase);
  const tableLampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.16, 12),
    createPhysicalMat('#F4D8AE', 0.8, 0.0, { emissive: new THREE.Color('#D68E49'), emissiveIntensity: 0.55 })
  );
  tableLampShade.position.set(1.62, 0.74, -1.35);
  group.add(tableLampShade);

  // Gerçekçi erişim mesafesinde orta sehpa (koltuğa 30cm yakınlaştırıldı: z = -0.06, y = 0.47m!)
  const coffeeTableGrp = new THREE.Group();
  coffeeTableGrp.position.set(0.22, 0, -0.06);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.055, 0.66), woodFurnitureMat);
  tableTop.position.set(0, 0.455, 0);
  coffeeTableGrp.add(tableTop);
  const tableShelf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.032, 0.50), woodFurnitureMat);
  tableShelf.position.set(0, 0.19, 0);
  coffeeTableGrp.add(tableShelf);
  [[-0.58, -0.23], [0.58, -0.23], [-0.58, 0.23], [0.58, 0.23]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.44, 8), woodFurnitureMat);
    leg.position.set(x, 0.22, z);
    coffeeTableGrp.add(leg);
  });

  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.095, 12), createPhysicalMat('#D8C8B8', 0.45));
  mug.position.set(-0.32, 0.53, -0.04);
  coffeeTableGrp.add(mug);
  const tableBook = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.22), createPhysicalMat('#46586B', 0.72));
  tableBook.position.set(0.26, 0.495, 0.04);
  tableBook.rotation.y = 0.22;
  coffeeTableGrp.add(tableBook);
  const remote = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.016, 0.16), createPhysicalMat('#1B1D24', 0.4));
  remote.position.set(-0.04, 0.49, 0.10);
  remote.rotation.y = -0.35;
  coffeeTableGrp.add(remote);
  group.add(coffeeTableGrp);

  // Köşe lambaderi
  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.62, 8), trimMat);
  lampStand.position.set(-1.72, 0.81, -1.35);
  group.add(lampStand);
  const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.03, 14), trimMat);
  lampFoot.position.set(-1.72, 0.015, -1.35);
  group.add(lampFoot);
  const floorShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.22, 0.30, 16),
    createPhysicalMat('#E5C399', 0.82, 0.0, { emissive: new THREE.Color('#C98648'), emissiveIntensity: 0.48 })
  );
  floorShade.position.set(-1.72, 1.64, -1.35);
  group.add(floorShade);

  // Sade dopamin uyarı kıvılcımları
  const reelsSparks = [];
  const sparkCols = ['#FF4E6B', '#A66BFF', '#FF7B54', '#5CA8FF'];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: sparkCols[i % sparkCols.length],
      transparent: true,
      opacity: 0.76
    });
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), mat);
    sp.userData.angle = (i / 8) * Math.PI * 2;
    sp.userData.radius = 0.26 + (i % 2) * 0.08;
    sp.userData.speed = 2.2 + (i % 3) * 0.45;
    sp.userData.yOff = (i % 3) * 0.07 - 0.02;
    group.add(sp);
    reelsSparks.push(sp);
  }

  let lastDraw = 0;
  function drawReelsScreen(t, parts) {
    const canvas = parts.screenCanvas;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const period = 2.0;
    const cycle = Math.floor(t / period);
    const localT = (t % period) / period;
    const swipeProg = localT > 0.78 ? (localT - 0.78) / 0.22 : 0;
    const eased = swipeProg * swipeProg * (3 - 2 * swipeProg);

    const cardThemes = [
      ['#FF4F7B', '#6A3093'],
      ['#3A7BD5', '#00D2FF'],
      ['#F857A6', '#FF5858'],
      ['#7F00FF', '#E100FF']
    ];

    const drawCard = (idx, offY) => {
      const [c1, c2] = cardThemes[idx % cardThemes.length];
      const grad = ctx.createLinearGradient(0, offY, w, offY + h);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, offY, w, h);

      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.beginPath();
      ctx.arc(w * 0.5, offY + h * 0.42 + Math.sin(t * 5.2 + idx) * 14, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FF3E6C';
      ctx.beginPath();
      ctx.arc(w - 18, offY + h * 0.64, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(14, offY + h - 42, 64, 7);
    };

    ctx.clearRect(0, 0, w, h);
    drawCard(cycle, -eased * h);
    if (eased > 0.01) drawCard(cycle + 1, (1 - eased) * h);
    parts.screenTex.needsUpdate = true;
    return eased;
  }

  const _camLocal = new THREE.Vector3();

  return {
    group,
    cameraPreset: {
      position: [2.85, 1.52, 3.10],
      target: [0.22, 0.86, -0.55]
    },
    lightConfig: {
      a: { color: '#FFB973', intensity: 1.05, distance: 5.5, decay: 1.6, pos: [-1.58, 1.55, -1.25] },
      b: { color: '#968CFF', intensity: 1.25, distance: 2.6, decay: 1.8, pos: [0.50, 1.08, -0.68] }
    },
    update(ch, delta, t, _audioEnergy, opacity, camera, sceneManager) {
      if (camera) {
        _camLocal.copy(camera.position);
        group.worldToLocal(_camLocal);
        const showFullBldg = Math.hypot(_camLocal.x, _camLocal.z - zCenter) > 7.8;
        northWall.visible = showFullBldg || _camLocal.z > zMin + 0.04;
        southWall.visible = showFullBldg || _camLocal.z < zMax - 0.04;
        westWall.visible = showFullBldg || _camLocal.x > -halfW + 0.04;
        eastWall.visible = showFullBldg || _camLocal.x < halfW - 0.04;
        ceilingGroup.visible = showFullBldg || _camLocal.y < ROOM_H - 0.04;
        const visMap = { n: northWall.visible, s: southWall.visible, w: westWall.visible, e: eastWall.visible };
        for (const uc of upperCornerCols) {
          uc.mesh.visible = showFullBldg || (visMap[uc.wA] && visMap[uc.wB]);
        }
      }

      const p = ch.parts;
      // Karakter koltuğun ortasındaki minder birleşimine değil, doğrudan sağ koltuk minderinin
      // ortasına (x = +0.52) rahat ve doğal biçimde oturur!
      ch.root.position.set(0.52, 0.0, -1.04);
      ch.root.rotation.set(0, -0.10, 0);

      p.hips.position.set(0, 0.54, 0);
      p.torso.rotation.set(0.14, 0, 0);
      p.headPivot.rotation.set(0.34 + Math.sin(t * 2.0) * 0.018, 0.02, 0);

      p.leftLeg.hip.rotation.set(-1.46, 0.08, 0);
      p.leftLeg.knee.rotation.set(1.46, 0, 0);
      p.leftLeg.foot.rotation.set(0, 0, 0);
      p.rightLeg.hip.rotation.set(-1.46, -0.08, 0);
      p.rightLeg.knee.rotation.set(1.46, 0, 0);
      p.rightLeg.foot.rotation.set(0, 0, 0);

      let swipeAmt = 0;
      if (t - lastDraw > 0.065) {
        lastDraw = t;
        swipeAmt = drawReelsScreen(t, p);
      } else {
        const localT = (t % 2.0) / 2.0;
        swipeAmt = localT > 0.78 ? (localT - 0.78) / 0.22 : 0;
      }

      // === GERÇEKÇİ & 0mm ÇAKIŞMASIZ TELEFON TUTUŞU VE KAYDIRMA (KIZ & ERKEK TAM HİZALI!) ===
      // Sol kol (-X) telefonu ön kol eksenine TAM PARALEL düzlemde tutar (rotation = 0 -> telefonun arka yüzü
      // sol avucun üstünde 100% düz oturur, sol el telefonun içinden ASLA geçmez!)
      const isFem = ch.gender === 'female';
      p.leftArm.shoulder.rotation.set(-0.66, 0.16, isFem ? 0.20 : 0.23);
      p.leftArm.elbow.rotation.set(-1.12, 0.08, isFem ? 0.25 : 0.29);
      p.phoneGroup.position.set(0.034, -0.268, 0.045);
      p.phoneGroup.rotation.set(0.0, 0.0, 0.0);

      // Sağ kol (+X) telefon ekran düzleminin TAM ÜSTÜNDEN (~1cm temiz boşlukla!) yukarı doğru kaydırır;
      // sağ el hiçbir karede siyah telefon gövdesinin içine GİRMEZ!
      const swipeUp = Math.sin(swipeAmt * Math.PI) * 0.14;
      p.rightArm.shoulder.rotation.set(-0.82 - swipeUp * 0.16, -0.14, isFem ? -0.21 : -0.25);
      p.rightArm.elbow.rotation.set(-1.24 - swipeUp * 0.56, -0.06, isFem ? -0.20 : -0.24);

      if (sceneManager?.dioramaLightB) {
        sceneManager.dioramaLightB.intensity = 1.2 + Math.sin(t * 7.2) * 0.22 + swipeUp * 1.4;
      }

      // Gece caddelerinde akan 13 araç (dönen 4 tekerlekli, akşam sisinde yumuşakça kaybolur!)
      for (const car of movingCars) {
        const u = car.userData;
        u.pos += delta * u.speed * u.dir;
        if (u.pos > 44) u.pos = -44;
        if (u.pos < -44) u.pos = 44;
        if (u.axis === 'z') {
          car.position.z = u.pos;
        } else {
          car.position.x = u.pos;
        }
        const fade = THREE.MathUtils.clamp((44 - Math.abs(u.pos)) / 4.0, 0.001, 1);
        car.scale.setScalar(fade);
        const wStep = (delta * u.speed) / 0.21;
        if (u.wheels) {
          for (const wh of u.wheels) wh.rotation.x += wStep;
        }
      }

      // Kaldırımlarda yürüyen 4 akşam yayası
      for (const tp of streetPedestrians) {
        tp.pos += delta * tp.speed * tp.dir;
        if (tp.pos > tp.max) {
          tp.pos = tp.max;
          tp.dir = -1;
          tp.ch.root.rotation.y = tp.axis === 'z' ? Math.PI : -Math.PI / 2;
        } else if (tp.pos < tp.min) {
          tp.pos = tp.min;
          tp.dir = 1;
          tp.ch.root.rotation.y = tp.axis === 'z' ? 0 : Math.PI / 2;
        }
        if (tp.axis === 'z') {
          tp.ch.root.position.z = tp.pos;
        } else {
          tp.ch.root.position.x = tp.pos;
        }
        const st = Math.sin(t * 4.2 + tp.phase);
        tp.ch.parts.leftLeg.hip.rotation.x = st * 0.42;
        tp.ch.parts.rightLeg.hip.rotation.x = -st * 0.42;
        tp.ch.parts.leftArm.shoulder.rotation.x = -st * 0.34;
        tp.ch.parts.rightArm.shoulder.rotation.x = st * 0.34;
      }

      for (const b of beacons) {
        const blink = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + b.userData.phase), 3.0);
        b.material.opacity = blink * opacity;
      }

      for (const sp of reelsSparks) {
        const a = sp.userData.angle + t * sp.userData.speed;
        const jitter = Math.sin(t * 10.5 + sp.userData.angle * 3.0) * 0.022;
        const r = sp.userData.radius + jitter;
        sp.position.set(
          0.52 + Math.cos(a) * r,
          1.34 + sp.userData.yOff + Math.sin(t * 5.0 + sp.userData.angle) * 0.04,
          -0.96 + Math.sin(a) * r * 0.72
        );
        sp.rotation.x += 0.06;
        sp.rotation.y += 0.09;
        sp.scale.setScalar(0.68 + 0.45 * (0.5 + 0.5 * Math.sin(t * 8.5 + sp.userData.angle)));
      }
    }
  };
}
