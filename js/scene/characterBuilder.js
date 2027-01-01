/**
 * characterBuilder.js
 * ------------------------------------------------------------
 * Geliştirilmiş, daha gerçekçi oranlara ve kıyafet detaylarına
 * sahip 3D Kız ve Erkek ana karakterleri, metro için arka plan
 * yolcuları ve yürüyüş sahnesinde karakteri takip eden sevimli-garip
 * yoldaş köpek modeli üreticisi.
 */

import * as THREE from 'three';
import { createFabricTexture } from './dioramas/dioramaMaterials.js?v=v22';
import {
  markShared,
  optimizeCharacterHierarchy,
  bakeCharacterHands
} from './renderOptimizer.js?v=v1';

export { bakeCharacterHands };

// Tüm karakterlerde birebir aynı olan sabit yüz/kemer materyalleri (shader & state geçişi optimizasyonu!)
let _sharedCharMats = null;
function getSharedCharMats() {
  if (_sharedCharMats) return _sharedCharMats;
  _sharedCharMats = {
    eyeMat: markShared(makeMat('#1D1715', 0.18, 0.0, { clearcoat: 0.75 })),
    blushMat: markShared(makeMat('#E48F8A', 0.68, 0.0, { opacity: 0.36 })),
    catchlightMat: markShared(
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.94 })
    ),
    smileMat: markShared(makeMat('#A65A51', 0.52, 0.0)),
    beltMat: markShared(makeMat('#2C2521', 0.45, 0.12)),
    collarWellMat: markShared(makeMat('#2C211D', 0.92, 0.0))
  };
  return _sharedCharMats;
}

const PALETTES = {
  female: {
    skin: '#ECC4AE',
    hair: '#3A251D',
    top: '#D46E5A',
    topWeave: 'rgba(130, 42, 28, 0.16)',
    shirtInner: '#F6EFE6',
    bottom: '#3C4A5C',
    bottomWeave: 'rgba(20, 28, 40, 0.18)',
    shoes: '#F2ECE3',
    sole: '#3B3532',
    accent: '#E9B95F'
  },
  male: {
    skin: '#E4BA9F',
    hair: '#29201C',
    top: '#4A776F',
    topWeave: 'rgba(25, 58, 52, 0.18)',
    shirtInner: '#F0EAE0',
    bottom: '#393D45',
    bottomWeave: 'rgba(18, 20, 26, 0.2)',
    shoes: '#EAE2D6',
    sole: '#363230',
    accent: '#E58A5E'
  }
};

function makeMat(hex, roughness = 0.62, metalness = 0.02, extra = {}) {
  const {
    clearcoat: _c,
    clearcoatRoughness: _cr,
    sheen: _s,
    sheenRoughness: _sr,
    sheenColor: _sc,
    ...stdExtra
  } = extra;
  const opacity = stdExtra.opacity ?? 1.0;
  const isTransparent = stdExtra.transparent ?? opacity < 0.99;

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness,
    transparent: isTransparent,
    opacity,
    ...stdExtra
  });
}

// Paylaşılan tek-parça organik 3B insan eli geometrileri (0 ayrı şişlik/küre, 0 düz karton avuç, 60 FPS!)
let _sharedHandGeos = null;

/**
 * Bilekten parmak kökü kemerine kadar TEK PARÇA, kesintisiz 3B organik insan avucu + bilek geometrisi üretir.
 * Düz extrude levha, yapay bilek topu veya çıkıntılı thenar küresi yoktur; tüm anatomik kavisler
 * pürüzsüz tek yüzey üzerinde yumuşak normal dağılımıyla modellenir!
 */
