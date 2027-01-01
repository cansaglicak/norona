/**
 * metroScene.js
 * ------------------------------------------------------------
 * GERÇEK İSTANBUL M2 (YENİKAPI — HACIOSMAN · SONRAKİ DURAK: ATATÜRK OTO SANAYİ)
 * 5 VAGONLU KÖRÜKLÜ METRO TRENİ + BAŞ/KUYRUK VATMAN KABİNLERİ + GERÇEKÇİ ŞEHİR FİZİĞİ:
 *  - Toplam ~28.5 m uzunluğunda 5 bağlı yolcu vagonu + 4 esnek körük +
 *    baş/kuyruk cam bölmeli gerçek vatman kabinleri (ön kabinde vatman!).
 *  - TEK BÜTÜN HAREKETLİ ŞEHİR DÜNYASI (4 x 22m = 88m kesintisiz şehir blokları):
 *      · Viyadük ayakları, katener direkleri, alt geçit caddeleri, kaldırımlar,
 *        binalar, araçlar ve yayalar BİRLİKTE metro hızıyla (-X yönünde) akar!
 *      · Her bina yalnızca kendi imar adasındadır -> bina, yol, kaldırım ve
 *        viyadük ayağı ASLA birbirinin içine girmez!
 *      · Alt geçit araçları kendi şeritlerinde Z yönünde giderken aynı anda
 *        caddeyle birlikte metronun altından geçip gider (gerçek bağıl hız!).
 *      · Paralel bulvardaki araçlar da metro hızına göre gerçek bağıl hızla
 *        akar; yayalar kendi kaldırımlarında yürüyerek geride kalır!
 */

import * as THREE from 'three';
import {
  createPhysicalMat,
  createMetroFloorTexture,
  createMetroMapTexture,
  createMetroDestSignTexture,
  createBallastTrackTexture,
  createNightCityPanoramaTexture,
  createScaledApartmentFacadeTexture,
  createAsphaltRoadTexture,
  createFabricTexture,
  buildRealisticCityCar
} from './dioramaMaterials.js?v=v22';
import {
  buildBackgroundPassenger,
  buildOpenReadingBook,
  updateRealisticBookReading,
  bakeCharacterHands,
  solveArmIK,
  computeHandRollForWorldPalm,
  setEyeGaze
} from '../characterBuilder.js?v=v21';
import {
  batchStaticMeshes,
  freezeStaticMatrices
} from '../renderOptimizer.js?v=v1';

