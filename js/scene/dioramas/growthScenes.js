/**
 * growthScenes.js
 * ------------------------------------------------------------
 * "Zihin Gelişimi" (Nöroplastisite) bölümü için 6 özel, detaylı ve
 * gerçekçi 3B diorama & karakter animasyonu:
 *  1. buildLanguageScene   — Yeni Dil Öğrenmek (Kendi Japandi ev odasında,
 *                            laptopta canlı Japon eğitmen Yuki Sensei ile
 *                            sesli Japonca dersi; kapalı oda kamera kilidi!)
 *  2. buildMathLogicScene  — Matematik & Mantık (Kapalı üniversite amfisinde
 *                            2 kişi: öğretmen/arkadaş tahtada özel ders anlatıyor!)
 *  3. buildChessScene      — Satranç & Strateji (Kapalı ev salonunda genç çift
 *                            canlı İtalyan Açılışı maçı + hamle sonrası basılan
 *                            canlı dijital satranç saati!)
 *  4. buildExerciseScene   — Aerobik Spor (Halkın kullanabildiği profesyonel
 *                            oval tartan atletizm pisti, tribün, spor kıyafeti,
 *                            ter damlası animasyonu & zorlanan/yorgun yüz ifadesi!)
 *  5. buildInstrumentScene — Enstrüman Çalmak (Niş kapalı ev müzik odasında
 *                            geleneksel akustik duvar piyanosu, gerçek Beethoven
 *                            Moonlight Sonata notaları & sesle birebir senkronize
 *                            tuş/el animasyonu!)
 *  6. buildSleepScene      — Kaliteli Uyku (Tam eşyalı kapalı yatak odasında
 *                            gözleri kapalı uyuyan model & sıfır battaniye
 *                            çakışmalı pofuduk yorgan + NREM uyku dalgaları!)
 *
 * (7. aktivite "Derin Kitap Okumak" doğrudan homeReadingScene.js'i paylaşır!)
 */

import * as THREE from 'three';
import {
  createPhysicalMat,
  createWoodFloorTexture,
  createFabricTexture,
  createDaySkyPanoramaTexture,
  createNightCityPanoramaTexture,
  createNotebookPageTexture,
  createBookSpineTexture,
  createClockDialTexture,
  createAsphaltRoadTexture,
  buildRealisticCityCar
} from './dioramaMaterials.js?v=v22';
import {
  buildBackgroundPassenger,
  buildOpenReadingBook,
  updateRealisticBookReading,
  bakeCharacterHands,
  buildAnatomicalHand,
  computeHandRollForWorldPalm
} from '../characterBuilder.js?v=v21';
import {
  batchStaticMeshes,
  freezeStaticMatrices,
  markShared
} from '../renderOptimizer.js?v=v1';

// Ortak sahne-uzayı avuç yön vektörleri (sıfır çöp nesne, 60 FPS!)
const _palmDownScene = new THREE.Vector3(0, -1, 0);
const _mathPenPalmScene = new THREE.Vector3(0.58, -0.78, -0.22).normalize();
const _tutorPalmLocalR = new THREE.Vector3(-0.62, -0.74, -0.26).normalize();
const _tutorPalmLocalL = new THREE.Vector3(0.76, 0.30, 0.58).normalize();
const _tutorPalmWorldR = new THREE.Vector3();
const _tutorPalmWorldL = new THREE.Vector3();
const _axisYUp = new THREE.Vector3(0, 1, 0);

function makeCanvasTex(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  drawFn(canvas.getContext('2d'), width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Görüş açısına ve ışığa göre gerçekçi Fresnel yansımalar üreten yüksek kontrastlı çevre haritası (Intel UHD 630 dostu!)
const _envMapCache = new Map();
function getSkyEnvMap(mode = 'day') {
  if (_envMapCache.has(mode)) return _envMapCache.get(mode);
  const tex = makeCanvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (mode === 'dusk') {
      g.addColorStop(0.00, '#132048');
      g.addColorStop(0.26, '#2D4884');
      g.addColorStop(0.45, '#A87490');
      g.addColorStop(0.56, '#F4AC70');
      g.addColorStop(0.64, '#FFE0A4');
      g.addColorStop(0.76, '#364458');
      g.addColorStop(1.00, '#18202C');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const sun = ctx.createRadialGradient(w * 0.28, h * 0.54, 6, w * 0.28, h * 0.54, 110);
      sun.addColorStop(0, 'rgba(255, 248, 224, 1.0)');
      sun.addColorStop(0.4, 'rgba(255, 198, 134, 0.58)');
      sun.addColorStop(1, 'rgba(255, 180, 120, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 224, 152, 0.65)';
      [54, 148, 260, 368, 448].forEach((lx) => {
        ctx.beginPath(); ctx.arc(lx, h * 0.70, 11, 0, Math.PI * 2); ctx.fill();
      });
    } else if (mode === 'night') {
      g.addColorStop(0.00, '#0B132B');
      g.addColorStop(0.35, '#19294E');
      g.addColorStop(0.58, '#2C426E');
      g.addColorStop(0.72, '#4A4662');
      g.addColorStop(0.84, '#242A3D');
      g.addColorStop(1.00, '#101420');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Ay ışığı parlak yansıma + şehir sokak ışıkları & pencereler yansıması
      const moon = ctx.createRadialGradient(w * 0.68, h * 0.26, 4, w * 0.68, h * 0.26, 72);
      moon.addColorStop(0, 'rgba(230, 242, 255, 0.92)');
      moon.addColorStop(0.5, 'rgba(130, 175, 235, 0.35)');
      moon.addColorStop(1, 'rgba(100, 145, 210, 0)');
      ctx.fillStyle = moon;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        const sx = (i * 47 + 18) % w;
        const sy = h * (0.62 + (i % 4) * 0.06);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(135, 200, 255, 0.62)' : 'rgba(255, 212, 134, 0.72)';
        ctx.fillRect(sx, sy, 14, 7);
      }
    } else {
      g.addColorStop(0.00, '#1E5CA8');
      g.addColorStop(0.30, '#58A2E4');
      g.addColorStop(0.50, '#BFE2FA');
      g.addColorStop(0.60, '#F6F4EC');
      g.addColorStop(0.72, '#8CA4A8');
      g.addColorStop(1.00, '#4E6254');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const sun = ctx.createRadialGradient(w * 0.28, h * 0.34, 8, w * 0.28, h * 0.34, 118);
      sun.addColorStop(0, 'rgba(255, 254, 244, 1.0)');
      sun.addColorStop(0.45, 'rgba(255, 248, 224, 0.50)');
      sun.addColorStop(1, 'rgba(255, 246, 220, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      [[112, 76, 68, 15], [308, 62, 86, 17], [438, 86, 56, 13], [210, 96, 62, 12]].forEach(([cx, cy, rx, ry]) => {
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      });
    }
  });
  tex.mapping = THREE.EquirectangularReflectionMapping;
  markShared(tex);
  _envMapCache.set(mode, tex);
  return tex;
}

function createReflectiveGlassMat(mode = 'dusk', { color = '#8AB4DE', opacity = 0.44, intensity = 2.1, metalness = 0.22 } = {}) {
  // MeshStandardMaterial + gökyüzü envMap: Intel UHD / Iris Xe / AMD Radeon dahili GPU'larda
  // MeshPhysicalMaterial clearcoat maliyetinin ~%60'ını keserken açıya duyarlı gerçekçi cam yansımasını korur!
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.08,
    metalness: Math.max(0.24, metalness),
    envMap: getSkyEnvMap(mode),
    envMapIntensity: intensity * 0.92,
    transparent: true,
    opacity,
    depthWrite: false
  });
}

/**
 * Kapalı oda duvarlarına pencere açıklığı ekleyerek 4 duvar + tavan kurar.
 * Pencere dışındaki hiçbir yerden oda dışına çıkılamaz; tüm duvarlar daima kapalıdır!
 */
function buildWindowWallX({
  xWall,
  roomD,
  roomH,
  zMin,
  zMax,
  winZ,
  winW,
  winH,
  winY,
  wallMat,
  trimMat,
  glassMat,
  curtainMat,
  brassMat,
  sideSign = -1 // -1: Batı duvarı (-X), +1: Doğu duvarı (+X)
}) {
  const grp = new THREE.Group();
  const thickness = 0.14;
  const xMid = xWall + sideSign * (thickness * 0.5);
  const zCenter = (zMin + zMax) * 0.5;
  const yBot = winY - winH * 0.5;
  const yTop = winY + winH * 0.5;
  const zWinMin = winZ - winW * 0.5;
  const zWinMax = winZ + winW * 0.5;

  if (yBot > 0.02) {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(thickness, yBot, roomD + 0.28), wallMat);
    lower.position.set(xMid, yBot * 0.5, zCenter);
    grp.add(lower);
  }
  if (roomH - yTop > 0.02) {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(thickness, roomH - yTop, roomD + 0.28), wallMat);
    upper.position.set(xMid, yTop + (roomH - yTop) * 0.5, zCenter);
    grp.add(upper);
  }
  const backLen = zWinMin - (zMin - 0.14);
  if (backLen > 0.02) {
    const backCol = new THREE.Mesh(new THREE.BoxGeometry(thickness, winH + 0.02, backLen), wallMat);
    backCol.position.set(xMid, winY, zMin - 0.14 + backLen * 0.5);
    grp.add(backCol);
  }
  const frontLen = (zMax + 0.14) - zWinMax;
  if (frontLen > 0.02) {
    const frontCol = new THREE.Mesh(new THREE.BoxGeometry(thickness, winH + 0.02, frontLen), wallMat);
    frontCol.position.set(xMid, winY, zWinMax + frontLen * 0.5);
    grp.add(frontCol);
  }

  // Pencere denizliği, çerçevesi, çıtaları & cam
  const inSign = -sideSign;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, winW + 0.16), trimMat);
  sill.position.set(xWall + inSign * 0.03, yBot - 0.02, winZ);
  grp.add(sill);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, winW + 0.12), trimMat);
  topTrim.position.set(xMid, yTop + 0.02, winZ);
  grp.add(topTrim);

  [-winW * 0.5, 0, winW * 0.5].forEach((dz) => {
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.055, winH, 0.042), trimMat);
    mV.position.set(xMid, winY, winZ + dz);
    grp.add(mV);
  });
  const mH = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, winW), trimMat);
  mH.position.set(xMid, winY + 0.12, winZ);
  grp.add(mH);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
  glass.rotation.y = inSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  glass.position.set(xMid, winY, winZ);
  grp.add(glass);

  if (curtainMat && brassMat) {
    // Perdeler pencere denizliğinin (inSign * 0.15) TAM ÖNÜNDE (inSign * 0.19) ve genişliğinde (winW/2 + 0.18) asılır -> 0 çakışma!
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, winW + 0.62, 8), brassMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(xWall + inSign * 0.19, yTop + 0.14, winZ);
    grp.add(rod);

    const drapeH = Math.min(yTop + 0.08, winH + 0.64);
    const drapeY = yTop + 0.12 - drapeH * 0.5;
    [-winW * 0.5 - 0.18, winW * 0.5 + 0.18].forEach((dz) => {
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.095, drapeH, 10), curtainMat);
      drape.scale.set(0.46, 1.0, 1.28);
      drape.position.set(xWall + inSign * 0.19, drapeY, winZ + dz);
      grp.add(drape);
    });
  }

  return grp;
}

function buildWindowWallZ({
  zWall,
  roomW,
  roomH,
  xMin,
  xMax,
  winX,
  winW,
  winH,
  winY,
  wallMat,
  trimMat,
  glassMat,
  curtainMat,
  brassMat,
  sideSign = -1 // -1: Kuzey duvarı (-Z)
}) {
  const grp = new THREE.Group();
  const thickness = 0.14;
  const zMid = zWall + sideSign * (thickness * 0.5);
  const xCenter = (xMin + xMax) * 0.5;
  const yBot = winY - winH * 0.5;
  const yTop = winY + winH * 0.5;
  const xWinMin = winX - winW * 0.5;
  const xWinMax = winX + winW * 0.5;

  if (yBot > 0.02) {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.28, yBot, thickness), wallMat);
    lower.position.set(xCenter, yBot * 0.5, zMid);
    grp.add(lower);
  }
  if (roomH - yTop > 0.02) {
    const upper = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.28, roomH - yTop, thickness), wallMat);
    upper.position.set(xCenter, yTop + (roomH - yTop) * 0.5, zMid);
    grp.add(upper);
  }
  const leftLen = xWinMin - (xMin - 0.14);
  if (leftLen > 0.02) {
    const lCol = new THREE.Mesh(new THREE.BoxGeometry(leftLen, winH + 0.02, thickness), wallMat);
    lCol.position.set(xMin - 0.14 + leftLen * 0.5, winY, zMid);
    grp.add(lCol);
  }
  const rightLen = (xMax + 0.14) - xWinMax;
  if (rightLen > 0.02) {
    const rCol = new THREE.Mesh(new THREE.BoxGeometry(rightLen, winH + 0.02, thickness), wallMat);
    rCol.position.set(xWinMax + rightLen * 0.5, winY, zMid);
    grp.add(rCol);
  }

  const inSign = -sideSign;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, 0.05, 0.24), trimMat);
  sill.position.set(winX, yBot - 0.02, zWall + inSign * 0.03);
  grp.add(sill);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.12, 0.05, 0.18), trimMat);
  topTrim.position.set(winX, yTop + 0.02, zMid);
  grp.add(topTrim);

  [-winW * 0.5, 0, winW * 0.5].forEach((dx) => {
    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.042, winH, 0.055), trimMat);
    mV.position.set(winX + dx, winY, zMid);
    grp.add(mV);
  });
  const mH = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.04, 0.055), trimMat);
  mH.position.set(winX, winY + 0.12, zMid);
  grp.add(mH);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
  if (inSign < 0) glass.rotation.y = Math.PI;
  glass.position.set(winX, winY, zMid);
  grp.add(glass);

  if (curtainMat && brassMat) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, winW + 0.62, 8), brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(winX, yTop + 0.14, zWall + inSign * 0.19);
    grp.add(rod);
    const drapeH = Math.min(yTop + 0.08, winH + 0.64);
    const drapeY = yTop + 0.12 - drapeH * 0.5;
    [-winW * 0.5 - 0.18, winW * 0.5 + 0.18].forEach((dx) => {
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.095, drapeH, 10), curtainMat);
      drape.scale.set(1.28, 1.0, 0.46);
      drape.position.set(winX + dx, drapeY, zWall + inSign * 0.19);
      grp.add(drape);
    });
  }
  return grp;
}

/**
 * Gerçekçi çok dallı, geniş yapraklı seramik saksılı salon bitkisi (Ficus / Monstera tarzı).
 */
function buildRealisticIndoorPlant(potHex = '#E5DFD5', scale = 1.0) {
  const pGrp = new THREE.Group();
  const potMat = createPhysicalMat(potHex, 0.55, 0.04);
  const soilMat = createPhysicalMat('#36261C', 0.96, 0.0);
  const stemMat = createPhysicalMat('#34583B', 0.78, 0.0);
  const leafDark = createPhysicalMat('#2F6340', 0.62, 0.02, { side: THREE.DoubleSide });
  const leafMid = createPhysicalMat('#427C50', 0.60, 0.02, { side: THREE.DoubleSide });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.135, 0.30, 16), potMat);
  pot.position.set(0, 0.15, 0);
  pGrp.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 20), potMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.30, 0);
  pGrp.add(rim);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.16, 0.02, 14), soilMat);
  soil.position.set(0, 0.292, 0);
  pGrp.add(soil);

  const lShape = new THREE.Shape();
  lShape.moveTo(0, 0);
  lShape.bezierCurveTo(0.085, 0.04, 0.105, 0.16, 0, 0.25);
  lShape.bezierCurveTo(-0.105, 0.16, -0.085, 0.04, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(lShape, 8);

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.18;
    const h = 0.24 + (i % 3) * 0.12;
    const r = 0.15 + (i % 3) * 0.06;
    const p0 = new THREE.Vector3(Math.cos(a) * 0.03, 0.29, Math.sin(a) * 0.03);
    const p1 = new THREE.Vector3(Math.cos(a) * r * 0.52, 0.29 + h * 0.68, Math.sin(a) * r * 0.52);
    const p2 = new THREE.Vector3(Math.cos(a) * r, 0.29 + h, Math.sin(a) * r);
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    pGrp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.008, 6, false), stemMat));

    const lf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafDark : leafMid);
    lf.position.copy(p2);
    lf.rotation.set(0.88 + (i % 2) * 0.22, -a + Math.PI / 2, 0);
    pGrp.add(lf);
  }

  pGrp.scale.setScalar(scale);
  return pGrp;
}

/**
 * Sıfır kopukluklu, iki nokta arasına kesintisiz metal/ahşap kol ekleyen yardımcı.
 */
function addConnectedStrut(parent, pA, pB, rad, mat) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 10), mat);
  cyl.position.copy(mid);
  cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(cyl);
}

// === TAM ANALİTİK 2-KEMİKLİ 3B KOL IK ÇÖZÜCÜSÜ ===
// Karakterin elini sahnedeki HERHANGİ BİR (x, y, z) hedefine (kalem, satranç taşı, saat düğmesi,
// piyano tuşu!) milimetrik hassasiyetle ve doğal dirsek bükülmesiyle oturtur!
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

function solveArmIK(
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

  const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const alpha = Math.acos(cosAlpha);
  const cosBeta = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
  const beta = Math.acos(cosBeta);

  // Doğal insan dirsek yönü: hafif dışa, aşağı ve geriye (veya özel poleHint)
  if (poleHint) {
    _ikPole.copy(poleHint).normalize();
  } else {
    _ikPole.set(sideSign * 0.45, -0.78, -0.52).normalize();
  }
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

  // Sağ-elli omuz dönüş matrisi: -Y = üst kol (u1), +Z = dirsek bükülme düzlemi (u2 dik bileşeni)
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

// Tüm park, kampüs ve Tokyo ağaçları arasında paylaşılan düşük poligonlu geometri & materyal havuzu (GPU bellek + draw-call optimizasyonu!)
const _TREE_TRUNK_GEO = markShared(new THREE.CylinderGeometry(0.095, 0.165, 1.0, 7));
const _TREE_FLARE_GEO = markShared(new THREE.CylinderGeometry(0.15, 0.22, 0.26, 6));
const _TREE_BRANCH_GEO = markShared(new THREE.CylinderGeometry(0.048, 0.048, 1.0, 5));
const _TREE_PUFF_GEO = markShared(new THREE.IcosahedronGeometry(1.0, 1));
const _treeMatCache = new Map();

function getCachedTreeMat(hex, flatShading = false) {
  const key = `${hex}_${flatShading ? 'f' : 's'}`;
  if (_treeMatCache.has(key)) return _treeMatCache.get(key);
  const mat = markShared(new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: flatShading ? 0.92 : 0.94,
    metalness: 0.0,
    flatShading
  }));
  _treeMatCache.set(key, mat);
  return mat;
}

/**
 * Gerçekçi dallı gövdeli, mat dokulu katmanlı organik yaprak tacı olan park / kampüs / sakura ağacı.
 * Paylaşılan BufferGeometry & materyal önbelleği + perfTier LOD ile dahili ekran kartlarında akıcı çalışır!
 */
function buildRealisticTree({
  trunkHex = '#533B2C',
  leafCols = ['#3A7246', '#4A8553', '#5E9960'],
  scale = 1.0,
  trunkH = 2.1,
  distant = false
} = {}) {
  const grp = new THREE.Group();
  const barkMat = getCachedTreeMat(trunkHex, false);
  const leafMats = leafCols.map((c) => getCachedTreeMat(c, true));

  const trunk = new THREE.Mesh(_TREE_TRUNK_GEO, barkMat);
  trunk.scale.set(1, trunkH, 1);
  trunk.position.set(0, trunkH * 0.5, 0);
  grp.add(trunk);

  // Kök dibi doğal genişleme
  const rootFlare = new THREE.Mesh(_TREE_FLARE_GEO, barkMat);
  rootFlare.position.set(0, 0.13, 0);
  if (distant) rootFlare.userData.perfTier = 1;
  grp.add(rootFlare);

  // 4 doğal açılan ana dal (paylaşılan birim silindir geometrisiyle!)
  const branchSpecs = distant
    ? [[0.36, 0.44, 0.24], [-0.38, 0.40, 0.20]]
    : [
        [0.36, 0.44, 0.24],
        [-0.38, 0.40, 0.20],
        [0.10, 0.48, -0.36],
        [-0.14, 0.52, -0.26]
      ];
  const _bA = new THREE.Vector3(0, trunkH * 0.74, 0);
  const _bB = new THREE.Vector3();
  const _bDir = new THREE.Vector3();
  branchSpecs.forEach(([bx, by, bz], bi) => {
    _bB.set(bx, trunkH + by, bz);
    _bDir.subVectors(_bB, _bA);
    const bLen = _bDir.length();
    if (bLen < 0.01) return;
    const br = new THREE.Mesh(_TREE_BRANCH_GEO, barkMat);
    br.scale.set(1, bLen, 1);
    br.position.copy(_bA).add(_bB).multiplyScalar(0.5);
    br.quaternion.setFromUnitVectors(_axisYUp, _bDir.normalize());
    if (bi >= 2 || distant) br.userData.perfTier = 1;
    grp.add(br);
  });

  // Organik fasetli katmanlı yaprak tacı (paylaşılan IcosahedronGeometry -> tek geometri, 0 VRAM israfı!)
  [
    [0.0,   trunkH + 0.92,  0.0,   0.78, 1.15, 0.86, 1.12, 0, 0.2, 0],
    [0.54,  trunkH + 0.58,  0.28,  0.58, 1.10, 0.82, 1.05, 1, 1.1, 0],
    [-0.56, trunkH + 0.54,  0.24,  0.60, 1.08, 0.84, 1.08, 2, 2.3, 0],
    [0.16,  trunkH + 0.60, -0.52,  0.62, 1.12, 0.82, 1.04, 0, 0.8, 0],
    [-0.18, trunkH + 1.18, -0.10,  0.54, 1.08, 0.82, 1.06, 2, 2.7, 0],
    [-0.34, trunkH + 0.66, -0.36,  0.54, 1.04, 0.86, 1.08, 1, 1.9, 1],
    [0.24,  trunkH + 1.12,  0.16,  0.48, 1.08, 0.80, 1.02, 1, 0.5, 1]
  ].forEach(([cx, cy, cz, cr, sx, sy, sz, mi, ry, tier]) => {
    const puff = new THREE.Mesh(_TREE_PUFF_GEO, leafMats[mi % leafMats.length]);
    puff.scale.set(cr * sx, cr * sy, cr * sz);
    puff.rotation.set(ry * 0.35, ry, ry * 0.2);
    puff.position.set(cx, cy, cz);
    if (tier > 0) puff.userData.perfTier = tier;
    grp.add(puff);
  });

  grp.scale.setScalar(scale);
  return grp;
}

/**
 * Gerçekçi 4 ayaklı çelik kafesli TOKYO TOWER (東京タワー) 3B modeli!
 * Tüm ~96 çelik kafes kirişi 2 adet THREE.InstancedMesh içinde birleştirilmiştir:
 * 102 draw call -> yalnızca 8 draw call (birebir aynı 3B çelik kafes görünümü, dahili GPU'da 0 kasma!).
 */
function buildRealisticTokyoTower({ redHex = '#DE352B', whiteHex = '#F7F5F0' } = {}) {
  const tower = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(redHex), roughness: 0.54, metalness: 0.18 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(whiteHex), roughness: 0.58, metalness: 0.10 });
  const deckGlassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#22324A'),
    roughness: 0.22,
    metalness: 0.45,
    emissive: new THREE.Color('#FFE0A0'),
    emissiveIntensity: 0.25
  });

  // Kule yükseklik kesitleri: [y, yarı-genişlik, renk] — Eiffel/Tokyo Tower gerçek parabolik incelme!
  const levels = [
    { y: 0.0, w: 2.05, isRed: true },
    { y: 2.2, w: 1.32, isRed: true },
    { y: 4.4, w: 0.86, isRed: false },
    { y: 6.4, w: 0.60, isRed: true },
    { y: 8.6, w: 0.42, isRed: false },
    { y: 10.8, w: 0.28, isRed: true },
    { y: 12.6, w: 0.17, isRed: false }
  ];

  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const redStrutMatrices = [];
  const whiteStrutMatrices = [];
  const _sMid = new THREE.Vector3();
  const _sDir = new THREE.Vector3();
  const _sQuat = new THREE.Quaternion();
  const _sScale = new THREE.Vector3();

  function pushStrut(pA, pB, radius, isRed) {
    _sDir.subVectors(pB, pA);
    const len = _sDir.length();
    if (len < 1e-4) return;
    _sMid.copy(pA).add(pB).multiplyScalar(0.5);
    _sQuat.setFromUnitVectors(_axisYUp, _sDir.normalize());
    _sScale.set(radius, len, radius);
    const m = new THREE.Matrix4().compose(_sMid, _sQuat, _sScale);
    if (isRed) redStrutMatrices.push(m);
    else whiteStrutMatrices.push(m);
  }

  for (let i = 0; i < levels.length - 1; i++) {
    const a = levels[i];
    const b = levels[i + 1];
    const rad = i < 2 ? 0.085 : i < 4 ? 0.060 : 0.042;

    for (let c = 0; c < 4; c++) {
      const [cx, cz] = corners[c];
      const [nx, nz] = corners[(c + 1) % 4];
      const pA = new THREE.Vector3(cx * a.w, a.y, cz * a.w);
      const pB = new THREE.Vector3(cx * b.w, b.y, cz * b.w);
      const pA2 = new THREE.Vector3(nx * a.w, a.y, nz * a.w);
      const pB2 = new THREE.Vector3(nx * b.w, b.y, nz * b.w);

      pushStrut(pA, pB, rad, a.isRed);
      pushStrut(pB, pB2, rad * 0.72, a.isRed);
      if (i >= 1) {
        pushStrut(pA, pB2, rad * 0.48, a.isRed);
        pushStrut(pA2, pB, rad * 0.48, a.isRed);
      }
    }
  }

  // Alt ayaklar arasındaki ikonik kemer kirişleri
  for (let c = 0; c < 4; c++) {
    const [cx, cz] = corners[c];
    const [nx, nz] = corners[(c + 1) % 4];
    const m1 = new THREE.Vector3(cx * 1.50, 1.55, cz * 1.50);
    const m2 = new THREE.Vector3(nx * 1.50, 1.55, nz * 1.50);
    const mid = new THREE.Vector3((cx + nx) * 0.68, 2.05, (cz + nz) * 0.68);
    pushStrut(m1, mid, 0.068, true);
    pushStrut(mid, m2, 0.068, true);
  }

  const unitStrutGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  const redInst = new THREE.InstancedMesh(unitStrutGeo, redMat, redStrutMatrices.length);
  redStrutMatrices.forEach((m, idx) => redInst.setMatrixAt(idx, m));
  redInst.instanceMatrix.needsUpdate = true;
  tower.add(redInst);

  const whiteInst = new THREE.InstancedMesh(unitStrutGeo, whiteMat, whiteStrutMatrices.length);
  whiteStrutMatrices.forEach((m, idx) => whiteInst.setMatrixAt(idx, m));
  whiteInst.instanceMatrix.needsUpdate = true;
  tower.add(whiteInst);

  // 150m Ana Gözlem Güvertesi (Main Deck — iki katlı koyu camlı + kırmızı bantlı!)
  const mainDeckBase = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.24, 1.74), redMat);
  mainDeckBase.position.set(0, 5.15, 0);
  tower.add(mainDeckBase);
  const mainDeckGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 1.66), deckGlassMat);
  mainDeckGlass.position.set(0, 5.52, 0);
  tower.add(mainDeckGlass);
  const mainDeckTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.20, 1.78), whiteMat);
  mainDeckTop.position.set(0, 5.86, 0);
  tower.add(mainDeckTop);

  // 250m Üst Özel Gözlem Güvertesi (Top Deck)
  const topDeckGlass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 0.92), deckGlassMat);
  topDeckGlass.position.set(0, 10.65, 0);
  tower.add(topDeckGlass);
  const topDeckCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.98), redMat);
  topDeckCap.position.set(0, 10.94, 0);
  tower.add(topDeckCap);

  // İnce kırmızı-beyaz yayın anteni & tepe uyarı feneri
  const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.6, 8), whiteMat);
  ant1.position.set(0, 13.4, 0);
  tower.add(ant1);
  const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.06, 1.8, 8), redMat);
  ant2.position.set(0, 15.1, 0);
  tower.add(ant2);
  const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: '#FF4646' }));
  tipLight.position.set(0, 16.05, 0);
  tower.add(tipLight);

  return tower;
}

/**
 * Pencerelerden görünen yaşayan, derinlikli gece/akşam metropol bulvarı & şehir silueti.
 * Çeşitli mimari cepheler (balkonlu klasik apartman, açıya duyarlı yansımalı cam kule,
 * Art-Deco kademeli kule, tuğla köşe galeri), sıcak sokak lambaları, ağaçlar, yürüyen
 * yayalar ve farları açık akan trafikle canlı bir şehir atmosferi üretir.
 */
function buildNightMetropolisBackdrop(
  group,
  { side = 'west', baseX = -6.0, baseZ = 0.0, yFloor = -1.45, livingStreet = true } = {}
) {
  const bGrp = new THREE.Group();
  bGrp.position.set(baseX, yFloor, baseZ);
  if (side !== 'west') bGrp.rotation.y = -Math.PI / 2;

  // 1. Uzak gece şehir zemini & yumuşak atmosferik ufuk sis silindiri (0 keskin ufuk sınırı!)
  const cityFloor = new THREE.Mesh(
    new THREE.CircleGeometry(118, 48),
    createPhysicalMat('#121826', 0.94, 0.0)
  );
  cityFloor.rotation.x = -Math.PI / 2;
  cityFloor.position.set(-22, -0.02, 0);
  bGrp.add(cityFloor);

  const nightHazeTex = makeCanvasTex(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, 'rgba(14, 22, 42, 0.00)');
    g.addColorStop(0.36, 'rgba(24, 36, 62, 0.34)');
    g.addColorStop(0.64, 'rgba(38, 50, 78, 0.80)');
    g.addColorStop(0.84, 'rgba(26, 34, 54, 0.96)');
    g.addColorStop(1.00, 'rgba(18, 24, 38, 1.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const nightHazeRing = new THREE.Mesh(
    new THREE.CylinderGeometry(108, 108, 48, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: nightHazeTex, transparent: true, side: THREE.BackSide, depthWrite: false })
  );
  nightHazeRing.position.set(-14, 18, 0);
  nightHazeRing.renderOrder = -9;
  bGrp.add(nightHazeRing);

  // 2. Yaşayan Akşam Bulvarı (Islak parıltılı asfalt cadde + iki taş kaldırım!)
  const sidewalkTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#384152';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(18, 22, 32, 0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < w; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(180, 198, 224, 0.06)';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if ((r + c) % 2 === 0) ctx.fillRect(c * 64 + 3, r * 64 + 3, 58, 58);
      }
    }
  });
  sidewalkTex.wrapS = THREE.RepeatWrapping;
  sidewalkTex.wrapT = THREE.RepeatWrapping;
  sidewalkTex.repeat.set(2, 22);
  const sidewalkMat = createPhysicalMat('#FFFFFF', 0.80, 0.06, { map: sidewalkTex });
  const curbMat = createPhysicalMat('#525D70', 0.82, 0.04);

  // Yakın kaldırım (x ∈ [-5.6, 0.0] — bina temeline tam oturur!) ve karşı kaldırım (x ∈ [-16.0, -11.4])
  const nearSw = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 78), sidewalkMat);
  nearSw.position.set(-2.8, 0.07, 0);
  bGrp.add(nearSw);
  const farSw = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 78), sidewalkMat);
  farSw.position.set(-13.7, 0.07, 0);
  bGrp.add(farSw);
  [-5.62, -11.38].forEach((cx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 78), curbMat);
    curb.position.set(cx, 0.08, 0);
    bGrp.add(curb);
  });

  // Gece caddesi (x ∈ [-11.4, -5.6], şeritler Z ekseni boyunca!)
  const aveTex = createAsphaltRoadTexture().clone();
  aveTex.needsUpdate = true;
  aveTex.wrapS = THREE.RepeatWrapping;
  aveTex.wrapT = THREE.RepeatWrapping;
  aveTex.repeat.set(16, 1);
  const avenue = new THREE.Mesh(
    new THREE.PlaneGeometry(78, 5.8),
    createPhysicalMat('#6C7688', 0.62, 0.12, { map: aveTex })
  );
  avenue.rotation.x = -Math.PI / 2;
  avenue.rotation.z = Math.PI / 2;
  avenue.position.set(-8.5, 0.006, 0);
  bGrp.add(avenue);

  // 3. Sıcak Akşam Sokak Lambaları + Kaldırım Işık Havuzları (0 ekstra PointLight!) + Bulvar Ağaçları
  const ironMat = createPhysicalMat('#232A36', 0.42, 0.65);
  const warmGlobeMat = new THREE.MeshBasicMaterial({ color: '#FFE09E' });
  const lightPoolTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, 'rgba(255, 206, 120, 0.34)');
    g.addColorStop(0.5, 'rgba(255, 190, 96, 0.14)');
    g.addColorStop(1.0, 'rgba(255, 190, 96, 0.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const lightPoolMat = new THREE.MeshBasicMaterial({ map: lightPoolTex, transparent: true, depthWrite: false });

  [-14.0, -6.5, 1.0, 8.5, 16.0].forEach((lz) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.078, 4.1, 8), ironMat);
    pole.position.set(-11.8, 2.19, lz);
    bGrp.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.055), ironMat);
    arm.position.set(-11.46, 4.18, lz);
    bGrp.add(arm);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), warmGlobeMat);
    globe.position.set(-11.12, 4.06, lz);
    bGrp.add(globe);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), lightPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(-11.9, 0.152, lz);
    bGrp.add(pool);
  });

  // Karşı kaldırım ağaçları (lambalar ve yaya koridorlarından tamamen ayrı!)
  [-10.2, -2.8, 4.8, 12.2].forEach((tz, ti) => {
    const tree = buildRealisticTree({
      trunkHex: '#3B2C24',
      leafCols: ti % 2 === 0 ? ['#1F4232', '#2B5440', '#38644D'] : ['#24493A', '#315C46', '#3D6C52'],
      scale: 1.08 + (ti % 2) * 0.14,
      trunkH: 2.3
    });
    tree.position.set(-12.15, 0.14, tz);
    bGrp.add(tree);
  });

  // 4. AÇIYA DUYARLI YANSIMALI GECE CAMLARI & ÇEŞİTLİ MİMARİLİ ÖN CEPHE BİNALARI!
  const nightCurtainGlass = createReflectiveGlassMat('night', { color: '#78A8E0', opacity: 0.44, intensity: 2.6, metalness: 0.36 });
  const nightClassicGlass = createReflectiveGlassMat('night', { color: '#8EB8E4', opacity: 0.36, intensity: 2.2, metalness: 0.26 });

  const nightOfficeInnerTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#141D2E';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 9; r++) {
      const lit = (r * 13 + 5) % 5 !== 0;
      const y = 10 + r * 41;
      if (lit) {
        const g = ctx.createLinearGradient(0, y, 0, y + 32);
        const warm = r % 3 !== 1;
        g.addColorStop(0, warm ? '#FFE2A6' : '#BEE0FF');
        g.addColorStop(0.55, warm ? '#B88954' : '#5E84B2');
        g.addColorStop(1, '#263042');
        ctx.fillStyle = g;
        ctx.fillRect(10, y, w - 20, 32);
        ctx.fillStyle = 'rgba(20, 26, 38, 0.42)';
        for (let c = 0; c < 4; c++) {
          if ((r + c) % 3 === 0) ctx.fillRect(18 + c * 58, y + 14, 34, 18);
        }
      } else {
        ctx.fillStyle = '#1B2538';
        ctx.fillRect(10, y, w - 20, 32);
      }
    }
  });
  const nightOfficeInnerMat = new THREE.MeshBasicMaterial({ map: nightOfficeInnerTex });

  // Klasik Avrupa/Şehir taş apartman cephesi (sıcak ışıklı pencereler + alt kat kafe vitrini)
  const classicFacadeTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#56525A';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++) {
      ctx.fillStyle = '#6A656E';
      ctx.fillRect(0, r * 62, w, 7);
      for (let c = 0; c < 3; c++) {
        const seed = (r * 7 + c * 11) % 5;
        const wx = 18 + c * 78;
        const wy = 14 + r * 62;
        ctx.fillStyle = '#383842';
        ctx.fillRect(wx - 4, wy - 4, 52, 42);
        if (seed < 3) {
          const wg = ctx.createLinearGradient(0, wy, 0, wy + 34);
          wg.addColorStop(0, seed === 0 ? '#FFE7AC' : '#FFD082');
          wg.addColorStop(1, '#9A6B42');
          ctx.fillStyle = wg;
        } else {
          ctx.fillStyle = '#202B40';
        }
        ctx.fillRect(wx, wy, 44, 34);
        ctx.fillStyle = 'rgba(30, 26, 28, 0.35)';
        ctx.fillRect(wx + 20, wy, 4, 34);
      }
    }
    // Zemin kat sıcak ışıklı kafe / kitapçı vitrini
    ctx.fillStyle = '#322E36';
    ctx.fillRect(0, h - 68, w, 68);
    const cg = ctx.createLinearGradient(0, h - 56, 0, h - 6);
    cg.addColorStop(0, '#FFE4A2');
    cg.addColorStop(1, '#C48446');
    ctx.fillStyle = cg;
    ctx.fillRect(14, h - 56, w - 28, 50);
  });
  const classicFacadeMat = createPhysicalMat('#FFFFFF', 0.80, 0.04, { map: classicFacadeTex });

  // Sıcak tuğla/kahverengi şehir apartmanı (galeri & dükkan cephesi)
  const brownstoneTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#5C3C38';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        const seed = (r * 13 + c * 7 + 2) % 6;
        const wx = 18 + c * 78;
        const wy = 16 + r * 60;
        ctx.fillStyle = '#8C7E72';
        ctx.fillRect(wx - 4, wy - 6, 52, 7);
        ctx.fillRect(wx - 4, wy + 34, 52, 5);
        ctx.fillStyle = seed < 4 ? (seed % 2 === 0 ? '#FFD78C' : '#F4C178') : '#1E273A';
        ctx.fillRect(wx, wy, 44, 34);
      }
    }
    ctx.fillStyle = '#2B2428';
    ctx.fillRect(0, h - 66, w, 66);
    ctx.fillStyle = '#F6D696';
    ctx.fillRect(16, h - 54, w - 32, 46);
  });
  const brownstoneMat = createPhysicalMat('#FFFFFF', 0.84, 0.02, { map: brownstoneTex });

  const artDecoTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#4B4C58';
    ctx.fillRect(0, 0, w, h);
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = '#62626E';
      ctx.fillRect(8 + c * 62, 0, 12, h);
      for (let r = 0; r < 8; r++) {
        const lit = (r * 5 + c * 9) % 4 !== 0;
        ctx.fillStyle = lit ? (r % 2 === 0 ? '#FFE1A2' : '#A9D2FA') : '#1D2536';
        ctx.fillRect(24 + c * 62, 12 + r * 44, 34, 30);
      }
    }
  });
  const artDecoMat = createPhysicalMat('#FFFFFF', 0.74, 0.08, { map: artDecoTex });

  const stoneTrimMat = createPhysicalMat('#6E707C', 0.78, 0.04);
  const slateRoofMat = createPhysicalMat('#262C3C', 0.78, 0.08);
  const slabMat = createPhysicalMat('#3E485B', 0.64, 0.24);
  const warmAccentMat = new THREE.MeshBasicMaterial({ color: '#FFD282' });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#FF4655' });

  // Bulvar karşısı 8 farklı mimaride detaylı bina (uzun bulvar boyunca kesintisiz mimari!)
  [
    { x: -18.8, z: -27.2, w: 6.4, h: 14.4, d: 7.6, style: 'brownstone', awning: '#3A4F74' },
    { x: -18.8, z: -18.2, w: 6.4, h: 12.8, d: 7.4, style: 'classic', awning: '#8C3232' },
    { x: -19.2, z: -9.8,  w: 6.8, h: 17.5, d: 7.6, style: 'glass_tower' },
    { x: -18.6, z: -1.8,  w: 6.2, h: 13.4, d: 7.2, style: 'classic', awning: '#2C5C48' },
    { x: -19.5, z: 6.2,   w: 7.0, h: 19.6, d: 7.8, style: 'artdeco' },
    { x: -18.8, z: 14.2,  w: 6.2, h: 11.8, d: 7.2, style: 'brownstone', awning: '#3A4F74' },
    { x: -19.2, z: 22.4,  w: 6.8, h: 16.2, d: 7.6, style: 'glass_tower' },
    { x: -18.8, z: 31.2,  w: 6.4, h: 13.6, d: 7.4, style: 'classic', awning: '#7C3238' }
  ].forEach((sp) => {
    const fg = new THREE.Group();
    fg.position.set(sp.x, 0, sp.z);
    const frontX = sp.w * 0.5;

    if (sp.style === 'glass_tower') {
      // İç aydınlık ofis çekirdeği + yatay kat döşemeleri + dikey alüminyum doğrama + Fresnel gece camı!
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(sp.w - 0.36, sp.h, sp.d - 0.36),
        [nightOfficeInnerMat, nightOfficeInnerMat, slateRoofMat, slateRoofMat, nightOfficeInnerMat, nightOfficeInnerMat]
      );
      core.position.set(0, sp.h * 0.5, 0);
      fg.add(core);
      const floors = Math.max(4, Math.round(sp.h / 3.1));
      for (let fi = 1; fi <= floors; fi++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(sp.w + 0.14, 0.22, sp.d + 0.14), slabMat);
        slab.position.set(0, (fi / floors) * sp.h, 0);
        fg.add(slab);
      }
      const glFace = new THREE.Mesh(new THREE.PlaneGeometry(sp.d, sp.h * 0.96), nightCurtainGlass);
      glFace.rotation.y = Math.PI / 2;
      glFace.position.set(frontX + 0.04, sp.h * 0.5, 0);
      fg.add(glFace);
      [-sp.d * 0.34, 0, sp.d * 0.34].forEach((mz) => {
        const mull = new THREE.Mesh(new THREE.BoxGeometry(0.12, sp.h, 0.12), ironMat);
        mull.position.set(frontX + 0.06, sp.h * 0.5, mz);
        fg.add(mull);
      });
      const crown = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.58, 1.4, sp.d * 0.56), slabMat);
      crown.position.set(-0.2, sp.h + 0.7, 0);
      fg.add(crown);
    } else if (sp.style === 'artdeco') {
      // 3 kademeli Art-Deco taş gökdelen + ışıklı taç bandı + anten
      const baseH = sp.h * 0.62;
      const midH = sp.h * 0.24;
      const topH = sp.h * 0.14;
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(sp.w, baseH, sp.d), [artDecoMat, artDecoMat, slateRoofMat, slateRoofMat, artDecoMat, artDecoMat]);
      b1.position.set(0, baseH * 0.5, 0);
      fg.add(b1);
      const gl1 = new THREE.Mesh(new THREE.PlaneGeometry(sp.d * 0.88, baseH * 0.92), nightClassicGlass);
      gl1.rotation.y = Math.PI / 2;
      gl1.position.set(frontX + 0.03, baseH * 0.5, 0);
      fg.add(gl1);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.74, midH, sp.d * 0.74), [artDecoMat, artDecoMat, slateRoofMat, slateRoofMat, artDecoMat, artDecoMat]);
      b2.position.set(-0.25, baseH + midH * 0.5, 0);
      fg.add(b2);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.46, topH, sp.d * 0.46), [artDecoMat, artDecoMat, slateRoofMat, slateRoofMat, artDecoMat, artDecoMat]);
      b3.position.set(-0.25, baseH + midH + topH * 0.5, 0);
      fg.add(b3);
      const glowBand = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.50, 0.24, sp.d * 0.50), warmAccentMat);
      glowBand.position.set(-0.25, baseH + midH + topH - 0.12, 0);
      fg.add(glowBand);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 2.8, 8), ironMat);
      spire.position.set(-0.25, sp.h + 1.4, 0);
      fg.add(spire);
      const bLight = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), beaconMat);
      bLight.position.set(-0.25, sp.h + 2.85, 0);
      fg.add(bLight);
    } else {
      // Klasik taş apartman / tuğla galeri + 3B korniş, 3B balkonlar, tente, bistro masaları & eğimli çatı!
      const fMat = sp.style === 'brownstone' ? brownstoneMat : classicFacadeMat;
      const body = new THREE.Mesh(new THREE.BoxGeometry(sp.w, sp.h, sp.d), [fMat, fMat, slateRoofMat, slateRoofMat, fMat, fMat]);
      body.position.set(0, sp.h * 0.5, 0);
      fg.add(body);
      const glFace = new THREE.Mesh(new THREE.PlaneGeometry(sp.d * 0.88, sp.h * 0.82), nightClassicGlass);
      glFace.rotation.y = Math.PI / 2;
      glFace.position.set(frontX + 0.03, sp.h * 0.54, 0);
      fg.add(glFace);

      // Çıkıntılı 3B balkonlar & kat kornişleri
      const floors = Math.max(3, Math.round(sp.h / 2.75));
      for (let fi = 1; fi < floors; fi++) {
        const fy = fi * 2.65 + 0.5;
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, sp.d + 0.24), stoneTrimMat);
        cornice.position.set(frontX + 0.08, fy - 0.12, 0);
        fg.add(cornice);
        if (sp.style === 'classic' && fi >= 2) {
          [-sp.d * 0.26, sp.d * 0.26].forEach((bz) => {
            const bSlab = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 1.85), stoneTrimMat);
            bSlab.position.set(frontX + 0.28, fy, bz);
            fg.add(bSlab);
            const bRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 1.82), ironMat);
            bRail.position.set(frontX + 0.54, fy + 0.32, bz);
            fg.add(bRail);
          });
        }
      }

      // Zemin kat kafe/kitapçı tentesi (sosyal masa, sandalye ve oturan konuklar aşağıda düzenli kurulur!)
      const awnMat = createPhysicalMat(sp.awning || '#8C3232', 0.82, 0.0);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.10, sp.d * 0.88), awnMat);
      awning.position.set(frontX + 0.54, 2.78, 0);
      awning.rotation.z = -0.32;
      fg.add(awning);

      // Eğimli çatı (mansard / kırma) veya parapet
      const mansard = new THREE.Mesh(new THREE.CylinderGeometry(sp.w * 0.52, sp.w * 0.70, 1.45, 4), slateRoofMat);
      mansard.rotation.y = Math.PI / 4;
      mansard.scale.set(1.0, 1.0, sp.d / sp.w);
      mansard.position.set(0, sp.h + 0.72, 0);
      fg.add(mansard);
    }
    bGrp.add(fg);
  });

  // 5. ORTA-UZAK & DERİN ATMOSFERİK GECE GÖKDELEN SİLUETİ (x = -33..-64m -> güçlü derinlik!)
  const farSkyTex = makeCanvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1B253A';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) {
      for (let c = 0; c < 6; c++) {
        const seed = (r * 19 + c * 29) % 13;
        if (seed < 4) {
          ctx.fillStyle = seed === 0 ? '#D4B07A' : '#8EB2DC';
          ctx.fillRect(8 + c * 19, 8 + r * 15, 11, 8);
        }
      }
    }
  });
  const farSkyMat = new THREE.MeshBasicMaterial({ map: farSkyTex });
  [
    { x: -34, z: -22, w: 7.5, h: 24, d: 7.2, beacon: true },
    { x: -36, z: -10, w: 8.2, h: 28, d: 7.6, beacon: true },
    { x: -35, z: 2,   w: 7.8, h: 22, d: 7.4 },
    { x: -37, z: 14,  w: 8.4, h: 26, d: 7.6, beacon: true },
    { x: -35, z: 25,  w: 7.6, h: 20, d: 7.2 },
    { x: -54, z: -28, w: 10.5, h: 32, d: 9.5, beacon: true },
    { x: -58, z: -14, w: 11.2, h: 38, d: 10.2, beacon: true },
    { x: -55, z: -1,  w: 10.0, h: 30, d: 9.4 },
    { x: -59, z: 11,  w: 11.5, h: 36, d: 10.0, beacon: true },
    { x: -54, z: 24,  w: 10.2, h: 29, d: 9.4 },
    // Bulvarın kuzey & güney uzak uçlarını kapatan şehir ufku kuleleri (0 boş cadde ucu!)
    { x: -14, z: -46, w: 12.0, h: 22, d: 8.5, beacon: true },
    { x: -28, z: -44, w: 11.0, h: 26, d: 9.0 },
    { x: -14, z: 46,  w: 12.0, h: 24, d: 8.5, beacon: true },
    { x: -28, z: 44,  w: 11.0, h: 28, d: 9.0 }
  ].forEach((fb) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(fb.w, fb.h, fb.d),
      [farSkyMat, farSkyMat, slateRoofMat, slateRoofMat, farSkyMat, farSkyMat]
    );
    m.position.set(fb.x, fb.h * 0.5, fb.z);
    bGrp.add(m);
    if (fb.beacon) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 3.2, 6), slateRoofMat);
      sp.position.set(fb.x, fb.h + 1.6, fb.z);
      bGrp.add(sp);
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), beaconMat);
      bl.position.set(fb.x, fb.h + 3.25, fb.z);
      bGrp.add(bl);
    }
  });

  // 6. YAŞAYAN KAFE SOSYAL TERASI (Masalar, Sandalyeler, Sohbet Eden Çiftler, Tek Kişi & Boş Masalar!)
  //    + Yürüyen Yayalar (kafe terasıyla 0 çakışma) + Farları Açık 2 Şehir Aracı!
  const cafeGuests = [];
  const walkers = [];
  const cars = [];
  if (livingStreet) {
    const SW_Y = 0.14; // Karşı kaldırım üst yüzeyi
    const cafeWoodMat = createPhysicalMat('#6E4932', 0.56, 0.04);
    const cafeChairWoodMat = createPhysicalMat('#5B3A26', 0.60, 0.04);
    const cafeCupMat = createPhysicalMat('#F2ECE2', 0.32, 0.04);
    const cafeCoffeeMat = createPhysicalMat('#362116', 0.24, 0.02);
    const candleFlameMat = new THREE.MeshBasicMaterial({ color: '#FFE090' });
    const candleGlassMat = createPhysicalMat('#D8B88A', 0.28, 0.04, { opacity: 0.55 });
    const cafeBookMat = createPhysicalMat('#3C5876', 0.72, 0.02);
    const cafePaperMat = createPhysicalMat('#F6F0E2', 0.88, 0.0);

    function buildCafeChair(cx, cz, rotY) {
      const chGrp = new THREE.Group();
      chGrp.position.set(cx, SW_Y, cz);
      chGrp.rotation.y = rotY;
      // 4 ince ferforje ayak (y = 0..0.42 kaldırıma tam oturur!)
      [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.42, 6), ironMat);
        leg.position.set(lx, 0.21, lz);
        chGrp.add(leg);
      });
      // Oturma minderi (üst yüzeyi y = 0.455)
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.36), cafeChairWoodMat);
      seat.position.set(0, 0.433, 0);
      chGrp.add(seat);
      // Sırt direkleri ve kavisli ahşap sırtlık (oturanın arkasında z = -0.18 -> 0 çakışma!)
      [-0.15, 0.15].forEach((bx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.44, 6), ironMat);
        post.position.set(bx, 0.65, -0.175);
        chGrp.add(post);
      });
      const backBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.032), cafeChairWoodMat);
      backBar.position.set(0, 0.78, -0.175);
      chGrp.add(backBar);
      bGrp.add(chGrp);
    }

    function addSeatedCafeGuest({
      x,
      z,
      rotY,
      gender,
      coat,
      pants,
      hair,
      role,
      groupPhase,
      turnSpeed,
      partnerBias,
      withBook = false,
      bookHex = '#3C5876'
    }) {
      const ch = buildBackgroundPassenger({
        gender,
        coatHex: coat,
        pantsHex: pants,
        hairHex: hair,
        enableDynamicEyes: withBook
      });
      // Sandalyeye tam oturuş: ayaklar SW_Y = 0.14'te düz, kalça y = 0.525 (seat 0.455 üstünde), sırtlık arkada temiz!
      ch.root.position.set(x, SW_Y, z);
      ch.root.rotation.set(0, rotY, 0);
      const p = ch.parts;
      p.hips.position.set(0, 0.525, 0.02);
      p.leftLeg.hip.rotation.set(-1.44, 0.06, 0);
      p.leftLeg.knee.rotation.set(1.74, 0, 0);
      p.leftLeg.foot.rotation.set(-0.30, 0, 0);
      p.rightLeg.hip.rotation.set(-1.44, -0.06, 0);
      p.rightLeg.knee.rotation.set(1.74, 0, 0);
      p.rightLeg.foot.rotation.set(-0.30, 0, 0);

      let bookGroup = null;
      let readState = null;
      if (withBook) {
        bookGroup = buildOpenReadingBook({ coverHex: bookHex, goldHex: '#DEC074' });
        bookGroup.position.set(0, gender === 'female' ? 0.34 : 0.36, 0.38);
        bookGroup.rotation.set(0.74, Math.PI, 0);
        p.torso.add(bookGroup);
        readState = {
          period: 9.4 + (groupPhase % 2.2),
          phase: groupPhase * 1.3,
          blinkPeriod: 4.1 + (groupPhase % 1.1),
          torsoLean: 0.10,
          bookOffsetY: gender === 'female' ? 0.34 : 0.36,
          bookOffsetZ: 0.38,
          bookPitch: 0.74,
          inited: false
        };
        bGrp.add(ch.root);
        bGrp.updateMatrixWorld(true);
        updateRealisticBookReading(bGrp, ch, bookGroup, 0.016, 0, readState);
      } else {
        p.leftArm.shoulder.rotation.set(-0.60, 0.12, -0.10);
        p.leftArm.elbow.rotation.set(-0.96, 0, 0.12);
        p.leftArm.setHandPose?.('deskRest', 1.0);
        p.rightArm.shoulder.rotation.set(-0.60, -0.12, 0.10);
        p.rightArm.elbow.rotation.set(-0.96, 0, -0.12);
        p.rightArm.setHandPose?.('deskRest', 1.0);
        bGrp.add(ch.root);
      }

      cafeGuests.push({
        ch,
        parts: p,
        bookGroup,
        readState,
        role,
        groupPhase,
        turnSpeed,
        partnerBias,
        withBook
      });
    }

    function buildCafeTableGroup({ tx, tz, seats = [], hasCandle = true, soloBook = false }) {
      // Gerçekçi bistro masası (SW_Y = 0.14 kaldırıma tam oturan döküm taban + ahşap tabla y = 0.86!)
      const tbl = new THREE.Group();
      tbl.position.set(tx, SW_Y, tz);
      const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.035, 12), ironMat);
      baseFoot.position.set(0, 0.018, 0);
      tbl.add(baseFoot);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.68, 8), ironMat);
      col.position.set(0, 0.36, 0);
      tbl.add(col);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.35, 0.042, 16), cafeWoodMat);
      top.position.set(0, 0.72, 0);
      tbl.add(top);

      // Masa üstü sıcak cam mumluk & kahve fincanları (kitap okuyan konuk kitabını ellerinde açık tutar!)
      if (hasCandle) {
        const cJar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.055, 10), candleGlassMat);
        cJar.position.set(0, 0.768, 0);
        tbl.add(cJar);
        const cOrb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), candleFlameMat);
        cOrb.position.set(0, 0.778, 0);
        tbl.add(cOrb);
      }

      seats.forEach((sCfg) => {
        const cx = tx + sCfg.dx;
        const cz = tz + sCfg.dz;
        const rotY = Math.atan2(tx - cx, tz - cz) + (sCfg.yawOff || 0);
        buildCafeChair(cx, cz, rotY);

        if (sCfg.guest) {
          // Oturulan konuğun önüne porselen kahve fincanı yerleştir!
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.068, 10), cafeCupMat);
          cup.position.set(sCfg.dx * 0.34 + (sCfg.dz > 0 ? 0.08 : -0.08), 0.775, sCfg.dz * 0.34);
          tbl.add(cup);
          const liq = new THREE.Mesh(new THREE.CircleGeometry(0.031, 10), cafeCoffeeMat);
          liq.rotation.x = -Math.PI / 2;
          liq.position.set(cup.position.x, 0.810, cup.position.z);
          tbl.add(liq);

          addSeatedCafeGuest({
            x: cx,
            z: cz,
            rotY,
            ...sCfg.guest
          });
        }
      });

      bGrp.add(tbl);
    }

    // === 1. PİYANO PENCERESİNİN TAM KARŞISINDAKİ KAFE TERASI (z ∈ [-4.4, +1.2] — canlı sosyal ortam!) ===
    // Masa 1: İki arkadaş karşılıklı keyifli sohbet ediyor (z = -3.75)
    buildCafeTableGroup({
      tx: -14.48, tz: -3.75, hasCandle: true,
      seats: [
        {
          dx: 0.02, dz: -0.64, yawOff: 0.06,
          guest: {
            gender: 'female', coat: '#B57B4C', pants: '#2B3240', hair: '#3B251B',
            role: 'pair', groupPhase: 0.4, turnSpeed: 0.46, partnerBias: 1
          }
        },
        {
          dx: 0.02, dz: 0.64, yawOff: -0.06,
          guest: {
            gender: 'male', coat: '#324B6B', pants: '#222630', hair: '#251D1A',
            role: 'pair', groupPhase: 0.4, turnSpeed: 0.46, partnerBias: -1
          }
        }
      ]
    });

    // Masa 2 (Piyano penceresinin tam merkezi, z = -1.65): İki arkadaş canlı sohbet ediyor!
    buildCafeTableGroup({
      tx: -14.48, tz: -1.65, hasCandle: true,
      seats: [
        {
          dx: -0.04, dz: -0.64, yawOff: 0.14,
          guest: {
            gender: 'male', coat: '#3D5F4F', pants: '#252A34', hair: '#2A201C',
            role: 'pair', groupPhase: 2.6, turnSpeed: 0.56, partnerBias: 1
          }
        },
        {
          dx: -0.04, dz: 0.64, yawOff: -0.14,
          guest: {
            gender: 'female', coat: '#8E434D', pants: '#2C3442', hair: '#2E1E19',
            role: 'pair', groupPhase: 2.6, turnSpeed: 0.56, partnerBias: -1
          }
        }
      ]
    });

    // Masa 3 (z = +0.50): Tek kişi kitabıyla kahve keyfi yapıyor, karşı sandalye doğal olarak boş!
    buildCafeTableGroup({
      tx: -14.48, tz: 0.50, hasCandle: true, soloBook: true,
      seats: [
        {
          dx: 0.0, dz: 0.64, yawOff: -0.08,
          guest: {
            gender: 'female', coat: '#C8B49A', pants: '#2E3644', hair: '#3F2A20',
            role: 'solo', groupPhase: 1.5, turnSpeed: 0.32, partnerBias: 1, withBook: true, bookHex: '#2C4866'
          }
        },
        { dx: 0.0, dz: -0.64, guest: null }
      ]
    });

    // === 2. KOMŞU KAFELERDE DOĞAL DOLULUK DENGESİ (Bazı masalar tamamen boş, bazıları dolu!) ===
    // Komşu Kafe Kuzey (z = -18.2): 1 tamamen BOŞ masa + 1 sohbet eden çift
    buildCafeTableGroup({
      tx: -14.58, tz: -19.5, hasCandle: false,
      seats: [{ dx: 0, dz: -0.62, guest: null }, { dx: 0, dz: 0.62, guest: null }]
    });
    buildCafeTableGroup({
      tx: -14.58, tz: -16.9, hasCandle: true,
      seats: [
        {
          dx: 0, dz: -0.64,
          guest: {
            gender: 'female', coat: '#634C72', pants: '#232834', hair: '#281E1C',
            role: 'pair', groupPhase: 4.1, turnSpeed: 0.39, partnerBias: 1
          }
        },
        {
          dx: 0, dz: 0.64,
          guest: {
            gender: 'male', coat: '#6A5B4B', pants: '#252932', hair: '#241D19',
            role: 'pair', groupPhase: 4.1, turnSpeed: 0.39, partnerBias: -1
          }
        }
      ]
    });

    // Komşu Kafe Güney (z = +14.2): 1 tamamen BOŞ masa + 1 tek oturan misafir
    buildCafeTableGroup({
      tx: -14.58, tz: 12.9, hasCandle: false,
      seats: [{ dx: 0, dz: -0.62, guest: null }, { dx: 0, dz: 0.62, guest: null }]
    });
    buildCafeTableGroup({
      tx: -14.58, tz: 15.3, hasCandle: true, soloBook: true,
      seats: [
        {
          dx: 0, dz: -0.64,
          guest: {
            gender: 'male', coat: '#4A6278', pants: '#242A34', hair: '#28201B',
            role: 'solo', groupPhase: 5.2, turnSpeed: 0.35, partnerBias: 1, withBook: true, bookHex: '#6B442A'
          }
        },
        { dx: 0, dz: 0.64, guest: null }
      ]
    });

    // Yürüyen yayalar kaldırımın dış yürüyüş koridorundan (x = -12.55..-13.05) geçer (2 Kadın + 2 Erkek dengeli dağılım!)
    [
      { x: -12.60, z0: -12.0, minZ: -17, maxZ: 17, dir: 1, speed: 1.05, gender: 'female', coat: '#8E4852', pants: '#232834', phase: 0.3, tier: 0 },
      { x: -13.05, z0: 6.5,   minZ: -17, maxZ: 17, dir: -1, speed: 1.12, gender: 'male', coat: '#2D415A', pants: '#1F232C', phase: 1.8, tier: 0 },
      { x: -12.58, z0: 1.2,   minZ: -17, maxZ: 17, dir: 1, speed: 0.94, gender: 'male', coat: '#6E5A46', pants: '#242A36', phase: 3.1, tier: 1 },
      { x: -13.02, z0: -4.8,  minZ: -17, maxZ: 17, dir: -1, speed: 1.02, gender: 'female', coat: '#3E5E54', pants: '#222630', phase: 4.5, tier: 1 }
    ].forEach((cfg) => {
      const ch = buildBackgroundPassenger({
        gender: cfg.gender,
        coatHex: cfg.coat,
        pantsHex: cfg.pants,
        hairHex: '#251E1B'
      });
      ch.root.position.set(cfg.x, 0.14, cfg.z0);
      ch.root.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
      if (cfg.tier > 0) ch.root.userData.perfTier = cfg.tier;
      bGrp.add(ch.root);
      walkers.push({ ...cfg, ch, z: cfg.z0 });
    });

    [
      { x: -7.1,  z0: -14.0, dir: 1, speed: 5.2, col: '#2D486A' },
      { x: -9.9,  z0: 12.0,  dir: -1, speed: 5.6, col: '#9E3834' }
    ].forEach((cCfg) => {
      const car = buildRealisticCityCar(cCfg.col, { lightsOn: true });
      car.position.set(cCfg.x, 0.01, cCfg.z0);
      car.rotation.y = cCfg.dir > 0 ? 0 : Math.PI;
      bGrp.add(car);
      cars.push({ ...cCfg, car, z: cCfg.z0 });
    });
  }

  group.add(bGrp);
  return {
    group: bGrp,
    update(dt, t) {
      if (!livingStreet) return;
      // Kafede oturan konukların doğal, birbirinden farklı zamanlamalı sohbet & dinlenme animasyonları!
      for (const cg of cafeGuests) {
        const p = cg.parts;
        if (cg.role === 'pair') {
          const floorWave = Math.sin(t * cg.turnSpeed + cg.groupPhase) * cg.partnerBias;
          const speaking = THREE.MathUtils.clamp((floorWave + 0.15) * 1.4, 0, 1);
          const gest = Math.sin(t * (2.6 + cg.turnSpeed) + cg.groupPhase * 2.1);
          const nod = Math.sin(t * 2.2 + cg.groupPhase * 1.7);

          // Konuşan hafifçe masaya doğru eğilip el jesti yapar; dinleyen başını sallayıp sakince dinler!
          p.torso.rotation.set(
            THREE.MathUtils.lerp(0.03, 0.11, speaking) + Math.sin(t * 1.1 + cg.groupPhase) * 0.012,
            Math.sin(t * 0.65 + cg.groupPhase) * 0.05 * cg.partnerBias,
            0
          );
          p.headPivot.rotation.set(
            speaking > 0.4 ? 0.04 + Math.sin(t * 3.1 + cg.groupPhase) * 0.045 : 0.07 + Math.max(0, nod) * 0.075,
            Math.sin(t * 0.9 + cg.groupPhase) * 0.09,
            Math.sin(t * 1.3 + cg.groupPhase) * 0.035 * speaking
          );

          p.rightArm.shoulder.rotation.set(
            THREE.MathUtils.lerp(-0.58, -0.74 - Math.max(0, gest) * 0.16, speaking),
            -0.12,
            0.12
          );
          p.rightArm.elbow.rotation.set(
            THREE.MathUtils.lerp(-0.96, -1.04 - gest * 0.18, speaking),
            0,
            -0.10
          );
          p.rightArm.setHandPose?.(speaking > 0.45 ? 'gesture' : 'deskRest', speaking > 0.45 ? speaking : 1.0);

          p.leftArm.shoulder.rotation.set(
            THREE.MathUtils.lerp(-0.58, -0.64 - Math.max(0, -gest) * 0.10, speaking * 0.6),
            0.12,
            -0.10
          );
          p.leftArm.elbow.rotation.set(-0.96, 0, 0.12);
          p.leftArm.setHandPose?.('deskRest', 1.0);
        } else if (cg.withBook && cg.bookGroup && cg.readState) {
          // Tek başına oturan konuk: açık kitabını iki eliyle tutar, gözleriyle satırları takip edip sayfa çevirir!
          updateRealisticBookReading(bGrp, cg.ch, cg.bookGroup, dt, t, cg.readState);
        } else {
          // Kitapsız tek oturan konuk
          const glance = Math.max(0, Math.sin(t * cg.turnSpeed + cg.groupPhase) - 0.35) * 1.5;
          p.torso.rotation.set(0.08 + Math.sin(t * 0.9 + cg.groupPhase) * 0.014, 0, 0);
          p.headPivot.rotation.set(
            THREE.MathUtils.lerp(0.26, 0.02, Math.min(1, glance)),
            Math.sin(t * 0.5 + cg.groupPhase) * 0.22 * Math.min(1, glance),
            0
          );
          p.leftArm.shoulder.rotation.set(-0.60, 0.12, -0.10);
          p.leftArm.elbow.rotation.set(-0.98, 0, 0.12);
          p.leftArm.setHandPose?.('deskRest', 1.0);
          p.rightArm.shoulder.rotation.set(-0.60, -0.12, 0.10);
          p.rightArm.elbow.rotation.set(-0.98, 0, -0.12);
          p.rightArm.setHandPose?.('deskRest', 1.0);
        }
      }
      for (const wk of walkers) {
        if (!wk.ch.root.visible) continue;
        wk.z += dt * wk.speed * wk.dir;
        if (wk.z > wk.maxZ) {
          wk.z = wk.maxZ;
          wk.dir = -1;
          wk.ch.root.rotation.y = Math.PI;
        } else if (wk.z < wk.minZ) {
          wk.z = wk.minZ;
          wk.dir = 1;
          wk.ch.root.rotation.y = 0;
        }
        const st = Math.sin(t * 4.3 + wk.phase);
        wk.ch.root.position.set(wk.x, 0.14 + Math.abs(Math.cos(t * 4.3 + wk.phase)) * 0.018, wk.z);
        const wp = wk.ch.parts;
        wp.leftLeg.hip.rotation.x = st * 0.42;
        wp.leftLeg.knee.rotation.x = Math.max(0, -st) * 0.34;
        wp.rightLeg.hip.rotation.x = -st * 0.42;
        wp.rightLeg.knee.rotation.x = Math.max(0, st) * 0.34;
        wp.leftArm.shoulder.rotation.set(-st * 0.34, 0, -0.08);
        wp.rightArm.shoulder.rotation.set(st * 0.34, 0, 0.08);
        wp.headPivot.rotation.y = Math.sin(t * 0.75 + wk.phase) * 0.12;
      }
      for (const tc of cars) {
        tc.z += dt * tc.speed * tc.dir;
        if (tc.dir > 0 && tc.z > 36) tc.z = -36;
        if (tc.dir < 0 && tc.z < -36) tc.z = 36;
        tc.car.position.z = tc.z;
        if (tc.car.userData.wheels) {
          const wStep = (dt * tc.speed) / 0.21;
          for (const wh of tc.car.userData.wheels) wh.rotation.x += wStep;
        }
      }
    }
  };
}

// ============================================================================
// 1. YENİ DİL ÖĞRENMEK — KENDİ JAPANDİ ODASINDA LAPTOPLA CANLI JAPONCA DERSİ!
// ============================================================================
export function buildLanguageScene() {
  const group = new THREE.Group();
  group.name = 'scene_growth_language';

  const woodTex = createWoodFloorTexture();
  const tatamiTex = createFabricTexture('#D5CEB8', 'rgba(72, 86, 68, 0.16)');
  const bedTex = createFabricTexture('#6D8276', 'rgba(26, 40, 32, 0.20)');

  const floorMat = createPhysicalMat('#C29C72', 0.54, 0.03, { map: woodTex });
  const wallMat = createPhysicalMat('#EFE7DA', 0.88, 0.0);
  const ceilingMat = createPhysicalMat('#F5EFE5', 0.90, 0.0);
  const cedarMat = createPhysicalMat('#9A6B44', 0.60, 0.03);
  const ashWoodMat = createPhysicalMat('#C7A47C', 0.54, 0.03);
  const darkTimberMat = createPhysicalMat('#4B3322', 0.58, 0.04);
  const sageBorderMat = createPhysicalMat('#3E5448', 0.88, 0.0);
  const curtainMat = createPhysicalMat('#F5EEE1', 0.88, 0.0, { opacity: 0.90 });
  const brassMat = createPhysicalMat('#D8A855', 0.28, 0.76);
  const aluMat = createPhysicalMat('#CBD0D6', 0.28, 0.72);
  const darkMetal = createPhysicalMat('#25282E', 0.42, 0.55);
  const glassMat = createReflectiveGlassMat('day', { color: '#DDF0FF', opacity: 0.09, intensity: 1.9, metalness: 0.10 });

  // Farklı, özgün Japandi yatak-çalışma odası (5.0m x 4.6m x 2.68m — %100 kapalı!)
  const ROOM_W = 5.0;
  const ROOM_D = 4.6;
  const ROOM_H = 2.68;
  const halfW = ROOM_W / 2; // 2.50
  const zMin = -2.10;
  const zMax = zMin + ROOM_D; // +2.50
  const zCenter = (zMin + zMax) * 0.5; // +0.20

  // === GERÇEK DÜNYA ÖLÇEKLİ, YAŞAYAN TOKYO ŞEHİR MANZARASI (Kaldırım yaşamı, sokak satıcıları, araçlar, cam kuleler & Tokyo Tower!) ===
  const STREET_Y = -1.65; // Pencereden bakıldığında sokak yaşamı, insanlar ve tezgahlar doğal açıyla NET görünür!
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(185, 32, 18),
    new THREE.MeshBasicMaterial({ map: createDaySkyPanoramaTexture(), side: THREE.BackSide, depthWrite: false })
  );
  skyDome.renderOrder = -12;
  group.add(skyDome);

  // Düz gri yüzey yerine sıcak dokulu Minato-ku şehir taş zemini + Shiba Park yeşil alanları!
  const tokyoGroundTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8C8A82';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(62, 66, 72, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < w; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 250, 240, 0.06)';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 0) ctx.fillRect(c * 32 + 2, r * 32 + 2, 28, 28);
      }
    }
  });
  tokyoGroundTex.wrapS = THREE.RepeatWrapping;
  tokyoGroundTex.wrapT = THREE.RepeatWrapping;
  tokyoGroundTex.repeat.set(36, 36);
  const tokyoGround = new THREE.Mesh(
    new THREE.CircleGeometry(176, 48),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: tokyoGroundTex })
  );
  tokyoGround.rotation.x = -Math.PI / 2;
  tokyoGround.position.set(0, STREET_Y - 0.04, -40);
  group.add(tokyoGround);

  // Temiz gündüz ufuk geçişi (donuk gri duvar yerine parlak güneşli mavi-beyaz Tokyo atmosferi!)
  const tokyoHazeTex = makeCanvasTex(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, 'rgba(162, 208, 246, 0.00)');
    g.addColorStop(0.45, 'rgba(196, 226, 248, 0.20)');
    g.addColorStop(0.76, 'rgba(218, 236, 248, 0.56)');
    g.addColorStop(0.94, 'rgba(176, 200, 214, 0.78)');
    g.addColorStop(1.00, 'rgba(140, 148, 152, 0.92)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const tokyoHazeRing = new THREE.Mesh(
    new THREE.CylinderGeometry(166, 166, 52, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: tokyoHazeTex, transparent: true, side: THREE.BackSide, depthWrite: false })
  );
  tokyoHazeRing.position.set(0, 19, -34);
  tokyoHazeRing.renderOrder = -10;
  group.add(tokyoHazeRing);

  // KATMAN 1 (ÖN PLAN SOKAK & KALDIRIM YAŞAMI, z = -2.2..-20m):
  // Kendi apartmanımızın dış balkon korkuluğu + saksı
  const extBalcMat = createPhysicalMat('#D8D1C6', 0.82, 0.04);
  const extRailMat = createPhysicalMat('#363E4A', 0.40, 0.58);
  const extBalcFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.90), extBalcMat);
  extBalcFloor.position.set(-0.35, 0.08, -2.62);
  group.add(extBalcFloor);
  const extRailTop = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.045, 0.055), extRailMat);
  extRailTop.position.set(-0.35, 0.94, -3.00);
  group.add(extRailTop);
  for (let rx = -1.85; rx <= 1.15; rx += 0.30) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.82, 6), extRailMat);
    bar.position.set(rx, 0.53, -3.00);
    group.add(bar);
  }

  // Minato-ku caddesi: Güney kaldırım + 2 şerit asfalt yol + yaya geçidi + Kuzey geniş alışveriş yürüyüş yolu!
  const jpSidewalkTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#C8C4BC';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(105, 102, 96, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < w; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    // Japon sarı kılavuz (Braille) kaldırım şeridi!
    ctx.fillStyle = '#E6BD42';
    ctx.fillRect(0, h - 28, w, 14);
  });
  jpSidewalkTex.wrapS = THREE.RepeatWrapping;
  jpSidewalkTex.wrapT = THREE.RepeatWrapping;
  jpSidewalkTex.repeat.set(16, 2);
  const jpSidewalkMat = createPhysicalMat('#FFFFFF', 0.88, 0.0, { map: jpSidewalkTex });

  const southWalk = new THREE.Mesh(new THREE.BoxGeometry(84, 0.14, 3.2), jpSidewalkMat);
  southWalk.position.set(0, STREET_Y + 0.07, -7.2);
  group.add(southWalk);

  // Kuzey kaldırım T-kavşak ağzında (x ∈ [-3.0, +1.8]) ikiye ayrılır -> Tokyo Kulesi Bulvarı ana caddeye GERÇEK kavşakla bağlanır!
  const northWalkLeft = new THREE.Mesh(new THREE.BoxGeometry(39.0, 0.14, 5.2), jpSidewalkMat);
  northWalkLeft.position.set(-22.5, STREET_Y + 0.07, -17.0);
  group.add(northWalkLeft);
  const northWalkRight = new THREE.Mesh(new THREE.BoxGeometry(40.2, 0.14, 5.2), jpSidewalkMat);
  northWalkRight.position.set(21.9, STREET_Y + 0.07, -17.0);
  group.add(northWalkRight);

  const jpRoadTex = createAsphaltRoadTexture().clone();
  jpRoadTex.needsUpdate = true;
  jpRoadTex.wrapS = THREE.RepeatWrapping;
  jpRoadTex.wrapT = THREE.RepeatWrapping;
  jpRoadTex.repeat.set(14, 1);
  const jpLane = new THREE.Mesh(
    new THREE.PlaneGeometry(84, 5.6),
    createPhysicalMat('#FFFFFF', 0.90, 0.0, { map: jpRoadTex })
  );
  jpLane.rotation.x = -Math.PI / 2;
  jpLane.position.set(0, STREET_Y + 0.01, -11.6);
  group.add(jpLane);

  // Minato-ku T-kavşağı koyu asfalt bağlantı tablası (jpLane <-> towerAve kesintisiz birleşir!)
  const jpJunctionMat = createPhysicalMat('#2A2F38', 0.90, 0.02);
  const tJunctionPad = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 10.6), jpJunctionMat);
  tJunctionPad.rotation.x = -Math.PI / 2;
  tJunctionPad.position.set(-0.6, STREET_Y + 0.020, -14.2);
  group.add(tJunctionPad);

  // Beyaz Japon yaya geçidi çizgileri: hem ana cadde üstünde (x = -0.6) hem bulvar girişinde (z = -15.8 -> yürüyen yayaların rotası!)
  const zebraMat = createPhysicalMat('#F4F6F8', 0.85, 0.0);
  for (let zi = 0; zi < 5; zi++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.44), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-0.6, STREET_Y + 0.028, -9.6 - zi * 0.95);
    group.add(stripe);
  }
  for (let xi = 0; xi < 5; xi++) {
    const aveStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 2.1), zebraMat);
    aveStripe.rotation.x = -Math.PI / 2;
    aveStripe.position.set(-2.36 + xi * 0.88, STREET_Y + 0.028, -15.8);
    group.add(aveStripe);
  }
  const stopLine = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.24), zebraMat);
  stopLine.rotation.x = -Math.PI / 2;
  stopLine.position.set(-1.75, STREET_Y + 0.028, -19.0);
  group.add(stopLine);

  // Japon sokak lambaları, trafik ışığı & ikonik içecek otomatı (Jidouhanbaiki!)
  const jpLampGlow = new THREE.MeshBasicMaterial({ color: '#FFF6DC' });
  [-11.5, -4.2, 3.4, 10.8].forEach((lx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 4.4, 8), extRailMat);
    pole.position.set(lx, STREET_Y + 2.2, -14.7);
    group.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.82), extRailMat);
    arm.position.set(lx, STREET_Y + 4.35, -14.32);
    group.add(arm);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.34), jpLampGlow);
    bulb.position.set(lx, STREET_Y + 4.28, -14.0);
    group.add(bulb);
  });

  // Yaya geçidi trafik lambası (x = +1.1, z = -14.7)
  const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 4.0, 8), extRailMat);
  sigPole.position.set(1.1, STREET_Y + 2.0, -14.7);
  group.add(sigPole);
  const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.30, 0.22), createPhysicalMat('#222832', 0.5, 0.3));
  sigBox.position.set(0.75, STREET_Y + 3.85, -14.7);
  group.add(sigBox);
  [['#E84848', -0.26], ['#F2C044', 0], ['#38D47C', 0.26]].forEach(([col, dx]) => {
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), new THREE.MeshBasicMaterial({ color: col }));
    dot.position.set(0.75 + dx, STREET_Y + 3.85, -14.58);
    group.add(dot);
  });

  // Japon kırmızı-beyaz içecek otomatı (x = -8.4, z = -18.2)
  const vendTex = makeCanvasTex(128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#D63834';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#F8F9FA';
    ctx.fillRect(10, 14, w - 20, 96);
    const drinkCols = ['#4BA8E0', '#E85A4A', '#62B86A', '#F2C44E', '#8E62B8'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        ctx.fillStyle = drinkCols[(r + c) % drinkCols.length];
        ctx.fillRect(16 + c * 20, 22 + r * 28, 12, 20);
      }
    }
    ctx.fillStyle = '#1E242E';
    ctx.fillRect(18, 134, w - 36, 36);
  });
  const vendMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.85, 0.68),
    createPhysicalMat('#FFFFFF', 0.35, 0.15, { map: vendTex })
  );
  vendMesh.position.set(-8.4, STREET_Y + 1.06, -18.2);
  group.add(vendMesh);

  // === 2 GERÇEKÇİ JAPON SOKAK TEZGÂHI (TAKOYAKİ YATAİ & ÇİÇEK/MEYVE TEZGÂHI — SATICILAR & MÜŞTERİLER!) ===
  const tokyoActors = [];
  function buildTokyoStall({ x, z, canopyHex, titleJp, subJp, vendorCoat, vendorGender = 'male', custCoat, custGender }) {
    const st = new THREE.Group();
    st.position.set(x, STREET_Y + 0.14, z);
    const woodS = createPhysicalMat('#7B5234', 0.68, 0.04);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.92, 0.86), woodS);
    counter.position.set(0, 0.46, 0);
    st.add(counter);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.06, 0.96), createPhysicalMat('#D8BC94', 0.58));
    counterTop.position.set(0, 0.94, 0);
    st.add(counterTop);
    // 4 köşe direği + geleneksel Japon tente & Noren tabelası
    [[-1.12, -0.38], [1.12, -0.38], [-1.12, 0.38], [1.12, 0.38]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 2.25, 6), woodS);
      post.position.set(px, 1.125, pz);
      st.add(post);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.14, 1.38), createPhysicalMat(canopyHex, 0.72));
    roof.position.set(0, 2.26, 0.06);
    roof.rotation.x = 0.12;
    st.add(roof);
    const norenTex = makeCanvasTex(256, 72, (ctx, w, h) => {
      ctx.fillStyle = canopyHex;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFF8EA';
      ctx.font = 'bold 28px "Yu Gothic", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(titleJp, w / 2, 34);
      ctx.font = 'bold 14px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(subJp, w / 2, 58);
    });
    const noren = new THREE.Mesh(
      new THREE.PlaneGeometry(2.38, 0.52),
      createPhysicalMat('#FFFFFF', 0.78, 0.0, { map: norenTex, side: THREE.DoubleSide })
    );
    noren.position.set(0, 1.92, 0.54);
    st.add(noren);
    // Sıcak kağıt fenerler (chochin) + tezgah üstü ürünler
    [-0.95, 0.95].forEach((lx) => {
      const lant = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8),
        createPhysicalMat('#FFE5B0', 0.6, 0.0, { emissive: new THREE.Color('#FF9B42'), emissiveIntensity: 0.75 })
      );
      lant.scale.set(0.85, 1.25, 0.85);
      lant.position.set(lx, 1.72, 0.58);
      st.add(lant);
    });
    ['#E8A648', '#D85848', '#68B468', '#F2D874'].forEach((gc, gi) => {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.34), createPhysicalMat(gc, 0.68));
      tray.position.set(-0.75 + gi * 0.50, 1.04, 0.10);
      st.add(tray);
    });

    // Tezgah arkasındaki canlı satıcı (2 tezgah: 1 erkek + 1 kadın satıcı -> tam dengeli 2K + 2E sokak dağılımı!)
    const vendor = buildBackgroundPassenger({
      gender: vendorGender,
      coatHex: vendorCoat,
      pantsHex: '#252B36',
      hairHex: vendorGender === 'female' ? '#2A1D19' : '#1C1A1E'
    });
    vendor.root.position.set(0.15, 0, -0.78);
    vendor.root.rotation.y = 0;
    st.add(vendor.root);
    tokyoActors.push({ ch: vendor, x: x + 0.15, z: z - 0.78, mode: 'vendor', phase: x * 0.7 });

    // Tezgah önünde alışveriş yapan / sohbet eden müşteri!
    const customer = buildBackgroundPassenger({ gender: custGender, coatHex: custCoat, pantsHex: '#2E3A4C', hairHex: '#261D1A' });
    customer.root.position.set(-0.22, 0, 1.04);
    customer.root.rotation.y = Math.PI - 0.18;
    st.add(customer.root);
    tokyoActors.push({ ch: customer, x: x - 0.22, z: z + 1.04, mode: 'customer', phase: x * 0.7 + 1.4 });

    group.add(st);
  }

  buildTokyoStall({
    x: -5.4, z: -17.6, canopyHex: '#B8342E', titleJp: 'たこ焼き · 屋台', subJp: 'TAKOYAKI & RAMEN',
    vendorCoat: '#F2ECE2', vendorGender: 'male', custCoat: '#3A5E82', custGender: 'female'
  });
  buildTokyoStall({
    x: 4.8, z: -17.6, canopyHex: '#2E6A52', titleJp: '東京の花 · 果物', subJp: 'FLOWERS & MATCHA',
    vendorCoat: '#D48A48', vendorGender: 'female', custCoat: '#8C4858', custGender: 'male'
  });

  // === 6 ÇARPIŞMASIZ YÜRÜYEN TOKYO YAYASI (İki kaldırımda ayrı şeritler — 3K + 3E dengeli & GPU kademeli!) ===
  const tokyoWalkers = [];
  [
    { x0: -12.0, z: -15.4, minX: -18, maxX: 16, dir: 1, speed: 1.15, gender: 'male', coat: '#2D3A4E', pants: '#1F242D', phase: 0.2, tier: 0 },
    { x0: 8.5, z: -15.9, minX: -18, maxX: 16, dir: -1, speed: 1.02, gender: 'female', coat: '#C46C5A', pants: '#2F3644', phase: 1.5, tier: 0 },
    { x0: -3.2, z: -15.3, minX: -18, maxX: 16, dir: 1, speed: 0.94, gender: 'female', coat: '#D4B684', pants: '#344254', phase: 2.8, tier: 1 },
    { x0: 14.0, z: -16.2, minX: -18, maxX: 16, dir: -1, speed: 1.22, gender: 'male', coat: '#4A5B4C', pants: '#282C34', phase: 4.1, tier: 1 },
    { x0: -9.0, z: -7.5, minX: -16, maxX: 14, dir: 1, speed: 1.08, gender: 'female', coat: '#5B4B72', pants: '#242A36', phase: 0.9, tier: 2 },
    { x0: 5.5, z: -6.9, minX: -16, maxX: 14, dir: -1, speed: 0.98, gender: 'male', coat: '#566C82', pants: '#22262E', phase: 3.4, tier: 2 }
  ].forEach((cfg) => {
    const ch = buildBackgroundPassenger({
      gender: cfg.gender,
      coatHex: cfg.coat,
      pantsHex: cfg.pants,
      hairHex: '#1D1B20'
    });
    ch.root.position.set(cfg.x0, STREET_Y + 0.14, cfg.z);
    ch.root.rotation.y = cfg.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    bakeCharacterHands(ch);
    group.add(ch.root);
    tokyoWalkers.push({ ...cfg, ch, x: cfg.x0 });
  });

  // === 3 AKICI ŞEHİR OTOMOBİLİ (İki ayrı şerit — binaların arkasından dönerek 0 ışınlanma!) ===
  const tokyoCars = [];
  [
    { x0: -18.0, z: -10.3, dir: 1, speed: 4.8, col: '#F2F4F7', tier: 0 },
    { x0: 12.0, z: -10.3, dir: 1, speed: 4.8, col: '#2D5882', tier: 1 },
    { x0: 8.0, z: -12.8, dir: -1, speed: 5.4, col: '#C8483E', tier: 0 }
  ].forEach((cCfg) => {
    const car = buildRealisticCityCar(cCfg.col, { lightsOn: false });
    car.position.set(cCfg.x0, STREET_Y + 0.02, cCfg.z);
    car.rotation.y = cCfg.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (cCfg.tier > 0) car.userData.perfTier = cCfg.tier;
    group.add(car);
    tokyoCars.push({ ...cCfg, car, x: cCfg.x0 });
  });

  // Kaldırım kenarı gerçekçi çiçekli Sakura ağaçları (yaya koridorundan temiz!)
  [[-12.8, -14.8, 1.25], [-1.8, -14.8, 1.18], [9.4, -14.8, 1.28], [16.5, -14.8, 1.22]].forEach(([sx, sz, sc]) => {
    const sakura = buildRealisticTree({
      trunkHex: '#4E392E',
      leafCols: ['#F4B4C6', '#FCDFE9', '#EC98B3'],
      scale: sc,
      trunkH: 2.6
    });
    sakura.position.set(sx, STREET_Y + 0.14, sz);
    group.add(sakura);
  });

  // === KATMAN 2 (ORTA PLAN — ÇEŞİTLİ MİMARİ DETAYLI TOKYO BİNALARI & GERÇEKÇİ AÇIYA DUYARLI CAM CEPHELER!) ===
  const tokyoWarmGlass = createReflectiveGlassMat('day', { color: '#78B4E0', opacity: 0.44, intensity: 2.3, metalness: 0.28 });
  const tokyoSteelGlass = createReflectiveGlassMat('day', { color: '#9AC6E6', opacity: 0.52, intensity: 2.5, metalness: 0.34 });
  const dayOfficeInteriorTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#E8EEF5');
    g.addColorStop(0.5, '#9DB0C4');
    g.addColorStop(1, '#3E4C5E');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFF7DF';
    for (let y = 14; y < h; y += 64) {
      for (let x = 18; x < w; x += 62) ctx.fillRect(x, y, 36, 7);
    }
    ctx.fillStyle = 'rgba(28, 38, 52, 0.38)';
    for (let y = 46; y < h; y += 64) ctx.fillRect(0, y, w, 12);
  });
  const dayOfficeInnerMat = createPhysicalMat('#FFFFFF', 0.6, 0.0, { map: dayOfficeInteriorTex });

  // Mimari tip A: Terrakota & Krem Japon apartmanı (3B balkon çıkıntıları, alt kat kafe/konbini vitrini!)
  const jpBrickTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#D9C4AE';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) {
      ctx.fillStyle = '#EFE8DC';
      ctx.fillRect(0, r * 54, w, 7);
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#334C66';
        ctx.fillRect(16 + c * 80, 14 + r * 54, 56, 30);
        ctx.fillStyle = 'rgba(218, 240, 255, 0.35)';
        ctx.fillRect(18 + c * 80, 16 + r * 54, 24, 14);
      }
    }
    // Alt kat mağaza/kafe camı
    ctx.fillStyle = '#2E465E';
    ctx.fillRect(10, h - 56, w - 20, 48);
    ctx.fillStyle = '#C84B3E';
    ctx.fillRect(6, h - 68, w - 12, 16);
  });
  const jpStoneTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#C6B8A8';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 7; r++) {
      ctx.fillStyle = '#2F4862';
      ctx.fillRect(14, 12 + r * 50, w - 28, 30);
      ctx.fillStyle = '#8E6240';
      for (let c = 0; c < 6; c++) ctx.fillRect(18 + c * 42, 12 + r * 50, 6, 30);
    }
  });
  const jpBrickMat = createPhysicalMat('#FFFFFF', 0.78, 0.02, { map: jpBrickTex });
  const jpStoneMat = createPhysicalMat('#FFFFFF', 0.72, 0.04, { map: jpStoneTex });
  const jpConcreteMat = createPhysicalMat('#D8D5CE', 0.80, 0.04);
  const jpTrimMat = createPhysicalMat('#4A5462', 0.45, 0.45);
  const tRoofMat = createPhysicalMat('#5B6572', 0.82, 0.06);

  // Ön-Orta Çeşitli Mimarili Tokyo Binaları (Shiba Park Yaklaşım Bulvarı x ∈ [-6.0, +5.0] %100 açık — 0 ağaç/kaldırım çakışması!)
  [
    // Sol blok 1: Terrakota balkonlu apartman + alt kat mağaza
    { x: -15.6, z: -22.8, w: 7.2, h: 11.4, d: 6.2, style: 'balcony' },
    // Sol blok 2: Modern tam boy yansımalı cam ofis binası!
    { x: -8.6,  z: -24.8, w: 5.0, h: 10.2, d: 5.6, style: 'glass' },
    // Sağ blok 1: Sedir ahşap çıtalı Japon butik bina + yansımalı vitrin
    { x: 7.8,   z: -23.8, w: 5.4, h: 10.8, d: 5.6, style: 'timber' },
    // Sağ blok 2: Basamaklı modern cam ofis kulesi
    { x: 15.2,  z: -22.8, w: 7.0, h: 13.8, d: 6.4, style: 'glass' },
    // Orta-arka kademeli binalar (z = -36..-44m)
    { x: -19.5, z: -37.0, w: 8.6, h: 16.5, d: 7.2, style: 'glass' },
    { x: -10.4, z: -39.5, w: 7.4, h: 14.4, d: 6.6, style: 'balcony' },
    { x: 9.8,   z: -38.0, w: 8.0, h: 16.8, d: 6.8, style: 'glass' },
    { x: 19.6,  z: -36.8, w: 8.8, h: 15.4, d: 7.0, style: 'timber' }
  ].forEach((spec) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(spec.x, STREET_Y, spec.z);
    if (spec.style === 'glass') {
      // Gerçekçi derinlikli cam kule: iç ofis çekirdeği + kat döşemeleri + açıya duyarlı Fresnel cam perde!
      const core = new THREE.Mesh(new THREE.BoxGeometry(spec.w - 0.35, spec.h, spec.d - 0.35), dayOfficeInnerMat);
      core.position.set(0, spec.h * 0.5, 0);
      bGrp.add(core);
      const floors = Math.max(3, Math.round(spec.h / 3.0));
      for (let fi = 1; fi <= floors; fi++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.16, 0.24, spec.d + 0.16), jpConcreteMat);
        slab.position.set(0, (fi / floors) * spec.h, 0);
        bGrp.add(slab);
      }
      const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h * 0.96), tokyoSteelGlass);
      frontGlass.position.set(0, spec.h * 0.5, spec.d * 0.5 + 0.04);
      bGrp.add(frontGlass);
      [-spec.w * 0.34, 0, spec.w * 0.34].forEach((mx) => {
        const mull = new THREE.Mesh(new THREE.BoxGeometry(0.12, spec.h, 0.12), jpTrimMat);
        mull.position.set(mx, spec.h * 0.5, spec.d * 0.5 + 0.05);
        bGrp.add(mull);
      });
    } else if (spec.style === 'balcony') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h, spec.d), [jpBrickMat, jpBrickMat, tRoofMat, tRoofMat, jpBrickMat, jpBrickMat]);
      body.position.set(0, spec.h * 0.5, 0);
      bGrp.add(body);
      // 3B çıkıntılı balkon korkulukları + yansımalı balkon kapı camları!
      const floors = Math.max(3, Math.round(spec.h / 2.8));
      for (let fi = 1; fi < floors; fi++) {
        const fy = fi * 2.75;
        const balc = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.86, 0.72, 0.52), jpConcreteMat);
        balc.position.set(0, fy, spec.d * 0.5 + 0.24);
        bGrp.add(balc);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.88, 0.07, 0.07), jpTrimMat);
        rail.position.set(0, fy + 0.42, spec.d * 0.5 + 0.48);
        bGrp.add(rail);
      }
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(spec.w * 0.86, spec.h * 0.78), tokyoWarmGlass);
      gl.position.set(0, spec.h * 0.54, spec.d * 0.5 + 0.03);
      bGrp.add(gl);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h, spec.d), [jpStoneMat, jpStoneMat, tRoofMat, tRoofMat, jpStoneMat, jpStoneMat]);
      body.position.set(0, spec.h * 0.5, 0);
      bGrp.add(body);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(spec.w * 0.90, spec.h * 0.88), tokyoWarmGlass);
      gl.position.set(0, spec.h * 0.5, spec.d * 0.5 + 0.04);
      bGrp.add(gl);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.35, 0.35, spec.d + 0.35), jpTrimMat);
      crown.position.set(0, spec.h + 0.17, 0);
      bGrp.add(crown);
    }
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.32, 0.85, spec.d * 0.32), tRoofMat);
    hvac.position.set(spec.w * 0.12, spec.h + 0.42, 0);
    bGrp.add(hvac);
    group.add(bGrp);
  });

  // === SHIBA PARK & TOKYO TOWER YAKLAŞIM BULVARI + ÇEVRE BULVARI + TAŞ DÖŞELİ GİRİŞ MEYDANI ===
  // Ön Minato-ku T-kavşağından Torii geçidine, oradan da Shiba-Koen Dori kavşağına ve
  // Tokyo Kulesi taş döşeli giriş meydanına & basamaklarına kesintisiz bağlanan gerçekçi yol ağı!
  const shibaGrassMat = createPhysicalMat('#427848', 0.90, 0.0);
  const shibaHedgeMat = createPhysicalMat('#2F6138', 0.90, 0.0);
  const shibaPlazaMat = createPhysicalMat('#D8D1C4', 0.84, 0.02);
  const shibaCurbMat = createPhysicalMat('#B4AEA4', 0.86, 0.02);
  const shibaApproachRoadTex = createAsphaltRoadTexture().clone();
  shibaApproachRoadTex.needsUpdate = true;
  shibaApproachRoadTex.wrapS = THREE.RepeatWrapping;
  shibaApproachRoadTex.wrapT = THREE.RepeatWrapping;
  shibaApproachRoadTex.repeat.set(11, 1);

  // Kuzey-Güney Tokyo Kulesi yaklaşım bulvarı (T-kavşaktan z = -19.2 -> Shiba-Koen Dori z = -64.5'e tam bağlanır!)
  const towerAve = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 4.8),
    createPhysicalMat('#FFFFFF', 0.90, 0.0, { map: shibaApproachRoadTex })
  );
  towerAve.rotation.x = -Math.PI / 2;
  towerAve.rotation.z = Math.PI / 2;
  towerAve.position.set(-0.6, STREET_Y + 0.024, -41.8);
  group.add(towerAve);

  // Shiba-Koen Dori Doğu-Batı çevre bulvarı (z = -64.5 — towerAve boş çimene değil gerçek bulvar kavşağına çıkar!)
  const shibaCrossRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(88, 5.4),
    createPhysicalMat('#FFFFFF', 0.90, 0.0, { map: jpRoadTex })
  );
  shibaCrossRoad.rotation.x = -Math.PI / 2;
  shibaCrossRoad.position.set(0, STREET_Y + 0.022, -64.5);
  group.add(shibaCrossRoad);
  const shibaCrossPad = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.2), jpJunctionMat);
  shibaCrossPad.rotation.x = -Math.PI / 2;
  shibaCrossPad.position.set(-0.6, STREET_Y + 0.028, -64.5);
  group.add(shibaCrossPad);
  // Shiba-Koen Dori -> Tokyo Kulesi Meydanı yaya geçidi (z = -64.5)
  for (let xi = 0; xi < 5; xi++) {
    const pz = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 2.6), zebraMat);
    pz.rotation.x = -Math.PI / 2;
    pz.position.set(-2.36 + xi * 0.88, STREET_Y + 0.032, -64.5);
    group.add(pz);
  }

  // İki yan taş yürüyüş kaldırımları + Shiba Park yeşil bahçe bantları (z = -19.6..-61.8 kavşağa temiz bağlanır!)
  [-3.8, 2.6].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 42.2), jpSidewalkMat);
    sw.position.set(sx, STREET_Y + 0.07, -40.7);
    group.add(sw);
  });
  [-5.4, 4.2].forEach((gx) => {
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.10, 40.8), shibaGrassMat);
    lawn.position.set(gx, STREET_Y + 0.05, -40.7);
    group.add(lawn);
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.50, 38.0), shibaHedgeMat);
    hedge.position.set(gx + (gx < 0 ? 0.55 : -0.55), STREET_Y + 0.32, -40.7);
    group.add(hedge);
  });

  // Shiba Park yemyeşil park zemini (yolu ASLA kesmez — z = -67.2..-88m aralığında ve meydan kotunun altında!)
  const shibaParkBase = new THREE.Mesh(new THREE.BoxGeometry(72, 0.06, 22), shibaGrassMat);
  shibaParkBase.position.set(0, STREET_Y - 0.015, -78.2);
  group.add(shibaParkBase);

  // TOKYO KULESİ TAŞ DÖŞELİ GİRİŞ MEYDANI, GENİŞ GEZİNTİ YOLU & BASAMAKLI GİRİŞ AVLUSU!
  const towerPromenade = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.08, 7.6), shibaPlazaMat);
  towerPromenade.position.set(-0.7, STREET_Y + 0.04, -69.2);
  group.add(towerPromenade);

  const towerPlazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.1, 0.10, 28), shibaPlazaMat);
  towerPlazaDisc.position.set(-1.0, STREET_Y + 0.05, -74.0);
  group.add(towerPlazaDisc);

  const towerPlazaCurb = new THREE.Mesh(new THREE.TorusGeometry(8.95, 0.12, 8, 32), shibaCurbMat);
  towerPlazaCurb.rotation.x = Math.PI / 2;
  towerPlazaCurb.position.set(-1.0, STREET_Y + 0.09, -74.0);
  group.add(towerPlazaCurb);

  // Tokyo Kulesi giriş terası basamakları & küçük kırmızı FootTown giriş pavilyonu (kule ayakları altında gerçek mekan!)
  const towerSteps = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 3.8), shibaCurbMat);
  towerSteps.position.set(-1.0, STREET_Y + 0.16, -74.0);
  group.add(towerSteps);

  // Bulvar boyunca Japon park fenerleri, sedir & sakura ağaçları (kavşak ve taş meydanı %100 açık bırakır!)
  [-25.5, -34.5, -44.5, -55.0].forEach((tz, ti) => {
    [-4.3, 3.1].forEach((tx, sideI) => {
      const isSakura = (ti + sideI) % 2 === 0;
      const tr = buildRealisticTree({
        trunkHex: '#4A362A',
        leafCols: isSakura ? ['#F2B0C4', '#FADAE6', '#E895B0'] : ['#2D5E3C', '#3B7048', '#4E8558'],
        scale: 1.15 + (ti % 2) * 0.18,
        trunkH: 2.4,
        distant: ti >= 2
      });
      tr.position.set(tx, STREET_Y + 0.12, tz);
      group.add(tr);
    });
    [-3.15, 1.95].forEach((lx) => {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 3.8, 7), extRailMat);
      lp.position.set(lx, STREET_Y + 1.95, tz - 3.5);
      if (ti >= 2) lp.userData.perfTier = 1;
      group.add(lp);
      const lb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), jpLampGlow);
      lb.position.set(lx, STREET_Y + 3.90, tz - 3.5);
      if (ti >= 2) lb.userData.perfTier = 1;
      group.add(lb);
    });
  });

  // Tokyo Kulesi taş meydanını çevreleyen yemyeşil Shiba Park koruluğu (meydan dış çeperinde -> 0 çakışma!)
  [
    [-16.5, -70, 1.55], [-11.4, -71.5, 1.62], [9.6, -71.5, 1.60], [15.5, -70.0, 1.52],
    [-11.8, -80.5, 1.75], [-4.5, -84.2, 1.70], [3.5, -84.2, 1.70], [10.4, -80.5, 1.72]
  ].forEach(([tx, tz, sc], idx) => {
    const pkTree = buildRealisticTree({
      trunkHex: '#463226',
      leafCols: idx % 3 === 0 ? ['#F0ACC0', '#F8D4E2', '#E58FA8'] : ['#2B5B3A', '#396E47', '#4B8255'],
      scale: sc,
      trunkH: 2.5,
      distant: true
    });
    pkTree.position.set(tx, STREET_Y + 0.04, tz);
    if (idx >= 4) pkTree.userData.perfTier = 1;
    group.add(pkTree);
  });

  // Kule yaklaşımında geleneksel Japon Kırmızı Torii / Park Geçidi (x = -0.6, z = -31.5 — derinlik ve gerçek Tokyo kimliği!)
  const toriiMat = createPhysicalMat('#C8372D', 0.56, 0.08);
  const toriiTopMat = createPhysicalMat('#23262E', 0.65, 0.12);
  const toriiGrp = new THREE.Group();
  toriiGrp.position.set(-0.6, STREET_Y + 0.10, -31.5);
  [-2.65, 2.65].forEach((tx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.2, 10), toriiMat);
    col.position.set(tx, 2.6, 0);
    toriiGrp.add(col);
    const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.65, 10), extRailMat);
    stoneBase.position.set(tx, 0.32, 0);
    toriiGrp.add(stoneBase);
  });
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.28, 0.22), toriiMat);
  nuki.position.set(0, 4.35, 0);
  toriiGrp.add(nuki);
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.34, 0.42), toriiMat);
  kasagi.position.set(0, 5.15, 0);
  toriiGrp.add(kasagi);
  const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(7.45, 0.14, 0.48), toriiTopMat);
  kasagiCap.position.set(0, 5.38, 0);
  toriiGrp.add(kasagiCap);
  group.add(toriiGrp);

  // KATMAN 3 (KESİNTİSİZ UZAK PLAN ROPPONGİ / AZABU / MİNATO GÖKDELEN KUŞAĞI, z = -56..-124m — 0 gri boşluk!)
  const tokyoFarGlassTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#729EC8');
    g.addColorStop(0.55, '#89B0D2');
    g.addColorStop(1, '#B4CCE0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(38, 66, 98, 0.28)';
    for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 4);
    ctx.fillStyle = 'rgba(240, 248, 255, 0.26)';
    for (let x = 0; x < w; x += 24) ctx.fillRect(x, 0, 3, h);
  });
  const tokyoFarSlateTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9CB2C6');
    g.addColorStop(1, '#C5D4E2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(54, 76, 102, 0.24)';
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 5; c++) ctx.fillRect(10 + c * 48, 10 + r * 30, 36, 15);
    }
  });
  const tokyoFarWarmTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#C8C2B8');
    g.addColorStop(1, '#D8D4CC');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(66, 84, 104, 0.26)';
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 4; c++) ctx.fillRect(14 + c * 58, 12 + r * 32, 42, 16);
    }
  });
  const tFarGlassMat = createPhysicalMat('#FFFFFF', 0.28, 0.30, { map: tokyoFarGlassTex });
  const tFarSlateMat = createPhysicalMat('#FFFFFF', 0.62, 0.10, { map: tokyoFarSlateTex });
  const tFarWarmMat = createPhysicalMat('#FFFFFF', 0.72, 0.06, { map: tokyoFarWarmTex });

  // Orta-arka & Tokyo Kulesi'nin TAM ARKASINDAN geçen kesintisiz Roppongi/Minato gökdelen silüeti!
  [
    // Orta-uzak kuşak (z = -56..-68m)
    [-28.0, -58.0, 10.2, 29.0, 8.6, tFarGlassMat],
    [-16.2, -62.0, 9.4,  34.0, 8.2, tFarSlateMat],
    [-8.2,  -66.0, 7.8,  26.0, 7.4, tFarGlassMat],
    [8.4,   -60.0, 9.2,  36.5, 8.2, tFarGlassMat],
    [19.5,  -58.0, 9.8,  30.5, 8.4, tFarWarmMat],
    [31.5,  -62.0, 10.5, 27.5, 8.8, tFarGlassMat],
    // Tokyo Kulesi'nin (z = -74m) ARKA PLANINI & KEMER ALTINI tamamen dolduran Azabu/Roppongi silüeti (z = -88..-118m)!
    [-34.0, -90.0, 13.0, 34.0, 9.5, tFarSlateMat],
    [-21.5, -92.0, 12.2, 40.0, 9.4, tFarGlassMat],
    [-11.2, -94.0, 10.8, 36.0, 9.2, tFarWarmMat],
    [-3.6,  -98.0, 9.8,  24.0, 8.8, tFarSlateMat],  // Kule sol kemer boşluğunu doldurur!
    [1.8,   -102.0, 10.4, 22.0, 8.8, tFarGlassMat], // Kule tam orta kemer altını doldurur!
    [9.2,   -92.0, 11.4, 35.0, 9.2, tFarWarmMat],
    [20.2,  -88.0, 11.8, 42.0, 9.6, tFarGlassMat],
    [33.0,  -92.0, 12.6, 33.0, 9.5, tFarSlateMat],
    // En uzak Tokyo Bay / Toranomon ufuk kuşağı (z = -114..-124m — binalar arası dar dikey boşlukları tamamen kapatır!)
    [-15.5, -116.0, 14.0, 44.0, 10.0, tFarGlassMat],
    [-1.2,  -120.0, 15.0, 30.0, 10.0, tFarSlateMat],
    [13.5,  -116.0, 14.2, 46.0, 10.0, tFarGlassMat]
  ].forEach(([bx, bz, bw, bh, bd, bm]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [bm, bm, tRoofMat, tRoofMat, bm, bm]);
    b.position.set(bx, STREET_Y + bh * 0.5, bz);
    group.add(b);
  });

  // KATMAN 4 (SİMGESEL UZAK ANIT, z = -74m): 2 InstancedMesh ile 8 draw-call'a indirgenmiş gerçekçi TOKYO TOWER!
  const tokyoTower = buildRealisticTokyoTower({ redHex: '#DE5644', whiteHex: '#EEF2F6' });
  tokyoTower.position.set(-1.0, STREET_Y, -74.0);
  tokyoTower.scale.setScalar(2.18);
  group.add(tokyoTower);

  // Tüm dış Tokyo şehir manzarasını tek occlusion grubunda topla ve ~500 statik opak parçayı
  // (24 ağaç, 8 orta plan bina, 17 gökdelen, Torii, Shiba Park, lambalar, tezgahlar) kayıpsız birleştir!
  // 0 poligon/model/doku değişikliği — pencereden dışarı bakarken draw call'ları ~10x azaltır!
  const tokyoExteriorGroup = new THREE.Group();
  tokyoExteriorGroup.name = 'tokyo_exterior';
  for (let i = group.children.length - 1; i >= 0; i--) {
    const child = group.children[i];
    if (child !== skyDome && child !== tokyoHazeRing) {
      tokyoExteriorGroup.add(child);
    }
  }
  batchStaticMeshes(tokyoExteriorGroup);
  group.add(tokyoExteriorGroup);

  // Zemin, Tatami stil halı & Tavan
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, 0.10, ROOM_D + 0.28), floorMat);
  floor.position.set(0, -0.05, zCenter);
  group.add(floor);

  const rugBorder = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.014, 2.54), sageBorderMat);
  rugBorder.position.set(0.05, 0.007, 0.05);
  group.add(rugBorder);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.54, 0.018, 2.34),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: tatamiTex })
  );
  rug.position.set(0.05, 0.009, 0.05);
  group.add(rug);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.12, ROOM_D + 0.30), ceilingMat);
  ceiling.position.set(0, ROOM_H + 0.06, zCenter);
  group.add(ceiling);

  // Tavan sıcak ahşap kiriş & yuvarlak kâğıt avize
  const ceilLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 16, 12),
    createPhysicalMat('#FFF4DE', 0.72, 0.0, { emissive: new THREE.Color('#FFDCA0'), emissiveIntensity: 0.7 })
  );
  ceilLamp.scale.set(1.2, 0.72, 1.2);
  ceilLamp.position.set(0, ROOM_H - 0.28, 0.0);
  group.add(ceilLamp);
  const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), darkMetal);
  lampCord.position.set(0, ROOM_H - 0.11, 0.0);
  group.add(lampCord);

  // --- 4 KALICI KAPALI DUVAR ---
  // Kuzey Duvarı (Z = -2.10) — Sakura bahçesine bakan geniş ahşap pencere!
  const northWall = buildWindowWallZ({
    zWall: zMin,
    roomW: ROOM_W,
    roomH: ROOM_H,
    xMin: -halfW,
    xMax: halfW,
    winX: -0.35,
    winW: 1.95,
    winH: 1.36,
    winY: 1.46,
    wallMat,
    trimMat: darkTimberMat,
    glassMat,
    curtainMat,
    brassMat,
    sideSign: -1
  });

  // Kuzey duvarı sağında çerçeveli Hiragana (あいうえお) duvar posteri!
  const hiraganaTex = makeCanvasTex(256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#FBF6EC';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#B83C38';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#FFF9EE';
    ctx.font = 'bold 20px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ひらがな · HIRAGANA', w / 2, 24);
    const rows = [
      ['あ a', 'い i', 'う u', 'え e', 'お o'],
      ['か ka', 'き ki', 'く ku', 'け ke', 'こ ko'],
      ['さ sa', 'し shi', 'す su', 'せ se', 'そ so'],
      ['た ta', 'ち chi', 'つ tsu', 'て te', 'と to'],
      ['な na', 'に ni', 'ぬ nu', 'ね ne', 'の no']
    ];
    rows.forEach((row, r) => {
      row.forEach((cell, c) => {
        const cx = 28 + c * 50;
        const cy = 86 + r * 52;
        ctx.fillStyle = '#252B34';
        ctx.font = 'bold 24px "Yu Gothic", "Meiryo", sans-serif';
        ctx.fillText(cell.split(' ')[0], cx, cy);
        ctx.fillStyle = '#8B6244';
        ctx.font = '600 12px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(cell.split(' ')[1], cx, cy + 20);
      });
    });
  });
  const hiraFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.00, 0.03), darkTimberMat);
  hiraFrame.position.set(1.52, 1.54, zMin + 0.02);
  northWall.add(hiraFrame);
  const hiraFace = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.92), createPhysicalMat('#FFFFFF', 0.80, 0.0, { map: hiraganaTex }));
  hiraFace.position.set(1.52, 1.54, zMin + 0.038);
  northWall.add(hiraFace);
  group.add(northWall);

  // Doğu Duvarı (X = +2.50) — Sedir ahşap çıtalı vurgu duvarı, Japonca ders kitapları rafı & Fuji tablosu!
  const eastWall = new THREE.Group();
  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D + 0.28), wallMat);
  eSlab.position.set(halfW + 0.07, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);
  for (let i = -7; i <= 7; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.026, ROOM_H - 0.16, 0.055), cedarMat);
    slat.position.set(halfW - 0.015, ROOM_H / 2, zCenter + i * 0.16);
    eastWall.add(slat);
  }

  // Fuji Dağı & Kırmızı Güneş minimalist Japon tablosu
  const fujiTex = makeCanvasTex(320, 220, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#F5DEC0');
    g.addColorStop(0.65, '#F0C7A8');
    g.addColorStop(1, '#4C6478');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#C9443B';
    ctx.beginPath(); ctx.arc(w * 0.72, h * 0.32, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2B3E52';
    ctx.beginPath(); ctx.moveTo(20, h * 0.78); ctx.lineTo(w * 0.44, h * 0.28); ctx.lineTo(w * 0.56, h * 0.28); ctx.lineTo(w - 20, h * 0.78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FAF6EE';
    ctx.beginPath(); ctx.moveTo(w * 0.44, h * 0.28); ctx.lineTo(w * 0.56, h * 0.28); ctx.lineTo(w * 0.62, h * 0.45); ctx.lineTo(w * 0.50, h * 0.41); ctx.lineTo(w * 0.38, h * 0.46); ctx.closePath(); ctx.fill();
  });
  const fujiFrame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.56, 0.80), darkTimberMat);
  fujiFrame.position.set(halfW - 0.03, 1.88, -0.05);
  eastWall.add(fujiFrame);
  const fujiArt = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.48), createPhysicalMat('#FFFFFF', 0.75, 0.0, { map: fujiTex }));
  fujiArt.rotation.y = -Math.PI / 2;
  fujiArt.position.set(halfW - 0.052, 1.88, -0.05);
  eastWall.add(fujiArt);

  // Doğu duvarı yüzen rafı (Japonca ders kitapları: GENKI, KANJI, MINNA NO NIHONGO)
  const jpShelf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.32), darkTimberMat);
  jpShelf.position.set(halfW - 0.14, 1.34, -0.05);
  eastWall.add(jpShelf);
  [
    ['GENKI I', '#C8503C'],
    ['GENKI II', '#32688C'],
    ['KANJI', '#386E56'],
    ['NIHONGO', '#8A4B6A'],
    ['JLPT N5', '#B88430'],
    ['GRAMMAR', '#445066']
  ].forEach(([title, col], idx) => {
    const spTex = createBookSpineTexture(title, col, '#FFF5E2');
    const cMat = createPhysicalMat(col, 0.72);
    const sMat = createPhysicalMat('#FFFFFF', 0.68, 0.0, { map: spTex });
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25 + (idx % 2) * 0.03, 0.058), [cMat, sMat, cMat, cMat, cMat, cMat]);
    bk.position.set(halfW - 0.14, 1.485 + (idx % 2) * 0.015, -0.52 + idx * 0.095);
    eastWall.add(bk);
  });

  // Rafın sağ ucunda minyatür Japon bonsai ağacı!
  const bPot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.18), darkMetal);
  bPot.position.set(halfW - 0.14, 1.39, 0.36);
  eastWall.add(bPot);
  const bTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.14, 6), createPhysicalMat('#523A2E', 0.88));
  bTrunk.rotation.z = 0.25;
  bTrunk.position.set(halfW - 0.15, 1.47, 0.36);
  eastWall.add(bTrunk);
  const bLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), createPhysicalMat('#3E6F49', 0.80));
  bLeaf.scale.set(1.2, 0.65, 1.3);
  bLeaf.position.set(halfW - 0.16, 1.56, 0.36);
  eastWall.add(bLeaf);
  group.add(eastWall);

  // Batı Duvarı (X = -2.50) — Kendi özel ev odası olduğunu gösteren şık Japandi alçak yatak & komodin!
  const westWall = new THREE.Group();
  const wSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D + 0.28), wallMat);
  wSlab.position.set(-halfW - 0.07, ROOM_H / 2, zCenter);
  westWall.add(wSlab);

  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 1.96), ashWoodMat);
  bedFrame.position.set(-halfW + 0.62, 0.14, 0.45);
  westWall.add(bedFrame);
  const bedMatt = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 1.88), createPhysicalMat('#F7F2E8', 0.90));
  bedMatt.position.set(-halfW + 0.62, 0.32, 0.45);
  westWall.add(bedMatt);
  const bedDuvet = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 1.32), createPhysicalMat('#FFFFFF', 0.90, 0.0, { map: bedTex }));
  bedDuvet.position.set(-halfW + 0.62, 0.36, 0.72);
  westWall.add(bedDuvet);
  const bedPillow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.36), createPhysicalMat('#FAF6EE', 0.92));
  bedPillow.position.set(-halfW + 0.62, 0.44, -0.26);
  westWall.add(bedPillow);
  const bedHead = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.86, 0.07), darkTimberMat);
  bedHead.position.set(-halfW + 0.62, 0.46, -0.54);
  westWall.add(bedHead);

  // Sıcak kâğıt Akari yer lambası (köşede)
  const akariShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.62, 16),
    createPhysicalMat('#FFF0CE', 0.82, 0.0, { emissive: new THREE.Color('#FFBA5E'), emissiveIntensity: 0.75 })
  );
  akariShade.position.set(-halfW + 0.34, 0.46, -1.55);
  westWall.add(akariShade);
  const akariLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.16, 12), darkMetal);
  akariLegs.position.set(-halfW + 0.34, 0.08, -1.55);
  westWall.add(akariLegs);
  group.add(westWall);

  // Güney Duvarı (Z = +2.50) — Oda kapısı & gardırop
  const southWall = new THREE.Group();
  const sSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  sSlab.position.set(0, ROOM_H / 2, zMax + 0.07);
  southWall.add(sSlab);
  const roomDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.08, 0.055), darkTimberMat);
  roomDoor.position.set(1.28, 1.04, zMax - 0.02);
  southWall.add(roomDoor);
  const dKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  dKnob.position.set(0.94, 0.98, zMax - 0.06);
  southWall.add(dKnob);
  group.add(southWall);

  // --- ÇALIŞMA MASASI (Doğu-Merkezde, Z boyunca uzanır -> Hem karakterin yüzü hem laptop ekranı 3/4 açıdan CAM GİBİ net!) ---
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.055, 1.82), ashWoodMat);
  desk.position.set(0.50, 0.76, -0.04); // Üst yüzey y = 0.788, sol kenar x = +0.10
  group.add(desk);
  [[0.16, -0.84], [0.84, -0.84], [0.16, 0.76], [0.84, 0.76]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.74, 8), darkTimberMat);
    leg.position.set(lx, 0.37, lz);
    group.add(leg);
  });

  // Ergonomik ahşap çalışma sandalyesi (gerçek oturma yüksekliği 0.447m -> kalça mindere tam oturur, ayaklar zemine düz basar!)
  const chairGrp = new THREE.Group();
  chairGrp.position.set(-0.32, 0, 0.06);
  chairGrp.rotation.y = Math.PI / 2 - 0.10;
  const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 0.46), ashWoodMat);
  cSeat.position.set(0, 0.395, 0);
  chairGrp.add(cSeat);
  const cCush = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.030, 0.42), sageBorderMat);
  cCush.position.set(0, 0.432, 0); // Üst yüzey y = 0.447
  chairGrp.add(cCush);
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.05), ashWoodMat);
  cBack.position.set(0, 0.67, -0.21);
  chairGrp.add(cBack);
  [[-0.20, -0.18], [0.20, -0.18], [-0.20, 0.18], [0.20, 0.18]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.39, 8), darkTimberMat);
    leg.position.set(x, 0.195, z);
    chairGrp.add(leg);
  });
  group.add(chairGrp);

  // === GERÇEKÇİ AÇIK ÇİFT SAYFALI JAPONCA ÇALIŞMA DEFTERİ (Hem öğrenciye hem kameraya DÜZ okunur!) ===
  const jpNoteTexL = makeCanvasTex(256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#FDF9F0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(210, 90, 82, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(32, h); ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 140, 175, 0.24)';
    ctx.lineWidth = 1;
    for (let y = 34; y < h; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.fillStyle = '#9E3832';
    ctx.font = 'bold 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('日本語ノート · Ders 1', 42, 24);

    ctx.fillStyle = '#222E3E';
    ctx.font = 'bold 22px "Yu Gothic", "Meiryo", Arial, sans-serif';
    ctx.fillText('あ  い  う  え  お', 42, 60);
    ctx.fillText('か  き  く  け  こ', 42, 92);

    ctx.fillStyle = '#2B5B82';
    ctx.font = 'bold 28px "Yu Gothic", Arial, sans-serif';
    ctx.fillText('脳', 46, 152);
    ctx.fillText('学', 46, 206);
    ctx.fillText('語', 46, 260);

    ctx.fillStyle = '#333C48';
    ctx.font = '600 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('nou  → Beyin', 86, 146);
    ctx.fillText('gaku → Öğrenmek', 86, 200);
    ctx.fillText('go   → Dil / Kelime', 86, 254);

    // Sarı fosforlu kalem vurgusu
    ctx.fillStyle = 'rgba(255, 224, 110, 0.45)';
    ctx.fillRect(42, 290, 188, 22);
    ctx.fillStyle = '#222E3E';
    ctx.font = 'bold 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('★ Her gün 15 dk sesli tekrar', 48, 306);
  });

  const jpNoteTexR = makeCanvasTex(256, 340, (ctx, w, h) => {
    ctx.fillStyle = '#FDF9F0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(110, 140, 175, 0.24)';
    ctx.lineWidth = 1;
    for (let y = 34; y < h; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.fillStyle = '#2D6A56';
    ctx.font = 'bold 15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('Yuki Sensei · Konuşma', 20, 24);

    ctx.fillStyle = '#1E2836';
    ctx.font = 'bold 18px "Yu Gothic", Arial, sans-serif';
    ctx.fillText('おはようございます！', 18, 64);
    ctx.fillStyle = '#6B5440';
    ctx.font = 'italic 13px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('Ohayou gozaimasu · Günaydın', 18, 86);

    ctx.fillStyle = '#1E2836';
    ctx.font = 'bold 18px "Yu Gothic", Arial, sans-serif';
    ctx.fillText('ありがとうございます', 18, 134);
    ctx.fillStyle = '#6B5440';
    ctx.font = 'italic 13px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('Arigatou gozaimasu · Teşekkürler', 18, 156);

    ctx.fillStyle = '#1E2836';
    ctx.font = 'bold 18px "Yu Gothic", Arial, sans-serif';
    ctx.fillText('日本語は楽しいです', 18, 206);
    ctx.fillStyle = '#6B5440';
    ctx.font = 'italic 13px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('Japonca çok keyifli!', 18, 228);

    ctx.strokeStyle = '#C84B3E';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 256, 214, 54);
    ctx.fillStyle = '#C84B3E';
    ctx.font = 'bold 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('Ödev: 5 yeni cümle kur', 30, 288);
  });

  const jpNotebookGrp = new THREE.Group();
  jpNotebookGrp.position.set(0.32, 0.794, 0.36);
  // Hem bize (+Z) hem öğrenciye (-X) düz okunacak doğal 3/4 açı!
  jpNotebookGrp.rotation.y = -0.58;
  const jpCover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.28), createPhysicalMat('#354E46', 0.72));
  jpNotebookGrp.add(jpCover);
  const jpPageL = new THREE.Mesh(
    new THREE.BoxGeometry(0.195, 0.014, 0.265),
    createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: jpNoteTexL })
  );
  jpPageL.position.set(-0.10, 0.010, 0);
  jpPageL.rotation.z = 0.03;
  jpNotebookGrp.add(jpPageL);
  const jpPageR = new THREE.Mesh(
    new THREE.BoxGeometry(0.195, 0.014, 0.265),
    createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: jpNoteTexR })
  );
  jpPageR.position.set(0.10, 0.010, 0);
  jpPageR.rotation.z = -0.03;
  jpNotebookGrp.add(jpPageR);
  // Spiral defter halkaları + yanında dolma kalem
  for (let ri = -4; ri <= 4; ri++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0022, 6, 10), darkMetal);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, 0.017, ri * 0.028);
    jpNotebookGrp.add(ring);
  }
  const deskPen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.16, 8), createPhysicalMat('#263B54', 0.35, 0.4));
  deskPen.rotation.x = Math.PI / 2;
  deskPen.rotation.z = 0.22;
  deskPen.position.set(0.24, 0.010, 0.02);
  jpNotebookGrp.add(deskPen);
  group.add(jpNotebookGrp);

  const matchaCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.072, 12), createPhysicalMat('#3E5448', 0.45));
  matchaCup.position.set(0.64, 0.824, 0.56);
  group.add(matchaCup);
  const matchaTop = new THREE.Mesh(new THREE.CircleGeometry(0.031, 10), createPhysicalMat('#769E54', 0.35));
  matchaTop.rotation.x = -Math.PI / 2;
  matchaTop.position.set(0.64, 0.858, 0.56);
  group.add(matchaTop);

  // === EKLEMLERİ TAM BİRLEŞİK, LAPTOPTAN %100 UZAK JAPANDİ MASA LAMBASI (Masa uzak kuzey köşesinde!) ===
  const jlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.084, 0.024, 18), darkTimberMat);
  jlBase.position.set(0.72, 0.800, -0.78);
  group.add(jlBase);

  const jl0 = new THREE.Vector3(0.72, 0.812, -0.78);
  const jl1 = new THREE.Vector3(0.76, 1.12, -0.82);
  const jl2 = new THREE.Vector3(0.62, 1.30, -0.70);
  const jl3 = new THREE.Vector3(0.58, 1.25, -0.66);

  [jl0, jl1, jl2].forEach((pt, idx) => {
    const jnt = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.018 : 0.015, 10, 8), brassMat);
    jnt.position.copy(pt);
    group.add(jnt);
  });
  addConnectedStrut(group, jl0, jl1, 0.0095, brassMat);
  addConnectedStrut(group, jl1, jl2, 0.0095, brassMat);
  addConnectedStrut(group, jl2, jl3, 0.011, brassMat);

  const jlCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.042, 14), brassMat);
  jlCap.position.copy(jl3);
  jlCap.rotation.set(0.32, 0, -0.42);
  group.add(jlCap);

  const jlShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.115, 18, 1, true),
    createPhysicalMat('#F7E2B8', 0.65, 0.0, {
      emissive: new THREE.Color('#FFBA55'),
      emissiveIntensity: 0.72,
      side: THREE.DoubleSide
    })
  );
  jlShade.position.set(jl3.x - 0.032, jl3.y - 0.048, jl3.z + 0.028);
  jlShade.rotation.set(0.32, 0, -0.42);
  group.add(jlShade);

  const jlBulb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFF2C8' }));
  jlBulb.position.set(jl3.x - 0.034, jl3.y - 0.062, jl3.z + 0.030);
  group.add(jlBulb);

  // === CANLI JAPON EĞİTMEN VİDEO GÖRÜŞMESİ LAPTOPU (Yuki Sensei · ゆき先生!) ===
  // Sabit arka plan (stüdyo duvarı, yazı tahtası, LIVE rozeti, PiP kutusu) tek sefer
  // offscreen canvas'a çizilir; her güncellemede yalnızca 1 hızlı blit + Yuki Sensei & altyazı çizilir!
  const liveStaticBg = document.createElement('canvas');
  liveStaticBg.width = 512;
  liveStaticBg.height = 320;
  {
    const sctx = liveStaticBg.getContext('2d');
    const w = 512;
    const h = 320;

    const bgGrad = sctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#2B3544');
    bgGrad.addColorStop(1, '#1E2530');
    sctx.fillStyle = bgGrad;
    sctx.fillRect(0, 0, w, h);

    sctx.fillStyle = '#214539';
    sctx.fillRect(28, 36, 456, 178);
    sctx.strokeStyle = '#A67C52';
    sctx.lineWidth = 6;
    sctx.strokeRect(28, 36, 456, 178);

    sctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    sctx.font = 'bold 20px "Yu Gothic", Arial, sans-serif';
    sctx.textAlign = 'left';
    sctx.fillText('日本語レッスン', 46, 74);
    sctx.fillStyle = '#FFE08A';
    sctx.font = 'bold 17px "Yu Gothic", Arial, sans-serif';
    sctx.fillText('あ · い · う · え · お', 46, 108);
    sctx.fillStyle = '#A6E0FF';
    sctx.fillText('こんにちは · ありがとう', 46, 140);

    // Üst CANLI (LIVE) etiket çubuğu & Japonca eğitmen ismi
    sctx.fillStyle = 'rgba(15, 20, 30, 0.78)';
    sctx.fillRect(14, 10, 218, 28);
    sctx.fillStyle = '#FF4A5A';
    sctx.beginPath(); sctx.arc(28, 24, 5.5, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = '#FFFFFF';
    sctx.font = 'bold 13px "Plus Jakarta Sans", Arial, sans-serif';
    sctx.fillText('LIVE · Yuki Sensei (ゆき先生)', 40, 28);

    // Sağ üstte öğrenci mini kamera (PiP) kutusu
    sctx.fillStyle = '#1B2230';
    sctx.fillRect(410, 12, 88, 56);
    sctx.strokeStyle = '#E9B95F';
    sctx.lineWidth = 2;
    sctx.strokeRect(410, 12, 88, 56);
    sctx.fillStyle = '#E6BFA6';
    sctx.beginPath(); sctx.arc(454, 34, 11, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = '#D46E5A';
    sctx.beginPath(); sctx.ellipse(454, 59, 18, 13, 0, Math.PI, 0); sctx.fill();
    sctx.fillStyle = '#A8D8FF';
    sctx.font = '600 9px Arial, sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText('YOU · MIC ON', 454, 65);
  }

  const liveCanvas = document.createElement('canvas');
  liveCanvas.width = 512;
  liveCanvas.height = 320;
  const liveCtx = liveCanvas.getContext('2d');
  const liveTex = new THREE.CanvasTexture(liveCanvas);
  liveTex.colorSpace = THREE.SRGBColorSpace;
  liveTex.anisotropy = 4;

  const JP_PHRASES = [
    { jp: 'おはようございます！', rom: 'Ohayou gozaimasu!', tr: 'Günaydın! Birlikte söyleyelim.' },
    { jp: '日本語は楽しいです', rom: 'Nihongo wa tanoshii desu', tr: 'Japonca öğrenmek çok keyifli!' },
    { jp: 'ゆっくり繰り返してね', rom: 'Yukkuri kurikaeshite ne', tr: 'Yavaşça yüksek sesle tekrarla.' },
    { jp: 'とても上手ですね！', rom: 'Totemo jouzu desu ne!', tr: 'Harika telaffuz, çok iyisin!' }
  ];

  let lastVideoDraw = -1;
  function drawJapaneseTutorCall(t) {
    const ctx = liveCtx;
    const w = 512;
    const h = 320;

    // 1. Önbelleğe alınmış sabit arka planı tek adımda aktar
    ctx.drawImage(liveStaticBg, 0, 0);

    // 2. CANLI JAPON EĞİTMEN (Yuki Sensei — canlı kafa salınımı, göz kırpma & konuşan ağız!)
    const cx = 305 + Math.sin(t * 1.4) * 4;
    const cy = 148 + Math.sin(t * 2.6) * 2.5;
    const talking = Math.max(0, Math.sin(t * 8.5) * 0.6 + Math.cos(t * 13.2) * 0.4);
    const blinking = (t % 3.8) > 3.66;

    // Omuzlar & zarif krem-bordo kimono/hırka yakası
    ctx.fillStyle = '#A8424A';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 78, 72, 46, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#F7EFE4';
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 44);
    ctx.lineTo(cx, cy + 72);
    ctx.lineTo(cx + 22, cy + 44);
    ctx.closePath();
    ctx.fill();

    // Siyah bob kesim Japon saç arkası
    ctx.fillStyle = '#1B1A22';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, 52, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boyun & yüz
    ctx.fillStyle = '#F2CDB4';
    ctx.fillRect(cx - 12, cy + 28, 24, 22);
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, 38, 44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kâkül (bangs) & yan tutamlar
    ctx.fillStyle = '#1B1A22';
    ctx.beginPath();
    ctx.arc(cx, cy - 14, 41, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    ctx.fillRect(cx - 42, cy - 12, 10, 44);
    ctx.fillRect(cx + 32, cy - 12, 10, 44);

    // Gözler (kırpıyor!) & güler yüzlü yanaklar
    ctx.fillStyle = '#1A171C';
    if (blinking) {
      ctx.strokeStyle = '#1A171C';
      ctx.lineWidth = 2.6;
      [-14, 14].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(cx + ox, cy - 4, 6, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      });
    } else {
      [-14, 14].forEach((ox) => {
        ctx.beginPath(); ctx.arc(cx + ox, cy - 5, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(cx + ox + 1.5, cy - 6.5, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1A171C';
      });
    }
    ctx.fillStyle = 'rgba(232, 128, 128, 0.38)';
    ctx.beginPath(); ctx.ellipse(cx - 22, cy + 7, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 22, cy + 7, 7, 4, 0, 0, Math.PI * 2); ctx.fill();

    // Canlı konuşan ağız animasyonu!
    ctx.fillStyle = '#B84A52';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 18, 8.5, 2.5 + talking * 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Alt canlı konuşma altyazı bandı (Japonca + Okunuş + Türkçe) + canlı mikrofon dalgası!
    const phrase = JP_PHRASES[Math.floor(t / 3.6) % JP_PHRASES.length];
    ctx.fillStyle = 'rgba(12, 16, 24, 0.90)';
    ctx.fillRect(0, 218, w, 102);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE38E';
    ctx.font = 'bold 26px "Yu Gothic", "Meiryo", Arial, sans-serif';
    ctx.fillText(phrase.jp, 22, 254);

    ctx.fillStyle = '#9BD4FF';
    ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(phrase.rom, 22, 280);

    ctx.fillStyle = '#DDE4EE';
    ctx.font = '500 14px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(phrase.tr, 22, 303);

    // Sağ altta canlı ses konuşma dalgası çubukları
    for (let bi = 0; bi < 7; bi++) {
      const bh = 8 + Math.abs(Math.sin(t * 7.5 + bi * 0.9)) * 34;
      ctx.fillStyle = '#5FD4B6';
      ctx.fillRect(422 + bi * 11, 294 - bh, 6, bh);
    }

    liveTex.needsUpdate = true;
  }
  drawJapaneseTutorCall(0);

  const laptopGrp = new THREE.Group();
  laptopGrp.position.set(0.32, 0.795, -0.14);
  // Ekran hem öğrenciye (-X/+Z) hem de başlangıç kamerasına (+Z) net dönük!
  laptopGrp.rotation.y = -Math.PI / 2 + 0.34;

  const lpBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.015, 0.32), aluMat);
  laptopGrp.add(lpBase);
  const lpKeyb = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.005, 0.145), darkMetal);
  lpKeyb.position.set(0, 0.009, -0.02);
  laptopGrp.add(lpKeyb);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.008, -0.155);
  lidPivot.rotation.x = -0.20;
  const lpLid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.31, 0.012), aluMat);
  lpLid.position.set(0, 0.155, 0);
  lidPivot.add(lpLid);
  const lpBezel = new THREE.Mesh(new THREE.BoxGeometry(0.464, 0.294, 0.004), darkMetal);
  lpBezel.position.set(0, 0.155, 0.006);
  lidPivot.add(lpBezel);
  const lpScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.442, 0.276),
    new THREE.MeshBasicMaterial({ map: liveTex })
  );
  lpScreen.position.set(0, 0.155, 0.0095);
  lpScreen.userData.dynamic = true;
  lidPivot.add(lpScreen);
  laptopGrp.add(lidPivot);
  group.add(laptopGrp);

  // Oda içindeki ~95 statik opak parçayı (sedir çıtalar, mobilyalar, kitaplar, defter, lamba, laptop kasası) kayıpsız birleştir!
  const roomStaticGroup = new THREE.Group();
  roomStaticGroup.name = 'lang_room_static';
  for (let i = group.children.length - 1; i >= 0; i--) {
    const child = group.children[i];
    if (child !== skyDome && child !== tokyoHazeRing && child !== tokyoExteriorGroup) {
      roomStaticGroup.add(child);
    }
  }
  batchStaticMeshes(roomStaticGroup);
  group.add(roomStaticGroup);

  // Öğrenciden laptoba doğru yayılan canlı konuşma ses halkaları
  const speechRings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.0045, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#E9B95F', transparent: true, opacity: 0.52 })
    );
    ring.rotation.y = Math.PI / 2;
    ring.userData.phase = i / 3;
    ring.userData.dynamic = true;
    group.add(ring);
    speechRings.push(ring);
  }

  freezeStaticMatrices(group);

  // Kuzey penceresi portal occlusion kutusu + tekil frustum yardımcıları (sıfır çöp nesne!)
  const _winPortalLocalMin = new THREE.Vector3(-1.72, 0.42, -2.40);
  const _winPortalLocalMax = new THREE.Vector3(1.02, 2.50, -1.80);
  const _winPortalWorldBox = new THREE.Box3();
  const _langTmpPtA = new THREE.Vector3();
  const _langTmpPtB = new THREE.Vector3();
  const _langCullSphere = new THREE.Sphere();
  const isLangLocalInFrustum = (frustum, lx, ly, lz, radius) => {
    if (!frustum) return true;
    _langTmpPtA.set(lx, ly, lz);
    group.localToWorld(_langTmpPtA);
    _langCullSphere.center.copy(_langTmpPtA);
    _langCullSphere.radius = radius;
    return frustum.intersectsSphere(_langCullSphere);
  };

  // Dil dersi masa-el 3B IK vektörleri (eller doğrudan laptop avuç desteği ve defter sayfası ÜSTÜNDE, 0 çakışma!)
  const _langRightTarget = new THREE.Vector3(0.155, 0.824, -0.145);
  const _langLeftTarget = new THREE.Vector3(0.142, 0.836, 0.235);
  const _langPoleR = new THREE.Vector3(0.48, -0.82, -0.32);
  const _langPoleL = new THREE.Vector3(-0.48, -0.82, -0.32);
  const _langGestPalm = new THREE.Vector3(0.35, -0.32, -0.88).normalize();
  const _langPalmMix = new THREE.Vector3();

  return {
    group,
    cameraPreset: {
      position: [-0.56, 1.50, 1.88],
      target: [0.02, 1.06, -0.18]
    },
    zoomProfile: {
      minDistance: 0.72,
      maxDistance: 3.25,
      enablePan: false,
      minPolarAngle: 0.42,
      maxPolarAngle: Math.PI * 0.54,
      bounds: {
        minX: -2.16,
        maxX: 2.16,
        minY: 0.44,
        maxY: 2.34,
        minZ: -1.76,
        maxZ: 2.16
      }
    },
    lightConfig: {
      ambientScale: 0.84,
      a: { color: '#FFE2AE', intensity: 1.72, distance: 6.5, decay: 1.5, pos: [0.40, 1.55, 0.25] },
      b: { color: '#DCEEFF', intensity: 1.15, distance: 6.5, decay: 1.5, pos: [-0.30, 1.52, -1.60] }
    },
    update(ch, delta, t, _audio, opacity, _camera, sceneManager) {
      const dt = Math.min(delta, 0.05);
      const frustum = sceneManager?.cameraFrustum || null;
      group.updateMatrixWorld(false);

      // 1. Laptop ekranı yalnızca kamera görüş alanı içindeyken yeniden çizilip GPU'ya yüklenir!
      const videoInterval = sceneManager?.getVideoUpdateInterval?.() ?? 0.12;
      if (t - lastVideoDraw > videoInterval && isLangLocalInFrustum(frustum, 0.32, 0.96, -0.14, 0.45)) {
        lastVideoDraw = t;
        drawJapaneseTutorCall(t);
      }

      // 2. Kuzey pencere portalı occlusion kontrolü: kamera tamamen oda içi duvarlara dönükse
      // pencere dışındaki Tokyo şehri 0 draw call + 0 kemik animasyonuyla atlanır!
      let exteriorInView = true;
      if (frustum) {
        _langTmpPtA.copy(_winPortalLocalMin);
        _langTmpPtB.copy(_winPortalLocalMax);
        group.localToWorld(_langTmpPtA);
        group.localToWorld(_langTmpPtB);
        _winPortalWorldBox.min.set(
          Math.min(_langTmpPtA.x, _langTmpPtB.x),
          Math.min(_langTmpPtA.y, _langTmpPtB.y),
          Math.min(_langTmpPtA.z, _langTmpPtB.z)
        );
        _winPortalWorldBox.max.set(
          Math.max(_langTmpPtA.x, _langTmpPtB.x),
          Math.max(_langTmpPtA.y, _langTmpPtB.y),
          Math.max(_langTmpPtA.z, _langTmpPtB.z)
        );
        exteriorInView = frustum.intersectsBox(_winPortalWorldBox);
      }
      tokyoExteriorGroup.visible = exteriorInView;

      // === YAŞAYAN TOKYO SOKAK HAYATI (Konumlar daima kesintisiz akar; kemik & tekerlek yalnızca görünürken güncellenir!) ===
      for (const wk of tokyoWalkers) {
        wk.x += dt * wk.speed * wk.dir;
        if (wk.x > wk.maxX) {
          wk.x = wk.maxX;
          wk.dir = -1;
          wk.ch.root.rotation.y = -Math.PI / 2;
        } else if (wk.x < wk.minX) {
          wk.x = wk.minX;
          wk.dir = 1;
          wk.ch.root.rotation.y = Math.PI / 2;
        }
        if (exteriorInView && isLangLocalInFrustum(frustum, wk.x, STREET_Y + 0.9, wk.z, 1.8)) {
          const st = Math.sin(t * 4.4 + wk.phase);
          wk.ch.root.position.set(wk.x, STREET_Y + 0.14 + Math.abs(Math.cos(t * 4.4 + wk.phase)) * 0.02, wk.z);
          const wp = wk.ch.parts;
          wp.leftLeg.hip.rotation.x = st * 0.44;
          wp.leftLeg.knee.rotation.x = Math.max(0, -st) * 0.35;
          wp.rightLeg.hip.rotation.x = -st * 0.44;
          wp.rightLeg.knee.rotation.x = Math.max(0, st) * 0.35;
          wp.leftArm.shoulder.rotation.set(-st * 0.36, 0, -0.08);
          wp.rightArm.shoulder.rotation.set(st * 0.36, 0, 0.08);
          wp.headPivot.rotation.y = Math.sin(t * 0.8 + wk.phase) * 0.12;
        } else {
          wk.ch.root.position.x = wk.x;
        }
      }

      // Sokak satıcıları & alışveriş yapan müşteriler (yalnızca pencere ve karakter kadrajdayken!)
      if (exteriorInView) {
        for (const ac of tokyoActors) {
          if (!isLangLocalInFrustum(frustum, ac.x, STREET_Y + 0.9, ac.z, 1.8)) continue;
          const ap = ac.ch.parts;
          const gWave = Math.sin(t * 2.4 + ac.phase);
          if (ac.mode === 'vendor') {
            ap.headPivot.rotation.set(0.06 + Math.sin(t * 1.9 + ac.phase) * 0.06, Math.sin(t * 0.9 + ac.phase) * 0.16, 0);
            ap.rightArm.shoulder.rotation.set(-0.62 - Math.max(0, gWave) * 0.25, -0.10, 0.14);
            ap.rightArm.elbow.rotation.set(-0.88 - gWave * 0.18, 0, 0);
            ap.rightArm.setHandPose?.('gesture', 1.0);
            ap.leftArm.shoulder.rotation.set(-0.48, 0.12, -0.12);
            ap.leftArm.elbow.rotation.set(-0.82, 0, 0);
            ap.leftArm.setHandPose?.('deskRest', 1.0);
          } else {
            ap.headPivot.rotation.set(0.10 + Math.sin(t * 1.5 + ac.phase) * 0.05, Math.sin(t * 0.75 + ac.phase) * 0.22, 0);
            ap.rightArm.shoulder.rotation.set(-0.34 - Math.max(0, -gWave) * 0.22, 0, 0.10);
            ap.rightArm.elbow.rotation.set(-0.74, 0, 0);
            ap.rightArm.setHandPose?.('gesture', 0.85);
            ap.leftArm.setHandPose?.('relaxed', 1.0);
          }
        }
      }

      // Tokyo caddesindeki akan araçlar (binaların arkasından sessizce döner)
      for (const tc of tokyoCars) {
        tc.x += dt * tc.speed * tc.dir;
        if (tc.dir > 0 && tc.x > 38) tc.x = -38;
        if (tc.dir < 0 && tc.x < -38) tc.x = 38;
        tc.car.position.x = tc.x;
        if (exteriorInView && tc.car.userData.wheels && isLangLocalInFrustum(frustum, tc.x, STREET_Y + 0.6, tc.z, 2.2)) {
          const wStep = (dt * tc.speed) / 0.21;
          for (const wh of tc.car.userData.wheels) wh.rotation.x += wStep;
        }
      }

      // === SANDALYEYE FİZİKSEL OTURUŞ & MASA ÜSTÜNDE 3B IK EL TEMASI (0 gömülme, 0 havada el!) ===
      const p = ch.parts;
      ch.root.position.set(-0.28, 0, 0.06);
      ch.root.rotation.set(0, Math.PI / 2 - 0.10, 0);

      // Kalça minderin üstünde (y = 0.548 -> pelvis tabanı 0.436, minder üstü 0.447), ayaklar zemine tam düz basar!
      p.hips.position.set(0, 0.548, 0);
      p.torso.rotation.set(0.09 + Math.sin(t * 1.25) * 0.014, Math.sin(t * 0.85) * 0.032, 0);
      p.headPivot.rotation.set(0.10 + Math.sin(t * 2.6) * 0.042, -0.05 + Math.sin(t * 1.0) * 0.075, 0);

      p.leftLeg.hip.rotation.set(-1.36, 0.05, 0);
      p.leftLeg.knee.rotation.set(1.644, 0, 0);
      p.leftLeg.foot.rotation.set(-0.284, 0, 0);
      p.rightLeg.hip.rotation.set(-1.36, -0.05, 0);
      p.rightLeg.knee.rotation.set(1.644, 0, 0);
      p.rightLeg.foot.rotation.set(-0.284, 0, 0);

      // Sol el (-Z laptop tarafı): bilek y=0.824 -> parmak uçları laptop avuç desteği (y=0.803) üstünde, 0 içe geçme!
      const deskBreath = Math.sin(t * 1.4) * 0.003;
      _langRightTarget.set(0.155, 0.824 + deskBreath, -0.145);

      // Sağ el (+Z defter tarafı): defter kapağı/sayfası üst yüzeyi y=0.811..0.822 -> bilek y=0.836 ile
      // parmak uçları sayfa kenarına yumuşakça temas eder, hiçbir açıdan defterin içine GİRMEZ!
      const phraseCycle = (t % 5.6) / 5.6;
      let speakLift = 0;
      if (phraseCycle > 0.30 && phraseCycle < 0.62) {
        const s = (phraseCycle - 0.30) / 0.32;
        speakLift = Math.sin(s * Math.PI);
        speakLift = speakLift * speakLift;
      }
      _langLeftTarget.set(
        0.142 - speakLift * 0.014,
        0.836 + deskBreath + speakLift * 0.052 + Math.sin(t * 4.2) * 0.005 * speakLift,
        0.235 - speakLift * 0.032
      );

      // İki kol IK çözümü için tek matris güncellemesi (2x -> 1x!)
      group.updateMatrixWorld(false);
      ch.root.updateMatrixWorld(true);
      solveArmIK(group, ch, p.rightArm, _langRightTarget, 1, _langPoleR, null, true);
      solveArmIK(group, ch, p.leftArm, _langLeftTarget, -1, _langPoleL, null, true);

      const langRightRoll = computeHandRollForWorldPalm(group, p.rightArm, _palmDownScene, -Math.PI);
      _langPalmMix.copy(_palmDownScene).lerp(_langGestPalm, speakLift * 0.68).normalize();
      const langLeftRoll = computeHandRollForWorldPalm(group, p.leftArm, _langPalmMix, Math.PI);

      p.rightArm.setHandPose?.('deskRest', 1.0, { roll: langRightRoll, pitch: 0.20 });
      p.leftArm.setHandPose?.(speakLift > 0.38 ? 'gesture' : 'deskRest', speakLift > 0.38 ? speakLift : 1.0, {
        roll: langLeftRoll,
        pitch: THREE.MathUtils.lerp(0.22, 0.06, speakLift)
      });

      for (const r of speechRings) {
        const cyc = (t * 0.55 + r.userData.phase) % 1;
        r.position.set(-0.18 + cyc * 0.34, 1.32 - cyc * 0.14, 0.04 - cyc * 0.12);
        r.scale.setScalar(0.55 + cyc * 1.45);
        r.material.opacity = Math.sin(cyc * Math.PI) * 0.48 * opacity;
      }
    }
  };
}

// ============================================================================
// 2. MATEMATİK & MANTIK — GENİŞ ÜNİVERSİTE AMFİSİNDE 2 KİŞİ (HAFİF AKŞAM KAMPÜSÜ)
// ============================================================================
export function buildMathLogicScene() {
  const group = new THREE.Group();
  group.name = 'scene_growth_mathLogic';

  const woodTex = createWoodFloorTexture();
  const seatTex = createFabricTexture('#283C5C', 'rgba(12, 18, 32, 0.25)');

  const floorMat = createPhysicalMat('#886548', 0.58, 0.04, { map: woodTex });
  const stageMat = createPhysicalMat('#6E4B32', 0.56, 0.04, { map: woodTex });
  const wallMat = createPhysicalMat('#E0D9CE', 0.88, 0.0);
  const acousticWallMat = createPhysicalMat('#BEB29E', 0.90, 0.0);
  const ceilingMat = createPhysicalMat('#E6E1D8', 0.90, 0.0);
  const oakMat = createPhysicalMat('#9C6E46', 0.56, 0.04);
  const walnutMat = createPhysicalMat('#573722', 0.56, 0.04);
  const brassMat = createPhysicalMat('#D8AD5C', 0.28, 0.74);
  const darkMetal = createPhysicalMat('#2A2E36', 0.45, 0.55);
  const seatMat = createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: seatTex });
  const glassMat = createReflectiveGlassMat('dusk', { color: '#9AB8DC', opacity: 0.20, intensity: 1.35 });

  // GENİŞ Kapalı Üniversite Amfisi (8.4m x 7.2m x 3.95m — 4 kademeli geniş amfi!)
  const ROOM_W = 8.4;
  const ROOM_D = 7.2;
  const ROOM_H = 3.95;
  const halfW = ROOM_W / 2; // 4.20
  const zMin = -3.20;
  const zMax = zMin + ROOM_D; // +4.00
  const zCenter = (zMin + zMax) * 0.5; // +0.40

  // === GERÇEKÇİ ÇOK KATMANLI AKŞAM ÜNİVERSİTE KAMPÜSÜ & AÇIYA DUYARLI YANSIMALI MİMARİ CAMLAR ===
  const duskSkyTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#162448');
    g.addColorStop(0.34, '#324B7E');
    g.addColorStop(0.56, '#8F6C8A');
    g.addColorStop(0.72, '#DE986E');
    g.addColorStop(0.84, '#F5C48A');
    g.addColorStop(1.0, '#3D4858');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 224, 180, 0.24)';
    [[110, 152, 95, 15], [305, 142, 118, 17], [435, 158, 80, 13]].forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255, 250, 235, 0.72)';
    [[80, 38], [190, 26], [340, 48], [450, 32], [260, 62]].forEach(([sx, sy]) => {
      ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, Math.PI * 2); ctx.fill();
    });
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(148, 32, 18),
    new THREE.MeshBasicMaterial({ map: duskSkyTex, side: THREE.BackSide, depthWrite: false })
  );
  skyDome.renderOrder = -12;
  group.add(skyDome);

  // Geniş kampüs çim arazisi + akşam atmosferik ufuk sis halkası (sıfır boşluk!)
  const campusGrassTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#38583E';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(68, 108, 72, 0.25)' : 'rgba(28, 48, 34, 0.22)';
      ctx.fillRect(0, i * (h / 6), w, h / 6);
    }
  });
  campusGrassTex.wrapS = THREE.RepeatWrapping;
  campusGrassTex.wrapT = THREE.RepeatWrapping;
  campusGrassTex.repeat.set(16, 16);
  const campusGrass = new THREE.Mesh(
    new THREE.CircleGeometry(138, 56),
    createPhysicalMat('#FFFFFF', 0.94, 0.0, { map: campusGrassTex })
  );
  campusGrass.rotation.x = -Math.PI / 2;
  campusGrass.position.set(-24, -0.45, 0);
  group.add(campusGrass);

  const duskHazeTex = makeCanvasTex(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, 'rgba(130, 108, 142, 0.00)');
    g.addColorStop(0.36, 'rgba(182, 134, 128, 0.34)');
    g.addColorStop(0.64, 'rgba(222, 162, 120, 0.72)');
    g.addColorStop(0.84, 'rgba(72, 86, 80, 0.92)');
    g.addColorStop(1.00, 'rgba(42, 62, 48, 1.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const campusHazeRing = new THREE.Mesh(
    new THREE.CylinderGeometry(124, 124, 48, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: duskHazeTex, transparent: true, side: THREE.BackSide, depthWrite: false })
  );
  campusHazeRing.position.set(-24, 15, 0);
  campusHazeRing.renderOrder = -10;
  group.add(campusHazeRing);

  // Uzak teğetsel hizalı ağaçlı akşam tepeleri (r = 104m — binalara asla yaklaşmaz!)
  const duskHillMat = createPhysicalMat('#2A3E38', 0.96, 0.0);
  for (let hi = 0; hi < 14; hi++) {
    const ang = Math.PI * 0.42 + (hi / 13) * Math.PI * 1.16;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(12, 12, 8), duskHillMat);
    hill.scale.set(2.8, 0.95 + (hi % 3) * 0.25, 1.0);
    hill.position.set(-14 + Math.cos(ang) * 104, -2.5, Math.sin(ang) * 104);
    hill.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
    group.add(hill);
  }

  // Kampüs taş yürüyüş yolunda gezinen 2 canlı üniversite öğrencisi!
  const campusWalkers = [];
  [
    { x: -13.9, z0: -11.0, minZ: -17, maxZ: 17, dir: 1, speed: 0.92, gender: 'female', coat: '#6E4C5E', pants: '#272E3C', phase: 0.4 },
    { x: -15.3, z0: 9.5,   minZ: -17, maxZ: 17, dir: -1, speed: 1.02, gender: 'male', coat: '#38546E', pants: '#252930', phase: 2.3 }
  ].forEach((cfg) => {
    const st = buildBackgroundPassenger({ gender: cfg.gender, coatHex: cfg.coat, pantsHex: cfg.pants, hairHex: '#2B211C' });
    st.root.position.set(cfg.x, -0.42, cfg.z0);
    st.root.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
    group.add(st.root);
    campusWalkers.push({ ...cfg, ch: st, z: cfg.z0 });
  });

  // KATMAN 1 (ÖN PLAN KAMPÜS AVLUSU, x = -4.5..-23m): Taş döşeli yürüyüş yolları, merkezi havuz meydanı, banklar & fenerler!
  const campusStoneTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9E968C';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(65, 58, 52, 0.30)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * 16;
      for (let c = -1; c < 9; c++) {
        ctx.fillStyle = (r + c) % 3 === 0 ? '#A8A095' : (r + c) % 2 === 0 ? '#968E84' : '#8F877D';
        ctx.fillRect(c * 32 + off + 1, r * 32 + 1, 30, 30);
        ctx.strokeRect(c * 32 + off, r * 32, 32, 32);
      }
    }
  });
  campusStoneTex.wrapS = THREE.RepeatWrapping;
  campusStoneTex.wrapT = THREE.RepeatWrapping;
  campusStoneTex.repeat.set(8, 8);
  const stonePaveMat = createPhysicalMat('#FFFFFF', 0.88, 0.0, { map: campusStoneTex });
  const limestoneMat = createPhysicalMat('#D8CFC0', 0.82, 0.02);
  const brickMat = createPhysicalMat('#8E4F3E', 0.86, 0.02);
  const slateRoofMat = createPhysicalMat('#343D4E', 0.78, 0.08);
  const copperRoofMat = createPhysicalMat('#466E64', 0.62, 0.28);
  const hedgeMat = createPhysicalMat('#2A5236', 0.90, 0.0);

  // Dış bina terası + Kuzey-Güney ana yürüyüş caddesi + Doğu-Batı avlu bağlantısı
  const terraceWalk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 26), limestoneMat);
  terraceWalk.position.set(-5.6, -0.37, 0);
  group.add(terraceWalk);

  const quadWalkNS = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 62), stonePaveMat);
  quadWalkNS.rotation.x = -Math.PI / 2;
  quadWalkNS.position.set(-14.6, -0.42, 0);
  group.add(quadWalkNS);

  const quadWalkEW = new THREE.Mesh(new THREE.PlaneGeometry(34, 3.4), stonePaveMat);
  quadWalkEW.rotation.x = -Math.PI / 2;
  quadWalkEW.position.set(-22.5, -0.418, 0.4);
  group.add(quadWalkEW);

  // Merkezi dairesel kampüs meydanı + yansımalı süs havuzu & üniversite anıtı (x = -14.6, z = +0.4)
  const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.7, 0.08, 32), limestoneMat);
  plazaDisc.position.set(-14.6, -0.41, 0.4);
  group.add(plazaDisc);
  const fountainRim = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.24, 10, 32), limestoneMat);
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.set(-14.6, -0.14, 0.4);
  group.add(fountainRim);
  const fountainWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.05, 28),
    createReflectiveGlassMat('dusk', { color: '#4E7AA4', opacity: 0.78, intensity: 2.0 })
  );
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.set(-14.6, -0.06, 0.4);
  group.add(fountainWater);
  const fountainCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.55, 14), limestoneMat);
  fountainCol.position.set(-14.6, 0.42, 0.4);
  group.add(fountainCol);
  const fountainBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.34, 0.28, 18), limestoneMat);
  fountainBowl.position.set(-14.6, 1.18, 0.4);
  group.add(fountainBowl);

  // Alçak budanmış kampüs çim çitleri, ahşap oturma bankları & sıcak akşam kampüs fenerleri
  [[-10.2, -5.8], [-10.2, 6.6], [-19.2, -5.8], [-19.2, 6.6]].forEach(([hx, hz]) => {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.52, 0.65), hedgeMat);
    hedge.position.set(hx, -0.19, hz);
    group.add(hedge);
  });

  const campLampOrb = new THREE.MeshBasicMaterial({ color: '#FFE09E' });
  const warmGlowPoolMat = new THREE.MeshBasicMaterial({
    color: '#FFCA78',
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });
  [
    [-8.4, -6.2], [-8.4, -1.6], [-8.4, 2.8], [-8.4, 7.6],
    [-12.6, -9.8], [-12.6, 10.6], [-17.4, -4.6], [-17.4, 5.4],
    [-23.5, -2.4], [-23.5, 3.2]
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.068, 3.6, 8), darkMetal);
    pole.position.set(lx, 1.35, lz);
    group.add(pole);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), darkMetal);
    lanternCap.position.set(lx, 3.28, lz);
    group.add(lanternCap);
    const orb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 8), campLampOrb);
    orb.position.set(lx, 3.08, lz);
    group.add(orb);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.65, 16), warmGlowPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(lx, -0.405, lz);
    group.add(pool);
  });

  // Ahşap + dökme demir kampüs oturma bankları (meydan ve yürüyüş yolu çevresinde!)
  [[-11.6, -2.6, Math.PI / 2], [-11.6, 3.4, Math.PI / 2], [-17.6, -2.6, -Math.PI / 2], [-17.6, 3.4, -Math.PI / 2]].forEach(([bx, bz, ry]) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, -0.42, bz);
    bGrp.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.065, 0.44), walnutMat);
    seat.position.set(0, 0.46, 0);
    bGrp.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 0.055), walnutMat);
    back.position.set(0, 0.72, -0.20);
    bGrp.add(back);
    [-0.64, 0.64].forEach((ox) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.40), darkMetal);
      leg.position.set(ox, 0.23, 0);
      bGrp.add(leg);
    });
    group.add(bGrp);
  });

  // Çeşitli türlerde (yeşil çınar + sonbahar altın akçaağaç!) gerçekçi dallı kampüs ağaçları
  [
    [-8.6, -9.8, 1.32, false], [-9.2, 10.2, 1.38, true],
    [-19.6, -12.4, 1.48, false], [-20.2, 11.8, 1.42, false],
    [-10.4, -16.5, 1.50, true], [-11.0, 16.5, 1.45, false],
    [-25.0, -3.8, 1.28, true], [-25.0, 4.6, 1.26, false],
    [-34.5, -10.5, 1.55, false], [-35.0, 14.5, 1.52, true]
  ].forEach(([tx, tz, sc, autumn]) => {
    const cTree = buildRealisticTree({
      trunkHex: '#4A362A',
      leafCols: autumn ? ['#9E6836', '#B87C40', '#7E5432'] : ['#2B5038', '#386244', '#487450'],
      scale: sc,
      trunkH: 2.5
    });
    cTree.position.set(tx, -0.45, tz);
    group.add(cTree);
  });

  // === KATMAN 2 (ORTA PLAN KAMPÜS MİMARİSİ — KADEMELİ DERİNLİK & GERÇEKÇİ AÇIYA DUYARLI YANSIMALI CAMLAR!) ===
  // Gerçekçi sıcak ışıklı iç mekan + ön yüzünde açıya göre gökyüzü yansıtan MeshPhysicalMaterial cam perde duvarı!
  const campusReflectGlass = createReflectiveGlassMat('dusk', { color: '#7092BA', opacity: 0.48, intensity: 2.0 });
  const warmInteriorTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFE4A8');
    g.addColorStop(0.45, '#D49854');
    g.addColorStop(1, '#4A3628');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // İçerideki tavan ışıkları & kütüphane rafları/masaları derinlik ipucu
    ctx.fillStyle = '#FFF6DC';
    for (let x = 22; x < w; x += 64) ctx.fillRect(x, 12, 34, 8);
    ctx.fillStyle = 'rgba(42, 30, 22, 0.42)';
    for (let y = 135; y < h; y += 36) ctx.fillRect(14, y, w - 28, 12);
  });
  const warmInteriorMat = new THREE.MeshBasicMaterial({ map: warmInteriorTex });

  // A) MERKEZ ÜNİVERSİTE KÜTÜPHANESİ (x = -30.5, z = +8.6 — Sütunlu giriş + sıcak ışıklı yansımalı cam cephe!)
  const libGrp = new THREE.Group();
  libGrp.position.set(-30.5, -0.45, 8.6);
  const libBody = new THREE.Mesh(new THREE.BoxGeometry(9.2, 8.8, 13.6), brickMat);
  libBody.position.set(0, 4.4, 0);
  libGrp.add(libBody);
  const libBasePlinth = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.85, 14.2), limestoneMat);
  libBasePlinth.position.set(0, 0.425, 0);
  libGrp.add(libBasePlinth);
  const libCornice = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.45, 14.2), limestoneMat);
  libCornice.position.set(0, 8.95, 0);
  libGrp.add(libCornice);
  const libRoof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 2.8, 4), copperRoofMat);
  libRoof.rotation.y = Math.PI / 4;
  libRoof.scale.set(0.75, 1.0, 1.15);
  libRoof.position.set(0, 10.55, 0);
  libGrp.add(libRoof);
  // 2 kat yüksekliğinde girintili ışıklı kütüphane iç mekanı + üstünde açıyla değişen Fresnel cam paneller!
  [-4.0, 0, 4.0].forEach((wz) => {
    [2.7, 6.2].forEach((wy) => {
      const innerLit = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), warmInteriorMat);
      innerLit.rotation.y = Math.PI / 2;
      innerLit.position.set(4.62, wy, wz);
      libGrp.add(innerLit);
      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.5), campusReflectGlass);
      glassPane.rotation.y = Math.PI / 2;
      glassPane.position.set(4.68, wy, wz);
      libGrp.add(glassPane);
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.55, 0.08), limestoneMat);
      mullion.position.set(4.70, wy, wz);
      libGrp.add(mullion);
    });
  });
  // Klasik taş ön revak sütunları
  [-5.6, -2.0, 2.0, 5.6].forEach((cz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 8.1, 10), limestoneMat);
    col.position.set(5.15, 4.5, cz);
    libGrp.add(col);
  });
  group.add(libGrp);

  // B) MODERN FEN & MATEMATİK CAM PAVİLYONU (x = -27.5, z = -11.2 — Tam boy yansımalı cam giydirme cephe!)
  const sciGrp = new THREE.Group();
  sciGrp.position.set(-27.5, -0.45, -11.2);
  const sciCore = new THREE.Mesh(new THREE.BoxGeometry(8.0, 9.6, 12.2), createPhysicalMat('#464E5C', 0.78, 0.12));
  sciCore.position.set(0, 4.8, 0);
  sciGrp.add(sciCore);
  // Yatay beyaz mimari beton kat döşemeleri + arada gerçekçi yansımalı cam şeritler & ışıklı derslikler!
  [0.2, 3.3, 6.4, 9.6].forEach((sy) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.34, 13.0), limestoneMat);
    slab.position.set(0.2, sy, 0);
    sciGrp.add(slab);
  });
  [1.75, 4.85, 8.0].forEach((wy) => {
    const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 2.65), warmInteriorMat);
    innerGlow.rotation.y = Math.PI / 2;
    innerGlow.position.set(4.04, wy, 0);
    sciGrp.add(innerGlow);
    const curtainGlass = new THREE.Mesh(new THREE.PlaneGeometry(11.9, 2.82), campusReflectGlass);
    curtainGlass.rotation.y = Math.PI / 2;
    curtainGlass.position.set(4.32, wy, 0);
    sciGrp.add(curtainGlass);
    // Ön cam dikey alüminyum kayıtları (mullions)
    for (let mz = -5.6; mz <= 5.6; mz += 1.86) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.85, 0.08), darkMetal);
      m.position.set(4.36, wy, mz);
      sciGrp.add(m);
    }
  });
  group.add(sciGrp);

  // C) TARİHİ REKTÖRLÜK & SAAT KULESİ (x = -43.5, z = -1.2 — Derinlikte yükselen simgesel kampüs kulesi!)
  const rectGrp = new THREE.Group();
  rectGrp.position.set(-43.5, -0.45, -1.2);
  const rectWing = new THREE.Mesh(new THREE.BoxGeometry(8.4, 8.2, 18.0), brickMat);
  rectWing.position.set(0, 4.1, 0);
  rectGrp.add(rectWing);
  const rectRoof = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.45, 18.4), limestoneMat);
  rectRoof.position.set(0, 8.35, 0);
  rectGrp.add(rectRoof);
  // Işıklı pencereler + yansımalı cam
  [-6.2, -3.1, 3.1, 6.2].forEach((wz) => {
    [2.6, 5.8].forEach((wy) => {
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.1), warmInteriorMat);
      glow.rotation.y = Math.PI / 2;
      glow.position.set(4.23, wy, wz);
      rectGrp.add(glow);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.2), campusReflectGlass);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(4.28, wy, wz);
      rectGrp.add(pane);
    });
  });
  // Yükselen 19m Kampüs Saat Kulesi + parlayan saat kadranı!
  const towerShaft = new THREE.Mesh(new THREE.BoxGeometry(3.8, 16.5, 3.8), brickMat);
  towerShaft.position.set(0.6, 8.25, 0);
  rectGrp.add(towerShaft);
  const towerBelfry = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.2, 4.1), limestoneMat);
  towerBelfry.position.set(0.6, 15.8, 0);
  rectGrp.add(towerBelfry);
  const towerSpire = new THREE.Mesh(new THREE.ConeGeometry(2.9, 4.6, 4), slateRoofMat);
  towerSpire.rotation.y = Math.PI / 4;
  towerSpire.position.set(0.6, 18.7, 0);
  rectGrp.add(towerSpire);
  const towerClockFace = new THREE.Mesh(
    new THREE.CircleGeometry(1.12, 24),
    new THREE.MeshBasicMaterial({ color: '#FFF0C2' })
  );
  towerClockFace.rotation.y = Math.PI / 2;
  towerClockFace.position.set(2.54, 13.6, 0);
  rectGrp.add(towerClockFace);
  group.add(rectGrp);

  // KATMAN 3 (UZAK KAMPÜS YURTLARI & FAKÜLTELERİ, x = -56..-68m — Derin ufuk silueti!)
  const farCampusMat = createPhysicalMat('#4D5466', 0.88, 0.02);
  [[-58, -22, 10, 12, 14], [-60, 18, 10, 13, 15], [-55, -36, 9, 10, 12], [-56, 34, 9, 11, 12]].forEach(([fx, fz, fw, fh, fd]) => {
    const fb = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), farCampusMat);
    fb.position.set(fx, -0.45 + fh * 0.5, fz);
    group.add(fb);
  });

  // Zemin, Tavan & Akustik Ahşap Kirişler + Sıcak Akşam LED Panelleri
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.12, ROOM_D + 0.30), floorMat);
  floor.position.set(0, -0.06, zCenter);
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.14, ROOM_D + 0.30), ceilingMat);
  ceiling.position.set(0, ROOM_H + 0.07, zCenter);
  group.add(ceiling);

  const ledPanelMat = new THREE.MeshBasicMaterial({ color: '#FFF4DA' });
  [-1.6, 0.4, 2.4].forEach((lz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.14, 0.16), walnutMat);
    beam.position.set(0, ROOM_H - 0.07, lz);
    group.add(beam);
  });
  [[-2.2, -1.6], [2.2, -1.6], [-2.2, 0.6], [2.2, 0.6], [-2.2, 2.6], [2.2, 2.6]].forEach(([lx, lz]) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.03, 0.38), ledPanelMat);
    panel.position.set(lx, ROOM_H - 0.02, lz);
    group.add(panel);
  });

  // --- 4 KALICI KAPALI AMFİ DUVARI ---
  const northWall = new THREE.Group();
  const nSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, ROOM_H, 0.14), wallMat);
  nSlab.position.set(0, ROOM_H / 2, zMin - 0.07);
  northWall.add(nSlab);

  // Yükseltilmiş öğretim sahnesi — Doğu çıkış kapısının önünde 1.45m tamamen düz tahliye sahanlığı bırakır!
  // Sahne x ∈ [-4.15, +2.45] (kürsü + hoca + kara tahta genişliği), yanında tek 8cm yan basamak (x ∈ [+2.45, +2.75]),
  // kapı önü (x ∈ [+2.75, +4.20], z ∈ [-3.20, -0.60]) tamamen engelsiz y = 0.00 düz zemin!
  const stageW = 6.60;
  const stageX = -halfW + 0.05 + stageW * 0.5; // -0.85 -> x ∈ [-4.15, +2.45]
  const stage = new THREE.Mesh(new THREE.BoxGeometry(stageW, 0.16, 1.60), stageMat);
  stage.position.set(stageX, 0.08, zMin + 0.80);
  northWall.add(stage);

  // Sahne ön ve doğu kenar alüminyum kaymaz şeridi + sahneye çıkış ara basamağı (kapıdan 1.45m uzakta!)
  const stageNosingMat = createPhysicalMat('#D4C6A0', 0.36, 0.45);
  const stageFrontTrim = new THREE.Mesh(new THREE.BoxGeometry(stageW, 0.018, 0.032), stageNosingMat);
  stageFrontTrim.position.set(stageX, 0.154, zMin + 1.586);
  northWall.add(stageFrontTrim);
  const stageEastTrim = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 1.60), stageNosingMat);
  stageEastTrim.position.set(stageX + stageW * 0.5 - 0.016, 0.154, zMin + 0.80);
  northWall.add(stageEastTrim);

  const stageAccessStep = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.08, 1.46), stageMat);
  stageAccessStep.position.set(stageX + stageW * 0.5 + 0.15, 0.04, zMin + 0.80);
  northWall.add(stageAccessStep);
  const stageStepTrim = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.016, 1.46), stageNosingMat);
  stageStepTrim.position.set(stageX + stageW * 0.5 + 0.286, 0.074, zMin + 0.80);
  northWall.add(stageStepTrim);

  // Dev üniversite kara tahtası (4.8m genişlik — öğrencinin defteriyle birebir eşleşen 4 numaralı ders konusu!)
  const boardTex = makeCanvasTex(1024, 440, (ctx, w, h) => {
    ctx.fillStyle = '#1B3B30';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let i = 0; i < 140; i++) ctx.fillRect((i * 83) % w, (i * 47) % h, 52, 12);

    ctx.fillStyle = '#FFF9E8';
    ctx.font = 'bold 26px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('MAT-201 · ANALİZ & LİNEER CEBİR DERSİ', 38, 48);

    ctx.fillStyle = '#FFE08A';
    ctx.font = 'bold 29px "JetBrains Mono", Consolas, monospace';
    ctx.fillText("1) f'(x) = lim(h→0) [f(x+h) − f(x)] / h", 38, 114);
    ctx.fillStyle = '#A8E2FF';
    ctx.fillText('2) ∫₀^∞ e^(−x²) dx = √π / 2', 38, 184);
    ctx.fillStyle = '#B8F2C8';
    ctx.fillText('3) A·v = λ·v   ⇒   det(A − λI) = 0', 38, 254);
    ctx.fillStyle = '#FFD0B8';
    ctx.fillText('4) ∀ε>0, ∃δ>0: 0<|x−c|<δ ⇒ |f(x)−L|<ε', 38, 324);
    ctx.fillStyle = '#E6D6FF';
    ctx.font = 'bold 25px "JetBrains Mono", Consolas, monospace';
    ctx.fillText('Örnek: d/dx(x³)=3x²   ·   e^(iπ)+1=0', 38, 390);

    // Sağ tarafta Gauss çan eğrisi grafiği
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(745, 355); ctx.lineTo(990, 355);
    ctx.moveTo(868, 385); ctx.lineTo(868, 125);
    ctx.stroke();

    ctx.strokeStyle = '#7FD4FF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let px = -108; px <= 108; px += 4) {
      const gx = px / 42;
      const gy = Math.exp(-gx * gx) * 165;
      if (px === -108) ctx.moveTo(868 + px, 355 - gy);
      else ctx.lineTo(868 + px, 355 - gy);
    }
    ctx.stroke();
  });

  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(4.85, 1.76, 0.055), walnutMat);
  boardFrame.position.set(0.15, 1.88, zMin + 0.03);
  northWall.add(boardFrame);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.68, 1.62), createPhysicalMat('#FFFFFF', 0.90, 0.0, { map: boardTex }));
  boardFace.position.set(0.15, 1.88, zMin + 0.062);
  northWall.add(boardFace);
  const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(4.70, 0.045, 0.12), walnutMat);
  chalkTray.position.set(0.15, 1.01, zMin + 0.088);
  northWall.add(chalkTray);

  // === GERÇEKÇİ HOCA MASASI & AMFİ KÜRSÜSÜ (Lamba, mikrofon, kitaplar, tebeşir kutusu, silgi, su!) ===
  const profDesk = new THREE.Group();
  profDesk.position.set(-2.45, 0.16, zMin + 1.02);
  // Ana ceviz çalışma masası + ön panel + çekmece ünitesi
  const pdTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.055, 0.72), oakMat);
  pdTop.position.set(0, 0.78, 0);
  profDesk.add(pdTop);
  const pdModesty = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.62, 0.04), walnutMat);
  pdModesty.position.set(0, 0.45, 0.30);
  profDesk.add(pdModesty);
  const pdDrawers = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.75, 0.64), walnutMat);
  pdDrawers.position.set(-0.46, 0.375, 0);
  profDesk.add(pdDrawers);
  [0.20, 0.42, 0.62].forEach((dy) => {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.016, 0.022), brassMat);
    pull.position.set(-0.46, dy, -0.33);
    profDesk.add(pull);
  });
  [[0.62, -0.28], [0.62, 0.28]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.76, 0.055), walnutMat);
    leg.position.set(lx, 0.38, lz);
    profDesk.add(leg);
  });
  // Üst eğimli ahşap ders kürsüsü + açık ders kitabı + mikrofon
  const lecternStand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.38), walnutMat);
  lecternStand.position.set(0.16, 0.88, -0.04);
  lecternStand.rotation.x = -0.20;
  profDesk.add(lecternStand);
  const openProfBook = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.28), createPhysicalMat('#FAF4E8', 0.86));
  openProfBook.position.set(0.16, 0.97, -0.04);
  openProfBook.rotation.x = -0.20;
  profDesk.add(openProfBook);
  // Kürsü mikrofonu
  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.02, 10), darkMetal);
  micBase.position.set(0.46, 0.818, 0.02);
  profDesk.add(micBase);
  addConnectedStrut(profDesk, new THREE.Vector3(0.46, 0.82, 0.02), new THREE.Vector3(0.42, 1.06, -0.06), 0.006, darkMetal);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), darkMetal);
  micHead.position.set(0.42, 1.06, -0.06);
  profDesk.add(micHead);
  // Hoca masası okuma lambası (sıfır kopukluklu!)
  const plBase = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 0.02, 12), brassMat);
  plBase.position.set(-0.46, 0.818, 0.12);
  profDesk.add(plBase);
  addConnectedStrut(profDesk, new THREE.Vector3(-0.46, 0.82, 0.12), new THREE.Vector3(-0.48, 1.12, 0.10), 0.009, brassMat);
  addConnectedStrut(profDesk, new THREE.Vector3(-0.48, 1.12, 0.10), new THREE.Vector3(-0.34, 1.18, 0.02), 0.009, brassMat);
  const plShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.10, 14, 1, true),
    createPhysicalMat('#2C6E52', 0.40, 0.15, { emissive: new THREE.Color('#4A9A6E'), emissiveIntensity: 0.45, side: THREE.DoubleSide })
  );
  plShade.position.set(-0.31, 1.14, 0.00);
  plShade.rotation.z = 0.40;
  profDesk.add(plShade);
  // Kitap yığını, tebeşir kutusu, tahta silgisi & su bardağı
  const stk1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.18), createPhysicalMat('#2C4F78', 0.72));
  stk1.position.set(-0.42, 0.828, -0.14);
  profDesk.add(stk1);
  const stk2 = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.036, 0.16), createPhysicalMat('#8E3C3B', 0.72));
  stk2.position.set(-0.42, 0.866, -0.14);
  stk2.rotation.y = 0.16;
  profDesk.add(stk2);
  const chalkBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.08), createPhysicalMat('#D8C89E', 0.82));
  chalkBox.position.set(0.54, 0.832, -0.18);
  profDesk.add(chalkBox);
  const eraser = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.036, 0.052), createPhysicalMat('#363840', 0.86));
  eraser.position.set(0.54, 0.825, -0.06);
  profDesk.add(eraser);
  northWall.add(profDesk);

  // Tahtanın iki yanında profesyonel akustik duvar hoparlörleri + üstte projeksiyon perdesi & tavan projektörü
  [-3.68, 3.02].forEach((sx, si) => {
    const spkGrp = new THREE.Group();
    spkGrp.position.set(sx, 2.34, zMin + 0.14);
    spkGrp.rotation.y = si === 0 ? 0.24 : -0.24;
    spkGrp.rotation.x = 0.16;
    const spkCab = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.22), darkMetal);
    spkGrp.add(spkCab);
    const spkGrille = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.02), createPhysicalMat('#1B1E24', 0.85, 0.25));
    spkGrille.position.set(0, 0, 0.11);
    spkGrp.add(spkGrille);
    const spkBrk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.12), darkMetal);
    spkBrk.position.set(0, 0, -0.14);
    spkGrp.add(spkBrk);
    northWall.add(spkGrp);
  });

  // Tahta üstünde motorlu projeksiyon perdesi kasası + tavan projektörü
  const projScreenBox = new THREE.Mesh(new THREE.BoxGeometry(4.76, 0.11, 0.12), createPhysicalMat('#EAE7E0', 0.48, 0.12));
  projScreenBox.position.set(0.15, 2.94, zMin + 0.14);
  northWall.add(projScreenBox);
  [-2.39, 2.69].forEach((ex) => {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.115, 0.125), darkMetal);
    cap.position.set(ex, 2.94, zMin + 0.14);
    northWall.add(cap);
  });

  const ceilProjGrp = new THREE.Group();
  ceilProjGrp.position.set(0.15, ROOM_H - 0.36, -0.35);
  const projDropPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 10), darkMetal);
  projDropPipe.position.set(0, 0.20, 0);
  ceilProjGrp.add(projDropPipe);
  const projPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 12), darkMetal);
  projPlate.position.set(0, 0.36, 0);
  ceilProjGrp.add(projPlate);
  const projBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.34), createPhysicalMat('#E8E6E1', 0.42, 0.14));
  ceilProjGrp.add(projBody);
  const projLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.046, 0.05, 16),
    createPhysicalMat('#1A2432', 0.12, 0.65, { clearcoat: 1.0 })
  );
  projLens.rotation.x = Math.PI / 2;
  projLens.position.set(0.08, 0, -0.18);
  ceilProjGrp.add(projLens);
  const projLed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), new THREE.MeshBasicMaterial({ color: '#42E87A' }));
  projLed.position.set(-0.14, -0.02, -0.172);
  ceilProjGrp.add(projLed);
  group.add(ceilProjGrp);

  // === CANLI GERÇEK ZAMANLI ÜNİVERSİTE DUVAR SAATİ (Gerçek sistem saatine bağlı akrep, yelkovan ve saniye!) ===
  // Tahtanın solunda, hem öğrencilerin hem öğretmenin hem ana kameranın net gördüğü noktada!
  const amfiClockDialTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.46;
    const bg = ctx.createRadialGradient(cx - 14, cy - 14, 12, cx, cy, r);
    bg.addColorStop(0, '#FFFDF7');
    bg.addColorStop(0.86, '#F4EFE4');
    bg.addColorStop(1, '#DCD3C2');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // 60 dakika çizgisi + 12 kalın saat çizgisi
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHr = i % 5 === 0;
      const r0 = isHr ? r * 0.80 : r * 0.88;
      const r1 = r * 0.94;
      ctx.strokeStyle = isHr ? '#1E2530' : '#78808C';
      ctx.lineWidth = isHr ? 4.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    // 1–12 okunaklı üniversite kadran rakamları
    ctx.fillStyle = '#1C232E';
    ctx.font = 'bold 23px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let hNum = 1; hNum <= 12; hNum++) {
      const a = (hNum / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(hNum), cx + Math.cos(a) * (r * 0.66), cy + Math.sin(a) * (r * 0.66));
    }
    ctx.fillStyle = '#6A7280';
    ctx.font = '600 10px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('NÖRONA AMFİ', cx, cy - r * 0.30);
  });

  const amfiClockGrp = new THREE.Group();
  amfiClockGrp.position.set(-2.92, 2.40, zMin + 0.04);
  const amfiClockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.295, 0.052, 28), walnutMat);
  amfiClockRim.rotation.x = Math.PI / 2;
  amfiClockGrp.add(amfiClockRim);
  const amfiClockInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.012, 10, 28), brassMat);
  amfiClockInnerRing.position.set(0, 0, 0.025);
  amfiClockGrp.add(amfiClockInnerRing);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.252, 28),
    createPhysicalMat('#FFFFFF', 0.55, 0.0, { map: amfiClockDialTex })
  );
  clockFace.position.set(0, 0, 0.028);
  amfiClockGrp.add(clockFace);

  const handDarkMat = createPhysicalMat('#1A2028', 0.35, 0.40);
  const handRedMat = createPhysicalMat('#C83A32', 0.35, 0.20);
  const amfiHourPivot = new THREE.Group();
  amfiHourPivot.position.set(0, 0, 0.032);
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.135, 0.005), handDarkMat);
  hourHand.position.set(0, 0.052, 0);
  amfiHourPivot.add(hourHand);
  amfiClockGrp.add(amfiHourPivot);

  const amfiMinPivot = new THREE.Group();
  amfiMinPivot.position.set(0, 0, 0.036);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.190, 0.005), handDarkMat);
  minHand.position.set(0, 0.078, 0);
  amfiMinPivot.add(minHand);
  amfiClockGrp.add(amfiMinPivot);

  const amfiSecPivot = new THREE.Group();
  amfiSecPivot.position.set(0, 0, 0.040);
  const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.220, 0.004), handRedMat);
  secHand.position.set(0, 0.074, 0);
  amfiSecPivot.add(secHand);
  amfiClockGrp.add(amfiSecPivot);

  const clockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 12), brassMat);
  clockPin.rotation.x = Math.PI / 2;
  clockPin.position.set(0, 0, 0.042);
  amfiClockGrp.add(clockPin);
  northWall.add(amfiClockGrp);

  function syncAmfiWallClock() {
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() * 0.001;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    amfiHourPivot.rotation.z = -(hr / 12) * Math.PI * 2;
    amfiMinPivot.rotation.z = -(min / 60) * Math.PI * 2;
    amfiSecPivot.rotation.z = -(sec / 60) * Math.PI * 2;
  }
  syncAmfiWallClock();

  // Kuzey duvarda havalandırma menfezi & alt priz kutusu
  const hvacMat = createPhysicalMat('#C8CDD4', 0.42, 0.55);
  const hvacNorth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.03), hvacMat);
  hvacNorth.position.set(3.48, 3.36, zMin + 0.02);
  northWall.add(hvacNorth);
  for (let li = -2; li <= 2; li++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.014, 0.036), darkMetal);
    slat.position.set(3.48, 3.36 + li * 0.036, zMin + 0.026);
    northWall.add(slat);
  }
  const outletPlateMat = createPhysicalMat('#ECEAE4', 0.55, 0.06);
  const nOutlet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.018), outletPlateMat);
  nOutlet.position.set(-3.45, 0.52, zMin + 0.014);
  northWall.add(nOutlet);
  [-0.032, 0.032].forEach((ox) => {
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 10), darkMetal);
    sock.rotation.x = Math.PI / 2;
    sock.position.set(-3.45 + ox, 0.52, zMin + 0.022);
    northWall.add(sock);
  });
  group.add(northWall);

  // Batı Duvarı (X = -4.20) — Kampüse bakan GENİŞ amfi penceresi
  const westWall = buildWindowWallX({
    xWall: -halfW,
    roomD: ROOM_D,
    roomH: ROOM_H,
    zMin,
    zMax,
    winZ: 0.10,
    winW: 4.40,
    winH: 1.95,
    winY: 2.22,
    wallMat,
    trimMat: walnutMat,
    glassMat,
    curtainMat: null,
    brassMat: null,
    sideSign: -1
  });
  group.add(westWall);

  // Doğu Duvarı (X = +4.20) — Akustik çıtalar, detaylı amfi çıkış kapısı, ışıklı ÇIKIŞ/EXIT tabelası & aplikler!
  const eastWall = new THREE.Group();
  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D + 0.30), acousticWallMat);
  eSlab.position.set(halfW + 0.07, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);

  // Akustik dikey ahşap duvar çıtaları (kapı dışında kalan bölümde)
  for (let az = -0.75; az <= 3.65; az += 0.32) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.026, ROOM_H - 0.30, 0.045), walnutMat);
    rib.position.set(halfW - 0.012, ROOM_H / 2, az);
    eastWall.add(rib);
  }

  // Detaylı amfi giriş/çıkış kapısı (pervaz, düz sahanlık eşiği, gözetleme camı, alt tekmelik & TEK uzun dikey çelik çekme kolu!)
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.08, 1.38), walnutMat);
  doorFrameTop.position.set(halfW - 0.02, 2.26, -1.85);
  eastWall.add(doorFrameTop);
  [-1.20, -2.50].forEach((dz) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.085, 2.26, 0.08), walnutMat);
    jamb.position.set(halfW - 0.02, 1.13, dz);
    eastWall.add(jamb);
  });
  const doorThreshold = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 1.24), hvacMat);
  doorThreshold.position.set(halfW - 0.03, 0.003, -1.85);
  eastWall.add(doorThreshold);
  const hallDoor = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.22, 1.22), oakMat);
  hallDoor.position.set(halfW - 0.015, 1.11, -1.85);
  eastWall.add(hallDoor);
  const doorVisionGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.062, 0.72, 0.24),
    createPhysicalMat('#A8C4DC', 0.14, 0.15, { opacity: 0.55, transparent: true })
  );
  doorVisionGlass.position.set(halfW - 0.020, 1.54, -1.56);
  eastWall.add(doorVisionGlass);
  const doorKickplate = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.22, 1.16), hvacMat);
  doorKickplate.position.set(halfW - 0.022, 0.13, -1.85);
  eastWall.add(doorKickplate);
  // Kapı üzerinde YALNIZCA tek bir uzun dikey mimari çekme tutacağı (kapı yüzeyine rozetle tam gömülü — 0 havada kalma!)
  const pullSteelMat = createPhysicalMat('#CFD5DE', 0.24, 0.86);
  const doorPullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 12), pullSteelMat);
  doorPullBar.position.set(halfW - 0.088, 1.14, -1.36);
  eastWall.add(doorPullBar);
  [0.84, 1.44].forEach((py) => {
    const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.011, 0.054, 10), pullSteelMat);
    standoff.rotation.z = Math.PI / 2;
    standoff.position.set(halfW - 0.064, py, -1.36);
    eastWall.add(standoff);
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), pullSteelMat);
    rosette.rotation.z = Math.PI / 2;
    rosette.position.set(halfW - 0.044, py, -1.36);
    eastWall.add(rosette);
  });

  // Işıklı gerçekçi yeşil ÇIKIŞ / EXIT tabelası (ikonlu & yazılı!)
  const exitTex = makeCanvasTex(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#0F7A48';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#D8FFE8';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    // Koşan figür kapı ikonu
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(18, 18, 34, 60);
    ctx.fillStyle = '#0F7A48';
    ctx.beginPath();
    ctx.arc(36, 30, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F7A48';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(35, 36); ctx.lineTo(32, 54); ctx.lineTo(24, 68);
    ctx.moveTo(32, 54); ctx.lineTo(43, 66);
    ctx.moveTo(26, 44); ctx.lineTo(44, 42);
    ctx.stroke();
    // Net bilingual yazı
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ÇIKIŞ · EXIT', 64, h * 0.52);
  });
  const exitCase = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.48), darkMetal);
  exitCase.position.set(halfW - 0.03, 2.50, -1.85);
  eastWall.add(exitCase);
  const exitFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.15),
    new THREE.MeshBasicMaterial({ map: exitTex })
  );
  exitFace.rotation.y = -Math.PI / 2;
  exitFace.position.set(halfW - 0.060, 2.50, -1.85);
  eastWall.add(exitFace);

  // Doğu duvarda 2 sıcak mimari duvar apliği, havalandırma menfezi & alt priz
  const sconceGlowMat = createPhysicalMat('#FFF4D6', 0.35, 0.0, { emissive: new THREE.Color('#FFDFA4'), emissiveIntensity: 0.72 });
  [-0.25, 1.95].forEach((sz) => {
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.14), darkMetal);
    sBase.position.set(halfW - 0.02, 2.52, sz);
    eastWall.add(sBase);
    const sDiff = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.20, 0.12), sconceGlowMat);
    sDiff.position.set(halfW - 0.06, 2.52, sz);
    eastWall.add(sDiff);
  });
  const hvacEast = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.62), hvacMat);
  hvacEast.position.set(halfW - 0.02, 3.36, 0.85);
  eastWall.add(hvacEast);
  const eOutlet = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.085, 0.14), outletPlateMat);
  eOutlet.position.set(halfW - 0.014, 0.52, -0.45);
  eastWall.add(eOutlet);
  group.add(eastWall);

  // Güney Duvarı (Z = +4.00)
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, ROOM_H, 0.14), acousticWallMat);
  southWall.position.set(0, ROOM_H / 2, zMax + 0.07);
  group.add(southWall);

  // --- 4 KADEMELİ GERÇEKÇİ ÜNİVERSİTE AMFİSİ SABİT KOLTUK SIRALARI (Ortak kolçaklar, katlanır mekanizma, prizli yazı masaları!) ---
  const tiers = [
    { riserY: 0.00, riserZ0: -0.70, riserZ1: 0.65, deskZ: -0.26, seatZ: 0.28 },
    { riserY: 0.34, riserZ0: 0.65, riserZ1: 1.78, deskZ: 0.90, seatZ: 1.42 },
    { riserY: 0.68, riserZ0: 1.78, riserZ1: 2.90, deskZ: 2.02, seatZ: 2.54 },
    { riserY: 1.02, riserZ0: 2.90, riserZ1: 4.00, deskZ: 3.14, seatZ: 3.64 }
  ];

  const armrestMat = createPhysicalMat('#2C2624', 0.42, 0.15);
  const penGrooveMat = createPhysicalMat('#4A3222', 0.72, 0.02);
  const stairNosingMat = createPhysicalMat('#D4C6A0', 0.38, 0.42);
  const powerStripMat = createPhysicalMat('#242830', 0.48, 0.35);

  tiers.forEach((tier, ti) => {
    if (tier.riserY > 0.01) {
      const riserD = tier.riserZ1 - tier.riserZ0;
      const riser = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.08, tier.riserY, riserD), floorMat);
      riser.position.set(0, tier.riserY * 0.5, (tier.riserZ0 + tier.riserZ1) * 0.5);
      group.add(riser);
      // Basamak kenarında kaymaz alüminyum şerit
      const riserEdge = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.10, 0.022, 0.035), stairNosingMat);
      riserEdge.position.set(0, tier.riserY - 0.01, tier.riserZ0 + 0.016);
      group.add(riserEdge);
    }

    // Sürekli kademeli amfi yazı masası (kalem oluklu meşe tabla + ön ceviz panel + masa altı priz kutuları!)
    const deskW = 6.24;
    const deskX = -0.35;
    const deskTopY = tier.riserY + 0.76;
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(deskW, 0.05, 0.48), oakMat);
    deskTop.position.set(deskX, deskTopY, tier.deskZ);
    group.add(deskTop);

    // Masa üstü ön kenarda girintili kalem oluğu şeridi
    const penGroove = new THREE.Mesh(new THREE.BoxGeometry(deskW - 0.14, 0.008, 0.024), penGrooveMat);
    penGroove.position.set(deskX, deskTopY + 0.024, tier.deskZ - 0.175);
    group.add(penGroove);

    const modesty = new THREE.Mesh(new THREE.BoxGeometry(deskW, 0.40, 0.035), walnutMat);
    modesty.position.set(deskX, deskTopY - 0.23, tier.deskZ - 0.21);
    group.add(modesty);

    // Çelik masa ayakları + taban flanşları
    [-3.32, -1.35, 0.65, 2.62].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.74, 0.052), darkMetal);
      leg.position.set(lx, tier.riserY + 0.37, tier.deskZ - 0.06);
      group.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.24), darkMetal);
      foot.position.set(lx, tier.riserY + 0.009, tier.deskZ - 0.02);
      group.add(foot);
    });

    // Öğrenci sıraları altında yerleşik güç/priz modülleri (her 2 koltukta bir)
    [-2.66, -1.12, 0.42, 1.96].forEach((px) => {
      const pMod = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.046, 0.028), powerStripMat);
      pMod.position.set(px, deskTopY - 0.09, tier.deskZ - 0.18);
      group.add(pMod);
    });

    // 8 SABİT ÜNİVERSİTE AMFİ KOLTUĞU: zemine cıvatalı 9 ortak çelik dikme + ortak kolçaklar + katlanır menteşe + ahşap dış sırt kabuğu!
    const seatSpacing = 0.77;
    const firstSeatX = -3.05;
    // 9 ortak zemin dikmesi & paylaşılan ergonomik kolçak
    for (let pi = 0; pi <= 8; pi++) {
      const px = firstSeatX - seatSpacing * 0.5 + pi * seatSpacing;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.61, 0.062), darkMetal);
      post.position.set(px, tier.riserY + 0.305, tier.seatZ + 0.02);
      group.add(post);
      const floorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.016, 0.24), darkMetal);
      floorPlate.position.set(px, tier.riserY + 0.008, tier.seatZ + 0.02);
      group.add(floorPlate);
      // Paylaşılan ergonomik kolçak
      const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.032, 0.33), armrestMat);
      armRest.position.set(px, tier.riserY + 0.625, tier.seatZ + 0.01);
      group.add(armRest);
      // Katlanır oturak yan pivot bağlantısı
      const pivotHub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.072, 10), darkMetal);
      pivotHub.rotation.z = Math.PI / 2;
      pivotHub.position.set(px, tier.riserY + 0.412, tier.seatZ + 0.08);
      group.add(pivotHub);
    }

    // 8 konturlu döşemeli amfi koltuğu (Tier 0 oturma üstü = 0.448m -> öğrencinin kalçası ve yere düz basan ayaklarıyla %100 uyumlu!)
    for (let si = 0; si < 8; si++) {
      const sx = firstSeatX + si * seatSpacing;
      const seatY = tier.riserY + 0.416; // +0.032 yarım kalınlık -> oturma üst yüzeyi = tier.riserY + 0.448m!
      const sPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.064, 0.40), seatMat);
      sPad.position.set(sx, seatY, tier.seatZ);
      group.add(sPad);
      // Ön kenar yuvarlak şelale diz desteği
      const frontRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 10), seatMat);
      frontRoll.rotation.z = Math.PI / 2;
      frontRoll.position.set(sx, seatY, tier.seatZ - 0.198);
      group.add(frontRoll);
      // Oturak altı ahşap kontrplak taban kabuğu (gerçek konferans/amfi koltuğu detayı!)
      const underPan = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.016, 0.39), walnutMat);
      underPan.position.set(sx, seatY - 0.036, tier.seatZ);
      group.add(underPan);

      // Hafif geri eğimli (0.14 rad) konturlu kumaş sırtlık + arka ceviz koruma kabuğu
      const backGrp = new THREE.Group();
      backGrp.position.set(sx, seatY + 0.27, tier.seatZ + 0.205);
      backGrp.rotation.x = 0.14;
      const sBackCushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.048), seatMat);
      backGrp.add(sBackCushion);
      const sBackShell = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.47, 0.018), walnutMat);
      sBackShell.position.set(0, 0, 0.032);
      backGrp.add(sBackShell);
      const sTopCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 10), walnutMat);
      sTopCrest.rotation.z = Math.PI / 2;
      sTopCrest.position.set(0, 0.232, 0.008);
      backGrp.add(sTopCrest);
      group.add(backGrp);
    }

    // Yan koridor amfi basamakları + kaymaz burun şeridi
    if (ti > 0) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.17, 0.36), walnutMat);
      step.position.set(3.46, tier.riserY - 0.085, tier.riserZ0 - 0.14);
      group.add(step);
      const sNose = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.018, 0.028), stairNosingMat);
      sNose.position.set(3.46, tier.riserY - 0.002, tier.riserZ0 - 0.305);
      group.add(sNose);
    }
  });

  // === GERÇEK ZAMANLI ORGANİK EL YAZISI, 2 SAYFALI (SOL+SAĞ) KOORDİNAT KİLİDİ & 3-KANVASLI SAYFA ÇEVİRME ===
  // Tahtadaki 4 ders konusuyla birebir uyumlu 2 tam çift-sayfa yayılımı (her yayılımda 3 SOL + 3 SAĞ = 6 satır!)
  const NOTEBOOK_SPREADS = [
    {
      leftTitle: 'MAT-201 · Sayfa 1 (Analiz)',
      rightTitle: 'Sayfa 2 · Uygulama',
      lines: [
        { page: 'L', topicIdx: 0, x0: 22, y: 80,  text: "1) f'(x) = lim(h→0) [f(x+h)−f(x)]/h", col: '#18345E', sub: '→ Teğet eğimi (h → 0)' },
        { page: 'L', topicIdx: 0, x0: 22, y: 168, text: 'd/dx (x³) = 3x²',                      col: '#18345E', sub: '→ Kuvvet kuralı örneği' },
        { page: 'L', topicIdx: 1, x0: 22, y: 256, text: '2) ∫₀^∞ e^(−x²) dx = √π / 2',          col: '#18345E', sub: '→ Gauss çan integrali' },
        { page: 'R', topicIdx: 1, x0: 274, y: 80,  text: 'I² = ∬ e^(−r²) r dr dθ',              col: '#1B4B42', sub: '→ Kutupsal dönüşüm ✓' },
        { page: 'R', topicIdx: 1, x0: 274, y: 168, text: 'Alan = √π / 2 ≈ 0,886',               col: '#18345E', sub: '→ Sürekli çan eğrisi' },
        { page: 'R', topicIdx: 0, x0: 274, y: 256, text: 'Türevli ⇒ Süreklidir',                col: '#5B342E', sub: '→ Stewart, Böl. 2.8 ✓' }
      ]
    },
    {
      leftTitle: 'MAT-201 · Sayfa 3 (Cebir)',
      rightTitle: 'Sayfa 4 · İspatlar',
      lines: [
        { page: 'L', topicIdx: 2, x0: 22, y: 80,  text: '3) A·v = λ·v   (v ≠ 0)',              col: '#18345E', sub: '→ Özdeğer ve özvektör' },
        { page: 'L', topicIdx: 2, x0: 22, y: 168, text: 'det(A − λI) = 0',                      col: '#18345E', sub: '→ Karakteristik denklem' },
        { page: 'L', topicIdx: 3, x0: 22, y: 256, text: '4) ∀ε>0, ∃δ>0: 0<|x−c|<δ',             col: '#18345E', sub: '⇒ |f(x) − L| < ε' },
        { page: 'R', topicIdx: 2, x0: 274, y: 80,  text: 'İz(A) = Σ λᵢ',                        col: '#1B4B42', sub: '→ Köşegen toplamı' },
        { page: 'R', topicIdx: 2, x0: 274, y: 168, text: 'det(A) = Π λᵢ',                       col: '#18345E', sub: '→ Özdeğer çarpımı' },
        { page: 'R', topicIdx: 3, x0: 274, y: 256, text: 'e^(iπ) + 1 = 0  (Q.E.D.)',            col: '#7E3430', sub: '→ Euler özdeşliği ✓' }
      ]
    }
  ];

  const noteCanvas = document.createElement('canvas');
  noteCanvas.width = 512;
  noteCanvas.height = 360;
  const noteCtx = noteCanvas.getContext('2d');
  const noteTex = new THREE.CanvasTexture(noteCanvas);
  noteTex.colorSpace = THREE.SRGBColorSpace;
  noteTex.anisotropy = 4;

  // Çevrilen sayfanın ÖN yüzü (sağ sayfanın canlı kopyası!) ve ARKA yüzü (sonraki yayılımın temiz sol sayfası!)
  const turnFrontCanvas = document.createElement('canvas');
  turnFrontCanvas.width = 256;
  turnFrontCanvas.height = 360;
  const turnFrontCtx = turnFrontCanvas.getContext('2d');
  const turnFrontTex = new THREE.CanvasTexture(turnFrontCanvas);
  turnFrontTex.colorSpace = THREE.SRGBColorSpace;
  turnFrontTex.anisotropy = 4;

  const turnBackCanvas = document.createElement('canvas');
  turnBackCanvas.width = 256;
  turnBackCanvas.height = 360;
  const turnBackCtx = turnBackCanvas.getContext('2d');
  const turnBackTex = new THREE.CanvasTexture(turnBackCanvas);
  turnBackTex.colorSpace = THREE.SRGBColorSpace;
  turnBackTex.anisotropy = 4;
  // BackSide 180° sola katlandığında metin soldan sağa DÜZ okunsun diye yatay UV düzeltmesi!
  turnBackTex.wrapS = THREE.RepeatWrapping;
  turnBackTex.repeat.x = -1;
  turnBackTex.offset.x = 1;

  function hwRand(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return (s - Math.floor(s)) * 2 - 1;
  }

  function drawSinglePageBg(ctx, w, h, side = 'L', offsetX = 0) {
    ctx.fillStyle = '#FDF9F0';
    ctx.fillRect(offsetX, 0, w, h);
    ctx.strokeStyle = 'rgba(110, 145, 185, 0.19)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 18) {
      ctx.beginPath(); ctx.moveTo(offsetX + x, 0); ctx.lineTo(offsetX + x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 18) {
      ctx.beginPath(); ctx.moveTo(offsetX, y); ctx.lineTo(offsetX + w, y); ctx.stroke();
    }
    // Kırmızı marj çizgisi (her iki sayfanın sol kenarında!)
    ctx.strokeStyle = 'rgba(204, 86, 82, 0.30)';
    ctx.lineWidth = 1.5;
    const marginX = side === 'L' ? offsetX + 14 : offsetX + 12;
    ctx.beginPath(); ctx.moveTo(marginX, 0); ctx.lineTo(marginX, h); ctx.stroke();
  }

  function drawSpiralFoldShadow(ctx, w, h) {
    const fold = ctx.createLinearGradient(w / 2 - 14, 0, w / 2 + 14, 0);
    fold.addColorStop(0, 'rgba(60,45,30,0)');
    fold.addColorStop(0.5, 'rgba(60,45,30,0.22)');
    fold.addColorStop(1, 'rgba(60,45,30,0)');
    ctx.fillStyle = fold;
    ctx.fillRect(w / 2 - 14, 0, 28, h);
  }

  /**
   * Harf harf doğal insan el yazısı çizer (satır dalgalanması, mikro eğim, doğal harf aralığı)
   * ve o an yazılan en son harfin TAM (tipPx, tipPy) kanvas piksel koordinatını döndürür!
   */
  function drawHandwrittenText(ctx, text, x0, y0, revealFrac, color, fontSize, seed, maxWidth = 224) {
    const chars = [...text];
    if (chars.length === 0) return { tipPx: x0, tipPy: y0 };
    const r = THREE.MathUtils.clamp(revealFrac, 0, 1);

    ctx.font = `italic 600 ${fontSize}px "Segoe Print", "Bradley Hand", "Comic Sans MS", Georgia, cursive`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // Genişliği sayfa sınırlarına sığdır (taşma veya üst üste binme önlenir!)
    let totalW = 0;
    const widths = chars.map((ch, idx) => {
      const w = ctx.measureText(ch).width + hwRand(seed + idx * 7) * 0.45;
      totalW += w;
      return w;
    });
    const fitScale = totalW > maxWidth ? maxWidth / totalW : 1.0;

    if (r <= 0.002) {
      return { tipPx: x0, tipPy: y0 - fontSize * 0.12 };
    }

    const exactPos = r * chars.length;
    const fullCount = Math.floor(exactPos);
    const partial = exactPos - fullCount;

    let cx = x0;
    let tipPx = x0;
    let tipPy = y0 - fontSize * 0.12;

    ctx.fillStyle = color;
    for (let i = 0; i < chars.length; i++) {
      const cw = widths[i] * fitScale;
      const baseWave = Math.sin(i * 0.48 + seed * 0.7) * 1.15 + hwRand(seed + i * 13) * 0.75;
      const py = y0 + baseWave;

      if (i < fullCount) {
        const tilt = -0.045 + hwRand(seed + i * 19) * 0.045;
        const scY = 0.96 + hwRand(seed + i * 29) * 0.045;
        ctx.save();
        ctx.translate(cx, py);
        ctx.rotate(tilt);
        ctx.scale(fitScale, scY);
        ctx.fillText(chars[i], 0, 0);
        ctx.restore();
        cx += cw;
        tipPx = cx;
        tipPy = py - fontSize * 0.14;
      } else if (i === fullCount && partial > 0.01) {
        const tilt = -0.045 + hwRand(seed + i * 19) * 0.045;
        const scY = 0.96 + hwRand(seed + i * 29) * 0.045;
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - 2, py - fontSize * 1.25, Math.max(1.5, cw * partial + 2), fontSize * 1.75);
        ctx.clip();
        ctx.translate(cx, py);
        ctx.rotate(tilt);
        ctx.scale(fitScale, scY);
        ctx.fillText(chars[i], 0, 0);
        ctx.restore();
        tipPx = cx + cw * partial;
        tipPy = py - fontSize * 0.14;
        break;
      } else {
        break;
      }
    }
    return { tipPx, tipPy };
  }

  function drawHandwrittenTitle(ctx, title, x0, y0, seed) {
    drawHandwrittenText(ctx, title, x0, y0, 1.0, '#244A75', 14.5, seed, 224);
    ctx.strokeStyle = 'rgba(36, 74, 117, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + 6);
    ctx.quadraticCurveTo(x0 + 102, y0 + 7.5, x0 + 210, y0 + 5.5);
    ctx.stroke();
  }

  // Tek kaynaklı koordinat dönüşümü: defter kanvas pikseli (px, py) -> studentNoteGrp yerel 3B kağıt yüzeyi!
  function canvasPxToNoteLocal(px, py, outVec) {
    outVec.set(
      (px / 512 - 0.5) * 0.44,
      0.0176,
      (py / 360 - 0.5) * 0.285
    );
    return outVec;
  }

  // Verilen satır ve ilerleme oranına (0..1) göre kalem ucunun tam piksel konumunu hesaplar ve defteri günceller!
  function redrawMathNotebook(spIdx, completedLines, activeLineIdx, activeFrac) {
    const ctx = noteCtx;
    const sp = NOTEBOOK_SPREADS[spIdx % NOTEBOOK_SPREADS.length];
    drawSinglePageBg(ctx, 256, 360, 'L', 0);
    drawSinglePageBg(ctx, 256, 360, 'R', 256);
    drawSpiralFoldShadow(ctx, 512, 360);

    drawHandwrittenTitle(ctx, sp.leftTitle, 20, 32, spIdx * 31 + 3);
    drawHandwrittenTitle(ctx, sp.rightTitle, 274, 32, spIdx * 31 + 17);

    let activeTip = { tipPx: 22, tipPy: 78 };

    sp.lines.forEach((ln, li) => {
      let reveal = 0;
      if (li < completedLines) reveal = 1;
      else if (li === activeLineIdx) reveal = THREE.MathUtils.clamp(activeFrac, 0, 1);

      const mainSeed = spIdx * 100 + li * 17 + 5;
      const subSeed = spIdx * 100 + li * 17 + 91;

      if (reveal <= 0.002) {
        if (li === activeLineIdx) activeTip = { tipPx: ln.x0, tipPy: ln.y - 2 };
        return;
      }

      // 0.00..0.68 ana denklem satırı, 0.72..1.00 alt açıklama notu (0.68..0.72 arası kalem satırbaşına kalkıp geçer!)
      const mainFrac = THREE.MathUtils.clamp(reveal / 0.68, 0, 1);
      const subFrac = THREE.MathUtils.clamp((reveal - 0.72) / 0.28, 0, 1);

      const mainPos = drawHandwrittenText(ctx, ln.text, ln.x0, ln.y, mainFrac, ln.col, 13.8, mainSeed, 218);
      const subPos = subFrac > 0.002
        ? drawHandwrittenText(ctx, ln.sub, ln.x0 + 8, ln.y + 24, subFrac, '#6A4134', 11.4, subSeed, 210)
        : { tipPx: ln.x0 + 8, tipPy: ln.y + 22 };

      if (li === activeLineIdx) {
        if (reveal <= 0.68) {
          activeTip = mainPos;
        } else if (reveal < 0.72) {
          const hop = (reveal - 0.68) / 0.04;
          activeTip = {
            tipPx: THREE.MathUtils.lerp(mainPos.tipPx, ln.x0 + 8, hop),
            tipPy: THREE.MathUtils.lerp(mainPos.tipPy, ln.y + 22, hop)
          };
        } else {
          activeTip = subPos;
        }
      }
    });

    noteTex.needsUpdate = true;
    return activeTip;
  }

  // Sayfa çevirme başlamadan HEMEN ÖNCE:
  //  1) Sağ sayfadaki gerçek el yazılarını çevrilen yaprağın ÖN yüzüne (turnFrontCanvas) kopyalar
  //  2) Sonraki yayılımın temiz SOL sayfasını çevrilen yaprağın ARKA yüzüne (turnBackCanvas) çizer
  //  3) Alttaki defterin YALNIZCA SAĞ yarısını sonraki yayılımın temiz sağ sayfasıyla yeniler (sol yarısı aynen korunur!)
  function prepareTurnPageTextures(curSpIdx) {
    const nextSpIdx = (curSpIdx + 1) % NOTEBOOK_SPREADS.length;
    const nextSp = NOTEBOOK_SPREADS[nextSpIdx];

    // 1. ÖN YÜZ: Sağ sayfadaki tüm gerçek yazılar sayfa kağıdına sabitlenmiş olarak birlikte döner!
    turnFrontCtx.clearRect(0, 0, 256, 360);
    turnFrontCtx.drawImage(noteCanvas, 256, 0, 256, 360, 0, 0, 256, 360);
    turnFrontTex.needsUpdate = true;

    // 2. ARKA YÜZ: Sonraki yayılımın tertemiz yeni SOL sayfası (eski notlardan hiçbir sızıntı yok!)
    drawSinglePageBg(turnBackCtx, 256, 360, 'L', 0);
    drawHandwrittenTitle(turnBackCtx, nextSp.leftTitle, 20, 32, nextSpIdx * 31 + 3);
    turnBackTex.needsUpdate = true;

    // 3. ALTTAKİ DEFTERİN SAĞ YARISI: Çevrilen sayfa kalktıkça alttan yeni boş sağ sayfa ortaya çıkar!
    noteCtx.save();
    noteCtx.beginPath();
    noteCtx.rect(256, 0, 256, 360);
    noteCtx.clip();
    drawSinglePageBg(noteCtx, 256, 360, 'R', 256);
    drawHandwrittenTitle(noteCtx, nextSp.rightTitle, 274, 32, nextSpIdx * 31 + 17);
    noteCtx.restore();
    drawSpiralFoldShadow(noteCtx, 512, 360);
    noteTex.needsUpdate = true;
  }

  let liveTipPx = { tipPx: 22, tipPy: 78 };
  liveTipPx = redrawMathNotebook(0, 0, 0, 0.08);

  // Defter HEM öğrenciye (-Z'ye bakan) HEM kameramıza %100 DÜZ okunacak yönde!
  const studentNoteGrp = new THREE.Group();
  studentNoteGrp.position.set(0.04, 0.792, -0.19);
  studentNoteGrp.rotation.y = -0.06;
  const snCover = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.30), createPhysicalMat('#2C4462', 0.72));
  studentNoteGrp.add(snCover);
  const snPages = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.014, 0.285),
    createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: noteTex })
  );
  snPages.position.set(0, 0.010, 0);
  studentNoteGrp.add(snPages);

  // Spiral cilt telleri
  for (let ri = -4; ri <= 4; ri++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 6, 10), darkMetal);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, 0.017, ri * 0.028);
    studentNoteGrp.add(ring);
  }

  // FİZİKSEL ESNEK 3B BÜKÜLEN ÇİFT-YÜZLÜ DEFTER SAYFASI (14x6 segment — yazılar bükülen kâğıtla birebir birlikte döner!)
  const mathTurnPivot = new THREE.Group();
  mathTurnPivot.position.set(0, 0.0188, 0);
  const MP_W = 0.218;
  const MP_D = 0.282;
  const mathTurnLeafGeo = new THREE.PlaneGeometry(MP_W, MP_D, 14, 6);
  const mpPos = mathTurnLeafGeo.attributes.position;
  const mpBaseS = new Float32Array(mpPos.count);
  const mpBaseV = new Float32Array(mpPos.count);
  for (let i = 0; i < mpPos.count; i++) {
    mpBaseS[i] = (mpPos.getX(i) + MP_W * 0.5) / MP_W;
    mpBaseV[i] = (mpPos.getY(i) + MP_D * 0.5) / MP_D;
  }
  const mathTurnLeafFront = new THREE.Mesh(
    mathTurnLeafGeo,
    createPhysicalMat('#FFFFFF', 0.86, 0.0, {
      map: turnFrontTex,
      side: THREE.FrontSide,
      emissive: new THREE.Color('#3B352C'),
      emissiveMap: turnFrontTex,
      emissiveIntensity: 0.24
    })
  );
  const mathTurnLeafBack = new THREE.Mesh(
    mathTurnLeafGeo,
    createPhysicalMat('#FFFFFF', 0.86, 0.0, {
      map: turnBackTex,
      side: THREE.BackSide,
      emissive: new THREE.Color('#3B352C'),
      emissiveMap: turnBackTex,
      emissiveIntensity: 0.24
    })
  );
  mathTurnPivot.add(mathTurnLeafFront);
  mathTurnPivot.add(mathTurnLeafBack);
  mathTurnPivot.visible = false;
  studentNoteGrp.add(mathTurnPivot);
  group.add(studentNoteGrp);

  function updateMathFlexPage(uRaw, outCornerNoteLocal = null) {
    const u = THREE.MathUtils.clamp(uRaw, 0, 1);
    const archSin = Math.sin(u * Math.PI);
    for (let i = 0; i < mpPos.count; i++) {
      const s = mpBaseS[i];
      const v = mpBaseV[i]; // UV v=1 üst kenar (-Z, başlık), v=0 öğrenciye yakın alt kenar (+Z)!
      const nearAmt = 1.0 - v;
      // Alt-sağ köşe (nearAmt = 1, s = 1) önce esnekçe kalkar, üst kenar hafif geriden doğal kıvrımla gelir!
      const cornerLead = 0.14 * archSin * nearAmt * Math.pow(s, 1.15);
      const uLocal = THREE.MathUtils.clamp(u + cornerLead - 0.04 * archSin * v * s, 0, 1);
      const ang = uLocal * Math.PI;
      const r = s * MP_W;
      const bowY = archSin * Math.sin(s * Math.PI) * 0.025 * (0.72 + 0.28 * nearAmt) + archSin * s * 0.004;
      mpPos.setXYZ(
        i,
        Math.cos(ang) * r,
        Math.sin(ang) * r + bowY,
        (0.5 - v) * MP_D
      );
    }
    mpPos.needsUpdate = true;
    mathTurnLeafGeo.computeVertexNormals();

    if (outCornerNoteLocal) {
      const s = 0.88;
      const v = 0.20; // nearAmt = 0.80 -> öğrenciye yakın alt-sağ köşe (+Z)
      const nearAmt = 1.0 - v;
      const cornerLead = 0.14 * archSin * nearAmt * Math.pow(s, 1.15);
      const uLocal = THREE.MathUtils.clamp(u + cornerLead - 0.04 * archSin * v * s, 0, 1);
      const ang = uLocal * Math.PI;
      const r = s * MP_W;
      const bowY = archSin * Math.sin(s * Math.PI) * 0.025 * (0.72 + 0.28 * nearAmt) + archSin * s * 0.004;
      outCornerNoteLocal.set(
        Math.cos(ang) * r,
        0.019 + Math.sin(ang) * r + bowY,
        (0.5 - v) * MP_D
      );
    }
  }
  updateMathFlexPage(0);

  // === GERÇEK YAYIMLANMIŞ DERS KİTABI: James Stewart, Daniel K. Clegg, Saleem Watson — "Calculus: Early Transcendentals" (9th Ed., Cengage) ===
  // Tahtadaki MAT-201 Analiz & Türev-İntegral konularıyla birebir örtüşen, bibliyografisi doğrulanmış özgün akademik kapaklı 3B ciltli kitap!
  const calcCoverTex = makeCanvasTex(384, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#0D2342');
    bg.addColorStop(0.55, '#163B6B');
    bg.addColorStop(1.0, '#0E294D');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Üst ve alt altın akademik şeritler
    ctx.fillStyle = '#D9A74A';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(28, 178, w - 56, 3);
    ctx.fillRect(0, h - 10, w, 10);

    // İnce koordinat ızgarası & parametrik integral/Gauss eğrisi özgün kapak grafiği
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 194, 248, 0.16)';
    ctx.lineWidth = 1;
    for (let gx = 36; gx <= w - 36; gx += 26) {
      ctx.beginPath(); ctx.moveTo(gx, 200); ctx.lineTo(gx, 368); ctx.stroke();
    }
    for (let gy = 200; gy <= 368; gy += 24) {
      ctx.beginPath(); ctx.moveTo(36, gy); ctx.lineTo(w - 36, gy); ctx.stroke();
    }
    // Eğri altı alan dolgusu (integral gösterimi)
    ctx.fillStyle = 'rgba(217, 167, 74, 0.22)';
    ctx.beginPath();
    ctx.moveTo(54, 344);
    for (let px = 0; px <= 276; px += 4) {
      const u = (px - 138) / 62;
      const gy = Math.exp(-u * u) * 116;
      ctx.lineTo(54 + px, 344 - gy);
    }
    ctx.lineTo(330, 344);
    ctx.closePath();
    ctx.fill();

    // Ana parlak altın çan eğrisi + teğet doğrusu
    ctx.strokeStyle = '#F2C56D';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let px = 0; px <= 276; px += 4) {
      const u = (px - 138) / 62;
      const gy = Math.exp(-u * u) * 116;
      if (px === 0) ctx.moveTo(54 + px, 344 - gy);
      else ctx.lineTo(54 + px, 344 - gy);
    }
    ctx.stroke();

    ctx.strokeStyle = '#7FD4FF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(76, 304);
    ctx.lineTo(222, 202);
    ctx.stroke();

    // Küçük integral sembolü motifi
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.font = 'italic 58px Georgia, serif';
    ctx.fillText('∫', 42, 260);
    ctx.restore();

    // Doğrulanmış bibliyografik başlık & yazar tipografisi
    ctx.fillStyle = '#E6BA62';
    ctx.font = 'bold 17px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NINTH EDITION', 30, 48);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 54px Georgia, "Times New Roman", serif';
    ctx.fillText('CALCULUS', 28, 114);

    ctx.fillStyle = '#CBE3FA';
    ctx.font = 'italic 24px Georgia, "Times New Roman", serif';
    ctx.fillText('Early Transcendentals', 30, 152);

    ctx.fillStyle = '#F4F7FA';
    ctx.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('James Stewart · Daniel K. Clegg', 30, 412);
    ctx.fillText('Saleem Watson', 30, 438);

    ctx.fillStyle = '#D9A74A';
    ctx.font = 'bold 15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('CENGAGE', 30, 480);
    ctx.fillStyle = 'rgba(210, 226, 244, 0.68)';
    ctx.font = '12px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('ISBN 978-1-337-61392-7', w - 28, 480);
  });

  // Kitap sırtı yatay (Z=0.288m geniş × Y=0.040m yüksek) -> doku birebir YATAY (512×96) çizilir, 0 esneme/bozulma!
  const calcSpineTex = makeCanvasTex(512, 96, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#133158');
    g.addColorStop(0.5, '#0E2646');
    g.addColorStop(1.0, '#091A32');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Baş ve son altın cilt şeritleri + ince çerçeve çizgisi
    ctx.fillStyle = '#D9A74A';
    ctx.fillRect(22, 0, 8, h);
    ctx.fillRect(w - 30, 0, 8, h);
    ctx.fillRect(36, 8, w - 72, 2);
    ctx.fillRect(36, h - 10, w - 72, 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Georgia, "Times New Roman", serif';
    ctx.fillText('CALCULUS · Early Transcendentals', w * 0.5, h * 0.38);

    ctx.fillStyle = '#E6BA62';
    ctx.font = '600 15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('STEWART · CLEGG · WATSON   |   9th Ed. · CENGAGE', w * 0.5, h * 0.72);
  });

  const calcPagesEdgeTex = makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#F6F0E3';
    ctx.fillRect(0, 0, w, h);
    for (let y = 2; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 118, 98, 0.30)' : 'rgba(170, 158, 136, 0.16)';
      ctx.fillRect(0, y, w, 1);
    }
  });

  const calcBookGrp = new THREE.Group();
  // Tier 0 masa üstü y = 0.785 -> kitap alt kapağı tam masa yüzeyinde, kapak/sırt/sayfa blokları 0 çakışmayla birleşir!
  calcBookGrp.position.set(-0.49, 0.785, -0.21);
  calcBookGrp.rotation.y = 0.16;

  const bookNavyMat = createPhysicalMat('#102848', 0.48, 0.06);
  const bookFrontMat = createPhysicalMat('#FFFFFF', 0.40, 0.06, { map: calcCoverTex, clearcoat: 0.28, clearcoatRoughness: 0.36 });
  const bookSpineMat = createPhysicalMat('#FFFFFF', 0.44, 0.06, { map: calcSpineTex });
  const bookPageEdgeMat = createPhysicalMat('#FFFFFF', 0.86, 0.0, { map: calcPagesEdgeTex });

  // Arka ve ön sert kapak: x ∈ [-0.112, +0.116] (sırtla x = -0.112'de tam uç uca birleşir -> 0 içe geçme!)
  const backBoard = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.004, 0.288), bookNavyMat);
  backBoard.position.set(0.002, 0.002, 0);
  calcBookGrp.add(backBoard);

  // Sayfa bloğu: kapakların arasında y ∈ [0.004, 0.036] ve üç kenardan 3-6mm içeride doğal taşma payıyla durur!
  const pageBlock = new THREE.Mesh(new THREE.BoxGeometry(0.218, 0.032, 0.276), bookPageEdgeMat);
  pageBlock.position.set(0.001, 0.020, 0);
  calcBookGrp.add(pageBlock);

  const frontBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.228, 0.004, 0.288),
    [bookNavyMat, bookNavyMat, bookFrontMat, bookNavyMat, bookNavyMat, bookNavyMat]
  );
  frontBoard.position.set(0.002, 0.038, 0);
  calcBookGrp.add(frontBoard);

  // Kitap sırtı: x ∈ [-0.120, -0.112], y ∈ [0.000, 0.040] -> -X dış yüzünde 512×96 yatay sırt dokusu %100 net!
  const bookSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.040, 0.288),
    [bookNavyMat, bookSpineMat, bookNavyMat, bookNavyMat, bookNavyMat, bookNavyMat]
  );
  bookSpine.position.set(-0.116, 0.020, 0);
  calcBookGrp.add(bookSpine);
  group.add(calcBookGrp);

  // === 2. KARAKTER: ÖZEL DERS ANLATAN ÖĞRETMEN (1 KIZ + 1 ERKEK DENGELİ ÇİFT + DOĞAL IK ÇUBUK KULLANIMI!) ===
  // Öğrenci erkekse kadın eğitmen, öğrenci kadınsa erkek eğitmen görünür -> sınıfta her zaman 1 Kız + 1 Erkek dengesi!
  const glassFrameMat = createPhysicalMat('#22242A', 0.3, 0.7);
  const ptrWoodMat = createPhysicalMat('#DEC082', 0.45);
  const ptrTipMat = createPhysicalMat('#C8443C', 0.4);

  function createMathTutor({ gender, coatHex, pantsHex, hairHex }) {
    const tChar = buildBackgroundPassenger({ gender, coatHex, pantsHex, hairHex });
    [-0.054, 0.054].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0045, 8, 18), glassFrameMat);
      rim.position.set(gx, 0.012, 0.162);
      tChar.parts.headCenter.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.0045, 0.0045), glassFrameMat);
    bridge.position.set(0, 0.014, 0.164);
    tChar.parts.headCenter.add(bridge);

    // Gerçekçi ahşap ders anlatım çubuğu: DOĞRUDAN öğretmenin sağ el avucuna (hand) bağlı -> 0 kopukluk / 0 ters tutuş!
    const stickGrp = new THREE.Group();
    const ptrHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.010, 0.11, 8), walnutMat);
    ptrHandle.position.set(0, -0.015, 0);
    stickGrp.add(ptrHandle);
    const ptrShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0082, 0.48, 8), ptrWoodMat);
    ptrShaft.position.set(0, -0.295, 0);
    stickGrp.add(ptrShaft);
    const ptrTip = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), ptrTipMat);
    ptrTip.position.set(0, -0.54, 0);
    stickGrp.add(ptrTip);
    stickGrp.position.set(0.004, -0.030, 0.022);
    stickGrp.rotation.set(-0.22, 0, -0.06);
    tChar.parts.rightArm.hand.add(stickGrp);
    tChar.pointerStickGrp = stickGrp;

    tChar.root.position.set(-0.62, 0.16, -2.15);
    group.add(tChar.root);
    return tChar;
  }

  const tutorMale = createMathTutor({
    gender: 'male',
    coatHex: '#7A3E48',
    pantsHex: '#2B3340',
    hairHex: '#2B201A'
  });
  const tutorFemale = createMathTutor({
    gender: 'female',
    coatHex: '#3B6E68',
    pantsHex: '#2D3442',
    hairHex: '#42281E'
  });
  tutorMale.root.visible = false;
  tutorFemale.root.visible = true;

  // === CANLI DERS, 2-SAYFA YAZMA, SAYFA ÇEVİRME & ÖĞRETMEN DURUM MAKİNESİ ===
  let smoothLookDown = 0;
  let smoothWriteYaw = 0;
  let spreadIdx = 0;
  let currentLineIdx = 0;
  let lineWriteFrac = 0;
  let linePhase = 'writing'; // 'writing' | 'returning' | 'turning'
  let subPhaseT = 0;
  let pageTurnPrepared = false;
  let pageTurnSwapped = false;
  let lastInkRedraw = -1;

  const _mathRightRaw = new THREE.Vector3(-0.18, 0.891, -0.17);
  const _mathRightSmooth = new THREE.Vector3(-0.18, 0.891, -0.17);
  const _mathLeftRaw = new THREE.Vector3(0.20, 0.822, -0.10);
  const _mathLeftSmooth = new THREE.Vector3(0.20, 0.822, -0.10);
  const _mathPoleR = new THREE.Vector3(0.52, -0.68, -0.52);
  const _mathPoleL = new THREE.Vector3(-0.48, -0.72, -0.52);
  const _turnCornerLocal = new THREE.Vector3();
  const _desiredTipScene = new THREE.Vector3();
  const _returnStartTipScene = new THREE.Vector3();
  const _returnEndTipScene = new THREE.Vector3();
  const _actualTipScene = new THREE.Vector3();
  const _actualWristScene = new THREE.Vector3();
  const _wristFromTip = new THREE.Vector3(-0.042, 0.082, 0.098);
  const _tipErr = new THREE.Vector3();
  const _lockedWristTarget = new THREE.Vector3();

  // Öğretmen el hedefleri GÖVDE-YEREL (tutor-local) uzayda sönümlenir -> 118° dönüşte 0 kol bükülmesi / 0 gövde çakışması!
  const _tutorLocalR = new THREE.Vector3(0.20, 1.48, 0.36);
  const _tutorLocalL = new THREE.Vector3(-0.23, 1.02, 0.17);
  const _tutorSmoothLocalR = new THREE.Vector3(0.20, 1.48, 0.36);
  const _tutorSmoothLocalL = new THREE.Vector3(-0.23, 1.02, 0.17);
  const _tBoardLocalR = new THREE.Vector3();
  const _tBoardLocalL = new THREE.Vector3(-0.23, 1.02, 0.17);
  const _tTalkLocalR = new THREE.Vector3();
  const _tTalkLocalL = new THREE.Vector3();
  const _tutorHandScene = new THREE.Vector3();
  const _tutorLeftScene = new THREE.Vector3();
  const _tutorPoleR = new THREE.Vector3(0.56, -0.72, -0.46);
  const _tutorPoleL = new THREE.Vector3(-0.56, -0.76, -0.45);
  let smoothTutorEase = 0;

  // Tahtadaki 4 ders denkleminin tam Y yüksekliği (hoca çubuğuyla tam o satırı gösterir!)
  const BOARD_EQ_Y = [2.26, 1.98, 1.70, 1.42];

  function pxToSceneTip(px, py, outScene) {
    canvasPxToNoteLocal(px, py, outScene);
    studentNoteGrp.updateMatrixWorld(true);
    studentNoteGrp.localToWorld(outScene);
    group.worldToLocal(outScene);
    return outScene;
  }

  return {
    group,
    reset() {
      smoothLookDown = 0;
      smoothWriteYaw = 0;
      smoothTutorEase = 0;
      spreadIdx = 0;
      currentLineIdx = 0;
      lineWriteFrac = 0;
      linePhase = 'writing';
      subPhaseT = 0;
      pageTurnPrepared = false;
      pageTurnSwapped = false;
      lastInkRedraw = -1;
      mathTurnPivot.visible = false;
      updateMathFlexPage(0);
      liveTipPx = redrawMathNotebook(0, 0, 0, 0);
      pxToSceneTip(liveTipPx.tipPx, liveTipPx.tipPy, _desiredTipScene);
      _wristFromTip.set(-0.042, 0.082, 0.098);
      _mathRightSmooth.copy(_desiredTipScene).add(_wristFromTip);
      _mathLeftSmooth.set(0.20, 0.822, -0.10);
      _tutorSmoothLocalR.set(0.20, 1.48, 0.36);
      _tutorSmoothLocalL.set(-0.23, 1.02, 0.17);
      syncAmfiWallClock();
    },
    cameraPreset: {
      position: [2.15, 1.88, 1.56],
      target: [-0.36, 1.12, -0.82]
    },
    zoomProfile: {
      minDistance: 0.90,
      maxDistance: 5.40,
      enablePan: false,
      minPolarAngle: 0.40,
      maxPolarAngle: Math.PI * 0.54,
      bounds: {
        minX: -3.75,
        maxX: 3.75,
        minY: 0.48,
        maxY: 3.55,
        minZ: -2.85,
        maxZ: 3.55
      }
    },
    lightConfig: {
      ambientScale: 0.68,
      a: { color: '#FFE4B4', intensity: 2.05, distance: 10.5, decay: 1.35, pos: [0.20, 3.25, -0.60] },
      b: { color: '#C6A6DC', intensity: 1.15, distance: 9.5, decay: 1.45, pos: [-3.40, 2.20, 0.10] }
    },
    update(ch, delta, t) {
      const dt = Math.min(delta, 0.05);
      // Gerçek sistem saatine bağlı canlı duvar saati her kare güncellenir!
      syncAmfiWallClock();

      const sp = NOTEBOOK_SPREADS[spreadIdx % NOTEBOOK_SPREADS.length];
      const activeLine = sp.lines[currentLineIdx] || sp.lines[0];
      const activePage = activeLine.page; // 'L' veya 'R'
      const activeTopicIdx = activeLine.topicIdx; // Tahtada anlatılan ve deftere yazılan konu BİREBİR AYNI!

      const cycleLen = 7.4;
      const cyc = (t % cycleLen) / cycleLen;
      // Hoca döngüsü: 0.00..0.44 tahtada o denklemi gösteriyor | 0.44..0.94 öğrenciye dönüp anlatıyor & öğrenci not alıyor!
      const tutorExplaining = cyc >= 0.44 && cyc <= 0.94;
      const isTurningPage = linePhase === 'turning';

      // === 1. ÖĞRENCİ: Gerçek Amfi Koltuğuna Tam Oturuş + Sol/Sağ Sayfa Senkronlu El Yazısı + 3B Sayfa Çevirme ===
      const targetLookDown = (tutorExplaining || isTurningPage) ? 1.0 : 0.0;
      smoothLookDown = THREE.MathUtils.lerp(smoothLookDown, targetLookDown, 1 - Math.exp(-dt * 3.8));

      // Sağ sayfaya yazarken üst gövde doğal biçimde sağa (-Y yaw) yönelir -> omuz & kol her iki sayfaya rahat erişir!
      const targetWriteYaw = (linePhase !== 'turning' && smoothLookDown > 0.25)
        ? (activePage === 'R' ? -0.25 : 0.04) * smoothLookDown
        : 0.0;
      smoothWriteYaw = THREE.MathUtils.lerp(smoothWriteYaw, targetWriteYaw, 1 - Math.exp(-dt * 4.2));

      const p = ch.parts;
      // Tier 0 Koltuk #4 (x = +0.03, z = 0.28, oturak üstü = 0.448m) -> kalça oturakta, her iki ayak zemine tam düz basar!
      ch.root.position.set(0.03, 0.0, 0.23);
      ch.root.rotation.set(0, Math.PI + 0.06, 0);

      p.hips.position.set(0, 0.548, 0);
      p.torso.rotation.set(
        0.10 + smoothLookDown * 0.08 + (activePage === 'R' ? 0.03 * smoothLookDown : 0) + Math.sin(t * 1.1) * 0.008,
        smoothWriteYaw,
        0
      );

      p.headPivot.rotation.set(
        THREE.MathUtils.lerp(-0.07 + Math.sin(t * 2.0) * 0.020, 0.29, smoothLookDown),
        THREE.MathUtils.lerp(0.14, activePage === 'R' ? -0.10 : 0.04, smoothLookDown),
        0
      );

      // Ayaklar amfi zeminine tam düz basar (sıfır havada kalma / sıfır koltuk içi geçme!)
      p.leftLeg.hip.rotation.set(-1.36, 0.06, 0);
      p.leftLeg.knee.rotation.set(1.644, 0, 0);
      p.leftLeg.foot.rotation.set(-0.284, 0, 0);
      p.rightLeg.hip.rotation.set(-1.36, -0.06, 0);
      p.rightLeg.knee.rotation.set(1.644, 0, 0);
      p.rightLeg.foot.rotation.set(-0.284, 0, 0);

      // Kalem hareketi ve sayfa çevirme durum makinesi
      let penStrokeTiltX = 0;
      let penStrokeTiltZ = 0;
      let lockPencilTipToPaper = false;

      // Dengeleyici sol el: sol sayfaya yazarken sağ sayfa kenarında, sağ sayfaya yazarken dış sağ kenarda durur (0 çakışma!)
      if (activePage === 'L') {
        _mathLeftRaw.set(0.20, 0.822, -0.10);
      } else {
        _mathLeftRaw.set(0.285, 0.818, -0.055);
      }

      if (linePhase === 'writing') {
        mathTurnPivot.visible = false;
        if (smoothLookDown > 0.35) {
          lineWriteFrac += dt * 0.29 * smoothLookDown;
          if (t - lastInkRedraw > 0.045 || lastInkRedraw < 0) {
            lastInkRedraw = t;
            liveTipPx = redrawMathNotebook(spreadIdx, currentLineIdx, currentLineIdx, lineWriteFrac);
          }
        }
        const fracClamped = THREE.MathUtils.clamp(lineWriteFrac, 0, 1);
        const charOsc = smoothLookDown > 0.45 ? 1 : 0;
        const wiggleX = Math.sin(t * 19.0) * 0.0028 * charOsc;
        const wiggleZ = Math.cos(t * 24.0) * 0.0034 * charOsc;
        penStrokeTiltX = Math.sin(t * 22.0) * 0.042 * charOsc;
        penStrokeTiltZ = Math.cos(t * 19.0) * 0.036 * charOsc;

        // Ana satırdan alt açıklama satırına geçerken (0.68..0.72) kalem ucu nazikçe +1.8cm kalkar!
        const subHopLift = (fracClamped > 0.68 && fracClamped < 0.72)
          ? Math.sin(((fracClamped - 0.68) / 0.04) * Math.PI) * 0.018
          : 0;

        // TEK KAYNAKLI KOORDİNAT SENKRONU: Yeni beliren harfin TAM kanvas pikselini 3B sahne noktasına çevir!
        pxToSceneTip(liveTipPx.tipPx, liveTipPx.tipPy, _desiredTipScene);
        _desiredTipScene.x += wiggleX;
        _desiredTipScene.z += wiggleZ;
        _desiredTipScene.y += (1 - smoothLookDown) * 0.048 + subHopLift;

        _mathRightRaw.copy(_desiredTipScene).add(_wristFromTip);
        lockPencilTipToPaper = smoothLookDown > 0.55 && subHopLift < 0.003;

        if (lineWriteFrac >= 1.0) {
          liveTipPx = redrawMathNotebook(spreadIdx, currentLineIdx, currentLineIdx, 1.0);
          pxToSceneTip(liveTipPx.tipPx, liveTipPx.tipPy, _returnStartTipScene);
          subPhaseT = 0;
          if (currentLineIdx >= sp.lines.length - 1) {
            // Sol ve sağ sayfanın 6 satırı da doldu -> YAZILARI KORUYAN 3B SAYFA ÇEVİRME BAŞLASIN!
            linePhase = 'turning';
            pageTurnPrepared = false;
            pageTurnSwapped = false;
          } else {
            const nextLn = sp.lines[currentLineIdx + 1];
            pxToSceneTip(nextLn.x0, nextLn.y - 2, _returnEndTipScene);
            linePhase = 'returning';
          }
        }
      } else if (linePhase === 'returning') {
        // Satır sonundan sonraki satır başına (veya Sol sayfadan Sağ sayfaya!) kâğıda sürtmeden yumuşak kavisle geçiş!
        const nextLine = Math.min(sp.lines.length - 1, currentLineIdx + 1);
        const crossingPages = sp.lines[currentLineIdx].page !== sp.lines[nextLine].page;
        subPhaseT += dt / (crossingPages ? 0.92 : 0.68);
        const s = Math.min(1, subPhaseT);
        const es = s * s * (3 - 2 * s);
        _desiredTipScene.lerpVectors(_returnStartTipScene, _returnEndTipScene, es);
        _desiredTipScene.y += Math.sin(es * Math.PI) * (crossingPages ? 0.046 : 0.030);
        _mathRightRaw.copy(_desiredTipScene).add(_wristFromTip);

        if (subPhaseT >= 1.0) {
          currentLineIdx = nextLine;
          lineWriteFrac = 0;
          lastInkRedraw = -1;
          liveTipPx = { tipPx: sp.lines[currentLineIdx].x0, tipPy: sp.lines[currentLineIdx].y - 2 };
          linePhase = 'writing';
        }
      } else if (linePhase === 'turning') {
        // === 7 AŞAMALI 3-KANVASLI GERÇEKÇİ SAYFA ÇEVİRME (Yazılar kâğıda bağlı olarak bükülüp birlikte döner!) ===
        if (!pageTurnPrepared) {
          pageTurnPrepared = true;
          prepareTurnPageTextures(spreadIdx);
        }

        subPhaseT += dt / 2.45;
        const u = Math.min(1, subPhaseT);

        // Kalemli el çevrilen yaprağın yolundan nazikçe sol dış kenara açılır
        _mathRightRaw.set(-0.23, 0.928, -0.02);

        if (u < 0.16) {
          // 1. Aşama: El sayfanın sağ-alt köşesine doğru uzanır
          const a = u / 0.16;
          const ea = a * a * (3 - 2 * a);
          mathTurnPivot.visible = true;
          updateMathFlexPage(0, _turnCornerLocal);
          studentNoteGrp.updateMatrixWorld(true);
          studentNoteGrp.localToWorld(_turnCornerLocal);
          group.worldToLocal(_turnCornerLocal);
          _mathLeftRaw.set(
            THREE.MathUtils.lerp(0.285, _turnCornerLocal.x + 0.008, ea),
            THREE.MathUtils.lerp(0.818, _turnCornerLocal.y + 0.018, ea) + Math.sin(ea * Math.PI) * 0.014,
            THREE.MathUtils.lerp(-0.055, _turnCornerLocal.z + 0.044, ea)
          );
        } else if (u < 0.25) {
          // 2-3. Aşama: Parmaklar sayfa köşesine temas eder, kavrar ve kâğıdı hafifçe kaldırır
          const pT = (u - 0.16) / 0.09;
          const ep = pT * pT * (3 - 2 * pT);
          mathTurnPivot.visible = true;
          updateMathFlexPage(ep * 0.07, _turnCornerLocal);
          studentNoteGrp.updateMatrixWorld(true);
          studentNoteGrp.localToWorld(_turnCornerLocal);
          group.worldToLocal(_turnCornerLocal);
          _mathLeftRaw.set(_turnCornerLocal.x + 0.006, _turnCornerLocal.y + 0.018, _turnCornerLocal.z + 0.044);
        } else if (u < 0.78) {
          // 4-5. Aşama: Sağ sayfadaki gerçek el yazıları kâğıtla birlikte esnek kavis çizerek sola çevrilir!
          const b = (u - 0.25) / 0.53;
          const eb = b * b * (3 - 2 * b);
          const pageU = 0.07 + eb * 0.93;
          mathTurnPivot.visible = true;
          updateMathFlexPage(pageU, _turnCornerLocal);

          studentNoteGrp.updateMatrixWorld(true);
          studentNoteGrp.localToWorld(_turnCornerLocal);
          group.worldToLocal(_turnCornerLocal);
          _mathLeftRaw.set(
            _turnCornerLocal.x + THREE.MathUtils.lerp(0.006, -0.006, eb),
            _turnCornerLocal.y + 0.020,
            _turnCornerLocal.z + 0.046
          );
        } else if (u < 0.88) {
          // 6. Aşama: Sayfa sola tam yerleşir; arka yüzdeki yeni temiz sol sayfa görünür, parmaklar düzleştirip bırakır
          const sT = (u - 0.78) / 0.10;
          const es = sT * sT * (3 - 2 * sT);
          mathTurnPivot.visible = true;
          updateMathFlexPage(1.0, _turnCornerLocal);
          studentNoteGrp.updateMatrixWorld(true);
          studentNoteGrp.localToWorld(_turnCornerLocal);
          group.worldToLocal(_turnCornerLocal);
          _mathLeftRaw.set(
            _turnCornerLocal.x - 0.006,
            _turnCornerLocal.y + 0.018 + es * 0.016,
            _turnCornerLocal.z + 0.046
          );
        } else {
          // 7. Aşama: Sayfa artık sol tarafa tamamen oturdu -> alt kanvası yeni temiz yayılımla tek karede değiştir, el geri çekilsin!
          if (!pageTurnSwapped) {
            pageTurnSwapped = true;
            spreadIdx = (spreadIdx + 1) % NOTEBOOK_SPREADS.length;
            liveTipPx = redrawMathNotebook(spreadIdx, 0, 0, 0);
          }
          const c = (u - 0.88) / 0.12;
          const ec = c * c * (3 - 2 * c);
          mathTurnPivot.visible = false;
          updateMathFlexPage(0);
          _mathLeftRaw.set(
            THREE.MathUtils.lerp(-0.15, 0.20, ec),
            0.822 + Math.sin(ec * Math.PI) * 0.036,
            THREE.MathUtils.lerp(-0.07, -0.10, ec)
          );
        }

        if (u >= 1.0) {
          mathTurnPivot.visible = false;
          currentLineIdx = 0;
          lineWriteFrac = 0;
          lastInkRedraw = -1;
          const nextSp = NOTEBOOK_SPREADS[spreadIdx % NOTEBOOK_SPREADS.length];
          liveTipPx = { tipPx: nextSp.lines[0].x0, tipPy: nextSp.lines[0].y - 2 };
          linePhase = 'writing';
        }
      }

      // Kampüste gezinen üniversite öğrencileri
      for (const cw of campusWalkers) {
        cw.z += dt * cw.speed * cw.dir;
        if (cw.z > cw.maxZ) { cw.z = cw.maxZ; cw.dir = -1; cw.ch.root.rotation.y = Math.PI; }
        else if (cw.z < cw.minZ) { cw.z = cw.minZ; cw.dir = 1; cw.ch.root.rotation.y = 0; }
        const st = Math.sin(t * 4.2 + cw.phase);
        cw.ch.root.position.set(cw.x, -0.42 + Math.abs(Math.cos(t * 4.2 + cw.phase)) * 0.018, cw.z);
        const cp = cw.ch.parts;
        cp.leftLeg.hip.rotation.x = st * 0.40;
        cp.leftLeg.knee.rotation.x = Math.max(0, -st) * 0.32;
        cp.rightLeg.hip.rotation.x = -st * 0.40;
        cp.rightLeg.knee.rotation.x = Math.max(0, st) * 0.32;
        cp.leftArm.shoulder.rotation.set(-st * 0.32, 0, -0.08);
        cp.rightArm.shoulder.rotation.set(st * 0.32, 0, 0.08);
      }

      // Kritik sönümlü IK yumuşatması -> 0 ışınlanma, 0 sert sekme!
      const handAlpha = 1 - Math.exp(-dt * 14.0);
      _mathRightSmooth.lerp(_mathRightRaw, handAlpha);
      _mathLeftSmooth.lerp(_mathLeftRaw, handAlpha);

      // Kalem sağ elin üçlü parmak yuvasında (rightArm.hand) -> silgi başparmak sırtından dışa-yukarı çıkar, kazak manşetine ASLA değmez!
      p.pencil.position.set(0.022, -0.044, 0.014);
      p.pencil.rotation.set(-0.98 + penStrokeTiltX, 0, -0.44 + penStrokeTiltZ);

      // 1. Geçiş IK: eli yumuşatılmış bilek hedefine yerleştir ve gerçek 3B grafit uç ofsetini ölç!
      solveArmIK(group, ch, p.rightArm, _mathRightSmooth, 1, _mathPoleR);
      solveArmIK(group, ch, p.leftArm, _mathLeftSmooth, -1, _mathPoleL);

      const mathRightRoll1 = computeHandRollForWorldPalm(group, p.rightArm, _mathPenPalmScene, -2.26);
      const mathLeftRoll = computeHandRollForWorldPalm(group, p.leftArm, _palmDownScene, Math.PI);
      p.rightArm.setHandPose?.('pen', 1.0, { roll: mathRightRoll1, pitch: 0.08 });
      p.leftArm.setHandPose?.(linePhase === 'turning' ? 'pinch' : 'deskRest', 1.0, {
        roll: mathLeftRoll,
        pitch: linePhase === 'turning' ? -0.10 : 0.16
      });

      // Kapalı döngü 2. geçiş grafit-uç kilidi: gerçek grafit koni ucu (0, -0.072, 0) TAM yazılan harfin üstüne kilitlenir!
      ch.root.updateMatrixWorld(true);
      _actualTipScene.set(0, -0.072, 0);
      p.pencil.localToWorld(_actualTipScene);
      group.worldToLocal(_actualTipScene);
      _actualWristScene.set(0, 0, 0);
      p.rightArm.hand.localToWorld(_actualWristScene);
      group.worldToLocal(_actualWristScene);

      // Dinamik bilek→uç vektörünü hem sol hem sağ sayfa için sürekli kalibre et
      _tipErr.subVectors(_actualWristScene, _actualTipScene);
      _wristFromTip.lerp(_tipErr, 0.35);

      if (lockPencilTipToPaper) {
        _tipErr.subVectors(_desiredTipScene, _actualTipScene);
        if (_tipErr.length() > 0.055) _tipErr.setLength(0.055);
        _lockedWristTarget.copy(_mathRightSmooth).add(_tipErr);
        solveArmIK(group, ch, p.rightArm, _lockedWristTarget, 1, _mathPoleR);
        const mathRightRoll2 = computeHandRollForWorldPalm(group, p.rightArm, _mathPenPalmScene, -2.26);
        p.rightArm.setHandPose?.('pen', 1.0, { roll: mathRightRoll2, pitch: 0.08 });
      }

      // === 2. ÖĞRETMEN: GÖVDE-UYUMLU DOĞAL İNSAN DÖNÜŞÜ & IK ÇUBUK KULLANIMI (0 KOL BOZULMASI!) ===
      const tutor = ch.gender === 'female' ? tutorMale : tutorFemale;
      tutorMale.root.visible = ch.gender === 'female';
      tutorFemale.root.visible = ch.gender === 'male';
      const pointerStickGrp = tutor.pointerStickGrp;
      const tp = tutor.parts;
      const targetTutorEase = tutorExplaining ? 1.0 : 0.0;
      smoothTutorEase = THREE.MathUtils.lerp(smoothTutorEase, targetTutorEase, 1 - Math.exp(-dt * 2.9));
      const ease = smoothTutorEase * smoothTutorEase * (3 - 2 * smoothTutorEase);
      const midTurn = Math.sin(ease * Math.PI);
      const turnVel = targetTutorEase - smoothTutorEase;

      // Gerçek insan dönüş sırası: önce baş yönelir -> üst gövde takip eder -> kalça ve adımlar yumuşakça döner!
      const headYawLead = THREE.MathUtils.clamp(-turnVel * 0.55, -0.32, 0.32);
      const torsoYawLead = THREE.MathUtils.clamp(-turnVel * 0.22, -0.14, 0.14);

      tutor.root.position.set(
        THREE.MathUtils.lerp(-0.74, -0.52, ease),
        0.16 + midTurn * 0.010,
        THREE.MathUtils.lerp(-2.22, -1.98, ease)
      );
      const tutorRootYaw = THREE.MathUtils.lerp(2.42, 0.36, ease);
      tutor.root.rotation.set(0, tutorRootYaw, 0);

      tp.hips.position.set(0, 0.88, 0);
      tp.torso.rotation.set(0.04 + midTurn * 0.025, torsoYawLead + Math.sin(t * 1.2) * 0.035, 0);
      tp.headPivot.rotation.set(
        THREE.MathUtils.lerp(-0.10, 0.05, ease) + Math.sin(t * 2.1) * 0.025,
        THREE.MathUtils.lerp(-0.18, 0.05, ease) + headYawLead + Math.sin(t * 1.0) * 0.05,
        0
      );

      // Dönüş sırasında doğal ağırlık aktarımı (donmuş gibi kaymak yerine hafif diz/adım hareketi!)
      tp.leftLeg.hip.rotation.set(-0.06 - midTurn * 0.08, 0.05, 0);
      tp.leftLeg.knee.rotation.set(0.05 + midTurn * 0.14, 0, 0);
      tp.rightLeg.hip.rotation.set(0.07 + midTurn * 0.06, -0.05, 0);
      tp.rightLeg.knee.rotation.set(0.04 + midTurn * 0.10, 0, 0);

      // Çubuk ucu tahtadaki aktif denklemi (BOARD_EQ_Y[activeTopicIdx]) gösterir — hedefi ÖNCE öğretmenin
      // gövde-yerel uzayına (tutor-local) dönüştürüp kol hedeflerini gövdeyle birlikte döndürüyoruz!
      const boardSweep = Math.sin(t * 1.65) * 0.24;
      const eqY = BOARD_EQ_Y[activeTopicIdx];
      const bDx = (-0.52 + boardSweep) - (-0.74);
      const bDy = (eqY - 0.16) - 0.16;
      const bDz = -2.58 - (-2.22);
      const cB = Math.cos(-2.42);
      const sB = Math.sin(-2.42);
      _tBoardLocalR.set(
        THREE.MathUtils.clamp(bDx * cB + bDz * sB, 0.08, 0.32),
        THREE.MathUtils.clamp(bDy, 1.18, 1.78),
        THREE.MathUtils.clamp(-bDx * sB + bDz * cB, 0.28, 0.42)
      );

      // Öğrenciye dönük anlatım pozları (her iki el daima gövdenin ön-yan anatomik bölgesinde kalır!)
      const talkGest = Math.sin(t * 3.0) * 0.065;
      _tTalkLocalR.set(0.24, 1.07 + talkGest * 0.42, 0.28);
      _tTalkLocalL.set(-0.24, 1.18 - talkGest * 0.65, 0.32);

      // Gövde-yerel uzayda harmanlama + dönüş ortasında kolları nazikçe ön-yana toplama (0 gövde içi geçme!)
      _tutorLocalR.lerpVectors(_tBoardLocalR, _tTalkLocalR, ease);
      _tutorLocalR.y -= midTurn * 0.14;
      _tutorLocalR.z = Math.max(0.24, _tutorLocalR.z - midTurn * 0.04);
      _tutorLocalL.lerpVectors(_tBoardLocalL, _tTalkLocalL, ease);
      _tutorLocalL.z = Math.max(0.18, _tutorLocalL.z);

      const tutorAlpha = 1 - Math.exp(-dt * 11.0);
      _tutorSmoothLocalR.lerp(_tutorLocalR, tutorAlpha);
      _tutorSmoothLocalL.lerp(_tutorLocalL, tutorAlpha);

      // Gövde-yerel el hedeflerini öğretmenin anlık dönüş matrisiyle sahne uzayına çevir
      tutor.root.updateMatrixWorld(true);
      _tutorHandScene.copy(_tutorSmoothLocalR);
      tutor.root.localToWorld(_tutorHandScene);
      group.worldToLocal(_tutorHandScene);
      _tutorLeftScene.copy(_tutorSmoothLocalL);
      tutor.root.localToWorld(_tutorLeftScene);
      group.worldToLocal(_tutorLeftScene);

      solveArmIK(group, tutor, tp.rightArm, _tutorHandScene, 1, _tutorPoleR);
      solveArmIK(group, tutor, tp.leftArm, _tutorLeftScene, -1, _tutorPoleL);

      // Avuç yönlerini gövde + üst torso dönüşüne göre hizala -> dönüş boyunca 0 bilek burkulması!
      const tutorFaceYaw = tutorRootYaw + tp.torso.rotation.y;
      _tutorPalmWorldR.copy(_tutorPalmLocalR).applyAxisAngle(_axisYUp, tutorFaceYaw);
      _tutorPalmWorldL.copy(_tutorPalmLocalL).applyAxisAngle(_axisYUp, tutorFaceYaw);
      const tRightRoll = computeHandRollForWorldPalm(group, tp.rightArm, _tutorPalmWorldR, -1.92);
      const tLeftRoll = computeHandRollForWorldPalm(group, tp.leftArm, _tutorPalmWorldL, 1.18);
      tp.rightArm.setHandPose?.('pointer', 1.0, { roll: tRightRoll, pitch: THREE.MathUtils.lerp(-0.14, 0.04, ease) });
      tp.leftArm.setHandPose?.('gesture', 1.0, { roll: tLeftRoll, pitch: 0.06 });

      // Çubuk sağ elin kapalı parmakları içinde doğal uzanır (dönüşte yumuşakça iner, tahtada ileri uzanır!)
      pointerStickGrp.position.set(0.006, -0.044, 0.024);
      pointerStickGrp.rotation.set(THREE.MathUtils.lerp(-0.26, 0.14, ease) + midTurn * 0.10, 0, -0.06);
    }
  };
}

// ============================================================================
// 3. SATRANÇ & STRATEJİ — KAPALI EV SALONUNDA GENÇ ÇİFT CANLI SATRANÇ + TIMER!
// ============================================================================
export function buildChessScene() {
  const group = new THREE.Group();
  group.name = 'scene_growth_chess';

  const woodTex = createWoodFloorTexture();
  const rugTex = createFabricTexture('#6B3438', 'rgba(28, 12, 14, 0.28)');
  const sofaTex = createFabricTexture('#465852', 'rgba(18, 28, 24, 0.24)');

  const floorMat = createPhysicalMat('#865D3B', 0.54, 0.04, { map: woodTex });
  const wallMat = createPhysicalMat('#DED4C6', 0.88, 0.0);
  const ceilingMat = createPhysicalMat('#EDE6DB', 0.90, 0.0);
  const trimMat = createPhysicalMat('#F4EEE4', 0.68, 0.02);
  const mahoganyMat = createPhysicalMat('#4B2A1A', 0.44, 0.06);
  const walnutMat = createPhysicalMat('#6E472C', 0.54, 0.04);
  const ivoryMat = createPhysicalMat('#F5EDE0', 0.28, 0.04, { clearcoat: 0.40, clearcoatRoughness: 0.20 });
  const ebonyMat = createPhysicalMat('#211D1B', 0.26, 0.08, { clearcoat: 0.48, clearcoatRoughness: 0.18 });
  const feltBaseMat = createPhysicalMat('#26543A', 0.94, 0.0);
  const brassMat = createPhysicalMat('#DAB05C', 0.26, 0.78);
  const curtainMat = createPhysicalMat('#CFC4B4', 0.88, 0.0, { opacity: 0.90 });
  const glassMat = createReflectiveGlassMat('night', { color: '#9CC0E8', opacity: 0.12, intensity: 1.75, metalness: 0.10 });

  // Kapalı Ev Salonu (5.4m x 4.8m x 2.68m — %100 oda içi kamera kilidi!)
  const ROOM_W = 5.4;
  const ROOM_D = 4.8;
  const ROOM_H = 2.68;
  const halfW = ROOM_W / 2; // 2.70
  const zMin = -2.20;
  const zMax = zMin + ROOM_D; // +2.60
  const zCenter = (zMin + zMax) * 0.5; // +0.20

  // Gerçekçi gece metropol gökyüzü & yaşayan şehir bulvarı (YALNIZCA Batı salon penceresinden görünür!)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(130, 32, 18),
    new THREE.MeshBasicMaterial({ map: createNightCityPanoramaTexture(), color: '#7894C4', side: THREE.BackSide, depthWrite: false })
  );
  skyDome.renderOrder = -10;
  group.add(skyDome);
  const chessCity = buildNightMetropolisBackdrop(group, { side: 'west', baseX: -2.8, baseZ: 0.15, yFloor: -1.45, livingStreet: true });

  // Zemin, Halı & Tavan
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, 0.10, ROOM_D + 0.28), floorMat);
  floor.position.set(0, -0.05, zCenter);
  group.add(floor);

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.15, 0.018, 2.85),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: rugTex })
  );
  rug.position.set(0, 0.009, 0.12);
  group.add(rug);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.12, ROOM_D + 0.30), ceilingMat);
  ceiling.position.set(0, ROOM_H + 0.06, zCenter);
  group.add(ceiling);

  // Tavan sıcak pirinç sarkıt avize
  const chandRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), brassMat);
  chandRod.position.set(0, ROOM_H - 0.18, 0.10);
  group.add(chandRod);
  const chandShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.32, 0.18, 20, 1, true),
    createPhysicalMat('#F7E2BC', 0.72, 0.0, { emissive: new THREE.Color('#FFB958'), emissiveIntensity: 0.65, side: THREE.DoubleSide })
  );
  chandShade.position.set(0, ROOM_H - 0.40, 0.10);
  group.add(chandShade);

  // 4 KALICI KAPALI SALON DUVARI
  // Batı Duvarı (X = -2.70) — Akşamüstü salon penceresi
  const westWall = buildWindowWallX({
    xWall: -halfW,
    roomD: ROOM_D,
    roomH: ROOM_H,
    zMin,
    zMax,
    winZ: 0.15,
    winW: 1.85,
    winH: 1.44,
    winY: 1.46,
    wallMat,
    trimMat,
    glassMat,
    curtainMat,
    brassMat,
    sideSign: -1
  });
  group.add(westWall);

  // Kuzey Duvarı (Z = -2.20) — Ceviz konsol, masa lambası, bitki & tablo!
  const northWall = new THREE.Group();
  const nSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  nSlab.position.set(0, ROOM_H / 2, zMin - 0.07);
  northWall.add(nSlab);

  const sideboard = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.76, 0.44), walnutMat);
  sideboard.position.set(0.10, 0.44, zMin + 0.26);
  northWall.add(sideboard);
  [[-0.80, -0.15], [1.00, -0.15], [-0.80, 0.15], [1.00, 0.15]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.14, 8), walnutMat);
    leg.position.set(lx, 0.07, zMin + 0.26 + lz);
    northWall.add(leg);
  });
  // Konsol lambası & salon bitkisi
  const sbLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 12), createPhysicalMat('#466058', 0.45));
  sbLampBase.position.set(-0.56, 0.94, zMin + 0.26);
  northWall.add(sbLampBase);
  const sbLampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 0.18, 16),
    createPhysicalMat('#F7E6C4', 0.78, 0.0, { emissive: new THREE.Color('#FFBE66'), emissiveIntensity: 0.72 })
  );
  sbLampShade.position.set(-0.56, 1.14, zMin + 0.26);
  northWall.add(sbLampShade);

  const artF = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.04), mahoganyMat);
  artF.position.set(0.20, 1.66, zMin + 0.02);
  northWall.add(artF);
  const artC = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 0.62),
    createPhysicalMat('#FFFFFF', 0.80, 0.0, {
      map: makeCanvasTex(320, 200, (ctx, w, h) => {
        ctx.fillStyle = '#F3EAD8';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3B5850';
        ctx.beginPath(); ctx.arc(105, 108, 52, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#C97A4B';
        ctx.fillRect(156, 48, 108, 92);
        ctx.strokeStyle = '#2A221E';
        ctx.lineWidth = 4;
        ctx.strokeRect(18, 18, w - 36, h - 36);
      })
    })
  );
  artC.position.set(0.20, 1.66, zMin + 0.044);
  northWall.add(artC);

  // Gerçekçi seramik saksılı salon bitkisi (Kuzey-Batı köşesinde!)
  const salonPlant = buildRealisticIndoorPlant('#E4DDD2', 1.08);
  salonPlant.position.set(-1.98, 0, zMin + 0.44);
  northWall.add(salonPlant);

  // Kuzey-Doğu köşesinde kitaplıklı salon vitrini (oda dolu & yaşanmış görünür!)
  const bkCase = new THREE.Group();
  bkCase.position.set(1.88, 0, zMin + 0.24);
  const bkBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.88, 0.04), walnutMat);
  bkBack.position.set(0, 0.94, -0.15);
  bkCase.add(bkBack);
  [-0.54, 0.54].forEach((sx) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.88, 0.34), walnutMat);
    s.position.set(sx, 0.94, 0);
    bkCase.add(s);
  });
  const bookCols = ['#7C363B', '#2E526A', '#3D664B', '#B8843C', '#564266', '#9C543A', '#324A5C'];
  [0.10, 0.56, 1.02, 1.48, 1.86].forEach((sy, ri) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.036, 0.34), walnutMat);
    plank.position.set(0, sy, 0);
    bkCase.add(plank);
    if (ri < 4) {
      for (let bi = 0; bi < 7; bi++) {
        const bh = 0.22 + ((bi + ri) % 3) * 0.04;
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.072, bh, 0.22),
          createPhysicalMat(bookCols[(bi + ri * 2) % bookCols.length], 0.74)
        );
        bk.position.set(-0.36 + bi * 0.115, sy + 0.018 + bh * 0.5, 0.02);
        bkCase.add(bk);
      }
    }
  });
  northWall.add(bkCase);
  group.add(northWall);

  // Doğu Duvarı (X = +2.70) — Salon kanepesi, orta sehpa, ayaklı lambader & duvar tabloları!
  const eastWall = new THREE.Group();
  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D + 0.28), wallMat);
  eSlab.position.set(halfW + 0.07, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);

  const salonSofaMat = createPhysicalMat('#FFFFFF', 0.88, 0.0, { map: sofaTex });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.40, 2.04), salonSofaMat);
  sofaBase.position.set(halfW - 0.50, 0.24, 0.18);
  eastWall.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.54, 2.04), salonSofaMat);
  sofaBack.position.set(halfW - 0.16, 0.62, 0.18);
  eastWall.add(sofaBack);
  [-0.94, 0.94].forEach((az) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.18), salonSofaMat);
    arm.position.set(halfW - 0.50, 0.34, 0.18 + az);
    eastWall.add(arm);
  });
  [[-0.48, '#D69D5B'], [0.46, '#A8544E']].forEach(([pz, col]) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.30, 0.32), createPhysicalMat(col, 0.88));
    pil.position.set(halfW - 0.36, 0.56, 0.18 + pz);
    pil.rotation.z = 0.22;
    eastWall.add(pil);
  });
  // Kanepe yanında sıcak pirinç köşe lambaderi (sıfır kopukluk!)
  const sfBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.03, 14), brassMat);
  sfBase.position.set(halfW - 0.42, 0.015, 1.62);
  eastWall.add(sfBase);
  const sfPole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1.62, 8), brassMat);
  sfPole.position.set(halfW - 0.42, 0.82, 1.62);
  eastWall.add(sfPole);
  const sfShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.20, 0.24, 16, 1, true),
    createPhysicalMat('#FCE4B8', 0.72, 0.0, { emissive: new THREE.Color('#FFB854'), emissiveIntensity: 0.85, side: THREE.DoubleSide })
  );
  sfShade.position.set(halfW - 0.42, 1.66, 1.62);
  eastWall.add(sfShade);
  // Kanepe üstünde 2 çerçeveli duvar tablosu
  [-0.36, 0.44].forEach((az, ai) => {
    const gf = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.54, 0.44), walnutMat);
    gf.position.set(halfW - 0.02, 1.62, 0.18 + az);
    eastWall.add(gf);
    const gc = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.46), createPhysicalMat(ai === 0 ? '#E8DEC8' : '#D5DDD5', 0.82));
    gc.rotation.y = -Math.PI / 2;
    gc.position.set(halfW - 0.038, 1.62, 0.18 + az);
    eastWall.add(gc);
  });
  group.add(eastWall);

  // Güney Duvarı (Z = +2.60) — Salon kapısı, dresuar sehpa & salon bitkisi
  const southWall = new THREE.Group();
  const sSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  sSlab.position.set(0, ROOM_H / 2, zMax + 0.07);
  southWall.add(sSlab);
  const sDoor = new THREE.Mesh(new THREE.BoxGeometry(0.94, 2.06, 0.055), walnutMat);
  sDoor.position.set(-1.38, 1.03, zMax - 0.02);
  southWall.add(sDoor);
  const sConsole = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.36), walnutMat);
  sConsole.position.set(0.85, 0.36, zMax - 0.22);
  southWall.add(sConsole);
  const sVase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 12), createPhysicalMat('#C87A56', 0.52));
  sVase.position.set(0.62, 0.84, zMax - 0.22);
  southWall.add(sVase);
  const sPlant2 = buildRealisticIndoorPlant('#D4BFA8', 0.82);
  sPlant2.position.set(1.92, 0, zMax - 0.42);
  southWall.add(sPlant2);
  group.add(southWall);

  // --- SATRANÇ MASASI & İKİ KARŞILIKLI SANDALYE ---
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.055, 0.98), mahoganyMat);
  tableTop.position.set(0.02, 0.74, 0.10); // Üst yüzey y = 0.768
  group.add(tableTop);
  [[-0.54, -0.34], [0.58, -0.34], [-0.54, 0.54], [0.58, 0.54]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.72, 10), mahoganyMat);
    leg.position.set(lx, 0.36, lz);
    group.add(leg);
  });

  // Kuzey (Beyaz - ana model) & Güney (Siyah - partner) sandalyeleri (minder üstü y = 0.440 -> kalça tam oturur, ayaklar halıya düz basar!)
  const chairCushMat = createPhysicalMat('#D8C8B4', 0.86);
  [-0.47, 0.67].forEach((cz, idx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.052, 0.45), mahoganyMat);
    seat.position.set(0, 0.394, cz);
    group.add(seat);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.028, 0.40), chairCushMat);
    pad.position.set(0, 0.426, cz); // Minder üst yüzeyi y = 0.440!
    group.add(pad);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.50, 0.05), mahoganyMat);
    bk.position.set(0, 0.66, cz + (idx === 0 ? -0.21 : 0.21));
    group.add(bk);
    [[-0.20, -0.18], [0.20, -0.18], [-0.20, 0.18], [0.20, 0.18]].forEach(([dx, dz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.38, 8), mahoganyMat);
      leg.position.set(dx, 0.19, cz + dz);
      group.add(leg);
    });
  });

  // --- 8x8 SATRANÇ TAHTASI & 32 ÖZEL SİLUETLİ SATRANÇ TAŞI ---
  const boardTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const cell = w / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#684028' : '#EEDBC0';
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  });
  const boardSize = 0.48;
  const boardXCenter = 0.00;
  const boardZCenter = 0.10;
  const boardTopY = 0.790;
  const chessBoard = new THREE.Mesh(
    new THREE.BoxGeometry(boardSize + 0.05, 0.022, boardSize + 0.05),
    mahoganyMat
  );
  chessBoard.position.set(boardXCenter, 0.778, boardZCenter);
  group.add(chessBoard);
  const boardGrid = new THREE.Mesh(
    new THREE.PlaneGeometry(boardSize, boardSize),
    createPhysicalMat('#FFFFFF', 0.42, 0.04, { map: boardTex })
  );
  boardGrid.rotation.x = -Math.PI / 2;
  boardGrid.position.set(boardXCenter, boardTopY, boardZCenter);
  group.add(boardGrid);

  const cellStep = boardSize / 8; // 0.06
  const sqToXZ = (col, row) => ({
    x: boardXCenter + (col - 3.5) * cellStep,
    z: boardZCenter + (row - 3.5) * cellStep
  });

  // 6 FARKLI GERÇEKÇİ TURNUVA STAUNTON SATRANÇ TAŞI MODELİ (Kareli kale mazgalı, oymalı at profili, fil yarığı, vezir tacı & şah haçı!)
  const PIECE_HEIGHTS = { P: 0.064, R: 0.074, N: 0.080, B: 0.090, Q: 0.104, K: 0.116 };

  // Piyon: kademeli taban, ince boyun, yaka halkası & klasik küresel baş (y = 0..0.064)
  const pawnGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0185, 0.002), new THREE.Vector2(0.0185, 0.006),
    new THREE.Vector2(0.0155, 0.011), new THREE.Vector2(0.0130, 0.016),
    new THREE.Vector2(0.0082, 0.036), new THREE.Vector2(0.0128, 0.041),
    new THREE.Vector2(0.0076, 0.044), new THREE.Vector2(0.0108, 0.049),
    new THREE.Vector2(0.0114, 0.055), new THREE.Vector2(0.0084, 0.061),
    new THREE.Vector2(0.0008, 0.064)
  ], 16);

  // Kale gövdesi: kademeli kaide, konik kule & geniş siper halkası (üstte 6 ayrı 3B mazgal eklenir!)
  const rookBodyGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0205, 0.002), new THREE.Vector2(0.0205, 0.007),
    new THREE.Vector2(0.0172, 0.013), new THREE.Vector2(0.0142, 0.019),
    new THREE.Vector2(0.0116, 0.048), new THREE.Vector2(0.0152, 0.054),
    new THREE.Vector2(0.0172, 0.057), new THREE.Vector2(0.0172, 0.064),
    new THREE.Vector2(0.0118, 0.064), new THREE.Vector2(0.0118, 0.059),
    new THREE.Vector2(0.0008, 0.059)
  ], 16);
  const rookMerlonGeo = new THREE.BoxGeometry(0.0064, 0.0105, 0.0052);

  // At: tornalanmış Staunton kaide + gerçek eğrisel oymalı 3B at başı, yelesi & kulakları!
  const knightBaseGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0205, 0.002), new THREE.Vector2(0.0205, 0.007),
    new THREE.Vector2(0.0170, 0.013), new THREE.Vector2(0.0148, 0.018),
    new THREE.Vector2(0.0156, 0.022), new THREE.Vector2(0.0110, 0.024)
  ], 16);
  const knightShape = new THREE.Shape();
  knightShape.moveTo(-0.012, 0.000);
  knightShape.quadraticCurveTo(-0.0165, 0.018, -0.0145, 0.036); // Arka kavisli yele
  knightShape.quadraticCurveTo(-0.0115, 0.049, -0.0055, 0.058); // Ense -> kulak
  knightShape.lineTo(-0.0025, 0.052); // Kulak arası oyuk
  knightShape.lineTo(0.0015, 0.057);  // Ön kulak
  knightShape.quadraticCurveTo(0.0065, 0.051, 0.0145, 0.043);   // Alın -> burun sırtı
  knightShape.quadraticCurveTo(0.0195, 0.038, 0.0175, 0.032);   // Burun ucu
  knightShape.quadraticCurveTo(0.0135, 0.029, 0.0058, 0.032);   // Alt çene & boğaz girintisi
  knightShape.quadraticCurveTo(0.0095, 0.019, 0.0125, 0.000);   // Güçlü göğüs kavisi
  knightShape.closePath();
  const knightHeadGeo = new THREE.ExtrudeGeometry(knightShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.0032,
    bevelSize: 0.0026,
    bevelSegments: 2
  });
  knightHeadGeo.translate(0, 0, -0.006);
  knightHeadGeo.rotateY(-Math.PI / 2); // +Z (ileri) bakar!

  // Fil: kademeli taban, zarif sütun, çift yaka, sivri mitre başlığı & tepe küresi (y = 0..0.090)
  const bishopGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0205, 0.002), new THREE.Vector2(0.0205, 0.007),
    new THREE.Vector2(0.0172, 0.013), new THREE.Vector2(0.0138, 0.019),
    new THREE.Vector2(0.0085, 0.048), new THREE.Vector2(0.0142, 0.053),
    new THREE.Vector2(0.0092, 0.057), new THREE.Vector2(0.0146, 0.068),
    new THREE.Vector2(0.0126, 0.077), new THREE.Vector2(0.0056, 0.0835),
    new THREE.Vector2(0.0032, 0.085), new THREE.Vector2(0.0044, 0.0878),
    new THREE.Vector2(0.0008, 0.090)
  ], 16);
  const bishopCleftGeo = new THREE.BoxGeometry(0.0024, 0.013, 0.016);

  // Vezir: geniş kraliyet kaidesi, çift yaka, açılan taç çanağı + 8 taç incisi & tepe küresi (y = 0..0.104)
  const queenGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0220, 0.002), new THREE.Vector2(0.0220, 0.008),
    new THREE.Vector2(0.0185, 0.014), new THREE.Vector2(0.0148, 0.021),
    new THREE.Vector2(0.0092, 0.058), new THREE.Vector2(0.0156, 0.064),
    new THREE.Vector2(0.0102, 0.069), new THREE.Vector2(0.0120, 0.078),
    new THREE.Vector2(0.0168, 0.089), new THREE.Vector2(0.0132, 0.091),
    new THREE.Vector2(0.0095, 0.094), new THREE.Vector2(0.0045, 0.097),
    new THREE.Vector2(0.0058, 0.1005), new THREE.Vector2(0.0008, 0.104)
  ], 18);
  const crownPearlGeo = new THREE.SphereGeometry(0.0026, 8, 6);

  // Şah: en görkemli kaide, yüksek gövde, çift yaka, imparatorluk tacı + ikonik 3B haç (+) (y = 0..0.116)
  const kingGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.0230, 0.002), new THREE.Vector2(0.0230, 0.008),
    new THREE.Vector2(0.0194, 0.015), new THREE.Vector2(0.0154, 0.022),
    new THREE.Vector2(0.0098, 0.064), new THREE.Vector2(0.0168, 0.071),
    new THREE.Vector2(0.0110, 0.076), new THREE.Vector2(0.0134, 0.086),
    new THREE.Vector2(0.0176, 0.096), new THREE.Vector2(0.0120, 0.099),
    new THREE.Vector2(0.0042, 0.101), new THREE.Vector2(0.0008, 0.101)
  ], 18);
  const kingCrossVGeo = new THREE.BoxGeometry(0.0040, 0.016, 0.0040);
  const kingCrossHGeo = new THREE.BoxGeometry(0.0126, 0.0038, 0.0040);

  const feltRingGeos = {
    P: new THREE.CylinderGeometry(0.0188, 0.0188, 0.0024, 16),
    R: new THREE.CylinderGeometry(0.0208, 0.0208, 0.0024, 16),
    N: new THREE.CylinderGeometry(0.0208, 0.0208, 0.0024, 16),
    B: new THREE.CylinderGeometry(0.0208, 0.0208, 0.0024, 16),
    Q: new THREE.CylinderGeometry(0.0222, 0.0222, 0.0024, 18),
    K: new THREE.CylinderGeometry(0.0232, 0.0232, 0.0024, 18)
  };
  const cleftAccentW = createPhysicalMat('#9C8B74', 0.65, 0.0);
  const cleftAccentB = createPhysicalMat('#4A423C', 0.60, 0.0);

  function buildChessPiece(type, color) {
    const mat = color === 'w' ? ivoryMat : ebonyMat;
    const grp = new THREE.Group();

    // Alt yeşil turnuva keçe tabanı
    const felt = new THREE.Mesh(feltRingGeos[type] || feltRingGeos.P, feltBaseMat);
    felt.position.y = 0.0012;
    grp.add(felt);

    if (type === 'N') {
      grp.add(new THREE.Mesh(knightBaseGeo, mat));
      const head = new THREE.Mesh(knightHeadGeo, mat);
      head.position.set(0, 0.021, 0);
      grp.add(head);
      if (color === 'b') grp.rotation.y = Math.PI;
      return grp;
    }

    if (type === 'R') {
      grp.add(new THREE.Mesh(rookBodyGeo, mat));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const merlon = new THREE.Mesh(rookMerlonGeo, mat);
        merlon.position.set(Math.sin(a) * 0.0142, 0.0688, Math.cos(a) * 0.0142);
        merlon.rotation.y = a;
        grp.add(merlon);
      }
      return grp;
    }

    if (type === 'B') {
      grp.add(new THREE.Mesh(bishopGeo, mat));
      const cleft = new THREE.Mesh(bishopCleftGeo, color === 'w' ? cleftAccentW : cleftAccentB);
      cleft.position.set(0.0068, 0.073, 0);
      cleft.rotation.z = -0.58;
      grp.add(cleft);
      return grp;
    }

    if (type === 'Q') {
      grp.add(new THREE.Mesh(queenGeo, mat));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const pearl = new THREE.Mesh(crownPearlGeo, mat);
        pearl.position.set(Math.sin(a) * 0.0160, 0.0928, Math.cos(a) * 0.0160);
        grp.add(pearl);
      }
      return grp;
    }

    if (type === 'K') {
      grp.add(new THREE.Mesh(kingGeo, mat));
      const crossV = new THREE.Mesh(kingCrossVGeo, mat);
      crossV.position.set(0, 0.108, 0);
      grp.add(crossV);
      const crossH = new THREE.Mesh(kingCrossHGeo, mat);
      crossH.position.set(0, 0.1105, 0);
      grp.add(crossH);
      return grp;
    }

    grp.add(new THREE.Mesh(pawnGeo, mat));
    return grp;
  }

  // 32 taşı başlangıç dizilimine yerleştir
  const pieces = [];
  const backOrder = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    [
      { type: backOrder[c], color: 'w', col: c, row: 0 },
      { type: 'P', color: 'w', col: c, row: 1 },
      { type: 'P', color: 'b', col: c, row: 6 },
      { type: backOrder[c], color: 'b', col: c, row: 7 }
    ].forEach((spec) => {
      const obj = buildChessPiece(spec.type, spec.color);
      const pos = sqToXZ(spec.col, spec.row);
      obj.position.set(pos.x, boardTopY, pos.z);
      group.add(obj);
      pieces.push({
        obj,
        type: spec.type,
        height: PIECE_HEIGHTS[spec.type] || 0.072,
        color: spec.color,
        initCol: spec.col,
        initRow: spec.row,
        col: spec.col,
        row: spec.row,
        captured: false
      });
    });
  }

  // GERÇEK İTALYAN AÇILIŞI (Giuoco Piano — 12 Hamlelik Canlı Maç!)
  const ITALIAN_OPENING = [
    { side: 'w', from: [4, 1], to: [4, 3], label: '1. e4' },
    { side: 'b', from: [4, 6], to: [4, 4], label: '1... e5' },
    { side: 'w', from: [6, 0], to: [5, 2], label: '2. Nf3' },
    { side: 'b', from: [1, 7], to: [2, 5], label: '2... Nc6' },
    { side: 'w', from: [5, 0], to: [2, 3], label: '3. Bc4' },
    { side: 'b', from: [5, 7], to: [2, 4], label: '3... Bc5' },
    { side: 'w', from: [2, 1], to: [2, 2], label: '4. c3' },
    { side: 'b', from: [6, 7], to: [5, 5], label: '4... Nf6' },
    { side: 'w', from: [3, 1], to: [3, 3], label: '5. d4' },
    { side: 'b', from: [4, 4], to: [3, 3], label: '5... exd4', capture: true },
    { side: 'w', from: [2, 2], to: [3, 3], label: '6. cxd4', capture: true },
    { side: 'b', from: [2, 4], to: [1, 3], label: '6... Bb4+' }
  ];

  // === CANLI DİJİTAL TURNUVA SATRANÇ SAATİ ===
  // YALNIZCA modellere ve Batı penceresine (-X) doğru bakan, hafif yukarı eğimli (~34°) gerçek DGT ahşap kasa!
  const CLOCK_X = 0.36;
  const CLOCK_Z = 0.10;
  const clockGrp = new THREE.Group();
  clockGrp.position.set(CLOCK_X, 0.768, CLOCK_Z);

  // Kama (wedge) kesitli otantik ahşap turnuva saati gövdesi (ön yüz -X tarafı 32° geriye eğimli, arka +X tarafı düz maun!)
  const clockShape = new THREE.Shape();
  clockShape.moveTo(-0.062, 0);
  clockShape.lineTo(0.062, 0);
  clockShape.lineTo(0.062, 0.082);
  clockShape.lineTo(-0.022, 0.082);
  clockShape.closePath();
  const clockGeo = new THREE.ExtrudeGeometry(clockShape, { depth: 0.22, bevelEnabled: false });
  clockGeo.translate(0, 0, -0.11);
  const clockBody = new THREE.Mesh(clockGeo, mahoganyMat);
  clockGrp.add(clockBody);

  // Arka (+X) tarafta sade pirinç marka rozeti (asla ikinci ekran yok!)
  const clockBackBadge = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.018, 0.068), brassMat);
  clockBackBadge.position.set(0.063, 0.042, 0);
  clockGrp.add(clockBackBadge);

  // Beyazın (-Z) ve Siyahın (+Z) üstten bastığı fiziksel metal düğmeler (plunger!)
  const plungerMat = createPhysicalMat('#D8DCE4', 0.25, 0.78);
  const plungerW = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.023, 0.024, 14), plungerMat);
  plungerW.position.set(0.020, 0.092, -0.058);
  clockGrp.add(plungerW);

  const plungerB = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.023, 0.024, 14), plungerMat);
  plungerB.position.set(0.020, 0.092, 0.058);
  clockGrp.add(plungerB);

  // Dijital LCD zamanlayıcı ekranı — SADECE -X (modellere & Batı penceresine!) bakıyor, +Y yukarı eğimli!
  const timerCanvas = document.createElement('canvas');
  timerCanvas.width = 256;
  timerCanvas.height = 112;
  const timerCtx = timerCanvas.getContext('2d');
  const timerTex = new THREE.CanvasTexture(timerCanvas);
  timerTex.colorSpace = THREE.SRGBColorSpace;
  const timerMat = new THREE.MeshBasicMaterial({ map: timerTex });

  // Eğim açısı: atan2(0.040, 0.082) ≈ 0.454 rad (26° yukarı + doğrudan -X yönüne!)
  const slopeAngle = Math.atan2(0.040, 0.082);
  const timerScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.198, 0.078), timerMat);
  timerScreen.rotation.set(0, -Math.PI / 2, 0);
  timerScreen.rotateX(-slopeAngle);
  timerScreen.position.set(-0.044, 0.042, 0);
  clockGrp.add(timerScreen);
  group.add(clockGrp);

  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  let whiteClockSec = 300;
  let blackClockSec = 300;
  let activeTurn = 'w';
  let lastClockDraw = -1;
  let currentMoveLabel = '1. e4';

  function drawChessClock() {
    const ctx = timerCtx;
    ctx.fillStyle = '#11161C';
    ctx.fillRect(0, 0, 256, 112);
    ctx.strokeStyle = '#313B48';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 106);

    // -X (tahta & pencere) yönünden saate bakınca: SOL taraf = -Z (WHITE), SAĞ taraf = +Z (BLACK)!
    const drawHalf = (x0, label, timeStr, isActive) => {
      ctx.fillStyle = isActive ? 'rgba(84, 214, 150, 0.16)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(x0 + 6, 8, 114, 68);
      ctx.fillStyle = isActive ? '#63E8A4' : '#8592A4';
      ctx.font = 'bold 12px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isActive ? `● ${label}` : label, x0 + 63, 24);

      ctx.fillStyle = isActive ? '#FFFFFF' : '#7C8798';
      ctx.font = 'bold 30px "JetBrains Mono", monospace';
      ctx.fillText(timeStr, x0 + 63, 62);
    };

    drawHalf(4, 'WHITE', fmtClock(whiteClockSec), activeTurn === 'w');
    drawHalf(128, 'BLACK', fmtClock(blackClockSec), activeTurn === 'b');

    ctx.fillStyle = '#E9B95F';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`ITALIAN GAME · ${currentMoveLabel}`, 128, 97);

    timerTex.needsUpdate = true;
  }
  drawChessClock();

  // === GENÇ ÇİFT: KARŞIDAKİ PARTNER (Ana model Kızsa Erkek, Erkekse Kız otomatik görünür!) ===
  const partnerMale = buildBackgroundPassenger({
    gender: 'male',
    coatHex: '#3B5E75',
    pantsHex: '#2C303A',
    hairHex: '#2B201A'
  });
  const partnerFemale = buildBackgroundPassenger({
    gender: 'female',
    coatHex: '#B86258',
    pantsHex: '#334052',
    hairHex: '#432B20'
  });
  [partnerMale, partnerFemale].forEach((pt) => {
    pt.root.position.set(0, 0, 0.62);
    pt.root.rotation.set(0, Math.PI, 0);
    group.add(pt.root);
  });

  // Canlı maç durum makinesi + Engel-Farkındalı (0 Taş Çakışmalı!) & Sönümlü 2-Kemikli IK!
  const PLY_DURATION = 4.4;
  let plyIndex = 0;
  let plyElapsed = 0;
  let pauseAfterMatch = 0;
  let activeMovingPiece = null;
  let activeCapturedPiece = null;
  let moveCommitted = false;
  let clockPressedForPly = false;
  let capturedCountW = 0;
  let capturedCountB = 0;

  const WHITE_REST_PT = new THREE.Vector3(0.31, 0.822, -0.22);
  const BLACK_REST_PT = new THREE.Vector3(0.31, 0.822, 0.42);
  const _wHandGoal = WHITE_REST_PT.clone();
  const _wHandSmooth = WHITE_REST_PT.clone();
  const _wHandRest = new THREE.Vector3(-0.31, 0.818, -0.22);
  const _bHandGoal = BLACK_REST_PT.clone();
  const _bHandSmooth = BLACK_REST_PT.clone();
  const _bHandRest = new THREE.Vector3(-0.31, 0.818, 0.42);
  const _tmpFrom = new THREE.Vector3();
  const _tmpTo = new THREE.Vector3();
  const _chessPoleDyn = new THREE.Vector3();
  const _elbowScenePos = new THREE.Vector3();
  const _adjHandTarget = new THREE.Vector3();
  const _capTrayTarget = new THREE.Vector3();

  let smoothWLean = 0;
  let smoothWYaw = 0;
  let smoothBLean = 0;
  let smoothBYaw = 0;
  let smoothWPoleLift = 0;
  let smoothBPoleLift = 0;
  let smoothWTransit = 0;
  let smoothBTransit = 0;
  const _wPoleSmooth = new THREE.Vector3(0.58, -0.52, -0.46);
  const _bPoleSmooth = new THREE.Vector3(-0.58, -0.52, -0.46);
  let _wExtraYSmooth = 0;
  let _bExtraYSmooth = 0;
  let captureStartPos = new THREE.Vector3();
  let captureTrayPos = new THREE.Vector3();
  let captureAssigned = false;

  const smoothstep01 = (x) => {
    const c = THREE.MathUtils.clamp(x, 0, 1);
    return c * c * (3 - 2 * c);
  };

  function findPieceAt(col, row) {
    return pieces.find((pc) => !pc.captured && pc.col === col && pc.row === row) || null;
  }

  // Sürekli (C¹ yumuşak geçişli) engel tavanı -> sınır geçişlerinde 0 ani sıçrama, 0 kol titremesi!
  function getObstacleCeilingAt(x, z, ignorePc, carryingPieceH = 0) {
    let minY = boardTopY + 0.04;
    for (const pc of pieces) {
      if (pc.captured || pc === ignorePc) continue;
      const dist = Math.hypot(pc.obj.position.x - x, pc.obj.position.z - z);
      if (dist < 0.115) {
        const proximity = 1.0 - smoothstep01((dist - 0.062) / 0.053);
        const topReq = boardTopY + pc.height + carryingPieceH + 0.048;
        const blendedY = THREE.MathUtils.lerp(boardTopY + 0.04, topReq, proximity);
        if (blendedY > minY) minY = blendedY;
      }
    }
    return Math.min(1.10, minY);
  }

  // Yol koridoru üzerindeki tüm diğer taşların yüksekliğini tarayıp güvenli geçiş yüksekliği hesaplar (0 taş çarpışması!)
  function getSafeTransitY(x0, z0, x1, z1, movingPc, carryingPieceH = 0) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const lenSq = dx * dx + dz * dz;
    let maxPieceTop = boardTopY + 0.098;
    for (const pc of pieces) {
      if (pc.captured || pc === movingPc) continue;
      const px = pc.obj.position.x;
      const pz = pc.obj.position.z;
      let tProj = 0;
      if (lenSq > 1e-6) {
        tProj = THREE.MathUtils.clamp(((px - x0) * dx + (pz - z0) * dz) / lenSq, 0, 1);
      }
      const cx = x0 + dx * tProj;
      const cz = z0 + dz * tProj;
      if (Math.hypot(px - cx, pz - cz) < 0.145) {
        maxPieceTop = Math.max(maxPieceTop, boardTopY + pc.height);
      }
    }
    return Math.min(1.10, Math.max(boardTopY + 0.200, maxPieceTop + carryingPieceH + 0.056));
  }

  // === TİTREŞİMSİZ, ZAMANSAL SÖNÜMLÜ 3B EL + ÖNKOL ÇARPIŞMA ÖNLEYİCİ IK ÇÖZÜCÜSÜ ===
  // Kesikli kare-kare sıçramalar yerine sürekli smoothstep yakınlık + zamansal pole/yükseklik sönümü -> %0 kol titremesi!
  function solveCollisionFreeChessArm(ch, arm, handPos, sideSign, poleLiftSmooth, ignorePc, isOverBoard, poleState, extraYVal, dt) {
    const basePoleY = THREE.MathUtils.lerp(-0.52, 0.10, poleLiftSmooth);
    const basePoleX = sideSign * THREE.MathUtils.lerp(0.58, 0.72, poleLiftSmooth);
    const basePoleZ = THREE.MathUtils.lerp(-0.46, -0.34, poleLiftSmooth);

    let desiredPoleX = basePoleX;
    let desiredPoleY = basePoleY;
    let desiredExtraY = 0;

    if (isOverBoard) {
      // Önce mevcut sönümlenmiş pole ile önkol konumunu ölç
      solveArmIK(group, ch, arm, handPos, sideSign, poleState, _elbowScenePos);

      let maxForearmPen = 0;
      let maxHandPen = 0;

      for (let si = 0; si < 6; si++) {
        const s = 0.24 + si * 0.14;
        const sx = THREE.MathUtils.lerp(_elbowScenePos.x, handPos.x, s);
        const sy = THREE.MathUtils.lerp(_elbowScenePos.y, handPos.y, s);
        const sz = THREE.MathUtils.lerp(_elbowScenePos.z, handPos.z, s);
        const armRad = THREE.MathUtils.lerp(0.036, 0.032, s);
        const minClearDist = armRad + 0.024;

        for (const pc of pieces) {
          if (pc.captured || pc === ignorePc) continue;
          const distXZ = Math.hypot(sx - pc.obj.position.x, sz - pc.obj.position.z);
          if (distXZ >= minClearDist + 0.042) continue;

          // Keskin if yerine C¹ yumuşak yakınlık ağırlığı -> sınırda titreme %0!
          const prox = 1.0 - smoothstep01((distXZ - minClearDist) / 0.042);
          const safeTopY = boardTopY + pc.height + 0.024;
          if (sy < safeTopY) {
            const pen = (safeTopY - sy) * prox;
            if (s < 0.74) {
              if (pen > maxForearmPen) maxForearmPen = pen;
            } else {
              if (pen > maxHandPen) maxHandPen = pen;
            }
          }
        }
      }

      if (maxForearmPen > 0.001) {
        desiredPoleY = Math.min(0.22, basePoleY + Math.min(0.18, maxForearmPen * 1.35));
        desiredPoleX = basePoleX + sideSign * Math.min(0.16, maxForearmPen * 1.2);
      }
      const totalPen = Math.max(maxHandPen, maxForearmPen * 0.55);
      if (totalPen > 0.001 && handPos.y > boardTopY + 0.115) {
        desiredExtraY = Math.min(0.065, totalPen + 0.006);
      }
    }

    const poleAlpha = 1 - Math.exp(-dt * 8.5);
    _chessPoleDyn.set(desiredPoleX, desiredPoleY, basePoleZ);
    poleState.lerp(_chessPoleDyn, poleAlpha);
    const nextExtraY = THREE.MathUtils.lerp(extraYVal, desiredExtraY, poleAlpha);

    _adjHandTarget.copy(handPos);
    _adjHandTarget.y = Math.min(1.07, _adjHandTarget.y + nextExtraY);
    solveArmIK(group, ch, arm, _adjHandTarget, sideSign, poleState, _elbowScenePos);
    return nextExtraY;
  }

  function resetMatch() {
    plyIndex = 0;
    plyElapsed = 0;
    pauseAfterMatch = 0;
    activeMovingPiece = null;
    activeCapturedPiece = null;
    moveCommitted = false;
    clockPressedForPly = false;
    captureAssigned = false;
    capturedCountW = 0;
    capturedCountB = 0;
    whiteClockSec = 300;
    blackClockSec = 300;
    activeTurn = 'w';
    smoothWLean = 0;
    smoothWYaw = 0;
    smoothBLean = 0;
    smoothBYaw = 0;
    smoothWPoleLift = 0;
    smoothBPoleLift = 0;
    smoothWTransit = 0;
    smoothBTransit = 0;
    _wPoleSmooth.set(0.58, -0.52, -0.46);
    _bPoleSmooth.set(-0.58, -0.52, -0.46);
    _wExtraYSmooth = 0;
    _bExtraYSmooth = 0;
    _wHandSmooth.copy(WHITE_REST_PT);
    _bHandSmooth.copy(BLACK_REST_PT);
    currentMoveLabel = ITALIAN_OPENING[0].label;

    for (const pc of pieces) {
      pc.col = pc.initCol;
      pc.row = pc.initRow;
      pc.captured = false;
      const pos = sqToXZ(pc.col, pc.row);
      pc.obj.position.set(pos.x, boardTopY, pos.z);
    }
    drawChessClock();
  }

  return {
    group,
    reset: resetMatch,
    cameraPreset: {
      position: [-1.42, 1.46, 1.32],
      target: [0.06, 0.88, 0.10]
    },
    zoomProfile: {
      minDistance: 0.72,
      maxDistance: 3.45,
      enablePan: false,
      minPolarAngle: 0.42,
      maxPolarAngle: Math.PI * 0.54,
      bounds: {
        minX: -2.35,
        maxX: 2.35,
        minY: 0.44,
        maxY: 2.35,
        minZ: -1.85,
        maxZ: 2.25
      }
    },
    lightConfig: {
      ambientScale: 0.72,
      a: { color: '#FFD898', intensity: 1.85, distance: 6.5, decay: 1.45, pos: [0.0, 2.05, 0.10] },
      b: { color: '#8BB2E8', intensity: 0.95, distance: 6.5, decay: 1.55, pos: [-2.10, 1.45, 0.15] }
    },
    update(ch, delta, t) {
      const dt = Math.min(delta, 0.05);
      chessCity.update(dt, t);
      const partner = ch.gender === 'female' ? partnerMale : partnerFemale;
      partnerMale.root.visible = ch.gender === 'female';
      partnerFemale.root.visible = ch.gender === 'male';

      _wHandGoal.copy(WHITE_REST_PT);
      _bHandGoal.copy(BLACK_REST_PT);

      let targetWLean = 0;
      let targetWYaw = 0;
      let targetBLean = 0;
      let targetBYaw = 0;
      let targetWPoleLift = 0;
      let targetBPoleLift = 0;
      let wInTransit = false;
      let bInTransit = false;
      let wCarryH = 0;
      let bCarryH = 0;
      let wIgnorePc = null;
      let bIgnorePc = null;

      if (pauseAfterMatch > 0) {
        pauseAfterMatch -= dt;
        if (pauseAfterMatch <= 0) {
          resetMatch();
        }
      } else {
        const mv = ITALIAN_OPENING[plyIndex];
        currentMoveLabel = mv.label;

        if (plyElapsed === 0) {
          activeMovingPiece = findPieceAt(mv.from[0], mv.from[1]);
          activeCapturedPiece = mv.capture ? findPieceAt(mv.to[0], mv.to[1]) : null;
          moveCommitted = false;
          clockPressedForPly = false;
          captureAssigned = false;
          activeTurn = mv.side;
        }

        if (activeTurn === 'w') whiteClockSec = Math.max(0, whiteClockSec - dt);
        else blackClockSec = Math.max(0, blackClockSec - dt);

        plyElapsed += dt;
        const u = Math.min(1, plyElapsed / PLY_DURATION);

        const p0 = sqToXZ(mv.from[0], mv.from[1]);
        const p1 = sqToXZ(mv.to[0], mv.to[1]);
        const pieceH = activeMovingPiece ? activeMovingPiece.height : 0.074;
        const gripY = boardTopY + pieceH + 0.022;
        const isWhite = mv.side === 'w';
        const restPt = isWhite ? WHITE_REST_PT : BLACK_REST_PT;
        const handGoal = isWhite ? _wHandGoal : _bHandGoal;
        const plungerWorldX = CLOCK_X + 0.020;
        const plungerWorldZ = CLOCK_Z + (isWhite ? -0.058 : 0.058);

        const approachSafeY = getSafeTransitY(restPt.x, restPt.z, p0.x, p0.z, activeMovingPiece, 0.025);
        const carrySafeY = getSafeTransitY(p0.x, p0.z, p1.x, p1.z, activeMovingPiece, pieceH);
        const exitSafeY = getSafeTransitY(p1.x, p1.z, plungerWorldX, plungerWorldZ, activeMovingPiece, 0.025);

        if (isWhite) wIgnorePc = activeMovingPiece;
        else bIgnorePc = activeMovingPiece;

        const setLean = (leanVal, yawVal, poleLiftVal) => {
          if (isWhite) {
            targetWLean = leanVal;
            targetWYaw = yawVal;
            targetWPoleLift = poleLiftVal;
          } else {
            targetBLean = leanVal;
            targetBYaw = -yawVal;
            targetBPoleLift = poleLiftVal;
          }
        };

        // 0.00..0.14: Sakin düşünme (el masada tahtanın tamamen dışında)
        // 0.14..0.28: ÖNCE TAM DİKEY KALKIŞ -> SONRA TÜM TAŞLARIN ÜSTÜNDEN YATAY SÜZÜLME (0 köşe kesme!)
        if (u >= 0.14 && u < 0.28 && activeMovingPiece) {
          const s = (u - 0.14) / 0.14;
          const riseS = smoothstep01(s / 0.34);
          const horizS = smoothstep01((s - 0.26) / 0.74);
          handGoal.set(
            THREE.MathUtils.lerp(restPt.x, p0.x, horizS),
            THREE.MathUtils.lerp(restPt.y, approachSafeY, riseS),
            THREE.MathUtils.lerp(restPt.z, p0.z, horizS)
          );
          if (isWhite) wInTransit = horizS > 0.02;
          else bInTransit = horizS > 0.02;
          setLean(horizS * 0.78, THREE.MathUtils.clamp(p0.x * 0.75, -0.20, 0.20) * horizS, smoothstep01(s * 2.2));
        }
        // 0.28..0.36: TAM DİKEY İNİŞ -> TAŞIN TEPESİNİ KAVRA (komşu taşlara 0 yatay temas!)
        else if (u >= 0.28 && u < 0.36 && activeMovingPiece) {
          const s = smoothstep01((u - 0.28) / 0.08);
          handGoal.set(p0.x, THREE.MathUtils.lerp(approachSafeY, gripY, s), p0.z);
          setLean(0.85, THREE.MathUtils.clamp(p0.x * 0.75, -0.20, 0.20), 1.0);
        }
        // 0.36..0.64: TAM DİKEY KALDIR -> YÜKSEK KAVİS İLE TAŞI -> HEDEF KAREYE TAM DİKEY BIRAK!
        else if (u >= 0.36 && u <= 0.64 && activeMovingPiece) {
          const mt = (u - 0.36) / 0.28;
          const horizS = smoothstep01((mt - 0.22) / 0.56);
          let curHandY;
          if (mt < 0.24) {
            curHandY = THREE.MathUtils.lerp(gripY, carrySafeY, smoothstep01(mt / 0.24));
          } else if (mt > 0.76) {
            curHandY = THREE.MathUtils.lerp(carrySafeY, gripY, smoothstep01((mt - 0.76) / 0.24));
          } else {
            curHandY = carrySafeY + Math.sin(horizS * Math.PI) * 0.022;
          }
          const curX = THREE.MathUtils.lerp(p0.x, p1.x, horizS);
          const curZ = THREE.MathUtils.lerp(p0.z, p1.z, horizS);

          activeMovingPiece.obj.position.set(curX, Math.max(boardTopY, curHandY - pieceH - 0.022), curZ);
          handGoal.set(curX, curHandY, curZ);
          if (isWhite) { wInTransit = mt >= 0.20 && mt <= 0.78; wCarryH = pieceH; }
          else { bInTransit = mt >= 0.20 && mt <= 0.78; bCarryH = pieceH; }
          setLean(0.90, THREE.MathUtils.clamp(curX * 0.75, -0.22, 0.22), 1.0);

          // Taş yeme anında alınan taşı gelen taş inmeden önce akıcı kavisle kenara al (0 üst üste binme!)
          if (mt >= 0.44 && activeCapturedPiece && !activeCapturedPiece.captured) {
            if (!captureAssigned) {
              captureAssigned = true;
              captureStartPos.copy(activeCapturedPiece.obj.position);
              if (activeCapturedPiece.color === 'w') {
                captureTrayPos.set(-0.44, 0.77, 0.24 + capturedCountW * 0.068);
                capturedCountW++;
              } else {
                captureTrayPos.set(-0.44, 0.77, -0.04 - capturedCountB * 0.068);
                capturedCountB++;
              }
            }
            const capT = smoothstep01((mt - 0.44) / 0.28);
            _capTrayTarget.lerpVectors(captureStartPos, captureTrayPos, capT);
            _capTrayTarget.y += Math.sin(capT * Math.PI) * 0.14;
            activeCapturedPiece.obj.position.copy(_capTrayTarget);
            if (capT >= 1.0) {
              activeCapturedPiece.captured = true;
              activeCapturedPiece.obj.position.copy(captureTrayPos);
            }
          }
        }
        // 0.64..0.76: TAŞTAN ÖNCE DİKEY YÜKSEL -> SONRA SATRANÇ SAATİ ÜSTÜNE SÜZÜL!
        else if (u > 0.64 && u < 0.76) {
          if (!moveCommitted && activeMovingPiece) {
            moveCommitted = true;
            activeMovingPiece.col = mv.to[0];
            activeMovingPiece.row = mv.to[1];
            activeMovingPiece.obj.position.set(p1.x, boardTopY, p1.z);
          }
          const s = (u - 0.64) / 0.12;
          const riseS = smoothstep01(s / 0.36);
          const horizS = smoothstep01((s - 0.28) / 0.72);
          const curY = s < 0.42
            ? THREE.MathUtils.lerp(gripY, exitSafeY, riseS)
            : THREE.MathUtils.lerp(exitSafeY, 0.926, smoothstep01((s - 0.42) / 0.58));
          handGoal.set(
            THREE.MathUtils.lerp(p1.x, plungerWorldX, horizS),
            curY,
            THREE.MathUtils.lerp(p1.z, plungerWorldZ, horizS)
          );
          if (isWhite) wInTransit = horizS > 0.02 && horizS < 0.92;
          else bInTransit = horizS > 0.02 && horizS < 0.92;
          setLean(
            THREE.MathUtils.lerp(0.85, 0.45, horizS),
            THREE.MathUtils.lerp(THREE.MathUtils.clamp(p1.x * 0.75, -0.22, 0.22), 0.18, horizS),
            THREE.MathUtils.lerp(1.0, 0.42, horizS)
          );
        }
        // 0.76..0.88: SATRANÇ SAATİ DÜĞMESİNE YUMUŞAKÇA BAS & KALDIR!
        else if (u >= 0.76 && u < 0.88) {
          const ct = (u - 0.76) / 0.12;
          const dip = Math.sin(ct * Math.PI);
          handGoal.set(plungerWorldX, 0.926 - dip * 0.048, plungerWorldZ);
          setLean(0.42, 0.18, 0.38);

          if (ct >= 0.45 && !clockPressedForPly) {
            clockPressedForPly = true;
            activeTurn = isWhite ? 'b' : 'w';
            drawChessClock();
          }
        }
        // 0.88..1.00: Köşe kalesine hiç yaklaşmadan yüksek kavisle dinlenme konumuna dön!
        else if (u >= 0.88) {
          const s = smoothstep01((u - 0.88) / 0.12);
          _tmpFrom.set(plungerWorldX, 0.926, plungerWorldZ);
          _tmpTo.copy(restPt);
          handGoal.lerpVectors(_tmpFrom, _tmpTo, s);
          handGoal.y += Math.sin(s * Math.PI) * 0.036;
          setLean(0.42 * (1 - s), 0.18 * (1 - s), 0.38 * (1 - s));
        }

        if (plyElapsed >= PLY_DURATION) {
          plyElapsed = 0;
          plyIndex++;
          if (plyIndex >= ITALIAN_OPENING.length) {
            pauseAfterMatch = 2.6;
          }
        }
      }

      // Tüm eğilme, bakış, dirsek yükselmesi ve el hareketlerini titreşimsiz kararlı sönümle!
      const bodyAlpha = 1 - Math.exp(-dt * 6.8);
      const handAlpha = 1 - Math.exp(-dt * 12.5);
      const poleAlpha = 1 - Math.exp(-dt * 8.5);
      smoothWLean = THREE.MathUtils.lerp(smoothWLean, targetWLean, bodyAlpha);
      smoothWYaw = THREE.MathUtils.lerp(smoothWYaw, targetWYaw, bodyAlpha);
      smoothBLean = THREE.MathUtils.lerp(smoothBLean, targetBLean, bodyAlpha);
      smoothBYaw = THREE.MathUtils.lerp(smoothBYaw, targetBYaw, bodyAlpha);
      smoothWPoleLift = THREE.MathUtils.lerp(smoothWPoleLift, targetWPoleLift, poleAlpha);
      smoothBPoleLift = THREE.MathUtils.lerp(smoothBPoleLift, targetBPoleLift, poleAlpha);
      smoothWTransit = THREE.MathUtils.lerp(smoothWTransit, wInTransit ? 1.0 : 0.0, poleAlpha);
      smoothBTransit = THREE.MathUtils.lerp(smoothBTransit, bInTransit ? 1.0 : 0.0, poleAlpha);
      _wHandSmooth.lerp(_wHandGoal, handAlpha);
      _bHandSmooth.lerp(_bHandGoal, handAlpha);

      // Yumuşak harmanlanmış geçiş yüksekliği (ani tavan kilidi sıçraması yok -> 0 el titremesi!)
      if (smoothWTransit > 0.01) {
        const ceilW = getObstacleCeilingAt(_wHandSmooth.x, _wHandSmooth.z, wIgnorePc, wCarryH);
        if (ceilW > _wHandSmooth.y) {
          _wHandSmooth.y = THREE.MathUtils.lerp(_wHandSmooth.y, ceilW, smoothWTransit);
        }
      }
      if (smoothBTransit > 0.01) {
        const ceilB = getObstacleCeilingAt(_bHandSmooth.x, _bHandSmooth.z, bIgnorePc, bCarryH);
        if (ceilB > _bHandSmooth.y) {
          _bHandSmooth.y = THREE.MathUtils.lerp(_bHandSmooth.y, ceilB, smoothBTransit);
        }
      }

      // Taş kavrandığı anda taşın konumu doğrudan elin pürüzsüz koordinatına sabitlenir -> el ve taş %100 bütünleşik!
      if (activeMovingPiece && !moveCommitted && plyElapsed > 0) {
        const uCur = Math.min(1, plyElapsed / PLY_DURATION);
        if (uCur >= 0.36 && uCur <= 0.64) {
          const curHand = activeTurn === 'w' ? _wHandSmooth : _bHandSmooth;
          activeMovingPiece.obj.position.set(
            curHand.x,
            Math.max(boardTopY, curHand.y - activeMovingPiece.height - 0.022),
            curHand.z
          );
        }
      }

      // Saat düğmelerinin fiziksel inip kalkma animasyonu
      plungerW.position.y = THREE.MathUtils.lerp(plungerW.position.y, activeTurn === 'w' ? 0.095 : 0.083, 0.25);
      plungerB.position.y = THREE.MathUtils.lerp(plungerB.position.y, activeTurn === 'b' ? 0.095 : 0.083, 0.25);

      if (t - lastClockDraw > 0.25) {
        lastClockDraw = t;
        drawChessClock();
      }

      // === BEYAZ OYUNCU (Kalça minderin tam üstünde, ayaklar halıya düz basar, doğal satranç duruşu!) ===
      const wp = ch.parts;
      ch.root.position.set(0, 0, -0.44);
      ch.root.rotation.set(0, 0, 0);
      wp.hips.position.set(0, 0.542, smoothWLean * 0.016);
      wp.leftLeg.hip.rotation.set(-1.36, 0.04, 0);
      wp.leftLeg.knee.rotation.set(1.644, 0, 0);
      wp.leftLeg.foot.rotation.set(-0.284, 0, 0);
      wp.rightLeg.hip.rotation.set(-1.36, -0.04, 0);
      wp.rightLeg.knee.rotation.set(1.644, 0, 0);
      wp.rightLeg.foot.rotation.set(-0.284, 0, 0);

      wp.torso.rotation.set(0.05 + smoothWLean * 0.055, smoothWYaw * 0.85, 0);
      wp.headPivot.rotation.set(0.17 + smoothWLean * 0.018, Math.sin(t * 0.65) * 0.06 + smoothWYaw * 0.55, 0);

      _wHandRest.set(-0.31, 0.812, -0.20);
      _wExtraYSmooth = solveCollisionFreeChessArm(
        ch, wp.rightArm, _wHandSmooth, 1, smoothWPoleLift, wIgnorePc, smoothWPoleLift > 0.08, _wPoleSmooth, _wExtraYSmooth, dt
      );
      solveArmIK(group, ch, wp.leftArm, _wHandRest, -1);
      // Dünya-aşağı kilitli anatomik el pozları: avuç DAİMA AŞAĞI bakar!
      const wRightRoll = computeHandRollForWorldPalm(group, wp.rightArm, _palmDownScene, -Math.PI);
      const wLeftRoll = computeHandRollForWorldPalm(group, wp.leftArm, _palmDownScene, Math.PI);
      const wPoseName = wIgnorePc ? (smoothWPoleLift > 0.55 ? 'pinch' : smoothWPoleLift > 0.25 ? 'point' : 'deskRest') : 'deskRest';
      wp.rightArm.setHandPose?.(wPoseName, wPoseName === 'deskRest' ? 1.0 : Math.min(1, smoothWPoleLift * 1.25), {
        roll: wRightRoll,
        pitch: wPoseName === 'deskRest' ? 0.16 : -0.08
      });
      wp.leftArm.setHandPose?.('deskRest', 1.0, { roll: wLeftRoll, pitch: 0.16 });

      // === SİYAH OYUNCU (Kalça minderin tam üstünde, ayaklar halıya düz basar, doğal satranç duruşu!) ===
      const bp = partner.parts;
      partner.root.position.set(0, 0, 0.64);
      partner.root.rotation.set(0, Math.PI, 0);
      bp.hips.position.set(0, 0.542, smoothBLean * 0.016);
      bp.leftLeg.hip.rotation.set(-1.36, 0.04, 0);
      bp.leftLeg.knee.rotation.set(1.644, 0, 0);
      bp.leftLeg.foot.rotation.set(-0.284, 0, 0);
      bp.rightLeg.hip.rotation.set(-1.36, -0.04, 0);
      bp.rightLeg.knee.rotation.set(1.644, 0, 0);
      bp.rightLeg.foot.rotation.set(-0.284, 0, 0);

      bp.torso.rotation.set(0.05 + smoothBLean * 0.055, smoothBYaw * 0.85, 0);
      bp.headPivot.rotation.set(0.17 + smoothBLean * 0.018, Math.sin(t * 0.62 + 1.8) * 0.06 + smoothBYaw * 0.55, 0);

      _bHandRest.set(-0.31, 0.812, 0.40);
      _bExtraYSmooth = solveCollisionFreeChessArm(
        partner, bp.leftArm, _bHandSmooth, -1, smoothBPoleLift, bIgnorePc, smoothBPoleLift > 0.08, _bPoleSmooth, _bExtraYSmooth, dt
      );
      solveArmIK(group, partner, bp.rightArm, _bHandRest, 1);
      const bLeftRoll = computeHandRollForWorldPalm(group, bp.leftArm, _palmDownScene, Math.PI);
      const bRightRoll = computeHandRollForWorldPalm(group, bp.rightArm, _palmDownScene, -Math.PI);
      const bPoseName = bIgnorePc ? (smoothBPoleLift > 0.55 ? 'pinch' : smoothBPoleLift > 0.25 ? 'point' : 'deskRest') : 'deskRest';
      bp.leftArm.setHandPose?.(bPoseName, bPoseName === 'deskRest' ? 1.0 : Math.min(1, smoothBPoleLift * 1.25), {
        roll: bLeftRoll,
        pitch: bPoseName === 'deskRest' ? 0.16 : -0.08
      });
      bp.rightArm.setHandPose?.('deskRest', 1.0, { roll: bRightRoll, pitch: 0.16 });
    }
  };
}

// ============================================================================
// 4. AEROBİK SPOR — HALKIN KULLANABİLDİĞİ PROFESYONEL OVAL ATLETİZM PİSTİ
//    (Spor kıyafeti, ter damlası animasyonu & hafif yorgun zorlanan yüz ifadesi!)
// ============================================================================

function buildAthleticRunner(gender = 'female') {
  const isFemale = gender === 'female';
  const root = new THREE.Group();
  root.name = `athletic_runner_${gender}`;

  const skinMat = createPhysicalMat(isFemale ? '#ECC0A8' : '#E4B598', 0.44, 0.02);
  const hairMat = createPhysicalMat(isFemale ? '#3A251D' : '#29201C', 0.54, 0.02);
  const jerseyMat = createPhysicalMat(isFemale ? '#2A9182' : '#2E669E', 0.72, 0.02);
  const stripeMat = createPhysicalMat('#F7F9FC', 0.70, 0.0);
  const shortsMat = createPhysicalMat('#1F2530', 0.78, 0.02);
  const sockMat = createPhysicalMat('#F5F7FA', 0.80, 0.0);
  const shoeMat = createPhysicalMat(isFemale ? '#E65B4C' : '#35B89A', 0.52, 0.04);
  const soleMat = createPhysicalMat('#FAFBFD', 0.62, 0.0);
  const headbandMat = createPhysicalMat(isFemale ? '#E9B95F' : '#E05A4E', 0.76, 0.0);
  const eyeMat = createPhysicalMat('#1D1715', 0.18, 0.0);
  const flushedBlushMat = createPhysicalMat('#DF6462', 0.62, 0.0, { opacity: 0.54 });
  const mouthInteriorMat = createPhysicalMat('#6E2C2E', 0.55, 0.0);
  const sweatMat = new THREE.MeshBasicMaterial({
    color: '#D4F4FF',
    transparent: true,
    opacity: 0.88
  });

  // Kalça & Spor Şortu
  const hips = new THREE.Group();
  hips.position.set(0, 0.88, 0);
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.148 : 0.155, 20, 16), shortsMat);
  pelvis.scale.set(1.06, 0.76, 0.84);
  hips.add(pelvis);

  const waistBand = new THREE.Mesh(new THREE.TorusGeometry(isFemale ? 0.140 : 0.148, 0.014, 8, 24), stripeMat);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.06, 0.80, 1.0);
  waistBand.position.set(0, 0.042, 0);
  hips.add(waistBand);

  // Atletik Forma Gövdesi + Göğüs Yarış Numarası (42)
  const torso = new THREE.Group();
  torso.position.set(0, 0.055, 0);
  hips.add(torso);

  const torsoProfile = isFemale
    ? [
        new THREE.Vector2(0.01, 0), new THREE.Vector2(0.142, 0.02),
        new THREE.Vector2(0.126, 0.16), new THREE.Vector2(0.162, 0.34),
        new THREE.Vector2(0.152, 0.436), new THREE.Vector2(0.098, 0.466),
        new THREE.Vector2(0.070, 0.470), new THREE.Vector2(0.054, 0.452)
      ]
    : [
        new THREE.Vector2(0.01, 0), new THREE.Vector2(0.150, 0.02),
        new THREE.Vector2(0.158, 0.18), new THREE.Vector2(0.188, 0.38),
        new THREE.Vector2(0.176, 0.466), new THREE.Vector2(0.106, 0.496),
        new THREE.Vector2(0.074, 0.500), new THREE.Vector2(0.056, 0.482)
      ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 26), jerseyMat);
  torsoMesh.scale.set(1.08, 1.0, 0.76);
  torso.add(torsoMesh);

  // Sportif forma yuvarlak yaka şeridi (CCW dışa bakan normaller + geniş Z açıklığı -> 0 boyun çakışması!)
  const jCollarGrp = new THREE.Group();
  jCollarGrp.position.set(0, isFemale ? 0.474 : 0.504, 0.006);
  jCollarGrp.rotation.x = 0.04;
  jCollarGrp.scale.set(1.06, 1.0, 0.96);
  const jCollarProfile = [
    new THREE.Vector2(0.082, -0.016),
    new THREE.Vector2(0.084,  0.002),
    new THREE.Vector2(0.076,  0.012),
    new THREE.Vector2(0.064,  0.012),
    new THREE.Vector2(0.058,  0.004),
    new THREE.Vector2(0.058, -0.014)
  ];
  jCollarGrp.add(new THREE.Mesh(new THREE.LatheGeometry(jCollarProfile, 26), stripeMat));
  const jCollarWell = new THREE.Mesh(
    new THREE.CircleGeometry(0.059, 20),
    createPhysicalMat('#2C211D', 0.92, 0.0)
  );
  jCollarWell.rotation.x = -Math.PI / 2;
  jCollarWell.position.set(0, -0.012, 0);
  jCollarGrp.add(jCollarWell);
  torso.add(jCollarGrp);

  // Göğüste sportif numara etiketi (42)
  const bibTex = makeCanvasTex(128, 96, (ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = isFemale ? '#2A9182' : '#2E669E';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = '#1E2430';
    ctx.font = 'bold 54px "JetBrains Mono", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('42', w / 2, 58);
  });
  const raceBib = new THREE.Mesh(
    new THREE.PlaneGeometry(0.135, 0.095),
    createPhysicalMat('#FFFFFF', 0.75, 0.0, { map: bibTex })
  );
  raceBib.position.set(0, 0.27, isFemale ? 0.128 : 0.145);
  torso.add(raceBib);

  // Boyun & Kafa: headPivot tam yaka tabanında -> koşarken baş salınımında sıfır yaka geçmesi!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, isFemale ? 0.474 : 0.504, 0.006);
  torso.add(headPivot);

  const runnerNeckProfile = [
    new THREE.Vector2(0.043, -0.010),
    new THREE.Vector2(0.043,  0.004),
    new THREE.Vector2(0.042,  0.044),
    new THREE.Vector2(0.045,  0.092),
    new THREE.Vector2(0.048,  0.136)
  ];
  const neck = new THREE.Mesh(new THREE.LatheGeometry(runnerNeckProfile, 24), skinMat);
  headPivot.add(neck);

  const headCenter = new THREE.Group();
  headCenter.position.set(0, 0.237, 0.01);
  headPivot.add(headCenter);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.164, 28, 22), skinMat);
  headMesh.scale.set(0.93, 1.08, 0.96);
  headMesh.userData.isCharacterHead = true;
  headCenter.add(headMesh);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), skinMat);
    ear.scale.set(0.5, 1.05, 0.72);
    ear.position.set(side * 0.152, -0.008, -0.012);
    headCenter.add(ear);

    // Hafif kısılmış odaklanmış yorgun gözler
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 12, 10), eyeMat);
    eye.scale.set(1.05, 0.78, 0.9);
    eye.position.set(side * 0.054, 0.010, 0.148);
    headCenter.add(eye);

    // İçe doğru hafif çatık, azimli/zorlanan kaşlar!
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0052, 0.028, 4, 8), hairMat);
    brow.rotation.z = Math.PI / 2 + side * 0.22;
    brow.position.set(side * 0.052, 0.042, 0.151);
    headCenter.add(brow);

    // Efordan kızarmış sıcak yanaklar
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), flushedBlushMat);
    cheek.scale.set(1.22, 0.68, 0.34);
    cheek.position.set(side * 0.082, -0.022, 0.132);
    headCenter.add(cheek);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), skinMat);
  nose.scale.set(0.82, 1.15, 0.92);
  nose.position.set(0, -0.014, 0.163);
  headCenter.add(nose);

  // Nefes nefese açık ağız (koşarken göğüsle birlikte ritmik büyüyüp küçülür!)
  const breathMouth = new THREE.Mesh(new THREE.SphereGeometry(0.020, 12, 10), mouthInteriorMat);
  breathMouth.scale.set(1.15, 0.78, 0.42);
  breathMouth.position.set(0, -0.048, 0.149);
  headCenter.add(breathMouth);

  // Alın spor ter bandı!
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.018, 10, 28), headbandMat);
  headband.rotation.x = Math.PI / 2 - 0.16;
  headband.scale.set(0.95, 1.0, 1.0);
  headband.position.set(0, 0.072, 0.005);
  headCenter.add(headband);

  // Saç (kızda yüksek spor at kuyruğu, erkekte kısa atletik saç)
  if (isFemale) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat);
    cap.scale.set(0.99, 1.04, 1.02);
    cap.position.set(0, 0.030, -0.024);
    cap.rotation.x = -0.34;
    headCenter.add(cap);
    const ponyRoot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), hairMat);
    ponyRoot.position.set(0, 0.090, -0.186);
    headCenter.add(ponyRoot);
    const ponyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.090, -0.186),
      new THREE.Vector3(0, 0.068, -0.265),
      new THREE.Vector3(0, -0.060, -0.290),
      new THREE.Vector3(0, -0.175, -0.255)
    ]);
    headCenter.add(new THREE.Mesh(new THREE.TubeGeometry(ponyCurve, 14, 0.044, 10, false), hairMat));
    const ponyTip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), hairMat);
    ponyTip.position.set(0, -0.175, -0.255);
    headCenter.add(ponyTip);
  } else {
    // Modern, temiz ve doğal atletik erkek saç kesimi (yanlar toplu, üstte katmanlı dalgalı hacim!)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.170, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
    cap.scale.set(0.99, 1.05, 1.02);
    cap.position.set(0, 0.030, -0.024);
    cap.rotation.x = -0.30;
    headCenter.add(cap);

    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.156, 20, 14), hairMat);
    backHair.scale.set(0.96, 0.94, 0.82);
    backHair.position.set(0, -0.004, -0.066);
    headCenter.add(backHair);

    [
      [-0.064, 0.156, 0.056, 0.054, 1.22, 0.72, 0.92],
      [0.012, 0.174, 0.062, 0.064, 1.28, 0.76, 0.90],
      [0.080, 0.150, 0.044, 0.052, 1.15, 0.72, 0.88],
      [-0.018, 0.168, -0.012, 0.060, 1.25, 0.74, 0.96]
    ].forEach(([x, y, z, r, sx, sy, sz]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), hairMat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      headCenter.add(m);
    });
  }

  // 8 PARLAYAN 3B TER DAMLASI (Şakaklardan ve alından süzülüp sıçrar!)
  const sweatDrops = [];
  const dropGeo = new THREE.SphereGeometry(0.011, 8, 6);
  for (let i = 0; i < 8; i++) {
    const drop = new THREE.Mesh(dropGeo, sweatMat.clone());
    drop.scale.set(0.72, 1.45, 0.72);
    const side = i % 2 === 0 ? -1 : 1;
    drop.userData = {
      side,
      phase: i / 8,
      baseX: side * (0.095 + (i % 3) * 0.022),
      baseY: 0.055 - (i % 2) * 0.02,
      baseZ: 0.115 - (i % 3) * 0.028
    };
    headCenter.add(drop);
    sweatDrops.push(drop);
  }

  const neuralHaloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#5FB5A6'),
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const neuralHalo = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.007, 10, 48), neuralHaloMat);
  neuralHalo.rotation.x = Math.PI / 2;
  neuralHalo.position.set(0, 0.275, 0);
  headCenter.add(neuralHalo);

  // Kısa kollu atletik kollar (kısa forma kolu + çıplak sportif kol!)
  const shoulderX = isFemale ? 0.188 : 0.212;
  const shoulderY = isFemale ? 0.40 : 0.43;
  function buildSportArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * shoulderX, shoulderY, 0);
    torso.add(shoulder);
    shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), jerseyMat));
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.045, 0.10, 14), jerseyMat);
    sleeve.position.set(0, -0.05, 0);
    shoulder.add(sleeve);
    const upperBare = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.039, 0.15, 14), skinMat);
    upperBare.position.set(0, -0.17, 0);
    shoulder.add(upperBare);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.039, 12, 10), skinMat));
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.031, 0.21, 14), skinMat);
    forearm.position.set(0, -0.11, 0);
    elbow.add(forearm);
    // Bilekte spor bilekliği + 5 parmaklı anatomik koşucu eli!
    const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.033, 0.042, 12), headbandMat);
    wristBand.position.set(0, -0.19, 0);
    elbow.add(wristBand);
    const handRig = buildAnatomicalHand(side, skinMat);
    handRig.root.position.set(0, -0.228, 0.002);
    handRig.setPose('fist', 0.72);
    elbow.add(handRig.root);
    return { shoulder, elbow, hand: handRig.root, handRig, setHandPose: handRig.setPose };
  }
  const leftArm = buildSportArm(-1);
  const rightArm = buildSportArm(1);

  // Spor şortlu, çıplak atletik bacaklar & yastıklı koşu ayakkabıları
  function buildSportLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.094, -0.04, 0);
    hips.add(hip);
    hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), shortsMat));
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.060, 0.19, 14), shortsMat);
    shortLeg.position.set(0, -0.10, 0);
    hip.add(shortLeg);
    const thighBare = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.049, 0.19, 14), skinMat);
    thighBare.position.set(0, -0.28, 0);
    hip.add(thighBare);

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);
    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.049, 12, 10), skinMat));
    const shinBare = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.037, 0.27, 14), skinMat);
    shinBare.position.set(0, -0.14, 0);
    knee.add(shinBare);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.037, 0.095, 12), sockMat);
    sock.position.set(0, -0.32, 0);
    knee.add(sock);

    const foot = new THREE.Group();
    foot.position.set(0, -0.375, 0.025);
    knee.add(foot);
    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.047, 0.11, 8, 14), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.0, 1.0, 0.68);
    shoeUpper.position.set(0, -0.004, 0.034);
    foot.add(shoeUpper);
    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.028, 0.20), soleMat);
    shoeSole.position.set(0, -0.034, 0.034);
    foot.add(shoeSole);

    return { hip, knee, foot };
  }
  const leftLeg = buildSportLeg(-1);
  const rightLeg = buildSportLeg(1);

  return {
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
      breathMouth,
      sweatDrops,
      headphones: { visible: false },
      pencil: { visible: false },
      phoneGroup: { visible: false },
      bookGroup: { visible: false }
    }
  };
}

export function buildExerciseScene() {
  const group = new THREE.Group();
  group.name = 'scene_growth_exercise';

  // === UFKA KADAR 360° KUSURSUZ KAYNAŞAN GÜNDÜZ GÖKYÜZÜ, YÜKSEK BULUTLAR & UZAK UFUK ===
  // camera.far = 420 -> Tüm uzak geometri binalardan >100m geride, 0 çakışma ve 0 yapay sis bloğu!
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(240, 32, 18),
    new THREE.MeshBasicMaterial({ map: createDaySkyPanoramaTexture(), side: THREE.BackSide, depthWrite: false })
  );
  skyDome.renderOrder = -12;
  group.add(skyDome);

  // Çok tonlu doğal park/çayır zemini (düz tek renkli plastik yeşil yerine doğal peyzaj!)
  const parklandTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#538953';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const px = (i * 61) % w;
      const py = (i * 97) % h;
      const r = 18 + (i % 5) * 10;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(66, 122, 68, 0.24)' : 'rgba(104, 152, 88, 0.20)';
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  parklandTex.wrapS = THREE.RepeatWrapping;
  parklandTex.wrapT = THREE.RepeatWrapping;
  parklandTex.repeat.set(22, 22);
  const outerGrass = new THREE.Mesh(
    new THREE.CircleGeometry(225, 64),
    createPhysicalMat('#FFFFFF', 0.94, 0.0, { map: parklandTex })
  );
  outerGrass.rotation.x = -Math.PI / 2;
  outerGrass.position.set(0, -0.04, 0);
  group.add(outerGrass);

  // Yumuşak uzak ufuk geçiş bandı (yalnızca r = 210m en dış sınırda — binalara asla yaklaşmaz!)
  const hazeTex = makeCanvasTex(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, 'rgba(190, 222, 246, 0.00)');
    g.addColorStop(0.45, 'rgba(202, 228, 246, 0.38)');
    g.addColorStop(0.74, 'rgba(182, 212, 226, 0.86)');
    g.addColorStop(0.92, 'rgba(126, 168, 134, 0.98)');
    g.addColorStop(1.00, 'rgba(84, 136, 86, 1.00)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const horizonHazeRing = new THREE.Mesh(
    new THREE.CylinderGeometry(210, 210, 56, 64, 1, true),
    new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, side: THREE.BackSide, depthWrite: false })
  );
  horizonHazeRing.position.set(0, 18, 0);
  horizonHazeRing.renderOrder = -10;
  group.add(horizonHazeRing);

  // Teğetsel hizalı uzak alçak ufuk tepeleri (r = 165m, radyal kalınlık yalnızca 12m -> binalardan >115m uzakta, %0 çakışma!)
  const distantRidgeMat = createPhysicalMat('#7FA396', 0.95, 0.0);
  for (let hi = 0; hi < 24; hi++) {
    const ang = (hi / 24) * Math.PI * 2;
    const hr = 164 + (hi % 3) * 6;
    const ridgeH = 11 + (hi % 4) * 3.2;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(12, 12, 8), distantRidgeMat);
    // Z ekseni radyal (1.0 -> 12m), X ekseni çembere TEĞET (3.2 -> 38m geniş ufuk sırtı!)
    hill.scale.set(3.2, ridgeH / 12, 1.0);
    hill.position.set(Math.cos(ang) * hr, -2.5, Math.sin(ang) * hr);
    hill.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
    group.add(hill);
  }

  // Gerçekçi yüksek irtifa gündüz bulutları (Y = 58..76m, r = 135..175m — yalnızca gökyüzünde, binalardan çok yüksekte!)
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#F7FAFD', transparent: true, opacity: 0.78, depthWrite: false });
  for (let ci = 0; ci < 10; ci++) {
    const ang = (ci / 10) * Math.PI * 2 + 0.3;
    const cr = 140 + (ci % 3) * 16;
    const cy = 62 + (ci % 3) * 7;
    const clGrp = new THREE.Group();
    clGrp.position.set(Math.cos(ang) * cr, cy, Math.sin(ang) * cr);
    clGrp.rotation.y = -ang;
    [[-7, 0, 0, 6.2], [0, 2.2, 0.6, 8.2], [8, 0.4, -0.4, 6.0], [2.5, -0.8, 1.2, 5.4]].forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), cloudMat);
      puff.scale.set(1.45, 0.52, 0.95);
      puff.position.set(px, py, pz);
      clGrp.add(puff);
    });
    group.add(clGrp);
  }

  // === BÖLGE 1: DOKULU MODERN ATLETİZM & FİTNESS KOMPLEKSİ PLAZASI + ÇEVRE ÇİTİ ===
  // Stadyum sınırı: x ∈ [-21.8, +21.8], z ∈ [-18.8, +13.8]
  const concreteMat = createPhysicalMat('#C2C4C8', 0.88, 0.02);
  const curbMat = createPhysicalMat('#ADB0B6', 0.88, 0.02);
  const railMetalMat = createPhysicalMat('#3E4856', 0.45, 0.62);

  // Düz gri yüzey yerine derzli, taş dokulu modern atletizm tesisi zemini!
  const plazaTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#C6C3BA';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(110, 108, 102, 0.26)';
    ctx.lineWidth = 2;
    for (let i = 0; i < w; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(60,55,48,0.05)';
        ctx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
      }
    }
  });
  plazaTex.wrapS = THREE.RepeatWrapping;
  plazaTex.wrapT = THREE.RepeatWrapping;
  plazaTex.repeat.set(14, 10);
  const stadiumDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(43.6, 32.6),
    createPhysicalMat('#FFFFFF', 0.88, 0.0, { map: plazaTex })
  );
  stadiumDeck.rotation.x = -Math.PI / 2;
  stadiumDeck.position.set(0, -0.018, -2.5);
  group.add(stadiumDeck);

  // Saha içi taş bordürlü dokulu peyzaj çalı şeritleri (çit diplerinde doğal mimari çit bitkisi!)
  const hedgeTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#366840';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#2B5634' : i % 3 === 1 ? '#457D4E' : '#528A59';
      ctx.fillRect((i * 29) % w, (i * 47) % h, 9, 9);
    }
  });
  hedgeTex.wrapS = THREE.RepeatWrapping;
  hedgeTex.wrapT = THREE.RepeatWrapping;
  hedgeTex.repeat.set(18, 1);
  const trimShrubMat = createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: hedgeTex });
  [[-21.2, -2.5, 0.72, 29.0], [21.2, -2.5, 0.72, 29.0], [0, -18.2, 40.0, 0.72]].forEach(([sx, sz, sw, sd]) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.14, 0.20, sd + 0.14), curbMat);
    planter.position.set(sx, 0.10, sz);
    group.add(planter);
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.46, sd), trimShrubMat);
    hedge.position.set(sx, 0.40, sz);
    group.add(hedge);
  });

  // Güney giriş bağlantı yolu (kapıdan şehir kaldırımına!)
  const gateWalkway = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.2), createPhysicalMat('#C9C5BC', 0.90, 0.0));
  gateWalkway.rotation.x = -Math.PI / 2;
  gateWalkway.position.set(0, -0.012, 15.6);
  group.add(gateWalkway);

  // Şeffaf tel örgü doku + yeşil çelik stadyum çiti (x = ±21.8, z = -18.8, z = +13.8; Güney kapısı x ∈ [-3.2, +3.2] açık!)
  const wireMeshTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(42, 82, 58, 0.52)';
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 16) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  });
  wireMeshTex.wrapS = THREE.RepeatWrapping;
  wireMeshTex.wrapT = THREE.RepeatWrapping;
  const fencePostMat = createPhysicalMat('#2A543E', 0.58, 0.38);
  const fenceRailMat = createPhysicalMat('#36664D', 0.60, 0.34);

  function addFenceSpan(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const ang = Math.atan2(x2 - x1, z2 - z1);

    const spanGrp = new THREE.Group();
    spanGrp.position.set(mx, 0, mz);
    spanGrp.rotation.y = ang;

    // Alçak beton bordür duvarı + üst/orta çelik profil + yarı-saydam tel örgü
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, len), curbMat);
    curb.position.set(0, 0.12, 0);
    spanGrp.add(curb);

    [2.12, 1.16].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, len), fenceRailMat);
      rail.position.set(0, ry, 0);
      spanGrp.add(rail);
    });

    const tex = wireMeshTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, Math.round(len * 0.85)), 1.5);
    const meshPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(len, 1.88),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    );
    meshPlane.rotation.y = Math.PI / 2;
    meshPlane.position.set(0, 1.18, 0);
    spanGrp.add(meshPlane);

    const steps = Math.max(2, Math.round(len / 3.8));
    for (let i = 0; i <= steps; i++) {
      const lz = -len * 0.5 + (i / steps) * len;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.050, 2.18, 6), fencePostMat);
      post.position.set(0, 1.09, lz);
      spanGrp.add(post);
    }
    group.add(spanGrp);
  }

  addFenceSpan(-21.8, -18.8, 21.8, -18.8);  // Kuzey çiti
  addFenceSpan(-21.8, -18.8, -21.8, 13.8);  // Batı çiti
  addFenceSpan(21.8, -18.8, 21.8, 13.8);    // Doğu çiti
  addFenceSpan(-21.8, 13.8, -3.2, 13.8);    // Güney sol çiti
  addFenceSpan(3.2, 13.8, 21.8, 13.8);      // Güney sağ çiti

  // Güney açık halk giriş kapısı taş sütunları (x = ±3.2, z = 13.8)
  [-3.2, 3.2].forEach((gx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.45, 0.46), curbMat);
    pillar.position.set(gx, 1.225, 13.8);
    group.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), railMetalMat);
    cap.position.set(gx, 2.52, 13.8);
    group.add(cap);
  });

  // === BÖLGE 2: GÜNEY ASFALT ŞEHİR CADDESİ, KALDIRIMLAR, SOKAK LAMBALARI & GERÇEKÇİ ARAÇLAR ===
  const sidewalkMat = createPhysicalMat('#BDBAB2', 0.90, 0.0);
  const northSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(130, 3.2), sidewalkMat);
  northSidewalk.rotation.x = -Math.PI / 2;
  northSidewalk.position.set(0, -0.020, 15.8);
  group.add(northSidewalk);

  const southSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(130, 2.6), sidewalkMat);
  southSidewalk.rotation.x = -Math.PI / 2;
  southSidewalk.position.set(0, -0.020, 25.1);
  group.add(southSidewalk);

  const roadTex = createAsphaltRoadTexture().clone();
  roadTex.needsUpdate = true;
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(18, 1);
  const cityAve = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 6.4),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: roadTex })
  );
  cityAve.rotation.x = -Math.PI / 2;
  cityAve.position.set(0, -0.015, 20.6);
  group.add(cityAve);

  // Kaldırım sokak lambaları (ağaçlardan %100 uzak konumlar!)
  const stLampBulb = new THREE.MeshBasicMaterial({ color: '#FFF4D4' });
  [-22.5, -13.2, -4.4, 4.4, 13.2, 22.5].forEach((lx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 4.6, 8), railMetalMat);
    pole.position.set(lx, 2.3, 17.1);
    group.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.85), railMetalMat);
    arm.position.set(lx, 4.55, 17.5);
    group.add(arm);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.34), stLampBulb);
    lamp.position.set(lx, 4.48, 17.85);
    group.add(lamp);
  });

  // Cadde üzerinde 3 gerçekçi park/seyir halinde gündüz şehir otomobili (dioramaMaterials'dan!)
  [
    [-15.0, 19.0, Math.PI / 2, '#2F5E8E'],
    [12.5, 19.0, Math.PI / 2, '#C44B3E'],
    [-2.5, 22.2, -Math.PI / 2, '#D8DCE4']
  ].forEach(([cx, cz, ry, col]) => {
    const car = buildRealisticCityCar(col, { lightsOn: false });
    car.position.set(cx, -0.01, cz);
    car.rotation.y = ry;
    group.add(car);
  });

  // === BÖLGE 3: 360° GERÇEKÇİ ÇEŞİTLİ MİMARİLİ MAHALLE BİNALARI + UZAK ŞEHİR SİLUETİ + KORULUK KUŞAĞI ===
  const cityAptTexA = makeCanvasTex(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#E2D8C8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7E7266';
    ctx.fillRect(0, h - 42, w, 42);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#4B6782';
        ctx.fillRect(16 + c * 58, 18 + r * 48, 38, 28);
        ctx.fillStyle = '#CFC4B4';
        ctx.fillRect(12 + c * 58, 46 + r * 48, 46, 6);
      }
    }
  });
  const cityAptTexB = makeCanvasTex(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#CBB9A5';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#54616E';
    ctx.fillRect(0, h - 40, w, 40);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#3C546B';
        ctx.fillRect(18 + c * 58, 18 + r * 48, 38, 30);
      }
    }
  });
  const cityAptTexC = makeCanvasTex(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#D5C5BD';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#495E72';
        ctx.fillRect(18 + c * 58, 14 + r * 46, 36, 26);
        ctx.fillStyle = '#F2ECE4';
        ctx.fillRect(16 + c * 58, 40 + r * 46, 40, 4);
      }
    }
  });
  const cAptMatA = createPhysicalMat('#FFFFFF', 0.84, 0.0, { map: cityAptTexA });
  const cAptMatB = createPhysicalMat('#FFFFFF', 0.84, 0.0, { map: cityAptTexB });
  const cAptMatC = createPhysicalMat('#FFFFFF', 0.84, 0.0, { map: cityAptTexC });
  const cRoofMat = createPhysicalMat('#5B4A44', 0.82, 0.02);
  const cTileRoofMat = createPhysicalMat('#9C4E3C', 0.78, 0.02);
  const cParapetMat = createPhysicalMat('#B8B2A8', 0.85, 0.02);
  const exGlassMat = createReflectiveGlassMat('day', { color: '#82B6DE', opacity: 0.48, intensity: 2.2, metalness: 0.30 });
  const exGlassCoreMat = createPhysicalMat('#4E6780', 0.65, 0.08);
  const exAwningRed = createPhysicalMat('#A8423A', 0.82, 0.0);
  const exAwningBlue = createPhysicalMat('#325B84', 0.82, 0.0);

  // Ön halka (r ≈ 32..36m) — her bina farklı mimari detaylara sahip (kırma çatı, 3B balkonlar, yansımalı cam cephe!)
  [
    // Kuzey sırası (z = -31.5)
    [-31, -31.5, 8.2, 13.5, 7.0, cAptMatA, 'balcony', 'south'],
    [-19, -32.0, 8.8, 16.0, 7.0, cAptMatB, 'glass', 'south'],
    [-6.5, -31.8, 9.2, 14.0, 7.0, cAptMatC, 'terracotta', 'south'],
    [6.5, -32.0, 9.0, 17.0, 7.0, cAptMatA, 'glass', 'south'],
    [19, -31.5, 8.6, 13.0, 7.0, cAptMatB, 'balcony', 'south'],
    [31, -31.0, 8.2, 15.0, 7.0, cAptMatC, 'terracotta', 'south'],
    // Doğu sırası (x = +34.5)
    [34.5, -18, 7.5, 14.5, 8.5, cAptMatA, 'balcony', 'west'],
    [35.0, -5, 7.5, 12.0, 8.5, cAptMatC, 'terracotta', 'west'],
    [34.5, 8, 7.5, 15.5, 8.5, cAptMatB, 'glass', 'west'],
    // Batı sırası (x = -34.5)
    [-34.5, -18, 7.5, 13.0, 8.5, cAptMatB, 'terracotta', 'east'],
    [-35.0, -5, 7.5, 16.0, 8.5, cAptMatA, 'glass', 'east'],
    [-34.5, 8, 7.5, 12.5, 8.5, cAptMatC, 'balcony', 'east'],
    // Güney sırası (caddenin karşısı z = +31.8)
    [-28, 31.8, 8.5, 14.5, 7.2, cAptMatC, 'terracotta', 'north'],
    [-15, 32.0, 9.0, 12.5, 7.2, cAptMatA, 'balcony', 'north'],
    [-2, 32.2, 9.2, 15.5, 7.2, cAptMatB, 'glass', 'north'],
    [11.5, 32.0, 8.8, 13.5, 7.2, cAptMatC, 'balcony', 'north'],
    [25, 31.8, 8.6, 15.0, 7.2, cAptMatA, 'terracotta', 'north']
  ].forEach(([bx, bz, bw, bh, bd, bm, style, face], idx) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, -0.04, bz);

    if (style === 'glass') {
      const core = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.3, bh, bd - 0.3), exGlassCoreMat);
      core.position.set(0, bh * 0.5, 0);
      bGrp.add(core);
      const floors = Math.max(4, Math.round(bh / 3.2));
      for (let fi = 1; fi <= floors; fi++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.14, 0.22, bd + 0.14), cParapetMat);
        slab.position.set(0, (fi / floors) * bh, 0);
        bGrp.add(slab);
      }
      const glW = face === 'east' || face === 'west' ? bd : bw;
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(glW, bh * 0.94), exGlassMat);
      if (face === 'south') gl.position.set(0, bh * 0.5, bd * 0.5 + 0.05);
      else if (face === 'north') { gl.rotation.y = Math.PI; gl.position.set(0, bh * 0.5, -bd * 0.5 - 0.05); }
      else if (face === 'west') { gl.rotation.y = -Math.PI / 2; gl.position.set(-bw * 0.5 - 0.05, bh * 0.5, 0); }
      else { gl.rotation.y = Math.PI / 2; gl.position.set(bw * 0.5 + 0.05, bh * 0.5, 0); }
      bGrp.add(gl);
      const pent = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.44, 1.5, bd * 0.44), cParapetMat);
      pent.position.set(0, bh + 0.75, 0);
      bGrp.add(pent);
    } else {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [bm, bm, cRoofMat, cRoofMat, bm, bm]);
      b.position.set(0, bh * 0.5, 0);
      bGrp.add(b);
      const roofRim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.28, 0.34, bd + 0.28), cParapetMat);
      roofRim.position.set(0, bh + 0.14, 0);
      bGrp.add(roofRim);

      // Zarif eğimli kırma kiremit çatı (düzgün orantılı!)
      const pitchedRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(bw, bd) * 0.71, 1.65, 4),
        style === 'terracotta' ? cTileRoofMat : cRoofMat
      );
      pitchedRoof.rotation.y = Math.PI / 4;
      pitchedRoof.scale.set(bw / Math.max(bw, bd), 1.0, bd / Math.max(bw, bd));
      pitchedRoof.position.set(0, bh + 1.10, 0);
      bGrp.add(pitchedRoof);

      // Balkon çıkıntıları & alt kat dükkan tentesi (stadyuma bakan cephede!)
      if (style === 'balcony') {
        const isEW = face === 'east' || face === 'west';
        const sign = face === 'south' || face === 'east' ? 1 : -1;
        const offset = (isEW ? bw : bd) * 0.5 + 0.26;
        for (let fi = 1; fi <= 3; fi++) {
          const fy = fi * 3.1;
          if (fy > bh - 1.6) break;
          const balc = new THREE.Mesh(
            new THREE.BoxGeometry(isEW ? 0.52 : bw * 0.72, 0.68, isEW ? bd * 0.72 : 0.52),
            cParapetMat
          );
          if (isEW) balc.position.set(sign * offset, fy, 0);
          else balc.position.set(0, fy, sign * offset);
          bGrp.add(balc);
        }
        const awn = new THREE.Mesh(
          new THREE.BoxGeometry(isEW ? 0.85 : bw * 0.76, 0.12, isEW ? bd * 0.76 : 0.85),
          idx % 2 === 0 ? exAwningRed : exAwningBlue
        );
        if (isEW) awn.position.set(sign * ((bw * 0.5) + 0.36), 2.85, 0);
        else awn.position.set(0, 2.85, sign * ((bd * 0.5) + 0.36));
        bGrp.add(awn);
      }
    }
    group.add(bGrp);
  });

  // === BÖLGE 3B: DÜZENLİ ŞEHİR IZGARASINA HİZALI UZAK MAHALLE & KORULUK (r = 80..108m — 0 eğik blok, 0 bina çakışması!) ===
  // Ön binalarla (r = 35m) arasında >42m temiz boşluk bulunur; tüm binalar dikey/yatay eksene tam paralel hizalıdır!
  const distBldgTexA = makeCanvasTex(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#C9C6BE';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = '#7E95A8';
        ctx.fillRect(14 + c * 44, 16 + r * 38, 26, 22);
      }
    }
  });
  const distBldgTexB = makeCanvasTex(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#D2C8BC';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#8499AC';
        ctx.fillRect(18 + c * 56, 18 + r * 46, 36, 26);
      }
    }
  });
  const distBldgMatA = createPhysicalMat('#FFFFFF', 0.88, 0.02, { map: distBldgTexA });
  const distBldgMatB = createPhysicalMat('#FFFFFF', 0.88, 0.02, { map: distBldgTexB });
  const distRoofMat = createPhysicalMat('#9BA2AA', 0.88, 0.02);

  for (let di = 0; di < 24; di++) {
    const ang = (di / 24) * Math.PI * 2 + 0.08;
    const dr = 82 + (di % 3) * 11;
    const tx = Math.cos(ang) * dr;
    let tz = Math.sin(ang) * dr;
    // Güney cadde eksenini açık tut
    if (Math.abs(tz - 20.6) < 13.0 && Math.abs(tx) < 76) {
      tz += tz >= 20.6 ? 15.0 : -15.0;
    }
    const dw = 10.5 + (di % 3) * 2.2;
    const dd = 9.0 + ((di + 1) % 2) * 2.0;
    const dh = 14.5 + (di % 4) * 3.0; // Ön binalarla orantılı gerçekçi siluet (asla kaba eğik duvar değil!)
    const dMat = di % 2 === 0 ? distBldgMatA : distBldgMatB;
    const dtower = new THREE.Mesh(
      new THREE.BoxGeometry(dw, dh, dd),
      [dMat, dMat, distRoofMat, distRoofMat, dMat, dMat]
    );
    dtower.position.set(tx, dh * 0.5 - 0.04, tz);
    // Şehir planına %100 dik/paralel hizalı (eğik/çarpık durma %0!)
    group.add(dtower);
    const roofRim = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.35, 0.42, dd + 0.35), distRoofMat);
    roofRim.position.set(tx, dh + 0.16, tz);
    group.add(roofRim);
  }

  // Ön ve arka mahalle arasındaki açık yeşil park koridoruna ölçülü, çakışmasız ağaçlar (r = 56..64m!)
  for (let gi = 0; gi < 18; gi++) {
    const ang = (gi / 18) * Math.PI * 2 + 0.18;
    const gr = 56.0 + (gi % 2) * 5.0;
    const gx = Math.cos(ang) * gr;
    const gz = Math.sin(ang) * gr;
    if (Math.abs(gz - 20.6) < 10.5 && Math.abs(gx) < 72) continue;
    const gTree = buildRealisticTree({
      trunkHex: '#503B2C',
      leafCols: gi % 2 === 0 ? ['#3B7248', '#4B8556', '#5F9666'] : ['#457A50', '#568C60', '#6A9D70'],
      scale: 1.18 + (gi % 2) * 0.16,
      trunkH: 2.3
    });
    gTree.position.set(gx, -0.04, gz);
    group.add(gTree);
  }

  // === GERÇEKÇİ OVAL 4 ŞERİTLİ TARTAN ATLETİZM PİSTİ ===
  // Düzlük: x ∈ [-8, +8] (L = 16m), Yarıçaplı yuvarlak virajlar: R_in = 6.2m, R_out = 9.4m!
  const HALF_STRAIGHT = 8.0;
  const R_IN = 6.2;
  const R_OUT = 9.4;

  function makeStadiumShape(halfL, r) {
    const sh = new THREE.Shape();
    sh.moveTo(-halfL, -r);
    sh.lineTo(halfL, -r);
    sh.absarc(halfL, 0, r, -Math.PI / 2, Math.PI / 2, false);
    sh.lineTo(-halfL, r);
    sh.absarc(-halfL, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    return sh;
  }

  // Yeşil iç saha çimi (biçilmiş şerit desenli!)
  const turfTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3F8648' : '#4A9452';
      ctx.fillRect((w / 8) * i, 0, w / 8, h);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 28, w - 36, h - 56);
    ctx.beginPath();
    ctx.moveTo(w / 2, 28); ctx.lineTo(w / 2, h - 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
    ctx.stroke();
  });
  const infieldShape = makeStadiumShape(HALF_STRAIGHT, R_IN);
  const infieldMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(infieldShape, 36),
    createPhysicalMat('#468F4F', 0.90, 0.0)
  );
  infieldMesh.rotation.x = -Math.PI / 2;
  infieldMesh.position.set(0, 0.002, 0);
  group.add(infieldMesh);

  const pitchDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(15.2, 10.6),
    createPhysicalMat('#FFFFFF', 0.90, 0.0, { map: turfTex })
  );
  pitchDecal.rotation.x = -Math.PI / 2;
  pitchDecal.position.set(0, 0.008, 0);
  group.add(pitchDecal);

  // Oval tartan koşu pisti halkası
  const trackShape = makeStadiumShape(HALF_STRAIGHT, R_OUT);
  const trackHole = new THREE.Path();
  trackHole.moveTo(-HALF_STRAIGHT, -R_IN);
  trackHole.lineTo(HALF_STRAIGHT, -R_IN);
  trackHole.absarc(HALF_STRAIGHT, 0, R_IN, -Math.PI / 2, Math.PI / 2, false);
  trackHole.lineTo(-HALF_STRAIGHT, R_IN);
  trackHole.absarc(-HALF_STRAIGHT, 0, R_IN, Math.PI / 2, Math.PI * 1.5, false);
  trackShape.holes.push(trackHole);

  const tartanMat = createPhysicalMat('#B84B3A', 0.84, 0.02);
  const trackMesh = new THREE.Mesh(new THREE.ShapeGeometry(trackShape, 40), tartanMat);
  trackMesh.rotation.x = -Math.PI / 2;
  trackMesh.position.set(0, 0.010, 0);
  group.add(trackMesh);

  // 5 adet beyaz boyalı oval şerit çizgisi (4 net atletizm kulvarı!)
  const lineMat = new THREE.MeshBasicMaterial({ color: '#F5F7FA' });
  [R_IN + 0.06, R_IN + 0.80, R_IN + 1.60, R_IN + 2.40, R_OUT - 0.06].forEach((rl) => {
    const outerS = makeStadiumShape(HALF_STRAIGHT, rl + 0.035);
    const innerP = new THREE.Path();
    innerP.moveTo(-HALF_STRAIGHT, -(rl - 0.035));
    innerP.lineTo(HALF_STRAIGHT, -(rl - 0.035));
    innerP.absarc(HALF_STRAIGHT, 0, rl - 0.035, -Math.PI / 2, Math.PI / 2, false);
    innerP.lineTo(-HALF_STRAIGHT, rl - 0.035);
    innerP.absarc(-HALF_STRAIGHT, 0, rl - 0.035, Math.PI / 2, Math.PI * 1.5, false);
    outerS.holes.push(innerP);
    const lineM = new THREE.Mesh(new THREE.ShapeGeometry(outerS, 36), lineMat);
    lineM.rotation.x = -Math.PI / 2;
    lineM.position.set(0, 0.016, 0);
    group.add(lineM);
  });

  const startLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, R_OUT - R_IN), lineMat);
  startLine.rotation.x = -Math.PI / 2;
  startLine.position.set(0.4, 0.019, (R_IN + R_OUT) * 0.5);
  group.add(startLine);

  // === HALKA AÇIK DEVLET / BELEDİYE ATLETİZM TRİBÜNÜ (Pistten ve çitten %100 uzak!) ===
  const seatBlueMat = createPhysicalMat('#2C669E', 0.62, 0.04);
  const seatRedMat = createPhysicalMat('#C44A44', 0.62, 0.04);

  const bleachers = new THREE.Group();
  bleachers.position.set(0, 0, -12.6);
  for (let r = 0; r < 4; r++) {
    const stepH = 0.46 * (r + 1);
    const step = new THREE.Mesh(new THREE.BoxGeometry(14.6, stepH, 0.92), concreteMat);
    step.position.set(0, stepH * 0.5, -r * 0.92);
    bleachers.add(step);
    const benchRow = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.14, 0.36), r % 2 === 0 ? seatBlueMat : seatRedMat);
    benchRow.position.set(0, stepH + 0.08, -r * 0.92);
    bleachers.add(benchRow);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.14, 4.4), createPhysicalMat('#E0E4EA', 0.70, 0.15));
  roof.position.set(0, 4.15, -1.55);
  roof.rotation.x = 0.08;
  bleachers.add(roof);
  [-6.8, -2.2, 2.2, 6.8].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 4.2, 8), railMetalMat);
    post.position.set(px, 2.1, -3.25);
    bleachers.add(post);
  });
  group.add(bleachers);

  // === MODERN CAMLI KAPALI SPOR & AEROBİK SALONU PAVİLYONU (x = -13.4, z = -15.0 — Sıfır çakışma, yansımalı cam cephe!) ===
  const gymHall = new THREE.Group();
  gymHall.position.set(-13.4, 0, -15.0);
  const gymWallMat = createPhysicalMat('#E8E2D8', 0.82, 0.02);
  const gymWoodMat = createPhysicalMat('#8B5E3C', 0.64, 0.04);
  const gymReflectGlass = createReflectiveGlassMat('day', { color: '#709CC2', opacity: 0.44, intensity: 1.85 });
  const gymInteriorTex = makeCanvasTex(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFF0CC');
    g.addColorStop(0.55, '#D4B688');
    g.addColorStop(1, '#58524A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFFFFF';
    for (let x = 18; x < w; x += 62) ctx.fillRect(x, 10, 42, 6);
    ctx.fillStyle = 'rgba(36, 42, 52, 0.55)';
    [34, 96, 158, 212].forEach((gx) => {
      ctx.fillRect(gx, 78, 24, 34);
      ctx.fillRect(gx - 6, 106, 36, 10);
    });
  });
  const ghShell = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.8, 4.4), gymWallMat);
  ghShell.position.set(0, 1.9, 0);
  gymHall.add(ghShell);
  const ghCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.28, 5.0), seatBlueMat);
  ghCanopy.position.set(0, 3.92, 0.2);
  gymHall.add(ghCanopy);
  const ghWoodTrim = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.22, 0.16), gymWoodMat);
  ghWoodTrim.position.set(0, 3.68, 2.38);
  gymHall.add(ghWoodTrim);
  const ghInside = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.8), new THREE.MeshBasicMaterial({ map: gymInteriorTex }));
  ghInside.position.set(0, 1.65, 2.22);
  gymHall.add(ghInside);
  const ghGlass = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.95), gymReflectGlass);
  ghGlass.position.set(0, 1.65, 2.26);
  gymHall.add(ghGlass);
  [-3.3, -1.65, 0, 1.65, 3.3].forEach((mx) => {
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.09), railMetalMat);
    mull.position.set(mx, 1.65, 2.28);
    gymHall.add(mull);
  });
  group.add(gymHall);

  // === BAŞLANGIÇ / BİTİŞ SPOR KEMERİ (GANTRY) + ENGEL TAKIMI + AÇIK HAVA AEROBİK/FİTNESS İSTASYONU ===
  const gantryGrp = new THREE.Group();
  gantryGrp.position.set(0.4, 0, (R_IN + R_OUT) * 0.5);
  [-1.78, 1.78].forEach((gz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 3.5, 8), railMetalMat);
    post.position.set(0, 1.75, gz);
    gantryGrp.add(post);
  });
  const gantryBannerTex = makeCanvasTex(1024, 154, (ctx, w, h) => {
    // 1. Stadyum laciverti yumuşak metalik zemin (tam 3.72 x 0.56 kiriş en-boy oranında -> 0 gerilme!)
    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0.0, '#122947');
    bg.addColorStop(0.5, '#1B3F6B');
    bg.addColorStop(1.0, '#122947');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Yanlarda ince sportif diyagonal şerit dokusu
    ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
    for (let sx = -40; sx < 175; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, h);
      ctx.lineTo(sx + 12, h);
      ctx.lineTo(sx + 48, 0);
      ctx.lineTo(sx + 36, 0);
      ctx.closePath();
      ctx.fill();
    }
    for (let sx = w - 185; sx < w + 40; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, h);
      ctx.lineTo(sx + 12, h);
      ctx.lineTo(sx + 48, 0);
      ctx.lineTo(sx + 36, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Üst ve alt şampiyona altın şeritleri + ince beyaz iç çizgi
    ctx.fillStyle = '#E8B856';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(0, 15, w, 2);
    ctx.fillRect(0, h - 17, w, 2);

    // Sol "START" rozeti (dolgulu altın hap)
    ctx.fillStyle = '#E8B856';
    ctx.beginPath();
    ctx.roundRect(36, 46, 136, 62, 10);
    ctx.fill();
    ctx.fillStyle = '#0F223A';
    ctx.font = '800 30px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START', 104, 78);

    // Sağ "400M" kulvar rozeti (çerçeveli zarif hap)
    ctx.strokeStyle = 'rgba(232, 184, 86, 0.90)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(w - 172, 46, 136, 62, 10);
    ctx.stroke();
    ctx.fillStyle = '#F4D489';
    ctx.font = '800 30px "JetBrains Mono", Arial, sans-serif';
    ctx.fillText('400M', w - 104, 78);

    // Merkez ana başlık (geniş kenar boşluğuyla %100 sığar, sıfır taşma!)
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 44px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('ŞEHİR ATLETİZM PİSTİ', w / 2, 68, 600);

    // İnce alt stadyum alt başlığı
    ctx.fillStyle = '#B8D4F0';
    ctx.font = '600 18px "JetBrains Mono", Arial, sans-serif';
    ctx.fillText('AEROBİK KOŞU & ANTRENMAN ALANI', w / 2, 114, 580);
  });
  const gantryBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.56, 3.72),
    [
      createPhysicalMat('#FFFFFF', 0.5, 0.0, { map: gantryBannerTex }),
      createPhysicalMat('#FFFFFF', 0.5, 0.0, { map: gantryBannerTex }),
      railMetalMat, railMetalMat, railMetalMat, railMetalMat
    ]
  );
  gantryBeam.position.set(0, 3.35, 0);
  gantryGrp.add(gantryBeam);
  group.add(gantryGrp);

  // İç sahada profesyonel uzun atlama kum havuzu, antrenman engelleri & ısınma konileri!
  const sandPit = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.04, 2.2), createPhysicalMat('#DFC798', 0.96));
  sandPit.position.set(-4.2, 0.015, -3.4);
  group.add(sandPit);
  const sandBorder = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 2.4), concreteMat);
  sandBorder.position.set(-4.2, 0.008, -3.4);
  group.add(sandBorder);

  const hurdleBarMat = createPhysicalMat('#F5F7FA', 0.6);
  const hurdleRedMat = createPhysicalMat('#D4483E', 0.55);
  [-1.8, 0.4, 2.6].forEach((hx) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(hx, 0, 3.8);
    [-0.45, 0.45].forEach((hz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 6), railMetalMat);
      leg.position.set(0, 0.41, hz);
      hGrp.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.04), railMetalMat);
      foot.position.set(-0.15, 0.02, hz);
      hGrp.add(foot);
    });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.96), hurdleBarMat);
    topBar.position.set(0, 0.82, 0);
    hGrp.add(topBar);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.082, 0.34), hurdleRedMat);
    stripe.position.set(0, 0.82, 0);
    hGrp.add(stripe);
    group.add(hGrp);
  });

  // Güney kenarda Açık Hava Aerobik Isınma & Calisthenics İstasyonu (x = -12.4, z = 11.4 — çit & banklardan tamamen ayrı!)
  const calisGrp = new THREE.Group();
  calisGrp.position.set(-12.4, 0, 11.4);
  const rubberPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 2.6), createPhysicalMat('#365E72', 0.88));
  rubberPad.position.set(0, 0.012, 0);
  calisGrp.add(rubberPad);
  // Barfiks & esneme istasyonu + aerobik matlar + dambıl rafı!
  [-1.9, -0.5, 0.9].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 8), seatRedMat);
    p.position.set(px, 1.125, -0.75);
    calisGrp.add(p);
  });
  const pullBarA = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.44, 8), railMetalMat);
  pullBarA.rotation.z = Math.PI / 2;
  pullBarA.position.set(-1.2, 2.15, -0.75);
  calisGrp.add(pullBarA);
  const pullBarB = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.44, 8), railMetalMat);
  pullBarB.rotation.z = Math.PI / 2;
  pullBarB.position.set(0.2, 1.78, -0.75);
  calisGrp.add(pullBarB);
  // 2 adet renkli aerobik/esneme matı & su sebili
  ['#3AA88E', '#E07E4E'].forEach((mc, mi) => {
    const mat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.025, 0.62), createPhysicalMat(mc, 0.85));
    mat.position.set(-0.9 + mi * 1.9, 0.045, 0.55);
    calisGrp.add(mat);
  });
  const dbRack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.34), railMetalMat);
  dbRack.position.set(1.95, 0.36, -0.65);
  calisGrp.add(dbRack);
  for (let di = 0; di < 4; di++) {
    const kb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), createPhysicalMat('#22262E', 0.5, 0.5));
    kb.position.set(1.62 + di * 0.22, 0.76, -0.65);
    calisGrp.add(kb);
  }
  group.add(calisGrp);

  // === GERÇEKÇİ DALGALANAN 2 ADET TÜRK BAYRAĞI (2893 Sayılı Kanun oranları · rüzgarlı 16x10 kumaş fiziği!) ===
  // Tribün çatısından, saatten, spor salonundan ve pistten %100 temiz iki simetrik direk (x = ±8.7, z = -11.8)!
  const turkishFlagTex = makeCanvasTex(512, 342, (ctx, w, h) => {
    const G = h;
    const hoistW = G / 30; // Resmi beyaz uçkurluk (1/30 G)

    // Resmi Türk Bayrağı kırmızısı (#E30A17) + çok ince dokuma kumaş dokusu
    ctx.fillStyle = '#E30A17';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.035)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

    // Sol uçkurluk (direk bağlantı şeridi)
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(0, 0, hoistW, h);

    // Resmi Hilal (Dış daire: A = 0.5G, r = 0.25G; İç kesim: C = 1/16 G, r = 0.20G)
    const cy = G * 0.5;
    const cxOut = hoistW + G * 0.5;
    const rOut = G * 0.25;
    const cxIn = cxOut + G * 0.0625;
    const rIn = G * 0.20;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cxOut, cy, rOut, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E30A17';
    ctx.beginPath();
    ctx.arc(cxIn, cy, rIn, 0, Math.PI * 2);
    ctx.fill();

    // Resmi 5 Köşeli Yıldız (sol ucu hilal eksenine dönük, D_yıldız = 0.25G, E = 1/3 G)
    const starR = G * 0.125;
    const starInnerR = starR * (Math.sin(Math.PI / 10) / Math.sin((3 * Math.PI) / 10));
    const starCx = hoistW + (0.5625 - 0.20 + 1 / 3) * G + starR; // 0.8208 G!
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = Math.PI + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? starR : starInnerR;
      const sx = starCx + Math.cos(ang) * rad;
      const sy = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  });

  const flagPoleSteelMat = createPhysicalMat('#D8DFE6', 0.26, 0.78);
  const flagFinialBrassMat = createPhysicalMat('#E2B652', 0.24, 0.82);
  const flagRopeMat = createPhysicalMat('#E4E6EA', 0.85, 0.0);
  const flagClothMat = createPhysicalMat('#FFFFFF', 0.76, 0.0, {
    map: turkishFlagTex,
    side: THREE.DoubleSide
  });

  const stadiumFlags = [];
  const FLAG_W = 1.62; // Tam 1.5 : 1 resmi Türk Bayrağı en-boy oranı!
  const FLAG_H = 1.08;
  const POLE_H = 6.2;

  [-8.7, 8.7].forEach((fx, fi) => {
    const fz = -11.8;
    const poleGrp = new THREE.Group();
    poleGrp.position.set(fx, 0, fz);

    // Beton kaide & flanş tabanı
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.34, 8), concreteMat);
    ped.position.set(0, 0.17, 0);
    poleGrp.add(ped);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 14), railMetalMat);
    flange.position.set(0, 0.36, 0);
    poleGrp.add(flange);

    // İncelen paslanmaz çelik bayrak direği + pirinç tepe alemi (küre) + makara ipi
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.062, POLE_H, 12), flagPoleSteelMat);
    fp.position.set(0, 0.34 + POLE_H * 0.5, 0);
    poleGrp.add(fp);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.040, 0.06, 12), flagFinialBrassMat);
    collar.position.set(0, 0.34 + POLE_H + 0.02, 0);
    poleGrp.add(collar);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), flagFinialBrassMat);
    finial.position.set(0, 0.34 + POLE_H + 0.10, 0);
    poleGrp.add(finial);

    // İnce halat (bayrak ipi) & 2 bağlantı halkası
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, POLE_H - 0.3, 6), flagRopeMat);
    rope.position.set(0.056, 0.34 + POLE_H * 0.5, 0);
    poleGrp.add(rope);
    [POLE_H - 0.18, POLE_H - 0.18 - FLAG_H].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.008, 6, 12), flagFinialBrassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.34 + ry, 0);
      poleGrp.add(ring);
    });

    // 16x10 segmentli dalgalanan gerçek kumaş bayrak geometrisi (uçkurluk x=0 direğe tam bitişik!)
    const flagGeo = new THREE.PlaneGeometry(FLAG_W, FLAG_H, 16, 10);
    flagGeo.translate(FLAG_W * 0.5, 0, 0);
    const posAttr = flagGeo.attributes.position;
    const baseX = new Float32Array(posAttr.count);
    const baseY = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      baseX[i] = posAttr.getX(i);
      baseY[i] = posAttr.getY(i);
    }

    const flagMesh = new THREE.Mesh(flagGeo, flagClothMat);
    flagMesh.position.set(0.044, 0.34 + POLE_H - 0.18 - FLAG_H * 0.5, 0);
    flagMesh.userData.dynamic = true;
    poleGrp.add(flagMesh);

    group.add(poleGrp);
    stadiumFlags.push({
      mesh: flagMesh,
      geo: flagGeo,
      posAttr,
      baseX,
      baseY,
      phase: fi * 1.9
    });
  });

  // === BÜYÜK STADYUM ANALOG SAATİ (x = 12.6, z = -12.6 -> pistten ve tribünden tamamen ayrı!) ===
  const stadClockTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#F8F6F0';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1E2A38';
    ctx.lineWidth = 8;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const r0 = i % 3 === 0 ? 84 : 96;
      const r1 = 112;
      ctx.strokeStyle = '#1E2A38';
      ctx.lineWidth = i % 3 === 0 ? 7 : 3.5;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * r0);
      ctx.lineTo(w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * r1);
      ctx.stroke();
    }
  });

  const stadClockGrp = new THREE.Group();
  stadClockGrp.position.set(12.6, 0, -12.6);
  stadClockGrp.rotation.y = -0.58;
  const scPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.2, 10), railMetalMat);
  scPole.position.set(0, 2.1, 0);
  stadClockGrp.add(scPole);
  const scRim = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.24, 32), railMetalMat);
  scRim.rotation.x = Math.PI / 2;
  scRim.position.set(0, 4.45, 0);
  stadClockGrp.add(scRim);
  const scDial = new THREE.Mesh(new THREE.CircleGeometry(1.38, 32), new THREE.MeshBasicMaterial({ map: stadClockTex }));
  scDial.position.set(0, 4.45, 0.13);
  stadClockGrp.add(scDial);

  const scHourPivot = new THREE.Group();
  scHourPivot.position.set(0, 4.45, 0.16);
  const scHourHand = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.03), railMetalMat);
  scHourHand.position.set(0, 0.30, 0);
  scHourPivot.add(scHourHand);
  stadClockGrp.add(scHourPivot);

  const scMinPivot = new THREE.Group();
  scMinPivot.position.set(0, 4.45, 0.18);
  const scMinHand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 1.02, 0.03), railMetalMat);
  scMinHand.position.set(0, 0.45, 0);
  scMinPivot.add(scMinHand);
  stadClockGrp.add(scMinPivot);

  const scSecPivot = new THREE.Group();
  scSecPivot.position.set(0, 4.45, 0.20);
  const scSecHand = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.10, 0.02), createPhysicalMat('#D43E38', 0.4));
  scSecHand.position.set(0, 0.48, 0);
  scSecPivot.add(scSecHand);
  stadClockGrp.add(scSecPivot);

  const scPin = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), createPhysicalMat('#D8B05C', 0.3, 0.7));
  scPin.position.set(0, 4.45, 0.22);
  stadClockGrp.add(scPin);
  group.add(stadClockGrp);

  // 4 Yüksek Stadyum Projektör Direği (pist dış çemberinden 6m, çitlerden 2.4m içeride -> 0 çakışma!)
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: '#FFF6DE' });
  [[-18.4, -11.4], [18.4, -11.4], [-18.4, 11.4], [18.4, 11.4]].forEach(([fx, fz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 9.2, 8), railMetalMat);
    pole.position.set(fx, 4.6, fz);
    group.add(pole);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.25), railMetalMat);
    bar.position.set(fx, 9.1, fz);
    bar.lookAt(0, 2, 0);
    group.add(bar);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.40), lampHeadMat);
    glow.position.set(fx, 9.1, fz);
    glow.lookAt(0, 2, 0);
    glow.translateZ(0.14);
    group.add(glow);
  });

  // 2 Adet halka açık saha kenarı dinlenme bankı (su şişesiyle — çit & kapıdan tamamen uzak!)
  [-6.2, 6.2].forEach((bx, bi) => {
    const parkBench = new THREE.Group();
    parkBench.position.set(bx, 0, 11.6);
    const pbSeat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.48), createPhysicalMat('#8C5E3B', 0.72));
    pbSeat.position.set(0, 0.46, 0);
    parkBench.add(pbSeat);
    const pbBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.40, 0.06), createPhysicalMat('#8C5E3B', 0.72));
    pbBack.position.set(0, 0.72, 0.22);
    parkBench.add(pbBack);
    [-0.72, 0.72].forEach((lx) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.44), railMetalMat);
      l.position.set(lx, 0.23, 0);
      parkBench.add(l);
    });
    if (bi === 0) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), createPhysicalMat('#4CA8E0', 0.32));
      bottle.position.set(0.45, 0.61, 0);
      parkBench.add(bottle);
    }
    group.add(parkBench);
  });

  // === GERÇEKÇİ DALLI PARK AĞAÇLARI — TAMAMI ÇİTİN DIŞINDA (≥3.2m aralıkla, %0 çakışma!) ===
  [
    // Batı park kuşağı (x = -25.2 — Batı çiti -21.8'den 3.4m dışarıda!)
    [-25.2, -16.0, 1.32], [-25.4, -7.2, 1.24], [-25.0, 1.8, 1.34], [-25.4, 10.6, 1.26],
    // Doğu park kuşağı (x = +25.2 — Doğu çiti +21.8'den 3.4m dışarıda!)
    [25.2, -16.0, 1.30], [25.4, -7.0, 1.32], [25.0, 2.0, 1.26], [25.4, 10.8, 1.28],
    // Kuzey park kuşağı (z = -22.2 — Kuzey çiti -18.8'den 3.4m dışarıda!)
    [-16.2, -22.2, 1.32], [-6.2, -22.4, 1.26], [6.2, -22.2, 1.30], [16.2, -22.4, 1.28],
    // Güney bulvar ağaçları (z = +15.8 — çit +13.8 ve cadde +17.4 arasında, sokak lambalarından uzak!)
    [-17.2, 15.8, 1.05], [-9.2, 15.8, 1.08], [9.2, 15.8, 1.08], [17.2, 15.8, 1.05]
  ].forEach(([tx, tz, sc], idx) => {
    const pTree = buildRealisticTree({
      trunkHex: '#553C2C',
      leafCols: idx % 2 === 0 ? ['#367444', '#468752', '#5A9A60'] : ['#3F7E48', '#529356', '#67A566'],
      scale: sc,
      trunkH: 2.2
    });
    pTree.position.set(tx, -0.02, tz);
    group.add(pTree);
  });

  // === ÖZEL SPOR KIYAFETLİ KOŞUCULAR (Kız & Erkek — ActivityDiorama override!) ===
  const runners = {
    female: buildAthleticRunner('female'),
    male: buildAthleticRunner('male')
  };
  runners.female.root.visible = false;
  runners.male.root.visible = false;
  group.add(runners.female.root);
  group.add(runners.male.root);

  // Gerçek oval kulvar eğrisi (2. kulvar: R = 7.40m!)
  const R_LANE = R_IN + 1.20; // 7.40m
  const ARC_LEN = Math.PI * R_LANE;
  const STRAIGHT_LEN = HALF_STRAIGHT * 2; // 16.0m
  const PERIMETER = STRAIGHT_LEN * 2 + ARC_LEN * 2;

  const START_DIST = 6.4; // Ön düzlükte x = -1.6, z = +7.4 konumundan +X yönüne koşu!
  let trackDist = START_DIST;
  let lapClock = 0;
  let prevRunnerX = -1.6;
  let prevRunnerZ = R_LANE;
  let hasPrevPos = false;

  function sampleOvalTrack(dist) {
    let d = ((dist % PERIMETER) + PERIMETER) % PERIMETER;
    // 1. Alt (Güney) düzlük: (-8, +R) -> (+8, +R), heading +X (PI/2)
    if (d < STRAIGHT_LEN) {
      return { x: -HALF_STRAIGHT + d, z: R_LANE, heading: Math.PI / 2, bank: 0 };
    }
    d -= STRAIGHT_LEN;
    // 2. Doğu virajı (saat yönünün tersi: +Z -> +X -> -Z)
    if (d < ARC_LEN) {
      const a = Math.PI / 2 - (d / R_LANE); // +PI/2 .. -PI/2
      return {
        x: HALF_STRAIGHT + Math.cos(a) * R_LANE,
        z: Math.sin(a) * R_LANE,
        heading: Math.atan2(-Math.sin(a), -Math.cos(a)), // tangent (-sin, -cos) -> wait check!
        bank: -0.09
      };
    }
    d -= ARC_LEN;
    // 3. Üst (Kuzey) düzlük: (+8, -R) -> (-8, -R), heading -X (-PI/2)
    if (d < STRAIGHT_LEN) {
      return { x: HALF_STRAIGHT - d, z: -R_LANE, heading: -Math.PI / 2, bank: 0 };
    }
    d -= STRAIGHT_LEN;
    // 4. Batı virajı: (-8, -R) -> (-8, +R)
    const a = -Math.PI / 2 - (d / R_LANE); // -PI/2 .. -3*PI/2
    return {
      x: -HALF_STRAIGHT + Math.cos(a) * R_LANE,
      z: Math.sin(a) * R_LANE,
      heading: Math.atan2(-Math.sin(a), -Math.cos(a)),
      bank: -0.09
    };
  }

  // Viraj teğet açısını doğrudan küçük ileri farkla (100% hatasız!) hesapla
  function sampleOvalPose(dist) {
    const cur = sampleOvalTrack(dist);
    const nxt = sampleOvalTrack(dist + 0.08);
    return {
      x: cur.x,
      z: cur.z,
      heading: Math.atan2(nxt.x - cur.x, nxt.z - cur.z),
      bank: cur.bank
    };
  }

  // Koşucunun ANLIK KONUMUNA VE KOŞU YÖNÜNE GÖRE CANLI HESAPLANAN 3/4 ÖN-YAN TAKİP KAMERASI!
  // Bölüm açıldığında veya beyinden çıkıldığında kamera ASLA boş piste değil, doğrudan koşucuya odaklanır!
  function computeRunnerCameraPreset() {
    const pose = sampleOvalPose(trackDist);
    const fwdX = Math.sin(pose.heading);
    const fwdZ = Math.cos(pose.heading);
    // Saat yönünün tersine koşan atletin sağ tarafı = pistin dış tarafı (açık net kadraj!)
    const outX = -Math.cos(pose.heading);
    const outZ = Math.sin(pose.heading);
    return {
      position: [
        pose.x + fwdX * 2.55 + outX * 2.85,
        1.64,
        pose.z + fwdZ * 2.55 + outZ * 2.85
      ],
      target: [
        pose.x + fwdX * 0.25,
        1.04,
        pose.z + fwdZ * 0.25
      ]
    };
  }

  function resetRunner() {
    trackDist = START_DIST;
    const pose = sampleOvalPose(trackDist);
    prevRunnerX = pose.x;
    prevRunnerZ = pose.z;
    hasPrevPos = false;
    // İlk kare daha çizilmeden koşucuları başlangıç pozisyonuna oturt -> kamera & beyin dalışı %100 kilitli!
    [runners.female, runners.male].forEach((rn) => {
      rn.root.position.set(pose.x, 0.04, pose.z);
      rn.root.rotation.set(0, pose.heading, pose.bank);
    });
  }
  resetRunner();

  return {
    group,
    reset: resetRunner,
    getOverrideCharacter(gender) {
      const g = gender === 'male' ? 'male' : 'female';
      runners.female.root.visible = g === 'female';
      runners.male.root.visible = g === 'male';
      return runners[g];
    },
    getCameraPreset: computeRunnerCameraPreset,
    cameraPreset: computeRunnerCameraPreset(),
    zoomProfile: {
      minDistance: 1.0,
      maxDistance: 14.5,
      enablePan: false,
      minPolarAngle: 0.26,
      maxPolarAngle: Math.PI * 0.48,
      bounds: {
        minX: -26,
        maxX: 26,
        minY: 0.35,
        maxY: 14.0,
        minZ: -24,
        maxZ: 24
      }
    },
    lightConfig: {
      ambientScale: 1.0,
      a: { color: '#FFE8B8', intensity: 1.9, distance: 26, decay: 1.1, pos: [-8, 10, 8] },
      b: { color: '#A6DCF0', intensity: 0.85, distance: 22, decay: 1.2, pos: [8, 4, -6] }
    },
    update(ch, delta, t, _audio, _opacity, _camera, _sceneManager, cameraController) {
      const runSpeed = 3.05; // Gerçekçi orta-yüksek tempolu aerobik koşu (m/sn)
      trackDist = (trackDist + delta * runSpeed) % PERIMETER;

      // Türk bayrakları rüzgârda gerçek kumaş dalgasıyla (uçkurluk direğe sabit, uç kısım katmanlı salınımlı!) dalgalanır
      for (const fl of stadiumFlags) {
        const pos = fl.posAttr;
        const bx = fl.baseX;
        const by = fl.baseY;
        const ph = fl.phase;
        for (let i = 0; i < pos.count; i++) {
          const x0 = bx[i];
          const y0 = by[i];
          const u = x0 / FLAG_W; // 0 (direk) -> 1 (serbest uç)
          const v = (y0 + FLAG_H * 0.5) / FLAG_H;
          const amp = u * u * 0.145 + u * 0.035;
          const w1 = Math.sin(u * 6.2 - t * 4.2 + ph);
          const w2 = Math.sin(u * 11.4 - t * 6.6 + v * 2.1 + ph * 1.3) * 0.32;
          const z = (w1 + w2) * amp;
          // Kumaş kıvrıldığında doğal uzunluk korunumu ve hafif yerçekimi sarkması
          const x = x0 - (z * z) * 0.42 - u * 0.015;
          const y = y0 - u * u * 0.045 + Math.cos(u * 5.0 - t * 3.8 + ph) * u * 0.014;
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
        fl.geo.computeVertexNormals();
      }

      // Büyük stadyum saatini canlı yerel saate göre döndür
      const now = new Date();
      const s = now.getSeconds() + now.getMilliseconds() * 0.001;
      const m = now.getMinutes() + s / 60;
      const h = (now.getHours() % 12) + m / 60;
      scHourPivot.rotation.z = -(h / 12) * Math.PI * 2;
      scMinPivot.rotation.z = -(m / 60) * Math.PI * 2;
      scSecPivot.rotation.z = -(s / 60) * Math.PI * 2;

      const pose = sampleOvalPose(trackDist);
      if (hasPrevPos && cameraController) {
        const dx = pose.x - prevRunnerX;
        const dz = pose.z - prevRunnerZ;
        if (Math.hypot(dx, dz) < 2.0) {
          cameraController.followTargetDelta(dx, 0, dz);
        }
      }
      prevRunnerX = pose.x;
      prevRunnerZ = pose.z;
      hasPrevPos = true;

      const p = ch.parts;
      const runFreq = 8.8;
      const stride = Math.sin(t * runFreq);
      const cosStride = Math.cos(t * runFreq);

      ch.root.position.set(pose.x, 0.04 + Math.abs(cosStride) * 0.075, pose.z);
      ch.root.rotation.set(0, pose.heading, pose.bank);

      p.hips.position.set(0, 0.88, 0);
      // Hafif yorgun & zorlanan gövde eğimi + göğüs nefesi
      p.torso.rotation.set(0.18 + Math.sin(t * 4.4) * 0.025, -stride * 0.15, stride * 0.035);
      p.headPivot.rotation.set(-0.04 + Math.abs(cosStride) * 0.045, stride * 0.04, Math.sin(t * 4.4) * 0.025);

      p.leftLeg.hip.rotation.set(stride * 0.80, 0, 0);
      p.leftLeg.knee.rotation.set(Math.max(0, -cosStride) * 0.94 + 0.15, 0, 0);
      p.leftLeg.foot.rotation.set(-stride * 0.24, 0, 0);
      p.rightLeg.hip.rotation.set(-stride * 0.80, 0, 0);
      p.rightLeg.knee.rotation.set(Math.max(0, cosStride) * 0.94 + 0.15, 0, 0);
      p.rightLeg.foot.rotation.set(stride * 0.24, 0, 0);

      p.leftArm.shoulder.rotation.set(-stride * 0.78 - 0.14, 0, -0.10);
      p.leftArm.elbow.rotation.set(-1.24 - Math.max(0, stride) * 0.22, 0, 0);
      p.rightArm.shoulder.rotation.set(stride * 0.78 - 0.14, 0, 0.10);
      p.rightArm.elbow.rotation.set(-1.24 - Math.max(0, -stride) * 0.22, 0, 0);

      // Zorlanan nefes alıp verme (ağız açıklığı ritmik oynar!)
      if (p.breathMouth) {
        const pant = 0.72 + 0.42 * (0.5 + 0.5 * Math.sin(t * 4.4));
        p.breathMouth.scale.set(1.12, pant, 0.42);
      }

      // 3B Ter damlası animasyonu: şakaklardan & alından damlayıp geriye savrulur!
      if (p.sweatDrops) {
        for (const drop of p.sweatDrops) {
          const u = drop.userData;
          const cyc = (t * 0.95 + u.phase) % 1;
          const flick = cyc * cyc;
          drop.position.set(
            u.baseX + u.side * flick * 0.055,
            u.baseY - flick * 0.145,
            u.baseZ - flick * 0.085
          );
          const sc = Math.sin(cyc * Math.PI);
          drop.scale.set(0.68 * sc + 0.2, 1.40 * sc + 0.25, 0.68 * sc + 0.2);
          drop.material.opacity = sc * 0.90;
        }
      }
    }
  };
}

// ============================================================================
// 5. ENSTRÜMAN ÇALMAK — NİŞ EV ODASINDA GELENEKSEL AKUSTİK PİYANO
//    & BEETHOVEN MOONLIGHT SONATA (Gerçek Notalar + Senkronize Tuşlar & Müzik!)
// ============================================================================
export function buildInstrumentScene() {
  const group = new THREE.Group();
  group.name = 'scene_growth_instrument';

  const woodTex = createWoodFloorTexture();
  const rugTex = createFabricTexture('#5E2D34', 'rgba(24, 10, 12, 0.28)');
  const chairTex = createFabricTexture('#3F544C', 'rgba(14, 24, 20, 0.26)');

  const floorMat = createPhysicalMat('#6E492F', 0.52, 0.04, { map: woodTex });
  const wallMat = createPhysicalMat('#2A3038', 0.90, 0.0);
  const wainscotMat = createPhysicalMat('#3C2518', 0.66, 0.04);
  const ceilingMat = createPhysicalMat('#232730', 0.92, 0.0);
  const mahoganyPianoMat = createPhysicalMat('#2C1510', 0.22, 0.18);
  const walnutMat = createPhysicalMat('#523320', 0.54, 0.04);
  const brassMat = createPhysicalMat('#E0B55E', 0.24, 0.80);
  const leatherMat = createPhysicalMat('#261C1A', 0.58, 0.08);
  const curtainMat = createPhysicalMat('#4B4352', 0.88, 0.0, { opacity: 0.90 });
  const glassMat = createReflectiveGlassMat('night', { color: '#88AEE0', opacity: 0.12, intensity: 1.65, metalness: 0.10 });

  // Niş, karakterli kendi özel müzik odası (5.0m x 4.6m x 2.70m — %100 kapalı!)
  const ROOM_W = 5.0;
  const ROOM_D = 4.6;
  const ROOM_H = 2.70;
  const halfW = ROOM_W / 2; // 2.50
  const zMin = -2.10;
  const zMax = zMin + ROOM_D; // +2.50
  const zCenter = (zMin + zMax) * 0.5; // +0.20

  // Ay ışıklı gece gökyüzü & yaşayan akşam şehir bulvarı (YALNIZCA Batı penceresinden görünür!)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(130, 32, 18),
    new THREE.MeshBasicMaterial({ map: createNightCityPanoramaTexture(), color: '#7894C4', side: THREE.BackSide, depthWrite: false })
  );
  skyDome.renderOrder = -10;
  group.add(skyDome);
  const pianoCity = buildNightMetropolisBackdrop(group, { side: 'west', baseX: -2.6, baseZ: -0.25, yFloor: -1.55, livingStreet: true });

  // Zemin, Vintage Halı & Tavan
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, 0.10, ROOM_D + 0.28), floorMat);
  floor.position.set(0, -0.05, zCenter);
  group.add(floor);

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(2.80, 0.018, 2.45),
    createPhysicalMat('#FFFFFF', 0.92, 0.0, { map: rugTex })
  );
  rug.position.set(0, 0.009, -0.52);
  group.add(rug);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.12, ROOM_D + 0.30), ceilingMat);
  ceiling.position.set(0, ROOM_H + 0.06, zCenter);
  group.add(ceiling);

  // 4 KALICI KAPALI DUVAR
  // Batı Duvarı (X = -2.50) — Ay ışığı alan uzun pencere + sıcak pirinç lambader
  const westWall = buildWindowWallX({
    xWall: -halfW,
    roomD: ROOM_D,
    roomH: ROOM_H,
    zMin,
    zMax,
    winZ: -0.25,
    winW: 1.56,
    winH: 1.62,
    winY: 1.48,
    wallMat,
    trimMat: walnutMat,
    glassMat,
    curtainMat,
    brassMat,
    sideSign: -1
  });
  group.add(westWall);

  // Kuzey Duvarı (Z = -2.10) — Ahşap lambrili piyano duvarı + çerçeveli Beethoven portresi!
  const northWall = new THREE.Group();
  const nSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  nSlab.position.set(0, ROOM_H / 2, zMin - 0.07);
  northWall.add(nSlab);
  const nWain = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.92, 0.03), wainscotMat);
  nWain.position.set(0, 0.46, zMin + 0.015);
  northWall.add(nWain);

  // Sade, zarif minimalist ay ışıklı sahil tablosu (piyanonun üstünde!)
  const calmArtTex = makeCanvasTex(320, 220, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1D2940');
    g.addColorStop(0.55, '#3A4E6E');
    g.addColorStop(0.62, '#C8A882');
    g.addColorStop(1, '#263448');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#F7E7B8';
    ctx.beginPath(); ctx.arc(w * 0.68, h * 0.30, 24, 0, Math.PI * 2); ctx.fill();
    // Suda ay yakamozu
    ctx.fillStyle = 'rgba(247, 231, 184, 0.32)';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(w * 0.68 - 18 + i * 2, h * 0.66 + i * 10, 36 - i * 4, 3);
    }
    ctx.fillStyle = '#1B2434';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.25, h * 0.48, w * 0.48, h * 0.62);
    ctx.lineTo(0, h * 0.62);
    ctx.fill();
  });
  const portFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 0.036), brassMat);
  portFrame.position.set(0, 1.92, zMin + 0.02);
  northWall.add(portFrame);
  const portFace = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.56), createPhysicalMat('#FFFFFF', 0.72, 0.0, { map: calmArtTex }));
  portFace.position.set(0, 1.92, zMin + 0.042);
  northWall.add(portFace);

  // Kuzey-Doğu köşesinde nota & klasik müzik kitaplığı
  const musicShelf = new THREE.Group();
  musicShelf.position.set(1.88, 0, zMin + 0.24);
  const msBack = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.84, 0.035), walnutMat);
  msBack.position.set(0, 0.92, -0.14);
  musicShelf.add(msBack);
  [-0.45, 0.45].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.84, 0.30), walnutMat);
    side.position.set(sx, 0.92, 0);
    musicShelf.add(side);
  });
  const scoreCols = ['#6B2D36', '#2B425C', '#38584A', '#9A6F32', '#4D3D5E', '#7C4B38'];
  [0.10, 0.54, 0.98, 1.42, 1.82].forEach((sy, ri) => {
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.032, 0.30), walnutMat);
    pl.position.set(0, sy, 0);
    musicShelf.add(pl);
    if (ri < 4) {
      for (let bi = 0; bi < 6; bi++) {
        const bh = 0.22 + ((bi + ri) % 3) * 0.035;
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.068, bh, 0.20),
          createPhysicalMat(scoreCols[(bi + ri) % scoreCols.length], 0.74)
        );
        bk.position.set(-0.30 + bi * 0.115, sy + 0.016 + bh * 0.5, 0.02);
        musicShelf.add(bk);
      }
    }
  });
  northWall.add(musicShelf);
  group.add(northWall);

  // Doğu Duvarı (X = +2.50) — Plak dolabı + Dönen Pikap (Turntable), akustik gitar, plaklar & köşe berjeri!
  const eastWall = new THREE.Group();
  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D + 0.28), wallMat);
  eSlab.position.set(halfW + 0.07, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);
  const eWain = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.92, ROOM_D), wainscotMat);
  eWain.position.set(halfW - 0.015, 0.46, zCenter);
  eastWall.add(eWain);

  const recCab = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.82, 1.24), walnutMat);
  recCab.position.set(halfW - 0.25, 0.41, -0.45);
  eastWall.add(recCab);
  // Plak dolabı üstünde klasik ahşap pikap (turntable + siyah plak!)
  const ttBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.44), mahoganyPianoMat);
  ttBase.position.set(halfW - 0.25, 0.845, -0.45);
  eastWall.add(ttBase);
  const ttVinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 20), createPhysicalMat('#141518', 0.25, 0.2));
  ttVinyl.position.set(halfW - 0.25, 0.876, -0.47);
  eastWall.add(ttVinyl);
  const ttLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 14), createPhysicalMat('#C85442', 0.5));
  ttLabel.position.set(halfW - 0.25, 0.877, -0.47);
  eastWall.add(ttLabel);

  // Çerçeveli 3 klasik plak kapağı
  ['#4A3446', '#2B425C', '#5C442E'].forEach((col, vi) => {
    const vf = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.36), walnutMat);
    vf.position.set(halfW - 0.02, 1.62, -0.88 + vi * 0.46);
    eastWall.add(vf);
    const vc = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.30), createPhysicalMat(col, 0.72));
    vc.rotation.y = -Math.PI / 2;
    vc.position.set(halfW - 0.038, 1.62, -0.88 + vi * 0.46);
    eastWall.add(vc);
  });

  // Köşede niş yeşil kadife koltuk + yuvarlak ahşap sehpa + akustik gitar + salon bitkisi!
  const nicheChair = new THREE.Group();
  nicheChair.position.set(1.62, 0, 1.24);
  nicheChair.rotation.y = -2.35;
  const ncMat = createPhysicalMat('#FFFFFF', 0.88, 0.0, { map: chairTex });
  const ncSeat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.72), ncMat);
  ncSeat.position.set(0, 0.28, 0);
  nicheChair.add(ncSeat);
  const ncBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.16), ncMat);
  ncBack.position.set(0, 0.64, -0.28);
  nicheChair.add(ncBack);
  [-0.32, 0.32].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.70), ncMat);
    arm.position.set(ax, 0.46, 0);
    nicheChair.add(arm);
  });
  group.add(nicheChair);

  // Sehpa & porselen fincan
  const sideT = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), walnutMat);
  sideT.position.set(1.06, 0.52, 1.56);
  group.add(sideT);
  const sideTLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 0.50, 10), walnutMat);
  sideTLeg.position.set(1.06, 0.25, 1.56);
  group.add(sideTLeg);
  const sideCup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.07, 12), createPhysicalMat('#F4ECE0', 0.42));
  sideCup.position.set(1.06, 0.57, 1.56);
  group.add(sideCup);

  // Güney-Batı köşesinde sehpa üstünde gerçekçi salon bitkisi + ayaklı akustik gitar
  const pianoPlant = buildRealisticIndoorPlant('#D9CEBF', 0.96);
  pianoPlant.position.set(-1.94, 0, 1.66);
  group.add(pianoPlant);

  const guitarGrp = new THREE.Group();
  guitarGrp.position.set(-1.95, 0, -1.32);
  guitarGrp.rotation.set(-0.14, 0.55, 0);
  const gBodyLow = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.10, 18), createPhysicalMat('#B07240', 0.48, 0.05));
  gBodyLow.rotation.x = Math.PI / 2;
  gBodyLow.position.set(0, 0.28, 0);
  guitarGrp.add(gBodyLow);
  const gBodyUp = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.10, 16), createPhysicalMat('#B07240', 0.48, 0.05));
  gBodyUp.rotation.x = Math.PI / 2;
  gBodyUp.position.set(0, 0.48, 0);
  guitarGrp.add(gBodyUp);
  const gHole = new THREE.Mesh(new THREE.CircleGeometry(0.048, 14), createPhysicalMat('#1A120E', 0.9));
  gHole.position.set(0, 0.41, 0.054);
  guitarGrp.add(gHole);
  const gNeck = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.54, 0.028), walnutMat);
  gNeck.position.set(0, 0.82, 0.01);
  guitarGrp.add(gNeck);
  const gHead = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.14, 0.024), mahoganyPianoMat);
  gHead.position.set(0, 1.12, 0.01);
  guitarGrp.add(gHead);
  group.add(guitarGrp);
  group.add(eastWall);

  // Güney Duvarı (Z = +2.50) — Oda kapısı
  const southWall = new THREE.Group();
  const sSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  sSlab.position.set(0, ROOM_H / 2, zMax + 0.07);
  southWall.add(sSlab);
  const sDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.08, 0.055), walnutMat);
  sDoor.position.set(-1.26, 1.04, zMax - 0.02);
  southWall.add(sDoor);
  group.add(southWall);

  // Piyano solunda sıcak pirinç yer lambası + saksı bitkisi
  const flBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 16), brassMat);
  flBase.position.set(-1.42, 0.015, -1.52);
  group.add(flBase);
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.66, 8), brassMat);
  flPole.position.set(-1.42, 0.84, -1.52);
  group.add(flPole);
  const flShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.21, 0.24, 18, 1, true),
    createPhysicalMat('#FCE2B0', 0.72, 0.0, { emissive: new THREE.Color('#FFB24A'), emissiveIntensity: 0.95, side: THREE.DoubleSide })
  );
  flShade.position.set(-1.42, 1.72, -1.52);
  group.add(flShade);

  // === GELENEKSEL AKUSTİK DUVAR PİYANOSU (Maun ahşap, oymalı gövde, 3 pirinç pedal, şamdanlar!) ===
  const pianoGrp = new THREE.Group();
  pianoGrp.position.set(0, 0, -1.58);

  // Ana maun dikey gövde, oymalı taç pervaz & kırmızı kadife tuş arkası şeridi!
  const pBody = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.28, 0.56), mahoganyPianoMat);
  pBody.position.set(0, 0.64, -0.06);
  pianoGrp.add(pBody);

  // Üst taç silmesi + hafif aralık kapak + pirinç menteşeler
  const pCrown = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.055, 0.60), mahoganyPianoMat);
  pCrown.position.set(0, 1.27, -0.05);
  pianoGrp.add(pCrown);
  const pLid = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.038, 0.60), mahoganyPianoMat);
  pLid.position.set(0, 1.32, -0.04);
  pLid.rotation.x = 0.045;
  pianoGrp.add(pLid);

  // Tuş arkası klasik kırmızı keçe şerit + açık tuş kapağı (fallboard)
  const feltStrip = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.016, 0.018), createPhysicalMat('#8E2028', 0.92));
  feltStrip.position.set(0, 0.778, 0.312);
  pianoGrp.add(feltStrip);
  const fallboard = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.032), mahoganyPianoMat);
  fallboard.position.set(0, 0.84, 0.285);
  fallboard.rotation.x = -0.16;
  pianoGrp.add(fallboard);

  // Ön kabartmalı ahşap pano çerçevesi + pirinç şerit & şamdan mumlukları
  const pFrontPanel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 0.03), walnutMat);
  pFrontPanel.position.set(0, 1.06, 0.22);
  pianoGrp.add(pFrontPanel);
  const pBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.014, 0.036), brassMat);
  pBrassTrim.position.set(0, 0.88, 0.222);
  pianoGrp.add(pBrassTrim);

  [-0.58, 0.58].forEach((cx) => {
    const sconceArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), brassMat);
    sconceArm.rotation.x = Math.PI / 2;
    sconceArm.position.set(cx, 1.06, 0.28);
    pianoGrp.add(sconceArm);
    const sconceCup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.022, 12), brassMat);
    sconceCup.position.set(cx, 1.07, 0.34);
    pianoGrp.add(sconceCup);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.11, 10), createPhysicalMat('#FAF2E0', 0.72));
    candle.position.set(cx, 1.13, 0.34);
    pianoGrp.add(candle);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFE07A' }));
    flame.scale.set(0.7, 1.4, 0.7);
    flame.position.set(cx, 1.20, 0.34);
    pianoGrp.add(flame);
  });

  // Klavye tablası (keybed) + oymalı konsol ayakları + pirinç tekerlekler + girintili pedal kutusu!
  const keyBed = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.075, 0.36), mahoganyPianoMat);
  keyBed.position.set(0, 0.71, 0.34);
  pianoGrp.add(keyBed);
  [-0.72, 0.72].forEach((sx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.12, 0.34), mahoganyPianoMat);
    cheek.position.set(sx, 0.77, 0.34);
    pianoGrp.add(cheek);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.66, 12), mahoganyPianoMat);
    leg.position.set(sx * 0.94, 0.35, 0.44);
    pianoGrp.add(leg);
    const toe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.34), mahoganyPianoMat);
    toe.position.set(sx * 0.94, 0.03, 0.32);
    pianoGrp.add(toe);
  });

  // Menteşeli 3 Pirinç Piyano Pedalı (Arka kutudan menteşeli; sağdaki Sustain pedalı piyanistin ayağıyla birebir iner-kalkar!)
  const pedalPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.02), brassMat);
  pedalPlate.position.set(0, 0.075, 0.225);
  pianoGrp.add(pedalPlate);
  let sustainPedalPivot = null;
  [-0.095, 0, 0.095].forEach((px, pi) => {
    const pPivot = new THREE.Group();
    pPivot.position.set(px, 0.050, 0.225);
    pPivot.rotation.x = 0.045;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.135), brassMat);
    arm.position.set(0, 0, 0.068);
    pPivot.add(arm);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.058), brassMat);
    pad.position.set(0, 0, 0.148); // Sahne z = -1.58 + 0.373 = -1.207 -> piyanistin ön ayağının tam altında!
    pPivot.add(pad);
    pianoGrp.add(pPivot);
    if (pi === 2) sustainPedalPivot = pPivot; // Sağ sustain pedalı (x = +0.095)!
  });

  // === GERÇEKÇİ KLASİK PİRAMİT METRONOM (Girintili pirinç kadran, sabit pim & ağırlıklı sarkaç — havada duran çubuk %0!) ===
  const metroGrp = new THREE.Group();
  metroGrp.position.set(0.55, 1.335, 0.02);
  // 4 yüzlü kesik maun piramit gövde
  const metroBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.072, 0.20, 4), walnutMat);
  metroBody.rotation.y = Math.PI / 4;
  metroBody.position.set(0, 0.10, 0);
  metroGrp.add(metroBody);
  const metroFoot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.020, 0.115), mahoganyPianoMat);
  metroFoot.position.set(0, 0.010, 0);
  metroGrp.add(metroFoot);
  // Ön pirinç tempo kadranı (gövdeye tam gömülü!)
  const metroPlateTex = makeCanvasTex(96, 160, (ctx, w, h) => {
    ctx.fillStyle = '#D9B266';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2B2018';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#2B2018';
    for (let y = 20; y < h - 20; y += 14) {
      ctx.fillRect(16, y, 18, 2);
      ctx.fillRect(w - 34, y, 18, 2);
    }
    ctx.fillRect(w / 2 - 1, 16, 2, h - 32);
  });
  const metroPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.056, 0.145),
    createPhysicalMat('#FFFFFF', 0.35, 0.65, { map: metroPlateTex })
  );
  metroPlate.position.set(0, 0.105, 0.044);
  metroPlate.rotation.x = -0.17;
  metroGrp.add(metroPlate);
  // Alt pivot vidası & pirinç sarkaç + üzerinde kaydırılabilir piramit ağırlık (bob)!
  const metroPivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 10), brassMat);
  metroPivotPin.rotation.x = Math.PI / 2;
  metroPivotPin.position.set(0, 0.036, 0.054);
  metroGrp.add(metroPivotPin);
  const metroPend = new THREE.Group();
  metroPend.position.set(0, 0.036, 0.058);
  const metroRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.155, 8), createPhysicalMat('#D8DCE4', 0.25, 0.85));
  metroRod.position.set(0, 0.078, 0);
  metroPend.add(metroRod);
  const metroBob = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.024, 4), brassMat);
  metroBob.rotation.z = Math.PI;
  metroBob.rotation.y = Math.PI / 4;
  metroBob.position.set(0, 0.095, 0);
  metroPend.add(metroBob);
  metroGrp.add(metroPend);
  pianoGrp.add(metroGrp);

  // === GERÇEK BEETHOVEN "MOONLIGHT SONATA" (Op. 27, No. 2 — C# Minör) NOTA SEHPASI ===
  const sheetTex = makeCanvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#FBF5E6';
    ctx.fillRect(0, 0, w, h);
    // Orta kitap kat yeri gölgesi
    const fold = ctx.createLinearGradient(w / 2 - 22, 0, w / 2 + 22, 0);
    fold.addColorStop(0, 'rgba(90, 70, 45, 0)');
    fold.addColorStop(0.5, 'rgba(65, 48, 30, 0.28)');
    fold.addColorStop(1, 'rgba(90, 70, 45, 0)');
    ctx.fillStyle = fold;
    ctx.fillRect(w / 2 - 22, 0, 44, h);

    // Başlık & Besteci
    ctx.fillStyle = '#1B1917';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('SONATE quasi una Fantasia', w * 0.25, 48);
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('("Moonlight Sonata" · Op. 27, No. 2)', w * 0.25, 74);
    ctx.textAlign = 'right';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('L. van Beethoven', w * 0.47, 98);
    ctx.textAlign = 'left';
    ctx.font = 'italic bold 17px Georgia, serif';
    ctx.fillText('I. Adagio sostenuto (C# minor)', 34, 102);

    ctx.textAlign = 'center';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('Op. 27, No. 2 — Adagio sostenuto (cont.)', w * 0.75, 48);

    // 2 sayfada dizekler, 4 diyez (F#, C#, G#, D# — Do Diyez Minör!), yükselen üçleme arpejler & bas oktavları!
    function drawGrandStaff(x0, yTop, staffW, showMelody) {
      const draw5 = (y0) => {
        ctx.strokeStyle = '#3A342E';
        ctx.lineWidth = 1.6;
        for (let l = 0; l < 5; l++) {
          ctx.beginPath();
          ctx.moveTo(x0, y0 + l * 10);
          ctx.lineTo(x0 + staffW, y0 + l * 10);
          ctx.stroke();
        }
      };
      draw5(yTop);
      draw5(yTop + 76);

      // Sol ve Fa anahtarı + 4 Diyez (♯♯♯♯)
      ctx.fillStyle = '#1B1917';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('𝄞', x0 + 6, yTop + 34);
      ctx.fillText('𝄢', x0 + 6, yTop + 106);

      ctx.font = 'bold 16px Georgia, serif';
      [0, 14, -4, 10].forEach((dy, si) => {
        ctx.fillText('♯', x0 + 34 + si * 9, yTop + 10 + dy);
        ctx.fillText('♯', x0 + 34 + si * 9, yTop + 92 + dy);
      });

      // 2 Ölçü — her ölçüde 4 grup yükselen 3'lü arpej (G#-C#-E!) + derin bas oktavı
      const mStart = x0 + 82;
      const mW = (staffW - 90) / 2;
      for (let m = 0; m < 2; m++) {
        const mx = mStart + m * mW;
        // Ölçü çizgisi
        ctx.strokeStyle = '#2B2622';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx + mW, yTop);
        ctx.lineTo(mx + mW, yTop + 116);
        ctx.stroke();

        // Bas oktav bütün notalar (C# / B / A / G#)
        ctx.lineWidth = 2.2;
        const bassY = yTop + 96 + ((m + (showMelody ? 1 : 0)) % 3) * 5;
        [0, 26].forEach((oct) => {
          ctx.beginPath();
          ctx.ellipse(mx + 20, bassY + oct - 10, 6.5, 4.5, -0.25, 0, Math.PI * 2);
          ctx.stroke();
        });

        // 4 adet yükselen üçleme (triplet) arpej grubu (G#3 - C#4 - E4)
        for (let g = 0; g < 4; g++) {
          const gx = mx + 14 + g * ((mW - 24) / 4);
          const noteYs = [yTop + 44, yTop + 31, yTop + 21];
          noteYs.forEach((ny, ni) => {
            const nx = gx + ni * 12;
            ctx.fillStyle = '#1B1917';
            ctx.beginPath();
            ctx.ellipse(nx, ny, 4.6, 3.4, -0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1B1917';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(nx + 4, ny);
            ctx.lineTo(nx + 4, yTop + 56);
            ctx.stroke();
          });
          // Üçleme bağı (beam) & "3" işareti
          ctx.fillRect(gx + 4, yTop + 54, 26, 3.5);
          ctx.font = 'italic 11px Georgia, serif';
          ctx.fillText('3', gx + 14, yTop + 67);
        }

        // 5. ölçüden itibaren ikonik üst G#4 noktalı melodisi!
        if (showMelody) {
          const melX = mx + mW - 36;
          ctx.fillStyle = '#1B1917';
          ctx.beginPath(); ctx.ellipse(melX, yTop + 8, 5.2, 3.8, -0.3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(melX + 18, yTop + 8, 5.2, 3.8, -0.3, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1B1917';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(melX + 4.5, yTop + 8); ctx.lineTo(melX + 4.5, yTop - 16);
          ctx.moveTo(melX + 22.5, yTop + 8); ctx.lineTo(melX + 22.5, yTop - 16);
          ctx.stroke();
          ctx.fillRect(melX + 4.5, yTop - 17, 19, 3.5);
        }
      }
    }

    drawGrandStaff(30, 140, 446, false);
    drawGrandStaff(30, 315, 446, true);
    drawGrandStaff(542, 100, 446, true);
    drawGrandStaff(542, 295, 446, true);
  });

  const musicLedge = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.024, 0.065), mahoganyPianoMat);
  musicLedge.position.set(0, 0.90, 0.27);
  pianoGrp.add(musicLedge);

  const sheetMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.34),
    createPhysicalMat('#FFFFFF', 0.84, 0.0, {
      map: sheetTex,
      emissive: new THREE.Color('#FFE4B0'),
      emissiveMap: sheetTex,
      emissiveIntensity: 0.14
    })
  );
  sheetMesh.position.set(0, 1.07, 0.276);
  sheetMesh.rotation.x = -0.14;
  pianoGrp.add(sheetMesh);

  // Nota defteri orta sırtında çevrilen GERÇEK NOTA BASILI çift taraflı 3B sayfa (ASLA boş kalmaz!)
  const turningPageTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#FBF5E6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(110, 88, 62, 0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#1B1917';
    ctx.textAlign = 'center';
    ctx.font = 'italic bold 19px Georgia, serif';
    ctx.fillText('Op. 27, No. 2 — I. Adagio sostenuto', w / 2, 42);

    [96, 224, 352].forEach((yTop, rowIdx) => {
      [yTop, yTop + 56].forEach((y0) => {
        ctx.strokeStyle = '#3A342E';
        ctx.lineWidth = 1.5;
        for (let l = 0; l < 5; l++) {
          ctx.beginPath();
          ctx.moveTo(28, y0 + l * 8);
          ctx.lineTo(w - 28, y0 + l * 8);
          ctx.stroke();
        }
      });
      ctx.fillStyle = '#1B1917';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText('𝄞', 30, yTop + 26);
      ctx.fillText('𝄢', 30, yTop + 80);
      ctx.font = 'bold 14px Georgia, serif';
      [0, 10, -4, 8].forEach((dy, si) => {
        ctx.fillText('♯', 56 + si * 8, yTop + 8 + dy);
        ctx.fillText('♯', 56 + si * 8, yTop + 68 + dy);
      });
      // 2 ölçü yükselen üçleme arpejleri & bas oktavları
      const mStart = 96;
      const mW = (w - 130) / 2;
      for (let m = 0; m < 2; m++) {
        const mx = mStart + m * mW;
        ctx.strokeStyle = '#2B2622';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(mx + mW, yTop); ctx.lineTo(mx + mW, yTop + 88); ctx.stroke();

        // Bas bütün notalar
        const bY = yTop + 72 + ((rowIdx + m) % 3) * 4;
        [0, 18].forEach((oct) => {
          ctx.beginPath(); ctx.ellipse(mx + 16, bY + oct - 6, 5.5, 3.8, -0.25, 0, Math.PI * 2); ctx.stroke();
        });
        // 4 adet üçleme grubu
        for (let g = 0; g < 4; g++) {
          const gx = mx + 10 + g * ((mW - 20) / 4);
          [yTop + 34, yTop + 24, yTop + 16].forEach((ny, ni) => {
            const nx = gx + ni * 11;
            ctx.fillStyle = '#1B1917';
            ctx.beginPath(); ctx.ellipse(nx, ny, 4.0, 3.0, -0.35, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(nx + 3.5, ny); ctx.lineTo(nx + 3.5, yTop + 44); ctx.stroke();
          });
          ctx.fillRect(gx + 3.5, yTop + 42, 23, 3);
        }
      }
    });
  });

  const turningSheetPivot = new THREE.Group();
  turningSheetPivot.position.set(0, 1.07, 0.284);
  turningSheetPivot.rotation.x = -0.14;
  const turningSheetLeaf = new THREE.Mesh(
    new THREE.PlaneGeometry(0.315, 0.335),
    createPhysicalMat('#FFFFFF', 0.85, 0.0, {
      map: turningPageTex,
      emissive: new THREE.Color('#FFE4B0'),
      emissiveMap: turningPageTex,
      emissiveIntensity: 0.14,
      side: THREE.DoubleSide
    })
  );
  turningSheetLeaf.position.set(0.158, 0, 0);
  turningSheetPivot.add(turningSheetLeaf);
  turningSheetPivot.visible = false;
  pianoGrp.add(turningSheetPivot);

  // === GERÇEK KROMATİK 42 TUŞLU KLAVYE (MIDI 30..71 — keySpan = 0.98m -> sabit oturuşta HER notaya rahat erişim!) ===
  const WHITE_SEMITONES = new Set([0, 2, 4, 5, 7, 9, 11]);
  const whiteMidis = [];
  for (let m = 30; m <= 71; m++) {
    if (WHITE_SEMITONES.has(m % 12)) whiteMidis.push(m);
  }
  const keySpan = 0.98;
  const whiteStep = keySpan / whiteMidis.length;
  const keyMap = new Map();

  const whiteKeyGeo = new THREE.BoxGeometry(whiteStep * 0.91, 0.026, 0.165);
  const blackKeyGeo = new THREE.BoxGeometry(whiteStep * 0.58, 0.032, 0.105);

  const whiteIndexByMidi = new Map();
  whiteMidis.forEach((midi, idx) => {
    whiteIndexByMidi.set(midi, idx);
    const kx = -keySpan * 0.5 + (idx + 0.5) * whiteStep;
    const mat = createPhysicalMat('#FAF6EE', 0.30, 0.02);
    const mesh = new THREE.Mesh(whiteKeyGeo, mat);
    mesh.position.set(kx, 0.758, 0.405);
    pianoGrp.add(mesh);
    keyMap.set(midi, { mesh, mat, baseY: 0.758, x: kx, isBlack: false, activeAmt: 0 });
  });

  // Siyah diyez/bemol tuşları (C#, D#, F#, G#, A# — Moonlight Sonata C# minörün kalbi!)
  for (let m = 30; m <= 71; m++) {
    if (WHITE_SEMITONES.has(m % 12)) continue;
    const prevIdx = whiteIndexByMidi.get(m - 1);
    const nextIdx = whiteIndexByMidi.get(m + 1);
    let kx;
    if (prevIdx != null && nextIdx != null) {
      kx = -keySpan * 0.5 + ((prevIdx + nextIdx) * 0.5 + 0.5) * whiteStep;
    } else if (nextIdx != null) {
      kx = -keySpan * 0.5 + (nextIdx + 0.06) * whiteStep;
    } else {
      kx = -keySpan * 0.5 + (prevIdx + 0.94) * whiteStep;
    }
    const mat = createPhysicalMat('#14151A', 0.28, 0.16);
    const mesh = new THREE.Mesh(blackKeyGeo, mat);
    mesh.position.set(kx, 0.774, 0.372);
    pianoGrp.add(mesh);
    keyMap.set(m, { mesh, mat, baseY: 0.774, x: kx, isBlack: true, activeAmt: 0 });
  }
  group.add(pianoGrp);

  // Klasik kapitone deri piyano taburesi (üst yüzey y = 0.460 -> kalça tam oturur, topuk halıya düz basar!)
  const bench = new THREE.Group();
  bench.position.set(0, 0, -0.76);
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.062, 0.38), leatherMat);
  bTop.position.set(0, 0.429, 0); // Üst yüzey y = 0.460!
  bench.add(bTop);
  const bRim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.040, 0.40), mahoganyPianoMat);
  bRim.position.set(0, 0.384, 0);
  bench.add(bRim);
  [[-0.33, -0.15], [0.33, -0.15], [-0.33, 0.15], [0.33, 0.15]].forEach(([bx, bz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.37, 8), mahoganyPianoMat);
    leg.position.set(bx, 0.185, bz);
    bench.add(leg);
  });
  group.add(bench);

  // Süzülen zarif ay ışığı notaları (Moonlight Sonata akarken yükselir!)
  const floatNotes = [];
  const noteColors = ['#7CC8FF', '#F3D282', '#A8BAFF', '#9AE2D6'];
  for (let i = 0; i < 6; i++) {
    const nGrp = new THREE.Group();
    const nMat = new THREE.MeshBasicMaterial({ color: noteColors[i % noteColors.length], transparent: true, opacity: 0.72 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), nMat);
    head.scale.set(1.25, 0.85, 0.75);
    nGrp.add(head);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 6), nMat);
    stem.position.set(0.022, 0.048, 0);
    nGrp.add(stem);
    nGrp.userData = { phase: i / 6, xOff: -0.45 + i * 0.18, mat: nMat };
    group.add(nGrp);
    floatNotes.push(nGrp);
  }

  let smoothLeftX = -0.22;
  let smoothLeftZ = -1.115;
  let smoothLeftY = 0.840;
  let smoothRightX = 0.22;
  let smoothRightZ = -1.115;
  let smoothRightY = 0.840;
  let smoothTorsoLean = 0.0;
  let smoothPedalAmt = 0.0;
  let bassStrikeAmt = 0;
  let lastBassKeyMidi = -1;
  const _pianoBassHand = new THREE.Vector3();
  const _pianoTrebleHand = new THREE.Vector3();
  const _pianoPageCorner = new THREE.Vector3();
  const _pianoPoleR = new THREE.Vector3(0.42, -0.84, -0.35);
  const _pianoPoleL = new THREE.Vector3(-0.42, -0.84, -0.35);
  const activeKeyGlowWhite = new THREE.Color('#4B78B8');
  const activeKeyGlowBlack = new THREE.Color('#3C66A4');
  const zeroGlow = new THREE.Color('#000000');

  return {
    group,
    reset() {
      smoothLeftX = -0.22;
      smoothLeftZ = -1.115;
      smoothLeftY = 0.840;
      smoothRightX = 0.22;
      smoothRightZ = -1.115;
      smoothRightY = 0.840;
      smoothTorsoLean = 0;
      smoothPedalAmt = 0;
      bassStrikeAmt = 0;
      lastBassKeyMidi = -1;
      if (sustainPedalPivot) sustainPedalPivot.rotation.x = 0.045;
      keyMap.forEach((kd) => {
        kd.activeAmt = 0;
        kd.mesh.position.y = kd.baseY;
        kd.mesh.rotation.x = 0;
        kd.mat.emissive.copy(zeroGlow);
      });
    },
    cameraPreset: {
      position: [1.38, 1.48, 0.42],
      target: [-0.04, 0.96, -1.18]
    },
    zoomProfile: {
      minDistance: 0.70,
      maxDistance: 3.30,
      enablePan: false,
      minPolarAngle: 0.42,
      maxPolarAngle: Math.PI * 0.54,
      bounds: {
        minX: -2.18,
        maxX: 2.18,
        minY: 0.45,
        maxY: 2.38,
        minZ: -1.80,
        maxZ: 2.18
      }
    },
    lightConfig: {
      ambientScale: 0.30,
      a: { color: '#FFC676', intensity: 2.65, distance: 5.8, decay: 1.65, pos: [-0.95, 1.65, -1.35] },
      b: { color: '#88B4F0', intensity: 1.55, distance: 6.2, decay: 1.65, pos: [-2.05, 1.55, -0.25] }
    },
    update(ch, delta, t, _audio, opacity, _camera, _sceneManager, _cameraController, pianoNotes) {
      const dt = Math.min(delta, 0.05);
      pianoCity.update(dt, t);
      const playing = Boolean(pianoNotes?.isPlaying);
      const bassMidi = playing ? (pianoNotes?.bassMidi ?? null) : null;
      const arpMidi = playing ? (pianoNotes?.arpMidi ?? null) : null;
      const melodyMidi = playing ? (pianoNotes?.melodyMidi ?? null) : null;
      const trebleMidi = melodyMidi ?? arpMidi;
      const pulse = playing ? (pianoNotes?.pulse ?? 0) : 0;

      // Metronom yalnızca müzik gerçekten çalarken Adagio sostenuto temposunda salınır
      metroPend.rotation.z = THREE.MathUtils.lerp(
        metroPend.rotation.z,
        playing ? Math.sin(t * 2.95) * 0.26 : 0.0,
        1 - Math.exp(-dt * 8)
      );

      // Sustain pedalı ve sağ ayak bileği 1:1 fiziksel kilitli hareket eder (şarkı durduğunda pedal tamamen kalkık!)
      const pedalTarget = playing && Boolean(pianoNotes?.pedalDown) ? 1.0 : 0.0;
      smoothPedalAmt = THREE.MathUtils.lerp(smoothPedalAmt, pedalTarget, 1 - Math.exp(-dt * 8.5));
      if (sustainPedalPivot) {
        sustainPedalPivot.rotation.x = THREE.MathUtils.lerp(0.045, 0.205, smoothPedalAmt);
      }

      // Ölçü 5 ve Ölçü 9 başında gerçek nota basılı sayfayı sağdan sola çevir!
      const curMeasure = pianoNotes?.measure ?? 1;
      const curSub = pianoNotes?.sub ?? 0;
      const pageTurnActive = playing && (curMeasure === 5 || curMeasure === 9) && curSub <= 2;
      const pageTurnT = pageTurnActive ? THREE.MathUtils.clamp((curSub + (1 - pulse)) / 3.0, 0, 1) : 0;
      const pageTurnEase = pageTurnT * pageTurnT * (3 - 2 * pageTurnT);
      turningSheetPivot.visible = pageTurnActive;
      if (pageTurnActive) {
        turningSheetPivot.rotation.y = THREE.MathUtils.lerp(0, -Math.PI, pageTurnEase);
      }

      // === YUMUŞAK, KONTROLLÜ & MÜZİKLE SENKRONİZE 3B EL YÖRÜNGESİ ===
      const bassKd = bassMidi != null ? keyMap.get(bassMidi) : null;
      const trebleKd = trebleMidi != null ? keyMap.get(trebleMidi) : null;

      // Şarkı başlamadan önce eller sakin hazırlık pozisyonunda tuşların 4.5cm üstünde bekler (0 basılı tuş!)
      const targetLX = bassKd ? bassKd.x : -0.22;
      const targetLZ = bassKd ? (bassKd.isBlack ? -1.186 : -1.132) : -1.115;
      const targetRX = trebleKd ? trebleKd.x : 0.22;
      const targetRZ = trebleKd ? (trebleKd.isBlack ? -1.186 : -1.132) : -1.115;

      // Bas vuruşu (yeni bas notası geldiğinde bilek yukarıdan kontrollü ve yumuşak iner)
      if (playing && bassMidi != null && bassMidi !== lastBassKeyMidi) {
        lastBassKeyMidi = bassMidi;
        bassStrikeAmt = 1.0;
      } else if (!playing) {
        lastBassKeyMidi = -1;
      }
      bassStrikeAmt = Math.max(0, bassStrikeAmt - dt * 1.9);

      const bassBaseY = bassKd?.isBlack ? 0.815 : 0.797;
      const bassLift = playing ? Math.sin(bassStrikeAmt * Math.PI) * 0.022 : 0.044;
      const targetLY = playing ? (bassBaseY + bassLift) : 0.840;

      const trebleBaseY = trebleKd?.isBlack ? 0.815 : 0.797;
      const trebleDip = playing && !pageTurnActive ? Math.pow(pulse, 0.85) : 0;
      const trebleLift = playing ? (1.0 - trebleDip) * 0.024 : 0.044;
      const targetRY = playing ? (trebleBaseY + trebleLift) : 0.840;

      // Yavaşlatılmış, omuzdan kontrollü doğal Adagio piyanist geçiş hızı (ani/sert sekme %0!)
      const leftAlpha = 1 - Math.exp(-dt * (playing ? 7.2 : 5.0));
      const rightAlpha = 1 - Math.exp(-dt * (playing ? 9.5 : 5.0));
      const yAlpha = 1 - Math.exp(-dt * 11.0);
      smoothLeftX = THREE.MathUtils.lerp(smoothLeftX, targetLX, leftAlpha);
      smoothLeftZ = THREE.MathUtils.lerp(smoothLeftZ, targetLZ, leftAlpha);
      smoothLeftY = THREE.MathUtils.lerp(smoothLeftY, targetLY, yAlpha);
      smoothRightX = THREE.MathUtils.lerp(smoothRightX, targetRX, rightAlpha);
      smoothRightZ = THREE.MathUtils.lerp(smoothRightZ, targetRZ, rightAlpha);
      smoothRightY = THREE.MathUtils.lerp(smoothRightY, targetRY, yAlpha);

      // === SABİT OTURUŞ & GERÇEK FİZİKSEL PEDAL-AYAK TEMASI ===
      const desiredLean = playing ? THREE.MathUtils.clamp((smoothLeftX + smoothRightX) * 0.20, -0.085, 0.085) : 0;
      smoothTorsoLean = THREE.MathUtils.lerp(smoothTorsoLean, desiredLean, 1 - Math.exp(-dt * 3.8));

      const p = ch.parts;
      ch.root.position.set(0, 0, -0.76);
      ch.root.rotation.set(0, Math.PI, 0);

      // Kalça tabureye tam oturur (y = 0.562 -> pelvis tabanı 0.450, tabure minderi 0.460 -> 0 gömülme/kayma!)
      p.hips.position.set(0, 0.562, 0.02);
      const sway = playing ? Math.sin(t * 0.95) * 0.020 : 0;
      p.torso.rotation.set(
        0.14 + (playing ? Math.sin(t * 1.4) * 0.010 : Math.sin(t * 0.9) * 0.006),
        sway * 0.35,
        sway + smoothTorsoLean
      );
      p.headPivot.rotation.set(0.14 + Math.sin(t * 1.05) * 0.024, sway * 0.8, Math.sin(t * 0.8) * 0.018);

      // SAĞ AYAK (p.leftLeg -> dünya +X = +0.094, tam sustain pedalı x = +0.095 üzerinde!):
      // Topuk halıya (y = 0.018) sağlam basar, ön ayak pirinç pedalın tam üstünde durur ve ayak bileği
      // (foot.rotation.x: -0.24 -> +0.02) pedalla 1:1 kilitli basıp bırakır!
      p.leftLeg.hip.rotation.set(-1.352, 0.01, 0);
      p.leftLeg.knee.rotation.set(1.372 + smoothPedalAmt * 0.025, 0, 0);
      p.leftLeg.foot.rotation.set(THREE.MathUtils.lerp(-0.24, 0.02, smoothPedalAmt), 0, 0);

      // SOL AYAK (p.rightLeg -> dünya -X): halının üzerinde doğal piyanist denge duruşunda düz basar!
      p.rightLeg.hip.rotation.set(-1.30, -0.05, 0);
      p.rightLeg.knee.rotation.set(1.60, 0, 0);
      p.rightLeg.foot.rotation.set(-0.30, 0, 0);

      _pianoBassHand.set(smoothLeftX, smoothLeftY, smoothLeftZ);
      _pianoTrebleHand.set(smoothRightX, smoothRightY, smoothRightZ);

      // Sayfa çevrilirken sağ el tuşlardan kalkıp nota sayfasının köşesini çevirir!
      if (pageTurnActive) {
        const turnBlend = Math.sin(pageTurnEase * Math.PI);
        const pageAng = pageTurnEase * Math.PI;
        _pianoPageCorner.set(
          Math.cos(pageAng) * 0.24,
          1.02 + Math.sin(pageAng) * 0.05,
          -1.29 + Math.sin(pageAng) * 0.24
        );
        _pianoTrebleHand.lerp(_pianoPageCorner, Math.min(1, turnBlend * 1.45));
      }

      solveArmIK(group, ch, p.rightArm, _pianoBassHand, 1, _pianoPoleR);
      solveArmIK(group, ch, p.leftArm, _pianoTrebleHand, -1, _pianoPoleL);

      // === YALNIZCA ŞARKI ÇALARKEN VE PARMAKLAR GERÇEKTEN TUŞA DEĞDİĞİNDE TUŞ İNER (0 hayalet / 0 ön-basılı tuş!) ===
      const leftTouching =
        playing && bassKd && Math.abs(smoothLeftX - bassKd.x) < 0.040 && (smoothLeftY - bassBaseY) < 0.017;
      const rightTouching =
        playing && !pageTurnActive && trebleKd && Math.abs(smoothRightX - trebleKd.x) < 0.040 && trebleDip > 0.14;
      const arpKd = playing && arpMidi != null && arpMidi !== trebleMidi ? keyMap.get(arpMidi) : null;
      const chordTouching =
        playing && !pageTurnActive && arpKd && rightTouching && Math.abs(smoothRightX - arpKd.x) < 0.14;

      // HER İKİ EL AVUÇ AŞAĞI (tam pronasyon!) + kubbeli piyanist bileği
      const bassRoll = computeHandRollForWorldPalm(group, p.rightArm, _palmDownScene, -Math.PI);
      const trebleRoll = computeHandRollForWorldPalm(group, p.leftArm, _palmDownScene, Math.PI);
      p.rightArm.setHandPose?.('piano', playing ? 1.0 : 0.65, {
        roll: bassRoll,
        pitch: 0.24,
        pressAmt: leftTouching ? 1.0 : 0.0
      });
      p.leftArm.setHandPose?.(pageTurnActive ? 'pinch' : 'piano', playing ? 1.0 : 0.65, {
        roll: trebleRoll,
        pitch: pageTurnActive ? -0.10 : 0.24,
        pressAmt: rightTouching ? THREE.MathUtils.clamp(trebleDip, 0, 1) : 0.0
      });

      keyMap.forEach((kd, midi) => {
        let targetPress = 0.0;
        if (playing) {
          if (leftTouching && midi === bassMidi) {
            targetPress = 1.0;
          } else if (rightTouching && midi === trebleMidi) {
            targetPress = THREE.MathUtils.clamp(trebleDip * 1.20, 0, 1);
          } else if (chordTouching && midi === arpMidi) {
            targetPress = THREE.MathUtils.clamp(trebleDip * 0.90, 0, 1);
          }
        }
        // Basarken kontrollü, bırakırken veya müzik durduğunda tamamen serbest dönüş!
        const rate = targetPress > kd.activeAmt ? 18 : 13;
        kd.activeAmt = THREE.MathUtils.lerp(kd.activeAmt, targetPress, 1 - Math.exp(-dt * rate));
        if (kd.activeAmt < 0.002 && targetPress === 0) kd.activeAmt = 0;
        kd.mesh.position.y = kd.baseY - kd.activeAmt * 0.016;
        kd.mesh.rotation.x = kd.activeAmt * 0.068;
        kd.mat.emissive.copy(zeroGlow).lerp(kd.isBlack ? activeKeyGlowBlack : activeKeyGlowWhite, kd.activeAmt * 0.56);
      });

      // Moonlight Sonata çalarken piyanodan havalanan zarif notalar
      for (const fn of floatNotes) {
        fn.visible = playing;
        if (!playing) continue;
        const u = fn.userData;
        const cyc = (t * 0.28 + u.phase) % 1;
        fn.position.set(u.xOff + Math.sin(t * 1.4 + u.phase * 6) * 0.09, 0.96 + cyc * 0.92, -1.16 + cyc * 0.16);
        fn.rotation.y = t * 0.8 + u.phase * 4;
        u.mat.opacity = Math.sin(cyc * Math.PI) * 0.72 * opacity;
      }
    }
  };
}

// ============================================================================
// 6. KALİTELİ UYKU — TAM EŞYALI KAPALI YATAK ODASINDA GÖZLERİ KAPALI,
//    SIFIR KIYAFET/BATTANİYE ÇAKIŞMALI HUZURLU UYKU!
// ============================================================================

/**
 * Yatak içinde yatan, GÖZLERİ HUZURLA KAPALI uyuyan karakter modeli.
 * Yalnızca yastıkta dinlenen baş, boyun, pijama üst omuzları ve yorgan kenarındaki
 * rahat kol bulunur -> Yorganın içinden ASLA pantolon/kazak/ayak geçemez!
 */
function buildSleepingCharacter(gender = 'female') {
  const isFemale = gender === 'female';
  const root = new THREE.Group();
  root.name = `sleeping_character_${gender}`;

  const skinMat = createPhysicalMat(isFemale ? '#ECC4AE' : '#E4BA9F', 0.52, 0.0);
  const hairMat = createPhysicalMat(isFemale ? '#3A251D' : '#29201C', 0.54, 0.02);
  const pajamaMat = createPhysicalMat(isFemale ? '#B87C86' : '#536D86', 0.86, 0.0);
  const pajamaTrimMat = createPhysicalMat('#F4EFE6', 0.84, 0.0);
  const lidMat = createPhysicalMat('#261C1A', 0.45, 0.0);
  const blushMat = createPhysicalMat('#E48F8A', 0.68, 0.0, { opacity: 0.34 });
  const smileMat = createPhysicalMat('#A65A51', 0.52, 0.0);

  // Yatağın içinde sırtüstü yatan üst gövde (yalnızca yorganın üstünde görünen omuz & yaka!)
  const sleeperPivot = new THREE.Group();
  root.add(sleeperPivot);

  // Pijama üst omuz & göğüs ucu (z ∈ [-1.17, -0.99] aralığında temizce biter; yorgan z = -0.99'dan başlar -> 0 çakışma!)
  const upperShoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.24, 10, 16), pajamaMat);
  upperShoulders.rotation.z = Math.PI / 2;
  upperShoulders.scale.set(0.92, 1.0, 0.68);
  upperShoulders.position.set(0, 0.62, -1.08);
  sleeperPivot.add(upperShoulders);

  const pjCollar = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.014, 8, 20), pajamaTrimMat);
  pjCollar.position.set(0, 0.65, -1.16);
  pjCollar.rotation.x = 0.24;
  sleeperPivot.add(pjCollar);

  // Yorganın katlı üst kenarının TAM ÜSTÜNDE (y = 0.768 > 0.74) dinlenen rahat pijama kolu ve eli (0 çakışma!)
  const restArm = new THREE.Group();
  restArm.position.set(-0.22, 0.768, -0.90);
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.14, 8, 12), pajamaMat);
  sleeve.rotation.z = Math.PI / 2 - 0.32;
  sleeve.rotation.y = 0.28;
  restArm.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 16), pajamaTrimMat);
  cuff.position.set(0.08, 0.02, 0.04);
  cuff.rotation.y = Math.PI / 2;
  restArm.add(cuff);
  const sleepHandRig = buildAnatomicalHand(-1, skinMat);
  sleepHandRig.root.position.set(0.095, 0.020, 0.048);
  // Uyuyan el yorganın üstünde avuç aşağı (-Y) ve kol manşeti boyunca huzurla dinlenir!
  sleepHandRig.setPose('deskRest', 0.9, { roll: -0.28, pitch: Math.PI / 2 - 0.14, yaw: Math.PI / 2 });
  restArm.add(sleepHandRig.root);
  sleeperPivot.add(restArm);

  // Yastıkta huzurla dinlenen boyun & kafa (+Y yukarı bakar!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.73, -1.33);
  // Yüz +Y'ye (tavana) ve hafifçe kameraya (+X/+Z) dönük!
  headPivot.rotation.set(-Math.PI / 2 + 0.16, 0, -0.14);
  sleeperPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.058, 0.12, 14), skinMat);
  neck.position.set(0, -0.14, -0.01);
  headPivot.add(neck);

  const headCenter = new THREE.Group();
  headPivot.add(headCenter);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.162, 28, 22), skinMat);
  headMesh.scale.set(0.93, 1.07, 0.95);
  headMesh.userData.isCharacterHead = true;
  headCenter.add(headMesh);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), skinMat);
    ear.scale.set(0.5, 1.05, 0.72);
    ear.position.set(side * 0.150, -0.008, -0.012);
    headCenter.add(ear);

    // HUZURLA KAPALI GÖZLER (Sıfır açık göz küresi — yalnızca yumuşak kapalı göz kapağı & kirpik yayı!)
    const closedEye = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.0044, 8, 16, Math.PI * 0.82),
      lidMat
    );
    closedEye.position.set(side * 0.054, 0.016, 0.148);
    closedEye.rotation.z = Math.PI * 1.09; // Aşağı bakan huzurlu kapalı göz kavisi!
    headCenter.add(closedEye);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, 0.026, 4, 8), hairMat);
    brow.rotation.z = Math.PI / 2 - side * 0.08;
    brow.position.set(side * 0.054, 0.044, 0.149);
    headCenter.add(brow);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), blushMat);
    cheek.scale.set(1.15, 0.62, 0.32);
    cheek.position.set(side * 0.082, -0.020, 0.132);
    headCenter.add(cheek);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), skinMat);
  nose.scale.set(0.82, 1.15, 0.92);
  nose.position.set(0, -0.014, 0.162);
  headCenter.add(nose);

  const calmMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.021, 0.0038, 8, 14, Math.PI * 0.64),
    smileMat
  );
  calmMouth.position.set(0, -0.044, 0.149);
  calmMouth.rotation.z = Math.PI * 1.18;
  headCenter.add(calmMouth);

  // Saç modeli (yastığa doğal yayılan saç — arkada kesik çıkıntı yok!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.171, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat
  );
  hairCap.scale.set(0.99, 1.05, 1.02);
  hairCap.position.set(0, 0.026, -0.022);
  hairCap.rotation.x = -0.30;
  headCenter.add(hairCap);

  if (isFemale) {
    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.060, 0.132, 0.015),
        new THREE.Vector3(side * 0.136, 0.090, 0.026),
        new THREE.Vector3(side * 0.156, -0.036, -0.022),
        new THREE.Vector3(side * 0.142, -0.140, -0.064)
      ]);
      headCenter.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.033, 8, false), hairMat));
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), hairMat);
      tip.position.set(side * 0.142, -0.140, -0.064);
      headCenter.add(tip);
    });
  } else {
    [
      [-0.06, 0.156, 0.056, 0.052],
      [0.015, 0.170, 0.060, 0.060],
      [0.078, 0.148, 0.042, 0.048]
    ].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
      m.position.set(x, y, z);
      m.scale.set(1.2, 0.72, 0.88);
      headCenter.add(m);
    });
  }

  // Başın üzerinde (yatakta yüzün üstünde) süzülen nöral hale
  const neuralHaloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#8295E8'),
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const neuralHalo = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.007, 10, 48), neuralHaloMat);
  neuralHalo.position.set(0, 0.02, 0.28);
  headCenter.add(neuralHalo);

  return {
    root,
    gender,
    parts: {
      sleeperPivot,
      restArm,
      headPivot,
      headCenter,
      headMesh,
      neuralHalo,
      neuralHaloMat,
      leftLeg: { foot: { rotation: { set() {} } } },
      rightLeg: { foot: { rotation: { set() {} } } },
      headphones: { visible: false },
      pencil: { visible: false },
      phoneGroup: { visible: false },
      bookGroup: { visible: false }
    }
  };
}

export function buildSleepScene() {
  const group = new THREE.Group();
  group.name = 'scene_growth_sleep';

  const woodTex = createWoodFloorTexture();
  const duvetTex = createFabricTexture('#465A7E', 'rgba(14, 22, 42, 0.24)');
  const rugTex = createFabricTexture('#393A4C', 'rgba(16, 18, 28, 0.28)');

  const floorMat = createPhysicalMat('#6D523D', 0.56, 0.04, { map: woodTex });
  const wallMat = createPhysicalMat('#222638', 0.90, 0.0);
  const ceilingMat = createPhysicalMat('#1C2030', 0.92, 0.0);
  const oakMat = createPhysicalMat('#7B563A', 0.56, 0.04);
  const walnutMat = createPhysicalMat('#4E3423', 0.56, 0.04);
  const sheetMat = createPhysicalMat('#EFEBE3', 0.90, 0.0);
  const duvetMat = createPhysicalMat('#FFFFFF', 0.90, 0.0, { map: duvetTex });
  const headboardMat = createPhysicalMat('#363E56', 0.88, 0.0);
  const brassMat = createPhysicalMat('#D8B062', 0.28, 0.75);
  const curtainMat = createPhysicalMat('#383E58', 0.88, 0.0, { opacity: 0.92 });
  const glassMat = createReflectiveGlassMat('night', { color: '#789AD2', opacity: 0.12, intensity: 1.5, metalness: 0.10 });

  // Tam Eşyalı Kapalı Gece Yatak Odası (5.0m x 4.6m x 2.65m — havada duran hiçbir şey yok!)
  const ROOM_W = 5.0;
  const ROOM_D = 4.6;
  const ROOM_H = 2.65;
  const halfW = ROOM_W / 2; // 2.50
  const zMin = -2.10;
  const zMax = zMin + ROOM_D; // +2.50
  const zCenter = (zMin + zMax) * 0.5; // +0.20

  // Yıldızlı gece gökyüzü, ay ışığı & sakin gece bahçesi + komşu evler (YALNIZCA Batı penceresinden görünür — 0 boşluk!)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(118, 32, 18),
    new THREE.MeshBasicMaterial({ map: createNightCityPanoramaTexture(), color: '#6E88C4', side: THREE.BackSide, depthWrite: false })
  );
  skyDome.renderOrder = -10;
  group.add(skyDome);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), new THREE.MeshBasicMaterial({ color: '#FFF5D0' }));
  moon.position.set(-42.0, 14.5, -5.5);
  group.add(moon);

  // Huzurlu ay ışıklı bahçe zemini, ağaçlar, komşu çatılı evler & uzak tepe ışıkları!
  const sleepGround = new THREE.Mesh(new THREE.CircleGeometry(105, 44), createPhysicalMat('#141E1C', 0.95, 0.0));
  sleepGround.rotation.x = -Math.PI / 2;
  sleepGround.position.set(-20, -2.2, 0);
  group.add(sleepGround);

  const sleepHouseWall = createPhysicalMat('#2A3142', 0.88, 0.02);
  const sleepRoofMat = createPhysicalMat('#1D2230', 0.86, 0.04);
  const sleepWinGlow = new THREE.MeshBasicMaterial({ color: '#FFE09E' });
  const sleepWinDim = new THREE.MeshBasicMaterial({ color: '#1A2438' });

  [[-15.5, -7.2, 5.4, 4.8, 5.0], [-17.0, 2.2, 5.8, 5.2, 5.4], [-15.8, 11.4, 5.2, 4.5, 4.8]].forEach(([hx, hz, hw, hh, hd], hi) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(hx, -2.2, hz);
    const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), sleepHouseWall);
    body.position.set(0, hh * 0.5, 0);
    hGrp.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hw, hd) * 0.76, 2.2, 4), sleepRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, hh + 1.05, 0);
    hGrp.add(roof);
    [-1.1, 1.1].forEach((wz, wi) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), (hi + wi) % 3 === 0 ? sleepWinGlow : sleepWinDim);
      win.rotation.y = Math.PI / 2;
      win.position.set(hw * 0.5 + 0.03, hh * 0.55, wz);
      hGrp.add(win);
    });
    group.add(hGrp);
  });

  [[-9.5, -4.6, 1.25], [-10.2, 2.8, 1.35], [-11.5, -10.5, 1.4], [-11.0, 8.2, 1.3], [-24.0, -2.5, 1.6]].forEach(([tx, tz, sc]) => {
    const nt = buildRealisticTree({
      trunkHex: '#2A221C',
      leafCols: ['#183028', '#203E32', '#284B3C'],
      scale: sc,
      trunkH: 2.2
    });
    nt.position.set(tx, -2.2, tz);
    group.add(nt);
  });

  const sleepHillMat = createPhysicalMat('#172230', 0.96, 0.0);
  for (let si = 0; si < 7; si++) {
    const ang = Math.PI * 0.65 + (si / 6) * Math.PI * 0.70;
    const sh = new THREE.Mesh(new THREE.SphereGeometry(12, 12, 8), sleepHillMat);
    sh.scale.set(2.8, 1.1, 1.0);
    sh.position.set(-10 + Math.cos(ang) * 76, -3.5, Math.sin(ang) * 76);
    sh.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang));
    group.add(sh);
  }

  // Zemin, Geniş Yumuşak Yatak Odası Halısı & Tavan
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, 0.10, ROOM_D + 0.28), floorMat);
  floor.position.set(0, -0.05, zCenter);
  group.add(floor);

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.15, 0.018, 2.95),
    createPhysicalMat('#FFFFFF', 0.94, 0.0, { map: rugTex })
  );
  rug.position.set(0, 0.009, -0.45);
  group.add(rug);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.30, 0.12, ROOM_D + 0.30), ceilingMat);
  ceiling.position.set(0, ROOM_H + 0.06, zCenter);
  group.add(ceiling);

  // 4 KALICI KAPALI YATAK ODASI DUVARI
  // Batı Duvarı (X = -2.50) — Ay ışığı giren perdeli pencere
  const westWall = buildWindowWallX({
    xWall: -halfW,
    roomD: ROOM_D,
    roomH: ROOM_H,
    zMin,
    zMax,
    winZ: -0.45,
    winW: 1.62,
    winH: 1.44,
    winY: 1.46,
    wallMat,
    trimMat: walnutMat,
    glassMat,
    curtainMat,
    brassMat,
    sideSign: -1
  });
  group.add(westWall);

  // Kuzey Duvarı (Z = -2.10) — Huzurlu sisli dağ & botanik çerçeveli tablolar + duvar kitap rafı!
  const northWall = new THREE.Group();
  const nSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  nSlab.position.set(0, ROOM_H / 2, zMin - 0.07);
  northWall.add(nSlab);

  const sleepArtTexA = makeCanvasTex(220, 260, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#D7DFEA');
    g.addColorStop(0.6, '#9FB2C9');
    g.addColorStop(1, '#586E88');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4B6278';
    ctx.beginPath(); ctx.moveTo(0, 200); ctx.lineTo(75, 118); ctx.lineTo(148, 175); ctx.lineTo(220, 128); ctx.lineTo(220, 260); ctx.lineTo(0, 260); ctx.fill();
    ctx.fillStyle = '#2B3E52';
    ctx.beginPath(); ctx.moveTo(0, 224); ctx.lineTo(118, 152); ctx.lineTo(220, 210); ctx.lineTo(220, 260); ctx.lineTo(0, 260); ctx.fill();
  });
  const sleepArtTexB = makeCanvasTex(220, 260, (ctx, w, h) => {
    ctx.fillStyle = '#EFE9DD';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3B5C4A';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(110, 232); ctx.quadraticCurveTo(106, 130, 114, 42); ctx.stroke();
    ctx.fillStyle = '#4B725A';
    [[110, 180, -0.7], [112, 165, 0.7], [110, 132, -0.65], [113, 118, 0.65], [112, 82, -0.55], [113, 72, 0.55]].forEach(([lx, ly, rot]) => {
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
      ctx.beginPath(); ctx.ellipse(22, 0, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  });

  [[-0.44, sleepArtTexA], [0.44, sleepArtTexB]].forEach(([px, tex]) => {
    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.70, 0.03), walnutMat);
    pFrame.position.set(px, 1.72, zMin + 0.02);
    northWall.add(pFrame);
    const pCanvas = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.62), createPhysicalMat('#FFFFFF', 0.78, 0.0, { map: tex }));
    pCanvas.position.set(px, 1.72, zMin + 0.038);
    northWall.add(pCanvas);
  });

  // Tavan yumuşak örgü yatak odası sarkıt avizesi
  const bedCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6), walnutMat);
  bedCord.position.set(0, ROOM_H - 0.17, -0.45);
  group.add(bedCord);
  const bedPendShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 0.22, 18, 1, true),
    createPhysicalMat('#EDE0C8', 0.85, 0.0, { emissive: new THREE.Color('#FFBE70'), emissiveIntensity: 0.35, side: THREE.DoubleSide })
  );
  bedPendShade.position.set(0, ROOM_H - 0.42, -0.45);
  group.add(bedPendShade);

  // Yatak ayak ucunda döşemeli yatak odası pufu/bankı + katlı örgü battaniye!
  const footBench = new THREE.Group();
  footBench.position.set(0, 0, 0.66);
  const fbTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.44), headboardMat);
  fbTop.position.set(0, 0.38, 0);
  footBench.add(fbTop);
  [[-0.60, -0.16], [0.60, -0.16], [-0.60, 0.16], [0.60, 0.16]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.32, 8), walnutMat);
    leg.position.set(lx, 0.16, lz);
    footBench.add(leg);
  });
  const foldedThrow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.46), createPhysicalMat('#C8B8A2', 0.92));
  foldedThrow.position.set(0.32, 0.47, 0);
  footBench.add(foldedThrow);
  group.add(footBench);

  // Pencere köşesinde yumuşak örgü yer pufu + gerçekçi seramik saksılı salon bitkisi!
  const knitPouf = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.30, 18), createPhysicalMat('#8E7E74', 0.94));
  knitPouf.position.set(-1.82, 0.15, 0.88);
  group.add(knitPouf);

  const bedCornerPlant = buildRealisticIndoorPlant('#DDD4C7', 0.92);
  bedCornerPlant.position.set(-1.95, 0, -1.55);
  group.add(bedCornerPlant);

  // Güney duvarında şifonyer üstünde yuvarlak ayna & parfüm şişeleri + duvarda kitap rafı!
  const vanityMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 24), brassMat);
  vanityMirror.rotation.x = Math.PI / 2;
  vanityMirror.position.set(-1.32, 1.38, zMax - 0.03);
  group.add(vanityMirror);
  const vanityGlass = new THREE.Mesh(new THREE.CircleGeometry(0.31, 24), createPhysicalMat('#8FA6C4', 0.12, 0.72));
  vanityGlass.rotation.y = Math.PI;
  vanityGlass.position.set(-1.32, 1.38, zMax - 0.05);
  group.add(vanityGlass);

  const wallBookShelf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.038, 0.20), oakMat);
  wallBookShelf.position.set(0.05, 1.56, zMax - 0.12);
  group.add(wallBookShelf);
  ['#6B3A42', '#3A5870', '#4A6B52', '#9C7640', '#58486B'].forEach((col, bi) => {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22 + (bi % 2) * 0.04, 0.15), createPhysicalMat(col, 0.76));
    bk.position.set(-0.26 + bi * 0.075, 1.69, zMax - 0.12);
    group.add(bk);
  });
  group.add(northWall);

  // Doğu Duvarı (X = +2.50) — Büyük ahşap gardırop, boy aynası & örgü çamaşır/yastık sepeti!
  const eastWall = new THREE.Group();
  const eSlab = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_H, ROOM_D + 0.28), wallMat);
  eSlab.position.set(halfW + 0.07, ROOM_H / 2, zCenter);
  eastWall.add(eSlab);

  const wardrobe = new THREE.Group();
  wardrobe.position.set(halfW - 0.34, 0, -0.35);
  const wBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.12, 1.48), oakMat);
  wBody.position.set(0, 1.06, 0);
  wardrobe.add(wBody);
  const wSplit = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.02, 0.02), walnutMat);
  wSplit.position.set(-0.31, 1.06, 0);
  wardrobe.add(wSplit);
  [-0.08, 0.08].forEach((hz) => {
    const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8), brassMat);
    hdl.position.set(-0.33, 1.12, hz);
    wardrobe.add(hdl);
  });
  eastWall.add(wardrobe);

  // Gardırop yanında örgü sepet & duvara yaslı boy aynası
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.42, 14), createPhysicalMat('#A88B6A', 0.90));
  basket.position.set(halfW - 0.34, 0.21, 0.80);
  eastWall.add(basket);
  const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.56, 0.56), walnutMat);
  mirrorFrame.position.set(halfW - 0.04, 0.84, 1.52);
  eastWall.add(mirrorFrame);
  const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 1.48), createPhysicalMat('#8BA4C4', 0.12, 0.72));
  mirrorGlass.rotation.y = -Math.PI / 2;
  mirrorGlass.position.set(halfW - 0.064, 0.84, 1.52);
  eastWall.add(mirrorGlass);
  group.add(eastWall);

  // Güney Duvarı (Z = +2.50) — Şifonyer (çekmeceli dolap), paşa kılıcı bitkisi & oda kapısı!
  const southWall = new THREE.Group();
  const sSlab = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.28, ROOM_H, 0.14), wallMat);
  sSlab.position.set(0, ROOM_H / 2, zMax + 0.07);
  southWall.add(sSlab);

  const dresser = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.82, 0.46), oakMat);
  dresser.position.set(-1.32, 0.41, zMax - 0.26);
  southWall.add(dresser);
  [0.20, 0.44, 0.68].forEach((dy) => {
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.025), brassMat);
    pull.position.set(-1.32, dy, zMax - 0.50);
    southWall.add(pull);
  });
  const dDiffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 10), createPhysicalMat('#E6DEC8', 0.55));
  dDiffuser.position.set(-1.72, 0.89, zMax - 0.26);
  southWall.add(dDiffuser);
  const dBooks = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.18), createPhysicalMat('#5B6E8C', 0.78));
  dBooks.position.set(-0.98, 0.85, zMax - 0.26);
  southWall.add(dBooks);

  // Şifonyer yanında saksıda yatak odası bitkisi
  const spPot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 12), createPhysicalMat('#C8BBA8', 0.74));
  spPot.position.set(-0.34, 0.14, zMax - 0.34);
  southWall.add(spPot);
  [-0.04, 0.0, 0.04, -0.02, 0.03].forEach((bx, bi) => {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.42 + (bi % 3) * 0.10, 5), createPhysicalMat('#3E6B4C', 0.78));
    blade.position.set(-0.34 + bx, 0.44, zMax - 0.34 + (bi - 2) * 0.018);
    blade.rotation.z = bx * 2.2;
    southWall.add(blade);
  });

  const bDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.08, 0.055), walnutMat);
  bDoor.position.set(1.26, 1.04, zMax - 0.02);
  southWall.add(bDoor);
  const bKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  bKnob.position.set(0.90, 0.98, zMax - 0.06);
  southWall.add(bKnob);
  group.add(southWall);

  // --- SAĞLAM AHŞAP YATAK + İKİ YAN KOMODİN (AY LAMBASI & DİJİTAL 00:35 SAAT) + EV TERLİKLERİ ---
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 2.24), oakMat);
  bedFrame.position.set(0, 0.24, -0.76);
  group.add(bedFrame);
  [[-0.78, -1.80], [0.78, -1.80], [-0.78, 0.28], [0.78, 0.28]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.14, 8), walnutMat);
    leg.position.set(lx, 0.07, lz);
    group.add(leg);
  });
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.74, 1.12, 0.12), headboardMat);
  headboard.position.set(0, 0.68, -1.90);
  group.add(headboard);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.22, 2.12), sheetMat);
  mattress.position.set(0, 0.45, -0.76); // Yatak üst yüzeyi tam y = 0.56!
  group.add(mattress);

  // Geniş dolgun uyku yastığı (çakışmasız tek büyük yastık + başlık önünde 2 dekoratif arka yastık!)
  const mainPillow = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.48), sheetMat);
  mainPillow.position.set(0, 0.59, -1.44);
  mainPillow.rotation.x = 0.06;
  group.add(mainPillow);
  [-0.44, 0.44].forEach((px) => {
    const backBolster = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.30, 0.14), headboardMat);
    backBolster.position.set(px, 0.70, -1.78);
    backBolster.rotation.x = -0.16;
    group.add(backBolster);
  });

  // SIFIR ÇAKIŞMALI POFUDUK YORGAN (İçinde uyuyan gövde kavisini yumuşakça saran kapalı kabartı!)
  // Yorgan z ∈ [-0.95, +0.34] arasını tamamen örter; karakterin omuzları z <= -0.96'da biter -> 0% ÇAKIŞMA!
  const blanketGrp = new THREE.Group();
  blanketGrp.position.set(0, 0.56, -0.30);

  // Ana yorgan gövdesi (yatak enine tam oturan & yumuşak kubbeli)
  const duvetBody = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 1.32), duvetMat);
  duvetBody.position.set(0, 0.08, 0);
  blanketGrp.add(duvetBody);

  // Yorganın içinde yatan bedenin doğal yumuşak kabarıklığı (nefes alırken hafifçe kalkıp iner!)
  const bodyMound = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.76, 12, 20),
    duvetMat
  );
  bodyMound.rotation.x = Math.PI / 2;
  bodyMound.scale.set(1.42, 1.0, 0.52);
  bodyMound.position.set(-0.02, 0.15, 0.04);
  blanketGrp.add(bodyMound);

  // Katlı beyaz nevresim üst kenarı (göğüs hizasında temiz kat izi!)
  const sheetFold = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.18, 0.18), sheetMat);
  sheetFold.position.set(0, 0.09, -0.60);
  blanketGrp.add(sheetFold);

  // Yatağın sol & sağ kenarlarından aşağı doğal sarkan yorgan uçları
  [-0.82, 0.82].forEach((sx) => {
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 1.32), duvetMat);
    drape.position.set(sx, -0.02, 0);
    blanketGrp.add(drape);
  });
  group.add(blanketGrp);

  // Sol Komodin (X = -1.18, Z = -1.52): Sıcak Parlayan Ay Lambası, Kitap & Su Bardağı!
  const leftNightstand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.44), oakMat);
  leftNightstand.position.set(-1.18, 0.26, -1.52);
  group.add(leftNightstand);
  const lampOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 16, 12),
    createPhysicalMat('#FFE6AF', 0.50, 0.0, { emissive: new THREE.Color('#FFAD44'), emissiveIntensity: 1.0 })
  );
  lampOrb.position.set(-1.24, 0.65, -1.54);
  group.add(lampOrb);
  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 12), walnutMat);
  lampStand.position.set(-1.24, 0.535, -1.54);
  group.add(lampStand);
  const waterGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.095, 12), glassMat);
  waterGlass.position.set(-1.05, 0.568, -1.42);
  group.add(waterGlass);

  // Sağ Komodin (X = +1.18, Z = -1.52): Kısık Gece Modlu Dijital Çalar Saat (00:35) & Minik Sukulent!
  const rightNightstand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.44), oakMat);
  rightNightstand.position.set(1.18, 0.26, -1.52);
  group.add(rightNightstand);

  const alarmTex = makeCanvasTex(160, 80, (ctx, w, h) => {
    ctx.fillStyle = '#12151E';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#E8A85A';
    ctx.font = 'bold 42px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('00:35', w / 2, h / 2);
  });
  const alarmBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.065), walnutMat);
  alarmBody.position.set(1.14, 0.565, -1.48);
  alarmBody.rotation.y = -0.25;
  group.add(alarmBody);
  const alarmFace = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.068), new THREE.MeshBasicMaterial({ map: alarmTex }));
  alarmFace.position.set(1.13, 0.565, -1.445);
  alarmFace.rotation.y = -0.25;
  group.add(alarmFace);

  const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.07, 10), createPhysicalMat('#B87B5E', 0.72));
  miniPot.position.set(1.30, 0.555, -1.60);
  group.add(miniPot);
  const miniSucc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.052, 0), createPhysicalMat('#4E7A56', 0.80));
  miniSucc.position.set(1.30, 0.61, -1.60);
  group.add(miniSucc);

  // Yatağın yanında halıda düzenli duran ev terlikleri
  [-0.08, 0.08].forEach((sz) => {
    const slipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.12, 6, 10), createPhysicalMat('#8F8278', 0.90));
    slipper.rotation.z = Math.PI / 2;
    slipper.scale.set(1, 1, 0.52);
    slipper.position.set(-1.02, 0.04, -0.45 + sz);
    group.add(slipper);
  });

  // === ÖZEL GÖZLERİ KAPALI UYUYAN KARAKTERLER (Kız & Erkek — ActivityDiorama override!) ===
  const sleepers = {
    female: buildSleepingCharacter('female'),
    male: buildSleepingCharacter('male')
  };
  sleepers.female.root.visible = false;
  sleepers.male.root.visible = false;
  group.add(sleepers.female.root);
  group.add(sleepers.male.root);

  // Derin NREM yavaş beyin dalgaları (başın üzerinden gökyüzüne süzülen yumuşak halkalar)
  const sleepWaves = [];
  for (let i = 0; i < 4; i++) {
    const wave = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.005, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#9BAEFF', transparent: true, opacity: 0.45 })
    );
    wave.rotation.x = Math.PI / 2;
    wave.userData.phase = i / 4;
    group.add(wave);
    sleepWaves.push(wave);
  }

  return {
    group,
    getOverrideCharacter(gender) {
      const g = gender === 'male' ? 'male' : 'female';
      sleepers.female.root.visible = g === 'female';
      sleepers.male.root.visible = g === 'male';
      return sleepers[g];
    },
    cameraPreset: {
      position: [1.55, 1.48, 1.15],
      target: [-0.05, 0.74, -0.82]
    },
    zoomProfile: {
      minDistance: 0.75,
      maxDistance: 3.45,
      enablePan: false,
      minPolarAngle: 0.42,
      maxPolarAngle: Math.PI * 0.54,
      bounds: {
        minX: -2.18,
        maxX: 2.18,
        minY: 0.44,
        maxY: 2.34,
        minZ: -1.80,
        maxZ: 2.18
      }
    },
    // Huzurlu loş gece yatak odası: sıcak ay başucu lambası + pencereden gümüş ay ışığı!
    lightConfig: {
      ambientScale: 0.24,
      a: { color: '#FFBC6B', intensity: 2.55, distance: 5.5, decay: 1.75, pos: [-1.18, 0.88, -1.48] },
      b: { color: '#7EA2EE', intensity: 1.55, distance: 6.2, decay: 1.65, pos: [-2.05, 1.52, -0.45] }
    },
    update(ch, _delta, t, _audio, opacity) {
      const slowBreath = Math.sin(t * 0.88); // Yavaş, derin NREM uykusu solunum ritmi

      // Yorganın kabartısı yavaş nefesle yükselip alçalır (0 çakışma!)
      bodyMound.scale.set(1.42, 1.0, 0.52 + slowBreath * 0.032);
      bodyMound.position.y = 0.15 + slowBreath * 0.010;

      // Uyuyan karakterin omuzları & başı sakin nefesle minikçe yükselir
      if (ch.parts.sleeperPivot) {
        ch.parts.sleeperPivot.position.y = slowBreath * 0.008;
      }
      if (ch.parts.headPivot) {
        ch.parts.headPivot.rotation.set(-Math.PI / 2 + 0.16 + slowBreath * 0.012, 0, -0.14);
      }

      for (const w of sleepWaves) {
        const cyc = (t * 0.24 + w.userData.phase) % 1;
        w.position.set(0, 0.94 + cyc * 0.72, -1.28);
        w.scale.setScalar(0.65 + cyc * 2.1);
        w.material.opacity = Math.sin(cyc * Math.PI) * 0.44 * opacity;
      }
    }
  };
}