function buildSculptedPalmGeo(side = 1) {
  const V_RINGS = 18;
  const U_SEGS = 28;

  // Bilek içi (+0.026) -> ince oval bilek (+0.006) -> avuç ortası (-0.020) -> yuvarlak eklem kemeri (-0.0435)
  const STATIONS = [
    { u: 0.00, y:  0.026, rx: 0.0194, rz: 0.0176 },
    { u: 0.14, y:  0.014, rx: 0.0176, rz: 0.0138 },
    { u: 0.26, y:  0.004, rx: 0.0174, rz: 0.0120 },
    { u: 0.40, y: -0.008, rx: 0.0196, rz: 0.0116 },
    { u: 0.58, y: -0.021, rx: 0.0224, rz: 0.0108 },
    { u: 0.78, y: -0.034, rx: 0.0228, rz: 0.0094 },
    { u: 0.90, y: -0.040, rx: 0.0215, rz: 0.0074 },
    { u: 0.96, y: -0.042, rx: 0.0194, rz: 0.0044 },
    { u: 1.00, y: -0.0432, rx: 0.0168, rz: 0.0005 }
  ];

  function sampleStation(u) {
    for (let k = 0; k < STATIONS.length - 1; k++) {
      const a = STATIONS[k];
      const b = STATIONS[k + 1];
      if (u <= b.u || k === STATIONS.length - 2) {
        const t = THREE.MathUtils.clamp((u - a.u) / Math.max(1e-5, b.u - a.u), 0, 1);
        const s = t * t * (3 - 2 * t);
        return {
          y: THREE.MathUtils.lerp(a.y, b.y, s),
          rx: THREE.MathUtils.lerp(a.rx, b.rx, s),
          rz: THREE.MathUtils.lerp(a.rz, b.rz, s)
        };
      }
    }
    return STATIONS[STATIONS.length - 1];
  }

  const positions = [];
  const indices = [];

  for (let j = 0; j <= V_RINGS; j++) {
    const u = j / V_RINGS;
    const st = sampleStation(u);
    const archW = Math.pow(Math.max(0, (u - 0.40) / 0.60), 1.35);
    const midBlend = Math.sin(Math.max(0, (u - 0.24) / 0.76) * Math.PI);
    const pExp = 2.0 + 0.26 * midBlend; // Bilekte & eklem ucunda yuvarlak, avuç ortasında doğal hafif yassı!

    for (let i = 0; i <= U_SEGS; i++) {
      const theta = (i / U_SEGS) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta); // +1: avuç içi (+Z), -1: el sırtı (-Z)
      const radial = side * c;   // +1: başparmak/işaret tarafı, -1: serçe tarafı

      const sc = Math.sign(c) * Math.pow(Math.abs(c), 2 / pExp);
      const ss = Math.sign(s) * Math.pow(Math.abs(s), 2 / pExp);

      // Doğal eklem kemeri: orta parmak kökü en altta, serçe kenarı hafif yukarı kıvrılır
      const pinkyLift = archW * Math.pow(Math.max(0, -radial), 1.3) * 0.0052;
      const midDrop = archW * Math.exp(-Math.pow((radial - 0.20) * 1.8, 2)) * -0.0014;

      // Tek yüzey içine yedirilen pürüzsüz anatomik avuç kavisleri (0 ayrı küre, 0 çıkıntı!)
      const palmSide = Math.max(0, s);
      const thenar = palmSide * Math.exp(-Math.pow((u - 0.50) / 0.16, 2)) * Math.exp(-Math.pow((radial - 0.68) / 0.46, 2)) * 0.0020;
      const hypo = palmSide * Math.exp(-Math.pow((u - 0.56) / 0.18, 2)) * Math.exp(-Math.pow((radial + 0.74) / 0.42, 2)) * 0.0011;
      const cup = palmSide * Math.exp(-Math.pow((u - 0.64) / 0.17, 2)) * Math.exp(-Math.pow(radial / 0.54, 2)) * -0.0013;
      const thumbRootFlare = Math.max(0, radial) * Math.exp(-Math.pow((u - 0.52) / 0.20, 2)) * 0.0018;

      const x = sc * (st.rx + thumbRootFlare);
      const y = st.y + pinkyLift + midDrop;
      const z = ss * st.rz + thenar + hypo + cup;
      positions.push(x, y, z);
    }
  }

  const stride = U_SEGS + 1;
  for (let j = 0; j < V_RINGS; j++) {
    for (let i = 0; i < U_SEGS; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = (j + 1) * stride + i;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // Üst bilek kapağı (manşet içinde tamamen kapalı su geçirmez geometri)
  const topCenterIdx = positions.length / 3;
  positions.push(0, 0.026, 0);
  for (let i = 0; i < U_SEGS; i++) {
    indices.push(topCenterIdx, i + 1, i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tek parça yumuşak boğumlu, dikişsiz eklem kubbeli organik parmak boğumu üretir.
 * (Ayrı silindir + küre kesişim halkası oluşturmaz; bükülünce eklem pürüzsüz döner!)
 */
function buildTaperedPhalanxGeo(rTop, rBot, len, isTip = false) {
  const pts = [];
  const capSteps = 5;
  // Üst eklem yarım küresi (y = +rTop*0.86 .. 0)
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI * 0.5);
    pts.push(new THREE.Vector2(Math.max(0.0002, Math.sin(a) * rTop), Math.cos(a) * rTop * 0.86));
  }
  // Hafif ince belli doğal parmak gövdesi (y = 0 .. -len)
  const bodySteps = 6;
  for (let i = 1; i <= bodySteps; i++) {
    const t = i / bodySteps;
    const baseR = THREE.MathUtils.lerp(rTop, rBot, t);
    const waist = 1.0 - Math.sin(t * Math.PI) * 0.065;
    pts.push(new THREE.Vector2(baseR * waist, -t * len));
  }
  // Alt eklem / parmak ucu yuvarlak kubbesi
  const tipStretch = isTip ? 1.08 : 0.86;
  for (let i = 1; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI * 0.5);
    pts.push(new THREE.Vector2(Math.max(0.0002, Math.cos(a) * rBot), -len - Math.sin(a) * rBot * tipStretch));
  }
  // Three.js LatheGeometry dışa bakan normal için noktaların aşağıdan yukarı (+Y artan) sıralı olmasını ister!
  pts.reverse();
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.scale(1.0, 1.0, isTip ? 0.86 : 0.91);
  geo.computeVertexNormals();
  return geo;
}

function getSharedHandGeos() {
  if (_sharedHandGeos) return _sharedHandGeos;

  _sharedHandGeos = {
    palmRight: markShared(buildSculptedPalmGeo(1)),
    palmLeft: markShared(buildSculptedPalmGeo(-1)),
    // Başparmak 1. tarak kemiği kök köprüsü (avuç yanından pürüzsüz akar, çıkıntılı küre yok!)
    thumbMetacarpal: markShared(buildTaperedPhalanxGeo(0.0080, 0.0063, 0.0155, false)),
    // Gerçek oranlı 5 parmak boğumları (paylaşılan hafif geometriler!)
    indexProx:  markShared(buildTaperedPhalanxGeo(0.0055, 0.0048, 0.0225, false)),
    indexDist:  markShared(buildTaperedPhalanxGeo(0.0047, 0.0039, 0.0168, true)),
    middleProx: markShared(buildTaperedPhalanxGeo(0.0057, 0.0050, 0.0252, false)),
    middleDist: markShared(buildTaperedPhalanxGeo(0.0049, 0.0041, 0.0182, true)),
    ringProx:   markShared(buildTaperedPhalanxGeo(0.0054, 0.0047, 0.0234, false)),
    ringDist:   markShared(buildTaperedPhalanxGeo(0.0046, 0.0038, 0.0170, true)),
    pinkyProx:  markShared(buildTaperedPhalanxGeo(0.0048, 0.0041, 0.0182, false)),
    pinkyDist:  markShared(buildTaperedPhalanxGeo(0.0040, 0.0033, 0.0138, true)),
    thumbProx:  markShared(buildTaperedPhalanxGeo(0.0060, 0.0053, 0.0168, false)),
    thumbDist:  markShared(buildTaperedPhalanxGeo(0.0052, 0.0044, 0.0148, true))
  };
  return _sharedHandGeos;
}

const _palmQScene = new THREE.Quaternion();
const _palmQElbow = new THREE.Quaternion();
const _palmVec = new THREE.Vector3();

/**
 * IK ile yönlendirilmiş bir kolun önkol/el pronasyon-supinasyon açısını (rotation.y = roll),
 * avuç içi normalinin (+Z) sahnedeki hedef yöne (ör. aşağı = (0,-1,0) veya içe) tam hizalanacak
 * biçimde analitik hesaplar. Dirsek hangi yükseklikte olursa olsun el ASLA ters dönmez!
 */
export function computeHandRollForWorldPalm(sceneGroup, arm, desiredPalmSceneVec, fallbackRoll = 0) {
  if (!sceneGroup || !arm?.elbow || !desiredPalmSceneVec) return fallbackRoll;
  arm.elbow.updateWorldMatrix(true, false);
  sceneGroup.getWorldQuaternion(_palmQScene);
  arm.elbow.getWorldQuaternion(_palmQElbow).invert();
  _palmVec.copy(desiredPalmSceneVec).applyQuaternion(_palmQScene).applyQuaternion(_palmQElbow);
  if (Math.hypot(_palmVec.x, _palmVec.z) < 0.05) return fallbackRoll;
  return Math.atan2(_palmVec.x, _palmVec.z);
}

// === PAYLAŞILAN TAM ANALİTİK 2-KEMİKLİ 3B KOL IK ÇÖZÜCÜSÜ ===
// Karakterin elini sahnedeki herhangi bir (x, y, z) hedefine (kitap kapağı, bükülen sayfa köşesi,
// kalem, satranç taşı, piyano tuşu, öğretmen çubuğu) sıfır çöp nesneyle ve doğal dirsek bükülmesiyle oturtur!
const _ikWorld = new THREE.Vector3();
const _ikTarget = new THREE.Vector3();
const _ikV = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPole = new THREE.Vector3();
const _ikBend = new THREE.Vector3();
const _ikU1 = new THREE.Vector3();
const _ikU2 = new THREE.Vector3();
const _ikElbowPos = new THREE.Vector3();
const _ikClamped = new THREE.Vector3();
const _ikX = new THREE.Vector3();
const _ikY = new THREE.Vector3();
const _ikZ = new THREE.Vector3();
const _ikMat = new THREE.Matrix4();

export function solveArmIK(
  sceneGroup,
  ch,
  arm,
  targetSceneVec,
  sideSign,
  poleHint = null,
  outElbowScene = null,
  skipMatrixUpdate = false
) {
  const torso = ch.parts.torso;
  const L1 = 0.25;
  const L2 = 0.255;

  if (!skipMatrixUpdate) {
    sceneGroup.updateMatrixWorld(false);
    ch.root.updateMatrixWorld(true);
  }

  _ikWorld.copy(targetSceneVec);
  sceneGroup.localToWorld(_ikWorld);
  _ikTarget.copy(_ikWorld);
  torso.worldToLocal(_ikTarget);

  const shPos = arm.shoulder.position;
  _ikV.subVectors(_ikTarget, shPos);
  const rawLen = _ikV.length();
  if (rawLen < 1e-4) return;

  const d = THREE.MathUtils.clamp(rawLen, 0.09, L1 + L2 - 0.005);
  _ikDir.copy(_ikV).divideScalar(rawLen);

  if (poleHint) {
    _ikPole.copy(poleHint).normalize();
  } else {
    _ikPole.set(sideSign * 0.45, -0.78, -0.52).normalize();
  }

  const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const alpha = Math.acos(cosAlpha);
  const cosBeta = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
  const beta = Math.acos(cosBeta);

  _ikBend.copy(_ikPole).addScaledVector(_ikDir, -_ikPole.dot(_ikDir));
  if (_ikBend.lengthSq() < 1e-5) {
    _ikBend.set(sideSign, -1, 0).addScaledVector(_ikDir, -sideSign * _ikDir.x + _ikDir.y);
  }
  _ikBend.normalize();

  _ikU1.copy(_ikDir).multiplyScalar(Math.cos(alpha)).addScaledVector(_ikBend, Math.sin(alpha)).normalize();
  _ikElbowPos.copy(shPos).addScaledVector(_ikU1, L1);
  _ikClamped.copy(shPos).addScaledVector(_ikDir, d);
  _ikU2.subVectors(_ikClamped, _ikElbowPos).normalize();

  if (outElbowScene) {
    outElbowScene.copy(_ikElbowPos);
    torso.localToWorld(outElbowScene);
    sceneGroup.worldToLocal(outElbowScene);
  }

  _ikY.copy(_ikU1).negate();
  _ikZ.copy(_ikU2).addScaledVector(_ikU1, -_ikU2.dot(_ikU1));
  if (_ikZ.lengthSq() < 1e-6) {
    _ikZ.copy(_ikBend).negate();
  }
  _ikZ.normalize();
  _ikX.crossVectors(_ikY, _ikZ).normalize();
  _ikZ.crossVectors(_ikX, _ikY).normalize();

  _ikMat.makeBasis(_ikX, _ikY, _ikZ);
  arm.shoulder.quaternion.setFromRotationMatrix(_ikMat);
  arm.elbow.rotation.set(-(Math.PI - beta), 0, 0);
}

/**
 * Gerçek insan anatomisine uygun tek-parça organik avuçlu 5 parmaklı eklemli el modeli:
 *  - Manşetten eklem kemerine kadar kesintisiz tek-yüzey bilek + avuç içi (0 şişlik, 0 düz karton kenar)
 *  - Avucun içine gömülmeden yuvarlak eklem kemerinden doğal uzanan, dikişsiz kapsül boğumlu 4 parmak
 *  - Avuç yanından 1. tarak kemiğiyle akıcı çıkan karşıt açılı başparmak
 *  - Önkol pronasyon/supinasyon ekseni (order = 'YXZ') ve 14 aktiviteye özel anatomik kavrama pozu!
 */
export function buildAnatomicalHand(side = 1, skinMat) {
  const g = getSharedHandGeos();
  const root = new THREE.Group();
  root.name = side > 0 ? 'hand_right' : 'hand_left';
  // Y = önkol pronasyon/supinasyon (roll), X = bilek fleksiyon/ekstansiyon (pitch), Z = radyal/ulnar sapma!
  root.rotation.order = 'YXZ';

  // Bilek + avuç içi + doğal thenar/hypothenar kavisleri TEK PARÇA pürüzsüz yüzey!
  const palm = new THREE.Mesh(side > 0 ? g.palmRight : g.palmLeft, skinMat);
  root.add(palm);

  // Başparmak 1. tarak kemiği kökü (avuç yanından dışa-öne doğal akar -> 0 ayrı küre şişliği!)
  const thumbBase = new THREE.Mesh(g.thumbMetacarpal, skinMat);
  thumbBase.position.set(side * 0.0142, -0.0130, 0.0014);
  thumbBase.rotation.set(-0.28, 0, side * 0.48);
  root.add(thumbBase);

  function createFinger(x, y, z, proxGeo, distGeo, len1, splayZ = 0) {
    const prox = new THREE.Group();
    prox.position.set(x, y, z);
    prox.rotation.z = splayZ;
    root.add(prox);

    prox.add(new THREE.Mesh(proxGeo, skinMat));

    const dist = new THREE.Group();
    dist.position.set(0, -len1, 0);
    prox.add(dist);

    dist.add(new THREE.Mesh(distGeo, skinMat));

    return { prox, dist, baseSplayZ: splayZ };
  }

  // Yuvarlak eklem kemeriyle birebir eşleşen sıkı-doğal yerleşimli 4 parmak (0 boşluk, 0 içe gömülme!)
  const fingers = {
    index:  createFinger( side * 0.0158, -0.0400, 0.0004, g.indexProx,  g.indexDist,  0.0225,  side * 0.032),
    middle: createFinger( side * 0.0047, -0.0416, 0.0004, g.middleProx, g.middleDist, 0.0252,  side * 0.006),
    ring:   createFinger(-side * 0.0064, -0.0400, 0.0004, g.ringProx,   g.ringDist,   0.0234, -side * 0.015),
    pinky:  createFinger(-side * 0.0165, -0.0370, 0.0006, g.pinkyProx,  g.pinkyDist,  0.0182, -side * 0.046)
  };

  // Başparmak tarak kemiği ucundan (CMC/MCP) doğal açıyla çıkan eklemli başparmak!
  const thumb = createFinger(side * 0.0212, -0.0252, 0.0056, g.thumbProx, g.thumbDist, 0.0168, side * 0.42);
  thumb.prox.rotation.y = -side * 0.44;

  // Aktiviteye özel anatomik el pozları:
  //  - roll: önkol pronasyon/supinasyon (-side*PI/2 = doğal içe bakan avuç, PI = avuç aşağı tam pronasyon!)
  //  - pitch: bilek eğimi (>0 el sırtına ekstansiyon, <0 avuç içine fleksiyon)
  //  - proxX / distX: negatif değerler +Z avuç içine doğru doğal kapanır!
  const HAND_POSES = {
    relaxed: {
      // Doğal yürüyüş & ayakta duruş: avuçlar içe (gövdeye) dönük, başparmak öne bakar!
      roll: -side * Math.PI * 0.5, pitch: 0.0, yaw: 0.0,
      index:  [-0.24, -0.28], middle: [-0.30, -0.34], ring: [-0.36, -0.40], pinky: [-0.42, -0.46],
      thumbX: -0.28, thumbZ: 0.46, thumbDistX: -0.22
    },
    deskRest: {
      // Masa / defter / balkon korkuluğu üstünde dinlenen el: AVUÇ AŞAĞI, parmaklar yumuşak kavisli!
      roll: -side * Math.PI, pitch: 0.16, yaw: 0.0,
      index:  [-0.22, -0.24], middle: [-0.26, -0.28], ring: [-0.30, -0.32], pinky: [-0.34, -0.36],
      thumbX: -0.22, thumbZ: 0.42, thumbDistX: -0.16
    },
    piano: {
      // Klasik piyanist eli: AVUÇ AŞAĞI tuşlara dönük, kubbeli parmak uçları doğrudan tuşa iner!
      roll: -side * Math.PI, pitch: 0.24, yaw: 0.0,
      index:  [-0.50, -0.60], middle: [-0.54, -0.62], ring: [-0.52, -0.60], pinky: [-0.46, -0.54],
      thumbX: -0.26, thumbZ: 0.34, thumbDistX: -0.24
    },
    pinch: {
      // Satranç taşı kavrama & sayfa çevirme: AVUÇ AŞAĞI, başparmak + işaret + orta uçtan hassas tutar!
      roll: -side * Math.PI, pitch: -0.08, yaw: 0.0,
      index:  [-0.58, -0.62], middle: [-0.64, -0.66], ring: [-0.96, -0.88], pinky: [-1.06, -0.94],
      thumbX: -0.62, thumbZ: 0.14, thumbDistX: -0.52
    },
    pen: {
      // Üçlü tripod kalem tutuşu: yarı-pronasyon (avuç içe-aşağı), başparmak+işaret+orta kalemi sıkıca sarar!
      roll: -side * 2.26, pitch: 0.08, yaw: 0.0,
      index:  [-0.76, -0.70], middle: [-0.84, -0.78], ring: [-1.14, -0.98], pinky: [-1.22, -1.04],
      thumbX: -0.70, thumbZ: 0.10, thumbDistX: -0.44
    },
    pointer: {
      // Öğretmen tahta çubuğu tutuşu: 3 parmak sapı sıkıca sarar, başparmak karşıdan kilitleyerek sabitler!
      roll: -side * 1.92, pitch: -0.10, yaw: 0.0,
      index:  [-0.44, -0.42], middle: [-1.10, -1.04], ring: [-1.16, -1.06], pinky: [-1.12, -1.00],
      thumbX: -2.42, thumbY: -0.22, thumbZ: 0.14, thumbDistX: 0.96
    },
    grip: {
      // Dikey direk & sürgülü kapı kolu tam silindirik kavrama: 4 parmak ön-altı, başparmak karşı üst-önü sarar!
      roll: -side * Math.PI * 0.5, pitch: 0.0, yaw: 0.0,
      index:  [-1.00, -1.04], middle: [-1.08, -1.04], ring: [-1.02, -1.02], pinky: [-0.84, -0.92],
      thumbX: -2.68, thumbY: -0.18, thumbZ: 0.14, thumbDistX: 1.08
    },
    poleGrip: {
      // Dikey metro tutunma direği (r = 0.0155m, avuç yerel merkez (0, -0.026, +0.0280)) için
      // anatomik tam silindirik kavrama: 4 parmak direğin önünü sarar, başparmak tam karşı taraftan kilitler!
      roll: -side * Math.PI * 0.5, pitch: 0.02, yaw: 0.0,
      index:  [-1.00, -1.04], middle: [-1.08, -1.04], ring: [-1.02, -1.02], pinky: [-0.84, -0.92],
      thumbX: -2.74, thumbY: -0.16, thumbZ: 0.14, thumbDistX: 1.12
    },
    headphone: {
      // Müzik dinlerken kulaklık kapağına dokunma / ritim tutma: avuç başa (içe) dönük, nazik kavisli!
      roll: -side * Math.PI * 0.5, pitch: 0.08, yaw: 0.0,
      index:  [-0.34, -0.36], middle: [-0.38, -0.40], ring: [-0.42, -0.44], pinky: [-0.46, -0.46],
      thumbX: -0.30, thumbZ: 0.36, thumbDistX: -0.22
    },
    gesture: {
      // Doğal konuşma / dil dersi ifade jesti: avuç hafif içe-yukarı, zarif açık parmaklar (asla ters değil!)
      roll: -side * 1.18, pitch: 0.06, yaw: 0.0,
      index:  [-0.18, -0.20], middle: [-0.24, -0.26], ring: [-0.30, -0.32], pinky: [-0.36, -0.38],
      thumbX: -0.22, thumbZ: 0.44, thumbDistX: -0.16
    },
    phone: {
      // Telefon tutuşu (sol el): avuç hafif yukarı-içe, 4 parmak cihazın arkasını & kenarını kavrar!
      roll: -side * 0.42, pitch: 0.04, yaw: 0.0,
      index:  [-0.66, -0.72], middle: [-0.72, -0.78], ring: [-0.76, -0.80], pinky: [-0.80, -0.82],
      thumbX: -0.40, thumbZ: 0.22, thumbDistX: -0.26
    },
    swipe: {
      // Reels ekranını kaydıran sağ el: avuç telefona (içe-aşağı), işaret parmağı ekrana dokunur!
      roll: -side * 2.38, pitch: -0.10, yaw: 0.0,
      index:  [-0.22, -0.24], middle: [-0.92, -0.86], ring: [-1.04, -0.94], pinky: [-1.12, -1.00],
      thumbX: -0.48, thumbZ: 0.22, thumbDistX: -0.36
    },
    book: {
      // Açık ciltli kitap tutuşu: avuçlar içe-yukarı kitabın iki dış kapağını alttan destekler!
      roll: -side * 0.48, pitch: 0.06, yaw: 0.0,
      index:  [-0.36, -0.42], middle: [-0.40, -0.46], ring: [-0.44, -0.48], pinky: [-0.48, -0.50],
      thumbX: -0.34, thumbZ: 0.32, thumbDistX: -0.24
    },
    point: {
      // Satranç saati / düğme basma: AVUÇ AŞAĞI, işaret parmağı aşağı basar, diğerleri kıvrılır!
      roll: -side * Math.PI, pitch: -0.06, yaw: 0.0,
      index:  [-0.14, -0.18], middle: [-1.02, -0.92], ring: [-1.12, -0.98], pinky: [-1.20, -1.04],
      thumbX: -0.54, thumbZ: 0.20, thumbDistX: -0.42
    },
    fist: {
      // Atletik koşu eli: doğal içe bakan gevşek yumruk (başparmak öne/yukarı!)
      roll: -side * Math.PI * 0.5, pitch: 0.0, yaw: 0.0,
      index:  [-1.08, -1.05], middle: [-1.14, -1.10], ring: [-1.18, -1.12], pinky: [-1.22, -1.14],
      thumbX: -0.66, thumbZ: 0.16, thumbDistX: -0.56
    }
  };

  function setPose(poseName = 'relaxed', amount = 1.0, opts = null) {
    const base = HAND_POSES.relaxed;
    const dst = HAND_POSES[poseName] || base;
    const t = THREE.MathUtils.clamp(amount, 0, 1);
    const pressAmt = opts?.pressAmt ? THREE.MathUtils.clamp(opts.pressAmt, 0, 1) : 0;

    ['index', 'middle', 'ring', 'pinky'].forEach((k) => {
      const f = fingers[k];
      let px = THREE.MathUtils.lerp(base[k][0], dst[k][0], t);
      let dx = THREE.MathUtils.lerp(base[k][1], dst[k][1], t);
      // Piyano tuşuna basılırken ilgili parmaklar eklemden doğal aşağı baskı uygular!
      if (pressAmt > 0 && (k === 'index' || k === 'middle' || k === 'ring')) {
        const w = k === 'middle' ? 1.0 : 0.72;
        px -= pressAmt * 0.18 * w;
        dx -= pressAmt * 0.14 * w;
      }
      f.prox.rotation.x = px;
      f.dist.rotation.x = dx;
    });

    const baseThumbY = typeof base.thumbY === 'number' ? base.thumbY : -0.44;
    const dstThumbY = typeof dst.thumbY === 'number' ? dst.thumbY : -0.44;
    thumb.prox.rotation.x = THREE.MathUtils.lerp(base.thumbX, dst.thumbX, t);
    thumb.prox.rotation.y = side * THREE.MathUtils.lerp(baseThumbY, dstThumbY, t);
    thumb.prox.rotation.z = side * THREE.MathUtils.lerp(base.thumbZ, dst.thumbZ, t);
    thumb.dist.rotation.x = THREE.MathUtils.lerp(base.thumbDistX, dst.thumbDistX, t);

    // Önkol pronasyon/supinasyon (roll), bilek eğimi (pitch) & radyal sapma (yaw)
    const targetRoll = opts && typeof opts.roll === 'number'
      ? opts.roll
      : THREE.MathUtils.lerp(base.roll, dst.roll, t);
    const targetPitch = opts && typeof opts.pitch === 'number'
      ? opts.pitch
      : THREE.MathUtils.lerp(base.pitch, dst.pitch, t);
    const targetYaw = opts && typeof opts.yaw === 'number'
      ? opts.yaw
      : THREE.MathUtils.lerp(base.yaw, dst.yaw, t);

    root.rotation.set(targetPitch, targetRoll, targetYaw);
  }

  setPose('relaxed', 1.0);
  return { root, fingers, thumb, setPose };
}

/**
 * Gerçekçi dokuma kıyafetli, pürüzsüz eklemli Kız veya Erkek ana karakteri.
 */
export function buildStylizedCharacter(
  gender = 'female',
  customPalette = null,
  { includeAccessories = true, enableDynamicEyes = null } = {}
) {
  const pal = customPalette || PALETTES[gender] || PALETTES.female;
  const isFemale = gender === 'female';
  const useDynamicEyes = enableDynamicEyes !== null ? Boolean(enableDynamicEyes) : Boolean(includeAccessories);

  const root = new THREE.Group();
  root.name = `character_${gender}`;
  root.userData.dynamic = true;

  const skinMat = makeMat(pal.skin, 0.52, 0.0, { clearcoat: 0.14, sheen: 0.16 });
  const hairMat = makeMat(pal.hair, 0.54, 0.02, { clearcoat: 0.18, sheen: 0.28 });
  const topTex = createFabricTexture(pal.top, pal.topWeave || 'rgba(0,0,0,0.12)');
  const bottomTex = createFabricTexture(pal.bottom, pal.bottomWeave || 'rgba(0,0,0,0.15)');

  const topMat = makeMat('#FFFFFF', 0.80, 0.0, { map: topTex, clearcoat: 0.02, sheen: 0.42 });
  const innerMat = makeMat(pal.shirtInner || '#F5EFE6', 0.78, 0.0);
  const bottomMat = makeMat('#FFFFFF', 0.82, 0.0, { map: bottomTex, clearcoat: 0.0, sheen: 0.22 });
  const shoeMat = makeMat(pal.shoes, 0.60, 0.02);
  const soleMat = makeMat(pal.sole || '#363230', 0.75, 0.02);
  const sharedMats = getSharedCharMats();
  const eyeMat = sharedMats.eyeMat;
  const blushMat = sharedMats.blushMat;
  const catchlightMat = sharedMats.catchlightMat;
  const smileMat = sharedMats.smileMat;

  // Kalça kökü
  const hips = new THREE.Group();
  hips.position.set(0, 0.88, 0);
  root.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.152 : 0.158, 22, 18),
    bottomMat
  );
  pelvis.scale.set(1.06, 0.74, 0.82);
  hips.add(pelvis);

  // Bel kemer detayı
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.142 : 0.15, 0.014, 10, 28),
    sharedMats.beltMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.78, 1.0);
  belt.position.set(0, 0.045, 0);
  hips.add(belt);

  // Üst Gövde
  const torso = new THREE.Group();
  torso.position.set(0, 0.055, 0);
  hips.add(torso);

  const torsoProfile = isFemale
    ? [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.148, 0.02),
        new THREE.Vector2(0.130, 0.15),
        new THREE.Vector2(0.166, 0.34),
        new THREE.Vector2(0.156, 0.432),
        new THREE.Vector2(0.124, 0.458),
        new THREE.Vector2(0.076, 0.464),
        new THREE.Vector2(0.056, 0.442)
      ]
    : [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.156, 0.02),
        new THREE.Vector2(0.164, 0.18),
        new THREE.Vector2(0.194, 0.38),
        new THREE.Vector2(0.180, 0.462),
        new THREE.Vector2(0.134, 0.488),
        new THREE.Vector2(0.080, 0.494),
        new THREE.Vector2(0.058, 0.472)
      ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 28), topMat);
  torsoMesh.scale.set(1.08, 1.0, 0.76);
  torso.add(torsoMesh);

  // === GERÇEKÇİ HACİMLİ KAZAK LASTİK YAKASI & İÇ PAMUKLU TİŞÖRT YAKASI ===
  // 1) Saat-yönü-tersi (CCW) dışa bakan normaller -> sıfır ters yüz / boşluk.
  // 2) Boyun kökü tam yaka tabanında (headPivot) sabitlenir ve yaka açıklığı Z ekseninde de
  //    dengeli genişlikte (scale.z = 0.98, iç R = 0.058) tutularak baş +29° öne / -26° geriye /
  //    ±26° yana eğildiğinde bile boyun tişört yakasından ASLA geçmez (>=10.7mm temiz boşluk)!
  const collarY = isFemale ? 0.470 : 0.500;
  const collarGrp = new THREE.Group();
  collarGrp.position.set(0, collarY, 0.006);
  collarGrp.rotation.x = 0.04;
  collarGrp.scale.set(1.06, 1.0, 0.98);

  // Dış örgü kazak lastik yakası (CCW: dış duvar yukarı -> yuvarlak üst dudak -> iç duvar aşağı)
  const outerCollarProfile = [
    new THREE.Vector2(0.090, -0.022),
    new THREE.Vector2(0.094, -0.006),
    new THREE.Vector2(0.090,  0.008),
    new THREE.Vector2(0.080,  0.017),
    new THREE.Vector2(0.070,  0.017),
    new THREE.Vector2(0.064,  0.009),
    new THREE.Vector2(0.063, -0.016)
  ];
  const outerCollar = new THREE.Mesh(new THREE.LatheGeometry(outerCollarProfile, 28), topMat);
  collarGrp.add(outerCollar);

  // İç pamuklu tişört yakası (kazak lastiğinden ~4mm taşar; her yönde >=10.7mm boyun boşluğu!)
  const innerCollarProfile = [
    new THREE.Vector2(0.065, -0.014),
    new THREE.Vector2(0.064,  0.012),
    new THREE.Vector2(0.062,  0.021),
    new THREE.Vector2(0.059,  0.022),
    new THREE.Vector2(0.058,  0.018),
    new THREE.Vector2(0.058, -0.014)
  ];
  const innerCollar = new THREE.Mesh(new THREE.LatheGeometry(innerCollarProfile, 26), innerMat);
  collarGrp.add(innerCollar);

  // Yaka içi yumuşak gölge tabanı (yukarıdan bakıldığında gövde içi boşluk görünmez)
  const collarWell = new THREE.Mesh(
    new THREE.CircleGeometry(0.059, 20),
    sharedMats.collarWellMat
  );
  collarWell.rotation.x = -Math.PI / 2;
  collarWell.position.set(0, -0.012, 0);
  collarGrp.add(collarWell);
  torso.add(collarGrp);

  // Kazak alt lastik şeridi
  const hem = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.148 : 0.156, 0.016, 10, 28),
    topMat
  );
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(1.08, 0.77, 1.0);
  hem.position.set(0, 0.02, 0);
  torso.add(hem);

  // Boyun & Kafa: headPivot tam yaka tabanında (collarY + 0.002) yer alır -> baş öne/arkaya
  // eğildiğinde boyun kökü tahterevalli gibi arkaya fırlayıp yakayı DELMEZ!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, isFemale ? 0.472 : 0.502, 0.006);
  torso.add(headPivot);

  const neckProfile = [
    new THREE.Vector2(0.043, -0.010),
    new THREE.Vector2(0.043,  0.004),
    new THREE.Vector2(0.042,  0.044),
    new THREE.Vector2(0.044,  0.092),
    new THREE.Vector2(0.047,  0.136)
  ];
  const neck = new THREE.Mesh(new THREE.LatheGeometry(neckProfile, 24), skinMat);
  headPivot.add(neck);

  // Kafa yüksekliği eski dünya yüksekliğiyle birebir aynı kalır (0.472 + 0.240 = 0.712m!)
  const headCenter = new THREE.Group();
  headCenter.position.set(0, 0.240, 0.008);
  headPivot.add(headCenter);

  // Daha zarif oval çeneli kafa profili
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.164, 30, 24), skinMat);
  headMesh.scale.set(0.93, 1.08, 0.96);
  headMesh.userData.isCharacterHead = true;
  headCenter.add(headMesh);

  // Kulaklar
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), skinMat);
    ear.scale.set(0.5, 1.05, 0.72);
    ear.position.set(side * 0.152, -0.008, -0.012);
    headCenter.add(ear);
  });

  // İfade: gözler (isteğe bağlı gerçek zamanlı bakış & kırpma eklemli!), parlak bakış, kaşlar, burun, yumuşak tebessüm
  const eyes = [];
  [-1, 1].forEach((side) => {
    if (useDynamicEyes) {
      const eyePivot = new THREE.Group();
      eyePivot.position.set(side * 0.054, 0.012, 0.122);
      eyePivot.userData.dynamic = true;

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 12), eyeMat);
      eye.position.set(0, 0, 0.026);
      eyePivot.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 8), catchlightMat);
      glint.position.set(0.005, 0.006, 0.039);
      eyePivot.add(glint);

      headCenter.add(eyePivot);
      eyes.push(eyePivot);
    } else {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 12), eyeMat);
      eye.position.set(side * 0.054, 0.012, 0.148);
      headCenter.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 8), catchlightMat);
      glint.position.set(side * 0.054 + 0.005, 0.018, 0.161);
      headCenter.add(glint);
    }

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.026, 4, 8), hairMat);
    brow.rotation.z = Math.PI / 2 - side * 0.1;
    brow.position.set(side * 0.054, 0.046, 0.15);
    headCenter.add(brow);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), blushMat);
    cheek.scale.set(1.15, 0.62, 0.32);
    cheek.position.set(side * 0.084, -0.022, 0.132);
    headCenter.add(cheek);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), skinMat);
  nose.scale.set(0.82, 1.15, 0.92);
  nose.position.set(0, -0.014, 0.163);
  headCenter.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.0042, 8, 16, Math.PI * 0.72),
    smileMat
  );
  smile.position.set(0, -0.042, 0.15);
  smile.rotation.z = Math.PI * 1.14;
  headCenter.add(smile);

  // Saç modeli
  const hairGroup = new THREE.Group();
  headCenter.add(hairGroup);

  if (isFemale) {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.172, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    hairCap.scale.set(0.99, 1.05, 1.02);
    hairCap.position.set(0, 0.026, -0.024);
    hairCap.rotation.x = -0.32;
    hairGroup.add(hairCap);

    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.162, 22, 18), hairMat);
    backHair.scale.set(0.97, 1.02, 0.85);
    backHair.position.set(0, -0.01, -0.068);
    hairGroup.add(backHair);

    // Yan saç tutamları başlığın içine gömülü başlar, kulağın ve kulaklık yastığının İÇİNDEN GEÇMEZ!
    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.058, 0.130, 0.018),
        new THREE.Vector3(side * 0.124, 0.086, 0.036),
        new THREE.Vector3(side * 0.136, -0.026, -0.036),
        new THREE.Vector3(side * 0.120, -0.150, -0.086)
      ]);
      hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.025, 10, false), hairMat));
      const strandTip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), hairMat);
      strandTip.position.set(side * 0.120, -0.150, -0.086);
      hairGroup.add(strandTip);
    });

    const bunTie = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.013, 10, 22),
      makeMat(pal.accent || '#E9B95F', 0.48)
    );
    bunTie.position.set(0, 0.082, -0.186);
    bunTie.rotation.x = 0.48;
    hairGroup.add(bunTie);

    // At kuyruğu tokasının içine tam oturan yuvarlak kök küresi (kesik boru kenarı görünmez!)
    const ponyRoot = new THREE.Mesh(new THREE.SphereGeometry(0.050, 14, 12), hairMat);
    ponyRoot.position.set(0, 0.080, -0.198);
    hairGroup.add(ponyRoot);

    const ponyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.080, -0.198),
      new THREE.Vector3(0, 0.042, -0.264),
      new THREE.Vector3(0, -0.095, -0.280),
      new THREE.Vector3(0, -0.222, -0.232)
    ]);
    hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ponyCurve, 16, 0.048, 12, false), hairMat));

    const ponyTip = new THREE.Mesh(new THREE.SphereGeometry(0.047, 14, 12), hairMat);
    ponyTip.position.set(0, -0.222, -0.232);
    hairGroup.add(ponyTip);
  } else {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.170, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
      hairMat
    );
    cap.scale.set(0.99, 1.05, 1.02);
    cap.position.set(0, 0.028, -0.028);
    cap.rotation.x = -0.34;
    hairGroup.add(cap);

    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.156, 20, 16), hairMat);
    backHair.scale.set(0.96, 0.96, 0.82);
    backHair.position.set(0, -0.005, -0.068);
    hairGroup.add(backHair);

    [
      [-0.064, 0.158, 0.062, 0.055, 1.2, 0.72, 0.9],
      [0.014, 0.174, 0.066, 0.063, 1.25, 0.74, 0.88],
      [0.082, 0.150, 0.046, 0.051, 1.1, 0.72, 0.86]
    ].forEach(([x, y, z, r, sx, sy, sz]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), hairMat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      hairGroup.add(m);
    });
  }

  // Başın üzerinde süzülen nöral hale (yalnızca ana karakterlerde oluşturulur!)
  let neuralHaloMat = null;
  let neuralHalo = { visible: false };
  if (includeAccessories) {
    neuralHaloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E9B95F'),
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    neuralHalo = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.007, 10, 48), neuralHaloMat);
    neuralHalo.rotation.x = Math.PI / 2;
    neuralHalo.position.set(0, 0.275, 0);
    headCenter.add(neuralHalo);
  }

  // --- PÜRÜZSÜZ EKLEMLİ KOLLAR (Kol manşeti + doğal bilek + el) ---
  const shoulderX = isFemale ? 0.19 : 0.214;
  const shoulderY = isFemale ? 0.40 : 0.43;

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * shoulderX, shoulderY, 0);
    torso.add(shoulder);

    shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 14), topMat));

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.044, 0.24, 16), topMat);
    upperArm.position.set(0, -0.125, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), topMat));

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.036, 0.20, 16), topMat);
    forearm.position.set(0, -0.105, 0);
    elbow.add(forearm);

    // Kol manşeti + tek parça organik bilek-avuç 5 parmaklı insan eli (0 bilek kademesi, 0 şişlik!)
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 18), topMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.205, 0);
    elbow.add(cuff);

    const handRig = buildAnatomicalHand(side, skinMat);
    // Organik bilek üst ucu (y = +0.026) doğrudan kol manşeti içine (y = -0.202) kesintisiz oturur!
    handRig.root.position.set(0, -0.228, 0.0);
    elbow.add(handRig.root);

    return {
      shoulder,
      elbow,
      hand: handRig.root,
      handRig,
      setHandPose: handRig.setPose
    };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // --- PÜRÜZSÜZ EKLEMLİ BACAKLAR (Paça + tabanlı spor ayakkabı!) ---
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.094, -0.04, 0);
    hips.add(hip);

    hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), bottomMat));

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.36, 16), bottomMat);
    thigh.position.set(0, -0.19, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), bottomMat));

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.045, 0.34, 16), bottomMat);
    shin.position.set(0, -0.175, 0);
    knee.add(shin);

    // Paça + çorap
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12), innerMat);
    ankle.position.set(0, -0.355, 0);
    knee.add(ankle);

    const foot = new THREE.Group();
    foot.position.set(0, -0.375, 0.025);
    knee.add(foot);

    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.105, 8, 16), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.0, 1.0, 0.68);
    shoeUpper.position.set(0, -0.005, 0.032);
    foot.add(shoeUpper);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.19), soleMat);
    shoeSole.position.set(0, -0.034, 0.032);
    foot.add(shoeSole);

    return { hip, knee, foot };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Arka plan karakterlerinde gizli aksesuarları (kulaklık, kalem, telefon canvas'ı, kitap + 2 canvas)
  // hiç oluşturmayarak ~40+ MB VRAM ve ~1600 gizli sahne düğümünü sıfır görsel farkla tasarruf et!
  if (!includeAccessories) {
    const chBg = {
      root,
      gender,
      parts: {
        hips,
        torso,
        headPivot,
        headCenter,
        headMesh,
        eyes,
        neuralHalo,
        neuralHaloMat,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        headphones: { visible: false },
        pencil: { visible: false },
        phoneGroup: { visible: false },
        bookGroup: { visible: false },
        turningPagePivot: { visible: false },
        screenCanvas: null,
        screenTex: null,
        screenLight: { intensity: 0 }
      }
    };
    optimizeCharacterHierarchy(chBg, { freezeHands: false, preserveHeadMesh: false });
    return chBg;
  }

  // --- AKSESUARLAR (Saçla 0 çakışmalı kafa üstü kulaklık, Kalem, Canlı Reels Telefonu) ---
  const headphones = new THREE.Group();
  const hpBandMat = makeMat('#242222', 0.30, 0.45, { clearcoat: 0.5 });
  const hpCushionMat = makeMat('#2B282B', 0.78, 0.04);
  const hpPadMat = makeMat('#E9B95F', 0.48, 0.15);

  // Kafa bandı saçın üstünden ve dışından temiz yayla geçer (0 saç içi geçme!)
  const bandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.194, 0.020, -0.010),
    new THREE.Vector3(-0.184, 0.168, -0.010),
    new THREE.Vector3(0, 0.228, -0.010),
    new THREE.Vector3(0.184, 0.168, -0.010),
    new THREE.Vector3(0.194, 0.020, -0.010)
  ]);
  headphones.add(new THREE.Mesh(new THREE.TubeGeometry(bandCurve, 26, 0.0145, 10, false), hpBandMat));
  [-1, 1].forEach((side) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.032, 20), hpBandMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.194, -0.006, -0.010);
    headphones.add(cup);

    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.014, 18), hpCushionMat);
    cushion.rotation.z = Math.PI / 2;
    cushion.position.set(side * 0.175, -0.006, -0.010);
    headphones.add(cushion);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.009, 10, 20), hpPadMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.178, -0.006, -0.010);
    headphones.add(ring);
  });
  headphones.visible = false;
  headCenter.add(headphones);

  // Gerçekçi altıgen kurşun kalem (13.2 cm anatomik oran: sivri grafit uç y = -0.072, pembe silgi üstü y = +0.0655!)
  // Kısa-doğal boy ve başparmak–işaret parmağı arasına dışa-yukarı yaslanan açı sayesinde silgi ve gövde
  // yazma boyunca kazak manşetine, önkola veya kıyafete ASLA girmez!
  const pencil = new THREE.Group();
  const pencilShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0044, 0.0044, 0.088, 6),
    makeMat('#E8B44A', 0.42, 0.04)
  );
  pencil.add(pencilShaft);
  const pencilWoodTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.0044, 0.020, 6),
    makeMat('#E6C79C', 0.78, 0.0)
  );
  pencilWoodTip.rotation.x = Math.PI;
  pencilWoodTip.position.set(0, -0.054, 0);
  pencil.add(pencilWoodTip);
  const pencilGraphite = new THREE.Mesh(
    new THREE.ConeGeometry(0.0018, 0.008, 6),
    makeMat('#25272C', 0.45, 0.15)
  );
  pencilGraphite.rotation.x = Math.PI;
  pencilGraphite.position.set(0, -0.068, 0);
  pencil.add(pencilGraphite);
  const pencilFerrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0046, 0.0046, 0.011, 10),
    makeMat('#D4AC58', 0.28, 0.78)
  );
  pencilFerrule.position.set(0, 0.0495, 0);
  pencil.add(pencilFerrule);
  const pencilEraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0042, 0.0044, 0.011, 10),
    makeMat('#E2898C', 0.85, 0.0)
  );
  pencilEraser.position.set(0, 0.060, 0);
  pencil.add(pencilEraser);

  // Kalem DOĞRUDAN sağ elin üçlü parmak yuvasında (handRig.root): silgi başparmak sırtından dışa-yukarı çıkar (0 kıyafet çakışması!)
  pencil.position.set(0.022, -0.044, 0.014);
  pencil.rotation.set(-0.98, 0, -0.44);
  pencil.visible = false;
  rightArm.hand.add(pencil);

  const phoneGroup = new THREE.Group();
  // Telefon doğrudan sol elin avuç içine bağlanır -> parmaklar arka kapağı doğal sarar, ekran yüzü yüze bakar!
  phoneGroup.position.set(0.004, -0.056, 0.025);
  phoneGroup.rotation.set(-0.14, 0.04, 0.0);
  phoneGroup.visible = false;

  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.092, 0.175, 0.012),
    makeMat('#1A1A20', 0.22, 0.55, { clearcoat: 0.75 })
  );
  phoneGroup.add(phoneBody);

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 128;
  screenCanvas.height = 256;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.082, 0.162),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  phoneScreen.position.set(0, 0, 0.007);
  phoneGroup.add(phoneScreen);

  // Ekstra PointLight yerine SceneManager ortak ışığı kullanılır (0 shader recompile!)
  const screenLight = { intensity: 0 };

  leftArm.hand.add(phoneGroup);

  // --- AÇIK CİLTLİ KİTAP (Paylaşılan yüksek kaliteli esnek sayfa çevirmeli model!) ---
  const bookGroup = buildOpenReadingBook({ coverHex: '#5E2430', goldHex: '#DFB868' });
  bookGroup.position.set(0, 0.23, 0.34);
  bookGroup.rotation.set(0.62, Math.PI, 0);
  bookGroup.visible = false;
  const turningPagePivot = bookGroup.userData.turningPagePivot;
  torso.add(bookGroup);

  const chHero = {
    root,
    gender,
    parts: {
      hips,
      torso,
      headPivot,
      headCenter,
      headMesh,
      eyes,
      neuralHalo,
      neuralHaloMat,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      headphones,
      pencil,
      phoneGroup,
      bookGroup,
      turningPagePivot,
      screenCanvas,
      screenTex,
      screenLight
    }
  };
  optimizeCharacterHierarchy(chHero, { freezeHands: false, preserveHeadMesh: true });
  return chHero;
}

