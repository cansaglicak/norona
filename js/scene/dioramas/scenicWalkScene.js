/**
 * scenicWalkScene.js
 * ------------------------------------------------------------
 * BOLU GÖLCÜK TABİAT PARKI — HUZURLU DAĞ GÖLÜ & ÇAM ORMANI KIYI YÜRÜYÜŞÜ:
 *  - Şelale veya dik uçurum YOK! Geniş, durgun, zümrüt-turkuaz renkli
 *    doğal Bolu Gölcük Gölü tam yürüyüş yolunun YANINDAN uzanır!
 *  - Karşı kıyıda Bolu Gölcük'ün ikonik ahşap Devlet Konukevi (Göl Evi),
 *    ahşap göl iskelesi, suda hafifçe sallanan sandal ve arkada sık Bolu
 *    karaçam / köknar ormanı yükselir!
 *  - ~68 metre uzunluğunda, gölün tüm çevresini saran kesintisiz doğal kıyı
 *    yürüyüş parkuru, rustik ahşap kıyı korkulukları, göl manzaralı banklar,
 *    piknik masaları, sıcak park fenerleri, suda süzülen kuğular, nilüferler
 *    ve dış orman yoluna bağlanan ahşap park giriş kemeri!
 *  - Intel UHD 630 dostu: InstancedMesh çam ormanı + hafif tek geçişli göl suyu -> 60 FPS!
 */

import * as THREE from 'three';
import {
  createPhysicalMat,
  createCobblePathTexture,
  createRiverWaterTexture,
  createGoldenSkyPanoramaTexture,
  createMeadowGrassTexture,
  createRoofTileTexture
} from './dioramaMaterials.js?v=v22';
import { buildQuirkyCompanion } from '../characterBuilder.js?v=v20';

