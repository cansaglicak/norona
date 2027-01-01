/**
 * homeStudyScene.js
 * ------------------------------------------------------------
 * 360° HER AÇIDAN İNCELENEBİLEN GERÇEKÇİ EV İÇİ ÇALIŞMA ODASI & MAHALLE:
 *  - Tam eklemli, parçaları ayrık olmayan mimar masa lambası.
 *  - Eli ve kalemi masanın içine GİRMEYEN, doğrudan defterin üstünde yazan öğrenci.
 *  - Sol tarafta doğrudan öğrenciye dönük dizüstü bilgisayar: tam ekran olmayan
 *    YouTube arayüzünde "Boğaziçiliden — Türevin Tanımı ve Kuralları" dersi!
 *  - Siteye giren kişinin GERÇEK CANLI SAATİNİ gösteren analog duvar saati
 *    (akrep, yelkovan, saniye) + masa üstü canlı LED dijital saat!
 *  - Duvar saatinin solundaki kitaplıkta okunabilir Yazılım & Matematik kitapları.
 *  - Havada duran parçasız, kökten dallı çiçekli gerçekçi salon bitkisi.
 *  - Dışarıda tam kiremit çatılı ev, asfalt sokak, komşu evler ve sokakta
 *    yürüyen mahalle sakinleri + köpeğini gezdiren kişi!
 */

import * as THREE from 'three';
import {
  createPhysicalMat,
  createWoodFloorTexture,
  createFabricTexture,
  createNotebookPageTexture,
  createDaySkyPanoramaTexture,
  createDayTownhouseFacadeTexture,
  createRoofTileTexture,
  createStuccoWallTexture,
  createYoutubeTurevTexture,
  createBookSpineTexture,
  createClockDialTexture,
  createAsphaltRoadTexture,
  createStudyCorkboardTexture,
  buildRealisticCityCar
} from './dioramaMaterials.js?v=v22';
import { buildBackgroundPassenger, buildQuirkyCompanion } from '../characterBuilder.js?v=v20';