// Tüm açık okuma kitapları arasında paylaşılan 256×256 POT ön/arka sayfa dokuları (sıfır VRAM tekrarı!)
let _sharedBookPageAssets = null;
function getSharedBookPageAssets() {
  if (_sharedBookPageAssets) return _sharedBookPageAssets;

  function drawBookPageCanvas(mirrorX = false) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FBF3E2';
    ctx.fillRect(0, 0, 256, 256);
    ctx.save();
    if (mirrorX) {
      ctx.translate(256, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = 'rgba(62, 48, 36, 0.44)';
    for (let row = 0; row < 16; row++) {
      const rw = row % 5 === 4 ? 124 : 192;
      ctx.fillRect(32, 24 + row * 13, rw, 4);
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return markShared(tex);
  }

  const bookPageTex = drawBookPageCanvas(false);
  const bookPageTexBack = drawBookPageCanvas(true);

  _sharedBookPageAssets = {
    bookPageMat: markShared(makeMat('#FFFFFF', 0.86, 0.0, {
      map: bookPageTex,
      emissive: new THREE.Color('#6B563D'),
      emissiveMap: bookPageTex,
      emissiveIntensity: 0.34
    })),
    bookPageEdgeMat: markShared(makeMat('#F3E7CF', 0.86, 0.0, {
      emissive: new THREE.Color('#5C4A34'),
      emissiveIntensity: 0.32
    })),
    bookLeafFrontMat: markShared(makeMat('#FFFDF7', 0.84, 0.0, {
      map: bookPageTex,
      side: THREE.FrontSide,
      emissive: new THREE.Color('#D4BA94'),
      emissiveMap: bookPageTex,
      emissiveIntensity: 0.56
    })),
    bookLeafBackMat: markShared(makeMat('#FFFDF7', 0.84, 0.0, {
      map: bookPageTexBack,
      side: THREE.FrontSide,
      emissive: new THREE.Color('#D4BA94'),
      emissiveMap: bookPageTexBack,
      emissiveIntensity: 0.56
    }))
  };
  return _sharedBookPageAssets;
}

/**
 * Gerçekçi, çift yüzlü, fiziksel bükülen sayfa yapraklı açık ciltli kitap (ana karakter & NPC okuyucular!).
 * Sayfalar yerel +Z yönüne bakar; u=0 sağ sayfada, u=1 sol sayfada kusursuz oturur.
 */
export function buildOpenReadingBook({ coverHex = '#5E2430', goldHex = '#DFB868', scale = 1.0 } = {}) {
  const { bookPageMat, bookPageEdgeMat, bookLeafFrontMat, bookLeafBackMat } = getSharedBookPageAssets();
  const bookGroup = new THREE.Group();
  bookGroup.userData.dynamic = true;
  if (scale !== 1.0) bookGroup.scale.setScalar(scale);

  const bookCoverMat = makeMat(coverHex, 0.62, 0.06);
  const bookGoldMat = makeMat(goldHex, 0.34, 0.58);

  const bookSpine = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.220, 0.008), bookCoverMat);
  bookSpine.position.set(0, 0, -0.009);
  bookGroup.add(bookSpine);

  [-0.065, 0.065].forEach((by) => {
    const spineBand = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.011, 0.003), bookGoldMat);
    spineBand.position.set(0, by, -0.0145);
    bookGroup.add(spineBand);
  });

  const innerCrease = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.206, 0.004), bookPageEdgeMat);
  innerCrease.position.set(0, 0, 0.004);
  bookGroup.add(innerCrease);

  [-1, 1].forEach((side) => {
    const half = new THREE.Group();
    half.position.set(side * 0.010, 0, 0);
    half.rotation.y = -side * 0.36;

    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.222, 0.008), bookCoverMat);
    cover.position.set(side * 0.074, 0, -0.004);
    half.add(cover);

    const cx = side * 0.074;
    const zFrame = -0.0092;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.005, 0.0018), bookGoldMat);
    topBar.position.set(cx, 0.084, zFrame);
    half.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.005, 0.0018), bookGoldMat);
    botBar.position.set(cx, -0.084, zFrame);
    half.add(botBar);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.172, 0.0018), bookGoldMat);
    leftBar.position.set(cx - 0.0535, 0, zFrame);
    half.add(leftBar);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.172, 0.0018), bookGoldMat);
    rightBar.position.set(cx + 0.0535, 0, zFrame);
    half.add(rightBar);

    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.136, 0.208, 0.018),
      [bookPageEdgeMat, bookPageEdgeMat, bookPageEdgeMat, bookPageEdgeMat, bookPageMat, bookPageEdgeMat]
    );
    pages.position.set(side * 0.071, 0, 0.009);
    half.add(pages);

    bookGroup.add(half);
  });

  const turningPagePivot = new THREE.Group();
  turningPagePivot.position.set(0, 0, 0.0184);
  const PAGE_W = 0.136;
  const PAGE_H = 0.204;
  const turningPageGeoFront = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 16, 8);
  const turningPageGeoBack = turningPageGeoFront.clone();
  const backIdx = turningPageGeoBack.index;
  if (backIdx) {
    const arr = backIdx.array;
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    backIdx.needsUpdate = true;
  }

  const tpPosFront = turningPageGeoFront.attributes.position;
  const tpPosBack = turningPageGeoBack.attributes.position;
  const tpBaseS = new Float32Array(tpPosFront.count);
  const tpBaseV = new Float32Array(tpPosFront.count);
  for (let i = 0; i < tpPosFront.count; i++) {
    tpBaseS[i] = THREE.MathUtils.clamp((tpPosFront.getX(i) + PAGE_W * 0.5) / PAGE_W, 0, 1);
    tpBaseV[i] = THREE.MathUtils.clamp((tpPosFront.getY(i) + PAGE_H * 0.5) / PAGE_H, 0, 1);
  }
  const turningPageFront = new THREE.Mesh(turningPageGeoFront, bookLeafFrontMat);
  const turningPageBack = new THREE.Mesh(turningPageGeoBack, bookLeafBackMat);
  turningPageFront.frustumCulled = false;
  turningPageBack.frustumCulled = false;
  turningPagePivot.add(turningPageFront);
  turningPagePivot.add(turningPageBack);
  turningPagePivot.visible = true;
  bookGroup.add(turningPagePivot);

  function evalPaperVertex(u, s, v, out) {
    const archSin = Math.sin(u * Math.PI);
    const archEnv = archSin * archSin * (3 - 2 * archSin);
    const bottomW = 1.0 - v;

    const cornerLead = 0.24 * archSin * Math.pow(s, 1.25) * (0.28 + 0.72 * Math.pow(bottomW, 1.15));
    const topLag = 0.08 * archSin * v * Math.pow(s, 1.1);
    const uLocal = THREE.MathUtils.clamp(u + cornerLead - topLag, 0, 1);

    const spineX = THREE.MathUtils.lerp(-0.0062, 0.0062, uLocal);
    const ang = THREE.MathUtils.lerp(Math.PI - 0.36, 0.36, uLocal);
    const r = s * PAGE_W;

    const localSin = Math.sin(uLocal * Math.PI);
    const mainBow = localSin * Math.sin(s * Math.PI) * 0.030 * (0.72 + 0.28 * bottomW);
    const sFlex = archEnv * Math.sin(s * Math.PI * 2.0) * 0.0055 * (0.4 + 0.6 * bottomW);
    const cornerCurlZ = archSin * Math.pow(s, 2.2) * Math.pow(bottomW, 1.4) * 0.011;
    const liftZ = 0.0009 + archSin * (0.002 + s * 0.004);
    const bendComp = 1.0 - (mainBow * mainBow) * 2.8;
    const rEff = r * bendComp;

    out.x = spineX + Math.cos(ang) * rEff;
    out.y = (v - 0.5) * PAGE_H;
    out.z = Math.sin(ang) * rEff + mainBow + sFlex + cornerCurlZ + liftZ;
  }

  const _paperTmp = { x: 0, y: 0, z: 0 };
  let lastWrittenU = -1;

  function updateFlexibleBookPage(uRaw, outCornerBookLocal = null) {
    const u = THREE.MathUtils.clamp(uRaw, 0, 1);

    // Kâğıt konumu değişmediyse GPU vertex tamponunu gereksiz yeniden yazma!
    if (Math.abs(u - lastWrittenU) > 1e-4) {
      lastWrittenU = u;
      for (let i = 0; i < tpPosFront.count; i++) {
        evalPaperVertex(u, tpBaseS[i], tpBaseV[i], _paperTmp);
        tpPosFront.setXYZ(i, _paperTmp.x, _paperTmp.y, _paperTmp.z);
      }
      tpPosFront.needsUpdate = true;
      turningPageGeoFront.computeVertexNormals();

      const nFront = turningPageGeoFront.attributes.normal;
      const nBack = turningPageGeoBack.attributes.normal;
      const halfThick = 0.0005;
      for (let i = 0; i < tpPosFront.count; i++) {
        const px = tpPosFront.getX(i);
        const py = tpPosFront.getY(i);
        const pz = tpPosFront.getZ(i);
        const nx = nFront.getX(i);
        const ny = nFront.getY(i);
        const nz = nFront.getZ(i);
        tpPosFront.setXYZ(i, px + nx * halfThick, py + ny * halfThick, pz + nz * halfThick);
        tpPosBack.setXYZ(i, px - nx * halfThick, py - ny * halfThick, pz - nz * halfThick);
        nBack.setXYZ(i, -nx, -ny, -nz);
      }
      tpPosFront.needsUpdate = true;
      tpPosBack.needsUpdate = true;
      nBack.needsUpdate = true;
    }

    if (outCornerBookLocal) {
      evalPaperVertex(u, 0.88, 0.22, _paperTmp);
      outCornerBookLocal.set(_paperTmp.x, _paperTmp.y, 0.0184 + _paperTmp.z);
    }
  }

  updateFlexibleBookPage(0);
  bookGroup.userData.updateFlexibleBookPage = updateFlexibleBookPage;
  bookGroup.userData.turningPagePivot = turningPagePivot;
  return bookGroup;
}