export function buildMetroScene() {
  const group = new THREE.Group();
  group.name = 'scene_metro';

  const floorTex = createMetroFloorTexture();
  const seatTex = createFabricTexture('#395670', 'rgba(18, 30, 44, 0.28)');
  const mapTex = createMetroMapTexture();
  const destFrontTex = createMetroDestSignTexture('M2  HACIOSMAN');
  const destRearTex = createMetroDestSignTexture('M2  YENİKAPI');
  const ballastTex = createBallastTrackTexture();
  const skyTex = createNightCityPanoramaTexture();
  const roadTex = createAsphaltRoadTexture();
  const crossRoadTex = roadTex.clone();
  crossRoadTex.repeat.set(4, 1);
  crossRoadTex.needsUpdate = true;

  const bldgTex4 = createScaledApartmentFacadeTexture(4, '#2A2C3B', 4);
  const bldgTex5 = createScaledApartmentFacadeTexture(7, '#323040', 5);
  const bldgTex3 = createScaledApartmentFacadeTexture(9, '#252A38', 3);

  // Gerçekçi akşam şehir ufku sisi (sıfır shader yeniden derleme, 100% opak — uzak binalar yumuşakça sise karışır!)
  const HORIZON_MIST_SRGB = new THREE.Vector3(0x14 / 255, 0x1b / 255, 0x29 / 255);
  function applyHorizonFade(mat) {
    if (!mat || mat.userData._metroHorizonFade) return mat;
    mat.userData._metroHorizonFade = true;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uHorizonCol = { value: HORIZON_MIST_SRGB };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMetroWPos;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvMetroWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMetroWPos;\nuniform vec3 uHorizonCol;')
        .replace(
          '#include <dithering_fragment>',
          `
          float mfX = smoothstep(38.0, 68.0, abs(vMetroWPos.x));
          float mfZ = smoothstep(42.0, 78.0, abs(vMetroWPos.z));
          float mFog = clamp(max(mfX, mfZ), 0.0, 1.0);
          mFog = mFog * mFog * (3.0 - 2.0 * mFog);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uHorizonCol, mFog);
          #include <dithering_fragment>
          `
        );
    };
    mat.customProgramCacheKey = () => `${mat.type}_metro_horizon_v30`;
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
          applyHorizonFade(m);
        }
      });
    });
  }

  const floorMat = createPhysicalMat('#FFFFFF', 0.78, 0.05, { map: floorTex });
  const yellowStripMat = createPhysicalMat('#E4B44B', 0.62, 0.04);
  const wallMat = createPhysicalMat('#DDD8CF', 0.56, 0.10);
  const exteriorBodyMat = createPhysicalMat('#CFD5DC', 0.34, 0.55);
  const liveryStripeMat = createPhysicalMat('#009A49', 0.40, 0.18); // M2 Resmi Yeşil!
  const outerShellMat = createPhysicalMat('#3E444D', 0.50, 0.45);
  const darkMetalMat = createPhysicalMat('#23272D', 0.38, 0.52);
  const rubberMat = createPhysicalMat('#1C1F24', 0.85, 0.05);
  const doorMat = createPhysicalMat('#C8CDD3', 0.32, 0.58);
  const steelMat = createPhysicalMat('#D4DBE2', 0.20, 0.84);
  const railSteelMat = createPhysicalMat('#B8C2CC', 0.24, 0.88);
  const concreteMat = createPhysicalMat('#6D7075', 0.88, 0.04);
  const concreteDarkMat = createPhysicalMat('#4D5056', 0.90, 0.04);
  const seatMat = createPhysicalMat('#FFFFFF', 0.80, 0.0, { map: seatTex });
  const ceilingMat = createPhysicalMat('#EAE6DE', 0.64, 0.08);
  const strapRingMat = createPhysicalMat('#DDD8CF', 0.58, 0.08);
  const ledMat = new THREE.MeshBasicMaterial({ color: '#FFF6E3' });
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#FFF4D2' });
  const taillightMat = new THREE.MeshBasicMaterial({ color: '#FF3B48' });
  const gaugeGreenMat = new THREE.MeshBasicMaterial({ color: '#45E088' });
  const gaugeAmberMat = new THREE.MeshBasicMaterial({ color: '#FFBA49' });
  const streetOrbMat = new THREE.MeshBasicMaterial({ color: '#FFE0A4' });
  const mapMat = new THREE.MeshBasicMaterial({ map: mapTex });
  const glassMat = new THREE.MeshBasicMaterial({
    color: '#9EC2DD',
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });
  const windshieldMat = new THREE.MeshBasicMaterial({
    color: '#203247',
    transparent: true,
    opacity: 0.35,
    depthWrite: false
  });

  const CABIN_D = 2.68;
  const CABIN_H = 2.38;
  const halfD = CABIN_D / 2; // 1.34
  const TRAIN_HALF_L = 12.30; // 5 tam vagon (-12.3 .. +12.3) + 2 vatman kabini!
  const TRACK_Y = -0.68;
  const STREET_Y = -4.65;

  function makeSideCar(x0, x1) {
    const mid = (x0 + x1) * 0.5;
    return {
      x0,
      x1,
      bays: [
        [x0, x0 + 0.28, 'pillar'],
        [x0 + 0.28, mid - 0.84, 'window'],
        [mid - 0.84, mid - 0.62, 'pillar'],
        [mid - 0.62, mid + 0.62, 'door'],
        [mid + 0.62, mid + 0.84, 'pillar'],
        [mid + 0.84, x1 - 0.28, 'window'],
        [x1 - 0.28, x1, 'pillar']
      ],
      benches: [
        [x0 + 0.22, mid - 0.82],
        [mid + 0.82, x1 - 0.22]
      ]
    };
  }

  const CARRIAGES = [
    makeSideCar(-12.30, -8.30),
    makeSideCar(-7.70, -3.70),
    {
      x0: -3.10,
      x1: 3.10,
      bays: [
        [-3.10, -2.84, 'pillar'],
        [-2.84, -2.18, 'window'],
        [-2.18, -1.96, 'pillar'],
        [-1.96, -0.72, 'door'],
        [-0.72, -0.50, 'pillar'],
        [-0.50, 0.50, 'window'],
        [0.50, 0.72, 'pillar'],
        [0.72, 1.96, 'door'],
        [1.96, 2.18, 'pillar'],
        [2.18, 2.84, 'window'],
        [2.84, 3.10, 'pillar']
      ],
      benches: [
        [-2.94, -2.06],
        [-0.62, 0.62],
        [2.06, 2.94]
      ]
    },
    makeSideCar(3.70, 7.70),
    makeSideCar(8.30, 12.30)
  ];
  const GANGWAYS = [-8.00, -3.40, 3.40, 8.00];

  // --- 1. 360° ŞEHİR GECE GÖKYÜZÜ KUBBESİ + UZAK METROPOL GÖKDELEN HALKASI (0 gri boş duvar!) ---
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(156, 36, 20),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  skyDome.position.set(0, 2.5, 0);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // Yumuşak uzak ufuk sis halkası (r = 136m — binaların ardında doğal gece atmosferi!)
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 4;
  mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d');
  const mGrad = mctx.createLinearGradient(0, 0, 0, 128);
  mGrad.addColorStop(0.0, 'rgba(16, 22, 36, 0.0)');
  mGrad.addColorStop(0.50, 'rgba(16, 22, 36, 0.25)');
  mGrad.addColorStop(0.82, 'rgba(16, 22, 36, 0.78)');
  mGrad.addColorStop(1.0, 'rgba(16, 22, 36, 1.0)');
  mctx.fillStyle = mGrad;
  mctx.fillRect(0, 0, 4, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);
  const horizonMistRing = new THREE.Mesh(
    new THREE.CylinderGeometry(136, 136, 54, 40, 1, true),
    new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  horizonMistRing.position.set(0, 14, 0);
  horizonMistRing.renderOrder = -9;
  group.add(horizonMistRing);

  // 360° sabit uzak İstanbul metropol silueti (akan ön binaların arkasında derin ışıklı gökdelenler!)
  // 28 kule materyal bazında kayıpsız birleştirilir (28 -> 4 draw call, %100 aynı geometri!)
  const farSkylineGroup = new THREE.Group();
  const farSkyRoofMat = createPhysicalMat('#141926', 0.90, 0.04);
  const farMetroMats = [
    new THREE.MeshBasicMaterial({ map: bldgTex5 }),
    new THREE.MeshBasicMaterial({ map: bldgTex4 }),
    new THREE.MeshBasicMaterial({ map: bldgTex3 })
  ];
  for (let si = 0; si < 28; si++) {
    const ang = (si / 28) * Math.PI * 2;
    const sr = 76 + (si % 4) * 9;
    const sw = 10 + (si % 3) * 3;
    const sd = 10 + ((si + 1) % 2) * 2.5;
    const sh = 24 + (si % 5) * 6;
    const sm = farMetroMats[si % farMetroMats.length];
    const tower = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), [sm, sm, farSkyRoofMat, farSkyRoofMat, sm, sm]);
    tower.position.set(Math.cos(ang) * sr, STREET_Y + sh * 0.5, Math.sin(ang) * sr);
    farSkylineGroup.add(tower);
  }
  batchStaticMeshes(farSkylineGroup);
  group.add(farSkylineGroup);

  // --- 2. SABİT SÜREKLİ HAT BİLEŞENLERİ (Şehir Zemini, Paralel Bulvarlar, Raylar, Viyadük Tabliyesi) ---
  const TILE_LEN = 22.0;
  const TILE_COUNT = 5;
  const WORLD_SPAN = TILE_LEN * TILE_COUNT; // 110m kesintisiz şehir ufku!
  const TRACK_LEN = WORLD_SPAN;
  ballastTex.repeat.set(35, 1);

  const cityGround = new THREE.Mesh(
    new THREE.CircleGeometry(142, 48),
    applyHorizonFade(createPhysicalMat('#1A1E28', 0.94, 0.0))
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, STREET_Y, 0);
  group.add(cityGround);

  // Paralel 2 ana asfalt şehir bulvarı (z ∈ [-9.4, -4.2] ve [+4.2, +9.4] — UV dokusu metroyla birebir senkron kayar!)
  const parallelRoadTex = roadTex.clone();
  parallelRoadTex.repeat.set(18, 1);
  parallelRoadTex.needsUpdate = true;
  const parallelRoadMat = applyHorizonFade(createPhysicalMat('#FFFFFF', 0.86, 0.04, { map: parallelRoadTex }));
  [-6.8, 6.8].forEach((rz) => {
    const ave = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_LEN, 5.2), parallelRoadMat);
    ave.rotation.x = -Math.PI / 2;
    ave.position.set(0, STREET_Y + 0.03, rz);
    group.add(ave);
  });

  // Sürekli viyadük tabliyesi, balast, ikiz çelik raylar ve katener teli
  const viaductDeck = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LEN, 0.44, 4.6), applyHorizonFade(concreteMat));
  viaductDeck.position.set(0, TRACK_Y - 0.30, 0);
  group.add(viaductDeck);

  const ballastBed = new THREE.Mesh(
    new THREE.BoxGeometry(TRACK_LEN, 0.11, 2.75),
    applyHorizonFade(createPhysicalMat('#FFFFFF', 0.92, 0.02, { map: ballastTex }))
  );
  ballastBed.position.set(0, TRACK_Y - 0.055, 0);
  group.add(ballastBed);

  applyHorizonFade(railSteelMat);
  applyHorizonFade(concreteDarkMat);

  [-0.72, 0.72].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LEN, 0.085, 0.075), railSteelMat);
    rail.position.set(0, TRACK_Y + 0.042, rz);
    group.add(rail);
  });

  [-2.18, 2.18].forEach((pz) => {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LEN, 0.52, 0.22), concreteDarkMat);
    parapet.position.set(0, TRACK_Y + 0.08, pz);
    group.add(parapet);
    const guardRail = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LEN, 0.045, 0.045), steelMat);
    guardRail.position.set(0, TRACK_Y + 0.56, pz);
    group.add(guardRail);
  });

  const catenaryWire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, TRACK_LEN, 6), steelMat);
  catenaryWire.rotation.z = Math.PI / 2;
  catenaryWire.position.set(0, CABIN_H + 0.86, 0);
  group.add(catenaryWire);

  // --- 3. TEK BÜTÜN HAREKETLİ ŞEHİR BLOKLARI (5 x 22m = 110m — SIFIR ÇAKIŞMA, GERÇEK BAĞIL HIZ!) ---
  // Her 22m'lik şehir bloğu [-11.0 .. +11.0] yerel koordinatlarında kesin imar bölgelerine ayrılır:
  //   · z ∈ [-3.8, +3.8], x ∈ [-9.6, +4.4] : Viyadük altı yeşil refüj adası, ayaklar (x=-5.2,+2.2) ve lambalar
  //   · |z| ∈ [4.2, 9.4]                   : Kesintisiz paralel bulvarlar (ASLA kaldırım veya yaya girmez!)
  //   · x ∈ [+5.8, +10.6], z ∈ [-22, +22]  : Viyadük altı dik şehir caddesi + kavşak asfaltı & yaya geçidi
  //   · |z| ∈ [9.4, 20.4], x ∉ [+5.8,+10.6]: Yükseltilmiş bina & mağaza kaldırımı + 4 ölçekli bina + yürüyen yayalar!
  // Binalar, yollar, kaldırımlar, araçlar ve yayalar ASLA çakışmaz; tüm şehir bloğu metroyla birebir akar!
  const sidewalkMat = createPhysicalMat('#3A3E4A', 0.88, 0.0);
  const asphaltDarkMat = createPhysicalMat('#262932', 0.90, 0.02);
  const crosswalkMat = new THREE.MeshBasicMaterial({ color: '#D6D9E0' });
  const grassMedianMat = createPhysicalMat('#33543E', 0.90, 0.0);
  const treeTrunkMat = createPhysicalMat('#4B382A', 0.90, 0.0);
  const treeLeafMat = createPhysicalMat('#2D503C', 0.86, 0.0);
  const roofDarkMat = createPhysicalMat('#1B1D2A', 0.85, 0.06);
  const shopGlowMat = new THREE.MeshBasicMaterial({ color: '#FFE0A4' });
  const crossRoadMat = createPhysicalMat('#FFFFFF', 0.86, 0.04, { map: crossRoadTex });
  const carGlassMat = createPhysicalMat('#161F2D', 0.14, 0.6);

  const bldgSideMat4 = new THREE.MeshBasicMaterial({ map: bldgTex4 });
  const bldgSideMat5 = new THREE.MeshBasicMaterial({ map: bldgTex5 });
  const bldgSideMat3 = new THREE.MeshBasicMaterial({ map: bldgTex3 });

  const sharedPierGeo = new THREE.BoxGeometry(1.15, 3.9, 2.5);
  const sharedPostGeo = new THREE.BoxGeometry(0.14, 4.35, 0.14);
  const sharedBeamGeo = new THREE.BoxGeometry(0.12, 0.14, 4.45);
  const sharedOrbGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const sharedLampPostGeo = new THREE.CylinderGeometry(0.04, 0.06, 3.4, 6);
  const sharedCrossRoadGeo = new THREE.PlaneGeometry(44, 4.8);
  sharedCrossRoadGeo.rotateX(-Math.PI / 2);
  sharedCrossRoadGeo.rotateY(Math.PI / 2);
  const sharedIntersectionGeo = new THREE.PlaneGeometry(4.9, 5.3);
  sharedIntersectionGeo.rotateX(-Math.PI / 2);
  const sharedCrosswalkBackGeo = new THREE.PlaneGeometry(4.65, 1.85);
  sharedCrosswalkBackGeo.rotateX(-Math.PI / 2);
  const sharedZebraGeo = new THREE.PlaneGeometry(0.42, 1.35);
  sharedZebraGeo.rotateX(-Math.PI / 2);
  const sharedTrunkGeo = new THREE.CylinderGeometry(0.09, 0.13, 1.5, 6);
  const sharedCrownGeo = new THREE.DodecahedronGeometry(0.76, 1);

  function buildStreetCar(colorHex) {
    return buildRealisticCityCar(colorHex, { lightsOn: true });
  }

  function buildCityBuilding(w, d, floors, sideMat) {
    const h = floors * 2.70;
    const bGrp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [sideMat, sideMat, roofDarkMat, roofDarkMat, sideMat, sideMat]
    );
    body.position.set(0, h / 2, 0);
    bGrp.add(body);
    // Kat silmeleri ve çatı parapet/asansör kulesi
    for (let f = 1; f <= floors; f++) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.12, d + 0.18), concreteDarkMat);
      ledge.position.set(0, f * 2.70, 0);
      bGrp.add(ledge);
    }
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 1.05, d * 0.36), roofDarkMat);
    penthouse.position.set(w * 0.16, h + 0.52, -d * 0.12);
    bGrp.add(penthouse);
    // Zemin kat ışıklı vitrin + koyu tente
    const shop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.38, d + 0.06), shopGlowMat);
    shop.position.set(0, 0.90, 0);
    bGrp.add(shop);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.13, d + 0.48), darkMetalMat);
    awning.position.set(0, 1.72, 0);
    bGrp.add(awning);
    return bGrp;
  }

  const worldTiles = [];
  const tileCrossCars = [];
  const tilePedestrians = [];
  const taxiCols = ['#E6B830', '#3C5470', '#8F3E46', '#D4D8DE', '#3A6058'];

  for (let ti = 0; ti < TILE_COUNT; ti++) {
    const tile = new THREE.Group();
    const initX = -WORLD_SPAN / 2 + (ti + 0.5) * TILE_LEN;
    tile.position.x = initX;
    tile.userData.x = initX;

    // 1. İki adet viyadük kolonu + üst katener portal direği (refüj üstünde, yola ASLA girmez!)
    [-5.2, 2.2].forEach((px) => {
      const pier = new THREE.Mesh(sharedPierGeo, concreteDarkMat);
      pier.position.set(px, TRACK_Y - 2.45, 0);
      tile.add(pier);

      [-2.14, 2.14].forEach((z) => {
        const post = new THREE.Mesh(sharedPostGeo, darkMetalMat);
        post.position.set(px, TRACK_Y + 2.15, z);
        tile.add(post);
        const orb = new THREE.Mesh(sharedOrbGeo, streetOrbMat);
        orb.position.set(px, TRACK_Y + 3.65, z * 0.88);
        tile.add(orb);
      });
      const beam = new THREE.Mesh(sharedBeamGeo, darkMetalMat);
      beam.position.set(px, CABIN_H + 1.02, 0);
      tile.add(beam);
    });

    // Orta refüj adası (x ∈ [-9.6, +4.4], z ∈ [-3.8, +3.8] — paralel bulvardan ve dik caddeden tamamen ayrı!)
    const medianCurb = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.16, 7.6), sidewalkMat);
    medianCurb.position.set(-2.6, STREET_Y + 0.08, 0);
    tile.add(medianCurb);
    const medianGrass = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.05, 6.4), grassMedianMat);
    medianGrass.position.set(-2.6, STREET_Y + 0.18, 0);
    tile.add(medianGrass);

    [-5.2, 2.2].forEach((lx) => {
      [-3.35, 3.35].forEach((lz) => {
        const lp = new THREE.Mesh(sharedLampPostGeo, darkMetalMat);
        lp.position.set(lx, STREET_Y + 1.82, lz);
        tile.add(lp);
        const orb = new THREE.Mesh(sharedOrbGeo, streetOrbMat);
        orb.position.set(lx, STREET_Y + 3.55, lz);
        tile.add(orb);
      });
    });

    // 2. Viyadüğün altından geçen DİK ŞEHİR CADDESİ (local x = +8.2, genişlik 4.8m -> [+5.8, +10.6])
    const crossRoad = new THREE.Mesh(sharedCrossRoadGeo, crossRoadMat);
    crossRoad.position.set(8.2, STREET_Y + 0.05, 0);
    tile.add(crossRoad);

    // İki bulvar kavşağına temiz asfalt kareleri + sarı çizgiyi kapatan yaya geçidi zeminleri & beyaz şeritler!
    [-6.8, 6.8].forEach((iz) => {
      const inter = new THREE.Mesh(sharedIntersectionGeo, asphaltDarkMat);
      inter.position.set(8.2, STREET_Y + 0.058, iz);
      tile.add(inter);

      // Yaya geçidi altındaki sarı kesikli yol çizgisini tamamen kapatan koyu asfalt zemin
      const cwZ = iz + Math.sign(iz) * 3.15;
      const cwBack = new THREE.Mesh(sharedCrosswalkBackGeo, asphaltDarkMat);
      cwBack.position.set(8.2, STREET_Y + 0.060, cwZ);
      tile.add(cwBack);

      // Beyaz yaya geçidi çizgileri (içinde sarı çizgi ASLA görünmez!)
      [-1.5, -0.5, 0.5, 1.5].forEach((dx) => {
        const zebra = new THREE.Mesh(sharedZebraGeo, crosswalkMat);
        zebra.position.set(8.2 + dx, STREET_Y + 0.067, cwZ);
        tile.add(zebra);
      });
    });

    // 3. Bina & mağaza önü yükseltilmiş kaldırım adaları (SADECE |z| ∈ [9.4, 20.4], yollara 0mm taşma!)
    [-14.9, 14.9].forEach((bz) => {
      const mainLot = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.14, 11.0), sidewalkMat);
      mainLot.position.set(-2.6, STREET_Y + 0.07, bz);
      tile.add(mainLot);
      // Sağ komşu blokla kusursuz birleşen köşe kaldırım uzantısı (x ∈ [+10.6, +11.0])
      const cornerStrip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 11.0), sidewalkMat);
      cornerStrip.position.set(10.8, STREET_Y + 0.07, bz);
      tile.add(cornerStrip);
    });

    // Kaldırım köşe ağaçları (x = -9.8 ve +4.6, |z| = 11.2 -> yaya koridoru ±10.4'ten ve yoldan tamamen temiz!)
    [[-9.8, -11.3], [4.6, -11.3], [-9.8, 11.3], [4.6, 11.3]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(sharedTrunkGeo, treeTrunkMat);
      trunk.position.set(tx, STREET_Y + 0.89, tz);
      tile.add(trunk);
      const crown = new THREE.Mesh(sharedCrownGeo, treeLeafMat);
      crown.position.set(tx, STREET_Y + 2.05, tz);
      tile.add(crown);
    });

    // 4. İmar adasına TAM oturan gerçek ölçekli 3D binalar (2 kuzeyde, 2 güneyde; her yönden >=1.5m boşluklu!)
    const bSet = [
      { x: -6.2, z: -14.6, w: 5.6, d: 5.2, f: ti % 2 === 0 ? 4 : 5, m: ti % 2 === 0 ? bldgSideMat4 : bldgSideMat5 },
      { x: 0.8, z: -14.6, w: 5.4, d: 5.0, f: ti % 3 === 0 ? 5 : 3, m: ti % 3 === 0 ? bldgSideMat5 : bldgSideMat3 },
      { x: -6.2, z: 14.6, w: 5.6, d: 5.2, f: ti % 2 === 0 ? 3 : 4, m: ti % 2 === 0 ? bldgSideMat3 : bldgSideMat4 },
      { x: 0.8, z: 14.6, w: 5.4, d: 5.0, f: ti % 3 === 1 ? 5 : 4, m: ti % 3 === 1 ? bldgSideMat5 : bldgSideMat4 }
    ];
    bSet.forEach((bs) => {
      const b = buildCityBuilding(bs.w, bs.d, bs.f, bs.m);
      b.position.set(bs.x, STREET_Y + 0.14, bs.z);
      tile.add(b);
    });

    // 5. Alt geçit caddesinde Z yönünde akan araç (tile'a bağlı -> caddeyle BİRLİKTE metro hızında geride kalır!)
    const dirZ = ti % 2 === 0 ? 1 : -1;
    const crossCar = buildStreetCar(taxiCols[ti % taxiCols.length]);
    const carInitZ = ((ti * 7.5) % 24) - 12.0;
    crossCar.position.set(8.2 + (dirZ > 0 ? -1.15 : 1.15), STREET_Y + 0.06, carInitZ);
    crossCar.rotation.y = dirZ > 0 ? 0 : Math.PI;
    tile.add(crossCar);
    tileCrossCars.push({ mesh: crossCar, tile, z: carInitZ, dir: dirZ, speed: 4.5 + (ti % 2) * 0.7 });

    // 6. Mağaza önü geniş kaldırımda yürüyen yayalar (|z| = 10.4, x ∈ [-8.5, +3.8] — ASLA yola/binaya girmez!)
    [
      { zSide: 1, initX: -4.2 + (ti % 3) * 1.4, dirX: 1, gender: 'female', coat: '#B86A54' },
      { zSide: -1, initX: 1.6 - (ti % 2) * 2.0, dirX: -1, gender: 'male', coat: '#4D6178' }
    ].forEach((pd, pi) => {
      const ped = buildBackgroundPassenger({
        gender: pd.gender,
        coatHex: pd.coat,
        pantsHex: '#282C34',
        hairHex: '#2D211B'
      });
      ped.root.position.set(pd.initX, STREET_Y + 0.14, pd.zSide * 10.35);
      ped.root.rotation.y = pd.dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      bakeCharacterHands(ped);
      tile.add(ped.root);
      tilePedestrians.push({
        ch: ped,
        tile,
        x: pd.initX,
        z: pd.zSide * 10.35,
        dirX: pd.dirX,
        speed: 0.78 + pi * 0.14,
        phase: ti * 1.4 + pi * 2.1
      });
    });

    applyHorizonFadeToSubtree(tile);
    // Şehir bloğundaki ~65 statik opak parçayı materyal bazında kayıpsız birleştir (araç & yayalar dinamik kalır!)
    batchStaticMeshes(tile);
    group.add(tile);
    worldTiles.push(tile);
  }

  // Paralel şehir bulvarlarında akan araçlar (sağdan akış kurallı + metroya göre GERÇEK bağıl hız!)
  // Metro +X yönünde 8.5 m/s hızla giderken:
  //   · +X yönünde giden araçlar (worldVx = +3.8..+4.6 m/s) metroya göre -3.9..-4.7 m/s ile doğal olarak geride kalır!
  //   · -X yönünde giden araçlar (worldVx = -5.5..-6.2 m/s) metroya göre -14..-14.7 m/s ile hızla geçip gider!
  const parallelCars = [];
  [
    { x: -34, z: 8.1, worldVx: 4.1, col: '#D4D8DE' },
    { x: 12, z: 8.1, worldVx: 4.5, col: '#E6B830' },
    { x: 32, z: 5.5, worldVx: -5.8, col: '#385C52' },
    { x: -10, z: 5.5, worldVx: -6.2, col: '#4A5568' },
    { x: -20, z: -8.1, worldVx: -6.0, col: '#C45B42' },
    { x: 24, z: -8.1, worldVx: -5.4, col: '#D4D8DE' },
    { x: -6, z: -5.5, worldVx: 4.2, col: '#444A58' },
    { x: 36, z: -5.5, worldVx: 3.8, col: '#E6B830' }
  ].forEach((pc) => {
    const car = buildStreetCar(pc.col);
    applyHorizonFadeToSubtree(car);
    car.position.set(pc.x, STREET_Y + 0.06, pc.z);
    car.rotation.y = pc.worldVx > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(car);
    parallelCars.push({ mesh: car, x: pc.x, worldVx: pc.worldVx });
  });

  // --- 4. 5 VAGON TABANLARI, 10 BOJİ & DÖNEN 40 ÇELİK TEKERLEK ---
  const trainStaticGroup = new THREE.Group();
  const bogiesGroup = new THREE.Group();
  const spinningWheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.11, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const axleGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.56, 6);
  axleGeo.rotateX(Math.PI / 2);

  function buildBogie(cx) {
    const bGrp = new THREE.Group();
    bGrp.position.set(cx, TRACK_Y + 0.30, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 1.62), darkMetalMat);
    frame.position.set(0, 0.08, 0);
    bGrp.add(frame);
    [-0.46, 0.46].forEach((ax) => {
      const axle = new THREE.Mesh(axleGeo, darkMetalMat);
      axle.position.set(ax, -0.02, 0);
      bGrp.add(axle);
      [-0.72, 0.72].forEach((wz) => {
        const w = new THREE.Mesh(wheelGeo, steelMat);
        w.position.set(ax, -0.02, wz);
        w.userData.dynamic = true;
        bGrp.add(w);
        spinningWheels.push(w);
      });
    });
    bogiesGroup.add(bGrp);
  }

  CARRIAGES.forEach((car) => {
    const len = car.x1 - car.x0;
    const cx = (car.x0 + car.x1) * 0.5;
    // Taban yan duvarların ve kapı altlarının tamamını kapatacak genişlikte (0mm kapı altı boşluğu!)
    const fl = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.12, CABIN_D + 0.26), floorMat);
    fl.position.set(cx, -0.06, 0);
    trainStaticGroup.add(fl);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.22, CABIN_D + 0.24), outerShellMat);
    ch.position.set(cx, -0.22, 0);
    trainStaticGroup.add(ch);
    buildBogie(car.x0 + 1.05);
    buildBogie(car.x1 - 1.05);

    car.bays.forEach(([a, b, type]) => {
      if (type !== 'door') return;
      const dx = (a + b) * 0.5;
      [-halfD + 0.16, halfD - 0.16].forEach((z) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.008, 0.14), yellowStripMat);
        strip.position.set(dx, 0.005, z);
        trainStaticGroup.add(strip);
      });
    });
  });

  batchStaticMeshes(bogiesGroup);
  group.add(bogiesGroup);

  GANGWAYS.forEach((gx) => {
    // Vagon tabanının 4mm altından geçerek sıfır boşluk & sıfır Z-fighting sağlayan körük tabanı
    const gangFloor = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.12, 1.92), darkMetalMat);
    gangFloor.position.set(gx, -0.064, 0);
    trainStaticGroup.add(gangFloor);
    const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.014, 18), steelMat);
    turntable.position.set(gx, 0.009, 0);
    trainStaticGroup.add(turntable);
  });
  group.add(trainStaticGroup);

  // --- 5. 5 VAGON SIFIR BOŞLUKLU YAN DUVARLAR & M2 YEŞİL DIŞ ŞERİDİ ---
  function buildSideWall(zSign) {
    const wallGroup = new THREE.Group();
    const zInner = zSign * halfD;
    const zMid = zInner + zSign * 0.055;
    const zOuter = zInner + zSign * 0.118;
    const inward = -zSign;

    CARRIAGES.forEach((car) => {
      const carLen = car.x1 - car.x0;
      const carCx = (car.x0 + car.x1) * 0.5;

      const header = new THREE.Mesh(new THREE.BoxGeometry(carLen + 0.04, 0.48, 0.115), wallMat);
      header.position.set(carCx, CABIN_H - 0.24, zMid);
      wallGroup.add(header);
      const topLivery = new THREE.Mesh(new THREE.BoxGeometry(carLen + 0.04, 0.20, 0.02), liveryStripeMat);
      topLivery.position.set(carCx, CABIN_H - 0.22, zOuter);
      wallGroup.add(topLivery);
      const botLivery = new THREE.Mesh(new THREE.BoxGeometry(carLen + 0.04, 0.22, 0.02), liveryStripeMat);
      botLivery.position.set(carCx, 0.18, zOuter);
      wallGroup.add(botLivery);

      car.bays.forEach(([a, b, type]) => {
        const w = b - a;
        const cx = (a + b) * 0.5;

        if (type === 'pillar') {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(w + 0.016, CABIN_H + 0.14, 0.122), wallMat);
          pil.position.set(cx, CABIN_H / 2 - 0.07, zMid);
          wallGroup.add(pil);
        } else if (type === 'window') {
          const lower = new THREE.Mesh(new THREE.BoxGeometry(w + 0.018, 1.06, 0.118), wallMat);
          lower.position.set(cx, 0.41, zMid);
          wallGroup.add(lower);
          const fTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, 0.048, 0.122), darkMetalMat);
          fTop.position.set(cx, 1.88, zMid);
          wallGroup.add(fTop);
          const fBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, 0.048, 0.122), darkMetalMat);
          fBot.position.set(cx, 0.94, zMid);
          wallGroup.add(fBot);
          const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.90), glassMat);
          pane.position.set(cx, 1.41, zMid);
          if (zSign > 0) pane.rotation.y = Math.PI;
          wallGroup.add(pane);
        } else if (type === 'door') {
          const jambW = 0.064;
          const jambL = new THREE.Mesh(new THREE.BoxGeometry(jambW, 2.06, 0.128), rubberMat);
          jambL.position.set(a + jambW * 0.36, 0.90, zMid);
          wallGroup.add(jambL);
          const jambR = new THREE.Mesh(new THREE.BoxGeometry(jambW, 2.06, 0.128), rubberMat);
          jambR.position.set(b - jambW * 0.36, 0.90, zMid);
          wallGroup.add(jambR);
          const topTrack = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.055, 0.128), darkMetalMat);
          topTrack.position.set(cx, 1.89, zMid);
          wallGroup.add(topTrack);
          // Kapı altı tam kapalı metal eşik rayı (0mm boşluk!)
          const botSill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.12, 0.132), darkMetalMat);
          botSill.position.set(cx, -0.05, zMid);
          wallGroup.add(botSill);

          const leafW = w * 0.5 - 0.004;
          const stileW = 0.115;
          [-1, 1].forEach((side) => {
            const lx = cx + side * (w * 0.25);
            const botPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW, 1.07, 0.074), doorMat);
            botPanel.position.set(lx, 0.425, zMid);
            wallGroup.add(botPanel);
            const topPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.16, 0.074), doorMat);
            topPanel.position.set(lx, 1.81, zMid);
            wallGroup.add(topPanel);
            const stLeft = new THREE.Mesh(new THREE.BoxGeometry(stileW, 0.82, 0.074), doorMat);
            stLeft.position.set(lx - leafW * 0.5 + stileW * 0.5, 1.34, zMid);
            wallGroup.add(stLeft);
            const stRight = new THREE.Mesh(new THREE.BoxGeometry(stileW, 0.82, 0.074), doorMat);
            stRight.position.set(lx + leafW * 0.5 - stileW * 0.5, 1.34, zMid);
            wallGroup.add(stRight);
            const dGlass = new THREE.Mesh(new THREE.PlaneGeometry(leafW - stileW * 1.9, 0.78), glassMat);
            dGlass.position.set(lx, 1.34, zMid);
            if (zSign > 0) dGlass.rotation.y = Math.PI;
            wallGroup.add(dGlass);
          });

          const centerSeal = new THREE.Mesh(new THREE.BoxGeometry(0.042, 2.02, 0.088), rubberMat);
          centerSeal.position.set(cx, 0.89, zMid);
          wallGroup.add(centerSeal);

          const mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.27), mapMat);
          mapMesh.position.set(cx, 2.13, zInner + inward * 0.010);
          if (zSign > 0) mapMesh.rotation.y = Math.PI;
          wallGroup.add(mapMesh);
        }
      });

      car.benches.forEach(([bx0, bx1]) => {
        const bw = bx1 - bx0;
        const bcx = (bx0 + bx1) * 0.5;
        const zSeat = zInner + inward * 0.28;
        const zBack = zInner + inward * 0.06;

        // Oturma yüzeyi tam y = 0.43m (yolcuların uyluk ve bacakları asla içine girmez!)
        const base = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.06, 0.34, 0.40), darkMetalMat);
        base.position.set(bcx, 0.17, zSeat);
        wallGroup.add(base);
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.09, 0.48), seatMat);
        cushion.position.set(bcx, 0.385, zSeat);
        wallGroup.add(cushion);
        const back = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.48, 0.08), seatMat);
        back.position.set(bcx, 0.65, zBack);
        wallGroup.add(back);

        [bx0, bx1].forEach((ex) => {
          if (Math.abs(ex - car.x0) < 0.25 || Math.abs(ex - car.x1) < 0.25) return;
          const sep = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.04, 0.50), steelMat);
          sep.position.set(ex, 0.66, zSeat);
          wallGroup.add(sep);
        });
      });
    });

    GANGWAYS.forEach((gx) => {
      // Vagon uç yanakları: yan duvar (z>=1.34), taban (y=0) ve tavanla (y=CABIN_H) asla çakışmaz (0 Z-fighting!)
      const cheekDepth = halfD - 0.928;
      [-0.325, 0.325].forEach((dx) => {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.05, CABIN_H - 0.03, cheekDepth), wallMat);
        cheek.position.set(gx + dx, CABIN_H / 2, zSign * (0.92 + cheekDepth * 0.5));
        wallGroup.add(cheek);
      });
      // Tam kapalı iç körük duvarı (aralardan dışarısı kesinlikle görünmez!)
      const solidBellowsSide = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, CABIN_H - 0.06, 0.045),
        rubberMat
      );
      solidBellowsSide.position.set(gx, (CABIN_H - 0.06) * 0.5, zSign * 0.92);
      wallGroup.add(solidBellowsSide);
      // Dışa kabartmalı akordeon körük kıvrımları (iç gövdeyle temas etmeden net 3D derinlik!)
      for (let r = 0; r < 5; r++) {
        const rx = gx - 0.24 + r * 0.12;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.078, CABIN_H - 0.08, 0.055), rubberMat);
        rib.position.set(rx, (CABIN_H - 0.08) * 0.5, zSign * 0.972);
        wallGroup.add(rib);
      }
    });

    batchStaticMeshes(wallGroup);
    group.add(wallGroup);
    return wallGroup;
  }

  const northWall = buildSideWall(-1);
  const southWall = buildSideWall(1);

  // --- 6. BAŞ (+X) VE KUYRUK (-X) GERÇEK VATMAN (KONDÜKTÖR) KABİNLERİ ---
  let frontDriver = null;

  function buildDriverCab(xSign, withDriver) {
    const cabGrp = new THREE.Group();
    const xStart = xSign * TRAIN_HALF_L;
    const cabLen = 1.85;
    const xMid = xStart + xSign * (cabLen * 0.5);
    const xTip = xStart + xSign * cabLen;

    const cFloor = new THREE.Mesh(new THREE.BoxGeometry(cabLen, 0.12, CABIN_D), floorMat);
    cFloor.position.set(xMid, -0.06, 0);
    cabGrp.add(cFloor);
    const cChas = new THREE.Mesh(new THREE.BoxGeometry(cabLen + 0.12, 0.22, CABIN_D + 0.14), outerShellMat);
    cChas.position.set(xMid, -0.20, 0);
    cabGrp.add(cChas);

    [-0.92, 0.92].forEach((sz) => {
      const partWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, CABIN_H, 0.84), wallMat);
      partWall.position.set(xStart, CABIN_H / 2, sz);
      cabGrp.add(partWall);
    });
    const partTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 1.0), wallMat);
    partTop.position.set(xStart, CABIN_H - 0.26, 0);
    cabGrp.add(partTop);
    const partBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 1.0), doorMat);
    partBot.position.set(xStart, 0.46, 0);
    cabGrp.add(partBot);
    const partGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.94), glassMat);
    partGlass.rotation.y = Math.PI / 2;
    partGlass.position.set(xStart, 1.40, 0);
    cabGrp.add(partGlass);

    [-halfD - 0.05, halfD + 0.05].forEach((zW) => {
      const lowSide = new THREE.Mesh(new THREE.BoxGeometry(cabLen, 0.98, 0.10), exteriorBodyMat);
      lowSide.position.set(xMid, 0.49, zW);
      cabGrp.add(lowSide);
      const topSide = new THREE.Mesh(new THREE.BoxGeometry(cabLen, 0.46, 0.10), exteriorBodyMat);
      topSide.position.set(xMid, CABIN_H - 0.23, zW);
      cabGrp.add(topSide);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(cabLen, 0.22, 0.02), liveryStripeMat);
      stripe.position.set(xMid, 0.18, zW + Math.sign(zW) * 0.06);
      cabGrp.add(stripe);
    });

    const noseLower = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.02, CABIN_D + 0.14), exteriorBodyMat);
    noseLower.position.set(xTip - xSign * 0.12, 0.46, 0);
    cabGrp.add(noseLower);
    const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, CABIN_D + 0.18), liveryStripeMat);
    noseStripe.position.set(xTip - xSign * 0.11, 0.20, 0);
    cabGrp.add(noseStripe);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.4), darkMetalMat);
    bumper.position.set(xTip + xSign * 0.22, -0.14, 0);
    cabGrp.add(bumper);

    const wGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.30, 0.98), windshieldMat);
    wGlass.rotation.y = xSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    wGlass.position.set(xTip + xSign * 0.06, 1.48, 0);
    cabGrp.add(wGlass);

    const destPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 1.62), darkMetalMat);
    destPanel.position.set(xTip, 2.12, 0);
    cabGrp.add(destPanel);
    const destSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.22),
      new THREE.MeshBasicMaterial({ map: xSign > 0 ? destFrontTex : destRearTex })
    );
    destSign.rotation.y = xSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    destSign.position.set(xTip + xSign * 0.045, 2.12, 0);
    cabGrp.add(destSign);

    const lampMat = xSign > 0 ? headlightMat : taillightMat;
    [-0.86, 0.86].forEach((lz) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.34), lampMat);
      lamp.position.set(xTip + xSign * 0.12, 0.56, lz);
      cabGrp.add(lamp);
    });

    const deskX = xTip - xSign * 0.42;
    const consoleDesk = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 2.15), darkMetalMat);
    consoleDesk.position.set(deskX, 0.44, 0);
    cabGrp.add(consoleDesk);
    const dashTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 1.95), outerShellMat);
    dashTop.position.set(deskX - xSign * 0.02, 0.88, 0);
    dashTop.rotation.z = xSign * 0.28;
    cabGrp.add(dashTop);

    const mon1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.32), gaugeGreenMat);
    mon1.position.set(deskX - xSign * 0.14, 0.99, -0.32);
    cabGrp.add(mon1);
    const mon2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.28), gaugeAmberMat);
    mon2.position.set(deskX - xSign * 0.14, 0.98, 0.18);
    cabGrp.add(mon2);

    const leverStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), steelMat);
    leverStick.position.set(deskX - xSign * 0.18, 0.96, 0.54);
    leverStick.rotation.z = -xSign * 0.35;
    cabGrp.add(leverStick);
    const leverKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 8), liveryStripeMat);
    leverKnob.rotation.x = Math.PI / 2;
    leverKnob.position.set(deskX - xSign * 0.22, 1.05, 0.54);
    cabGrp.add(leverKnob);

    const seatX = xStart + xSign * 0.72;
    const dChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), darkMetalMat);
    dChairSeat.position.set(seatX, 0.40, 0);
    cabGrp.add(dChairSeat);
    const dChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.44), darkMetalMat);
    dChairBack.position.set(seatX - xSign * 0.22, 0.72, 0);
    cabGrp.add(dChairBack);
    const dChairPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.40, 8), steelMat);
    dChairPost.position.set(seatX, 0.20, 0);
    cabGrp.add(dChairPost);

    if (withDriver) {
      frontDriver = buildBackgroundPassenger({
        gender: 'male',
        coatHex: '#1F3047',
        pantsHex: '#1A202B',
        hairHex: '#2A201B'
      });
      frontDriver.root.position.set(seatX + xSign * 0.12, 0.0, 0);
      frontDriver.root.rotation.y = xSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      const dp = frontDriver.parts;
      dp.hips.position.set(0, 0.54, 0);
      dp.torso.rotation.set(0.08, 0, 0);
      dp.leftLeg.hip.rotation.set(-1.42, 0.06, 0);
      dp.leftLeg.knee.rotation.set(1.42, 0, 0);
      dp.rightLeg.hip.rotation.set(-1.42, -0.06, 0);
      dp.rightLeg.knee.rotation.set(1.42, 0, 0);
      dp.leftArm.shoulder.rotation.set(-0.78, 0, -0.08);
      dp.leftArm.elbow.rotation.set(-0.55, 0, 0.06);
      dp.rightArm.shoulder.rotation.set(-0.72, 0, 0.10);
      dp.rightArm.elbow.rotation.set(-0.58, 0, -0.06);
      bakeCharacterHands(frontDriver);
      cabGrp.add(frontDriver.root);
    }

    batchStaticMeshes(cabGrp);
    group.add(cabGrp);
    return cabGrp;
  }

  buildDriverCab(-1, false);
  buildDriverCab(1, true);

  // --- 7. TAVAN, KLİMALAR, PANTOGRAFLAR & M2 LCD EKRANLAR ---
  const ceilingGroup = new THREE.Group();
  CARRIAGES.forEach((car, ci) => {
    const len = car.x1 - car.x0;
    const cx = (car.x0 + car.x1) * 0.5;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.12, CABIN_D + 0.18), ceilingMat);
    slab.position.set(cx, CABIN_H + 0.06, 0);
    ceilingGroup.add(slab);
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(len * 0.44, 0.24, 1.52), exteriorBodyMat);
    hvac.position.set(cx, CABIN_H + 0.24, 0);
    ceilingGroup.add(hvac);

    if (ci === 1 || ci === 3) {
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.82), darkMetalMat);
      pBase.position.set(cx, CABIN_H + 0.18, 0);
      ceilingGroup.add(pBase);
      [-1, 1].forEach((dir) => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), steelMat);
        arm.position.set(cx + dir * 0.16, CABIN_H + 0.48, 0);
        arm.rotation.z = dir * 0.48;
        ceilingGroup.add(arm);
      });
      const collector = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 1.25), steelMat);
      collector.position.set(cx, CABIN_H + 0.82, 0);
      ceilingGroup.add(collector);
    }

    [-0.58, 0.58].forEach((z) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len - 0.4, 0.018, 0.11), ledMat);
      strip.position.set(cx, CABIN_H - 0.008, z);
      ceilingGroup.add(strip);
    });
  });

  [-13.22, 13.22].forEach((cx) => {
    const cRoof = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.12, CABIN_D + 0.16), ceilingMat);
    cRoof.position.set(cx, CABIN_H + 0.06, 0);
    ceilingGroup.add(cRoof);
  });

  GANGWAYS.forEach((gx) => {
    // Tam kapalı körük tavan gövdesi (aralardan ray/bina kesinlikle görünmez!)
    const solidBellowsTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 1.90), rubberMat);
    solidBellowsTop.position.set(gx, CABIN_H - 0.075, 0);
    ceilingGroup.add(solidBellowsTop);
    // Üst akordeon körük kabartmaları
    for (let r = 0; r < 5; r++) {
      const rx = gx - 0.24 + r * 0.12;
      const topRib = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.055, 1.98), rubberMat);
      topRib.position.set(rx, CABIN_H - 0.022, 0);
      ceilingGroup.add(topRib);
    }
  });
  batchStaticMeshes(ceilingGroup);
  group.add(ceilingGroup);

  // --- 8. TUTUNMA DİREKLERİ, ASKILAR & 5 VAGON YOLCULARI ---
  // Gerçekçi 31mm İstanbul M2 paslanmaz tutunma direği (el-parmak-başparmak tam sarmasıyla birebir ölçekli!)
  const mainPole = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, CABIN_H, 18), steelMat);
  mainPole.position.set(0.072, CABIN_H / 2, 0.295);
  mainPole.userData.dynamic = true;
  group.add(mainPole);

  function addVerticalPole(x, z) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, CABIN_H, 14), steelMat);
    pole.position.set(x, CABIN_H / 2, z);
    trainStaticGroup.add(pole);
    return pole;
  }

  const centerLeftPole = addVerticalPole(-1.28, -0.18);
  addVerticalPole(1.34, 0.0);
  const leftCarPole = addVerticalPole(-5.55, -0.12);
  const rightCarPole = addVerticalPole(5.55, -0.10);
  const farLeftPole = addVerticalPole(-10.1, -0.14);
  const farRightPole = addVerticalPole(10.1, -0.14);

  const metroHandles = [];
  const strapGeo = new THREE.BoxGeometry(0.02, 0.22, 0.008);
  const ringGeo = new THREE.TorusGeometry(0.05, 0.01, 8, 14);

  CARRIAGES.forEach((car, ci) => {
    const len = car.x1 - car.x0 - 0.45;
    const cx = (car.x0 + car.x1) * 0.5;
    [-0.54, 0.54].forEach((rz, ri) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, len, 8), steelMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(cx, 2.08, rz);
      trainStaticGroup.add(rail);

      const handleCount = ci === 2 ? 6 : 2;
      for (let hi = 0; hi < handleCount; hi++) {
        const hx = car.x0 + 0.65 + (hi / Math.max(1, handleCount - 1)) * (car.x1 - car.x0 - 1.3);
        const pivot = new THREE.Group();
        pivot.position.set(hx, 2.08, rz);
        pivot.userData.dynamic = true;
        const strap = new THREE.Mesh(strapGeo, darkMetalMat);
        strap.position.set(0, -0.11, 0);
        pivot.add(strap);
        const ring = new THREE.Mesh(ringGeo, strapRingMat);
        ring.position.set(0, -0.25, 0);
        pivot.add(ring);
        pivot.userData.phase = hi * 0.6 + ri * 1.2 + ci * 0.9;
        group.add(pivot);
        metroHandles.push(pivot);
      }
    });
  });

  const animatedPassengers = [];
  function placeSeatedPassenger({
    x,
    z = -0.89,
    rotY = 0,
    gender,
    coatHex,
    pantsHex,
    hairHex,
    withBook = false,
    bookHex = '#7C362C',
    readPeriod = 9.0,
    readPhase = 0
  }) {
    const ch = buildBackgroundPassenger({
      gender,
      coatHex,
      pantsHex,
      hairHex,
      enableDynamicEyes: withBook
    });
    // Koltuk minderi ön kenarı z = -0.82, üst yüzey y = 0.43 -> yolcu z = -0.89 ve hips.y = 0.545 ile
    // minderin TAM ÜSTÜNE oturur, diz ve bacakları koltuk önünde 0mm iç içe geçmeden yere iner!
    ch.root.position.set(x, 0.0, z);
    ch.root.rotation.y = rotY;
    const p = ch.parts;
    p.hips.position.set(0, 0.545, 0);
    p.torso.rotation.set(withBook ? 0.11 : -0.02, 0, 0);
    p.headPivot.rotation.set(withBook ? 0.44 : 0.04, 0, 0);
    p.leftLeg.hip.rotation.set(-1.46, 0.06, 0);
    p.leftLeg.knee.rotation.set(1.46, 0, 0);
    p.rightLeg.hip.rotation.set(-1.46, -0.06, 0);
    p.rightLeg.knee.rotation.set(1.46, 0, 0);

    let bookGroup = null;
    let readState = null;
    if (withBook) {
      // Gerçek açık ciltli, çift-yüzlü, esnek sayfa çevirmeli kitap (göğüs hizasında doğrudan gözlere dönük!)
      bookGroup = buildOpenReadingBook({ coverHex: bookHex, goldHex: '#DEC074' });
      bookGroup.position.set(0, gender === 'female' ? 0.33 : 0.35, 0.40);
      bookGroup.rotation.set(0.72, Math.PI, 0);
      p.torso.add(bookGroup);

      readState = {
        period: readPeriod,
        phase: readPhase,
        blinkPeriod: 3.9 + Math.abs(x * 0.23) % 1.4,
        torsoLean: 0.11,
        bookOffsetY: gender === 'female' ? 0.33 : 0.35,
        bookOffsetZ: 0.40,
        bookPitch: 0.72,
        inited: false
      };
      group.add(ch.root);
      // İlk açılış karesinde bile kitap elleriyle 100% temaslı ve gözler sayfaya odaklı olsun!
      updateRealisticBookReading(group, ch, bookGroup, 0.016, 0, readState);
    } else {
      // Boş oturan yolcuların elleri dizlerinin üzerinde doğal dinlenir (havada asılı kalmaz!)
      p.leftArm.shoulder.rotation.set(-0.22, 0.12, 0.06);
      p.leftArm.elbow.rotation.set(-0.84, 0, -0.18);
      p.leftArm.setHandPose?.('deskRest', 1.0);
      p.rightArm.shoulder.rotation.set(-0.22, -0.12, -0.06);
      p.rightArm.elbow.rotation.set(-0.84, 0, 0.18);
      p.rightArm.setHandPose?.('deskRest', 1.0);
      bakeCharacterHands(ch);
      group.add(ch.root);
    }
    animatedPassengers.push({
      ch,
      parts: p,
      bookGroup,
      readState,
      x,
      z,
      mode: withBook ? 'book' : 'look',
      phase: x * 0.7
    });
  }

  function placeStandingPolePassenger({ x, z, rotY, gender, coatHex, pantsHex, hairHex, pole }) {
    const ch = buildBackgroundPassenger({ gender, coatHex, pantsHex, hairHex });
    ch.root.position.set(x, 0.0, z);
    ch.root.rotation.y = rotY;
    const p = ch.parts;
    p.hips.position.set(0, 0.84, 0);
    p.leftArm.shoulder.rotation.set(-0.10, 0, -0.08);
    p.leftArm.elbow.rotation.set(-0.22, 0, 0);
    p.leftArm.setHandPose?.('relaxed', 1.0);
    p.rightArm.shoulder.rotation.set(-0.46, 0, 0.36);
    p.rightArm.elbow.rotation.set(-1.30, 0, 0.05);
    p.rightArm.setHandPose?.('poleGrip', 1.0);
    group.add(ch.root);
    if (pole) {
      // Dikey çelik direği tam olarak avuç + 4 kıvrık parmak + karşıt başparmak halkasının merkezine hizala!
      const hp = new THREE.Vector3(0, -0.026, 0.0280);
      ch.root.updateMatrixWorld(true);
      p.rightArm.hand.localToWorld(hp);
      group.worldToLocal(hp);
      pole.position.set(hp.x, CABIN_H / 2, hp.z);
    }
    bakeCharacterHands(ch);
    animatedPassengers.push({ ch, parts: p, x, z, mode: 'stand', phase: x * 0.5 });
  }

  placeSeatedPassenger({ x: 0.24, rotY: 0.08, gender: 'female', coatHex: '#7A675B', pantsHex: '#333842', hairHex: '#4A3226' });
  placeSeatedPassenger({
    x: 2.50,
    rotY: -0.12,
    gender: 'male',
    coatHex: '#59635A',
    pantsHex: '#2E3138',
    hairHex: '#332822',
    withBook: true,
    bookHex: '#7C362C',
    readPeriod: 8.8,
    readPhase: 1.2
  });
  placeStandingPolePassenger({ x: -1.62, z: -0.36, rotY: 0.38, gender: 'male', coatHex: '#464F5E', pantsHex: '#27292E', hairHex: '#221C1A', pole: centerLeftPole });
  placeSeatedPassenger({
    x: -7.02,
    rotY: 0.12,
    gender: 'female',
    coatHex: '#8C7456',
    pantsHex: '#2D343E',
    hairHex: '#3B261E',
    withBook: true,
    bookHex: '#2B5442',
    readPeriod: 10.4,
    readPhase: 5.1
  });
  placeStandingPolePassenger({ x: -5.82, z: -0.26, rotY: 0.25, gender: 'male', coatHex: '#3E4C5E', pantsHex: '#282B32', hairHex: '#2B211C', pole: leftCarPole });
  placeSeatedPassenger({ x: 7.02, rotY: -0.10, gender: 'male', coatHex: '#6E4C53', pantsHex: '#2C3038', hairHex: '#292220' });
  placeStandingPolePassenger({ x: 5.28, z: -0.22, rotY: -0.22, gender: 'female', coatHex: '#566E66', pantsHex: '#303640', hairHex: '#442D22', pole: rightCarPole });
  placeStandingPolePassenger({ x: -10.35, z: -0.24, rotY: 0.20, gender: 'female', coatHex: '#7B5F6B', pantsHex: '#2D3038', hairHex: '#38241C', pole: farLeftPole });
  placeStandingPolePassenger({ x: 9.85, z: -0.22, rotY: -0.18, gender: 'male', coatHex: '#4A5B52', pantsHex: '#2A2D34', hairHex: '#241D1A', pole: farRightPole });

  // Direkler hizalandıktan sonra tüm statik taban, şasi, sarı şerit, ray ve direkleri kayıpsız birleştir!
  batchStaticMeshes(trainStaticGroup);

  const soundWaves = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#E9B95F',
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18 + i * 0.08, 0.006, 8, 28), mat);
    ring.rotation.y = Math.PI / 5;
    ring.userData.offset = i * 0.33;
    ring.userData.dynamic = true;
    group.add(ring);
    soundWaves.push(ring);
  }

  freezeStaticMatrices(group);

  const _cullSphere = new THREE.Sphere();
  const _cullPt = new THREE.Vector3();
  const isLocalInFrustum = (frustum, lx, ly, lz, radius) => {
    if (!frustum) return true;
    _cullPt.set(lx, ly, lz);
    group.localToWorld(_cullPt);
    _cullSphere.center.copy(_cullPt);
    _cullSphere.radius = radius;
    return frustum.intersectsSphere(_cullSphere);
  };

  const _handPos = new THREE.Vector3();
  const _camLocal = new THREE.Vector3();
  const _hpRestScene = new THREE.Vector3();
  const _hpCupScene = new THREE.Vector3();
  const _hpHandTarget = new THREE.Vector3();
  const _hpHandSmooth = new THREE.Vector3(-0.46, 0.80, 0.02);
  const _metroLeftPole = new THREE.Vector3(-0.78, -0.46, -0.34);
  const _metroRightPole = new THREE.Vector3(0.68, -0.62, -0.44);
  const _poleWristTarget = new THREE.Vector3();
  const _poleReleaseRest = new THREE.Vector3();
  const _poleActualCenter = new THREE.Vector3();
  const _poleDesiredCenter = new THREE.Vector3();
  const _poleErr = new THREE.Vector3();
  const _inwardPalmDir = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.16).normalize();
  // Sağ elin dikey metro direğini kavrarken avuç içi doğrudan gövdeye/direğe (-X yerel) bakar -> 4 parmak ve karşıt başparmak direği tam sarar!
  const _polePalmDir = new THREE.Vector3(-1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.16).normalize();
  let poleFixedX = 0.072;
  let poleFixedZ = 0.295;
  let lastPoleGender = null;
  let musicBlend = 0;
  let smoothSway = 0;
  let smoothPulse = 0;
  let smoothEighth = 0;
  let smoothHpTouch = 0;
  let hpHandInited = false;
  let metroElapsed = 0;

  const smoothStep01 = (x) => {
    const c = THREE.MathUtils.clamp(x, 0, 1);
    return c * c * c * (c * (c * 6 - 15) + 10);
  };

  return {
    group,
    reset() {
      musicBlend = 0;
      smoothSway = 0;
      smoothPulse = 0;
      smoothEighth = 0;
      smoothHpTouch = 0;
      hpHandInited = false;
      metroElapsed = 0;
    },
    cameraPreset: {
      position: [1.95, 1.34, 4.15],
      target: [-0.08, 0.92, -0.06]
    },
    lightConfig: {
      a: { color: '#FFF1DA', intensity: 1.55, distance: 16.0, decay: 1.2, pos: [0, 2.08, 0.1] },
      b: { color: '#FCEAD0', intensity: 0.85, distance: 14.0, decay: 1.3, pos: [11.5, 2.0, 0] }
    },
    update(ch, delta, t, audioEnergy, opacity, camera, sceneManager, _cameraController, musicState = null) {
      const dt = Math.min(delta, 0.05);
      const frustum = sceneManager?.cameraFrustum || null;

      let insideCabinFloorOccluded = false;
      if (camera) {
        _camLocal.copy(camera.position);
        group.worldToLocal(_camLocal);
        const distFromTrain = Math.hypot(_camLocal.x * 0.28, _camLocal.z);
        const showFullExterior = distFromTrain > 8.6;

        northWall.visible = showFullExterior || _camLocal.z > -halfD + 0.04;
        southWall.visible = showFullExterior || _camLocal.z < halfD - 0.04;
        ceilingGroup.visible = showFullExterior || _camLocal.y < CABIN_H - 0.04;

        // Kamera tamamen opak vagon kabininin içindeyken tabanın altındaki 10 boji & 40 tekerlek görünmez!
        insideCabinFloorOccluded =
          Math.abs(_camLocal.x) < 12.1 &&
          Math.abs(_camLocal.z) < halfD - 0.05 &&
          _camLocal.y > 0.08 &&
          _camLocal.y < CABIN_H - 0.05;
        bogiesGroup.visible = !insideCabinFloorOccluded;
      }

      // === SAKİN 72 BPM MÜZİK & ANİMASYON SENKRONİZASYONU ===
      // Müzik durdurulduğunda/duraklatıldığında tüm ritmik hareketler ve görsel dalgalar yumuşakça durur!
      const isMusicAudible = Boolean(musicState?.isAudible);
      const blendRate = isMusicAudible ? 4.5 : 3.5;
      musicBlend = THREE.MathUtils.lerp(musicBlend, isMusicAudible ? 1.0 : 0.0, 1 - Math.exp(-dt * blendRate));
      if (musicBlend < 0.002 && !isMusicAudible) musicBlend = 0;

      const rhythmAlpha = 1 - Math.exp(-dt * 11.0);
      smoothSway = THREE.MathUtils.lerp(smoothSway, isMusicAudible ? (musicState.sway || 0) : 0, rhythmAlpha);
      smoothPulse = THREE.MathUtils.lerp(smoothPulse, isMusicAudible ? (musicState.beatPulse || 0) : 0, rhythmAlpha);
      smoothEighth = THREE.MathUtils.lerp(smoothEighth, isMusicAudible ? (musicState.eighthPulse || 0) : 0, rhythmAlpha);

      const p = ch.parts;
      const railMicro = Math.sin(t * 11.0) * 0.0020;

      ch.root.position.set(-0.24, railMicro, 0.0);
      ch.root.rotation.set(0, 0.16, 0);

      p.hips.position.set(0, 0.84, 0);
      p.torso.rotation.set(
        0.015 + smoothPulse * 0.012 * musicBlend,
        -0.04 + smoothSway * 0.018 * musicBlend,
        smoothSway * 0.016 * musicBlend + Math.sin(t * 1.9) * 0.004
      );
      p.headPivot.rotation.set(
        0.016 + (smoothPulse * 0.042 + audioEnergy * 0.024) * musicBlend,
        0.055 + Math.sin(t * 0.62) * 0.045 + smoothSway * 0.042 * musicBlend,
        smoothSway * 0.036 * musicBlend
      );

      // Sol ayak: yalnızca müzik çalarken 72 BPM temposuna hafifçe eşlik eder; durunca zemine tam düz basar!
      p.leftLeg.hip.rotation.set(-0.04, 0.06, -0.04);
      p.leftLeg.knee.rotation.set(0.05, 0, 0);
      p.leftLeg.foot.rotation.set(-(smoothPulse * 0.095 + audioEnergy * 0.055) * musicBlend, 0, 0);
      p.rightLeg.hip.rotation.set(0.03, -0.05, 0.04);
      p.rightLeg.knee.rotation.set(0.03, 0, 0);
      p.rightLeg.foot.rotation.set(0, 0, 0);

      // === SAĞ EL (3B IK + KAPALI DÖNGÜ KAVRAMA KİLİDİ): DİKEY METRO DİREĞİNİ TAM SARAR! ===
      // Direk sabit ergonomik konuma yerleşir; her kare 2 geçişli IK ile avuç + 4 parmak + karşıt başparmak
      // halkasının tam merkezi (0, -0.026, +0.0280) direğin eksenine kilitlenir -> 0 kayma, 0 boşluk, 0 içe geçme!
      // Uzun sabit kavrama (~10.8 sn) ardından kısa doğal el dinlendirme/bırakma (~2.2 sn: parmaklar önce açılır,
      // sonra el direğe değmeden geriye-dışa çekilip rahatlar ve tekrar temizce direği sarar)!
      if (lastPoleGender !== ch.gender) {
        lastPoleGender = ch.gender;
        poleFixedX = ch.gender === 'female' ? 0.072 : 0.092;
        poleFixedZ = 0.295;
        mainPole.position.set(poleFixedX, CABIN_H / 2, poleFixedZ);
      }
      const gripHeightY = (ch.gender === 'female' ? 1.21 : 1.24) + railMicro;
      _poleDesiredCenter.set(poleFixedX, gripHeightY, poleFixedZ);

      // Doğal kavrama <-> bırakma zarfı (parmaklar direği bırakmadan HEMEN önce açılır, kavrarken yerleşince kapanır!)
      metroElapsed += dt;
      const holdCycle = metroElapsed % 16.0;
      let releaseHandAmt = 0;
      let gripFingerAmt = 1;
      if (holdCycle > 10.8 && holdCycle < 14.4) {
        if (holdCycle < 11.45) {
          // 1. Parmaklar direği bırakmak için önce doğal olarak açılır, ardından el dış-geriye ayrılır
          const u = (holdCycle - 10.8) / 0.65;
          gripFingerAmt = 1.0 - smoothStep01(Math.min(1, u * 1.45));
          releaseHandAmt = smoothStep01(Math.max(0, (u - 0.20) / 0.80));
        } else if (holdCycle < 13.45) {
          // 2. Kısa rahat dinlenme: parmaklar tamamen doğal açık ('relaxed')
          gripFingerAmt = 0.0;
          releaseHandAmt = 1.0;
        } else {
          // 3. El dış-arka yaydan direğe temizce yaklaşır, temas anında 4 parmak & başparmak direği sarıp kilitler!
          const u = (holdCycle - 13.45) / 0.95;
          releaseHandAmt = 1.0 - smoothStep01(Math.min(1, u * 1.25));
          gripFingerAmt = smoothStep01(Math.max(0, (u - 0.36) / 0.64));
        }
      }

      // 1. Geçiş IK: bileği direğin hemen gerisine konumlandır + avucu direğe yatay kilitle
      group.updateMatrixWorld(false);
      ch.root.updateMatrixWorld(true);

      _poleWristTarget.set(poleFixedX + 0.026, gripHeightY + 0.004, poleFixedZ - 0.032);
      solveArmIK(group, ch, p.rightArm, _poleWristTarget, 1, _metroRightPole, null, true);
      const poleRoll1 = computeHandRollForWorldPalm(group, p.rightArm, _polePalmDir, -Math.PI * 0.5);
      p.rightArm.setHandPose?.('poleGrip', 1.0, { roll: poleRoll1, pitch: 0.02 });

      // 2. Geçiş kapalı döngü kilidi: tam kavrama merkezini (0, -0.026, +0.0280) direk eksenine 0mm hatayla oturt!
      p.rightArm.shoulder.updateMatrixWorld(true);
      _poleActualCenter.set(0, -0.026, 0.0280);
      p.rightArm.hand.localToWorld(_poleActualCenter);
      group.worldToLocal(_poleActualCenter);
      _poleErr.subVectors(_poleDesiredCenter, _poleActualCenter);
      if (_poleErr.length() > 0.09) _poleErr.setLength(0.09);
      _poleWristTarget.add(_poleErr);

      if (releaseHandAmt > 0.001) {
        // Direği bırakırken el +X dış-arka boşluktan doğal yan dinlenme konumuna iner (direkle 0 çakışma!)
        _poleReleaseRest.set(
          poleFixedX + 0.075,
          gripHeightY - 0.25 + Math.sin(t * 1.6) * 0.005,
          poleFixedZ - 0.145
        );
        const clearArc = Math.sin(releaseHandAmt * Math.PI);
        _poleWristTarget.lerp(_poleReleaseRest, releaseHandAmt);
        _poleWristTarget.x += clearArc * 0.042;
        _poleWristTarget.z -= clearArc * 0.024;
      }

      solveArmIK(group, ch, p.rightArm, _poleWristTarget, 1, _metroRightPole, null, true);
      const poleRoll2 = computeHandRollForWorldPalm(group, p.rightArm, _polePalmDir, -Math.PI * 0.5);
      p.rightArm.setHandPose?.('poleGrip', gripFingerAmt, {
        roll: poleRoll2,
        pitch: THREE.MathUtils.lerp(0.0, 0.02, gripFingerAmt)
      });

      // Ana karakter doğal göz kırpma ve sakin bakış hareketi
      const heroBlinkMod = (t + 0.8) % 4.6;
      const heroBlink = heroBlinkMod < 0.13 ? Math.sin((heroBlinkMod / 0.13) * Math.PI) : 0;
      setEyeGaze(ch, 0.02, Math.sin(t * 0.52) * 0.08, heroBlink);

      // === SOL EL (3B IK): ŞARKI ÇALARKEN KULAKLIK KAPAĞINA GERÇEK TEMASLA DOKUNUR, DURUNCA RAHATÇANA İNER ===
      const trackSec = musicState?.currentTime || 0;
      const phrasePhase = (trackSec % 13.33) / 13.33; // 4 ölçülük sakin müzikal cümle
      let rawHpTouch = 0;
      if (isMusicAudible && phrasePhase > 0.22 && phrasePhase < 0.72) {
        const u = (phrasePhase - 0.22) / 0.50;
        rawHpTouch = u < 0.24
          ? (u / 0.24) * (u / 0.24) * (3 - 2 * (u / 0.24))
          : u > 0.76
            ? ((1 - u) / 0.24) * ((1 - u) / 0.24) * (3 - 2 * ((1 - u) / 0.24))
            : 1.0;
      }
      smoothHpTouch = THREE.MathUtils.lerp(smoothHpTouch, rawHpTouch * musicBlend, 1 - Math.exp(-dt * 4.2));

      _hpRestScene.set(-0.225, 0.78 + Math.sin(t * 1.4) * 0.004, 0.055);
      ch.root.localToWorld(_hpRestScene);
      group.worldToLocal(_hpRestScene);

      const earPulse = (smoothPulse * 0.004 + smoothEighth * 0.002) * smoothHpTouch;
      _hpCupScene.set(-0.242 - earPulse, -0.066 + smoothPulse * 0.003 * smoothHpTouch, 0.016);
      p.headCenter.localToWorld(_hpCupScene);
      group.worldToLocal(_hpCupScene);

      _hpHandTarget.lerpVectors(_hpRestScene, _hpCupScene, smoothHpTouch);
      _hpHandTarget.x -= Math.sin(smoothHpTouch * Math.PI) * 0.055;
      _hpHandTarget.z += Math.sin(smoothHpTouch * Math.PI) * 0.065;

      if (!hpHandInited) {
        hpHandInited = true;
        _hpHandSmooth.copy(_hpHandTarget);
      } else {
        _hpHandSmooth.lerp(_hpHandTarget, 1 - Math.exp(-dt * 12.0));
      }

      solveArmIK(group, ch, p.leftArm, _hpHandSmooth, -1, _metroLeftPole, null, true);
      const hpRoll = computeHandRollForWorldPalm(group, p.leftArm, _inwardPalmDir, Math.PI * 0.5);
      p.leftArm.setHandPose?.(
        smoothHpTouch > 0.25 ? 'headphone' : 'relaxed',
        smoothHpTouch > 0.25 ? Math.min(1, smoothHpTouch * 1.25) : 1.0,
        { roll: hpRoll, pitch: THREE.MathUtils.lerp(0.0, 0.08, smoothHpTouch) }
      );

      if (frontDriver && isLocalInFrustum(frustum, 13.0, 1.1, 0, 1.8)) {
        frontDriver.parts.headPivot.rotation.y = Math.sin(t * 0.6) * 0.08;
      }

      for (const ap of animatedPassengers) {
        if (!isLocalInFrustum(frustum, ap.x, 1.0, ap.z, 1.4)) continue;
        if (ap.mode === 'book' && ap.bookGroup && ap.readState) {
          updateRealisticBookReading(group, ap.ch, ap.bookGroup, dt, t, ap.readState);
        } else if (ap.mode === 'look') {
          ap.parts.headPivot.rotation.y = 0.12 + Math.sin(t * 0.55 + ap.phase) * 0.14;
        } else {
          ap.parts.headPivot.rotation.y = -0.22 + Math.sin(t * 0.62 + ap.phase) * 0.10;
        }
      }

      // === GERÇEK BAĞIL HIZ FİZİĞİ: TÜM ŞEHİR DÜNYASI TEK HIZDA (8.5 m/s) GERİYE AKAR! ===
      const trainSpeed = 8.5; // m/s (metro +X yönünde gidiyor -> tüm şehir -X yönünde 8.5 m/s akar!)
      ballastTex.offset.x += (delta * trainSpeed) / (TRACK_LEN / 35);
      parallelRoadTex.offset.x += (delta * trainSpeed) / (TRACK_LEN / 18);

      if (!insideCabinFloorOccluded) {
        const wheelRot = delta * (trainSpeed / 0.24);
        for (const w of spinningWheels) {
          w.rotation.z -= wheelRot;
        }
      }

      // 5 şehir bloğu (binalar, alt geçit yolları, kaldırımlar, ağaçlar, viyadük ayakları,
      // katenerler, alt geçit araçları ve yayalar) TEK BÜTÜN olarak metroyla birebir senkron geriye akar!
      for (const tile of worldTiles) {
        tile.userData.x -= delta * trainSpeed;
        if (tile.userData.x < -WORLD_SPAN / 2) {
          tile.userData.x += WORLD_SPAN;
        }
        tile.position.x = tile.userData.x;
        tile.userData._inView = isLocalInFrustum(frustum, tile.userData.x, 1.5, 0, 26.0);
      }

      // Alt geçit araçları kendi şeritlerinde Z boyunca ilerlerken tile ile birlikte -X'te kayar!
      for (const tc of tileCrossCars) {
        tc.z += delta * tc.speed * tc.dir;
        if (tc.z > 20) tc.z = -20;
        if (tc.z < -20) tc.z = 20;
        tc.mesh.position.z = tc.z;
        if (tc.tile.userData._inView && tc.mesh.userData.wheels) {
          const wStep = (delta * tc.speed) / 0.21;
          for (const wh of tc.mesh.userData.wheels) wh.rotation.x += wStep;
        }
      }

      // Kaldırım yayaları mağaza önü geniş kaldırımda (x ∈ [-8.4, +3.8]) yürürken
      // şehir bloğuyla BİRLİKTE geriye akar (asla yola veya binaya girmez!)
      for (const tp of tilePedestrians) {
        tp.x += delta * tp.speed * tp.dirX;
        if (tp.x > 3.8) {
          tp.x = 3.8;
          tp.dirX = -1;
          tp.ch.root.rotation.y = -Math.PI / 2;
        } else if (tp.x < -8.4) {
          tp.x = -8.4;
          tp.dirX = 1;
          tp.ch.root.rotation.y = Math.PI / 2;
        }
        tp.ch.root.position.x = tp.x;
        if (tp.tile.userData._inView && isLocalInFrustum(frustum, tp.tile.userData.x + tp.x, STREET_Y + 0.9, tp.z, 1.8)) {
          const st = Math.sin(t * 4.4 + tp.phase);
          tp.ch.parts.leftLeg.hip.rotation.x = st * 0.42;
          tp.ch.parts.rightLeg.hip.rotation.x = -st * 0.42;
          tp.ch.parts.leftArm.shoulder.rotation.x = -st * 0.34;
          tp.ch.parts.rightArm.shoulder.rotation.x = st * 0.34;
        }
      }

      // Paralel bulvardaki araçlar gerçek bağıl hızla (worldVx - trainSpeed) akar!
      for (const pc of parallelCars) {
        const relVx = pc.worldVx - trainSpeed;
        pc.x += delta * relVx;
        if (pc.x < -52) pc.x += 104;
        if (pc.x > 52) pc.x -= 104;
        pc.mesh.position.x = pc.x;
        if (pc.mesh.userData.wheels && isLocalInFrustum(frustum, pc.x, STREET_Y + 0.6, pc.mesh.position.z, 2.2)) {
          const wStep = (delta * Math.abs(pc.worldVx)) / 0.21;
          for (const wh of pc.mesh.userData.wheels) wh.rotation.x += wStep;
        }
      }

      for (const h of metroHandles) {
        if (isLocalInFrustum(frustum, h.position.x, h.position.y, h.position.z, 0.6)) {
          h.rotation.z = Math.sin(t * 2.2 + h.userData.phase) * 0.12;
        }
      }

      // Kulaklık etrafındaki zarif işitsel-sinirsel ses dalgaları yalnızca müzik aktifken sakin tempoyla yayılır!
      _handPos.set(0, 0, 0);
      p.headCenter.localToWorld(_handPos);
      group.worldToLocal(_handPos);
      const waveVis = musicBlend > 0.015;
      for (const w of soundWaves) {
        w.visible = waveVis;
        if (!waveVis) continue;
        const prog = (t * 0.42 + w.userData.offset) % 1;
        w.position.copy(_handPos);
        w.scale.setScalar(0.66 + prog * 0.96 + smoothPulse * 0.12 + audioEnergy * 0.14);
        w.material.opacity = Math.sin(prog * Math.PI) * (0.18 + smoothPulse * 0.16 + audioEnergy * 0.20) * musicBlend * opacity;
      }
    }
  };
}