export function buildHomeStudyScene() {
  const group = new THREE.Group();
  group.name = 'scene_study';

  const woodTex = createWoodFloorTexture();
  const rugTex = createFabricTexture('#C8B49B', 'rgba(90, 68, 48, 0.18)');
  const pageTex = createNotebookPageTexture();
  const daySkyTex = createDaySkyPanoramaTexture();
  const stuccoTex = createStuccoWallTexture('#DFD1BE');
  const roofTileTex = createRoofTileTexture();
  const ytTurevTex = createYoutubeTurevTexture();
  const clockDialTex = createClockDialTexture();
  const roadTex = createAsphaltRoadTexture();
  const corkboardTex = createStudyCorkboardTexture();

  const floorMat = createPhysicalMat('#FFFFFF', 0.58, 0.04, { map: woodTex });
  const wallMat = createPhysicalMat('#EAE1D3', 0.86, 0.0);
  const exteriorWallMat = createPhysicalMat('#FFFFFF', 0.88, 0.0, { map: stuccoTex });
  const houseRoofMat = createPhysicalMat('#FFFFFF', 0.82, 0.02, { map: roofTileTex });
  const stonePlinthMat = createPhysicalMat('#8E867B', 0.90, 0.0);
  const shutterMat = createPhysicalMat('#5B7562', 0.76, 0.0);
  const ceilingMat = createPhysicalMat('#F3EEE5', 0.88, 0.0);
  const trimMat = createPhysicalMat('#F7F3EC', 0.65, 0.02);
  const oakMat = createPhysicalMat('#9C6E49', 0.58, 0.04);
  const walnutMat = createPhysicalMat('#7B5336', 0.60, 0.04);
  const darkMetalMat = createPhysicalMat('#2F2B28', 0.40, 0.55);
  const curtainMat = createPhysicalMat('#F3EBDE', 0.88, 0.0, { opacity: 0.92 });
  const brassMat = createPhysicalMat('#D8AD5C', 0.28, 0.75);
  const glassMat = new THREE.MeshBasicMaterial({
    color: '#D8ECFA',
    transparent: true,
    opacity: 0.11,
    depthWrite: false
  });

  const ROOM_W = 3.8;
  const ROOM_D = 3.3;
  const ROOM_H = 2.45;
  const halfW = ROOM_W / 2; // 1.90
  const zMin = -1.45;
  const zMax = zMin + ROOM_D; // +1.85
  const zCenter = (zMin + zMax) * 0.5; // +0.20

  // --- 1. 360° GÜNDÜZ GÖKYÜZÜ & KESİNTİSİZ GERÇEKÇİ MAHALLE SOKAĞI (0 biten yol, 0 boş ufuk!) ---
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(108, 36, 20),
    new THREE.MeshBasicMaterial({
      map: daySkyTex,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  skyDome.position.set(0, 1.5, 0);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // Geniş yeşil mahalle zemini + uzaklara kesintisiz uzanan asfalt mahalle sokağı + kaldırımlar!
  const yardGround = new THREE.Mesh(
    new THREE.CircleGeometry(98, 48),
    createPhysicalMat('#5B8056', 0.92, 0.0)
  );
  yardGround.rotation.x = -Math.PI / 2;
  yardGround.position.set(0, -0.34, 0);
  group.add(yardGround);

  // Uzak teğetsel yeşil gündüz tepeleri halkası (r = 76m -> 0 boş ufuk kenarı!)
  const studyHillMat = createPhysicalMat('#6E9778', 0.94, 0.0);
  for (let hi = 0; hi < 18; hi++) {
    const ang = (hi / 18) * Math.PI * 2;
    const sh = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 8), studyHillMat);
    sh.scale.set(2.8, 0.85 + (hi % 3) * 0.22, 1.0);
    sh.position.set(Math.cos(ang) * 76, -2.0, Math.sin(ang) * 76);
    sh.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
    group.add(sh);
  }

  // Pencerenin solundan ufka uzanan asfalt mahalle sokağı (116m kesintisiz!)
  const longRoadTex = roadTex.clone();
  longRoadTex.wrapS = THREE.RepeatWrapping;
  longRoadTex.wrapT = THREE.RepeatWrapping;
  longRoadTex.repeat.set(16, 1);
  longRoadTex.needsUpdate = true;
  const streetRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(116, 4.2),
    createPhysicalMat('#FFFFFF', 0.88, 0.02, { map: longRoadTex })
  );
  streetRoad.rotation.x = -Math.PI / 2;
  streetRoad.rotation.z = Math.PI / 2;
  streetRoad.position.set(-7.1, -0.31, 0);
  group.add(streetRoad);

  // Kaldırım taş şeritleri (yürüyen komşular & köpek gezdiren kişi bu kaldırımda yürür!)
  const sidewalkMat = createPhysicalMat('#C4BCB0', 0.86, 0.0);
  [-4.65, -9.55].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 114), sidewalkMat);
    sw.position.set(sx, -0.30, 0);
    group.add(sw);
  });

  // Sokak lambaları (cadde boyunca uzak mahallelere kadar!)
  const streetLampMat = createPhysicalMat('#2C3136', 0.45, 0.55);
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: '#FFF4D4' });
  [-32.0, -22.0, -13.5, -6.0, 0.5, 6.8, 14.5, 23.5, 33.0].forEach((lz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 2.75, 8), streetLampMat);
    post.position.set(-5.05, 1.05, lz);
    group.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.04), streetLampMat);
    arm.position.set(-5.24, 2.38, lz);
    group.add(arm);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), lampBulbMat);
    globe.position.set(-5.42, 2.28, lz);
    group.add(globe);
  });

  // Karşı kaldırımda park etmiş gerçekçi jantlı/lastikli komşu otomobili
  const parkedCar = buildRealisticCityCar('#496A85', { lightsOn: false });
  parkedCar.position.set(-8.35, -0.30, -2.4);
  group.add(parkedCar);

  // --- SOKAKTA YÜRÜYEN MAHALLE SAKİNLERİ & KÖPEĞİNİ GEZDİREN KİŞİ! ---
  const dogWalker = buildBackgroundPassenger({
    gender: 'female',
    coatHex: '#C77A52',
    pantsHex: '#354559',
    hairHex: '#432A1F'
  });
  dogWalker.root.position.set(-4.65, -0.26, 2.5);
  group.add(dogWalker.root);

  const walkerDog = buildQuirkyCompanion();
  walkerDog.root.scale.setScalar(0.85);
  walkerDog.root.position.set(-4.48, -0.26, 3.25);
  group.add(walkerDog.root);

  // Köpek tasması (yürüyen kişinin elinden köpeğin tasmasına uzanan ince çizgi!)
  const leashGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 1)
  ]);
  const leashLine = new THREE.Line(
    leashGeo,
    new THREE.LineBasicMaterial({ color: '#B84A39' })
  );
  group.add(leashLine);

  const neighborStroller = buildBackgroundPassenger({
    gender: 'male',
    coatHex: '#506B5E',
    pantsHex: '#343840',
    hairHex: '#2C221E'
  });
  neighborStroller.root.position.set(-9.55, -0.26, -3.5);
  group.add(neighborStroller.root);

  // Dış mekan 3D komşu evler (karşı kaldırımda ve mahalle çevresinde!)
  const facadeWarmA = createDayTownhouseFacadeTexture('#DFCFC0', '#F8F4EC');
  const facadeWarmB = createDayTownhouseFacadeTexture('#D6BFA8', '#F4EEE4');
  const facadeSage = createDayTownhouseFacadeTexture('#CDD5C8', '#F6F3EC');
  const roofTerracotta = createPhysicalMat('#A85842', 0.80, 0.02);
  const roofSlate = createPhysicalMat('#4D5662', 0.78, 0.04);
  const chimneyMat = createPhysicalMat('#8E5947', 0.86, 0.0);

  const neighborHouses = [
    { x: -12.6, z: -2.4, w: 3.4, h: 3.5, d: 2.8, rotY: 0.0, tex: facadeWarmA, roof: roofTerracotta },
    { x: -12.6, z: 2.3, w: 3.2, h: 3.3, d: 2.7, rotY: 0.0, tex: facadeWarmB, roof: roofSlate },
    { x: -12.4, z: 7.2, w: 3.1, h: 3.4, d: 2.6, rotY: -0.08, tex: facadeSage, roof: roofTerracotta },
    { x: -12.4, z: -7.4, w: 3.2, h: 3.2, d: 2.6, rotY: 0.06, tex: facadeSage, roof: roofSlate },
    // Sokağın kuzey ve güney uzantısındaki devam eden komşu evler (0 kesik sokak!)
    { x: -12.6, z: -13.2, w: 3.4, h: 3.6, d: 2.8, rotY: 0.0, tex: facadeWarmB, roof: roofTerracotta },
    { x: -12.6, z: -19.5, w: 3.3, h: 3.4, d: 2.8, rotY: 0.04, tex: facadeWarmA, roof: roofSlate },
    { x: -12.6, z: -26.5, w: 3.5, h: 3.8, d: 2.8, rotY: 0.0, tex: facadeSage, roof: roofTerracotta },
    { x: -12.6, z: 13.0, w: 3.4, h: 3.5, d: 2.8, rotY: 0.0, tex: facadeWarmA, roof: roofSlate },
    { x: -12.6, z: 19.4, w: 3.3, h: 3.6, d: 2.8, rotY: -0.04, tex: facadeWarmB, roof: roofTerracotta },
    { x: -12.6, z: 26.2, w: 3.4, h: 3.5, d: 2.8, rotY: 0.0, tex: facadeSage, roof: roofSlate },
    // Arka sokak sırası & uzak mahalle derinliği (x = -21..-26m)
    { x: -22.5, z: -8.5, w: 4.2, h: 4.6, d: 3.4, rotY: 0.0, tex: facadeWarmB, roof: roofSlate },
    { x: -22.5, z: 0.5, w: 4.4, h: 4.2, d: 3.4, rotY: 0.0, tex: facadeSage, roof: roofTerracotta },
    { x: -22.5, z: 9.5, w: 4.2, h: 4.8, d: 3.4, rotY: 0.0, tex: facadeWarmA, roof: roofSlate },
    { x: -22.5, z: -18.0, w: 4.2, h: 4.5, d: 3.4, rotY: 0.0, tex: facadeWarmA, roof: roofTerracotta },
    { x: -22.5, z: 18.5, w: 4.2, h: 4.4, d: 3.4, rotY: 0.0, tex: facadeWarmB, roof: roofSlate },
    { x: 0.6, z: -10.8, w: 3.4, h: 3.5, d: 2.8, rotY: Math.PI / 2, tex: facadeWarmA, roof: roofTerracotta },
    { x: 0.6, z: -18.5, w: 3.6, h: 3.6, d: 2.8, rotY: Math.PI / 2, tex: facadeSage, roof: roofSlate },
    { x: 9.8, z: -4.2, w: 3.2, h: 3.3, d: 2.7, rotY: Math.PI, tex: facadeWarmB, roof: roofSlate },
    { x: 10.2, z: 3.6, w: 3.3, h: 3.4, d: 2.7, rotY: Math.PI, tex: facadeSage, roof: roofTerracotta },
    { x: 1.5, z: 10.8, w: 3.2, h: 3.3, d: 2.7, rotY: -Math.PI / 2, tex: facadeWarmA, roof: roofTerracotta },
    { x: 1.5, z: 18.5, w: 3.5, h: 3.5, d: 2.8, rotY: -Math.PI / 2, tex: facadeWarmB, roof: roofSlate }
  ];

  neighborHouses.forEach((h) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(h.x, -0.34, h.z);
    hGrp.rotation.y = h.rotY;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(h.d, h.h, h.w),
      createPhysicalMat('#FFFFFF', 0.84, 0.0, { map: h.tex })
    );
    body.position.set(0, h.h / 2, 0);
    hGrp.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(h.w, h.d) * 0.78, 1.35, 4), h.roof);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set((h.d / Math.max(h.w, h.d)) * 1.08, 1.0, (h.w / Math.max(h.w, h.d)) * 1.08);
    roof.position.set(0, h.h + 0.66, 0);
    hGrp.add(roof);

    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 0.28), chimneyMat);
    chim.position.set(0.25, h.h + 0.82, -0.45);
    hGrp.add(chim);

    group.add(hGrp);
  });

  // Gerçek 3D mahalle ağaçları (mat fasetli organik yaprak tacı!)
  const extBarkMat = createPhysicalMat('#5B4232', 0.92, 0.0);
  const extLeafA = createPhysicalMat('#46764A', 0.92, 0.0, { flatShading: true });
  const extLeafB = createPhysicalMat('#5B8C58', 0.92, 0.0, { flatShading: true });
  const extLeafSun = createPhysicalMat('#73A062', 0.92, 0.0, { flatShading: true });
  const outdoorCanopies = [];

  const extTrees = [
    [-10.4, -0.2, 1.25], [-10.5, 4.6, 1.18], [-10.3, -5.0, 1.15],
    [-10.5, -10.4, 1.22], [-10.5, -16.4, 1.20], [-10.5, 10.2, 1.24], [-10.5, 16.2, 1.18],
    [-17.8, -5.2, 1.38], [-17.8, 5.4, 1.42], [-17.8, -14.0, 1.36], [-17.8, 14.5, 1.38],
    [-3.6, -5.8, 1.22], [4.4, -6.4, 1.18], [6.6, -0.8, 1.22],
    [6.2, 4.8, 1.12], [1.4, 6.8, 1.16], [-3.4, 6.4, 1.14]
  ];
  extTrees.forEach(([tx, tz, sc], idx) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, -0.34, tz);
    tGrp.scale.setScalar(sc);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.5, 8), extBarkMat);
    trunk.position.set(0, 0.75, 0);
    tGrp.add(trunk);

    const canopy = new THREE.Group();
    canopy.position.set(0, 1.62, 0);
    [
      [0, 0.25, 0, 0.62, extLeafA],
      [-0.36, 0.08, 0.22, 0.46, extLeafB],
      [0.38, 0.14, -0.18, 0.48, extLeafSun],
      [0.08, 0.58, 0.14, 0.44, extLeafSun]
    ].forEach(([cx, cy, cz, cr, mat]) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), mat);
      puff.position.set(cx, cy, cz);
      canopy.add(puff);
    });
    canopy.userData.phase = idx * 0.9;
    tGrp.add(canopy);
    outdoorCanopies.push(canopy);
    group.add(tGrp);
  });

  // --- 2. MEŞE PARKE ZEMİN, EV TEMELİ, VERANDA & BAHÇE ÇİTİ ---
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.26, 0.12, ROOM_D + 0.26), floorMat);
  floor.position.set(0, -0.06, zCenter);
  group.add(floor);

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.44, 0.24, ROOM_D + 0.44), stonePlinthMat);
  foundation.position.set(0, -0.22, zCenter);
  group.add(foundation);

  // Evin ön taş veranda basamakları
  const porchStep1 = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.55), stonePlinthMat);
  porchStep1.position.set(0.40, -0.26, zMax + 0.42);
  group.add(porchStep1);
  const porchStep2 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.34), stonePlinthMat);
  porchStep2.position.set(0.40, -0.14, zMax + 0.30);
  group.add(porchStep2);

  // Evin bahçe çiti (kaldırımla ev arasında dikdörtgen gerçek bahçe çiti!)
  const fencePosts = [];
  for (let x = -3.6; x <= 3.6; x += 0.45) {
    fencePosts.push([x, -3.55, 0]);
    if (Math.abs(x - 0.4) > 0.65) fencePosts.push([x, 3.85, 0]);
  }
  for (let z = -3.2; z <= 3.5; z += 0.45) {
    fencePosts.push([-3.6, z, Math.PI / 2]);
    fencePosts.push([3.6, z, Math.PI / 2]);
  }
  const picketInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.10, 0.62, 0.05), trimMat, fencePosts.length);
  const fDummy = new THREE.Object3D();
  fencePosts.forEach(([fx, fz, rot], idx) => {
    fDummy.position.set(fx, -0.03, fz);
    fDummy.rotation.set(0, rot, 0);
    fDummy.updateMatrix();
    picketInst.setMatrixAt(idx, fDummy.matrix);
  });
  picketInst.instanceMatrix.needsUpdate = true;
  group.add(picketInst);

  // Evin 4 köşesinde taş söve sütunları
  [
    [-halfW - 0.13, zMin - 0.13],
    [halfW + 0.13, zMin - 0.13],
    [-halfW - 0.13, zMax + 0.13],
    [halfW + 0.13, zMax + 0.13]
  ].forEach(([cx, cz]) => {
    const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM_H + 0.06, 0.18), stonePlinthMat);
    quoin.position.set(cx, ROOM_H / 2, cz);
    group.add(quoin);
  });

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.018, 2.15),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: rugTex })
  );
  rug.position.set(0.08, 0.009, 0.18);
  group.add(rug);

  // --- 3. KUZEY DUVARI (Z = -1.45) — RAFLAR & TABLO ---
  const northWall = new THREE.Group();
  const nSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.26, ROOM_H, 0.14), wallMat);
  nSlab.position.set(0, ROOM_H / 2, zMin - 0.07);
  northWall.add(nSlab);
  const nExt = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.26, ROOM_H, 0.02), exteriorWallMat);
  nExt.position.set(0, ROOM_H / 2, zMin - 0.145);
  northWall.add(nExt);
  const nBase = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.11, 0.03), trimMat);
  nBase.position.set(0, 0.055, zMin + 0.015);
  northWall.add(nBase);

  const shelf1 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.045, 0.24), oakMat);
  shelf1.position.set(-0.32, 1.58, zMin + 0.13);
  northWall.add(shelf1);
  const shelf2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.045, 0.24), oakMat);
  shelf2.position.set(-0.52, 1.96, zMin + 0.13);
  northWall.add(shelf2);

  const bookColors = ['#C45736', '#4E7D76', '#E5B25D', '#52658A', '#9E6150', '#6E8562', '#D48A5E'];
  bookColors.forEach((col, i) => {
    const h = 0.20 + (i % 3) * 0.045;
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.055, h, 0.16), createPhysicalMat(col, 0.72));
    bk.position.set(-0.94 + i * 0.07, 1.60 + h / 2, zMin + 0.13);
    if (i === 6) {
      bk.rotation.z = -0.22;
      bk.position.x += 0.03;
    }
    northWall.add(bk);
  });

  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.03), oakMat);
  artFrame.position.set(0.95, 1.56, zMin + 0.02);
  northWall.add(artFrame);
  const artCanvas = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.72), createPhysicalMat('#F5EFE4', 0.85));
  artCanvas.position.set(0.95, 1.56, zMin + 0.038);
  northWall.add(artCanvas);
  const artSun = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), createPhysicalMat('#D87354', 0.75));
  artSun.position.set(0.95, 1.64, zMin + 0.042);
  northWall.add(artSun);
  group.add(northWall);

  // --- 4. BATI DUVARI (X = -1.90) — PENCERE, PANJUR, ÇİÇEKLİK & SOKAK MANZARASI ---
  const westWall = new THREE.Group();
  const winZ = 0.16;
  const winW = 1.52;
  const winH = 1.18;
  const winY = 1.42;
  const xMidW = -halfW - 0.07;

  const wLower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.84, ROOM_D), wallMat);
  wLower.position.set(xMidW, 0.42, zCenter);
  westWall.add(wLower);
  const wUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, ROOM_D), wallMat);
  wUpper.position.set(xMidW, 2.225, zCenter);
  westWall.add(wUpper);
  const wBackCol = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.22, 0.86), wallMat);
  wBackCol.position.set(xMidW, 1.42, zMin + 0.43);
  westWall.add(wBackCol);
  const wFrontCol = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.22, 0.92), wallMat);
  wFrontCol.position.set(xMidW, 1.42, zMax - 0.46);
  westWall.add(wFrontCol);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, winW + 0.14), trimMat);
  sill.position.set(-halfW - 0.02, winY - winH / 2 - 0.02, winZ);
  westWall.add(sill);
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.04), trimMat);
  mullionV.position.set(xMidW, winY, winZ);
  westWall.add(mullionV);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, winW), trimMat);
  mullionH.position.set(xMidW, winY + 0.10, winZ);
  westWall.add(mullionH);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(xMidW + 0.02, winY, winZ);
  westWall.add(winGlass);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, winW + 0.42, 8), darkMetalMat);
  rod.rotation.x = Math.PI / 2;
  rod.position.set(-halfW + 0.09, winY + winH / 2 + 0.14, winZ);
  westWall.add(rod);
  [-0.82, 0.82].forEach((dz) => {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 1.52, 10), curtainMat);
    drape.scale.set(0.55, 1.0, 1.25);
    drape.position.set(-halfW + 0.09, winY - 0.04, winZ + dz);
    westWall.add(drape);
  });

  [-winW / 2 - 0.18, winW / 2 + 0.18].forEach((dz) => {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.04, winH + 0.04, 0.34), shutterMat);
    shutter.position.set(xMidW - 0.09, winY, winZ + dz);
    westWall.add(shutter);
  });

  // Dış pencere çiçekliği (saksı toprağına kök salmış çiçekler!)
  const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.32), walnutMat);
  flowerBox.position.set(xMidW - 0.16, winY - winH / 2 - 0.06, winZ);
  westWall.add(flowerBox);
  const boxLeafMat = createPhysicalMat('#4B7E52', 0.78, 0.0);
  const boxBloomCols = ['#E88A6B', '#F5CE78', '#E9A5B2', '#F4EFE4'];
  for (let i = 0; i < 8; i++) {
    const fz = winZ - 0.48 + i * 0.135;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), boxLeafMat);
    bush.position.set(xMidW - 0.16, winY - winH / 2 + 0.03, fz);
    westWall.add(bush);
    if (i % 2 === 0) {
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 6),
        createPhysicalMat(boxBloomCols[(i / 2) % boxBloomCols.length], 0.75, 0.0)
      );
      bloom.position.set(xMidW - 0.15, winY - winH / 2 + 0.10, fz);
      westWall.add(bloom);
    }
  }
  group.add(westWall);

  // --- 5. DOĞU DUVARI (X = +1.90) — YAZILIM & MATEMATİK KİTAPLIĞI + CANLI ANALOG DUVAR SAATİ! ---
  const eastWall = new THREE.Group();
  const xMidE = halfW + 0.07;

  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D), wallMat);
  eSlab.position.set(xMidE, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);
  const eExt = new THREE.Mesh(new THREE.BoxGeometry(0.02, ROOM_H, ROOM_D), exteriorWallMat);
  eExt.position.set(xMidE + 0.075, ROOM_H / 2, zCenter);
  eastWall.add(eExt);
  const eBase = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, ROOM_D), trimMat);
  eBase.position.set(halfW - 0.015, 0.055, zCenter);
  eastWall.add(eBase);

  // Duvar saatinin SOLUNDAKİ açık ahşap kitaplık (Yazılım & Matematik kitapları net okunur!)
  const cabZ = -0.52;
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.82, 1.06), walnutMat);
  cabBack.position.set(halfW - 0.04, 0.91, cabZ);
  eastWall.add(cabBack);
  [-0.51, 0.51].forEach((dz) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.82, 0.045), oakMat);
    side.position.set(halfW - 0.18, 0.91, cabZ + dz);
    eastWall.add(side);
  });
  const shelfYs = [0.04, 0.46, 0.92, 1.38, 1.80];
  shelfYs.forEach((sy) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 1.02), oakMat);
    sh.position.set(halfW - 0.18, sy, cabZ);
    eastWall.add(sh);
  });

  // 3 Rafta Okunabilir Yazılım & Matematik Kitapları!
  const softwareMathShelves = [
    // Üst raf: YAZILIM KİTAPLARI
    {
      y: 1.40,
      books: [
        ['Clean Code', '#243B55'],
        ['JavaScript', '#C88D2B'],
        ['Three.js 3D', '#2D6A5F'],
        ['Algoritmalar', '#8C3B32'],
        ['Veri Yapıları', '#483D6B'],
        ['Web Prog.', '#3A5E7A'],
        ['Python', '#2F6644']
      ]
    },
    // Orta raf: MATEMATİK KİTAPLARI
    {
      y: 0.94,
      books: [
        ['Analiz I', '#7D3540'],
        ['Türev', '#2E5B82'],
        ['İntegral', '#4B6E47'],
        ['Lineer Cebir', '#8F5A2E'],
        ['Ayrık Mat.', '#52426A'],
        ['Kalkülüs', '#9E4836'],
        ['Olasılık', '#305B5E']
      ]
    },
    // Alt raf: Bilgisayar Bilimleri & Not Klasörleri
    {
      y: 0.48,
      books: [
        ['HTML & CSS', '#B85A34'],
        ['SQL & DB', '#345270'],
        ['Geometri', '#476A4B'],
        ['Diferansiyel', '#6B3D58'],
        ['Linux', '#2F3640'],
        ['Git Rehberi', '#964732']
      ]
    }
  ];

  const inspectableTargets = [];

  softwareMathShelves.forEach(({ y, books }) => {
    books.forEach(([title, col], idx) => {
      const bw = 0.068;
      const bh = 0.28 + (idx % 3) * 0.032;
      const bd = 0.22;
      const spineTex = createBookSpineTexture(title, col);
      const coverMat = createPhysicalMat(col, 0.72, 0.0);
      const spineMat = createPhysicalMat('#FFFFFF', 0.65, 0.0, { map: spineTex });
      // BoxGeometry faces: [+X, -X (odaya bakan sırt!), +Y, -Y, +Z, -Z]
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(bd, bh, bw),
        [coverMat, spineMat, coverMat, coverMat, coverMat, coverMat]
      );
      bk.position.set(halfW - 0.17, y + bh * 0.5, cabZ - 0.40 + idx * 0.115);
      bk.userData.inspectId = 'bookshelf';
      eastWall.add(bk);
      inspectableTargets.push(bk);
    });
  });
  cabBack.userData.inspectId = 'bookshelf';
  inspectableTargets.push(cabBack);

  // Mantar çalışma panosu (Matematik, Fizik & Beyin Biyolojisi ders notlarıyla, yakınlaştırılabilir!)
  const boardW = 0.94;
  const boardH = 0.66;
  const boardY = 1.32;
  const boardZ = 0.74;

  const corkFrame = new THREE.Mesh(new THREE.BoxGeometry(0.032, boardH + 0.05, boardW + 0.05), oakMat);
  corkFrame.position.set(halfW - 0.02, boardY, boardZ);
  corkFrame.userData.inspectId = 'corkboard';
  eastWall.add(corkFrame);
  inspectableTargets.push(corkFrame);

  const corkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW, boardH),
    createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: corkboardTex })
  );
  corkFace.rotation.y = -Math.PI / 2;
  corkFace.position.set(halfW - 0.038, boardY, boardZ);
  corkFace.userData.inspectId = 'corkboard';
  eastWall.add(corkFace);
  inspectableTargets.push(corkFace);

  // 4 ders kartının üstündeki renkli 3B raptiyeler
  const pinGeo = new THREE.SphereGeometry(0.013, 8, 6);
  [
    [boardY + 0.275, boardZ - 0.22, '#D9433E'],
    [boardY + 0.270, boardZ + 0.22, '#2F78B8'],
    [boardY - 0.045, boardZ - 0.22, '#2E8C62'],
    [boardY - 0.042, boardZ + 0.22, '#E09235']
  ].forEach(([py, pz, col]) => {
    const pin = new THREE.Mesh(pinGeo, createPhysicalMat(col, 0.35, 0.12));
    pin.position.set(halfW - 0.044, py, pz);
    eastWall.add(pin);
  });

  // CANLI ANALOG DUVAR SAATİ (Siteye giren kişinin gerçek sistem saatiyle döner!)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(halfW - 0.03, 1.98, 0.72);
  clockGroup.rotation.y = -Math.PI / 2; // +Z odaya (-X) bakar!

  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 10, 28), walnutMat);
  clockGroup.add(clockRim);
  const clockDial = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 28),
    new THREE.MeshBasicMaterial({ map: clockDialTex })
  );
  clockDial.position.set(0, 0, 0.005);
  clockGroup.add(clockDial);

  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, 0, 0.014);
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.095, 0.006), darkMetalMat);
  hourHand.position.set(0, 0.042, 0);
  hourHandPivot.add(hourHand);
  clockGroup.add(hourHandPivot);

  const minuteHandPivot = new THREE.Group();
  minuteHandPivot.position.set(0, 0, 0.018);
  const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.135, 0.006), darkMetalMat);
  minuteHand.position.set(0, 0.062, 0);
  minuteHandPivot.add(minuteHand);
  clockGroup.add(minuteHandPivot);

  const secondHandPivot = new THREE.Group();
  secondHandPivot.position.set(0, 0, 0.022);
  const secondHand = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.15, 0.004), createPhysicalMat('#C94235', 0.5));
  secondHand.position.set(0, 0.065, 0);
  secondHandPivot.add(secondHand);
  clockGroup.add(secondHandPivot);

  const centerPin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), brassMat);
  centerPin.position.set(0, 0, 0.024);
  clockGroup.add(centerPin);
  eastWall.add(clockGroup);
  group.add(eastWall);

  // --- 6. GÜNEY DUVARI (Z = +1.85) — SIFIR BOŞLUKLU & SIFIR Z-FIGHTING'Lİ ODA KAPISI ---
  const southWall = new THREE.Group();
  const zMidS = zMax + 0.07;
  // Duvar bölümleri kapı kasasının dışında temizce biter (çakışan yüzey yok!)
  const sLeft = new THREE.Mesh(new THREE.BoxGeometry(1.80, ROOM_H, 0.14), wallMat);
  sLeft.position.set(-1.03, ROOM_H / 2, zMidS); // x ∈ [-1.93, -0.13]
  southWall.add(sLeft);
  const sRight = new THREE.Mesh(new THREE.BoxGeometry(1.02, ROOM_H, 0.14), wallMat);
  sRight.position.set(1.44, ROOM_H / 2, zMidS); // x ∈ [+0.93, +1.95]
  southWall.add(sRight);
  const sDoorTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.42, 0.14), wallMat);
  sDoorTop.position.set(0.40, 2.24, zMidS); // y ∈ [2.03, 2.45]
  southWall.add(sDoorTop);

  // Dış cephe sıvası (kapı çevresinde dışarıdan da tam uyumlu)
  const sExtL = new THREE.Mesh(new THREE.BoxGeometry(1.80, ROOM_H, 0.02), exteriorWallMat);
  sExtL.position.set(-1.03, ROOM_H / 2, zMidS + 0.076);
  southWall.add(sExtL);
  const sExtR = new THREE.Mesh(new THREE.BoxGeometry(1.02, ROOM_H, 0.02), exteriorWallMat);
  sExtR.position.set(1.44, ROOM_H / 2, zMidS + 0.076);
  southWall.add(sExtR);
  const sExtT = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.42, 0.02), exteriorWallMat);
  sExtT.position.set(0.40, 2.24, zMidS + 0.076);
  southWall.add(sExtT);

  // Birbirine sıfır çakışan kademeli kapı eşiği, dikey kasalar ve üst pervaz (0 titreme, 0 boşluk!)
  const doorSill = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.026, 0.184), walnutMat);
  doorSill.position.set(0.40, 0.014, zMidS); // y ∈ [0.001, 0.027] — zeminle Z-fighting yapmaz!
  southWall.add(doorSill);

  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 1.938, 0.174), trimMat);
  jambL.position.set(-0.085, 0.027 + 0.969, zMidS); // x ∈ [-0.142, -0.028], y ∈ [0.027, 1.965]
  southWall.add(jambL);
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 1.938, 0.174), trimMat);
  jambR.position.set(0.885, 0.027 + 0.969, zMidS);  // x ∈ [+0.828, +0.942], y ∈ [0.027, 1.965]
  southWall.add(jambR);

  const jambTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.082, 0.184), trimMat);
  jambTop.position.set(0.40, 1.965 + 0.041, zMidS); // y ∈ [1.965, 2.047] — dikey kasaların tam üstünde!
  southWall.add(jambTop);

  // Kasaların tam iç boşluğuna oturan ceviz kapı kanadı (y ∈ [0.027, 1.965], depth 0.062 -> 0 çakışma!)
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.938, 0.062), walnutMat);
  doorPanel.position.set(0.40, 0.027 + 0.969, zMidS);
  southWall.add(doorPanel);
  const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  doorHandle.position.set(0.06, 0.96, zMax - 0.02);
  southWall.add(doorHandle);
  group.add(southWall);

  // --- 7. TAVAN + KİREMİT ÇATI & TUĞLA BACA ---
  const ceilingGroup = new THREE.Group();
  const ceilSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.36, 0.12, ROOM_D + 0.36), ceilingMat);
  ceilSlab.position.set(0, ROOM_H + 0.06, zCenter);
  ceilingGroup.add(ceilSlab);

  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(3.45, 1.52, 4), houseRoofMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.06, 1.0, 0.94);
  mainRoof.position.set(0, ROOM_H + 0.86, zCenter);
  ceilingGroup.add(mainRoof);

  const eavesTrim = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.68, 0.10, ROOM_D + 0.68), walnutMat);
  eavesTrim.position.set(0, ROOM_H + 0.12, zCenter);
  ceilingGroup.add(eavesTrim);

  const houseChimney = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.38), chimneyMat);
  houseChimney.position.set(1.10, ROOM_H + 1.04, zMin + 0.76);
  ceilingGroup.add(houseChimney);
  group.add(ceilingGroup);

  // --- 8. KÖKTEN DALLI GERÇEKÇİ ÇİÇEKLİ SALON BİTKİSİ (YAPRAKLAR & ÇİÇEKLER TAM AYRI, KOYU TOPRAK GÖRÜNÜR!) ---
  const plantGrp = new THREE.Group();
  plantGrp.position.set(-1.42, 0, -0.96);

  // Oluklu seramik saksı + üst ağız halkası + açıkça görünen koyu saksı toprağı!
  const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.14, 0.32, 18), createPhysicalMat('#C87654', 0.68));
  potBody.position.set(0, 0.16, 0);
  plantGrp.add(potBody);
  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.022, 8, 22), createPhysicalMat('#D48462', 0.65));
  potRim.rotation.x = Math.PI / 2;
  potRim.position.set(0, 0.332, 0);
  plantGrp.add(potRim);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.18, 0.026, 18), createPhysicalMat('#3A281E', 0.96));
  soil.position.set(0, 0.322, 0);
  plantGrp.add(soil);

  // Alt/dış halkada YALNIZCA dışa kavisli yaprak dalları, üst/iç halkada YALNIZCA daha uzun çiçek sapları!
  // Böylece hiçbir yeşil yaprak hiçbir çiçeğin içine ASLA girmez!
  const stemMat = createPhysicalMat('#365D41', 0.78);
  const leafDarkMat = createPhysicalMat('#3E6F4B', 0.70);
  const leafBrightMat = createPhysicalMat('#528859', 0.68);
  const petalWhiteMat = createPhysicalMat('#FCF7EE', 0.62);
  const petalCoralMat = createPhysicalMat('#E47D6A', 0.62);
  const stamenMat = createPhysicalMat('#F2C258', 0.55);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.072, 0.035, 0.088, 0.135, 0, 0.205);
  leafShape.bezierCurveTo(-0.088, 0.135, -0.072, 0.035, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);

  // 8 dışa açılan yaprak dalı (alt katman: h = 0.16..0.22, dışa doğru açılı!)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.12;
    const h = 0.16 + (i % 2) * 0.055;
    const reach = 0.21 + (i % 2) * 0.045;
    const p0 = new THREE.Vector3(Math.cos(a) * 0.045, 0.33, Math.sin(a) * 0.045);
    const p1 = new THREE.Vector3(Math.cos(a) * reach * 0.52, 0.33 + h * 0.85, Math.sin(a) * reach * 0.52);
    const p2 = new THREE.Vector3(Math.cos(a) * reach, 0.33 + h, Math.sin(a) * reach);

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    plantGrp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0085, 6, false), stemMat));

    const lf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafDarkMat : leafBrightMat);
    lf.material.side = THREE.DoubleSide;
    lf.position.copy(p2);
    // Yaprak dışa doğru zarifçe eğilir (yukarı çiçeklere doğru DEĞİL!)
    lf.rotation.set(1.08, -a + Math.PI / 2, 0);
    plantGrp.add(lf);
  }

  // 5 uzun çiçek sapı (üst katman: h = 0.38..0.48, yaprakların tamamen ÜSTÜNDE açar -> 0 çakışma!)
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * Math.PI * 2;
    const h = 0.38 + (i % 3) * 0.045;
    const reach = 0.10 + (i % 2) * 0.045;
    const p0 = new THREE.Vector3(Math.cos(a) * 0.025, 0.33, Math.sin(a) * 0.025);
    const p1 = new THREE.Vector3(Math.cos(a) * reach * 0.45, 0.33 + h * 0.62, Math.sin(a) * reach * 0.45);
    const p2 = new THREE.Vector3(Math.cos(a) * reach, 0.33 + h, Math.sin(a) * reach);

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    plantGrp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.0075, 6, false), stemMat));

    const flGrp = new THREE.Group();
    flGrp.position.copy(p2);
    // Çiçekler dışa doğru hafifçe bakan zarif açıda
    flGrp.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);

    // Çanak yaprak (calyx)
    const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.026, 7), stemMat);
    calyx.rotation.x = Math.PI;
    calyx.position.set(0, -0.012, 0);
    flGrp.add(calyx);

    const pMat = i % 2 === 0 ? petalWhiteMat : petalCoralMat;
    for (let k = 0; k < 5; k++) {
      const pa = (k / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), pMat);
      pet.scale.set(1.22, 0.34, 0.86);
      pet.position.set(Math.cos(pa) * 0.030, 0.005, Math.sin(pa) * 0.030);
      pet.rotation.y = -pa;
      flGrp.add(pet);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), stamenMat);
    center.position.set(0, 0.010, 0);
    flGrp.add(center);
    plantGrp.add(flGrp);
  }
  group.add(plantGrp);

  // --- 9. ÇALIŞMA MASASI, EKLEMLİ LAMBA, BOĞAZİÇİLİDEN LAPTOP & CANLI DİJİTAL SAAT! ---
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.80), oakMat);
  deskTop.position.set(0.05, 0.77, 0.32); // Üst yüzey tam y = 0.80!
  group.add(deskTop);

  const drawerUnit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.74, 0.72), oakMat);
  drawerUnit.position.set(0.66, 0.37, 0.32);
  group.add(drawerUnit);
  [0.18, 0.40, 0.62].forEach((dy) => {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.025), brassMat);
    pull.position.set(0.66, dy, -0.045);
    group.add(pull);
  });

  [[-0.74, 0.0], [-0.74, 0.64]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.75, 10), darkMetalMat);
    leg.position.set(x, 0.375, z);
    group.add(leg);
  });

  // Sandalye (koltuk yüksekliği masaya tam ergonomik -> eller asla masanın içine girmez!)
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.075, 0.48), oakMat);
  chairSeat.position.set(-0.08, 0.51, -0.34);
  group.add(chairSeat);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.035, 0.42), createPhysicalMat('#D8C8B4', 0.85));
  cushion.position.set(-0.08, 0.56, -0.34);
  group.add(cushion);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.05), oakMat);
  chairBack.position.set(-0.08, 0.78, -0.56);
  group.add(chairBack);
  [[-0.28, -0.52], [0.12, -0.52], [-0.28, -0.16], [0.12, -0.16]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.51, 8), darkMetalMat);
    leg.position.set(x, 0.255, z);
    group.add(leg);
  });

  // Açık çizgili ders defteri (öğrencinin (+Z) bakışına göre 180° DÜZ — başlık üstte, yazılar soldan sağa!)
  const notebookGrp = new THREE.Group();
  notebookGrp.position.set(-0.10, 0.809, 0.22);
  notebookGrp.rotation.y = Math.PI; // Öğrenciye göre tam düz okuma yönü!
  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.32), createPhysicalMat('#466F68', 0.68));
  notebookGrp.add(bookCover);
  const pageMat = createPhysicalMat('#FFFFFF', 0.82, 0.0, { map: pageTex });
  [-1, 1].forEach((side) => {
    const pg = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.016, 0.29), pageMat);
    pg.position.set(side * 0.11, 0.014, 0);
    pg.rotation.z = -side * 0.04;
    notebookGrp.add(pg);
  });
  group.add(notebookGrp);

  // === ÖĞRENCİYE DOĞRUDAN BAKAN DİZÜSTÜ BİLGİSAYAR — "BUders Boğaziçiliden Özel Ders: Türevin Tanım Kuralları" ===
  // Öğrenci (-0.08, -0.28) konumunda +Z'ye bakıyor -> Laptop (+0.44, +0.34) konumundan TAM öğrenciye (-0.52, -0.62) bakar!
  const laptopGrp = new THREE.Group();
  laptopGrp.position.set(0.44, 0.806, 0.34);
  laptopGrp.rotation.y = Math.atan2(-0.08 - 0.44, -0.28 - 0.34); // Ekran ve klavye 100% öğrenciye dönük!

  const aluMat = createPhysicalMat('#C8CCD2', 0.30, 0.70);
  const keybMat = createPhysicalMat('#23262C', 0.72, 0.15);
  const lpBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.31), aluMat);
  laptopGrp.add(lpBase);
  const lpKeyb = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.005, 0.145), keybMat);
  lpKeyb.position.set(0, 0.009, -0.02);
  laptopGrp.add(lpKeyb);
  const lpPad = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.004, 0.075), createPhysicalMat('#9BA0A8', 0.4, 0.5));
  lpPad.position.set(0, 0.009, 0.095);
  laptopGrp.add(lpPad);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.008, -0.15);
  lidPivot.rotation.x = -0.22;
  const lpLid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.295, 0.012), aluMat);
  lpLid.position.set(0, 0.148, 0);
  lidPivot.add(lpLid);
  const lpBezel = new THREE.Mesh(new THREE.BoxGeometry(0.445, 0.28, 0.004), keybMat);
  lpBezel.position.set(0, 0.148, 0.006);
  lidPivot.add(lpBezel);
  const lpScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.424, 0.265),
    new THREE.MeshBasicMaterial({ map: ytTurevTex })
  );
  lpScreen.position.set(0, 0.148, 0.0095);
  lpScreen.userData.inspectId = 'laptop';
  lpLid.userData.inspectId = 'laptop';
  lpBase.userData.inspectId = 'laptop';
  inspectableTargets.push(lpScreen, lpLid, lpBase);
  lidPivot.add(lpScreen);
  laptopGrp.add(lidPivot);
  group.add(laptopGrp);

  // === MASA ÜSTÜ CANLI DİJİTAL SAAT (Siteye giren kişinin gerçek saati!) ===
  const digiCanvas = document.createElement('canvas');
  digiCanvas.width = 256;
  digiCanvas.height = 112;
  const digiCtx = digiCanvas.getContext('2d');
  const digiTex = new THREE.CanvasTexture(digiCanvas);
  digiTex.colorSpace = THREE.SRGBColorSpace;
  let lastDigiSec = -1;

  function updateDigitalClock(now) {
    const sec = now.getSeconds();
    if (sec === lastDigiSec) return;
    lastDigiSec = sec;
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(sec).padStart(2, '0');
    const days = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const dateStr = `${days[now.getDay()]} · ${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;

    digiCtx.fillStyle = '#11151B';
    digiCtx.fillRect(0, 0, 256, 112);
    digiCtx.strokeStyle = '#2A3340';
    digiCtx.lineWidth = 4;
    digiCtx.strokeRect(4, 4, 248, 104);

    digiCtx.fillStyle = '#FFBE55';
    digiCtx.font = 'bold 46px "JetBrains Mono", monospace';
    digiCtx.textAlign = 'center';
    digiCtx.textBaseline = 'middle';
    digiCtx.fillText(`${hh}:${mm}:${ss}`, 128, 50);

    digiCtx.fillStyle = '#8CA4BA';
    digiCtx.font = '600 16px "Plus Jakarta Sans", Arial, sans-serif';
    digiCtx.fillText(dateStr, 128, 88);
    digiTex.needsUpdate = true;
  }
  updateDigitalClock(new Date());

  const deskClockGrp = new THREE.Group();
  deskClockGrp.position.set(-0.42, 0.854, 0.48);
  // Laptop ekranıyla aynı 3/4 açıda hem öğrenciye hem izleyiciye net okunur!
  deskClockGrp.rotation.y = Math.PI - 1.02;
  const dcBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.108, 0.072), walnutMat);
  deskClockGrp.add(dcBody);
  const dcBezel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.092, 0.006), darkMetalMat);
  dcBezel.position.set(0, 0, 0.037);
  deskClockGrp.add(dcBezel);
  const dcScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.208, 0.082),
    new THREE.MeshBasicMaterial({ map: digiTex })
  );
  dcScreen.position.set(0, 0, 0.042);
  deskClockGrp.add(dcScreen);
  group.add(deskClockGrp);

  // Sıcak kahve kupası + buhar (laptobun önünü kapatmayacak şekilde sağ köşede!)
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.095, 14), createPhysicalMat('#EFE7DC', 0.42));
  mug.position.set(0.24, 0.848, 0.04);
  group.add(mug);

  const steamWisps = [];
  for (let i = 0; i < 3; i++) {
    const wisp = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 8, 6),
      new THREE.MeshBasicMaterial({ color: '#FFF8EF', transparent: true, opacity: 0.24, depthWrite: false })
    );
    wisp.userData.offset = i * 0.33;
    group.add(wisp);
    steamWisps.push(wisp);
  }

  // === EKLEMLERİ TAM BİRLEŞİK, SIFIR AYRIKLIKLI MİMAR MASA LAMBASI! ===
  function addLampStrut(pA, pB, rad, mat) {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 10), mat);
    cyl.position.copy(mid);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(cyl);
  }

  const lp0 = new THREE.Vector3(-0.66, 0.822, 0.44);
  const lp1 = new THREE.Vector3(-0.70, 1.09, 0.46);
  const lp2 = new THREE.Vector3(-0.46, 1.27, 0.36);
  const lp3 = new THREE.Vector3(-0.41, 1.21, 0.34);

  // Ağır taban + alt pivot + eklem küreleri + kesintisiz bağlı kollar!
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.026, 18), darkMetalMat);
  lampBase.position.set(lp0.x, 0.813, lp0.z);
  group.add(lampBase);

  [lp0, lp1, lp2].forEach((pt, idx) => {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.022 : 0.018, 10, 8), brassMat);
    joint.position.copy(pt);
    group.add(joint);
  });

  // Çift paralel alt mimar kolu + üst kol + başlık boynu (0 mm boşluk!)
  addLampStrut(lp0.clone().add(new THREE.Vector3(0, 0, -0.012)), lp1.clone().add(new THREE.Vector3(0, 0, -0.012)), 0.0085, darkMetalMat);
  addLampStrut(lp0.clone().add(new THREE.Vector3(0, 0, 0.012)), lp1.clone().add(new THREE.Vector3(0, 0, 0.012)), 0.0085, darkMetalMat);
  addLampStrut(lp1, lp2, 0.011, darkMetalMat);
  addLampStrut(lp2, lp3, 0.013, brassMat);

  // Bakır abajur başlığı (lp3 ucuna tam vidalı!) + sıcak ampul
  const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.055, 14), brassMat);
  shadeCap.position.copy(lp3);
  shadeCap.rotation.z = 0.55;
  group.add(shadeCap);

  const shadeMat = createPhysicalMat('#C9633B', 0.42, 0.25);
  shadeMat.side = THREE.DoubleSide;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.13, 20, 1, true), shadeMat);
  shade.position.set(lp3.x + 0.045, lp3.y - 0.055, lp3.z - 0.015);
  shade.rotation.z = 0.55;
  group.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#FFEAB5' })
  );
  bulb.position.set(lp3.x + 0.045, lp3.y - 0.072, lp3.z - 0.015);
  group.add(bulb);

  const _camLocal = new THREE.Vector3();
  const _wHand = new THREE.Vector3();
  const _dCollar = new THREE.Vector3();

  const focusPresets = {
    overview: {
      // Kapalı oda duvarlarının tam içinde, masayı, laptopu, kitaplığı ve panoyu net gören kadraj
      position: [1.46, 1.54, 1.50],
      target: [-0.08, 0.90, 0.08]
    },
    laptop: {
      // Laptop ekranının tam karşısında, ders içeriğini cam gibi net gösteren yakın kadraj
      position: [0.18, 1.08, 0.04],
      target: [0.55, 0.96, 0.47]
    },
    bookshelf: {
      // Yazılım & Matematik kitaplığının tam karşısında, tüm kitap isimlerini net okutan yakın kadraj
      position: [0.46, 1.12, -0.56],
      target: [1.62, 1.12, -0.56]
    },
    corkboard: {
      // Fizik, Matematik ve Beyin Biyolojisi ders notlarının tam karşısında yakın kadraj
      position: [0.76, 1.32, 0.74],
      target: [1.62, 1.32, 0.74]
    }
  };

  return {
    group,
    cameraPreset: focusPresets.overview,
    focusPresets,
    inspectableTargets,
    zoomProfile: {
      minDistance: 0.28,
      maxDistance: 3.15,
      enablePan: false,
      zoomSpeed: 0.95,
      minPolarAngle: 0.40,
      maxPolarAngle: Math.PI * 0.56,
      // Kapalı oda kamera kilidi: mouse zoom out ile evin duvarları dışına çıkılamaz!
      bounds: {
        minX: -1.62,
        maxX: 1.62,
        minY: 0.42,
        maxY: 2.18,
        minZ: -1.18,
        maxZ: 1.58
      }
    },
    lightConfig: {
      a: { color: '#FFD08A', intensity: 1.85, distance: 4.8, decay: 1.6, pos: [-0.30, 1.12, 0.30] },
      b: { color: '#FFF3DA', intensity: 1.15, distance: 6.0, decay: 1.5, pos: [-1.40, 1.48, winZ] }
    },
    update(ch, delta, t, _audioEnergy, opacity) {
      // Tüm 4 oda duvarı ve tavan daima kapalı kalır — yalnızca pencereden dışarıya bakılır!

      // === CANLI GERÇEK SAATLER (Hem analog duvar saati hem dijital masa saati!) ===
      const now = new Date();
      const secs = now.getSeconds() + now.getMilliseconds() * 0.001;
      const mins = now.getMinutes() + secs / 60;
      const hrs = (now.getHours() % 12) + mins / 60;
      hourHandPivot.rotation.z = -(hrs / 12) * Math.PI * 2;
      minuteHandPivot.rotation.z = -(mins / 60) * Math.PI * 2;
      secondHandPivot.rotation.z = -(secs / 60) * Math.PI * 2;
      updateDigitalClock(now);

      // === ÖĞRENCİ OTURUŞU: ELLER VE KALEM MASANIN TAM ÜSTÜNDE (0 mm İÇİNE GİRME!) ===
      const p = ch.parts;
      ch.root.position.set(-0.08, 0, -0.28);
      ch.root.rotation.set(0, 0, 0);

      p.hips.position.set(0, 0.62, 0);
      p.torso.rotation.set(0.15 + Math.sin(t * 1.0) * 0.01, 0, 0);
      p.headPivot.rotation.set(0.28 + Math.sin(t * 0.85) * 0.02, Math.sin(t * 1.1) * 0.14, 0);

      p.leftLeg.hip.rotation.set(-1.46, 0.05, 0);
      p.leftLeg.knee.rotation.set(1.46, 0, 0);
      p.leftLeg.foot.rotation.set(0, 0, 0);
      p.rightLeg.hip.rotation.set(-1.46, -0.05, 0);
      p.rightLeg.knee.rotation.set(1.46, 0, 0);
      p.rightLeg.foot.rotation.set(0, 0, 0);

      // Sol kol (izleyiciye göre sol, -X tarafı) avuç aşağı defteri sabitleyip tutar!
      p.leftArm.shoulder.rotation.set(-0.56, 0.12, -0.14);
      p.leftArm.elbow.rotation.set(-0.98, 0, 0.18);
      p.leftArm.setHandPose?.('deskRest', 1.0);

      // Sağ kol (+X tarafı) masanın ÜSTÜNDE kalemi üçlü anatomik kavrayışla zarifçe yazdırır!
      const writeWave = Math.sin(t * 4.6) * 0.038;
      p.rightArm.shoulder.rotation.set(-0.58 + writeWave * 0.3, -0.14, 0.14);
      p.rightArm.elbow.rotation.set(-0.98 + writeWave, 0, -0.22 + Math.cos(t * 2.8) * 0.035);
      p.rightArm.setHandPose?.('pen', 1.0);

      // Kalem doğrudan rightArm.hand üçlü parmak yuvasında -> silgi başparmak sırtından dışa-yukarı çıkar, kıyafete ve deftere ASLA girmez!
      p.pencil.position.set(0.022, -0.044, 0.014);
      p.pencil.rotation.set(-0.98 + writeWave * 0.45, 0, -0.44);

      // === DIŞARIDAKİ SOKAKTA YÜRÜYEN KÖPEK GEZDİRİCİ & KOMŞU ===
      const dwZ = ((t * 0.55 + 8.0) % 16.0) - 8.0;
      const dwStride = Math.sin(t * 4.2);
      dogWalker.root.position.set(-4.65, -0.26, dwZ);
      dogWalker.root.rotation.y = 0;
      const dp = dogWalker.parts;
      dp.leftLeg.hip.rotation.x = dwStride * 0.42;
      dp.rightLeg.hip.rotation.x = -dwStride * 0.42;
      dp.leftArm.shoulder.rotation.set(-dwStride * 0.35, 0, -0.06);
      dp.leftArm.setHandPose?.('relaxed', 1.0);
      dp.rightArm.shoulder.rotation.set(-0.52, 0, 0.12);
      dp.rightArm.elbow.rotation.set(-0.35, 0, 0);
      dp.rightArm.setHandPose?.('grip', 1.0);

      const dogTrot = Math.sin(t * 8.5);
      walkerDog.root.position.set(-4.42 + Math.sin(t * 1.4) * 0.06, -0.26 + Math.abs(Math.cos(t * 8.5)) * 0.025, dwZ + 0.78);
      walkerDog.root.rotation.y = Math.cos(t * 1.4) * 0.08;
      walkerDog.parts.tailPivot.rotation.z = Math.sin(t * 12) * 0.45;
      walkerDog.parts.legs[0].rotation.x = dogTrot * 0.52;
      walkerDog.parts.legs[3].rotation.x = dogTrot * 0.52;
      walkerDog.parts.legs[1].rotation.x = -dogTrot * 0.52;
      walkerDog.parts.legs[2].rotation.x = -dogTrot * 0.52;

      // Tasma ipini kişinin sağ elinden köpeğin tasmasına ger!
      _wHand.set(-4.45, 0.62, dwZ + 0.25);
      _dCollar.set(walkerDog.root.position.x, 0.08, walkerDog.root.position.z + 0.10);
      const lPos = leashLine.geometry.getAttribute('position');
      lPos.setXYZ(0, _wHand.x, _wHand.y, _wHand.z);
      lPos.setXYZ(1, _dCollar.x, _dCollar.y, _dCollar.z);
      lPos.needsUpdate = true;

      // Karşı kaldırımda ters yöne yürüyen komşu
      const nsZ = 8.0 - ((t * 0.48 + 3.0) % 16.0);
      const nsStride = Math.sin(t * 3.8);
      neighborStroller.root.position.set(-9.55, -0.26, nsZ);
      neighborStroller.root.rotation.y = Math.PI;
      neighborStroller.parts.leftLeg.hip.rotation.x = nsStride * 0.40;
      neighborStroller.parts.rightLeg.hip.rotation.x = -nsStride * 0.40;
      neighborStroller.parts.leftArm.shoulder.rotation.x = -nsStride * 0.32;
      neighborStroller.parts.rightArm.shoulder.rotation.x = nsStride * 0.32;

      for (const c of outdoorCanopies) {
        c.rotation.z = Math.sin(t * 1.05 + c.userData.phase) * 0.022;
      }

      for (const w of steamWisps) {
        const prog = (t * 0.38 + w.userData.offset) % 1;
        w.position.set(0.24 + Math.sin(t * 2.2 + w.userData.offset * 6) * 0.016, 0.91 + prog * 0.16, 0.04);
        w.scale.setScalar(0.6 + prog * 1.0);
        w.material.opacity = Math.sin(prog * Math.PI) * 0.22 * opacity;
      }
    }
  };
}