/**
 * Dinamik göz eklemi olan bir karakterin bakış yönünü (aşağı/yukarı pitch, sola/sağa yaw)
 * ve doğal göz kırpma oranını (blink ∈ [0, 1]) sıfır çöp nesneyle günceller.
 */
export function setEyeGaze(ch, pitchRad = 0, yawRad = 0, blinkAmt = 0) {
  const eyes = ch?.parts?.eyes;
  if (!eyes || !eyes.length) return;
  const px = THREE.MathUtils.clamp(pitchRad, -0.32, 0.48);
  const py = THREE.MathUtils.clamp(yawRad, -0.34, 0.34);
  const sy = THREE.MathUtils.clamp(1.0 - blinkAmt * 0.88, 0.12, 1.0);
  for (let i = 0; i < eyes.length; i++) {
    eyes[i].rotation.x = px;
    eyes[i].rotation.y = py;
    eyes[i].scale.y = sy;
  }
}

// NPC gerçekçi kitap okuma + 5 aşamalı fiziksel sayfa çevirme paylaşılan çalışma vektörleri (0 GC!)
const _npcBookHoldL = new THREE.Vector3(0.176, -0.092, 0.026);
const _npcBookHoldR = new THREE.Vector3(-0.176, -0.092, 0.026);
const _npcBookPalmL = new THREE.Vector3(-0.82, 0.16, 0.55).normalize();
const _npcBookPalmRHold = new THREE.Vector3(0.82, 0.16, 0.55).normalize();
const _npcBookPalmRTurn = new THREE.Vector3(0.28, -0.20, -0.94).normalize();
const _npcBookPalmTmp = new THREE.Vector3();
const _npcBookPalmLScene = new THREE.Vector3();
const _npcBookPalmRScene = new THREE.Vector3();
const _npcBookQ = new THREE.Quaternion();
const _npcGroupQInv = new THREE.Quaternion();
const _npcCornerLocal = new THREE.Vector3();
const _npcLeftTarget = new THREE.Vector3();
const _npcRightTarget = new THREE.Vector3();
const _npcPoleL = new THREE.Vector3(-0.42, -0.82, -0.38);
const _npcPoleR = new THREE.Vector3(0.42, -0.82, -0.38);