export function buildScenicWalkScene() {
  const group = new THREE.Group();
  group.name = 'scene_walk';

  const cobbleTex = createCobblePathTexture();
  const lakeTex = createRiverWaterTexture();
  lakeTex.repeat.set(6, 4);
  const skyTex = createGoldenSkyPanoramaTexture();
  const meadowTex = createMeadowGrassTexture();
  const roofTex = createRoofTileTexture();

  const terrainMat = createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: meadowTex });
  const pathMat = createPhysicalMat('#FFFFFF', 0.85, 0.0, { map: cobbleTex });
  const woodMat = createPhysicalMat('#865C3E', 0.78, 0.02);
  const woodDarkMat = createPhysicalMat('#5B3D28', 0.82, 0.02);
  const chaletTimberMat = createPhysicalMat('#A8774E', 0.76, 0.02);
  const chaletRoofMat = createPhysicalMat('#FFFFFF', 0.82, 0.02, { map: roofTex });
  const stoneMat = createPhysicalMat('#8A857C', 0.86, 0.02);
  const trunkMat = createPhysicalMat('#563C2B', 0.88, 0.0);
  const boluPineDark = createPhysicalMat('#254B37', 0.84, 0.0);
  const boluPineMid = createPhysicalMat('#346346', 0.84, 0.0);
  const boluPineLight = createPhysicalMat('#477A54', 0.82, 0.0);
  const beechMatA = createPhysicalMat('#668A52', 0.82, 0.0);
  const beechMatB = createPhysicalMat('#9A8B4B', 0.82, 0.0); // Hafif sıcak Bolu sonbahar dokunuşu!
  const reedMat = createPhysicalMat('#4F7344', 0.84, 0.0);
  const lilyMat = createPhysicalMat('#3E734B', 0.72, 0.0);
  const lotusMat = createPhysicalMat('#F7D7DF', 0.65, 0.0);
  const lampMetalMat = createPhysicalMat('#252A30', 0.42, 0.55);
  const warmWinMat = new THREE.MeshBasicMaterial({ color: '#FFE0A3' });
  const lampOrbMat = new THREE.MeshBasicMaterial({ color: '#FFE6B2' });

  // --- 1. 360° ALTIN SAAT BOLU DAĞ GÖKYÜZÜ KUBBESİ ---
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(118, 36, 20),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  skyDome.position.set(0, 2.5, 0);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // --- 2. BOLU GÖLCÜK DOĞAL GÖL ÇANAĞI & YUMUŞAK ORMANLI TEPELER (ŞELALE & DİK YAR YOK!) ---
  const LAKE_CZ = -3.6;
  const LAKE_RX = 13.4;
  const LAKE_RZ = 5.0;

  function lakeNormalizedDist(x, z) {
    const waveZ = Math.sin(x * 0.21) * 0.72;
    const waveX = Math.cos(z * 0.28) * 0.45;
    const nx = (x + waveX) / LAKE_RX;
    const nz = (z - LAKE_CZ + waveZ) / LAKE_RZ;
    return Math.hypot(nx, nz);
  }

  function getTerrainHeight(x, z) {
    const ld = lakeNormalizedDist(x, z);

    // 1. Sakin, yumuşak eğimli göl kıyısı ve çanağı (su seviyesi y = -0.06 -> sıfır dik uçurum!)
    if (ld < 1.06) {
      const depth = 1.0 - THREE.MathUtils.smoothstep(ld, 0.72, 1.06);
      return -0.82 * depth;
    }

    // 2. Göl çevresinde geniş, düz çim yürüyüş alanı -> uzakta yumuşak Bolu çam tepeleri!
    const distFromCenter = Math.hypot(x * 0.78, (z - LAKE_CZ) * 1.08);
    const outerSlope = THREE.MathUtils.smoothstep(distFromCenter, 17.5, 32.0);
    const northBackdrop = THREE.MathUtils.smoothstep(-z, 13.5, 29.0) * 1.6;
    const gentleRolls =
      Math.sin(x * 0.14 + z * 0.11) * 0.85 +
      Math.cos(x * 0.09 - z * 0.16) * 0.95;

    return Math.max(0, outerSlope * (2.6 + gentleRolls) + northBackdrop);
  }

  const terrainGeo = new THREE.PlaneGeometry(82, 82, 92, 92);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tPos.setY(i, getTerrainHeight(tPos.getX(i), tPos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  group.add(new THREE.Mesh(terrainGeo, terrainMat));

  // --- 3. DURGUN ZÜMRÜT-TURKUAZ BOLU GÖLCÜK SUYU (Yumuşak parıltılı ayna göl!) ---
  const waterMat = new THREE.MeshStandardMaterial({
    map: lakeTex,
    color: new THREE.Color('#388E8A'),
    roughness: 0.14,
    metalness: 0.18,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: 0.92
  });
  const lakePlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), waterMat);
  lakePlane.rotation.x = -Math.PI / 2;
  lakePlane.position.set(0, -0.06, LAKE_CZ);
  group.add(lakePlane);

  // --- 4. GÖLÜN TAM YANINDAN GEÇEN ~68 METRELİK KESİNTİSİZ KIYI YÜRÜYÜŞ PARKURU ---
  // Tüm noktalar gölün kuru, düz yeşil kıyısında (lakeNormalizedDist >= 1.18) ilerler!
  const trailPoints = [
    new THREE.Vector3(-12.2, 0.04, 2.8),  // Güney-Batı göl kenarı
    new THREE.Vector3(-5.8, 0.04, 3.2),   // Ön ana göl yürüyüş koridoru (göl hemen sağında/arkasında!)
    new THREE.Vector3(0.4, 0.04, 2.9),    // Tam Gölcük Göl Evi manzarası karşısı!
    new THREE.Vector3(6.8, 0.04, 2.4),    // Güney-Doğu kıyı yürüyüşü
    new THREE.Vector3(12.6, 0.04, 1.3),   // Doğu koyu dönüşü
    new THREE.Vector3(16.2, 0.04, -3.2),  // Doğu çam ormanı kıyısı
    new THREE.Vector3(14.8, 0.04, -8.2),  // Kuzey-Doğu kıyı virajı
    new THREE.Vector3(8.5, 0.04, -11.4),  // Kuzey göl yolu (Göl Evi'nin arkasından geçer!)
    new THREE.Vector3(-1.4, 0.04, -13.6), // Göl Evi arkası çam koridoru
    new THREE.Vector3(-10.8, 0.04, -11.2),// Kuzey-Batı göl kıyısı
    new THREE.Vector3(-16.2, 0.04, -6.2), // Batı çamlık gezinti yolu
    new THREE.Vector3(-16.2, 0.04, -0.8)  // Park giriş meydanına dönüş
  ];
  const trailCurve = new THREE.CatmullRomCurve3(trailPoints, true, 'centripetal', 0.48);

  // Doğal taş kaplamalı yürüyüş yolu (InstancedMesh)
  const PATH_SAMPLES = 220;
  const stoneStepGeo = new THREE.BoxGeometry(0.48, 0.04, 1.24);
  const pathInst = new THREE.InstancedMesh(stoneStepGeo, pathMat, PATH_SAMPLES);
  const dummy = new THREE.Object3D();
  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();

  for (let i = 0; i < PATH_SAMPLES; i++) {
    const u = i / PATH_SAMPLES;
    trailCurve.getPointAt(u, _pt);
    trailCurve.getTangentAt(u, _tan);
    const ty = Math.max(0.02, getTerrainHeight(_pt.x, _pt.z));
    dummy.position.set(_pt.x, ty + 0.02, _pt.z);
    dummy.rotation.set(0, Math.atan2(_tan.x, _tan.z) + Math.PI / 2, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pathInst.setMatrixAt(i, dummy.matrix);
  }
  pathInst.instanceMatrix.needsUpdate = true;
  group.add(pathInst);

  // Rustik Bolu ahşap kıyı korkuluğu (Güney kıyı yolu ile göl kenarı arasında, manzarayı kapatmaz!)
  const railPostPositions = [];
  for (let x = -11.0; x <= 11.0; x += 2.2) {
    // İskele/bank bakış noktalarında küçük doğal boşluk bırak
    if (Math.abs(x + 2.2) < 1.3) continue;
    const rz = 2.05 - Math.sin(x * 0.21) * 0.55;
    if (lakeNormalizedDist(x, rz) > 1.07) {
      railPostPositions.push([x, rz]);
    }
  }
  const railPostGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.72, 7);
  railPostPositions.forEach(([rx, rz], idx) => {
    const post = new THREE.Mesh(railPostGeo, woodDarkMat);
    post.position.set(rx, 0.36, rz);
    group.add(post);
    if (idx > 0) {
      const [px, pz] = railPostPositions[idx - 1];
      const dist = Math.hypot(rx - px, rz - pz);
      if (dist < 2.6) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, dist, 6), woodMat);
        bar.position.set((rx + px) * 0.5, 0.62, (rz + pz) * 0.5);
        bar.rotation.z = Math.PI / 2;
        bar.rotation.y = -Math.atan2(rz - pz, rx - px);
        group.add(bar);
      }
    }
  });

  // --- 5. ANAKARA ORMAN BAĞLANTI YOLU & AHŞAP "GÖLCÜK TABİAT PARKI" GİRİŞ KEMERİ ---
  const entryRoad = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.045, 1.75), pathMat);
  entryRoad.position.set(-23.0, 0.04, -1.2);
  group.add(entryRoad);

  const gateGrp = new THREE.Group();
  gateGrp.position.set(-18.2, 0.02, -1.2);
  gateGrp.rotation.y = Math.PI / 2;
  [-1.12, 1.12].forEach((gx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 0.18), woodDarkMat);
    post.position.set(gx, 1.225, 0);
    gateGrp.add(post);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, 0.32), stoneMat);
    base.position.set(gx, 0.225, 0);
    gateGrp.add(base);
  });
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.24, 0.22), woodMat);
  gateBeam.position.set(0, 2.40, 0);
  gateGrp.add(gateBeam);
  const gateRoof = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.14, 0.68), chaletRoofMat);
  gateRoof.position.set(0, 2.58, 0);
  gateGrp.add(gateRoof);
  group.add(gateGrp);

  // --- 6. İKONİK BOLU GÖLCÜK AHŞAP GÖL EVİ (DEVLET KONUKEVİ) + KARŞI İSKELE & SANDAL! ---
  const chalet = new THREE.Group();
  chalet.position.set(-1.6, 0.0, -10.5);

  // Taş subasman temeli
  const cPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.55, 3.3), stoneMat);
  cPlinth.position.set(0, 0.275, 0);
  chalet.add(cPlinth);

  // Zemin ve üst ahşap kat gövdesi
  const cLower = new THREE.Mesh(new THREE.BoxGeometry(4.55, 1.65, 3.05), chaletTimberMat);
  cLower.position.set(0, 1.375, 0);
  chalet.add(cLower);

  // Yatay ahşap kütük/kat silmesi ve göl manzaralı ön balkon
  const cBelt = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.14, 3.25), woodDarkMat);
  cBelt.position.set(0, 2.22, 0);
  chalet.add(cBelt);

  const cBalcony = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.10, 0.85), woodMat);
  cBalcony.position.set(0, 2.18, 1.85);
  chalet.add(cBalcony);
  [-1.48, -0.5, 0.5, 1.48].forEach((bx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.15, 0.11), woodDarkMat);
    col.position.set(bx, 1.10, 2.20);
    chalet.add(col);
  });
  const cRail = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.08, 0.08), woodDarkMat);
  cRail.position.set(0, 2.74, 2.22);
  chalet.add(cRail);

  // Üst çatı katı üçgen alınlığı & Bolu Gölcük'ün ikonik dik kırma ahşap çatısı!
  const cUpper = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.35, 2.6), chaletTimberMat);
  cUpper.position.set(0, 2.88, 0);
  chalet.add(cUpper);

  const roofSlopeGeo = new THREE.BoxGeometry(5.35, 0.16, 2.85);
  const roofFront = new THREE.Mesh(roofSlopeGeo, chaletRoofMat);
  roofFront.position.set(0, 3.62, 1.10);
  roofFront.rotation.x = 0.62;
  chalet.add(roofFront);
  const roofBack = new THREE.Mesh(roofSlopeGeo, chaletRoofMat);
  roofBack.position.set(0, 3.62, -1.10);
  roofBack.rotation.x = -0.62;
  chalet.add(roofBack);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(5.42, 0.18, 0.22), woodDarkMat);
  ridge.position.set(0, 4.46, 0);
  chalet.add(ridge);

  // Taş şömine bacası
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.55, 0.55), stoneMat);
  chimney.position.set(1.45, 4.25, -0.45);
  chalet.add(chimney);

  // Sıcak ışıklı ahşap çerçeveli göl evi pencereleri (ön cephe + üst kat balkonu)
  [[-1.35, 1.38], [0, 1.38], [1.35, 1.38], [-0.85, 2.90], [0.85, 2.90]].forEach(([wx, wy]) => {
    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 0.08), woodDarkMat);
    wFrame.position.set(wx, wy, wy > 2.2 ? 1.31 : 1.53);
    chalet.add(wFrame);
    const wGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), warmWinMat);
    wGlass.position.set(wx, wy, wy > 2.2 ? 1.36 : 1.58);
    chalet.add(wGlass);
  });
  group.add(chalet);

  // Göl Evi önü ahşap iskele (kıyıdan gölün içine uzanır!) + Güney kıyı seyir iskelesi!
  function buildPier(x, z, dirZ, len = 2.6) {
    const pGrp = new THREE.Group();
    pGrp.position.set(x, 0.04, z);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, len), woodMat);
    deck.position.set(0, 0.04, dirZ * (len * 0.5));
    pGrp.add(deck);
    [0.25, len * 0.55, len - 0.2].forEach((d) => {
      [-0.55, 0.55].forEach((px) => {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 7), woodDarkMat);
        pile.position.set(px, -0.35, dirZ * d);
        pGrp.add(pile);
      });
    });
    group.add(pGrp);
  }
  buildPier(-1.6, -8.5, 1, 2.3);  // Göl Evi önü iskelesi
  buildPier(-2.2, 1.8, -1, 2.2);  // Yürüyüş yolundan göle uzanan seyir iskelesi

  // Suda huzurla sallanan ahşap sandal (Göl Evi iskelesinin yanında!)
  const rowboat = new THREE.Group();
  rowboat.position.set(0.85, -0.03, -6.2);
  rowboat.rotation.y = 0.45;
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.38, 10), woodMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.60, 1.0, 1.25);
  rowboat.add(hull);
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.52), woodDarkMat);
  bSeat.position.set(0, 0.09, 0);
  rowboat.add(bSeat);
  group.add(rowboat);

  // --- 7. GÖLDE SÜZÜLEN 2 BEYAZ KUĞU (Gölcük'e canlılık & huzur katar!) ---
  const whiteSwanMat = createPhysicalMat('#FAF8F5', 0.55, 0.0);
  const beakMat = createPhysicalMat('#E58A3C', 0.55, 0.0);
  const swans = [];

  function buildSwan() {
    const s = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), whiteSwanMat);
    body.scale.set(0.85, 0.65, 1.35);
    body.position.set(0, 0.06, 0);
    s.add(body);
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.10, 0.16),
      new THREE.Vector3(0, 0.26, 0.22),
      new THREE.Vector3(0, 0.36, 0.16),
      new THREE.Vector3(0, 0.35, 0.24)
    ]);
    s.add(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.032, 6, false), whiteSwanMat));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), whiteSwanMat);
    head.position.set(0, 0.35, 0.24);
    s.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.34, 0.30);
    s.add(beak);
    return s;
  }

  [
    { cx: 3.4, cz: -3.2, rx: 2.6, rz: 1.4, speed: 0.22, phase: 0 },
    { cx: -4.8, cz: -2.6, rx: 2.2, rz: 1.2, speed: -0.19, phase: 2.4 }
  ].forEach((sw) => {
    const mesh = buildSwan();
    mesh.position.set(sw.cx, -0.05, sw.cz);
    group.add(mesh);
    swans.push({ mesh, ...sw });
  });

  // --- 8. GÖL MANZARALI BANKLAR, PİKNİK MASALARI & SICAK PARK FENERLERİ ---
  function addParkBench(x, z, rotY) {
    const b = new THREE.Group();
    b.position.set(x, 0.02, z);
    b.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.048, 0.30), woodMat);
    seat.position.set(0, 0.32, 0);
    b.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.26, 0.042), woodMat);
    back.position.set(0, 0.49, -0.14);
    back.rotation.x = -0.14;
    b.add(back);
    [-0.38, 0.38].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.26), lampMetalMat);
      leg.position.set(lx, 0.16, 0);
      b.add(leg);
    });
    group.add(b);
  }
  addParkBench(-6.8, 4.35, Math.PI);
  addParkBench(3.8, 4.15, Math.PI);
  addParkBench(10.8, 2.75, Math.PI * 0.88);
  addParkBench(8.2, -10.1, 0);

  // Bolu Gölcük piknik masaları (ağaçların altında, yürüyüş yolunun gerisinde!)
  [[-9.5, 5.8, 0.12], [8.5, 5.2, -0.15]].forEach(([px, pz, rot]) => {
    const pt = new THREE.Group();
    pt.position.set(px, 0.02, pz);
    pt.rotation.y = rot;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.72), woodMat);
    top.position.set(0, 0.66, 0);
    pt.add(top);
    [-0.55, 0.55].forEach((bz) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.24), woodMat);
      seat.position.set(0, 0.38, bz);
      pt.add(seat);
    });
    [-0.48, 0.48].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.96), woodDarkMat);
      leg.position.set(lx, 0.33, 0);
      pt.add(leg);
    });
    group.add(pt);
  });

  // Sıcak park fenerleri
  [
    [-8.6, 4.15],
    [-1.0, 4.15],
    [6.4, 3.85],
    [13.4, 2.0],
    [14.6, -7.2],
    [4.8, -11.4],
    [-7.8, -11.4],
    [-14.8, -2.5]
  ].forEach(([lx, lz]) => {
    const lp = new THREE.Group();
    lp.position.set(lx, Math.max(0.02, getTerrainHeight(lx, lz)), lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.042, 2.15, 7), lampMetalMat);
    pole.position.set(0, 1.07, 0);
    lp.add(pole);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), lampOrbMat);
    globe.position.set(0, 2.18, 0);
    lp.add(globe);
    group.add(lp);
  });

  // --- 9. INSTANCEDMESH BOLU KARAÇAM & KÖKNAR ORMANI, NİLÜFERLER & KIYI SAZLIKLARI (60 FPS!) ---
  const pinePositions = [];
  const beechPositions = [];

  // Kıyıya ve Göl Evi arkasına yoğun, doğal Bolu çam ormanı ör!
  for (let i = 0; i < 195; i++) {
    const ang = (i * 2.39996) % (Math.PI * 2);
    const rad = 7.0 + (i / 195) * 26.5;
    const x = Math.cos(ang) * rad * 1.18;
    const z = LAKE_CZ + Math.sin(ang) * rad * 0.92;

    // Gölün içine ağaç koyma
    if (lakeNormalizedDist(x, z) < 1.14) continue;
    // Göl Evi önü/üzerini açık tut (arkasına ve yanlarına sık çamlar gelsin!)
    if (Math.abs(x + 1.6) < 3.6 && z > -12.6 && z < -8.0) continue;
    // Yürüyüş yoluna çok yakın ağaç koyma (tüm yol koridoru açık kalsın!)
    let tooCloseToTrail = false;
    for (let s = 0; s < 36; s++) {
      trailCurve.getPointAt(s / 36, _pt);
      if (Math.hypot(x - _pt.x, z - _pt.z) < 2.2) {
        tooCloseToTrail = true;
        break;
      }
    }
    if (tooCloseToTrail) continue;
    // Giriş yolu koridorunu açık tut
    if (Math.abs(z + 1.2) < 2.3 && x < -15.5) continue;
    // Ön kamera bakış açısını (Güney-orta) tamamen açık tut!
    if (z > 4.2 && z < 14.5 && Math.abs(x - 1.5) < 6.8) continue;
    // Piknik masalarına ağaç koyma
    if (Math.hypot(x + 9.5, z - 5.8) < 2.4 || Math.hypot(x - 8.5, z - 5.2) < 2.4) continue;

    const by = getTerrainHeight(x, z);
    const sc = 0.95 + (i % 5) * 0.24;
    if (i % 5 === 0) beechPositions.push([x, by, z, sc]);
    else pinePositions.push([x, by, z, sc]);
  }

  // Uzun, zarif Bolu Karaçam / Köknar ağaçları (4 katmanlı konik siluet!)
  const pN = pinePositions.length;
  const pTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.14, 1.65, 6), trunkMat, pN);
  const pT1 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.84, 1.55, 8), boluPineDark, pN);
  const pT2 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.66, 1.38, 8), boluPineMid, pN);
  const pT3 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.46, 1.15, 8), boluPineLight, pN);
  const pT4 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.26, 0.85, 7), boluPineMid, pN);
  pinePositions.forEach(([x, y, z, sc], i) => {
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(sc);
    dummy.position.set(x, y + 0.82 * sc, z); dummy.updateMatrix(); pTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 1.62 * sc, z); dummy.updateMatrix(); pT1.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 2.38 * sc, z); dummy.updateMatrix(); pT2.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 3.06 * sc, z); dummy.updateMatrix(); pT3.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 3.62 * sc, z); dummy.updateMatrix(); pT4.setMatrixAt(i, dummy.matrix);
  });
  [pTrunks, pT1, pT2, pT3, pT4].forEach((m) => { m.instanceMatrix.needsUpdate = true; group.add(m); });

  // Sıcak Bolu kayın/meşe ağaçları (orman içinde doğal renk zenginliği!)
  const bN = beechPositions.length;
  const bTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.14, 1.3, 6), trunkMat, bN);
  const bC1 = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.68, 1), beechMatA, bN);
  const bC2 = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.52, 1), beechMatB, bN);
  beechPositions.forEach(([x, y, z, sc], i) => {
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.setScalar(sc);
    dummy.position.set(x, y + 0.65 * sc, z); dummy.updateMatrix(); bTrunks.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(sc * 1.18, sc * 0.9, sc * 1.12);
    dummy.position.set(x, y + 1.52 * sc, z); dummy.updateMatrix(); bC1.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(sc * 0.95, sc * 0.82, sc * 0.95);
    dummy.position.set(x + 0.30 * sc, y + 1.82 * sc, z - 0.18 * sc); dummy.updateMatrix(); bC2.setMatrixAt(i, dummy.matrix);
  });
  [bTrunks, bC1, bC2].forEach((m) => { m.instanceMatrix.needsUpdate = true; group.add(m); });

  // Göl kıyısı boyunca doğal taşlar, sazlık kümeleri ve nilüfer yaprakları!
  const rockCount = 46;
  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat, rockCount);
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2;
    const rx = Math.cos(a) * (LAKE_RX - 0.1);
    const rz = LAKE_CZ + Math.sin(a) * (LAKE_RZ - 0.1) - Math.sin(rx * 0.21) * 0.72;
    dummy.position.set(rx, -0.05, rz);
    dummy.rotation.set(i * 0.4, i * 1.1, 0);
    dummy.scale.set(1.25, 0.52, 1.0);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  group.add(rockInst);

  const reedCount = 66;
  const reedInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.01, 0.016, 0.66, 5), reedMat, reedCount);
  for (let i = 0; i < reedCount; i++) {
    const clump = Math.floor(i / 3);
    const a = (clump / 22) * Math.PI * 2 + 0.15;
    const rx = Math.cos(a) * (LAKE_RX - 0.45) + ((i % 3) - 1) * 0.10;
    const rz = LAKE_CZ + Math.sin(a) * (LAKE_RZ - 0.45) - Math.sin(rx * 0.21) * 0.72 + ((i % 2) - 0.5) * 0.08;
    dummy.position.set(rx, 0.16, rz);
    dummy.rotation.set(((i % 3) - 1) * 0.10, i, ((i % 2) - 0.5) * 0.12);
    dummy.scale.set(1, 0.78 + (i % 4) * 0.16, 1);
    dummy.updateMatrix();
    reedInst.setMatrixAt(i, dummy.matrix);
  }
  reedInst.instanceMatrix.needsUpdate = true;
  group.add(reedInst);

  // Sakin göl yüzeyinde yüzen nilüfer yaprakları & minik çiçekleri
  const lilyCount = 24;
  const lilyInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.016, 10), lilyMat, lilyCount);
  const lotusInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.065, 7, 6), lotusMat, 8);
  let li = 0;
  for (let i = 0; i < lilyCount; i++) {
    const a = (i / lilyCount) * Math.PI * 2 + 0.4;
    const rFrac = 0.76 + (i % 3) * 0.05;
    const lx = Math.cos(a) * LAKE_RX * rFrac;
    const lz = LAKE_CZ + Math.sin(a) * LAKE_RZ * rFrac - Math.sin(lx * 0.21) * 0.72;
    dummy.position.set(lx, -0.048, lz);
    dummy.rotation.set(0, i * 1.4, 0);
    dummy.scale.set(0.85 + (i % 3) * 0.2, 1, 0.85 + (i % 2) * 0.2);
    dummy.updateMatrix();
    lilyInst.setMatrixAt(i, dummy.matrix);
    if (i % 3 === 0 && li < 8) {
      dummy.position.set(lx, -0.012, lz);
      dummy.scale.set(1.0, 0.65, 1.0);
      dummy.updateMatrix();
      lotusInst.setMatrixAt(li++, dummy.matrix);
    }
  }
  lilyInst.instanceMatrix.needsUpdate = true;
  lotusInst.instanceMatrix.needsUpdate = true;
  group.add(lilyInst);
  group.add(lotusInst);

  // Gün batımı güneşi & yumuşak 3D bulutlar
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), new THREE.MeshBasicMaterial({ color: '#FCE2AC' }));
  sun.position.set(-20, 11.5, -32);
  group.add(sun);

  const cloudRing = new THREE.Group();
  const cloudMat = createPhysicalMat('#FFF6E8', 0.92, 0.0, { opacity: 0.76 });
  [0.5, 2.0, 3.6, 5.1].forEach((a, idx) => {
    const c = new THREE.Group();
    const r = 28;
    c.position.set(Math.cos(a) * r, 10.0 + (idx % 2) * 1.6, Math.sin(a) * r);
    c.lookAt(0, 10.0, 0);
    [[-1.3, 0, 0, 0.85], [0, 0.3, 0, 1.1], [1.3, -0.05, 0, 0.78]].forEach(([cx, cy, cz, cr]) => {
      const pf = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 8), cloudMat);
      pf.scale.set(1.45, 0.58, 0.65);
      pf.position.set(cx, cy, cz);
      c.add(pf);
    });
    cloudRing.add(c);
  });
  group.add(cloudRing);

  // --- 10. SEVİMLİ-GARİP YOLDAŞ KÖPEK ---
  const companion = buildQuirkyCompanion();
  group.add(companion.root);

  const _walkPos = new THREE.Vector3();
  const _walkTan = new THREE.Vector3();
  const _dogPos = new THREE.Vector3();
  const _dogTan = new THREE.Vector3();

  // Başlangıç: tam Güney Gölcük kıyı yürüyüş yolunda (solundan sağa yürürken arkada Göl & Göl Evi net görünür!)
  let walkProgress = 0.13;
  let hasPrevCharPos = false;
  let prevCharX = 0;
  let prevCharZ = 0;

  function computeWideFollowPreset() {
    trailCurve.getPointAt(walkProgress, _walkPos);
    // Doğal göz hizasına yakın, karakteri, yoldaş köpeği, gölü ve Göl Evi'ni dengeli kadrajlayan açı!
    return {
      position: [_walkPos.x + 2.85, 2.38, _walkPos.z + 6.45],
      target: [_walkPos.x + 0.15, 0.96, _walkPos.z - 0.85]
    };
  }

  return {
    group,
    getCameraPreset: computeWideFollowPreset,
    cameraPreset: computeWideFollowPreset(),
    lightConfig: {
      a: { color: '#FFDCA6', intensity: 1.55, distance: 28.0, decay: 1.15, pos: [-7.5, 7.0, -8.0] },
      b: { color: '#9FD8DE', intensity: 0.55, distance: 22.0, decay: 1.3, pos: [6.0, 3.2, 6.0] }
    },
    reset() {
      walkProgress = 0.13;
      hasPrevCharPos = false;
    },
    update(ch, delta, t, _audioEnergy, _opacity, _camera, _sceneManager, cameraController) {
      const p = ch.parts;

      // ~68 metrelik uzun Bolu Gölcük kıyı parkurunda doğal huzurlu yürüyüş hızı
      walkProgress = (walkProgress + delta * 0.013) % 1;
      trailCurve.getPointAt(walkProgress, _walkPos);
      trailCurve.getTangentAt(walkProgress, _walkTan);

      const stride = Math.sin(t * 4.2);
      const cosStride = Math.cos(t * 4.2);
      const groundY = Math.max(0.02, getTerrainHeight(_walkPos.x, _walkPos.z));
      const heading = Math.atan2(_walkTan.x, _walkTan.z);

      ch.root.position.set(_walkPos.x, groundY + 0.04 + Math.abs(cosStride) * 0.024, _walkPos.z);
      ch.root.rotation.set(0, heading, 0);

      // Geniş açılı pürüzsüz kamera takibi (kullanıcı serbestçe 360° döndürüp yakınlaşabilir!)
      if (hasPrevCharPos && cameraController) {
        const dx = _walkPos.x - prevCharX;
        const dz = _walkPos.z - prevCharZ;
        if (Math.hypot(dx, dz) < 1.5) {
          cameraController.followTargetDelta(dx, 0, dz);
        }
      }
      prevCharX = _walkPos.x;
      prevCharZ = _walkPos.z;
      hasPrevCharPos = true;

      p.hips.position.set(0, 0.88, 0);
      p.torso.rotation.set(0.05, -stride * 0.08, stride * 0.02);
      p.headPivot.rotation.set(-0.02 + Math.sin(t * 1.0) * 0.022, Math.sin(t * 0.65) * 0.16, 0);

      p.leftLeg.hip.rotation.set(stride * 0.46, 0, 0);
      p.leftLeg.knee.rotation.set(Math.max(0, -cosStride) * 0.54 + 0.05, 0, 0);
      p.leftLeg.foot.rotation.set(-stride * 0.12, 0, 0);
      p.rightLeg.hip.rotation.set(-stride * 0.46, 0, 0);
      p.rightLeg.knee.rotation.set(Math.max(0, cosStride) * 0.54 + 0.05, 0, 0);
      p.rightLeg.foot.rotation.set(stride * 0.12, 0, 0);

      p.leftArm.shoulder.rotation.set(-stride * 0.40, 0, -0.08);
      p.leftArm.elbow.rotation.set(-0.26 - Math.max(0, stride) * 0.20, 0, 0);
      p.leftArm.setHandPose?.('relaxed', 1.0);
      p.rightArm.shoulder.rotation.set(stride * 0.40, 0, 0.08);
      p.rightArm.elbow.rotation.set(-0.26 - Math.max(0, -stride) * 0.20, 0, 0);
      p.rightArm.setHandPose?.('relaxed', 1.0);

      // Yoldaş köpek ~0.9m arkasından aynı Gölcük kıyı parkurunda takip eder!
      const dogU = (walkProgress - 0.015 + 1) % 1;
      trailCurve.getPointAt(dogU, _dogPos);
      trailCurve.getTangentAt(dogU, _dogTan);
      const dogGroundY = Math.max(0.02, getTerrainHeight(_dogPos.x, _dogPos.z));
      const dogHeading = Math.atan2(_dogTan.x, _dogTan.z);

      const cp = companion.parts;
      const trot = Math.sin(t * 8.4);
      const bounce = Math.abs(Math.cos(t * 8.4));
      companion.root.position.set(_dogPos.x, dogGroundY + 0.04 + bounce * 0.024, _dogPos.z);
      companion.root.rotation.set(0, dogHeading + Math.cos(t * 1.4) * 0.06, 0);
      cp.bodyGroup.rotation.z = trot * 0.055;
      cp.head.rotation.z = 0.15 + Math.sin(t * 2.1) * 0.10;
      cp.head.rotation.x = -0.08 + bounce * 0.04;
      cp.rightEarPivot.rotation.z = Math.sin(t * 8.4) * 0.18;
      cp.tailPivot.rotation.z = Math.sin(t * 12.5) * 0.48;
      cp.legs[0].rotation.x = trot * 0.58;
      cp.legs[3].rotation.x = trot * 0.58;
      cp.legs[1].rotation.x = -trot * 0.58;
      cp.legs[2].rotation.x = -trot * 0.58;

      // Sakin Gölcük su yüzeyi parıltısı, sandal salınımı ve süzülen kuğular
      lakeTex.offset.x += delta * 0.018;
      lakeTex.offset.y += delta * 0.010;
      cloudRing.rotation.y += delta * 0.009;

      rowboat.position.y = -0.03 + Math.sin(t * 1.6) * 0.018;
      rowboat.rotation.x = Math.sin(t * 1.2) * 0.03;
      rowboat.rotation.z = Math.cos(t * 1.4) * 0.025;

      for (const sw of swans) {
        const a = t * sw.speed + sw.phase;
        const sx = sw.cx + Math.cos(a) * sw.rx;
        const sz = sw.cz + Math.sin(a) * sw.rz;
        const vx = -Math.sin(a) * sw.rx * sw.speed;
        const vz = Math.cos(a) * sw.rz * sw.speed;
        sw.mesh.position.set(sx, -0.05 + Math.sin(t * 2.0 + sw.phase) * 0.008, sz);
        sw.mesh.rotation.y = Math.atan2(vx, vz);
      }
    }
  };
}
