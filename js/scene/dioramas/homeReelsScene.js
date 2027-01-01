/**
 * homeReelsScene.js
 * ------------------------------------------------------------
 * 360° GERÇEKÇİ 1+0 STÜDYO DAİRE + YÜRÜNÜP ÇIKILABİLEN BALKON + YAŞAYAN GECE MAHALLESİ:
 *  - Tam donanımlı 1+0 stüdyo daire (5.6m x 4.8m x 2.65m):
 *      · Kuzey-Batı & Merkez: Koltuk, orta sehpa, köşe lambaderi, duvar rafı & tablo,
 *        Güney duvarında ceviz TV ünitesi, geniş TV, soundbar ve salon bitkisi.
 *      · Kuzey-Doğu: Açık mini mutfak (tezgâh, eviye & musluk, 2'li indüksiyon ocak + tencere,
 *        üst dolaplar, davlumbaz, buzdolabı, kahve makinesi ve mutfak fayans zemini).
 *      · Güney-Doğu: Ayrı banyo/WC (seramik zemin, klozet, lavabo & ışıklı ayna, cam duşakabin,
 *        duş başlığı ve havlu rafı).
 *      · Batı Duvarı: Yerden tavana sürgülü cam balkon kapısı + zemin hizasında gerçekçi
 *        1.20m derinliğinde fayanslı balkon, cam+demir korkuluk, dış aplik, saksılar ve tabure!
 *  - "Ara Ver" animasyonu: Karakter koltuktan kalkar, telefonu orta sehpaya bırakır,
 *    açılan sürgülü cam kapıdan BALKONA ÇIKAR ve demir korkuluklara yaslanıp gece şehrini izler!
 *  - 0 çakışmalı mahalle: Tüm ağaçlar binalardan, tentelerden ve otobüs durağından tamamen temiz;
 *    tüm 4 cadde koridoru ufka kadar açık; araçlar ışınlanmadan kavşaklardan pürüzsüz dönerek
 *    kapalı şerit döngülerinde gerçekçi biçimde akar!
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
} from './dioramaMaterials.js?v=v22';
import { buildBackgroundPassenger } from '../characterBuilder.js?v=v21';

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
  crossRoadTex.repeat.set(54, 1);
  crossRoadTex.needsUpdate = true;

  // Gerçekçi akşam şehir ufku sisi (uzak gökdelenler yalnızca >78m'de gece göğüne yumuşakça kaynaşır -> 0 gri duvar!)
  const HORIZON_MIST_SRGB = new THREE.Vector3(0x10 / 255, 0x16 / 255, 0x24 / 255);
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
          float rFog = smoothstep(78.0, 146.0, rDist);
          rFog = rFog * rFog * (3.0 - 2.0 * rFog);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uHorizonCol, rFog);
          #include <dithering_fragment>
          `
        );
    };
    mat.customProgramCacheKey = () => `${mat.type}_reels_horizon_v38`;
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
  const tileKitchenMat = createPhysicalMat('#3A3D4A', 0.50, 0.06);
  const tileBathMat = createPhysicalMat('#CBD4DF', 0.44, 0.04);
  const bathWallMat = createPhysicalMat('#464B5C', 0.68, 0.02);
  const balconyTileMat = createPhysicalMat('#4F5362', 0.72, 0.04);
  const wallMat = createPhysicalMat('#2D2A38', 0.86, 0.0);
  const exteriorMat = createPhysicalMat('#FFFFFF', 0.88, 0.04, { map: brickTex });
  const concreteTrimMat = createPhysicalMat('#454354', 0.82, 0.06);
  const ceilingMat = createPhysicalMat('#262331', 0.88, 0.0);
  const trimMat = createPhysicalMat('#464254', 0.68, 0.02);
  const sofaMat = createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: sofaTex });
  const cushionMat = createPhysicalMat('#9E4B5D', 0.84, 0.0);
  const blanketMat = createPhysicalMat('#D8B58A', 0.88, 0.0);
  const woodFurnitureMat = createPhysicalMat('#6E4E39', 0.62, 0.04);
  const cabinetDarkMat = createPhysicalMat('#2A2E3B', 0.55, 0.08);
  const counterMat = createPhysicalMat('#DFDBD4', 0.36, 0.06);
  const ceramicWhiteMat = createPhysicalMat('#F4F6F8', 0.24, 0.04);
  const chromeMat = createPhysicalMat('#D5DCE6', 0.20, 0.88);
  const fridgeMat = createPhysicalMat('#B8C0CC', 0.30, 0.62);
  const brassMat = createPhysicalMat('#CFA458', 0.32, 0.72);
  const curtainMat = createPhysicalMat('#6E6B84', 0.86, 0.0, { opacity: 0.84 });
  const balconyMetal = createPhysicalMat('#20232E', 0.40, 0.68);
  const glassMat = new THREE.MeshBasicMaterial({
    color: '#8CB2DC',
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });
  const smokedGlassMat = new THREE.MeshBasicMaterial({
    color: '#465B7A',
    transparent: true,
    opacity: 0.24,
    depthWrite: false
  });
  const showerGlassMat = new THREE.MeshBasicMaterial({
    color: '#A8D0EA',
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });

  // 1+0 STÜDYO DAİRE ÖLÇÜLERİ (5.6m x 4.8m x 2.65m)
  const ROOM_W = 5.6;
  const ROOM_D = 4.8;
  const ROOM_H = 2.65;
  const halfW = ROOM_W / 2; // 2.80
  const zMin = -2.15;
  const zMax = zMin + ROOM_D; // +2.65
  const zCenter = (zMin + zMax) * 0.5; // +0.25
  const STREET_Y = -5.40; // 3. kat dairesi

  // --- 1. 360° YILDIZLI GECE GÖKYÜZÜ + UZAK ATMOSFERİK UFUK + KESİNTİSİZ ŞEHİR CADDE AĞI ---
  const nightDome = new THREE.Mesh(
    new THREE.SphereGeometry(176, 36, 20),
    new THREE.MeshBasicMaterial({
      map: nightSkyTex,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  nightDome.position.set(0, 2.0, 0);
  nightDome.renderOrder = -10;
  group.add(nightDome);

  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 4;
  mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d');
  const mGrad = mctx.createLinearGradient(0, 0, 0, 128);
  mGrad.addColorStop(0.0, 'rgba(16, 22, 36, 0.0)');
  mGrad.addColorStop(0.48, 'rgba(16, 22, 36, 0.25)');
  mGrad.addColorStop(0.80, 'rgba(16, 22, 36, 0.78)');
  mGrad.addColorStop(1.0, 'rgba(16, 22, 36, 1.0)');
  mctx.fillStyle = mGrad;
  mctx.fillRect(0, 0, 4, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);
  const horizonMistRing = new THREE.Mesh(
    new THREE.CylinderGeometry(156, 156, 52, 40, 1, true),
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

  const cityGround = new THREE.Mesh(
    new THREE.CircleGeometry(164, 48),
    applyReelsHorizonFade(createPhysicalMat('#141722', 0.94, 0.0))
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, STREET_Y, 0);
  group.add(cityGround);

  const roadMat = applyReelsHorizonFade(createPhysicalMat('#FFFFFF', 0.86, 0.04, { map: crossRoadTex }));
  const asphaltDarkMat = applyReelsHorizonFade(createPhysicalMat('#232630', 0.90, 0.02));
  const crosswalkMat = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#D6D9E2' }));
  const swMat = applyReelsHorizonFade(createPhysicalMat('#2E323F', 0.88, 0.0));
  const parkGrassMat = applyReelsHorizonFade(createPhysicalMat('#2A4A38', 0.90, 0.0));
  const hedgeMat = applyReelsHorizonFade(createPhysicalMat('#244332', 0.88, 0.0));
  const treeTrunkMat = applyReelsHorizonFade(createPhysicalMat('#4A382B', 0.90, 0.0));
  const treeCrownMat = applyReelsHorizonFade(createPhysicalMat('#264A36', 0.92, 0.0, { flatShading: true }));
  const treeCrownMatB = applyReelsHorizonFade(createPhysicalMat('#315A42', 0.92, 0.0, { flatShading: true }));
  const benchWoodMat = applyReelsHorizonFade(createPhysicalMat('#74523B', 0.72, 0.02));
  const shopGlowWarm = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFE0A2' }));
  const shopGlowCafe = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFD18A' }));
  const shopGlowMint = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#C8F0E2' }));
  const lampOrbMat = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFD892' }));
  const awningMats = [
    applyReelsHorizonFade(createPhysicalMat('#8F3442', 0.78, 0.04)),
    applyReelsHorizonFade(createPhysicalMat('#2A5C4A', 0.78, 0.04)),
    applyReelsHorizonFade(createPhysicalMat('#354B6E', 0.78, 0.04)),
    applyReelsHorizonFade(createPhysicalMat('#8F6232', 0.78, 0.04))
  ];

  // 4 ANA CADDE + 4 DIŞ BAĞLANTI CADDESİ (230m boyunca ufka kesintisiz uzanır — HİÇBİR BİNA YOLUN ÜSTÜNE KONULMAZ!)
  const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(232, 5.2), roadMat);
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.rotation.z = Math.PI / 2;
  westRoad.position.set(-8.0, STREET_Y + 0.03, 0);
  group.add(westRoad);

  const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(232, 4.6), roadMat);
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.rotation.z = Math.PI / 2;
  eastRoad.position.set(10.5, STREET_Y + 0.03, 0);
  group.add(eastRoad);

  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(232, 5.0), roadMat);
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, STREET_Y + 0.04, 9.1);
  group.add(southRoad);

  const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(232, 4.6), roadMat);
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, STREET_Y + 0.04, -8.9);
  group.add(northRoad);

  // Dış şehir bulvarları (z = ±29m & x = -28m / +29.5m -> ufka doğru gerçek şehir ızgarası kesintisiz devam eder!)
  [-28.5, 29.5].forEach((cz) => {
    const outerCross = new THREE.Mesh(new THREE.PlaneGeometry(232, 4.6), roadMat);
    outerCross.rotation.x = -Math.PI / 2;
    outerCross.position.set(0, STREET_Y + 0.038, cz);
    group.add(outerCross);
  });
  [-28.0, 29.5].forEach((cx) => {
    const outerPar = new THREE.Mesh(new THREE.PlaneGeometry(232, 4.6), roadMat);
    outerPar.rotation.x = -Math.PI / 2;
    outerPar.rotation.z = Math.PI / 2;
    outerPar.position.set(cx, STREET_Y + 0.032, 0);
    group.add(outerPar);
  });

  // Ana & dış kavşak asfaltları ve yaya geçidi şeritleri
  const zebraGeoX = new THREE.PlaneGeometry(0.40, 1.35);
  zebraGeoX.rotateX(-Math.PI / 2);
  const zebraGeoZ = new THREE.PlaneGeometry(1.35, 0.40);
  zebraGeoZ.rotateX(-Math.PI / 2);

  [
    { x: -8.0, z: 9.1, w: 5.3, d: 5.1, zebra: true },
    { x: -8.0, z: -8.9, w: 5.3, d: 4.7, zebra: true },
    { x: 10.5, z: 9.1, w: 4.7, d: 5.1, zebra: true },
    { x: 10.5, z: -8.9, w: 4.7, d: 4.7, zebra: true },
    { x: -8.0, z: -28.5, w: 5.3, d: 4.7, zebra: false },
    { x: -8.0, z: 29.5, w: 5.3, d: 4.7, zebra: false },
    { x: 10.5, z: -28.5, w: 4.7, d: 4.7, zebra: false },
    { x: 10.5, z: 29.5, w: 4.7, d: 4.7, zebra: false },
    { x: -28.0, z: 9.1, w: 4.7, d: 5.1, zebra: false },
    { x: -28.0, z: -8.9, w: 4.7, d: 4.7, zebra: false },
    { x: 29.5, z: 9.1, w: 4.7, d: 5.1, zebra: false },
    { x: 29.5, z: -8.9, w: 4.7, d: 4.7, zebra: false }
  ].forEach((inter) => {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(inter.w, inter.d), asphaltDarkMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(inter.x, STREET_Y + 0.055, inter.z);
    group.add(pad);

    if (inter.zebra) {
      const cwBackS = new THREE.Mesh(new THREE.PlaneGeometry(inter.w - 0.15, 1.85), asphaltDarkMat);
      cwBackS.rotation.x = -Math.PI / 2;
      cwBackS.position.set(inter.x, STREET_Y + 0.058, inter.z - inter.d * 0.5 - 0.85);
      group.add(cwBackS);

      const cwBackW = new THREE.Mesh(new THREE.PlaneGeometry(1.85, inter.d - 0.15), asphaltDarkMat);
      cwBackW.rotation.x = -Math.PI / 2;
      cwBackW.position.set(inter.x + inter.w * 0.5 + 0.85, STREET_Y + 0.058, inter.z);
      group.add(cwBackW);

      [-1.4, -0.45, 0.45, 1.4].forEach((off) => {
        const zS = new THREE.Mesh(zebraGeoX, crosswalkMat);
        zS.position.set(inter.x + off, STREET_Y + 0.065, inter.z - inter.d * 0.5 - 0.85);
        group.add(zS);
        const zW = new THREE.Mesh(zebraGeoZ, crosswalkMat);
        zW.position.set(inter.x + inter.w * 0.5 + 0.85, STREET_Y + 0.065, inter.z + off);
        group.add(zW);
      });
    }
  });

  // --- 2. TEMİZ 5x5 İMAR ADASI KALDIRIMLARI (TÜM ANA & DIŞ CADDELER %100 AÇIK!) ---
  const addSidewalkBlock = (x0, x1, z0, z1) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), swMat);
    pad.position.set((x0 + x1) * 0.5, STREET_Y + 0.07, (z0 + z1) * 0.5);
    group.add(pad);
  };
  const xBands = [[-116.0, -30.3], [-25.7, -10.6], [-5.4, 8.2], [12.8, 27.2], [31.8, 116.0]];
  const zBands = [[-116.0, -30.8], [-26.2, -11.2], [-6.6, 6.6], [11.6, 27.2], [31.8, 116.0]];
  xBands.forEach(([x0, x1]) => {
    zBands.forEach(([z0, z1]) => addSidewalkBlock(x0, x1, z0, z1));
  });

  // === GERÇEKÇİ MİMARİ ŞEHİR SOKAK LAMBALARI (Dökme demir kaide + konik direk + konsol kol + LED başlık + zemin ışık havuzu!) ===
  const lampBasePlinthGeo = new THREE.CylinderGeometry(0.088, 0.118, 0.16, 10);
  const lampLowerBootGeo = new THREE.CylinderGeometry(0.056, 0.084, 0.64, 10);
  const lampShaftGeo = new THREE.CylinderGeometry(0.032, 0.054, 2.98, 8);
  const lampCapGeo = new THREE.CylinderGeometry(0.044, 0.036, 0.08, 8);
  const lampArmGeo = new THREE.BoxGeometry(0.68, 0.042, 0.042);
  const lampBraceGeo = new THREE.BoxGeometry(0.46, 0.026, 0.026);
  const lampHoodGeo = new THREE.BoxGeometry(0.42, 0.078, 0.19);
  const lampLensGeo = new THREE.BoxGeometry(0.32, 0.024, 0.13);
  const lampGlowPoolGeo = new THREE.CircleGeometry(1.55, 16);
  lampGlowPoolGeo.rotateX(-Math.PI / 2);

  // Sıcak gece sokak lambası zemin ışık yansıma halkası (0 ekstra PointLight -> 60 FPS!)
  const lampPoolCanvas = document.createElement('canvas');
  lampPoolCanvas.width = 64;
  lampPoolCanvas.height = 64;
  const lpCtx = lampPoolCanvas.getContext('2d');
  const lpGrad = lpCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  lpGrad.addColorStop(0.0, 'rgba(255, 214, 138, 0.34)');
  lpGrad.addColorStop(0.48, 'rgba(255, 194, 106, 0.13)');
  lpGrad.addColorStop(1.0, 'rgba(255, 180, 90, 0.0)');
  lpCtx.fillStyle = lpGrad;
  lpCtx.fillRect(0, 0, 64, 64);
  const lampPoolTex = new THREE.CanvasTexture(lampPoolCanvas);
  const lampPoolMat = applyReelsHorizonFade(new THREE.MeshBasicMaterial({
    map: lampPoolTex,
    transparent: true,
    depthWrite: false
  }));
  const lampMetalMat = applyReelsHorizonFade(createPhysicalMat('#222630', 0.42, 0.62));
  const lampLensMat = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFE4A8' }));

  const trunkGeo = new THREE.CylinderGeometry(0.085, 0.13, 1.65, 7);
  const crownGeoA = new THREE.IcosahedronGeometry(0.68, 1);
  const crownGeoB = new THREE.IcosahedronGeometry(0.52, 1);

  function addStreetLamp(x, z, armDx = 0, armDz = 0) {
    // Kaldırım üst yüzeyi tam STREET_Y + 0.14 -> dökme demir kaide sıfır boşlukla kaldırıma oturur!
    const lGrp = new THREE.Group();
    lGrp.position.set(x, STREET_Y + 0.14, z);
    const armLen = Math.hypot(armDx, armDz);
    const yaw = armLen > 0.001 ? Math.atan2(-armDz, armDx) : 0;
    lGrp.rotation.y = yaw;

    const plinth = new THREE.Mesh(lampBasePlinthGeo, lampMetalMat);
    plinth.position.set(0, 0.08, 0);
    lGrp.add(plinth);
    const boot = new THREE.Mesh(lampLowerBootGeo, lampMetalMat);
    boot.position.set(0, 0.46, 0);
    lGrp.add(boot);
    const shaft = new THREE.Mesh(lampShaftGeo, lampMetalMat);
    shaft.position.set(0, 2.24, 0);
    lGrp.add(shaft);
    const finial = new THREE.Mesh(lampCapGeo, lampMetalMat);
    finial.position.set(0, 3.76, 0);
    lGrp.add(finial);

    // Kola bağlı tek parça konsol dirsek + diyagonal destek kirişi (asla havada duran küre yok!)
    const arm = new THREE.Mesh(lampArmGeo, lampMetalMat);
    arm.position.set(0.32, 3.69, 0);
    arm.rotation.z = 0.08;
    lGrp.add(arm);
    const brace = new THREE.Mesh(lampBraceGeo, lampMetalMat);
    brace.position.set(0.20, 3.51, 0);
    brace.rotation.z = 0.56;
    lGrp.add(brace);

    // Modern kobra başlıklı alüminyum armatür + alt gömülü sıcak LED ışık difüzörü
    const hood = new THREE.Mesh(lampHoodGeo, lampMetalMat);
    hood.position.set(0.72, 3.72, 0);
    hood.rotation.z = -0.05;
    lGrp.add(hood);
    const lens = new THREE.Mesh(lampLensGeo, lampLensMat);
    lens.position.set(0.72, 3.675, 0);
    lens.rotation.z = -0.05;
    lGrp.add(lens);

    // Asfalt/kaldırım üzerinde yumuşak sıcak sokak lambası ışık havuzu
    const pool = new THREE.Mesh(lampGlowPoolGeo, lampPoolMat);
    pool.position.set(0.78, -0.055, 0);
    lGrp.add(pool);

    group.add(lGrp);
  }

  function addStreetTree(x, z, scale = 0.92) {
    const tGrp = new THREE.Group();
    tGrp.position.set(x, STREET_Y + 0.14, z);
    tGrp.scale.setScalar(scale);
    const trunk = new THREE.Mesh(trunkGeo, treeTrunkMat);
    trunk.position.set(0, 0.82, 0);
    tGrp.add(trunk);
    const c1 = new THREE.Mesh(crownGeoA, treeCrownMat);
    c1.scale.set(1.12, 0.92, 1.08);
    c1.position.set(0, 2.02, 0);
    tGrp.add(c1);
    const c2 = new THREE.Mesh(crownGeoB, treeCrownMatB);
    c2.position.set(0.38, 1.78, 0.22);
    tGrp.add(c2);
    const c3 = new THREE.Mesh(crownGeoB, treeCrownMatB);
    c3.position.set(-0.36, 1.82, -0.20);
    tGrp.add(c3);
    const c4 = new THREE.Mesh(crownGeoB, treeCrownMat);
    c4.scale.setScalar(0.82);
    c4.position.set(-0.08, 2.42, 0.10);
    tGrp.add(c4);
    group.add(tGrp);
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

  // Sokak lambaları (tüm bulvarlar boyunca uzak ufuk derinliğine kadar kesintisiz ışıklı perspektif!)
  [-92, -74, -56, -38, -20, -4.6, 5.2, 18, 38, 56, 74, 92].forEach((lz) => {
    addStreetLamp(-4.95, lz, -0.32, 0);
    addStreetLamp(-11.05, lz, 0.32, 0);
    addStreetLamp(7.75, lz, 0.30, 0);
    addStreetLamp(13.25, lz, -0.30, 0);
  });
  [-74, -52, -36, -20, -2.2, 4.8, 22, 38, 56, 74].forEach((lx) => {
    addStreetLamp(lx, 6.15, 0, 0.30);
    addStreetLamp(lx, 12.05, 0, -0.30);
    addStreetLamp(lx, -6.15, 0, -0.30);
    addStreetLamp(lx, -11.65, 0, 0.30);
  });

  // Batı-Güney kavşak köşesinde gerçekçi trafik ışığı direği
  const tlGrp = new THREE.Group();
  tlGrp.position.set(-5.0, STREET_Y + 0.14, 6.2);
  const tlPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 3.8, 8), balconyMetal);
  tlPole.position.set(0, 1.9, 0);
  tlGrp.add(tlPole);
  const tlBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), balconyMetal);
  tlBox.position.set(0, 3.55, 0);
  tlGrp.add(tlBox);
  const tlGreen = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ color: '#45E67A' }));
  tlGreen.position.set(-0.12, 3.36, 0);
  tlGrp.add(tlGreen);
  const tlRed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ color: '#FF4552' }));
  tlRed.position.set(0, 3.74, 0.12);
  tlGrp.add(tlRed);
  group.add(tlGrp);

  // 100% DOĞRULANMIŞ AĞAÇ KONUMLARI (Sıfır bina, sıfır tente, sıfır otobüs durağı, sıfır lamba çakışması!)
  // Otobüs durağı: x = -4.65, z ∈ [+1.65, +3.95] -> Batı kaldırımda ağaçlar yalnızca z = -5.6 ve z = -1.6!
  // Binalar: Merkez [-3.0..+3.0, -2.35..+2.85], Komşu [+3.85..+7.45, -2.25..+2.75],
  //          Batı karşı x <= -12.8, Doğu karşı x >= +15.0, Güney karşı z >= +13.6, Kuzey karşı z <= -13.2!
  [
    // Merkez adamızın arka cep parkı & temiz kaldırım köşeleri
    [-4.35, -5.65, 0.90], [-1.45, -5.10, 0.96], [2.45, -5.20, 0.92], [6.45, -5.45, 0.88],
    // Batı karşı kaldırım (binalar x <= -12.8, tenteler -12.1 -> ağaçlar x = -11.35, açık köşelerde!)
    [-11.35, -5.75, 0.92], [-11.35, 5.75, 0.94], [-11.35, -12.35, 0.90], [-11.35, 12.65, 0.92],
    // Güney & Kuzey karşı kaldırım köşeleri (binalar z >= 13.8 & z <= -13.4 -> z = ±12.5 tam temiz!)
    [-4.45, 12.45, 0.92], [7.15, 12.45, 0.90], [-4.45, -12.15, 0.90], [7.15, -12.15, 0.90],
    // Doğu karşı kaldırım köşeleri (binalar x >= 15.0 -> x = 13.65 tam temiz!)
    [13.65, -5.70, 0.92], [13.65, 5.70, 0.92], [13.65, -12.35, 0.90], [13.65, 12.65, 0.90]
  ].forEach(([tx, tz, sc]) => addStreetTree(tx, tz, sc));

  // --- 3. MERKEZ ADAMIZDAKİ MAHALLE DETAYLARI (ÖN BAHÇE, KAFE, ARKA PARK, OTOBÜS DURAĞI) ---
  [[-1.95, 4.35, 1.9, 1.9], [1.95, 4.35, 1.9, 1.9]].forEach(([gx, gz, gw, gd]) => {
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.08, gd), parkGrassMat);
    lawn.position.set(gx, STREET_Y + 0.18, gz);
    group.add(lawn);
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(gw - 0.15, 0.40, 0.28), hedgeMat);
    hedge.position.set(gx, STREET_Y + 0.38, gz + gd * 0.5 - 0.16);
    group.add(hedge);
  });
  const entryPath = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.03, 3.6), concreteTrimMat);
  entryPath.position.set(0, STREET_Y + 0.155, 4.70);
  group.add(entryPath);
  [-0.86, 0.86].forEach((bx) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.62, 8), balconyMetal);
    bollard.position.set(bx, STREET_Y + 0.45, 5.25);
    group.add(bollard);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), lampOrbMat);
    cap.position.set(bx, STREET_Y + 0.78, 5.25);
    group.add(cap);
  });

  // Arka Cep Parkı (z ∈ [-6.1, -3.1])
  const backParkLawn = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.08, 2.7), parkGrassMat);
  backParkLawn.position.set(1.5, STREET_Y + 0.18, -4.55);
  group.add(backParkLawn);
  const backParkPath = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 2.75), concreteTrimMat);
  backParkPath.position.set(0.3, STREET_Y + 0.185, -4.55);
  group.add(backParkPath);
  addParkBench(-1.2, -3.65, 0);
  addParkBench(3.8, -3.65, 0);

  // Batı Bulvarı Otobüs Durağı (x = -4.65, z = +2.80 — her yönü ağaçlardan 100% temiz!)
  const busStop = new THREE.Group();
  busStop.position.set(-4.65, STREET_Y + 0.14, 2.80);
  const bsBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 2.20), balconyMetal);
  bsBack.position.set(0.38, 1.08, 0);
  busStop.add(bsBack);
  const bsAdGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.10, 1.50), shopGlowWarm);
  bsAdGlow.rotation.y = -Math.PI / 2;
  bsAdGlow.position.set(0.33, 1.15, -0.40);
  busStop.add(bsAdGlow);
  const bsRoof = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 2.40), balconyMetal);
  bsRoof.position.set(0.0, 2.20, 0);
  busStop.add(bsRoof);
  [-1.02, 1.02].forEach((bz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.18, 6), balconyMetal);
    post.position.set(-0.36, 1.09, bz);
    busStop.add(post);
  });
  const bsBench = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 1.60), benchWoodMat);
  bsBench.position.set(0.16, 0.46, 0.15);
  busStop.add(bsBench);
  const waiter = buildBackgroundPassenger({
    gender: 'male',
    coatHex: '#3B546B',
    pantsHex: '#252932',
    hairHex: '#2A211C'
  });
  waiter.root.position.set(0.08, 0.0, 0.22);
  waiter.root.rotation.y = -Math.PI / 2;
  waiter.parts.hips.position.set(0, 0.50, 0);
  waiter.parts.leftLeg.hip.rotation.set(-1.42, 0.06, 0);
  waiter.parts.leftLeg.knee.rotation.set(1.42, 0, 0);
  waiter.parts.rightLeg.hip.rotation.set(-1.42, -0.06, 0);
  waiter.parts.rightLeg.knee.rotation.set(1.42, 0, 0);
  busStop.add(waiter.root);
  group.add(busStop);

  // Komşu Kafe Önü Açık Masaları
  [[4.65, 4.15], [6.25, 4.15]].forEach(([cx, cz]) => {
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12), benchWoodMat);
    tTop.position.set(cx, STREET_Y + 0.86, cz);
    group.add(tTop);
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 6), balconyMetal);
    tLeg.position.set(cx, STREET_Y + 0.50, cz);
    group.add(tLeg);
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

  // --- 4. GERÇEKÇİ ŞEHİR TRAFİĞİ: IŞINLANMA YOK, BİNAYA GİRME YOK — KAVŞAKLARDAN PÜRÜZSÜZ DÖNEN KAPALI ŞERİTLER! ---
  // İç halka (saat yönünde sağ şeritler: Batı x=-6.70 Kuzey'e -> Kuzey z=-7.75 Doğu'ya -> Doğu x=+9.35 Güney'e -> Güney z=+7.85 Batı'ya!)
  function createRoundedRectLoop(xL, xR, zN, zS, r, ccw = false) {
    const pts = [];
    const addArc = (cx, cz, a0, a1, steps = 5) => {
      for (let i = 0; i <= steps; i++) {
        const a = a0 + (a1 - a0) * (i / steps);
        pts.push(new THREE.Vector3(cx + Math.cos(a) * r, STREET_Y + 0.06, cz + Math.sin(a) * r));
      }
    };
    if (!ccw) {
      // Saat yönü (merkez adayı dolaşan iç şeritler)
      addArc(xL + r, zN + r, Math.PI, Math.PI * 1.5);        // KB köşe
      addArc(xR - r, zN + r, Math.PI * 1.5, Math.PI * 2.0);  // KD köşe
      addArc(xR - r, zS - r, 0, Math.PI * 0.5);              // GD köşe
      addArc(xL + r, zS - r, Math.PI * 0.5, Math.PI);        // GB köşe
    } else {
      // Saat yönü tersi (karşı şeritler: Batı x=-9.30 Güney'e -> Güney z=+10.35 Doğu'ya -> Doğu x=+11.65 Kuzey'e -> Kuzey z=-10.05 Batı'ya!)
      addArc(xL + r, zS - r, Math.PI, Math.PI * 0.5);        // GB köşe
      addArc(xR - r, zS - r, Math.PI * 0.5, 0);              // GD köşe
      addArc(xR - r, zN + r, Math.PI * 2.0, Math.PI * 1.5);  // KD köşe
      addArc(xL + r, zN + r, Math.PI * 1.5, Math.PI);        // KB köşe
    }
    return new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.2);
  }

  const innerTrafficLoop = createRoundedRectLoop(-6.70, 9.35, -7.75, 7.85, 2.0, false);
  const outerTrafficLoop = createRoundedRectLoop(-9.30, 11.65, -10.05, 10.35, 2.6, true);
  const innerLoopLen = innerTrafficLoop.getLength();
  const outerLoopLen = outerTrafficLoop.getLength();

  const loopCars = [];
  [
    { loop: innerTrafficLoop, len: innerLoopLen, u: 0.04, speed: 4.4, col: '#D4A838' },
    { loop: innerTrafficLoop, len: innerLoopLen, u: 0.29, speed: 4.4, col: '#6E3C46' },
    { loop: innerTrafficLoop, len: innerLoopLen, u: 0.54, speed: 4.4, col: '#CFD5DC' },
    { loop: innerTrafficLoop, len: innerLoopLen, u: 0.79, speed: 4.4, col: '#3B4F6B' },
    { loop: outerTrafficLoop, len: outerLoopLen, u: 0.12, speed: 4.9, col: '#3E5E56' },
    { loop: outerTrafficLoop, len: outerLoopLen, u: 0.37, speed: 4.9, col: '#D4A838' },
    { loop: outerTrafficLoop, len: outerLoopLen, u: 0.62, speed: 4.9, col: '#84464C' },
    { loop: outerTrafficLoop, len: outerLoopLen, u: 0.87, speed: 4.9, col: '#485B73' }
  ].forEach((cd) => {
    const car = buildRealisticCityCar(cd.col, { lightsOn: true });
    applyHorizonFadeToSubtree(car);
    group.add(car);
    loopCars.push({ car, ...cd });
  });

  // --- 5. KALDIRIMLARDA YÜRÜYEN AKŞAM YAYALARI (TÜM AĞAÇ VE DURAKLARDAN TEMİZ!) ---
  const streetPedestrians = [];
  [
    { axis: 'z', fixed: -4.25, min: -4.4, max: 0.6, pos: -2.0, dir: 1, speed: 0.70, gender: 'female', coat: '#B86A54' },
    { axis: 'z', fixed: -11.35, min: -4.2, max: 4.2, pos: 1.5, dir: -1, speed: 0.68, gender: 'male', coat: '#4D6178' },
    { axis: 'x', fixed: 5.95, min: -3.2, max: 3.2, pos: -0.8, dir: 1, speed: 0.74, gender: 'female', coat: '#6F5878' },
    { axis: 'z', fixed: 7.75, min: -4.2, max: 4.2, pos: 0.8, dir: -1, speed: 0.66, gender: 'male', coat: '#4E6B5D' },
    { axis: 'x', fixed: 12.25, min: -3.0, max: 5.4, pos: 2.0, dir: -1, speed: 0.68, gender: 'male', coat: '#586A80' },
    { axis: 'x', fixed: -11.85, min: -3.0, max: 5.4, pos: -1.4, dir: 1, speed: 0.65, gender: 'female', coat: '#9E5860' }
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

  // --- 6. ŞEHİR APARTMANLARI (TÜM 4 CADDE KORİDORUNDAN %100 UZAK!) ---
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
    // Merkez adada bitişik komşu kafe apartmanı (x = +5.65, z = +0.25)
    { x: 5.65, z: 0.25, dx: 3.6, dz: 5.0, floors: 4, mat: sideMatWarm, shop: 'south', shopGlow: shopGlowCafe, awn: 0, beacon: false },

    // BATI KARŞI ADA (x <= -12.8 -> Batı Bulvarı tamamen açık!)
    { x: -15.4, z: -3.2, dx: 4.8, dz: 4.8, floors: 4, mat: sideMat4F, shop: 'east', shopGlow: shopGlowWarm, awn: 1, beacon: false },
    { x: -15.5, z: 2.8, dx: 5.0, dz: 5.0, floors: 5, mat: sideMat5F, shop: 'east', shopGlow: shopGlowCafe, awn: 0, beacon: true },
    { x: -21.8, z: -2.6, dx: 4.8, dz: 5.2, floors: 5, mat: sideMat5F, shop: null, beacon: false },
    { x: -21.8, z: 3.2, dx: 4.8, dz: 4.8, floors: 4, mat: sideMatWarm, shop: null, beacon: false },
    // Dış Batı Bulvarı (x ∈ [-30.3, -25.7]) %100 AÇIK -> bu binalar dış adaya (x = -43.0) taşındı!
    { x: -43.0, z: -2.4, dx: 5.6, dz: 5.2, floors: 5, mat: sideMat4F, shop: null, beacon: false },
    { x: -43.0, z: 3.4, dx: 5.6, dz: 4.8, floors: 4, mat: sideMat3F, shop: null, beacon: true },

    // KUZEY-BATI & GÜNEY-BATI ADALARI (z <= -13.8 & z >= +14.2)
    { x: -15.5, z: -16.4, dx: 5.0, dz: 5.0, floors: 4, mat: sideMat4F, shop: 'east', shopGlow: shopGlowMint, awn: 2, beacon: false },
    { x: -22.0, z: -16.8, dx: 5.0, dz: 5.2, floors: 5, mat: sideMat5F, shop: null, beacon: true },
    { x: -15.6, z: -22.8, dx: 5.2, dz: 5.0, floors: 5, mat: sideMatWarm, shop: 'east', shopGlow: shopGlowWarm, awn: 0, beacon: false },
    { x: -22.2, z: -23.0, dx: 5.0, dz: 5.0, floors: 6, mat: sideMat4F, shop: null, beacon: false },
    { x: -15.5, z: 16.8, dx: 5.0, dz: 5.0, floors: 4, mat: sideMatWarm, shop: 'east', shopGlow: shopGlowWarm, awn: 3, beacon: false },
    { x: -22.0, z: 17.2, dx: 5.0, dz: 5.0, floors: 5, mat: sideMat4F, shop: null, beacon: false },
    { x: -15.6, z: 23.4, dx: 5.2, dz: 5.0, floors: 6, mat: sideMat5F, shop: 'east', shopGlow: shopGlowCafe, awn: 1, beacon: true },
    { x: -22.2, z: 23.6, dx: 5.0, dz: 5.0, floors: 5, mat: sideMat3F, shop: null, beacon: false },

    // GÜNEY KARŞI & UZAK GÜNEY BULVAR ADALARI (Batı Bulvarı sağ/solu boyunca kesintisiz!)
    { x: -1.4, z: 16.6, dx: 5.0, dz: 5.0, floors: 4, mat: sideMat4F, shop: 'north', shopGlow: shopGlowWarm, awn: 1, beacon: false },
    { x: 4.8, z: 16.6, dx: 4.8, dz: 4.8, floors: 5, mat: sideMat5F, shop: 'north', shopGlow: shopGlowCafe, awn: 0, beacon: true },
    { x: -1.6, z: 23.4, dx: 5.2, dz: 5.0, floors: 6, mat: sideMatWarm, shop: 'west', shopGlow: shopGlowWarm, awn: 2, beacon: false },
    { x: 4.8, z: 23.4, dx: 5.0, dz: 5.0, floors: 5, mat: sideMat4F, shop: null, beacon: false },
    // Güney dış kavşak (z = +29.5) ötesindeki canlı bulvar apartmanları (z = +35..+52m!)
    { x: -15.8, z: 36.2, dx: 5.4, dz: 5.6, floors: 6, mat: sideMat5F, shop: 'east', shopGlow: shopGlowWarm, awn: 0, beacon: true },
    { x: -22.6, z: 36.6, dx: 5.4, dz: 5.4, floors: 5, mat: sideMat4F, shop: null, beacon: false },
    { x: -1.5, z: 36.2, dx: 5.4, dz: 5.6, floors: 5, mat: sideMatWarm, shop: 'west', shopGlow: shopGlowCafe, awn: 1, beacon: false },
    { x: 4.8, z: 36.4, dx: 5.2, dz: 5.4, floors: 6, mat: sideMat5F, shop: null, beacon: true },
    { x: -15.8, z: 45.2, dx: 5.8, dz: 6.2, floors: 7, mat: sideMat4F, shop: null, beacon: true },
    { x: -1.4, z: 45.4, dx: 5.8, dz: 6.2, floors: 7, mat: sideMat5F, shop: null, beacon: false },
    { x: 17.8, z: 36.5, dx: 5.4, dz: 5.6, floors: 5, mat: sideMatWarm, shop: null, beacon: false },

    // KUZEY KARŞI & UZAK KUZEY BULVAR ADALARI (Balkondan Kuzeye bakınca 0 gri duvar!)
    { x: -1.4, z: -16.4, dx: 5.2, dz: 5.0, floors: 5, mat: sideMat5F, shop: 'south', shopGlow: shopGlowWarm, awn: 2, beacon: true },
    { x: 4.8, z: -16.4, dx: 4.8, dz: 4.8, floors: 4, mat: sideMat3F, shop: 'south', shopGlow: shopGlowMint, awn: 3, beacon: false },
    { x: -1.5, z: -22.8, dx: 5.2, dz: 5.0, floors: 6, mat: sideMat4F, shop: 'west', shopGlow: shopGlowCafe, awn: 0, beacon: false },
    { x: 4.8, z: -22.8, dx: 5.0, dz: 5.0, floors: 5, mat: sideMatWarm, shop: null, beacon: false },
    // Kuzey dış kavşak (z = -28.5) ötesindeki canlı bulvar apartmanları (z = -35..-52m!)
    { x: -15.8, z: -35.6, dx: 5.4, dz: 5.6, floors: 6, mat: sideMatWarm, shop: 'east', shopGlow: shopGlowWarm, awn: 1, beacon: true },
    { x: -22.6, z: -36.0, dx: 5.4, dz: 5.4, floors: 6, mat: sideMat5F, shop: null, beacon: false },
    { x: -1.5, z: -35.6, dx: 5.4, dz: 5.6, floors: 7, mat: sideMat5F, shop: 'west', shopGlow: shopGlowMint, awn: 2, beacon: true },
    { x: 4.8, z: -35.8, dx: 5.2, dz: 5.4, floors: 5, mat: sideMat4F, shop: null, beacon: false },
    { x: -15.8, z: -44.8, dx: 5.8, dz: 6.2, floors: 7, mat: sideMat5F, shop: null, beacon: false },
    { x: -1.4, z: -45.0, dx: 5.8, dz: 6.2, floors: 8, mat: sideMat4F, shop: null, beacon: true },
    { x: 17.8, z: -35.8, dx: 5.4, dz: 5.6, floors: 6, mat: sideMat5F, shop: null, beacon: false },

    // DOĞU & UZAK BATI ADALARI (x <= -34 & x >= +15.0 -> 360° kesintisiz metropol!)
    { x: 17.5, z: -2.8, dx: 5.0, dz: 5.0, floors: 4, mat: sideMat4F, shop: 'west', shopGlow: shopGlowWarm, awn: 2, beacon: false },
    { x: 17.5, z: 3.0, dx: 5.0, dz: 5.0, floors: 5, mat: sideMat5F, shop: 'west', shopGlow: shopGlowCafe, awn: 1, beacon: true },
    { x: 23.8, z: -2.6, dx: 5.2, dz: 5.2, floors: 5, mat: sideMatWarm, shop: null, beacon: false },
    { x: 23.8, z: 3.2, dx: 5.2, dz: 5.2, floors: 6, mat: sideMat4F, shop: null, beacon: false },
    { x: 17.8, z: -16.4, dx: 5.0, dz: 5.0, floors: 4, mat: sideMatWarm, shop: null, beacon: false },
    { x: 17.8, z: 16.8, dx: 5.0, dz: 5.0, floors: 4, mat: sideMat4F, shop: null, beacon: false },
    { x: -35.5, z: -2.6, dx: 6.0, dz: 5.8, floors: 6, mat: sideMat5F, shop: null, beacon: true },
    { x: -35.5, z: 3.6, dx: 6.0, dz: 5.6, floors: 7, mat: sideMatWarm, shop: null, beacon: false },
    { x: -35.5, z: -18.5, dx: 6.0, dz: 6.0, floors: 6, mat: sideMat4F, shop: null, beacon: false },
    { x: -35.5, z: 19.0, dx: 6.0, dz: 6.0, floors: 7, mat: sideMat5F, shop: null, beacon: true },
    { x: 36.2, z: -2.6, dx: 6.0, dz: 5.8, floors: 6, mat: sideMat4F, shop: null, beacon: false },
    { x: 36.2, z: 3.6, dx: 6.0, dz: 5.6, floors: 6, mat: sideMat5F, shop: null, beacon: true }
  ];

  // Zemin kat mağaza cepheleri için paylaşılan gerçekçi mimari materyaller (arkada 0 konut penceresi!)
  const shopMasonryMat = applyReelsHorizonFade(createPhysicalMat('#262432', 0.86, 0.06));
  const shopMullionMat = applyReelsHorizonFade(createPhysicalMat('#1A1D26', 0.44, 0.58));
  const shopInteriorWallMat = applyReelsHorizonFade(createPhysicalMat('#EADCC4', 0.84, 0.02));
  const shopShelfWoodMat = applyReelsHorizonFade(createPhysicalMat('#6E492D', 0.68, 0.04));
  const shopDisplayGlassMat = applyReelsHorizonFade(new THREE.MeshPhysicalMaterial({
    color: '#A8D0F0',
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.24,
    depthWrite: false
  }));
  const shopCeilingStripMat = applyReelsHorizonFade(new THREE.MeshBasicMaterial({ color: '#FFF0C6' }));
  const shopItemMats = [
    applyReelsHorizonFade(createPhysicalMat('#B84B42', 0.72)),
    applyReelsHorizonFade(createPhysicalMat('#3E6B5C', 0.72)),
    applyReelsHorizonFade(createPhysicalMat('#C89542', 0.72)),
    applyReelsHorizonFade(createPhysicalMat('#46628A', 0.72))
  ];
  const upperMatsByFloors = { 2: sideMat3F, 3: sideMat3F, 4: sideMat4F, 5: sideMat5F };

  function buildGroundFloorStorefront(spanW, depthD, awnMat, glowMat, seedIdx) {
    const sf = new THREE.Group();
    const SHOP_H = 2.68;
    const bayW = spanW * 0.82;
    const recessD = 0.56;
    const zFace = depthD * 0.5;

    // 1. Zemin kat taş/sıva kütlesi (vitrin oyuğu arkasında sağlam bina duvarı; konut penceresi %0!)
    const solidBack = new THREE.Mesh(new THREE.BoxGeometry(spanW, SHOP_H, depthD - recessD), shopMasonryMat);
    solidBack.position.set(0, SHOP_H * 0.5, -recessD * 0.5);
    sf.add(solidBack);

    // Vitrinin iki yanında mimari taş kolonlar + üst alınlık (fascia)
    const pierW = (spanW - bayW) * 0.5;
    [-1, 1].forEach((side) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(pierW, SHOP_H, recessD + 0.02), shopMasonryMat);
      pier.position.set(side * (spanW * 0.5 - pierW * 0.5), SHOP_H * 0.5, zFace - recessD * 0.5);
      sf.add(pier);
    });
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.04, 0.56, recessD + 0.04), shopMasonryMat);
    fascia.position.set(0, SHOP_H - 0.28, zFace - recessD * 0.5);
    sf.add(fascia);

    // Alt vitrin bordürü (kick wall)
    const lowPlinth = new THREE.Mesh(new THREE.BoxGeometry(bayW, 0.28, recessD), shopMasonryMat);
    lowPlinth.position.set(0, 0.14, zFace - recessD * 0.5);
    sf.add(lowPlinth);

    // 2. GERÇEK 3B AYDINLATILMIŞ MAĞAZA İÇ MEKÂNI (arka duvar, raflar, ürünler, tezgâh & tavan ışığı!)
    const intBack = new THREE.Mesh(new THREE.PlaneGeometry(bayW - 0.06, 1.84), glowMat);
    intBack.position.set(0, 1.20, zFace - recessD + 0.02);
    sf.add(intBack);
    const intFloor = new THREE.Mesh(new THREE.PlaneGeometry(bayW - 0.06, recessD), shopInteriorWallMat);
    intFloor.rotation.x = -Math.PI / 2;
    intFloor.position.set(0, 0.29, zFace - recessD * 0.5);
    sf.add(intFloor);
    const ceilStrip = new THREE.Mesh(new THREE.BoxGeometry(bayW * 0.78, 0.035, 0.10), shopCeilingStripMat);
    ceilStrip.position.set(0, 2.04, zFace - recessD * 0.52);
    sf.add(ceilStrip);

    // Ahşap vitrin tezgâhı + 2 raf & renkli sergilenen ürünler (mağaza içi derinlik!)
    const displayW = bayW * 0.56;
    const displayCx = -bayW * 0.18;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(displayW, 0.42, 0.26), shopShelfWoodMat);
    counter.position.set(displayCx, 0.49, zFace - recessD * 0.55);
    sf.add(counter);
    [1.12, 1.54].forEach((sy, ri) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(displayW, 0.04, 0.20), shopShelfWoodMat);
      shelf.position.set(displayCx, sy, zFace - recessD + 0.13);
      sf.add(shelf);
      for (let gi = 0; gi < 3; gi++) {
        const itemW = displayW * 0.22;
        const itemH = 0.18 + ((seedIdx + ri + gi) % 3) * 0.06;
        const item = new THREE.Mesh(
          new THREE.BoxGeometry(itemW, itemH, 0.14),
          shopItemMats[(seedIdx + ri + gi) % shopItemMats.length]
        );
        item.position.set(
          displayCx - displayW * 0.30 + gi * (displayW * 0.30),
          sy + 0.02 + itemH * 0.5,
          zFace - recessD + 0.14
        );
        sf.add(item);
      }
    });

    // 3. Vitrin alüminyum doğramaları, cam giriş kapısı & yansımalı şeffaf vitrin camı!
    const doorX = bayW * 0.30;
    const doorW = Math.min(0.84, bayW * 0.30);
    const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.88, 0.07), shopMullionMat);
    doorFrameL.position.set(doorX - doorW * 0.5, 1.20, zFace - 0.03);
    sf.add(doorFrameL);
    const doorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.88, 0.07), shopMullionMat);
    doorFrameR.position.set(doorX + doorW * 0.5, 1.20, zFace - 0.03);
    sf.add(doorFrameR);
    const doorHandleBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.30, 0.045), brassMat);
    doorHandleBar.position.set(doorX - doorW * 0.34, 1.04, zFace + 0.01);
    sf.add(doorHandleBar);

    // Üst & alt vitrin doğrama çıtası + şeffaf yansımalı cam yüzey
    const topMullion = new THREE.Mesh(new THREE.BoxGeometry(bayW, 0.055, 0.07), shopMullionMat);
    topMullion.position.set(0, 2.11, zFace - 0.02);
    sf.add(topMullion);
    const midMullion = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.84, 0.06), shopMullionMat);
    midMullion.position.set(displayCx, 1.20, zFace - 0.02);
    sf.add(midMullion);
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(bayW - 0.04, 1.82), shopDisplayGlassMat);
    frontGlass.position.set(0, 1.20, zFace - 0.01);
    sf.add(frontGlass);

    // 4. Alınlıkta ışıklı mağaza tabela bandı + açılı mimari tente & yan destek kolları!
    const signBar = new THREE.Mesh(new THREE.BoxGeometry(bayW * 0.72, 0.16, 0.04), shopCeilingStripMat);
    signBar.position.set(0, 2.38, zFace + 0.02);
    sf.add(signBar);
    const awn = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.08, 0.10, 0.56), awnMat);
    awn.position.set(0, 2.14, zFace + 0.25);
    awn.rotation.x = 0.24;
    sf.add(awn);
    [-bayW * 0.45, bayW * 0.45].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.48), shopMullionMat);
      arm.position.set(ax, 2.02, zFace + 0.20);
      arm.rotation.x = -0.34;
      sf.add(arm);
    });

    return sf;
  }

  neighborApts.forEach((ap, idx) => {
    const FLOOR_H = 2.68;
    const h = ap.floors * FLOOR_H;
    const aGrp = new THREE.Group();
    aGrp.position.set(ap.x, STREET_Y + 0.14, ap.z);

    if (ap.shop) {
      // Mağazalı binalar: Zemin kat %100 bağımsız mağaza mimarisi, üst katlar (1..N) konut cephesi -> 0 çakışan pencere!
      const upperFloors = Math.max(2, ap.floors - 1);
      const upperH = upperFloors * FLOOR_H;
      const upperMat = ap.mat === sideMatWarm ? sideMatWarm : (upperMatsByFloors[upperFloors] || ap.mat);
      const upperMesh = new THREE.Mesh(
        new THREE.BoxGeometry(ap.dx, upperH, ap.dz),
        [upperMat, upperMat, roofDarkMat, roofDarkMat, upperMat, upperMat]
      );
      upperMesh.position.set(0, FLOOR_H + upperH * 0.5, 0);
      aGrp.add(upperMesh);

      const awnMat = awningMats[ap.awn % awningMats.length];
      const isEastWest = ap.shop === 'east' || ap.shop === 'west';
      const sf = buildGroundFloorStorefront(
        isEastWest ? ap.dz : ap.dx,
        isEastWest ? ap.dx : ap.dz,
        awnMat,
        ap.shopGlow,
        idx
      );
      if (ap.shop === 'east') sf.rotation.y = Math.PI / 2;
      else if (ap.shop === 'west') sf.rotation.y = -Math.PI / 2;
      else if (ap.shop === 'north') sf.rotation.y = Math.PI;
      aGrp.add(sf);
    } else {
      const sideMat = ap.mat;
      const bMesh = new THREE.Mesh(
        new THREE.BoxGeometry(ap.dx, h, ap.dz),
        [sideMat, sideMat, roofDarkMat, roofDarkMat, sideMat, sideMat]
      );
      bMesh.position.set(0, h / 2, 0);
      aGrp.add(bMesh);
    }

    for (let f = 1; f <= ap.floors; f++) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(ap.dx + 0.22, 0.13, ap.dz + 0.22), outerLedgeMat);
      ledge.position.set(0, f * FLOOR_H, 0);
      aGrp.add(ledge);
    }

    const pent = new THREE.Mesh(new THREE.BoxGeometry(ap.dx * 0.40, 0.78, ap.dz * 0.40), roofDarkMat);
    pent.position.set(-ap.dx * 0.12, h + 0.39, ap.dz * 0.08);
    aGrp.add(pent);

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

  // === 360° YOL-TEMİZ UZAK IŞIKLI METROPOL GÖKDELEN KUŞAĞI + UFUK PERSPEKTİFİ ===
  // Kesin yol koridoru kontrolü: HİÇBİR gökdelen veya uzak bina 8 caddenin tek bir milimetresine bile konulmaz!
  const ROAD_X_CORRIDORS = [[-31.4, -24.6], [-11.8, -4.2], [7.0, 14.0], [26.0, 33.0]];
  const ROAD_Z_CORRIDORS = [[-32.0, -25.0], [-12.4, -5.4], [5.4, 12.8], [26.0, 33.0]];
  function overlapsAnyRoad(x, z, w, d) {
    const x0 = x - w * 0.5;
    const x1 = x + w * 0.5;
    const z0 = z - d * 0.5;
    const z1 = z + d * 0.5;
    for (const [rx0, rx1] of ROAD_X_CORRIDORS) {
      if (x1 > rx0 && x0 < rx1) return true;
    }
    for (const [rz0, rz1] of ROAD_Z_CORRIDORS) {
      if (z1 > rz0 && z0 < rz1) return true;
    }
    return false;
  }

  const skylineRingMats = [sideMat5F, sideMat4F, sideMatWarm];
  // 1) Ana bulvarların (Batı/Doğu/Kuzey/Güney) İKİ YANINDA uzak ufka doğru küçülen ışıklı apartman dizileri (yolun ORTASI %100 AÇIK!)
  [
    // Batı Bulvarı (x = -8) sağ ve sol kenarı (z = ±56, ±70, ±86 -> ufka kadar derin gece bulvar perspektifi!)
    [-16.4, -56, 6.4, 20, 7.0, sideMat4F], [0.4, -56, 6.8, 22, 7.0, sideMat5F],
    [-17.2, -70, 7.4, 26, 7.8, sideMatWarm], [0.8, -70, 7.2, 28, 7.6, sideMat4F],
    [-18.0, -86, 8.2, 32, 8.4, sideMat5F], [1.0, -86, 8.0, 30, 8.4, sideMatWarm],
    [-16.4,  56, 6.4, 21, 7.0, sideMat5F], [0.4,  56, 6.8, 23, 7.0, sideMatWarm],
    [-17.2,  70, 7.4, 27, 7.8, sideMat4F], [0.8,  70, 7.2, 29, 7.6, sideMat5F],
    [-18.0,  86, 8.2, 33, 8.4, sideMatWarm], [1.0,  86, 8.0, 31, 8.4, sideMat4F],
    // Doğu Bulvarı (x = +10.5) & Güney/Kuzey caddelerinin iki yanında uzak ışıklı bloklar
    [18.8, -56, 6.8, 22, 7.2, sideMatWarm], [18.8,  56, 6.8, 24, 7.2, sideMat4F],
    [19.2, -74, 7.6, 28, 8.0, sideMat5F],   [19.2,  74, 7.6, 29, 8.0, sideMatWarm],
    [-54, -18.6, 7.6, 24, 7.0, sideMat5F],  [-54, 19.0, 7.6, 25, 7.0, sideMat4F],
    [-72, -19.2, 8.4, 30, 7.8, sideMatWarm],[-72, 19.4, 8.4, 31, 7.8, sideMat5F],
    [54, -18.6, 7.6, 23, 7.0, sideMat4F],   [54, 19.0, 7.6, 24, 7.0, sideMatWarm],
    [72, -19.2, 8.4, 29, 7.8, sideMat5F],   [72, 19.4, 8.4, 28, 7.8, sideMat4F]
  ].forEach(([tx, tz, tw, th, td, tm], ti) => {
    if (overlapsAnyRoad(tx, tz, tw, td)) return;
    const tk = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), [tm, tm, roofDarkMat, roofDarkMat, tm, tm]);
    tk.position.set(tx, STREET_Y + th * 0.5, tz);
    group.add(tk);
    if (ti % 3 === 0) {
      const bl = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 6),
        new THREE.MeshBasicMaterial({ color: '#FF4B5C', transparent: true, opacity: 0.9 })
      );
      bl.position.set(tx, STREET_Y + th + 1.4, tz);
      bl.userData.phase = ti * 1.3;
      group.add(bl);
      beacons.push(bl);
    }
  });

  // 2) 360° dış metropol gökdelen halkası (yalnızca yol koridorlarının DIŞINDAKİ ada bloklarına!)
  for (let si = 0; si < 36; si++) {
    const ang = (si / 36) * Math.PI * 2 + 0.05;
    const sr = 66 + (si % 4) * 12;
    const sx = Math.cos(ang) * sr;
    const sz = Math.sin(ang) * sr;
    const sw = 9.0 + (si % 3) * 2.4;
    const sd = 8.6 + ((si + 1) % 3) * 2.2;
    if (overlapsAnyRoad(sx, sz, sw, sd)) continue;
    const sh = 22 + (si % 5) * 6.5;
    const sm = skylineRingMats[si % skylineRingMats.length];
    const sk = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), [sm, sm, roofDarkMat, roofDarkMat, sm, sm]);
    sk.position.set(sx, STREET_Y + sh * 0.5, sz);
    group.add(sk);
    if (si % 3 === 0) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.10, 3.6, 6), concreteTrimMat);
      ant.position.set(sx, STREET_Y + sh + 1.8, sz);
      group.add(ant);
      const bl = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 6),
        new THREE.MeshBasicMaterial({ color: '#FF4B5C', transparent: true, opacity: 0.9 })
      );
      bl.position.set(sx, STREET_Y + sh + 3.65, sz);
      bl.userData.phase = si * 1.1;
      group.add(bl);
      beacons.push(bl);
    }
  }

  // 3) En uzak şehir ufuk silüeti (r = 128..140m — caddelerin en sonunda atmosferik gece perspektifinde
  //    parlayan uzak metropol silueti; hiçbir yolun üstünde bina YOK, gri boşluk YOK!)
  const farVistaMat = applyReelsHorizonFade(createPhysicalMat('#1A2236', 0.85, 0.08));
  const farWinGlow = new THREE.MeshBasicMaterial({ color: '#C8A878', transparent: true, opacity: 0.42 });
  for (let vi = 0; vi < 28; vi++) {
    const vang = (vi / 28) * Math.PI * 2;
    const vr = 126 + (vi % 3) * 6;
    const vx = Math.cos(vang) * vr;
    const vz = Math.sin(vang) * vr;
    const vw = 12 + (vi % 4) * 3.5;
    const vh = 28 + (vi % 5) * 9.5;
    const vt = new THREE.Mesh(new THREE.BoxGeometry(vw, vh, 10), farVistaMat);
    vt.position.set(vx, STREET_Y + vh * 0.5, vz);
    vt.rotation.y = -vang + Math.PI / 2;
    group.add(vt);
    // Uzak gökdelen tepe şerit ışığı (gece ufuk derinliği hissi!)
    const strip = new THREE.Mesh(new THREE.BoxGeometry(vw * 0.72, 0.42, 10.2), farWinGlow);
    strip.position.set(vx, STREET_Y + vh - 1.6, vz);
    strip.rotation.y = -vang + Math.PI / 2;
    group.add(strip);
  }

  // --- 7. KENDİ APARTMANIMIZIN ALT 2 KATI + GERÇEKÇİ BALKONLU DIŞ CEPHE ---
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.14, ROOM_D + 0.30), floorMat);
  floor.position.set(0, -0.07, zCenter);
  group.add(floor);

  const slabEdge = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.46, 0.18, ROOM_D + 0.46), concreteTrimMat);
  slabEdge.position.set(0, -0.22, zCenter);
  group.add(slabEdge);

  const lowerWinLitMat = new THREE.MeshBasicMaterial({ color: '#FFDCA0' });
  const lowerWinDimMat = new THREE.MeshBasicMaterial({ color: '#1B2438' });

  // Gerçekçi mimari balkon üretici (alt katlar + kendi 3. kat balkonumuz aynı dilde!)
  function buildArchitecturalBalcony(yFloor, depth = 1.22, len = 2.40, zPos = 0.25, isMain = false) {
    const bGrp = new THREE.Group();
    bGrp.position.set(-halfW, yFloor, zPos);

    // Betonarme döşeme + fayans üst yüzey
    const slab = new THREE.Mesh(new THREE.BoxGeometry(depth, 0.16, len), concreteTrimMat);
    slab.position.set(-depth * 0.5, -0.08, 0);
    bGrp.add(slab);
    if (isMain) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(depth - 0.06, 0.014, len - 0.08), balconyTileMat);
      tile.position.set(-depth * 0.5, 0.007, 0);
      bGrp.add(tile);
    }

    // Alt parapet bordürü (12cm)
    const curbFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, len), concreteTrimMat);
    curbFront.position.set(-depth + 0.04, 0.06, 0);
    bGrp.add(curbFront);
    [-len / 2 + 0.04, len / 2 - 0.04].forEach((cz) => {
      const curbSide = new THREE.Mesh(new THREE.BoxGeometry(depth, 0.12, 0.08), concreteTrimMat);
      curbSide.position.set(-depth * 0.5, 0.06, cz);
      bGrp.add(curbSide);
    });

    // Sağlam demir korkuluk sistemi (y = 0.96m üst tutamak + füme temperli cam + dikey parmaklıklar!)
    const railH = 0.96;
    const xRail = -depth + 0.06;
    const topFront = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.042, len - 0.04), balconyMetal);
    topFront.position.set(xRail, railH, 0);
    bGrp.add(topFront);

    [-len / 2 + 0.06, len / 2 - 0.06].forEach((rz) => {
      const topSide = new THREE.Mesh(new THREE.BoxGeometry(depth - 0.06, 0.042, 0.055), balconyMetal);
      topSide.position.set(-depth * 0.5, railH, rz);
      bGrp.add(topSide);
      const cornerPost = new THREE.Mesh(new THREE.BoxGeometry(0.055, railH, 0.055), balconyMetal);
      cornerPost.position.set(xRail, railH * 0.5, rz);
      bGrp.add(cornerPost);
      const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(depth - 0.14, railH - 0.18), smokedGlassMat);
      sideGlass.position.set(-depth * 0.5, railH * 0.5 + 0.04, rz);
      bGrp.add(sideGlass);
    });

    // Ön füme cam panel + 11 ince dikey demir korkuluk çubuğu
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.16, railH - 0.18), smokedGlassMat);
    frontGlass.rotation.y = Math.PI / 2;
    frontGlass.position.set(xRail + 0.01, railH * 0.5 + 0.04, 0);
    bGrp.add(frontGlass);

    for (let i = 0; i <= 10; i++) {
      const bz = -len / 2 + 0.14 + (i / 10) * (len - 0.28);
      const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, railH - 0.10, 6), balconyMetal);
      spindle.position.set(xRail - 0.01, railH * 0.5 + 0.04, bz);
      bGrp.add(spindle);
    }

    // Kendi 3. kat balkonumuzun sıcak detayları: dış aplik, saksılar & küçük balkon taburesi!
    if (isMain) {
      const wallSconce = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 10, 8),
        createPhysicalMat('#FFE0A6', 0.4, 0.0, { emissive: new THREE.Color('#E89A46'), emissiveIntensity: 0.9 })
      );
      wallSconce.position.set(-0.18, 1.92, -0.96);
      bGrp.add(wallSconce);

      // Balkon köşe çiçek saksıları
      [[-0.78, -0.92], [-0.78, 0.92]].forEach(([px, pz]) => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.10, 0.24, 10), createPhysicalMat('#9C543E', 0.76));
        pot.position.set(px, 0.12, pz);
        bGrp.add(pot);
        const plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), hedgeMat);
        plant.position.set(px, 0.30, pz);
        bGrp.add(plant);
      });

      // Balkon güney köşesinde ufak yuvarlak bistro sehpası
      const bTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 14), woodFurnitureMat);
      bTableTop.position.set(-0.56, 0.62, 0.82);
      bGrp.add(bTableTop);
      const bTableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.60, 8), balconyMetal);
      bTableLeg.position.set(-0.56, 0.30, 0.82);
      bGrp.add(bTableLeg);
    }

    return bGrp;
  }

  // Kendi 3. kat yürünebilir balkonumuz (y = 0.0 zeminle tam aynı hizada!)
  const mainBalcony = buildArchitecturalBalcony(0.0, 1.22, 2.40, 0.25, true);
  group.add(mainBalcony);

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
    const lowWin = new THREE.Mesh(new THREE.PlaneGeometry(1.70, 1.85), wMat);
    lowWin.rotation.y = -Math.PI / 2;
    lowWin.position.set(-halfW - 0.165, flCenterY - 0.10, 0.25);
    group.add(lowWin);

    if (flIdx === 0) {
      group.add(buildArchitecturalBalcony(flTop - 2.40, 1.05, 2.25, 0.25, false));
      const sWin = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.24), lowerWinLitMat);
      sWin.position.set(0, flCenterY + 0.12, zMax + 0.165);
      group.add(sWin);
    } else {
      const lobbyDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 2.05), lowerWinLitMat);
      lobbyDoor.position.set(0, STREET_Y + 1.18, zMax + 0.165);
      group.add(lobbyDoor);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.10, 0.75), concreteTrimMat);
      awning.position.set(0, STREET_Y + 2.28, zMax + 0.48);
      group.add(awning);
    }
  });

  // Köşe kolonları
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

  // --- 8. 1+0 STÜDYO ZEMİN BÖLÜMLERİ (SALON HALISI, MUTFAK FAYANSI, BANYO SERAMİĞİ) ---
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.90, 0.018, 2.55),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: rugTex })
  );
  rug.position.set(-0.35, 0.009, 0.05);
  group.add(rug);

  const kitchenFloor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.012, 1.55), tileKitchenMat);
  kitchenFloor.position.set(1.90, 0.006, -1.36);
  group.add(kitchenFloor);

  const bathFloor = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.014, 2.02), tileBathMat);
  bathFloor.position.set(2.02, 0.007, 1.62);
  group.add(bathFloor);

  // --- 9. KUZEY DUVARI (Z = -2.15) — OTURMA ALANI & AÇIK MİNİ MUTFAK! ---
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

  // Koltuk arkası tablo
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.03), woodFurnitureMat);
  frame.position.set(-0.45, 1.72, zMin + 0.02);
  northWall.add(frame);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.52), createPhysicalMat('#212744', 0.8));
  poster.position.set(-0.45, 1.72, zMin + 0.038);
  northWall.add(poster);
  const posterMoon = new THREE.Mesh(new THREE.CircleGeometry(0.10, 18), createPhysicalMat('#E5C399', 0.72));
  posterMoon.position.set(-0.28, 1.82, zMin + 0.042);
  northWall.add(posterMoon);

  // === 1+0 AÇIK MİNİ MUTFAK (Kuzey-Doğu köşesi: x ∈ [+1.05, +2.76], z = -2.15..-1.50) ===
  const kitchenGrp = new THREE.Group();
  // Alt mutfak dolabı & tezgâh
  const kBaseCab = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.84, 0.58), cabinetDarkMat);
  kBaseCab.position.set(1.60, 0.42, zMin + 0.30);
  kitchenGrp.add(kBaseCab);
  const kCounter = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.045, 0.62), counterMat);
  kCounter.position.set(1.60, 0.86, zMin + 0.31);
  kitchenGrp.add(kCounter);

  // Tezgâh arası seramik fayans panel + sıcak alt dolap LED ışığı
  const kSplash = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.02), tileBathMat);
  kSplash.position.set(1.60, 1.16, zMin + 0.02);
  kitchenGrp.add(kSplash);
  const kLed = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.016, 0.025), new THREE.MeshBasicMaterial({ color: '#FFE5B4' }));
  kLed.position.set(1.60, 1.43, zMin + 0.12);
  kitchenGrp.add(kLed);

  // Paslanmaz çelik eviye + kıvrımlı musluk
  const kSink = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.36), chromeMat);
  kSink.position.set(1.30, 0.884, zMin + 0.32);
  kitchenGrp.add(kSink);
  const kFaucetPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 8), chromeMat);
  kFaucetPole.position.set(1.30, 0.99, zMin + 0.14);
  kitchenGrp.add(kFaucetPole);
  const kFaucetSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.12, 8), chromeMat);
  kFaucetSpout.rotation.x = Math.PI / 2;
  kFaucetSpout.position.set(1.30, 1.09, zMin + 0.20);
  kitchenGrp.add(kFaucetSpout);

  // 2'li cam indüksiyon ocak + bakır tencere
  const kStove = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.014, 0.38), createPhysicalMat('#14161D', 0.18, 0.4));
  kStove.position.set(1.88, 0.888, zMin + 0.32);
  kitchenGrp.add(kStove);
  const kPot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.09, 14), createPhysicalMat('#B86D48', 0.35, 0.65));
  kPot.position.set(1.84, 0.94, zMin + 0.28);
  kitchenGrp.add(kPot);

  // Üst mutfak dolabı & davlumbaz
  const kUpperCab = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.32), woodFurnitureMat);
  kUpperCab.position.set(1.32, 1.72, zMin + 0.17);
  kitchenGrp.add(kUpperCab);
  const kHood = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.38), fridgeMat);
  kHood.position.set(1.88, 1.56, zMin + 0.20);
  kitchenGrp.add(kHood);
  const kHoodFlue = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.90, 0.18), fridgeMat);
  kHoodFlue.position.set(1.88, 2.12, zMin + 0.16);
  kitchenGrp.add(kHoodFlue);

  // Uzun gümüş buzdolabı (köşede: x = +2.48, z = zMin + 0.34)
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.84, 0.60), fridgeMat);
  fridge.position.set(2.48, 0.92, zMin + 0.32);
  kitchenGrp.add(fridge);
  const fridgeSeam = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.015, 0.02), balconyMetal);
  fridgeSeam.position.set(2.48, 1.24, zMin + 0.62);
  kitchenGrp.add(fridgeSeam);
  const fridgeHandleA = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.32, 0.028), chromeMat);
  fridgeHandleA.position.set(2.24, 1.46, zMin + 0.635);
  kitchenGrp.add(fridgeHandleA);
  const fridgeHandleB = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.32, 0.028), chromeMat);
  fridgeHandleB.position.set(2.24, 1.02, zMin + 0.635);
  kitchenGrp.add(fridgeHandleB);

  northWall.add(kitchenGrp);
  group.add(northWall);

  // --- 10. BATI DUVARI (X = -2.80) — SÜRGÜLÜ CAM BALKON KAPISI (ARA VERİNCE KAYARAK AÇILIR!) ---
  const westWall = new THREE.Group();
  const doorZCenter = 0.25;
  const doorOpenW = 1.80; // z ∈ [-0.65, +1.15] tam yerden 2.15m yüksekliğe kadar cam açıklık!
  const doorH = 2.15;
  const xMidW = -halfW - 0.07;

  const wUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H - doorH, ROOM_D), wallMat);
  wUpper.position.set(xMidW, doorH + (ROOM_H - doorH) * 0.5, zCenter);
  westWall.add(wUpper);
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, (doorZCenter - doorOpenW / 2) - zMin), wallMat);
  wBack.position.set(xMidW, doorH * 0.5, (zMin + (doorZCenter - doorOpenW / 2)) * 0.5);
  westWall.add(wBack);
  const wFront = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, zMax - (doorZCenter + doorOpenW / 2)), wallMat);
  wFront.position.set(xMidW, doorH * 0.5, ((doorZCenter + doorOpenW / 2) + zMax) * 0.5);
  westWall.add(wFront);

  const wExtU = new THREE.Mesh(new THREE.BoxGeometry(0.02, ROOM_H - doorH, ROOM_D), exteriorMat);
  wExtU.position.set(xMidW - 0.075, doorH + (ROOM_H - doorH) * 0.5, zCenter);
  westWall.add(wExtU);

  // Balkon kapısı alüminyum kasası
  const bDoorTopTrack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, doorOpenW + 0.06), balconyMetal);
  bDoorTopTrack.position.set(xMidW, doorH - 0.02, doorZCenter);
  westWall.add(bDoorTopTrack);
  const bDoorThreshold = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, doorOpenW + 0.04), balconyMetal);
  bDoorThreshold.position.set(xMidW, 0.012, doorZCenter);
  westWall.add(bDoorThreshold);

  // Sabit Güney cam kanat (z ∈ [+0.25, +1.15])
  const fixedGlassFrame = new THREE.Group();
  fixedGlassFrame.position.set(xMidW - 0.02, doorH * 0.5, doorZCenter + doorOpenW * 0.25);
  const fgGlass = new THREE.Mesh(new THREE.PlaneGeometry(doorOpenW * 0.5 - 0.06, doorH - 0.08), glassMat);
  fgGlass.rotation.y = Math.PI / 2;
  fixedGlassFrame.add(fgGlass);
  const fgBorder = new THREE.Mesh(new THREE.BoxGeometry(0.03, doorH - 0.04, 0.04), balconyMetal);
  fgBorder.position.set(0, 0, -doorOpenW * 0.25 + 0.02);
  fixedGlassFrame.add(fgBorder);
  westWall.add(fixedGlassFrame);

  // HAREKETLİ SÜRGÜLÜ KUZEY CAM KAPI KANADI (kapalı: z = -0.20 -> açık: z = +0.62!)
  const slidingDoorPanel = new THREE.Group();
  const doorClosedZ = doorZCenter - doorOpenW * 0.25; // -0.20
  const doorOpenZ = doorZCenter + doorOpenW * 0.22;   // +0.646
  slidingDoorPanel.position.set(xMidW + 0.03, doorH * 0.5, doorClosedZ);

  const sdGlass = new THREE.Mesh(new THREE.PlaneGeometry(doorOpenW * 0.5 - 0.06, doorH - 0.08), glassMat);
  sdGlass.rotation.y = Math.PI / 2;
  slidingDoorPanel.add(sdGlass);
  [-doorOpenW * 0.25 + 0.02, doorOpenW * 0.25 - 0.02].forEach((sz) => {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.035, doorH - 0.04, 0.045), balconyMetal);
    stile.position.set(0, 0, sz);
    slidingDoorPanel.add(stile);
  });
  const sdHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.022), chromeMat);
  sdHandle.position.set(0.01, -0.05, -doorOpenW * 0.25 + 0.08);
  slidingDoorPanel.add(sdHandle);
  westWall.add(slidingDoorPanel);

  // Perde çubuğu & iki yan perde
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, doorOpenW + 0.52, 8), trimMat);
  rod.rotation.x = Math.PI / 2;
  rod.position.set(-halfW + 0.09, doorH + 0.18, doorZCenter);
  westWall.add(rod);
  [-doorOpenW * 0.5 - 0.12, doorOpenW * 0.5 + 0.12].forEach((dz) => {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 2.28, 10), curtainMat);
    drape.scale.set(0.55, 1.0, 1.25);
    drape.position.set(-halfW + 0.09, 1.15, doorZCenter + dz);
    westWall.add(drape);
  });
  group.add(westWall);

  // --- 11. DOĞU DUVARI (X = +2.80) — DAİRE GİRİŞ KAPISI & TAM DONANIMLI BANYO / WC! ---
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

  // Daire dış giriş kapısı (Mutfak ile banyo arasındaki koridorda: z = -0.10)
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.04, 0.92), woodFurnitureMat);
  doorPanel.position.set(halfW - 0.01, 1.02, -0.10);
  eastWall.add(doorPanel);
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 1.04), trimMat);
  doorFrameTop.position.set(halfW - 0.01, 2.07, -0.10);
  eastWall.add(doorFrameTop);
  const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  doorHandle.position.set(halfW - 0.05, 0.98, 0.24);
  eastWall.add(doorHandle);

  // === 1+0 STÜDYO BANYO & TUVALET (Güney-Doğu: x ∈ [+1.26, +2.78], z ∈ [+0.62, +2.64]) ===
  const bathGrp = new THREE.Group();
  // Bölme duvarları (yarım-yüksek + üst şerit açıklık ile içerisi her açıdan net incelenebilir!)
  const bathWallN = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.10, 0.08), bathWallMat);
  bathWallN.position.set(2.02, 1.05, 0.62);
  bathGrp.add(bathWallN);
  const bathWallWBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.10, 1.15), bathWallMat);
  bathWallWBack.position.set(1.26, 1.05, 2.06);
  bathGrp.add(bathWallWBack);
  // Banyo giriş kapısı çerçevesi (z ∈ [+0.68, +1.48] açık giriş)
  const bathHeader = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.30, 0.84), bathWallMat);
  bathHeader.position.set(1.26, 1.95, 1.06);
  bathGrp.add(bathHeader);

  // Modern seramik klozet (x = 2.48, z = 0.98, Batı'ya dönük)
  const wcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.36, 14), ceramicWhiteMat);
  wcBase.position.set(2.44, 0.18, 0.98);
  bathGrp.add(wcBase);
  const wcSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.05, 16), ceramicWhiteMat);
  wcSeat.scale.set(1.18, 1.0, 0.95);
  wcSeat.position.set(2.40, 0.38, 0.98);
  bathGrp.add(wcSeat);
  const wcTank = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.36), ceramicWhiteMat);
  wcTank.position.set(2.64, 0.56, 0.98);
  bathGrp.add(wcTank);
  const wcFlush = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.015, 10), chromeMat);
  wcFlush.position.set(2.64, 0.785, 0.98);
  bathGrp.add(wcFlush);

  // Banyo lavabo dolabı, seramik lavabo, krom batarya ve ışıklı ayna (z = 1.62)
  const vanity = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.74, 0.62), woodFurnitureMat);
  vanity.position.set(2.55, 0.37, 1.62);
  bathGrp.add(vanity);
  const basin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.56), ceramicWhiteMat);
  basin.position.set(2.53, 0.78, 1.62);
  bathGrp.add(basin);
  const bathTap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 8), chromeMat);
  bathTap.position.set(2.66, 0.87, 1.62);
  bathGrp.add(bathTap);
  const mirrorGlow = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.64, 0.52), new THREE.MeshBasicMaterial({ color: '#DDEEFF' }));
  mirrorGlow.position.set(2.76, 1.40, 1.62);
  bathGrp.add(mirrorGlow);
  const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.60), createPhysicalMat('#B6CBE0', 0.12, 0.85));
  mirrorFace.rotation.y = -Math.PI / 2;
  mirrorFace.position.set(2.75, 1.40, 1.62);
  bathGrp.add(mirrorFace);

  // Köşe cam duşakabin (x ∈ [+1.85, +2.76], z ∈ [+2.02, +2.62])
  const showerTray = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.58), ceramicWhiteMat);
  showerTray.position.set(2.30, 0.03, 2.32);
  bathGrp.add(showerTray);
  const showerGlassN = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.92), showerGlassMat);
  showerGlassN.position.set(2.30, 1.02, 2.03);
  bathGrp.add(showerGlassN);
  const showerGlassW = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.92), showerGlassMat);
  showerGlassW.rotation.y = -Math.PI / 2;
  showerGlassW.position.set(1.86, 1.02, 2.32);
  bathGrp.add(showerGlassW);
  const showerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 8), chromeMat);
  showerPipe.position.set(2.72, 1.42, 2.32);
  bathGrp.add(showerPipe);
  const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.025, 12), chromeMat);
  showerHead.position.set(2.58, 1.96, 2.32);
  bathGrp.add(showerHead);

  eastWall.add(bathGrp);
  group.add(eastWall);

  // --- 12. GÜNEY DUVARI (Z = +2.65) — KOLTUĞUN KARŞISINDA TV ÜNİTESİ & GENİŞ TV ---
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

  const tvConsole = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.46, 0.42), woodFurnitureMat);
  tvConsole.position.set(-0.35, 0.25, zMax - 0.24);
  southWall.add(tvConsole);
  [-0.95, -0.35, 0.25].forEach((tx) => {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.02), brassMat);
    pull.position.set(tx, 0.32, zMax - 0.46);
    southWall.add(pull);
  });
  const soundbar = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.065, 0.11), createPhysicalMat('#1A1C24', 0.32, 0.5));
  soundbar.position.set(-0.35, 0.515, zMax - 0.24);
  southWall.add(soundbar);
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.84, 0.048), createPhysicalMat('#111218', 0.24, 0.48));
  tvFrame.position.set(-0.35, 1.18, zMax - 0.045);
  southWall.add(tvFrame);
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.76), createPhysicalMat('#1A1D28', 0.16, 0.35));
  tvScreen.rotation.y = Math.PI;
  tvScreen.position.set(-0.35, 1.18, zMax - 0.072);
  southWall.add(tvScreen);
  const tvLed = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), new THREE.MeshBasicMaterial({ color: '#FF3B48' }));
  tvLed.position.set(-0.98, 0.78, zMax - 0.075);
  southWall.add(tvLed);

  const tvPot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 12), createPhysicalMat('#5B5368', 0.72));
  tvPot.position.set(-1.78, 0.16, zMax - 0.36);
  southWall.add(tvPot);
  const tvLeafMat = createPhysicalMat('#365B46', 0.76);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.45, 6), tvLeafMat);
    stem.position.set(-1.78 + Math.cos(a) * 0.04, 0.46, zMax - 0.36 + Math.sin(a) * 0.04);
    stem.rotation.z = -Math.cos(a) * 0.25;
    southWall.add(stem);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), tvLeafMat);
    lf.scale.set(0.9, 1.25, 0.4);
    lf.position.set(-1.78 + Math.cos(a) * 0.11, 0.68 + (i % 2) * 0.12, zMax - 0.36 + Math.sin(a) * 0.11);
    southWall.add(lf);
  }
  group.add(southWall);

  // --- 13. ÇATI TERASI & PARAPET ---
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

  // --- 14. SALON KOLTUĞU, ORTA SEHPA (TELEFON BIRAKMA ALANLI) & LAMBADER ---
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.32, 0.82), sofaMat);
  sofaBase.position.set(-0.45, 0.18, -1.52);
  group.add(sofaBase);
  [-0.94, 0.04].forEach((cx) => {
    const seatCush = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.76), sofaMat);
    seatCush.position.set(cx, 0.40, -1.49);
    group.add(seatCush);
  });
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 0.22), sofaMat);
  sofaBack.position.set(-0.45, 0.74, -1.87);
  sofaBack.rotation.x = -0.10;
  group.add(sofaBack);
  [-1.46, 0.56].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.40, 0.82), sofaMat);
    arm.position.set(ax, 0.50, -1.51);
    group.add(arm);
  });
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.50), blanketMat);
  blanket.position.set(0.56, 0.46, -1.42);
  group.add(blanket);
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), cushionMat);
  pillow.scale.set(1.15, 0.95, 0.44);
  pillow.position.set(-1.05, 0.62, -1.64);
  pillow.rotation.z = 0.22;
  group.add(pillow);

  // Orta sehpa
  const coffeeTableGrp = new THREE.Group();
  coffeeTableGrp.position.set(-0.30, 0, -0.18);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.055, 0.62), woodFurnitureMat);
  tableTop.position.set(0, 0.455, 0);
  coffeeTableGrp.add(tableTop);
  const tableShelf = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.032, 0.46), woodFurnitureMat);
  tableShelf.position.set(0, 0.19, 0);
  coffeeTableGrp.add(tableShelf);
  [[-0.54, -0.22], [0.54, -0.22], [-0.54, 0.22], [0.54, 0.22]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.44, 8), woodFurnitureMat);
    leg.position.set(x, 0.22, z);
    coffeeTableGrp.add(leg);
  });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.095, 12), createPhysicalMat('#D8C8B8', 0.45));
  mug.position.set(-0.30, 0.53, -0.04);
  coffeeTableGrp.add(mug);
  const tableBook = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.22), createPhysicalMat('#46586B', 0.72));
  tableBook.position.set(0.28, 0.495, 0.04);
  tableBook.rotation.y = 0.22;
  coffeeTableGrp.add(tableBook);
  const remote = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.016, 0.16), createPhysicalMat('#1B1D24', 0.4));
  remote.position.set(-0.04, 0.49, 0.10);
  remote.rotation.y = -0.35;
  coffeeTableGrp.add(remote);

  // Ara verildiğinde orta sehpaya bırakılan telefon
  const restingPhone = new THREE.Group();
  restingPhone.position.set(0.14, 0.489, -0.18);
  restingPhone.rotation.y = 0.30;
  restingPhone.add(new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.012, 0.175), createPhysicalMat('#1A1A20', 0.24, 0.52)));
  const restPhoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.162), createPhysicalMat('#111622', 0.18, 0.35));
  restPhoneScreen.rotation.x = -Math.PI / 2;
  restPhoneScreen.position.set(0, 0.0068, 0);
  restingPhone.add(restPhoneScreen);
  restingPhone.visible = false;
  coffeeTableGrp.add(restingPhone);
  group.add(coffeeTableGrp);

  // Köşe lambaderi (koltuk sol arkasında)
  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.62, 8), trimMat);
  lampStand.position.set(-2.12, 0.81, -1.62);
  group.add(lampStand);
  const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.03, 14), trimMat);
  lampFoot.position.set(-2.12, 0.015, -1.62);
  group.add(lampFoot);
  const floorShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.22, 0.30, 16),
    createPhysicalMat('#E5C399', 0.82, 0.0, { emissive: new THREE.Color('#C98648'), emissiveIntensity: 0.52 })
  );
  floorShade.position.set(-2.12, 1.64, -1.62);
  group.add(floorShade);

  // Dopamin uyarı kıvılcımları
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
  const _walkPt = new THREE.Vector3();
  const _walkTan = new THREE.Vector3();
  const _carPt = new THREE.Vector3();
  const _carTan = new THREE.Vector3();
  const _phoneLightCol = new THREE.Color('#968CFF');
  const _moonLightCol = new THREE.Color('#8CC6E8');
  const _tmpLightCol = new THREE.Color();

  // === GERÇEKÇİ SÜRGÜLÜ BALKON KAPISI SES EFEKTİ (Web Audio API — 0 harici dosya!) ===
  let doorAudioCtx = null;
  let doorNoiseBuffer = null;

  function ensureDoorAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!doorAudioCtx) {
      doorAudioCtx = new AudioCtx();
    }
    if (doorAudioCtx.state === 'suspended') {
      doorAudioCtx.resume().catch(() => {});
    }
    if (!doorNoiseBuffer && doorAudioCtx) {
      const len = Math.floor(doorAudioCtx.sampleRate * 1.1);
      doorNoiseBuffer = doorAudioCtx.createBuffer(1, len, doorAudioCtx.sampleRate);
      const data = doorNoiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return doorAudioCtx;
  }

  function playSlidingDoorSfx(isOpening = true) {
    const ctx = ensureDoorAudio();
    if (!ctx || !doorNoiseBuffer) return;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = 0.34;
    master.connect(ctx.destination);

    // 1. Metal kapı kolu / kilit tıkırtısı (açarken başta, kapatırken sonda!)
    const playLatchClick = (atTime, freqStart, freqEnd) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqStart, atTime);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, atTime + 0.045);
      g.gain.setValueAtTime(0.0001, atTime);
      g.gain.linearRampToValueAtTime(0.32, atTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.055);
      osc.connect(g);
      g.connect(master);
      osc.start(atTime);
      osc.stop(atTime + 0.065);

      const clickNoise = ctx.createBufferSource();
      clickNoise.buffer = doorNoiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 2600;
      hp.Q.value = 2.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28, atTime);
      ng.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.028);
      clickNoise.connect(hp);
      hp.connect(ng);
      ng.connect(master);
      clickNoise.start(atTime, 0, 0.035);
    };

    // 2. Yumuşak kauçuk stoper / kasa kapanma tok sesi
    const playFrameThud = (atTime) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(128, atTime);
      osc.frequency.exponentialRampToValueAtTime(48, atTime + 0.095);
      g.gain.setValueAtTime(0.0001, atTime);
      g.gain.linearRampToValueAtTime(0.34, atTime + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.11);
      osc.connect(g);
      g.connect(master);
      osc.start(atTime);
      osc.stop(atTime + 0.12);
    };

    // 3. Alüminyum ray üzerinde kayan cam kapı tekerlek sürtünmesi (şşş-rrr)
    const glideStart = isOpening ? now + 0.07 : now + 0.02;
    const glideDur = isOpening ? 0.86 : 0.72;

    const trackSrc = ctx.createBufferSource();
    trackSrc.buffer = doorNoiseBuffer;
    const bpMain = ctx.createBiquadFilter();
    bpMain.type = 'bandpass';
    bpMain.frequency.setValueAtTime(isOpening ? 360 : 620, glideStart);
    bpMain.frequency.linearRampToValueAtTime(isOpening ? 680 : 340, glideStart + glideDur);
    bpMain.Q.value = 2.0;

    const gMain = ctx.createGain();
    gMain.gain.setValueAtTime(0.0001, glideStart);
    gMain.gain.linearRampToValueAtTime(0.30, glideStart + 0.10);
    gMain.gain.setValueAtTime(0.26, glideStart + glideDur - 0.14);
    gMain.gain.exponentialRampToValueAtTime(0.0001, glideStart + glideDur);
    trackSrc.connect(bpMain);
    bpMain.connect(gMain);
    gMain.connect(master);
    trackSrc.start(glideStart, 0, glideDur + 0.04);

    // Alt ray tekerlek uğultusu
    const rollSrc = ctx.createBufferSource();
    rollSrc.buffer = doorNoiseBuffer;
    const bpLow = ctx.createBiquadFilter();
    bpLow.type = 'bandpass';
    bpLow.frequency.setValueAtTime(145, glideStart);
    bpLow.Q.value = 3.2;
    const gLow = ctx.createGain();
    gLow.gain.setValueAtTime(0.0001, glideStart);
    gLow.gain.linearRampToValueAtTime(0.28, glideStart + 0.12);
    gLow.gain.exponentialRampToValueAtTime(0.0001, glideStart + glideDur);
    rollSrc.connect(bpLow);
    bpLow.connect(gLow);
    gLow.connect(master);
    rollSrc.start(glideStart, 0.12, glideDur + 0.04);

    if (isOpening) {
      playLatchClick(now, 1080, 520);
      playFrameThud(glideStart + glideDur - 0.02);
    } else {
      playFrameThud(glideStart + glideDur - 0.01);
      playLatchClick(glideStart + glideDur + 0.03, 760, 1180);
    }
  }

  // 2 Aşamalı Gerçekçi Rota:
  //  1) Koltuktan kalk -> orta sehpa etrafından SÜRGÜLÜ BALKON KAPISININ ÖNÜNE yürü
  //  2) Kapının önünde dur, ELİNLE KAPI KOLUNU TUTUP SÜRGÜLÜ CAMI AÇ (kapı sesi çalar!)
  //  3) Açılan kapıdan balkona çık ve demir korkuluklara yaslan!
  const walkToDoorCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0, -0.88), // Koltuk önünde ayağa kalkış
    new THREE.Vector3(-1.24, 0, -0.78), // Orta sehpa kuzey-batı köşesinden temiz geçiş
    new THREE.Vector3(-2.06, 0, -0.46), // Balkon kapısına yaklaşma
    new THREE.Vector3(-2.36, 0, -0.34)  // Kapalı sürgülü cam kapı kolunun tam önü!
  ]);
  const walkOutBalconyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.36, 0, -0.06), // Kapıyı eliyle kaydırıp açtıktan sonraki konum
    new THREE.Vector3(-2.90, 0, -0.10), // Açılan balkon eşiğinden dışarı çıkış
    new THREE.Vector3(-3.48, 0, 0.05)   // Balkon demir korkuluğu önünde duruş!
  ]);

  const sofaCameraPreset = {
    // 1+0 stüdyo daire içinde kalacak gerçekçi iç mekan kadrajı (zoom out ile dışarı çıkılamaz!)
    position: [2.05, 1.62, 2.02],
    target: [-0.22, 0.86, -0.52]
  };
  const breakCameraPreset = {
    // Balkonun AÇIK alanında, karakterin doğal göz hizasında & sağ omuz yanında (kafadan/korkuluktan/duvardan %0 çakışma!)
    // Balkon korkuluğu + karşı binalar + sokak lambaları + caddeler + gece ufku geniş ve doğal perspektifte!
    position: [-3.28, 1.56, 0.58],
    target: [-10.80, 0.96, -0.12]
  };

  // Koltuk -> açık sürgülü balkon kapısı -> açık balkon geniş POV boyunca duvardan %0 geçmeden akıcı takip eden eğri!
  const breakCamPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.05, 1.62, 2.02),
    new THREE.Vector3(0.24, 1.64, 0.88),
    new THREE.Vector3(-1.82, 1.60, 0.36),
    new THREE.Vector3(-3.28, 1.56, 0.58)
  ]);
  const breakLookPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.86, -0.52),
    new THREE.Vector3(-2.45, 1.12, -0.26),
    new THREE.Vector3(-5.80, 1.06, -0.12),
    new THREE.Vector3(-10.80, 0.96, -0.12)
  ]);
  const _camGoalPos = new THREE.Vector3();
  const _camGoalTgt = new THREE.Vector3();
  const _camStartPos = new THREE.Vector3();
  const _camStartTgt = new THREE.Vector3();

  const indoorZoomProfile = {
    fov: 38,
    minDistance: 0.72,
    maxDistance: 3.85,
    enablePan: false,
    minPolarAngle: 0.42,
    maxPolarAngle: Math.PI * 0.55,
    bounds: {
      minX: -2.42,
      maxX: 2.42,
      minY: 0.42,
      maxY: 2.34,
      minZ: -1.82,
      maxZ: 2.30
    }
  };

  const balconyZoomProfile = {
    // Kontrollü doğal geniş açı (50° -> binaları bükmeden geniş ve etkileyici şehir manzarası!)
    fov: 50,
    allowFirstPersonLook: true,
    minDistance: 0.85,
    maxDistance: 12.50,
    enablePan: false,
    minPolarAngle: 0.34,
    maxPolarAngle: Math.PI * 0.56,
    // Kamera daire/balkon içinde güvenle kalır (duvar/korkuluk içi geçme %0!), hedef noktası tüm şehir ufkuna bakabilir!
    bounds: {
      minX: -3.92,
      maxX: 2.42,
      minY: 0.50,
      maxY: 3.20,
      minZ: -1.65,
      maxZ: 2.25
    },
    targetBounds: {
      minX: -16.0,
      maxX: 2.42,
      minY: -2.50,
      maxY: 4.50,
      minZ: -8.0,
      maxZ: 8.0
    }
  };

  let targetBreak = false;
  let breakProgress = 0; // 0 = koltukta Reels, 1 = balkona çıkıp demir korkuluklara yaslanıyor!
  let prevBreakProgress = 0;
  let walkCyclePhase = 0;
  let currentHeading = -0.08;
  let camFollowActive = false;
  let camFollowGrace = 0;
  let camBlendElapsed = 0;
  let camBlendNeedsInit = false;
  let balconyLookEngaged = false;
  let smoothLookHeadYaw = 0;
  let smoothLookHeadPitch = 0;
  const _balconyAnchor = new THREE.Vector3();

  function smoothstep(x) {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  }

  function lerpAngle(a, b, alpha) {
    const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return a + diff * alpha;
  }

  return {
    group,
    cameraPreset: sofaCameraPreset,
    getCameraPreset() {
      return targetBreak ? breakCameraPreset : sofaCameraPreset;
    },
    getZoomProfile() {
      return targetBreak ? balconyZoomProfile : indoorZoomProfile;
    },
    setBreakMode(enabled) {
      targetBreak = Boolean(enabled);
      // Duraklama / balkona çıkış veya dönüşte güvenilir kamera durum yönetimi (eski açılardan sıçramadan geçer!)
      camFollowActive = true;
      camFollowGrace = 0.40;
      camBlendElapsed = 0;
      camBlendNeedsInit = true;
      if (!targetBreak) {
        balconyLookEngaged = false;
      }
      // Kullanıcı tıklama anında Web Audio bağlamını uyandır ki kapıya varınca ses anında çalsın!
      ensureDoorAudio();
    },
    isBreakActive() {
      return targetBreak;
    },
    getBreakProgress() {
      return breakProgress;
    },
    reset() {
      targetBreak = false;
      breakProgress = 0;
      prevBreakProgress = 0;
      walkCyclePhase = 0;
      currentHeading = -0.08;
      camFollowActive = false;
      camFollowGrace = 0;
      camBlendElapsed = 0;
      camBlendNeedsInit = false;
      balconyLookEngaged = false;
      smoothLookHeadYaw = 0;
      smoothLookHeadPitch = 0;
      restingPhone.visible = false;
      slidingDoorPanel.position.z = doorClosedZ;
    },
    lightConfig: {
      a: { color: '#FFB973', intensity: 1.15, distance: 6.2, decay: 1.55, pos: [-1.95, 1.55, -1.52] },
      b: { color: '#968CFF', intensity: 1.25, distance: 2.8, decay: 1.8, pos: [-0.02, 1.08, -0.82] }
    },
    update(ch, delta, t, _audioEnergy, opacity, _camera, sceneManager, cameraController) {
      // Tüm 4 daire duvarı ve tavan daima gerçekçi biçimde kapalı kalır!
      northWall.visible = true;
      southWall.visible = true;
      westWall.visible = true;
      eastWall.visible = true;
      ceilingGroup.visible = true;
      for (const uc of upperCornerCols) uc.mesh.visible = true;

      prevBreakProgress = breakProgress;
      if (targetBreak && breakProgress < 1) {
        breakProgress = Math.min(1, breakProgress + delta / 5.6);
      } else if (!targetBreak && breakProgress > 0) {
        breakProgress = Math.max(0, breakProgress - delta / 4.6);
      }

      // Kişi kapı kolunu tuttuğu TAM ANDA sürgülü balkon kapısı açılma / kapanma sesini çal!
      if (targetBreak && prevBreakProgress < 0.45 && breakProgress >= 0.45) {
        playSlidingDoorSfx(true);
      } else if (!targetBreak && prevBreakProgress > 0.63 && breakProgress <= 0.63) {
        playSlidingDoorSfx(false);
      }

      // Sürgülü cam kapı YALNIZCA kişi önüne gelip eliyle iterken (0.46..0.64) kayar!
      const doorOpenFactor = smoothstep((breakProgress - 0.46) / 0.18);
      slidingDoorPanel.position.z = THREE.MathUtils.lerp(doorClosedZ, doorOpenZ, doorOpenFactor);

      const p = ch.parts;
      const isFem = ch.gender === 'female';
      const calmBlend = smoothstep(breakProgress);
      let swipeUp = 0;

      const phoneOnTable = breakProgress >= 0.12;
      restingPhone.visible = phoneOnTable;
      p.phoneGroup.visible = !phoneOnTable;

      if (breakProgress <= 0.001) {
        // === DURUM 0: KOLTUKTA REELS KAYDIRMA ===
        ch.root.position.set(-0.04, 0.0, -1.18);
        currentHeading = -0.08;
        ch.root.rotation.set(0, currentHeading, 0);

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

        p.leftArm.shoulder.rotation.set(-0.66, 0.16, isFem ? 0.20 : 0.23);
        p.leftArm.elbow.rotation.set(-1.12, 0.08, isFem ? 0.25 : 0.29);
        p.leftArm.setHandPose?.('phone', 1.0);
        // Telefon sol elin (leftArm.hand) avuç içinde doğal kavranır, ekran göze bakar!
        p.phoneGroup.position.set(0.004, -0.056, 0.025);
        p.phoneGroup.rotation.set(-0.14, 0.04, 0.0);

        swipeUp = Math.sin(swipeAmt * Math.PI) * 0.14;
        p.rightArm.shoulder.rotation.set(-0.82 - swipeUp * 0.16, -0.14, isFem ? -0.21 : -0.25);
        p.rightArm.elbow.rotation.set(-1.24 - swipeUp * 0.56, -0.06, isFem ? -0.20 : -0.24);
        // Sağ el ekrana dönük (içe-aşağı) doğal kaydırma pozunda!
        p.rightArm.setHandPose?.('swipe', 1.0);
      } else if (breakProgress < 0.16) {
        // === AŞAMA A: KOLTUKTAN KALK & TELEFONU SEHPAYA BIRAK ===
        const a = smoothstep(breakProgress / 0.16);
        const reach = Math.sin(a * Math.PI);

        ch.root.position.set(
          THREE.MathUtils.lerp(-0.04, -0.08, a),
          0.0,
          THREE.MathUtils.lerp(-1.18, -0.88, a)
        );
        const targetRot = targetBreak ? THREE.MathUtils.lerp(-0.08, -1.52, a * a) : -0.08;
        currentHeading = lerpAngle(currentHeading, targetRot, Math.min(1, delta * 9));
        ch.root.rotation.set(0, currentHeading, 0);

        p.hips.position.set(0, THREE.MathUtils.lerp(0.54, 0.88, a), 0);
        p.torso.rotation.set(THREE.MathUtils.lerp(0.14, 0.05, a) + reach * 0.22, 0, 0);
        p.headPivot.rotation.set(THREE.MathUtils.lerp(0.34, 0.02, a) + reach * 0.14, 0, 0);

        p.leftLeg.hip.rotation.set(THREE.MathUtils.lerp(-1.46, 0, a), THREE.MathUtils.lerp(0.08, 0, a), 0);
        p.leftLeg.knee.rotation.set(THREE.MathUtils.lerp(1.46, 0.04, a), 0, 0);
        p.leftLeg.foot.rotation.set(0, 0, 0);
        p.rightLeg.hip.rotation.set(THREE.MathUtils.lerp(-1.46, 0, a), THREE.MathUtils.lerp(-0.08, 0, a), 0);
        p.rightLeg.knee.rotation.set(THREE.MathUtils.lerp(1.46, 0.04, a), 0, 0);
        p.rightLeg.foot.rotation.set(0, 0, 0);

        p.leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-0.66, 0.0, a) - reach * 0.34,
          THREE.MathUtils.lerp(0.16, 0, a),
          THREE.MathUtils.lerp(isFem ? 0.20 : 0.23, -0.08, a)
        );
        p.leftArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-1.12, -0.18, a),
          THREE.MathUtils.lerp(0.08, 0, a),
          THREE.MathUtils.lerp(isFem ? 0.25 : 0.29, 0, a)
        );
        p.rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-0.82, 0.0, a),
          THREE.MathUtils.lerp(-0.14, 0, a),
          THREE.MathUtils.lerp(isFem ? -0.21 : -0.25, 0.08, a)
        );
        p.rightArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-1.24, -0.18, a),
          THREE.MathUtils.lerp(-0.06, 0, a),
          THREE.MathUtils.lerp(isFem ? -0.20 : -0.24, 0, a)
        );
        p.leftArm.setHandPose?.('relaxed', 1.0);
        p.rightArm.setHandPose?.('relaxed', 1.0);
      } else if (breakProgress < 0.43) {
        // === AŞAMA B1: KAPALI BALKON KAPISININ ÖNÜNE YÜRÜ ===
        const u = smoothstep((breakProgress - 0.16) / 0.27);
        walkToDoorCurve.getPointAt(u, _walkPt);
        walkToDoorCurve.getTangentAt(u, _walkTan);

        const dirSign = targetBreak ? 1 : -1;
        const desiredHeading =
          u > 0.88 && targetBreak
            ? -Math.PI / 2
            : Math.atan2(_walkTan.x * dirSign, _walkTan.z * dirSign);
        currentHeading = lerpAngle(currentHeading, desiredHeading, Math.min(1, delta * 10));

        walkCyclePhase += delta * 6.8;
        const walkAmp = Math.sin(u * Math.PI);
        const stride = Math.sin(walkCyclePhase) * walkAmp;
        const cosStride = Math.cos(walkCyclePhase) * walkAmp;

        ch.root.position.set(_walkPt.x, Math.abs(cosStride) * 0.022, _walkPt.z);
        ch.root.rotation.set(0, currentHeading, 0);

        p.hips.position.set(0, 0.88, 0);
        p.torso.rotation.set(0.05, -stride * 0.08, stride * 0.02);
        p.headPivot.rotation.set(-0.02, Math.sin(t * 0.9) * 0.06, 0);

        p.leftLeg.hip.rotation.set(stride * 0.44, 0, 0);
        p.leftLeg.knee.rotation.set(Math.max(0, -cosStride) * 0.50 + 0.04, 0, 0);
        p.leftLeg.foot.rotation.set(-stride * 0.10, 0, 0);
        p.rightLeg.hip.rotation.set(-stride * 0.44, 0, 0);
        p.rightLeg.knee.rotation.set(Math.max(0, cosStride) * 0.50 + 0.04, 0, 0);
        p.rightLeg.foot.rotation.set(stride * 0.10, 0, 0);

        p.leftArm.shoulder.rotation.set(-stride * 0.34, 0, -0.08);
        p.leftArm.elbow.rotation.set(-0.22 - Math.max(0, stride) * 0.16, 0, 0);
        p.leftArm.setHandPose?.('relaxed', 1.0);
        p.rightArm.shoulder.rotation.set(stride * 0.34, 0, 0.08);
        p.rightArm.elbow.rotation.set(-0.22 - Math.max(0, -stride) * 0.16, 0, 0);
        p.rightArm.setHandPose?.('relaxed', 1.0);
      } else if (breakProgress < 0.67) {
        // === AŞAMA B2: ELİYLE KAPI KOLUNU TUTUP SÜRGÜLÜ BALKON KAPISINI AÇ / KAPAT! ===
        const d = (breakProgress - 0.43) / 0.24; // 0..1
        // 0..0.14: Kolu kapı koluna uzat | 0.14..0.86: Kolu kapıyla birlikte kaydır | 0.86..1.0: Kolu indir
        const armRaise =
          d < 0.14
            ? smoothstep(d / 0.14)
            : d < 0.86
              ? 1.0
              : 1.0 - smoothstep((d - 0.86) / 0.14);

        // Karakter kapıyı kaydırırken doğal küçük bir yan adım atar (-0.34 -> -0.06)
        const slideZ = THREE.MathUtils.lerp(-0.34, -0.06, doorOpenFactor);
        const sideStepBounce = Math.sin(doorOpenFactor * Math.PI) * 0.015;
        ch.root.position.set(-2.36, sideStepBounce, slideZ);

        // Kapıya (-X) dönük durur
        currentHeading = lerpAngle(currentHeading, -Math.PI / 2, Math.min(1, delta * 12));
        ch.root.rotation.set(0, currentHeading, 0);

        p.hips.position.set(0, 0.88, 0);
        // Gövde & baş kapı kolunun (-Z -> +Z) hareketini doğal takip eder
        const sweep = THREE.MathUtils.lerp(-0.22, 0.42, doorOpenFactor);
        p.torso.rotation.set(0.11 * armRaise, sweep * 0.52 * armRaise, 0);
        p.headPivot.rotation.set(0.05 * armRaise, sweep * 0.45 * armRaise, 0);

        const legStep = Math.sin(doorOpenFactor * Math.PI) * 0.18;
        p.leftLeg.hip.rotation.set(legStep, 0.04, 0);
        p.leftLeg.knee.rotation.set(0.06 + legStep * 0.3, 0, 0);
        p.leftLeg.foot.rotation.set(0, 0, 0);
        p.rightLeg.hip.rotation.set(-legStep * 0.7, -0.04, 0);
        p.rightLeg.knee.rotation.set(0.05, 0, 0);
        p.rightLeg.foot.rotation.set(0, 0, 0);

        // Sağ taraftaki kol (lokal leftArm -> kapı koluna tam hizalı!) uzanıp krom kolu kavrar ve kaydırır!
        const armSweepY = THREE.MathUtils.lerp(-0.24, 0.62, doorOpenFactor);
        const armSweepZ = THREE.MathUtils.lerp(-0.08, 0.34, doorOpenFactor);
        p.leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(0.0, -0.84, armRaise),
          armSweepY * armRaise,
          THREE.MathUtils.lerp(-0.08, armSweepZ, armRaise)
        );
        p.leftArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-0.18, -0.34 - Math.sin(doorOpenFactor * Math.PI) * 0.14, armRaise),
          0,
          0.12 * armRaise
        );

        // Diğer kol dengede rahat durur; kapı kolunu tutan sol el dikey krom kolu sıkıca kavrar!
        p.leftArm.setHandPose?.('grip', armRaise);
        p.rightArm.shoulder.rotation.set(-0.08 * armRaise, 0, 0.10);
        p.rightArm.elbow.rotation.set(-0.22, 0, 0);
        p.rightArm.setHandPose?.('relaxed', 1.0);
      } else if (breakProgress < 0.86) {
        // === AŞAMA B3: AÇILAN KAPI EŞİĞİNDEN BALKONA ÇIK ===
        const u = smoothstep((breakProgress - 0.67) / 0.19);
        walkOutBalconyCurve.getPointAt(u, _walkPt);
        walkOutBalconyCurve.getTangentAt(u, _walkTan);

        const dirSign = targetBreak ? 1 : -1;
        const desiredHeading = Math.atan2(_walkTan.x * dirSign, _walkTan.z * dirSign);
        currentHeading = lerpAngle(currentHeading, desiredHeading, Math.min(1, delta * 10));

        walkCyclePhase += delta * 6.8;
        const walkAmp = Math.sin(u * Math.PI);
        const stride = Math.sin(walkCyclePhase) * walkAmp;
        const cosStride = Math.cos(walkCyclePhase) * walkAmp;

        ch.root.position.set(_walkPt.x, Math.abs(cosStride) * 0.022, _walkPt.z);
        ch.root.rotation.set(0, currentHeading, 0);

        p.hips.position.set(0, 0.88, 0);
        p.torso.rotation.set(0.05, -stride * 0.08, stride * 0.02);
        p.headPivot.rotation.set(-0.02, Math.sin(t * 0.9) * 0.08, 0);

        p.leftLeg.hip.rotation.set(stride * 0.44, 0, 0);
        p.leftLeg.knee.rotation.set(Math.max(0, -cosStride) * 0.50 + 0.04, 0, 0);
        p.leftLeg.foot.rotation.set(-stride * 0.10, 0, 0);
        p.rightLeg.hip.rotation.set(-stride * 0.44, 0, 0);
        p.rightLeg.knee.rotation.set(Math.max(0, cosStride) * 0.50 + 0.04, 0, 0);
        p.rightLeg.foot.rotation.set(stride * 0.10, 0, 0);

        p.leftArm.shoulder.rotation.set(-stride * 0.34, 0, -0.08);
        p.leftArm.elbow.rotation.set(-0.22 - Math.max(0, stride) * 0.16, 0, 0);
        p.leftArm.setHandPose?.('relaxed', 1.0);
        p.rightArm.shoulder.rotation.set(stride * 0.34, 0, 0.08);
        p.rightArm.elbow.rotation.set(-0.22 - Math.max(0, -stride) * 0.16, 0, 0);
        p.rightArm.setHandPose?.('relaxed', 1.0);
      } else {
        // === AŞAMA C: BALKON DEMİR KORKULUKLARINA YASLAN & GECE ŞEHRİNİ SEYRET ===
        const c = smoothstep((breakProgress - 0.86) / 0.14);
        const breath = Math.sin(t * 1.15);
        const gaze = Math.sin(t * 0.45);

        // Kullanıcı balkonda serbestçe etrafa bakıyorsa karakterin başı ve üst gövdesi de doğal olarak o yöne eşlik eder!
        const fpAngles = cameraController?.getFirstPersonLookAngles?.();
        const lookAlpha = 1 - Math.exp(-Math.min(delta, 0.05) * 7.5);
        const desiredHeadYaw = fpAngles?.active ? THREE.MathUtils.clamp(fpAngles.yawOffset * 0.62, -0.78, 0.78) : gaze * 0.22;
        const desiredHeadPitch = fpAngles?.active ? THREE.MathUtils.clamp(-0.08 - fpAngles.pitch * 0.65, -0.44, 0.34) : (-0.14 + breath * 0.014);
        smoothLookHeadYaw = THREE.MathUtils.lerp(smoothLookHeadYaw, desiredHeadYaw, lookAlpha);
        smoothLookHeadPitch = THREE.MathUtils.lerp(smoothLookHeadPitch, desiredHeadPitch, lookAlpha);
        const torsoFollowYaw = fpAngles?.active ? THREE.MathUtils.clamp(fpAngles.yawOffset * 0.22, -0.28, 0.28) : 0;

        ch.root.position.set(-3.48, 0.0, 0.05);
        currentHeading = lerpAngle(currentHeading, -Math.PI / 2, Math.min(1, delta * 9.0));
        ch.root.rotation.set(0, currentHeading, 0);

        p.hips.position.set(0, 0.88, 0);
        p.torso.rotation.set(THREE.MathUtils.lerp(0.04, 0.26 + breath * 0.015, c), torsoFollowYaw * c, 0);
        p.headPivot.rotation.set(
          THREE.MathUtils.lerp(-0.02, smoothLookHeadPitch, c),
          smoothLookHeadYaw * c,
          0
        );

        p.leftLeg.hip.rotation.set(THREE.MathUtils.lerp(0, -0.07, c), THREE.MathUtils.lerp(0, 0.06, c), 0);
        p.leftLeg.knee.rotation.set(THREE.MathUtils.lerp(0.04, 0.06, c), 0, 0);
        p.leftLeg.foot.rotation.set(0, 0, 0);
        p.rightLeg.hip.rotation.set(THREE.MathUtils.lerp(0, 0.08, c), THREE.MathUtils.lerp(0, -0.06, c), 0);
        p.rightLeg.knee.rotation.set(THREE.MathUtils.lerp(0.04, 0.04, c), 0, 0);
        p.rightLeg.foot.rotation.set(0, 0, 0);

        // İki el & bilek doğrudan balkon demir tutamağının (x = -3.96, y = 0.96) üstüne yaslanır!
        p.leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(0, -0.80, c),
          THREE.MathUtils.lerp(0, 0.08, c),
          THREE.MathUtils.lerp(-0.08, -0.12, c)
        );
        p.leftArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-0.18, -0.32, c),
          0,
          THREE.MathUtils.lerp(0, 0.08, c)
        );
        p.rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(0, -0.80, c),
          THREE.MathUtils.lerp(0, -0.08, c),
          THREE.MathUtils.lerp(0.08, 0.12, c)
        );
        p.rightArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-0.18, -0.32, c),
          0,
          THREE.MathUtils.lerp(0, -0.08, c)
        );
        p.leftArm.setHandPose?.('deskRest', c);
        p.rightArm.setHandPose?.('deskRest', c);
      }

      // === GÜVENİLİR BALKON KAMERA DURUM YÖNETİMİ & DOĞAL BAŞ-SINIRLI ÖZGÜR BAKIŞ ===
      // 1) Yürüyüş sırasında kamera koltuk <-> balkon arasında yumuşak eğriyle süzülür.
      // 2) Balkona varıldığında (breakProgress >= 0.94) kamera ASLA kilitlenmez; doğal insan baş/gövde
      //    bakış sınırları içinde (±76° yatay, -30°..+26° dikey) sınırsız süre özgürce etrafa bakılabilir!
      // 3) Karakter tekrar içeri yürümeye başladığında (Reels'e Dön) serbest bakış kapatılıp hareket yönüyle senkronize olunur.
      if (camFollowGrace > 0) {
        camFollowGrace = Math.max(0, camFollowGrace - delta);
      }

      if (cameraController && !cameraController._externalControl) {
        const yOff = group.parent ? group.parent.position.y : -0.82;

        if (!targetBreak && cameraController.isFirstPersonLookActive?.()) {
          // Kullanıcı "Reels'e Dön" dedi -> serbest bakışı bırakıp yumuşakça içeri dönüşe senkronize ol!
          cameraController.disableFirstPersonLook();
          balconyLookEngaged = false;
        }

        if (targetBreak && breakProgress >= 0.94 && !cameraController.isFirstPersonLookActive?.()) {
          // Balkon korkuluğuna ulaşıldı (veya beyin dalışından balkona geri dönüldü): serbest baş-hareketi bakışına kesintisiz devir!
          _balconyAnchor.set(breakCameraPreset.position[0], breakCameraPreset.position[1] + yOff, breakCameraPreset.position[2]);
          const distToAnchor = cameraController.camera.position.distanceTo(_balconyAnchor);
          if (!cameraController._transition && (distToAnchor < 0.16 || !camFollowActive)) {
            cameraController.camera.position.copy(_balconyAnchor);
            cameraController.enableFirstPersonLook(_balconyAnchor, {
              centerYaw: Math.PI / 2,
              yawLimit: 1.33,
              pitchMin: -0.52,
              pitchMax: 0.46,
              minFov: 36,
              maxFov: 58,
              defaultFov: 50,
              preserveCurrentView: true
            });
            balconyLookEngaged = true;
            camFollowActive = false;
          }
        }

        if (camFollowActive && !balconyLookEngaged) {
          if (camFollowGrace <= 0 && cameraController._userInteracting) {
            camFollowActive = false;
          } else {
            cameraController.cancelFlight?.();
            if (camBlendNeedsInit) {
              camBlendNeedsInit = false;
              _camStartPos.copy(cameraController.camera.position);
              _camStartTgt.copy(cameraController.controls.target);
            }
            camBlendElapsed += Math.min(delta, 0.05);

            const uCam = smoothstep(breakProgress);
            breakCamPath.getPointAt(uCam, _camGoalPos);
            breakLookPath.getPointAt(uCam, _camGoalTgt);
            _camGoalPos.y += yOff;
            _camGoalTgt.y += yOff;

            // Başlangıçtaki kullanıcı açısından eğriye ilk 0.75 sn içinde pürüzsüz bağlan -> sıfır ani sıçrama!
            const entryMix = smoothstep(camBlendElapsed / 0.75);
            const followAlpha = 1 - Math.exp(-Math.min(delta, 0.05) * (3.8 + entryMix * 2.8));
            cameraController.camera.position.lerp(_camGoalPos, followAlpha);
            cameraController.controls.target.lerp(_camGoalTgt, followAlpha);

            const atEnd = targetBreak ? breakProgress >= 0.999 : breakProgress <= 0.001;
            if (
              atEnd &&
              cameraController.camera.position.distanceTo(_camGoalPos) < 0.045 &&
              cameraController.controls.target.distanceTo(_camGoalTgt) < 0.045
            ) {
              cameraController.camera.position.copy(_camGoalPos);
              cameraController.controls.target.copy(_camGoalTgt);
              camFollowActive = false;
              if (targetBreak && !balconyLookEngaged) {
                _balconyAnchor.copy(_camGoalPos);
                cameraController.enableFirstPersonLook(_balconyAnchor, {
                  centerYaw: Math.PI / 2,
                  yawLimit: 1.33,
                  pitchMin: -0.52,
                  pitchMax: 0.46,
                  minFov: 36,
                  maxFov: 58,
                  defaultFov: 50,
                  preserveCurrentView: true
                });
                balconyLookEngaged = true;
              }
            }
          }
        }
      }

      // Işık geçişi: telefon parıltısı -> balkonda sakin ay/aplik ışığı
      if (sceneManager?.dioramaLightB) {
        const yOff = group.parent ? group.parent.position.y : -0.82;
        const phoneIntensity = 1.2 + Math.sin(t * 7.2) * 0.22 + swipeUp * 1.4;
        const balconyIntensity = 1.05 + Math.sin(t * 1.1) * 0.06;
        sceneManager.dioramaLightB.intensity = THREE.MathUtils.lerp(phoneIntensity, balconyIntensity, calmBlend);
        _tmpLightCol.copy(_phoneLightCol).lerp(_moonLightCol, calmBlend);
        sceneManager.dioramaLightB.color.copy(_tmpLightCol);
        sceneManager.dioramaLightB.position.set(
          THREE.MathUtils.lerp(-0.02, -3.55, calmBlend),
          THREE.MathUtils.lerp(1.08, 1.75, calmBlend) + yOff,
          THREE.MathUtils.lerp(-0.82, 0.05, calmBlend)
        );
      }

      // GERÇEKÇİ DÖNEN KAPALI ŞERİT TRAFİĞİ (0 ışınlanma, 0 bina çakışması!)
      for (const lc of loopCars) {
        lc.u = (lc.u + (delta * lc.speed) / lc.len) % 1;
        lc.loop.getPointAt(lc.u, _carPt);
        lc.loop.getTangentAt(lc.u, _carTan);
        lc.car.position.copy(_carPt);
        lc.car.rotation.y = Math.atan2(_carTan.x, _carTan.z);
        const wStep = (delta * lc.speed) / 0.21;
        if (lc.car.userData.wheels) {
          for (const wh of lc.car.userData.wheels) wh.rotation.x += wStep;
        }
      }

      // Kaldırımlarda yürüyen akşam yayaları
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

      // Dopamin kıvılcımları balkona çıkarken dağılıp söner
      const sparkVis = 1.0 - calmBlend;
      for (const sp of reelsSparks) {
        sp.visible = sparkVis > 0.02;
        if (!sp.visible) continue;
        sp.material.opacity = 0.76 * sparkVis * opacity;
        const a = sp.userData.angle + t * sp.userData.speed;
        const jitter = Math.sin(t * 10.5 + sp.userData.angle * 3.0) * 0.022;
        const r = sp.userData.radius + jitter + calmBlend * 0.25;
        sp.position.set(
          ch.root.position.x + Math.cos(a) * r,
          1.34 + sp.userData.yOff + Math.sin(t * 5.0 + sp.userData.angle) * 0.04,
          ch.root.position.z + 0.08 + Math.sin(a) * r * 0.72
        );
        sp.rotation.x += 0.06;
        sp.rotation.y += 0.09;
        sp.scale.setScalar((0.68 + 0.45 * (0.5 + 0.5 * Math.sin(t * 8.5 + sp.userData.angle))) * sparkVis);
      }
    }
  };
}