function _quintic01(x) {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/**
 * Oturarak kitap okuyan bir NPC'yi gerçek bir insan gibi canlandırır:
 *  - Açık kitabı iki eliyle kapak kenarlarından 3B IK ile fiziksel temasla tutar
 *  - Başı doğrudan açık sayfalara eğilir, gözleri soldan sağa satır takibi & satır dönüşü yapar, doğal kırpar
 *  - Kişiye özel aralıklarla sağ eliyle esnek kâğıt sayfayı köşesinden tutup kavisle çevirir ve yeni sayfaya odaklanır
 */
export function updateRealisticBookReading(sceneGroup, ch, bookGroup, dt, t, state) {
  if (!ch || !bookGroup) return;
  const p = ch.parts;
  const isFem = ch.gender === 'female';
  const period = state.period || 9.2;
  const phaseOff = state.phase || 0;
  const localT = t + phaseOff;
  const cyclePos = ((localT % period) + period) % period;
  const cycleU = cyclePos / period; // 0..1

  // 0.00..0.35 sol sayfa (3 satır), 0.35..0.69 sağ sayfa (3 satır), 0.69..1.00 5 aşamalı fiziksel sayfa çevirme!
  const turnStart = 0.69;
  const turnActive = cycleU >= turnStart;
  const turnU = turnActive ? (cycleU - turnStart) / (1.0 - turnStart) : 0;

  // Doğal nefes + ince okuma duruşu
  const breath = Math.sin(localT * 1.05);
  const baseTorsoX = state.torsoLean ?? 0.11;
  p.torso.rotation.set(
    baseTorsoX + breath * 0.011,
    Math.sin(localT * 0.38) * 0.018,
    0
  );

  // Kitap göğüs hizasında, gözlerle tam okuma mesafesinde ve açık sayfaları yüze dönük durur!
  const bx = state.bookOffsetX ?? 0;
  const by = state.bookOffsetY ?? (isFem ? 0.33 : 0.35);
  const bz = state.bookOffsetZ ?? 0.40;
  const bPitch = state.bookPitch ?? 0.72;
  bookGroup.position.set(bx, by + breath * 0.0025, bz);
  bookGroup.rotation.set(bPitch, Math.PI, Math.sin(localT * 0.45) * 0.012);

  // === BAŞ & GÖZ SATIR TAKİBİ (Doğrudan açık sayfalara bakar, satır sonu sıçraması & kırpma yapar!) ===
  let targetHeadPitch = 0.45;
  let targetHeadYaw = 0;
  let targetEyePitch = 0.35;
  let targetEyeYaw = 0;

  if (!turnActive) {
    const onLeftPage = cycleU < 0.35;
    const pageFrac = onLeftPage ? cycleU / 0.35 : (cycleU - 0.35) / 0.34; // 0..1 sayfa üstten alta
    const linesPerPage = 3;
    const linePos = pageFrac * linesPerPage;
    const lineIdx = Math.min(linesPerPage - 1, Math.floor(linePos));
    const lineU = linePos - lineIdx; // 0..1 tek satır ilerlemesi

    // 0..0.86 soldan sağa akıcı okuma, 0.86..1.00 sonraki satır başına doğal göz dönüşü (saccade)!
    const scanX = lineU < 0.86
      ? _quintic01(lineU / 0.86)
      : 1.0 - _quintic01((lineU - 0.86) / 0.14);

    // Kendi +X'i sağ sayfa, -X'i sol sayfa!
    const pageSide = onLeftPage ? -1 : 1;
    const lineDepth = (lineIdx + scanX * 0.25) / linesPerPage; // 0 (üst) -> 1 (alt)

    targetHeadPitch = 0.42 + lineDepth * 0.055 + Math.sin(localT * 1.4) * 0.008;
    targetHeadYaw = pageSide * (0.045 + scanX * 0.038) + (onLeftPage ? -0.025 : 0.015);
    targetEyePitch = 0.31 + lineDepth * 0.10;
    targetEyeYaw = pageSide > 0
      ? THREE.MathUtils.lerp(0.03, 0.22, scanX)
      : THREE.MathUtils.lerp(-0.22, -0.03, scanX);
  } else {
    // Sayfa çevrilirken baş ve gözler sağdan sola dönen sayfayı takip edip yeni sayfanın başına yerleşir!
    const followS = _quintic01(THREE.MathUtils.clamp((turnU - 0.18) / 0.62, 0, 1));
    targetHeadPitch = THREE.MathUtils.lerp(0.47, 0.415, followS) - Math.sin(followS * Math.PI) * 0.022;
    targetHeadYaw = THREE.MathUtils.lerp(0.085, -0.075, followS);
    targetEyePitch = THREE.MathUtils.lerp(0.40, 0.30, followS);
    targetEyeYaw = THREE.MathUtils.lerp(0.18, -0.18, followS);
  }

  const headAlpha = 1 - Math.exp(-dt * 7.5);
  const eyeAlpha = 1 - Math.exp(-dt * 16.0);
  if (!state.inited) {
    state.headPitch = targetHeadPitch;
    state.headYaw = targetHeadYaw;
    state.eyePitch = targetEyePitch;
    state.eyeYaw = targetEyeYaw;
  } else {
    state.headPitch = THREE.MathUtils.lerp(state.headPitch, targetHeadPitch, headAlpha);
    state.headYaw = THREE.MathUtils.lerp(state.headYaw, targetHeadYaw, headAlpha);
    state.eyePitch = THREE.MathUtils.lerp(state.eyePitch, targetEyePitch, eyeAlpha);
    state.eyeYaw = THREE.MathUtils.lerp(state.eyeYaw, targetEyeYaw, eyeAlpha);
  }
  p.headPivot.rotation.set(state.headPitch, state.headYaw, Math.sin(localT * 0.55) * 0.015);

  // Doğal göz kırpma (her ~4.1-5.1 sn'de bir hızlı 130ms kırpma + sayfa çevirirken anlık kırpma)
  const blinkPeriod = state.blinkPeriod || 4.3;
  const blinkMod = ((localT + 1.1) % blinkPeriod);
  let blinkAmt = 0;
  if (blinkMod < 0.13) {
    blinkAmt = Math.sin((blinkMod / 0.13) * Math.PI);
  }
  setEyeGaze(ch, state.eyePitch, state.eyeYaw, blinkAmt);

  // === İKİ ELLİ 3B IK KİTAP TUTUŞU & 5 AŞAMALI ESNEK SAYFA ÇEVİRME ===
  sceneGroup.updateMatrixWorld(false);
  ch.root.updateMatrixWorld(true);

  const updateFlexPage = bookGroup.userData?.updateFlexibleBookPage;
  _npcLeftTarget.copy(_npcBookHoldL);
  bookGroup.localToWorld(_npcLeftTarget);
  sceneGroup.worldToLocal(_npcLeftTarget);

  let rightPinchBlend = 0;
  let palmTurnBlend = 0;

  if (!turnActive || !updateFlexPage) {
    updateFlexPage?.(0);
    _npcRightTarget.copy(_npcBookHoldR);
  } else if (turnU < 0.16) {
    // 1. Sağ el kapağın dışından yumuşak yayla sağ alt sayfa köşesine uzanır
    const s = _quintic01(turnU / 0.16);
    updateFlexPage(0, _npcCornerLocal);
    const outSwing = Math.sin(s * Math.PI);
    _npcRightTarget.set(
      THREE.MathUtils.lerp(_npcBookHoldR.x, _npcCornerLocal.x - 0.014, s) - outSwing * 0.044,
      THREE.MathUtils.lerp(_npcBookHoldR.y, _npcCornerLocal.y - 0.052, s),
      THREE.MathUtils.lerp(_npcBookHoldR.z, _npcCornerLocal.z + 0.044, s) + outSwing * 0.052
    );
    palmTurnBlend = s;
    rightPinchBlend = s * 0.52;
  } else if (turnU < 0.28) {
    // 2. Parmaklar sayfa köşesini kavrayıp esnekçe kaldırır
    const s = _quintic01((turnU - 0.16) / 0.12);
    updateFlexPage(s * 0.12, _npcCornerLocal);
    _npcRightTarget.set(_npcCornerLocal.x - 0.014, _npcCornerLocal.y - 0.052, _npcCornerLocal.z + 0.042);
    palmTurnBlend = 1.0;
    rightPinchBlend = 0.52 + s * 0.48;
  } else if (turnU < 0.74) {
    // 3. Esnek sayfa kavisle çevrilirken parmaklar köşeye birebir temas eder
    const s = _quintic01((turnU - 0.28) / 0.46);
    updateFlexPage(0.12 + s * 0.82, _npcCornerLocal);
    _npcRightTarget.set(
      _npcCornerLocal.x - THREE.MathUtils.lerp(0.014, 0.010, s),
      _npcCornerLocal.y - 0.052,
      _npcCornerLocal.z + 0.042
    );
    palmTurnBlend = 1.0;
    rightPinchBlend = 1.0;
  } else if (turnU < 0.85) {
    // 4. Sayfa sol tarafa yerleşirken parmaklar temizce bırakır
    const s = _quintic01((turnU - 0.74) / 0.11);
    updateFlexPage(0.94 + Math.min(1, s * 1.35) * 0.06, _npcCornerLocal);
    const releaseLift = _quintic01((s - 0.25) / 0.75);
    _npcRightTarget.set(
      _npcCornerLocal.x - 0.010,
      _npcCornerLocal.y - 0.052,
      _npcCornerLocal.z + 0.042 + releaseLift * 0.052
    );
    palmTurnBlend = 1.0 - releaseLift * 0.25;
    rightPinchBlend = 1.0 - releaseLift * 0.88;
  } else {
    // 5. Sağ el sayfaların üstünden temiz Bézier yayıyla sağ kapak kenarına geri oturur
    const s = _quintic01((turnU - 0.85) / 0.15);
    updateFlexPage(1.0, _npcCornerLocal);
    const p0x = _npcCornerLocal.x - 0.010;
    const p0y = _npcCornerLocal.y - 0.052;
    const p0z = _npcCornerLocal.z + 0.094;
    const p1x = -0.050, p1y = -0.086, p1z = 0.162;
    const p2x = -0.222, p2y = -0.092, p2z = 0.114;
    const p3x = _npcBookHoldR.x, p3y = _npcBookHoldR.y, p3z = _npcBookHoldR.z;
    const omt = 1 - s;
    const b0 = omt * omt * omt;
    const b1 = 3 * omt * omt * s;
    const b2 = 3 * omt * s * s;
    const b3 = s * s * s;
    _npcRightTarget.set(
      b0 * p0x + b1 * p1x + b2 * p2x + b3 * p3x,
      b0 * p0y + b1 * p1y + b2 * p2y + b3 * p3y,
      b0 * p0z + b1 * p1z + b2 * p2z + b3 * p3z
    );
    palmTurnBlend = 0.75 * (1.0 - s);
    rightPinchBlend = 0.12 * (1.0 - s);
  }

  bookGroup.localToWorld(_npcRightTarget);
  sceneGroup.worldToLocal(_npcRightTarget);

  if (!state.inited) {
    state.leftSmooth = _npcLeftTarget.clone();
    state.rightSmooth = _npcRightTarget.clone();
    state.inited = true;
  } else {
    const hAlpha = 1 - Math.exp(-dt * 18.0);
    state.leftSmooth.lerp(_npcLeftTarget, hAlpha);
    state.rightSmooth.lerp(_npcRightTarget, hAlpha);
  }

  solveArmIK(sceneGroup, ch, p.leftArm, state.leftSmooth, -1, _npcPoleL, null, true);
  solveArmIK(sceneGroup, ch, p.rightArm, state.rightSmooth, 1, _npcPoleR, null, true);

  bookGroup.getWorldQuaternion(_npcBookQ);
  sceneGroup.getWorldQuaternion(_npcGroupQInv).invert();
  _npcBookPalmLScene.copy(_npcBookPalmL).applyQuaternion(_npcBookQ).applyQuaternion(_npcGroupQInv).normalize();
  _npcBookPalmTmp.copy(_npcBookPalmRHold).lerp(_npcBookPalmRTurn, palmTurnBlend).normalize();
  _npcBookPalmRScene.copy(_npcBookPalmTmp).applyQuaternion(_npcBookQ).applyQuaternion(_npcGroupQInv).normalize();

  const leftRoll = computeHandRollForWorldPalm(sceneGroup, p.leftArm, _npcBookPalmLScene, 0.48);
  const rightRoll = computeHandRollForWorldPalm(sceneGroup, p.rightArm, _npcBookPalmRScene, -0.48);
  p.leftArm.setHandPose?.('book', 1.0, { roll: leftRoll, pitch: 0.08 });
  p.rightArm.setHandPose?.(
    rightPinchBlend > 0.35 ? 'pinch' : 'book',
    rightPinchBlend > 0.35 ? rightPinchBlend : 1.0,
    { roll: rightRoll, pitch: THREE.MathUtils.lerp(0.08, -0.10, palmTurnBlend) }
  );
}

/**
 * Arka plan karakteri (ana karakterle %100 aynı 3B anatomi, geometri ve materyal kalitesini korur;
 * yalnızca kullanılmayan gizli aksesuarları oluşturmaz ve rijit kemik draw call'larını birleştirir!).
 */
export function buildBackgroundPassenger({
  gender = 'male',
  coatHex = '#5B5F68',
  pantsHex = '#2D3036',
  hairHex = '#3D2E27',
  enableDynamicEyes = false
} = {}) {
  const ch = buildStylizedCharacter(
    gender,
    {
      skin: gender === 'female' ? '#E6BFA9' : '#DFB49B',
      hair: hairHex,
      top: coatHex,
      topWeave: 'rgba(0,0,0,0.14)',
      shirtInner: '#E8E2D8',
      bottom: pantsHex,
      bottomWeave: 'rgba(0,0,0,0.16)',
      shoes: '#3A3838',
      sole: '#1E1D1D',
      accent: '#8C7A6B'
    },
    { includeAccessories: false, enableDynamicEyes }
  );
  ch.parts.neuralHalo.visible = false;
  ch.parts.headMesh.userData.isCharacterHead = false;
  return ch;
}

/**
 * Yürüyüş sahnesinde karakteri nehir kenarında neşeyle takip eden
 * sevimli ve hafif garip/karakteristik tüylü yoldaş köpek modeli!
 * (Bir kulağı dik, bir kulağı yana düşük, pofuduk gövde, sallanan kuyruk!)
 */
export function buildQuirkyCompanion() {
  const root = new THREE.Group();
  root.name = 'quirky_companion';

  const furMat = makeMat('#C99A6B', 0.85, 0.0, { sheen: 0.45 });
  const creamMat = makeMat('#F2E3CE', 0.86, 0.0, { sheen: 0.4 });
  const earMat = makeMat('#7A5337', 0.84, 0.0);
  const noseMat = makeMat('#241B18', 0.25, 0.0, { clearcoat: 0.65 });
  const collarMat = makeMat('#D45E48', 0.55, 0.05);
  const tagMat = makeMat('#E9B95F', 0.3, 0.65);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.30, 0);
  root.add(bodyGroup);

  // Pofuduk yuvarlak gövde
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.24, 10, 18), furMat);
  torso.rotation.x = Math.PI / 2;
  bodyGroup.add(torso);

  // Göğüs tüy yeleği (krem renkli pofuduk göğüs)
  const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), creamMat);
  chestFluff.scale.set(0.92, 0.95, 0.85);
  chestFluff.position.set(0, 0.02, 0.145);
  bodyGroup.add(chestFluff);

  // Tasma + altın künye
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 10, 22), collarMat);
  collar.rotation.x = Math.PI / 2.6;
  collar.position.set(0, 0.095, 0.165);
  bodyGroup.add(collar);

  const tag = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), tagMat);
  tag.position.set(0, 0.04, 0.245);
  bodyGroup.add(tag);

  // Kafa (hafif meraklı yana eğik!)
  const head = new THREE.Group();
  head.position.set(0, 0.175, 0.21);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), furMat);
  skull.scale.set(1.02, 0.96, 1.06);
  head.add(skull);

  // Sevimli küt burun/ağız çıkıntısı
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), creamMat);
  snout.scale.set(1.05, 0.82, 1.12);
  snout.position.set(0, -0.025, 0.095);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), noseMat);
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, -0.004, 0.158);
  head.add(nose);

  // Minik sevimli pembe dil ucu
  const tongue = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.014, 0.024, 6, 10),
    makeMat('#E67C86', 0.45)
  );
  tongue.position.set(0.012, -0.058, 0.135);
  tongue.rotation.x = 0.35;
  tongue.rotation.z = -0.18;
  head.add(tongue);

  // Kocaman parlak meraklı gözler
  const glintMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.95 });
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), noseMat);
    eye.position.set(side * 0.048, 0.024, 0.096);
    head.add(eye);
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), glintMat);
    g.position.set(side * 0.048 + 0.006, 0.031, 0.114);
    head.add(g);
  });

  // Karakteristik "garip-sevimli" asimetrik kulaklar: sol kulak DİK, sağ kulak YANA DÜŞÜK!
  const leftEar = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.125, 12), earMat);
  leftEar.position.set(-0.078, 0.125, -0.01);
  leftEar.rotation.z = 0.22;
  leftEar.rotation.x = 0.12;
  head.add(leftEar);

  const rightEarPivot = new THREE.Group();
  rightEarPivot.position.set(0.088, 0.075, -0.005);
  const rightEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.085, 8, 12), earMat);
  rightEar.position.set(0.028, -0.048, 0.01);
  rightEar.rotation.z = 0.52;
  rightEarPivot.add(rightEar);
  head.add(rightEarPivot);

  // Neşeyle sallanan kıvrık kuyruk
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.07, -0.19);
  bodyGroup.add(tailPivot);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.09, -0.06),
    new THREE.Vector3(0, 0.16, -0.01)
  ]);
  tailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.026, 10, false), creamMat));

  // 4 minik patili bacak
  const legs = [];
  const legPos = [
    [-0.075, -0.06, 0.12],
    [0.075, -0.06, 0.12],
    [-0.075, -0.06, -0.12],
    [0.075, -0.06, -0.12]
  ];
  legPos.forEach(([x, y, z]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, y, z);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 8, 12), furMat);
    legMesh.position.set(0, -0.09, 0);
    legPivot.add(legMesh);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), creamMat);
    paw.scale.set(1.0, 0.72, 1.2);
    paw.position.set(0, -0.18, 0.012);
    legPivot.add(paw);

    bodyGroup.add(legPivot);
    legs.push(legPivot);
  });

  return {
    root,
    parts: {
      bodyGroup,
      head,
      rightEarPivot,
      tailPivot,
      legs
    }
  };
}
