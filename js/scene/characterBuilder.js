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
      // Öğretmen tahta çubuğu tutuşu: avuç içe-aşağı, 3 parmak sapı sıkı sarar, işaret çubuğu yönlendirir!
      roll: -side * 1.92, pitch: -0.10, yaw: 0.0,
      index:  [-0.36, -0.34], middle: [-1.14, -1.04], ring: [-1.22, -1.08], pinky: [-1.26, -1.10],
      thumbX: -0.78, thumbZ: 0.12, thumbDistX: -0.56
    },
    grip: {
      // Metro tutunma direği & sürgülü kapı kolu kavrama: 4 parmak bir yandan, başparmak karşı yandan direği sıkıca sarar!
      roll: -side * Math.PI * 0.5, pitch: 0.0, yaw: 0.0,
      index:  [-1.38, -1.32], middle: [-1.42, -1.36], ring: [-1.42, -1.36], pinky: [-1.36, -1.28],
      thumbX: -0.94, thumbZ: 0.06, thumbDistX: -0.80
    },
    poleGrip: {
      // Dikey metro tutunma direği (r = 0.020m) için aktiviteye özel anatomik tam kavrama:
      // 4 parmak direğin ön/yanını dairesel sarar, başparmak tam karşı taraftan kilitleyerek kapatır!
      roll: -side * Math.PI * 0.5, pitch: 0.02, yaw: 0.0,
      index:  [-1.44, -1.38], middle: [-1.48, -1.42], ring: [-1.46, -1.40], pinky: [-1.40, -1.32],
      thumbX: -1.00, thumbZ: 0.04, thumbDistX: -0.84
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

    thumb.prox.rotation.x = THREE.MathUtils.lerp(base.thumbX, dst.thumbX, t);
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
  { includeAccessories = true } = {}
) {
  const pal = customPalette || PALETTES[gender] || PALETTES.female;
  const isFemale = gender === 'female';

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

  // İfade: gözler, parlak bakış, kaşlar, burun, yumuşak tebessüm
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 12), eyeMat);
    eye.position.set(side * 0.054, 0.012, 0.148);
    headCenter.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 8), catchlightMat);
    glint.position.set(side * 0.054 + 0.005, 0.018, 0.161);
    headCenter.add(glint);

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

  // --- AÇIK CİLTLİ KİTAP (Sayfalar okuyucunun gözüne dönük, sırt & altın kapak dışta, sayfa çevirmeli!) ---
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0, 0.23, 0.34);
  bookGroup.rotation.set(0.62, Math.PI, 0);
  bookGroup.visible = false;

  const bookCoverMat = makeMat('#5E2430', 0.62, 0.06);
  const bookGoldMat = makeMat('#DFB868', 0.34, 0.58);

  // 256x256 tam 2'nin kuvveti (POT) ön ve arka sayfa dokuları — NPOT RepeatWrapping veya
  // negatif repeat.x kullanılmaz; tüm GPU/WebGL sürücülerinde %100 aydınlık krem kâğıt!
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
    return tex;
  }

  const bookPageTex = drawBookPageCanvas(false);
  const bookPageTexBack = drawBookPageCanvas(true);

  // Gerçek ince kitap kâğıdı gibi lamba ışığını yumuşak geçiren sıcak alt-yüzey parıltısı -> ters ışıkta ASLA siyahlaşmaz!
  const bookPageMat = makeMat('#FFFFFF', 0.86, 0.0, {
    map: bookPageTex,
    emissive: new THREE.Color('#6B563D'),
    emissiveMap: bookPageTex,
    emissiveIntensity: 0.34
  });
  const bookPageEdgeMat = makeMat('#F3E7CF', 0.86, 0.0, {
    emissive: new THREE.Color('#5C4A34'),
    emissiveIntensity: 0.32
  });
  const bookLeafFrontMat = makeMat('#FFFDF7', 0.84, 0.0, {
    map: bookPageTex,
    side: THREE.FrontSide,
    emissive: new THREE.Color('#D4BA94'),
    emissiveMap: bookPageTex,
    emissiveIntensity: 0.56
  });
  const bookLeafBackMat = makeMat('#FFFDF7', 0.84, 0.0, {
    map: bookPageTexBack,
    side: THREE.FrontSide,
    emissive: new THREE.Color('#D4BA94'),
    emissiveMap: bookPageTexBack,
    emissiveIntensity: 0.56
  });

  // Sırt (spine) yalnızca kitabın ARKA dış yüzünde kalır (z ∈ [-0.013, -0.005]) -> açık sayfa ortasında 0 Z-fighting!
  const bookSpine = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.220, 0.008), bookCoverMat);
  bookSpine.position.set(0, 0, -0.009);
  bookGroup.add(bookSpine);

  // Altın sırt şeritleri yalnızca dış sırt yüzeyinde ince kabartma olarak bulunur (sayfa içine ASLA taşmaz!)
  [-0.065, 0.065].forEach((by) => {
    const spineBand = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.011, 0.003), bookGoldMat);
    spineBand.position.set(0, by, -0.0145);
    bookGroup.add(spineBand);
  });

  // Açık sayfaların tam ortasında temiz, kesintisiz iç cilt boşluğu şeridi (0 yanıp sönen yüzey!)
  const innerCrease = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.206, 0.004), bookPageEdgeMat);
  innerCrease.position.set(0, 0, 0.004);
  bookGroup.add(innerCrease);

  // Sol ve sağ açık kapak + sayfa blokları (V biçiminde okuyucuya dönük; sırt ekseninde 0 çakışma!)
  [-1, 1].forEach((side) => {
    const half = new THREE.Group();
    half.position.set(side * 0.010, 0, 0);
    half.rotation.y = -side * 0.36;

    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.222, 0.008), bookCoverMat);
    cover.position.set(side * 0.074, 0, -0.004);
    half.add(cover);

    // Dış kapakta çakışmayan 4 ince altın çerçeve çıtası (üst üste binen düzlem YOK -> 0 Z-fighting!)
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

  // FİZİKSEL ESNEK ÇİFT-YÜZLÜ BÜKÜLEN SAYFA YAPRAĞI (18x10 yüksek segment):
  // - u = 0'da sağ statik sayfanın TAM üstünde (+0.6mm), u = 1'de sol statik sayfanın TAM üstünde yatar -> 0 ani eklenme/sıçrama!
  // - İki ayrı gerçek FrontSide geometri (±0.5mm kâğıt kalınlığı) -> 0 siyah yüzey, 0 Z-fighting!
  const turningPagePivot = new THREE.Group();
  turningPagePivot.position.set(0, 0, 0.0184);
  const PAGE_W = 0.136;
  const PAGE_H = 0.204;
  const turningPageGeoFront = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 18, 10);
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
    // s ∈ [0 (sırt), 1 (dış kenar)], v ∈ [0 (alt köşe), 1 (üst köşe)]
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

  /**
   * Gerçek kâğıt fiziğiyle (önce tutulan alt-dış köşeden kademeli soyulma -> çapraz yayılan esnek
   * S-kıvrımlı kâğıt kemeri -> sırttan dış kenara yumuşak oturma) sayfayı deforme eder.
   * u = 0'da sağ sayfanın, u = 1'de sol sayfanın TAM üstünde (+0.8mm) kesintisiz oturur!
   */
  function evalPaperVertex(u, s, v, out) {
    const archSin = Math.sin(u * Math.PI);
    const archEnv = archSin * archSin * (3 - 2 * archSin); // u=0 ve u=1'de 0 türevli kadifemsi zarf!
    const bottomW = 1.0 - v; // Alt-dış tutulan köşe ağırlığı

    // 1. Kademeli çapraz soyulma dalgası: alt-dış köşe önce kalkar, üst kenar ve sırt arkasından doğal esner!
    const cornerLead = 0.24 * archSin * Math.pow(s, 1.25) * (0.28 + 0.72 * Math.pow(bottomW, 1.15));
    const topLag = 0.08 * archSin * v * Math.pow(s, 1.1);
    const uLocal = THREE.MathUtils.clamp(u + cornerLead - topLag, 0, 1);

    // 2. Statik sağ/sol sayfa bloklarının GERÇEK sırt hizası (x ∈ [-0.0062, +0.0062]) ile tam eşleşme!
    const spineX = THREE.MathUtils.lerp(-0.0062, 0.0062, uLocal);
    const ang = THREE.MathUtils.lerp(Math.PI - 0.36, 0.36, uLocal);
    const r = s * PAGE_W;

    // 3. Organik kâğıt kemeri + tutulan uçta S-kıvrımı + yastıklı yerleşme (u=0 & u=1'de tamamen düz!)
    const localSin = Math.sin(uLocal * Math.PI);
    const mainBow = localSin * Math.sin(s * Math.PI) * 0.030 * (0.72 + 0.28 * bottomW);
    const sFlex = archEnv * Math.sin(s * Math.PI * 2.0) * 0.0055 * (0.4 + 0.6 * bottomW);
    const cornerCurlZ = archSin * Math.pow(s, 2.2) * Math.pow(bottomW, 1.4) * 0.011;
    // Dönüş esnasında yumuşak yükselti, dinlenirken statik bloğun TAM üstünde yalnızca +0.9mm temizlik!
    const liftZ = 0.0009 + archSin * (0.002 + s * 0.004);

    // Kâğıt eğildiğinde gerçek uzunluk korunumu (hafif yay büzülmesi -> kauçuk gibi uzama %0!)
    const bendComp = 1.0 - (mainBow * mainBow) * 2.8;
    const rEff = r * bendComp;

    out.x = spineX + Math.cos(ang) * rEff;
    out.y = (v - 0.5) * PAGE_H;
    out.z = Math.sin(ang) * rEff + mainBow + sFlex + cornerCurlZ + liftZ;
  }

  const _paperTmp = { x: 0, y: 0, z: 0 };

  function updateFlexibleBookPage(uRaw, outCornerBookLocal = null) {
    const u = THREE.MathUtils.clamp(uRaw, 0, 1);

    for (let i = 0; i < tpPosFront.count; i++) {
      evalPaperVertex(u, tpBaseS[i], tpBaseV[i], _paperTmp);
      tpPosFront.setXYZ(i, _paperTmp.x, _paperTmp.y, _paperTmp.z);
    }
    tpPosFront.needsUpdate = true;
    turningPageGeoFront.computeVertexNormals();

    // Ön ve arka yaprağı dışa bakan normal doğrultusunda ±0.5 mm ayırarak gerçek ince kâğıt kalınlığı ver!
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

    if (outCornerBookLocal) {
      // Parmakların kavradığı alt-dış köşe noktası (s = 0.88, v = 0.22)
      evalPaperVertex(u, 0.88, 0.22, _paperTmp);
      outCornerBookLocal.set(_paperTmp.x, _paperTmp.y, 0.0184 + _paperTmp.z);
    }
  }
  updateFlexibleBookPage(0);
  bookGroup.userData.updateFlexibleBookPage = updateFlexibleBookPage;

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

/**
 * Arka plan karakteri (ana karakterle %100 aynı 3B anatomi, geometri ve materyal kalitesini korur;
 * yalnızca kullanılmayan gizli aksesuarları oluşturmaz ve rijit kemik draw call'larını birleştirir!).
 */
export function buildBackgroundPassenger({ gender = 'male', coatHex = '#5B5F68', pantsHex = '#2D3036', hairHex = '#3D2E27' } = {}) {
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
    { includeAccessories: false }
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
