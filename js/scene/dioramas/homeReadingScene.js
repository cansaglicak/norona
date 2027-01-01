/**
 * homeReadingScene.js
 * ------------------------------------------------------------
 * 360° LOŞ, SICAK VE HUZURLU GECE KİTAP OKUMA EVİ (Kitap Okumak):
 *  - Karanlık akşam atmosferinde sıcak pirinç okuma lambaderi (ışık huzmeli)
 *    ve gerçekçi 3D oyuk hazneli şömine aleviyle aydınlatılan huzurlu salon.
 *  - Çok daha büyük, derin ve yumuşak tek kişilik kapitone berjer koltuk +
 *    geniş puf, kolçağa doğal sarılmış örgü battaniye ve köşe yastığı.
 *  - Sayfaları doğrudan okuyucunun gözüne dönük ciltli kitap, dış kapaktan
 *    0mm çakışmasız tutuş ve akıcı sayfa çevirme animasyonu!
 *  - Zeminden tavana ceviz kütüphanede okunabilir ünlü dünya & Türk klasikleri
 *    (Suç ve Ceza, 1984, Kürk Mantolu Madonna, Sefiller, Küçük Prens, Dune vb.).
 *  - Gerçek oyuk taş/tuğla şömine (dökme demir ızgara, yığılı odunlar, parlayan
 *    köz yatağı, çok katmanlı dans eden alevler, yükselen kıvılcımlar, odun sepeti
 *    ve pirinç şömine takımı) + şömine üstünde altın çerçeveli Van Gogh "Yıldızlı Gece"!
 */

import * as THREE from 'three';
import { solveArmIK, computeHandRollForWorldPalm, setEyeGaze } from '../characterBuilder.js?v=v21';
import {
  createPhysicalMat,
  createWoodFloorTexture,
  createFabricTexture,
  createNightCityPanoramaTexture,
  createStuccoWallTexture,
  createRoofTileTexture,
  createBookSpineTexture,
  createStarryNightTexture,
  createFireplaceStoneTexture
} from './dioramaMaterials.js?v=v22';

const CLASSIC_BOOKS = [
  ['SUÇ VE CEZA', '#6E252D', '#F7E7C8'],
  ['1984', '#26384C', '#F2E7D0'],
  ['KÜRK MANTOLU MADONNA', '#7A3E36', '#FAF0DC'],
  ['SEFİLLER', '#2F4A3B', '#F5E7CC'],
  ['KÜÇÜK PRENS', '#395C82', '#FFF4CE'],
  ['TUTUNAMAYANLAR', '#523B5E', '#F5E8D4'],
  ['DÖNÜŞÜM', '#4A382E', '#F0DFC6'],
  ['SİMYACI', '#9E682B', '#FFF3D6'],
  ['SAATLERİ AYARLAMA', '#364A54', '#F6E8CC'],
  ['İNCE MEMED', '#8C442E', '#FAF0DC'],
  ['SAVAŞ VE BARIŞ', '#5E2832', '#F8E7C6'],
  ['BÜLBÜLÜ ÖLDÜRMEK', '#385C4E', '#F6ECDA'],
  ['HAYVAN ÇİFTLİĞİ', '#7A2E35', '#F7EAD2'],
  ['FAHRENHEIT 451', '#A64A28', '#FFF2D6'],
  ['YÜZÜKLERİN EFENDİSİ', '#254234', '#F4DC9A'],
  ['ÇALIKUŞU', '#6E4C36', '#FAF0DC'],
  ['DUNE', '#94622C', '#FFF0C8'],
  ['BEYAZ GECELER', '#2B3E60', '#F2EBDC'],
  ['SATRANÇ', '#353844', '#F5E7CB'],
  ['MOBY DICK', '#254A63', '#F3EDE0'],
  ['CESUR YENİ DÜNYA', '#4E3B63', '#F6E9D2'],
  ['ŞEKER PORTAKALI', '#B26430', '#FFF4DC'],
  ['KOZMOS', '#1E3254', '#F6DF9C'],
  ['KARAMAZOV KARDEŞLER', '#622730', '#F7E7C8'],
  ['ANNA KARENİNA', '#73303B', '#F8EAD0'],
  ['DON KİŞOT', '#8A522B', '#FAF0D6'],
  ['İLYADA', '#3D4E63', '#F4E5C8'],
  ['ODYSSEİA', '#2B5166', '#F4ECDA'],
  ['HAMLET', '#382C46', '#F2E0B8'],
  ['MACBETH', '#4E262E', '#F3E3CA'],
  ['MONTE KRİSTO KONTU', '#283F4B', '#F4E2BE'],
  ['VADİDEKİ ZAMBAK', '#49634D', '#F8F0DC'],
  ['AŞK-I MEMNU', '#6B2F3D', '#F8E9D0'],
  ['MAİ VE SİYAH', '#24354F', '#F3E8CE'],
  ['EYLÜL', '#824C36', '#FAF0D8'],
  ['YABAN', '#574636', '#F5E8D2'],
  ['KUYUCAKLI YUSUF', '#6E422E', '#F9EDD6'],
  ['HUZUR', '#35524B', '#F6EBDA'],
  ['PUSLU KITALAR ATLASI', '#2E435A', '#F4DE9E'],
  ['KARA KİTAP', '#262832', '#EFE2C4'],
  ['MASUMİYET MÜZESİ', '#7D3B44', '#F8E9D4'],
  ['İKİ ŞEHRİN HİKÂYESİ', '#4B3A54', '#F5E6CA'],
  ['UĞULTULU TEPELER', '#3B4A44', '#F4EAD6'],
  ['GURUR VE ÖNYARGI', '#69465C', '#FAF0DC'],
  ['JANE EYRE', '#523846', '#F5E6D0'],
  ['FRANKENSTEIN', '#2E4B3E', '#F0E4C8'],
  ['YÜZYILLIK YALNIZLIK', '#8C5B2E', '#FAF0D4'],
  ['YABANCI', '#394B5C', '#F2EAD8'],
  ['VEBA', '#4B443B', '#F4E8D2'],
  ['SIDDHARTHA', '#946B34', '#FFF2D4'],
  ['BOZKIRKURDU', '#44364E', '#F2E5CC'],
  ['DEVLET · PLATON', '#2E3C54', '#F6E2A8'],
  ['TÜRLERİN KÖKENİ', '#3A543E', '#F5ECD6'],
  ['ZAMANIN KISA TARİHİ', '#1E2E4A', '#F6E0A0'],
  ['SAPIENS', '#854632', '#FAF0DC'],
  ['İNSANIN ANLAM ARAYIŞI', '#3B5668', '#F6EBDA'],
  ['FARELER VE İNSANLAR', '#6E5238', '#F8EED8'],
  ['GAZAP ÜZÜMLERİ', '#7A382E', '#F7EAD2'],
  ['YAŞLI ADAM VE DENİZ', '#24526B', '#F4EFE0'],
  ['GÜLÜN ADI', '#5E2430', '#F7E3B8'],
  ['BÜYÜLÜ DAĞ', '#3D4858', '#F3E7CE'],
  ['DOKTOR JİVAGO', '#6B333E', '#F8EAD2'],
  ['OLIVER TWIST', '#4B4A38', '#F5EBD4'],
  ['İNSAN NE İLE YAŞAR', '#385848', '#F6EEDB']
];

export function buildHomeReadingScene() {
  const group = new THREE.Group();
  group.name = 'scene_reading';

  const woodTex = createWoodFloorTexture();
  const chairTex = createFabricTexture('#2F5146', 'rgba(10, 20, 16, 0.28)');
  const rugTex = createFabricTexture('#4A3F3A', 'rgba(18, 14, 12, 0.30)');
  const nightSkyTex = createNightCityPanoramaTexture();
  const stuccoTex = createStuccoWallTexture('#3B363C');
  const roofTileTex = createRoofTileTexture();
  const stoneTex = createFireplaceStoneTexture();
  const starryNightTex = createStarryNightTexture();

  // Loş, sıcak ve derin gece okuma kütüphanesi renk paleti
  const floorMat = createPhysicalMat('#6D4B33', 0.56, 0.04, { map: woodTex });
  const wallMat = createPhysicalMat('#26222C', 0.90, 0.0);
  const wainscotMat = createPhysicalMat('#362418', 0.72, 0.04);
  const exteriorWallMat = createPhysicalMat('#FFFFFF', 0.88, 0.0, { map: stuccoTex });
  const roofMat = createPhysicalMat('#6E4439', 0.84, 0.02, { map: roofTileTex });
  const ceilingMat = createPhysicalMat('#211D26', 0.92, 0.0);
  const oakMat = createPhysicalMat('#6E472B', 0.58, 0.04);
  const walnutMat = createPhysicalMat('#422A1B', 0.54, 0.05);
  const trimMat = createPhysicalMat('#4F3828', 0.66, 0.03);
  const chairMat = createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: chairTex });
  const chairButtonMat = createPhysicalMat('#1F3830', 0.75, 0.04);
  const cushionMat = createPhysicalMat('#9B4E3B', 0.86, 0.0);
  const blanketMat = createPhysicalMat('#C9B99E', 0.92, 0.0);
  const brassMat = createPhysicalMat('#CFA050', 0.28, 0.78);
  const ironMat = createPhysicalMat('#1B1A1E', 0.48, 0.68);
  const stoneMat = createPhysicalMat('#B0A79F', 0.88, 0.02, { map: stoneTex });
  const hearthSlabMat = createPhysicalMat('#524A46', 0.84, 0.04);
  const sootBrickMat = createPhysicalMat('#231C1A', 0.94, 0.02, { map: stoneTex });
  const curtainMat = createPhysicalMat('#4A424D', 0.88, 0.0, { opacity: 0.90 });
  const glassMat = new THREE.MeshBasicMaterial({
    color: '#6A86B8',
    transparent: true,
    opacity: 0.11,
    depthWrite: false
  });

  // Daha ferah oda ölçüleri (4.6m x 4.2m x 2.65m)
  const ROOM_W = 4.6;
  const ROOM_D = 4.2;
  const ROOM_H = 2.65;
  const halfW = ROOM_W / 2; // 2.30
  const zMin = -1.95;
  const zMax = zMin + ROOM_D; // +2.25
  const zCenter = (zMin + zMax) * 0.5; // +0.15

  // --- 1. 360° YILDIZLI GECE GÖKYÜZÜ & KESİNTİSİZ AY IŞIKLI ORMAN / KIR BAHÇESİ ---
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(102, 36, 20),
    new THREE.MeshBasicMaterial({
      map: nightSkyTex,
      color: new THREE.Color('#788EB8'),
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  skyDome.position.set(0, 2.0, 0);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  const gardenGround = new THREE.Mesh(
    new THREE.CircleGeometry(94, 48),
    createPhysicalMat('#18241B', 0.94, 0.0)
  );
  gardenGround.rotation.x = -Math.PI / 2;
  gardenGround.position.set(0, -0.24, 0);
  group.add(gardenGround);

  // Uzak ay ışıklı çam ormanı tepeleri halkası (r = 72m -> pencereden 0 boş ufuk!)
  const nightHillMat = createPhysicalMat('#142024', 0.96, 0.0);
  for (let hi = 0; hi < 16; hi++) {
    const ang = (hi / 16) * Math.PI * 2;
    const nh = new THREE.Mesh(new THREE.SphereGeometry(11, 12, 8), nightHillMat);
    nh.scale.set(2.8, 0.95 + (hi % 3) * 0.2, 1.0);
    nh.position.set(Math.cos(ang) * 72, -2.2, Math.sin(ang) * 72);
    nh.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
    group.add(nh);
  }

  // Gece bahçe ağaçları & uzak ışıklı kır evleri (mat fasetli organik yapraklar!)
  const trunkMat = createPhysicalMat('#2A1F18', 0.92, 0.0);
  const nightFoliageMats = [
    createPhysicalMat('#1C3022', 0.92, 0.0, { flatShading: true }),
    createPhysicalMat('#263A28', 0.92, 0.0, { flatShading: true }),
    createPhysicalMat('#362A1F', 0.92, 0.0, { flatShading: true })
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.85, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1.12, 1);

  [
    [-5.6, -1.8, 1.2, 0], [-6.4, 2.0, 1.3, 1], [-5.0, 4.6, 1.05, 2],
    [-9.2, -0.3, 1.4, 0], [-8.4, -4.6, 1.25, 1], [6.0, -2.5, 1.15, 0],
    [6.6, 2.2, 1.2, 1], [0.8, -6.5, 1.3, 0], [-3.0, -6.2, 1.2, 2],
    [2.5, 6.4, 1.15, 1], [-3.4, 6.6, 1.2, 0],
    [-16.5, 5.2, 1.55, 0], [-18.2, -8.5, 1.60, 1], [-22.0, 1.2, 1.72, 0],
    [-14.0, 11.0, 1.48, 2], [-15.5, -13.5, 1.52, 0]
  ].forEach(([tx, tz, sc, ci]) => {
    const tr = new THREE.Mesh(trunkGeo, trunkMat);
    tr.scale.setScalar(sc);
    tr.position.set(tx, -0.24 + 0.92 * sc, tz);
    group.add(tr);

    const cr = new THREE.Mesh(crownGeo, nightFoliageMats[ci % nightFoliageMats.length]);
    cr.scale.set(sc * 1.05, sc * 1.14, sc * 1.05);
    cr.position.set(tx, -0.24 + 2.35 * sc, tz);
    group.add(cr);
  });

  // Uzakta sıcak pencereli komşu evi
  const distantHouse = new THREE.Group();
  distantHouse.position.set(-12.8, -0.24, -4.0);
  distantHouse.rotation.y = 0.25;
  const dhBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 3.6), exteriorWallMat);
  dhBody.position.set(0, 1.5, 0);
  distantHouse.add(dhBody);
  const dhRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.7, 4), roofMat);
  dhRoof.rotation.y = Math.PI / 4;
  dhRoof.position.set(0, 3.85, 0);
  distantHouse.add(dhRoof);
  const dhWin = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.95),
    new THREE.MeshBasicMaterial({ color: '#FFCE7A' })
  );
  dhWin.rotation.y = Math.PI / 2;
  dhWin.position.set(2.22, 1.65, 0.35);
  distantHouse.add(dhWin);
  group.add(distantHouse);

  // --- 2. ZEMİN, SUBASMAN & GENİŞ SICAK OKUMA HALISI ---
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.44, 0.22, ROOM_D + 0.44), hearthSlabMat);
  plinth.position.set(0, -0.14, zCenter);
  group.add(plinth);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.24, 0.08, ROOM_D + 0.24), floorMat);
  floor.position.set(0, -0.04, zCenter);
  group.add(floor);

  const rugOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.78, 1.78, 0.016, 40),
    createPhysicalMat('#6E493B', 0.94, 0.0)
  );
  rugOuter.position.set(-0.08, 0.008, 0.04);
  group.add(rugOuter);

  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.62, 1.62, 0.020, 40),
    createPhysicalMat('#FFFFFF', 0.94, 0.0, { map: rugTex })
  );
  rug.position.set(-0.08, 0.010, 0.04);
  group.add(rug);

  // --- 3. KUZEY DUVARI (Z = -1.95) — ÜNLÜ ROMANLAR & KLASİKLER KÜTÜPHANESİ ---
  const northWall = new THREE.Group();
  const nSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.24, ROOM_H, 0.14), wallMat);
  nSlab.position.set(0, ROOM_H / 2, zMin - 0.07);
  northWall.add(nSlab);
  const nExt = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.26, ROOM_H, 0.02), exteriorWallMat);
  nExt.position.set(0, ROOM_H / 2, zMin - 0.145);
  northWall.add(nExt);
  const nWain = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.88, 0.03), wainscotMat);
  nWain.position.set(0, 0.44, zMin + 0.015);
  northWall.add(nWain);

  // Büyük ceviz kütüphane — 24 ÜNLÜ ROMAN VE KLASİK ESER SIRTLARIYLA!
  const bookcase = new THREE.Group();
  bookcase.position.set(-0.34, 0, zMin + 0.20);
  const bcW = 2.66;
  const bcH = 2.32;
  const bcD = 0.34;

  const bcBack = new THREE.Mesh(new THREE.BoxGeometry(bcW, bcH, 0.026), walnutMat);
  bcBack.position.set(0, bcH / 2, -bcD / 2 + 0.013);
  bookcase.add(bcBack);
  // Üst taç silmesi
  const bcCrown = new THREE.Mesh(new THREE.BoxGeometry(bcW + 0.14, 0.08, bcD + 0.08), walnutMat);
  bcCrown.position.set(0, bcH + 0.02, 0.02);
  bookcase.add(bcCrown);

  [-bcW / 2, 0, bcW / 2].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, bcH, bcD), walnutMat);
    side.position.set(sx, bcH / 2, 0);
    bookcase.add(side);
  });

  const pageSideMat = createPhysicalMat('#EDE0C8', 0.88, 0.0);
  const shelfYs = [0.10, 0.64, 1.18, 1.72, 2.28];
  let classicCursor = 0;

  shelfYs.forEach((sy, rIdx) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(bcW + 0.04, 0.04, bcD + 0.02), walnutMat);
    plank.position.set(0, sy, 0);
    bookcase.add(plank);

    if (rIdx < shelfYs.length - 1) {
      [-0.66, 0.66].forEach((colCenter, cIdx) => {
        // Her rafta tamamen BENZERSİZ 7 veya 8 kalın ciltli klasik roman (sıfır tekrar!)
        const count = rIdx === 2 && cIdx === 1 ? 6 : 8;
        for (let b = 0; b < count; b++) {
          const [title, bgHex, txtHex] = CLASSIC_BOOKS[classicCursor++];

          const bh = 0.29 + ((b * 3 + rIdx + cIdx) % 4) * 0.032;
          const bw = 0.095 + ((b + rIdx) % 3) * 0.016;
          const spineTex = createBookSpineTexture(title, bgHex, txtHex);
          const spineMat = createPhysicalMat('#FFFFFF', 0.72, 0.04, { map: spineTex });
          const coverMat = createPhysicalMat(bgHex, 0.76, 0.04);

          // BoxGeometry yüz sırası: [+X, -X, +Y, -Y, +Z (sırt!), -Z]
          const bk = new THREE.Mesh(
            new THREE.BoxGeometry(bw, bh, 0.23),
            [coverMat, coverMat, pageSideMat, pageSideMat, spineMat, pageSideMat]
          );
          bk.position.set(colCenter - 0.50 + b * 0.138, sy + 0.020 + bh / 2, 0.02);
          if (b === count - 1 && rIdx === 1 && cIdx === 0) {
            bk.rotation.z = 0.14;
          }
          bookcase.add(bk);
        }
      });
    }
  });

  // Sağ orta rafta sıcak saksı bitkisi + küçük antika pirinç küre
  const shelfPot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.054, 0.105, 10), createPhysicalMat('#8E5138', 0.74));
  shelfPot.position.set(1.06, 1.25, 0.02);
  bookcase.add(shelfPot);
  const shelfLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095, 0), nightFoliageMats[1]);
  shelfLeaf.position.set(1.06, 1.36, 0.04);
  bookcase.add(shelfLeaf);

  const decoOrb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), brassMat);
  decoOrb.position.set(0.86, 1.27, 0.02);
  bookcase.add(decoOrb);

  northWall.add(bookcase);
  group.add(northWall);

  // --- 4. BATI DUVARI (X = -2.30) — GECE BAHÇESİ PENCERESİ ---
  const westWall = new THREE.Group();
  const winZ = 0.14;
  const winW = 1.68;
  const winH = 1.42;
  const winY = 1.44;
  const xMidW = -halfW - 0.07;

  const wLower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.73, ROOM_D), wallMat);
  wLower.position.set(xMidW, 0.365, zCenter);
  westWall.add(wLower);
  const wUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.50, ROOM_D), wallMat);
  wUpper.position.set(xMidW, 2.40, zCenter);
  westWall.add(wUpper);
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.44, 1.26), wallMat);
  wBack.position.set(xMidW, 1.44, zMin + 0.63);
  westWall.add(wBack);
  const wFront = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.44, 1.28), wallMat);
  wFront.position.set(xMidW, 1.44, zMax - 0.64);
  westWall.add(wFront);

  const wWain = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.73, ROOM_D), wainscotMat);
  wWain.position.set(-halfW + 0.015, 0.365, zCenter);
  westWall.add(wWain);

  const wExtL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.73, ROOM_D), exteriorWallMat);
  wExtL.position.set(xMidW - 0.075, 0.365, zCenter);
  westWall.add(wExtL);
  const wExtU = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.50, ROOM_D), exteriorWallMat);
  wExtU.position.set(xMidW - 0.075, 2.40, zCenter);
  westWall.add(wExtU);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, winW + 0.16), walnutMat);
  sill.position.set(-halfW - 0.01, winY - winH / 2 - 0.02, winZ);
  westWall.add(sill);
  const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.05, winH, 0.045), trimMat);
  mullV.position.set(xMidW, winY, winZ);
  westWall.add(mullV);
  const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, winW), trimMat);
  mullH.position.set(xMidW, winY + 0.14, winZ);
  westWall.add(mullH);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(xMidW + 0.02, winY, winZ);
  westWall.add(winGlass);

  const cRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, winW + 0.44, 8), brassMat);
  cRod.rotation.x = Math.PI / 2;
  cRod.position.set(-halfW + 0.08, winY + winH / 2 + 0.12, winZ);
  westWall.add(cRod);
  [-0.88, 0.88].forEach((dz) => {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.108, 1.92, 10), curtainMat);
    drape.scale.set(0.55, 1.0, 1.25);
    drape.position.set(-halfW + 0.08, winY - 0.14, winZ + dz);
    westWall.add(drape);
  });
  group.add(westWall);

  // --- 5. DOĞU DUVARI (X = +2.30) — GERÇEK OYUK TAŞ ŞÖMİNE & VAN GOGH "YILDIZLI GECE"! ---
  const eastWall = new THREE.Group();
  const xMidE = halfW + 0.07;

  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D), wallMat);
  eSlab.position.set(xMidE, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);
  const eExt = new THREE.Mesh(new THREE.BoxGeometry(0.02, ROOM_H, ROOM_D), exteriorWallMat);
  eExt.position.set(xMidE + 0.075, ROOM_H / 2, zCenter);
  eastWall.add(eExt);
  const eWain = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.88, ROOM_D), wainscotMat);
  eWain.position.set(halfW - 0.015, 0.44, zCenter);
  eastWall.add(eWain);

  // GERÇEKÇİ 3D OYUK HAZNELİ TAŞ ŞÖMİNE (Hiçbir parça alevi kapatmaz!)
  const fireplace = new THREE.Group();
  fireplace.position.set(halfW - 0.24, 0, 0.08);

  // Yükseltilmiş ön taş ocak tabanı (hearth slab)
  const hearthPad = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 1.56), hearthSlabMat);
  hearthPad.position.set(-0.10, 0.055, 0);
  fireplace.add(hearthPad);

  // Sol ve sağ taş şömine sütunları (arada 0.78m açık hazne!)
  [-0.54, 0.54].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.00, 0.30), stoneMat);
    pillar.position.set(0.01, 0.60, pz);
    fireplace.add(pillar);
  });

  // Üst taş kemer / lento kirişi (y = 0.82 .. 1.10)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 1.38), stoneMat);
  lintel.position.set(0.01, 0.96, 0);
  fireplace.add(lintel);

  // Oyuk haznenin iç koyu isli tuğla arka ve yan duvarları
  const boxBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.80), sootBrickMat);
  boxBack.position.set(0.20, 0.48, 0);
  fireplace.add(boxBack);
  [-0.38, 0.38].forEach((sz) => {
    const innerSide = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.76, 0.04), sootBrickMat);
    innerSide.position.set(0.01, 0.48, sz);
    fireplace.add(innerSide);
  });

  // Oymalı kalın ceviz şömine rafı (mantel) & taş baca gövdesi
  const fpMantel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.085, 1.54), walnutMat);
  fpMantel.position.set(-0.03, 1.13, 0);
  fireplace.add(fpMantel);
  const fpChimney = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.48, 1.14), stoneMat);
  fpChimney.position.set(0.05, 1.91, 0);
  fireplace.add(fpChimney);

  // Şömine içi dökme demir ızgara (grate)
  const grateBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.56), ironMat);
  grateBase.position.set(0.01, 0.16, 0);
  fireplace.add(grateBase);
  for (let gi = -2; gi <= 2; gi++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.022), ironMat);
    bar.position.set(-0.13, 0.21, gi * 0.11);
    fireplace.add(bar);
  }

  // Parlayan kırmızı-turuncu sıcak köz yatağı (ember bed)
  const emberMat = new THREE.MeshBasicMaterial({ color: '#FF4B14' });
  const emberBrightMat = new THREE.MeshBasicMaterial({ color: '#FF9426' });
  const emberGlowMeshes = [];
  for (let ei = 0; ei < 9; ei++) {
    const eMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.045 + (ei % 3) * 0.014, 0),
      ei % 2 === 0 ? emberMat : emberBrightMat
    );
    eMesh.scale.set(1.2, 0.55, 1.1);
    eMesh.position.set(-0.02 + ((ei % 3) - 1) * 0.06, 0.18, -0.20 + (ei / 8) * 0.40);
    eMesh.userData.phase = ei * 0.8;
    fireplace.add(eMesh);
    emberGlowMeshes.push(eMesh);
  }

  // 4 adet yanmış / közlü yarık meşe odunu kütüğü (doğal piramit dizilimi!)
  const charredWoodMat = createPhysicalMat('#2E1F18', 0.92, 0.0, {
    emissive: new THREE.Color('#8A2608'),
    emissiveIntensity: 0.45
  });
  [
    [0.01, 0.23, -0.10, Math.PI / 2, 0.15, 0.22],
    [0.03, 0.23, 0.11, Math.PI / 2, -0.18, -0.20],
    [-0.02, 0.29, -0.02, Math.PI / 2, 0.42, 0.28],
    [0.04, 0.30, 0.03, Math.PI / 2, -0.35, -0.26]
  ].forEach(([lx, ly, lz, rx, ry, rz]) => {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.46, 8), charredWoodMat);
    log.position.set(lx, ly, lz);
    log.rotation.set(rx, ry, rz);
    fireplace.add(log);
  });

  // Çok katmanlı, canlı dans eden 3D şömine alevleri (dış kızıl-turuncu + orta kehribar + iç parlak sarı!)
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: '#FF5E1A', transparent: true, opacity: 0.86 });
  const flameMidMat = new THREE.MeshBasicMaterial({ color: '#FFA528', transparent: true, opacity: 0.90 });
  const flameCoreMat = new THREE.MeshBasicMaterial({ color: '#FFE885', transparent: true, opacity: 0.95 });
  const flames = [];
  [
    [-0.01, 0.36, -0.14, 0.075, 0.24, flameOuterMat, 0.0],
    [-0.02, 0.41, 0.00, 0.095, 0.33, flameOuterMat, 1.3],
    [0.00, 0.35, 0.14, 0.072, 0.22, flameOuterMat, 2.5],
    [-0.03, 0.37, -0.07, 0.068, 0.25, flameMidMat, 0.7],
    [-0.03, 0.38, 0.07, 0.066, 0.24, flameMidMat, 2.1],
    [-0.04, 0.34, 0.00, 0.055, 0.21, flameCoreMat, 1.8]
  ].forEach(([fx, fy, fz, fr, fh, fm, phase]) => {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(fr, fh, 8), fm);
    fl.position.set(fx, fy, fz);
    fl.userData = { baseY: fy, baseZ: fz, phase };
    fireplace.add(fl);
    flames.push(fl);
  });

  // Şömine içinden bacaya doğru yavaşça yükselen parlayan ateş kıvılcımları!
  const fireSparks = [];
  const sparkGeo = new THREE.SphereGeometry(0.010, 5, 5);
  for (let si = 0; si < 8; si++) {
    const sp = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshBasicMaterial({ color: si % 2 === 0 ? '#FFD26A' : '#FF7B2B', transparent: true, opacity: 0.9 })
    );
    sp.userData = { phase: si / 8, zOff: ((si % 5) - 2) * 0.075, xOff: ((si % 3) - 1) * 0.04 };
    fireplace.add(sp);
    fireSparks.push(sp);
  }

  // Şömine yanı iki ucu açık dövme demir kavisli odunluk (odunlar metalin içinden ASLA geçmez!)
  const logBasket = new THREE.Group();
  logBasket.position.set(-0.24, 0.0, -1.00);

  // Alt demir taban & 4 ayak
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.34), ironMat);
  rackBase.position.set(0, 0.045, 0);
  logBasket.add(rackBase);
  [[-0.12, -0.14], [0.12, -0.14], [-0.12, 0.14], [0.12, 0.14]].forEach(([rx, rz]) => {
    const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.045, 6), ironMat);
    rLeg.position.set(rx, 0.022, rz);
    logBasket.add(rLeg);
  });
  // Sol ve sağ yan tutucu demir çubuklar (ön/arka +Z/-Z uçları TAM AÇIK -> yatay odunlar tertemiz oturur!)
  [-0.14, 0.14].forEach((sx) => {
    [-0.13, 0.13].forEach((sz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 6), ironMat);
      post.position.set(sx, 0.16, sz);
      logBasket.add(post);
    });
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 6), ironMat);
    topBar.rotation.x = Math.PI / 2;
    topBar.position.set(sx, 0.275, 0);
    logBasket.add(topBar);
  });
  // 5 adet yarık meşe odunu kütüğü (x ∈ [-0.09, +0.09], açık uçlardan taşmadan düzenli piramit istif!)
  [
    [-0.068, 0.095, 0],
    [0.0, 0.095, 0.01],
    [0.068, 0.095, -0.01],
    [-0.036, 0.162, 0.005],
    [0.036, 0.162, -0.005]
  ].forEach(([bx, by, bz]) => {
    const spareLog = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.34, 8), oakMat);
    spareLog.rotation.x = Math.PI / 2;
    spareLog.position.set(bx, by, bz);
    logBasket.add(spareLog);
  });
  fireplace.add(logBasket);

  const toolStand = new THREE.Group();
  toolStand.position.set(-0.22, 0.0, 0.92);
  const tsBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.025, 12), ironMat);
  tsBase.position.set(0, 0.012, 0);
  toolStand.add(tsBase);
  const tsRod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.56, 8), brassMat);
  tsRod.position.set(0, 0.28, 0);
  toolStand.add(tsRod);
  [-0.04, 0.04].forEach((tz) => {
    const poker = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.48, 6), ironMat);
    poker.position.set(0, 0.26, tz);
    toolStand.add(poker);
  });
  fireplace.add(toolStand);

  // Şömine rafında sıcak yanan mumlar + küçük pirinç saat
  [[-0.10, 1.24, -0.54, 0.14], [-0.10, 1.21, -0.44, 0.09], [-0.10, 1.23, 0.52, 0.12]].forEach(([cx, cy, cz, ch]) => {
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, ch, 10), createPhysicalMat('#F5EBD6', 0.72));
    candle.position.set(cx, cy, cz);
    fireplace.add(candle);
    const wick = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), flameCoreMat);
    wick.position.set(cx, cy + ch / 2 + 0.018, cz);
    fireplace.add(wick);
  });

  // VAN GOGH — "YILDIZLI GECE" (THE STARRY NIGHT) ALTIN ÇERÇEVELİ GALERİ TABLOSU!
  const paintingGrp = new THREE.Group();
  paintingGrp.position.set(-0.14, 1.80, 0);

  const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.76, 0.96), walnutMat);
  paintingGrp.add(outerFrame);
  const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.68, 0.88), brassMat);
  paintingGrp.add(goldFrame);

  const starryCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.62),
    createPhysicalMat('#FFFFFF', 0.68, 0.02, {
      map: starryNightTex,
      emissive: new THREE.Color('#2A3B66'),
      emissiveMap: starryNightTex,
      emissiveIntensity: 0.34
    })
  );
  starryCanvas.rotation.y = -Math.PI / 2;
  starryCanvas.position.set(-0.028, 0, 0);
  paintingGrp.add(starryCanvas);

  // Tablo üstü zarif pirinç galeri ışığı
  const picLampBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), brassMat);
  picLampBar.rotation.x = Math.PI / 2;
  picLampBar.position.set(-0.09, 0.43, 0);
  paintingGrp.add(picLampBar);
  const picLampArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.016), brassMat);
  picLampArm.position.set(-0.045, 0.43, 0);
  paintingGrp.add(picLampArm);

  fireplace.add(paintingGrp);
  eastWall.add(fireplace);
  group.add(eastWall);

  // --- 6. GÜNEY DUVARI (Z = +2.25) & KİREMİT ÇATI ---
  const southWall = new THREE.Group();
  const zMidS = zMax + 0.07;
  const sSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.24, ROOM_H, 0.14), wallMat);
  sSlab.position.set(0, ROOM_H / 2, zMidS);
  southWall.add(sSlab);
  const sExt = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.26, ROOM_H, 0.02), exteriorWallMat);
  sExt.position.set(0, ROOM_H / 2, zMidS + 0.075);
  southWall.add(sExt);
  const sWain = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.88, 0.03), wainscotMat);
  sWain.position.set(0, 0.44, zMax - 0.015);
  southWall.add(sWain);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.94, 2.04, 0.055), walnutMat);
  door.position.set(1.25, 1.02, zMax - 0.01);
  southWall.add(door);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  doorKnob.position.set(0.88, 0.98, zMax - 0.05);
  southWall.add(doorKnob);
  group.add(southWall);

  const ceilingGroup = new THREE.Group();
  const ceilSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.34, 0.12, ROOM_D + 0.34), ceilingMat);
  ceilSlab.position.set(0, ROOM_H + 0.06, zCenter);
  ceilingGroup.add(ceilSlab);
  [-1.15, 0.15, 1.45].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.12, 0.13), walnutMat);
    beam.position.set(0, ROOM_H - 0.06, bz);
    ceilingGroup.add(beam);
  });
  const roofSlopeA = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.88, 0.14, ROOM_D * 0.64), roofMat);
  roofSlopeA.position.set(0, ROOM_H + 0.68, zCenter - 1.05);
  roofSlopeA.rotation.x = -0.46;
  ceilingGroup.add(roofSlopeA);
  const roofSlopeB = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.88, 0.14, ROOM_D * 0.64), roofMat);
  roofSlopeB.position.set(0, ROOM_H + 0.68, zCenter + 1.05);
  roofSlopeB.rotation.x = 0.46;
  ceilingGroup.add(roofSlopeB);
  group.add(ceilingGroup);

  // --- 7. ÇOK DAHA BÜYÜK, DOLGUN VE RAHAT TEK KİŞİLİK BERJER KOLTUK + PUF ---
  const chairGrp = new THREE.Group();
  chairGrp.position.set(-0.24, 0, -0.40);
  chairGrp.rotation.y = 0.24;

  // 4 sağlam ceviz ayak
  [[-0.56, -0.40], [0.56, -0.40], [-0.56, 0.40], [0.56, 0.40]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.025, 0.16, 10), walnutMat);
    leg.position.set(lx, 0.08, lz);
    chairGrp.add(leg);
  });

  // Geniş, derin oturma tabanı & kalın dolgun minder (y üst = 0.44m, genişlik = 1.36m!)
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.18, 0.98), chairMat);
  seatBase.position.set(0, 0.24, 0);
  chairGrp.add(seatBase);

  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.15, 0.82), chairMat);
  seatCushion.position.set(0, 0.38, 0.05);
  chairGrp.add(seatCushion);

  // Yüksek, sarıcı kapitone berjer sırtlığı
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.04, 0.22), chairMat);
  chairBack.position.set(0, 0.82, -0.40);
  chairBack.rotation.x = -0.14;
  chairGrp.add(chairBack);

  // Kapitone düğme detayları
  [-0.28, 0, 0.28].forEach((bx) => {
    [0.74, 1.02].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), chairButtonMat);
      btn.position.set(bx, by, -0.28 - (by - 0.74) * 0.14);
      chairGrp.add(btn);
    });
  });

  // Büyük dolgun kolçaklar & yüksek berjer yan kanatları
  [-0.58, 0.58].forEach((sideX) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.40, 0.94), chairMat);
    arm.position.set(sideX, 0.50, -0.02);
    chairGrp.add(arm);
    const armRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.94, 14), chairMat);
    armRoll.rotation.x = Math.PI / 2;
    armRoll.position.set(sideX, 0.70, -0.02);
    chairGrp.add(armRoll);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.60, 0.34), chairMat);
    wing.position.set(sideX * 0.97, 1.02, -0.25);
    wing.rotation.y = sideX > 0 ? -0.16 : 0.16;
    chairGrp.add(wing);
  });

  // Sağ iç köşede sıcak tarçın kadife kırlent (karakterden ve sırtlıktan 0mm çakışmasız!)
  const sidePillow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.12), cushionMat);
  sidePillow.position.set(0.32, 0.58, -0.18);
  sidePillow.rotation.set(-0.18, -0.35, -0.10);
  chairGrp.add(sidePillow);

  group.add(chairGrp);

  // Eşleşen büyük kapitone puf (ferah mesafede)
  const ottoman = new THREE.Group();
  ottoman.position.set(0.06, 0, 0.88);
  ottoman.rotation.y = 0.24;
  const ottTop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.20, 22), chairMat);
  ottTop.position.set(0, 0.25, 0);
  ottoman.add(ottTop);
  [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([ox, oz]) => {
    const oLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.016, 0.16, 8), walnutMat);
    oLeg.position.set(ox, 0.08, oz);
    ottoman.add(oLeg);
  });
  group.add(ottoman);

  // Koltuk yanında yuvarlak ceviz sehpa + tüten sıcak çay + üst üste 2 kitap
  const teaTable = new THREE.Group();
  teaTable.position.set(0.82, 0, -0.26);
  const ttTop = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.038, 20), walnutMat);
  ttTop.position.set(0, 0.54, 0);
  teaTable.add(ttTop);
  const ttStem = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.056, 0.52, 10), walnutMat);
  ttStem.position.set(0, 0.26, 0);
  teaTable.add(ttStem);
  const ttBase = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 16), walnutMat);
  ttBase.position.set(0, 0.015, 0);
  teaTable.add(ttBase);

  const stBook1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.034, 0.16), createPhysicalMat('#2F4C63', 0.75));
  stBook1.position.set(-0.07, 0.576, -0.05);
  stBook1.rotation.y = 0.24;
  teaTable.add(stBook1);
  const stBook2 = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.028, 0.14), createPhysicalMat('#9A5F30', 0.75));
  stBook2.position.set(-0.07, 0.608, -0.05);
  stBook2.rotation.y = -0.14;
  teaTable.add(stBook2);

  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.012, 14), createPhysicalMat('#E8DEC8', 0.45));
  saucer.position.set(0.11, 0.565, 0.08);
  teaTable.add(saucer);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.085, 14), createPhysicalMat('#E8DEC8', 0.42));
  mug.position.set(0.11, 0.612, 0.08);
  teaTable.add(mug);
  const teaLiquid = new THREE.Mesh(new THREE.CircleGeometry(0.039, 12), createPhysicalMat('#7A3618', 0.25));
  teaLiquid.rotation.x = -Math.PI / 2;
  teaLiquid.position.set(0.11, 0.65, 0.08);
  teaTable.add(teaLiquid);

  const steamPuffs = [];
  const steamBaseMat = new THREE.MeshBasicMaterial({ color: '#FFEBD0', transparent: true, opacity: 0.28, depthWrite: false });
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), steamBaseMat.clone());
    puff.position.set(0.11, 0.68 + i * 0.06, 0.08);
    puff.userData.phase = i * 0.25;
    teaTable.add(puff);
    steamPuffs.push(puff);
  }
  group.add(teaTable);

  // EV OKUMA LAMBADERİ — Sıcak parlayan abajur + ampul + yumuşak aşağı ışık huzmesi!
  const lampGrp = new THREE.Group();
  lampGrp.position.set(-1.32, 0, -0.82);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.038, 18), brassMat);
  lampBase.position.set(0, 0.019, 0);
  lampGrp.add(lampBase);
  const lampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0),
    new THREE.Vector3(0, 1.50, 0),
    new THREE.Vector3(0.22, 1.92, 0.16),
    new THREE.Vector3(0.56, 1.82, 0.34)
  ]);
  lampGrp.add(new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 22, 0.015, 8, false), brassMat));

  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.22, 0.24, 20, 1, true),
    createPhysicalMat('#F9DFAD', 0.72, 0.0, {
      emissive: new THREE.Color('#FFAA44'),
      emissiveIntensity: 1.05,
      side: THREE.DoubleSide
    })
  );
  lampShade.position.set(0.58, 1.72, 0.36);
  lampGrp.add(lampShade);

  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#FFF2C8' })
  );
  lampBulb.position.set(0.58, 1.66, 0.36);
  lampGrp.add(lampBulb);

  // Lambadan berjere doğru inen yumuşak sıcak ışık huzmesi (karanlık odada lambanın etkisini vurgular!)
  const lightCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.88, 1.58, 22, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#FFCF82',
      transparent: true,
      opacity: 0.065,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  lightCone.position.set(0.58, 0.85, 0.36);
  lampGrp.add(lightCone);

  group.add(lampGrp);

  // Lamba ışığında yavaşça süzülen sıcak toz zerreleri
  const calmMotes = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: '#FFE09E', transparent: true, opacity: 0.44, depthWrite: false });
  const moteGeo = new THREE.SphereGeometry(0.010, 6, 6);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    m.userData = {
      bx: -0.95 + (i % 4) * 0.34,
      by: 0.90 + Math.floor(i / 4) * 0.30,
      bz: -0.58 + (i % 3) * 0.34,
      phase: i * 1.1
    };
    group.add(m);
    calmMotes.push(m);
  }

  const _camLocal = new THREE.Vector3();

  // Kitap-el 3B fiziksel temas & 7 aşamalı esnek sayfa çevirme yardımcı vektörleri (0 kapak/sayfa içe geçmesi!)
  // Kitap dış kapak kenarları bookGroup yerel x = ±0.1475, z = +0.0484 -> bilekler ±0.178 dış kenarda oturur!
  const _readLeftTarget = new THREE.Vector3();
  const _readRightTarget = new THREE.Vector3();
  const _readRightSmooth = new THREE.Vector3();
  const _readLeftSmooth = new THREE.Vector3();
  const _readCornerLocal = new THREE.Vector3();
  const _readHoldLeftLocal = new THREE.Vector3(0.178, -0.094, 0.028);
  const _readHoldRightLocal = new THREE.Vector3(-0.178, -0.094, 0.028);
  const _readPalmLeftBook = new THREE.Vector3(-0.82, 0.16, 0.55).normalize();
  const _readPalmRightHoldBook = new THREE.Vector3(0.82, 0.16, 0.55).normalize();
  const _readPalmRightTurnBook = new THREE.Vector3(0.28, -0.20, -0.94).normalize();
  const _readPalmTmp = new THREE.Vector3();
  const _readPalmLeftScene = new THREE.Vector3();
  const _readPalmRightScene = new THREE.Vector3();
  const _readBookQ = new THREE.Quaternion();
  const _readGroupQInv = new THREE.Quaternion();
  const _readPoleL = new THREE.Vector3(-0.42, -0.82, -0.38);
  const _readPoleR = new THREE.Vector3(0.42, -0.82, -0.38);
  let _readHandsInitialized = false;

  return {
    group,
    reset() {
      _readHandsInitialized = false;
    },
    cameraPreset: {
      // Kapalı okuma odası içinde berjer, kütüphane, şömine ve Yıldızlı Gece tablosunu sıcak kadrajlar
      position: [1.58, 1.50, 1.72],
      target: [-0.14, 0.90, -0.24]
    },
    zoomProfile: {
      minDistance: 0.72,
      maxDistance: 3.45,
      enablePan: false,
      minPolarAngle: 0.42,
      maxPolarAngle: Math.PI * 0.55,
      // Kapalı oda kamera kilidi: mouse zoom out ile evin dışına çıkılamaz!
      bounds: {
        minX: -1.96,
        maxX: 1.96,
        minY: 0.42,
        maxY: 2.34,
        minZ: -1.62,
        maxZ: 1.92
      }
    },
    // Gerçekçi loş gece odası: genel ortam ışığı %16'ya kısılır, odayı gerçekten
    // sıcak okuma lambaderi (A) ve dans eden şömine alevi (B) aydınlatır!
    lightConfig: {
      ambientScale: 0.16,
      a: { color: '#FFBE66', intensity: 3.65, distance: 4.8, decay: 1.85, pos: [-0.72, 1.56, -0.44] },
      b: { color: '#FF7A2B', intensity: 3.25, distance: 5.2, decay: 1.75, pos: [1.72, 0.54, 0.08] }
    },
    update(ch, delta, t, _audioEnergy, opacity, _camera, sceneManager) {
      // Tüm 4 oda duvarı ve tavan daima kapalı kalır — dışarıya yalnızca pencereden bakılır!

      const p = ch.parts;
      const isFem = ch.gender === 'female';

      // Büyük berjer koltuğun tam ortasında rahat ve 0mm çakışmasız oturuş
      ch.root.position.set(-0.21, 0.0, -0.27);
      ch.root.rotation.set(0, 0.24, 0);

      p.hips.position.set(0, 0.56, 0);
      const breath = Math.sin(t * 1.12);
      p.torso.rotation.set(-0.05 + breath * 0.012, 0, 0);

      // Satır takibi (soldan sağa sakin okuma) + her 7.4 saniyede kesintisiz, sıfır-sıçramalı gerçekçi sayfa çevirme!
      const dt = Math.min(delta, 0.05);
      const pagePeriod = 7.4;
      const pagePhase = (t % pagePeriod) / pagePeriod;
      const turnActive = pagePhase > 0.48;
      const turnU = turnActive ? (pagePhase - 0.48) / 0.52 : 0; // 0..1 (~3.85 sn akıcı gerçekçi dönüş!)

      const scanWave = Math.sin(t * 1.35) * 0.092;
      const lookFollowPage = turnActive ? Math.sin(turnU * Math.PI) * 0.085 : 0;
      p.headPivot.rotation.set(0.38 + Math.sin(t * 0.85) * 0.014, scanWave * (1 - lookFollowPage * 3) + lookFollowPage, 0);

      // Okuma sırasında canlı göz satır takibi + doğal göz kırpma
      const blinkMod = (t + 0.9) % 4.4;
      const blinkAmt = blinkMod < 0.13 ? Math.sin((blinkMod / 0.13) * Math.PI) : 0;
      const eyeYaw = turnActive
        ? THREE.MathUtils.lerp(0.18, -0.18, Math.min(1, Math.max(0, (turnU - 0.18) / 0.62)))
        : Math.sin(t * 1.35) * 0.18;
      setEyeGaze(ch, 0.34, eyeYaw, blinkAmt);

      p.leftLeg.hip.rotation.set(-1.42, 0.08, 0);
      p.leftLeg.knee.rotation.set(1.44, 0, 0);
      p.leftLeg.foot.rotation.set(0, 0, 0);
      p.rightLeg.hip.rotation.set(-1.42, -0.08, 0);
      p.rightLeg.knee.rotation.set(1.44, 0, 0);
      p.rightLeg.foot.rotation.set(0, 0, 0);

      // AÇIK KİTAP: Sayfalar okuyucunun gözüne dönük (rotY = PI, rotX = +0.62)
      if (p.bookGroup) {
        p.bookGroup.position.set(0, isFem ? 0.22 : 0.24, 0.34);
        p.bookGroup.rotation.set(0.62, Math.PI, 0);
      }

      // === GERÇEK 3B IK İLE KİTAP-EL FİZİKSEL TEMASI & KESİNTİSİZ FİZİKSEL SAYFA ÇEVİRME ===
      group.updateMatrixWorld(false);
      ch.root.updateMatrixWorld(true);

      const updateFlexPage = p.bookGroup?.userData?.updateFlexibleBookPage;
      // Quintic smootherstep: başlangıç ve bitişte sıfır ivme sıçraması -> doğal insan eli ve kâğıt akışı!
      const smooth01 = (x) => {
        const c = THREE.MathUtils.clamp(x, 0, 1);
        return c * c * c * (c * (c * 6 - 15) + 10);
      };

      // Sol el: kitabın sol dış kapağına doğrudan temas edip kavrar (0 hava boşluğu!)
      _readLeftTarget.copy(_readHoldLeftLocal);
      p.bookGroup.localToWorld(_readLeftTarget);
      group.worldToLocal(_readLeftTarget);

      // Çevrilen sayfa HER ZAMAN görünür kalır (u=0'da sağ sayfanın, u=1'de sol sayfanın TAM üstünde yatar -> 0 ani eklenme/kaybolma!)
      let rightPinchBlend = 0;
      let palmTurnBlend = 0;

      if (!turnActive || !updateFlexPage) {
        if (p.turningPagePivot) {
          p.turningPagePivot.visible = true;
          p.turningPagePivot.rotation.set(0, 0, 0);
        }
        updateFlexPage?.(0);
        _readRightTarget.copy(_readHoldRightLocal);
      } else {
        p.turningPagePivot.visible = true;
        p.turningPagePivot.rotation.set(0, 0, 0);

        if (turnU < 0.16) {
          // 1. Aşama: Sağ el dış kapağın tamamen DIŞINDAN (-X) yumuşak bir yayla sayfanın alt-dış köşesine uzanır
          const s = smooth01(turnU / 0.16);
          updateFlexPage(0, _readCornerLocal);
          const outSwing = Math.sin(s * Math.PI);
          _readRightTarget.set(
            THREE.MathUtils.lerp(_readHoldRightLocal.x, _readCornerLocal.x - 0.015, s) - outSwing * 0.048,
            THREE.MathUtils.lerp(_readHoldRightLocal.y, _readCornerLocal.y - 0.055, s),
            THREE.MathUtils.lerp(_readHoldRightLocal.z, _readCornerLocal.z + 0.046, s) + outSwing * 0.056
          );
          palmTurnBlend = s;
          rightPinchBlend = s * 0.52;
        } else if (turnU < 0.28) {
          // 2. Aşama: Parmaklar sayfa köşesini kavrar ve ÖNCE köşeyi yavaşça soyup esneterek kaldırır!
          const s = smooth01((turnU - 0.16) / 0.12);
          updateFlexPage(s * 0.12, _readCornerLocal);
          _readRightTarget.set(_readCornerLocal.x - 0.015, _readCornerLocal.y - 0.055, _readCornerLocal.z + 0.044);
          palmTurnBlend = 1.0;
          rightPinchBlend = 0.52 + s * 0.48;
        } else if (turnU < 0.74) {
          // 3. Aşama: Doğal çan-eğrisi hızıyla esnek kâğıt sırt üzerinden kavisle çevrilir; parmak teması %100 korunur!
          const s = smooth01((turnU - 0.28) / 0.46);
          const pageU = 0.12 + s * 0.82;
          updateFlexPage(pageU, _readCornerLocal);
          _readRightTarget.set(
            _readCornerLocal.x - THREE.MathUtils.lerp(0.015, 0.011, s),
            _readCornerLocal.y - 0.055,
            _readCornerLocal.z + 0.044
          );
          palmTurnBlend = 1.0;
          rightPinchBlend = 1.0;
        } else if (turnU < 0.85) {
          // 4. Aşama: Sayfa sol bloğa yastıklı biçimde yerleşirken parmaklar son dokunuşu tamamlayıp +Z dışarı serbest kalır!
          const s = smooth01((turnU - 0.74) / 0.11);
          const settleU = 0.94 + Math.min(1, s * 1.35) * 0.06;
          updateFlexPage(settleU, _readCornerLocal);
          const releaseLift = smooth01((s - 0.25) / 0.75);
          _readRightTarget.set(
            _readCornerLocal.x - 0.011,
            _readCornerLocal.y - 0.055,
            _readCornerLocal.z + 0.044 + releaseLift * 0.056
          );
          palmTurnBlend = 1.0 - releaseLift * 0.25;
          rightPinchBlend = 1.0 - releaseLift * 0.88;
        } else {
          // 5. Aşama: Sayfa sol blokta tam düz otururken el sayfaların üstünden ve sağ kapağın dışından rahatça geri çekilir!
          const s = smooth01((turnU - 0.85) / 0.15);
          updateFlexPage(1.0, _readCornerLocal);

          const p0x = _readCornerLocal.x - 0.011;
          const p0y = _readCornerLocal.y - 0.055;
          const p0z = _readCornerLocal.z + 0.100;
          const p1x = -0.052;
          const p1y = -0.088;
          const p1z = 0.168;
          const p2x = -0.226;
          const p2y = -0.094;
          const p2z = 0.118;
          const p3x = _readHoldRightLocal.x;
          const p3y = _readHoldRightLocal.y;
          const p3z = _readHoldRightLocal.z;

          const omt = 1 - s;
          const b0 = omt * omt * omt;
          const b1 = 3 * omt * omt * s;
          const b2 = 3 * omt * s * s;
          const b3 = s * s * s;
          _readRightTarget.set(
            b0 * p0x + b1 * p1x + b2 * p2x + b3 * p3x,
            b0 * p0y + b1 * p1y + b2 * p2y + b3 * p3y,
            b0 * p0z + b1 * p1z + b2 * p2z + b3 * p3z
          );
          palmTurnBlend = 0.75 * (1.0 - s);
          rightPinchBlend = 0.12 * (1.0 - s);
        }
      }

      p.bookGroup.localToWorld(_readRightTarget);
      group.worldToLocal(_readRightTarget);

      if (!_readHandsInitialized) {
        _readLeftSmooth.copy(_readLeftTarget);
        _readRightSmooth.copy(_readRightTarget);
        _readHandsInitialized = true;
      } else {
        const handAlpha = 1 - Math.exp(-dt * 20.0);
        _readLeftSmooth.lerp(_readLeftTarget, handAlpha);
        _readRightSmooth.lerp(_readRightTarget, handAlpha);
      }

      solveArmIK(group, ch, p.leftArm, _readLeftSmooth, -1, _readPoleL);
      solveArmIK(group, ch, p.rightArm, _readRightSmooth, 1, _readPoleR);

      // Kitap düzlemine göre avuç yönlerini hesapla: tutarken kapağa sarılır, çevirirken sayfaya döner!
      p.bookGroup.getWorldQuaternion(_readBookQ);
      group.getWorldQuaternion(_readGroupQInv).invert();
      _readPalmLeftScene.copy(_readPalmLeftBook).applyQuaternion(_readBookQ).applyQuaternion(_readGroupQInv).normalize();
      _readPalmTmp.copy(_readPalmRightHoldBook).lerp(_readPalmRightTurnBook, palmTurnBlend).normalize();
      _readPalmRightScene.copy(_readPalmTmp).applyQuaternion(_readBookQ).applyQuaternion(_readGroupQInv).normalize();

      const leftBookRoll = computeHandRollForWorldPalm(group, p.leftArm, _readPalmLeftScene, 0.48);
      const rightBookRoll = computeHandRollForWorldPalm(group, p.rightArm, _readPalmRightScene, -0.48);
      p.leftArm.setHandPose?.('book', 1.0, { roll: leftBookRoll, pitch: 0.08 });
      p.rightArm.setHandPose?.(rightPinchBlend > 0.35 ? 'pinch' : 'book', rightPinchBlend > 0.35 ? rightPinchBlend : 1.0, {
        roll: rightBookRoll,
        pitch: THREE.MathUtils.lerp(0.08, -0.10, palmTurnBlend)
      });

      // Gerçekçi şömine alevi, parlayan közler ve yükselen kıvılcımlar!
      for (const fl of flames) {
        const flick = 0.84 + 0.26 * Math.sin(t * 7.8 + fl.userData.phase) + 0.12 * Math.cos(t * 14.2 + fl.userData.phase);
        fl.scale.set(0.90 + 0.12 * flick, flick, 0.90 + 0.12 * flick);
        fl.position.y = fl.userData.baseY + (flick - 1) * 0.04;
        fl.position.z = fl.userData.baseZ + Math.sin(t * 6.5 + fl.userData.phase) * 0.014;
      }

      for (const em of emberGlowMeshes) {
        const pulse = 0.88 + 0.18 * Math.sin(t * 3.4 + em.userData.phase);
        em.scale.set(1.2 * pulse, 0.55 * pulse, 1.1 * pulse);
      }

      for (const sp of fireSparks) {
        const cyc = (t * 0.42 + sp.userData.phase) % 1;
        sp.position.set(
          sp.userData.xOff + Math.sin(t * 5.0 + sp.userData.phase * 10) * 0.025,
          0.26 + cyc * 0.52,
          sp.userData.zOff + Math.cos(t * 4.2 + sp.userData.phase * 12) * 0.03
        );
        sp.material.opacity = Math.sin(cyc * Math.PI) * 0.92 * opacity;
      }

      if (sceneManager?.dioramaLightB) {
        sceneManager.dioramaLightB.intensity = 3.1 + Math.sin(t * 6.8) * 0.42 + Math.cos(t * 12.4) * 0.18;
      }

      // Çay buharı
      for (const puff of steamPuffs) {
        const cyc = (t * 0.26 + puff.userData.phase) % 1;
        puff.position.set(
          0.11 + Math.sin(t * 1.8 + puff.userData.phase * 6) * 0.024,
          0.66 + cyc * 0.24,
          0.08 + Math.cos(t * 1.5 + puff.userData.phase * 6) * 0.018
        );
        puff.scale.setScalar(0.65 + cyc * 1.25);
        puff.material.opacity = Math.sin(cyc * Math.PI) * 0.28 * opacity;
      }

      // Lamba ışığında süzülen toz zerreleri
      for (const m of calmMotes) {
        const u = m.userData;
        m.position.set(
          u.bx + Math.sin(t * 0.45 + u.phase) * 0.10,
          u.by + Math.cos(t * 0.38 + u.phase) * 0.08,
          u.bz + Math.sin(t * 0.32 + u.phase * 1.3) * 0.08
        );
      }
    }
  };
}
