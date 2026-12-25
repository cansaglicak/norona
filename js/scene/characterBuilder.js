/**
 * characterBuilder.js
 * ------------------------------------------------------------
 * Geliştirilmiş, daha gerçekçi oranlara ve kıyafet detaylarına
 * sahip 3D Kız ve Erkek ana karakterleri, metro için arka plan
 * yolcuları ve yürüyüş sahnesinde karakteri takip eden sevimli-garip
 * yoldaş köpek modeli üreticisi.
 */

import * as THREE from 'three';
import { createFabricTexture } from './dioramas/dioramaMaterials.js?v=v2';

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

/**
 * Gerçekçi dokuma kıyafetli, pürüzsüz eklemli Kız veya Erkek ana karakteri.
 */
export function buildStylizedCharacter(gender = 'female', customPalette = null) {
  const pal = customPalette || PALETTES[gender] || PALETTES.female;
  const isFemale = gender === 'female';

  const root = new THREE.Group();
  root.name = `character_${gender}`;

  const skinMat = makeMat(pal.skin, 0.52, 0.0, { clearcoat: 0.14, sheen: 0.16 });
  const hairMat = makeMat(pal.hair, 0.54, 0.02, { clearcoat: 0.18, sheen: 0.28 });
  const topTex = createFabricTexture(pal.top, pal.topWeave || 'rgba(0,0,0,0.12)');
  const bottomTex = createFabricTexture(pal.bottom, pal.bottomWeave || 'rgba(0,0,0,0.15)');

  const topMat = makeMat('#FFFFFF', 0.80, 0.0, { map: topTex, clearcoat: 0.02, sheen: 0.42 });
  const innerMat = makeMat(pal.shirtInner || '#F5EFE6', 0.78, 0.0);
  const bottomMat = makeMat('#FFFFFF', 0.82, 0.0, { map: bottomTex, clearcoat: 0.0, sheen: 0.22 });
  const shoeMat = makeMat(pal.shoes, 0.60, 0.02);
  const soleMat = makeMat(pal.sole || '#363230', 0.75, 0.02);
  const eyeMat = makeMat('#1D1715', 0.18, 0.0, { clearcoat: 0.75 });
  const blushMat = makeMat('#E48F8A', 0.68, 0.0, { opacity: 0.36 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.94 });
  const smileMat = makeMat('#A65A51', 0.52, 0.0);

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
    makeMat('#2C2521', 0.45, 0.12)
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
        new THREE.Vector2(0.158, 0.44),
        new THREE.Vector2(0.080, 0.48),
        new THREE.Vector2(0.01, 0.49)
      ]
    : [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.156, 0.02),
        new THREE.Vector2(0.164, 0.18),
        new THREE.Vector2(0.194, 0.38),
        new THREE.Vector2(0.182, 0.47),
        new THREE.Vector2(0.084, 0.51),
        new THREE.Vector2(0.01, 0.52)
      ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 28), topMat);
  torsoMesh.scale.set(1.08, 1.0, 0.76);
  torso.add(torsoMesh);

  // İç tişört yakası + kazak yakası katmanı (gerçekçi kıyafet hissi!)
  const innerCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.078, 0.05, 20),
    innerMat
  );
  innerCollar.position.set(0, isFemale ? 0.485 : 0.515, 0.006);
  torso.add(innerCollar);

  const outerCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.084, 0.021, 12, 26),
    topMat
  );
  outerCollar.rotation.x = Math.PI / 2;
  outerCollar.position.set(0, isFemale ? 0.47 : 0.50, 0.006);
  torso.add(outerCollar);

  // Kazak alt lastik şeridi
  const hem = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.148 : 0.156, 0.016, 10, 28),
    topMat
  );
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(1.08, 0.77, 1.0);
  hem.position.set(0, 0.02, 0);
  torso.add(hem);

  // Boyun & Kafa
  const headPivot = new THREE.Group();
  headPivot.position.set(0, isFemale ? 0.50 : 0.53, 0.01);
  torso.add(headPivot);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.064, 0.11, 20),
    skinMat
  );
  neck.position.set(0, 0.045, 0);
  headPivot.add(neck);

  const headCenter = new THREE.Group();
  headCenter.position.set(0, 0.215, 0.01);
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
      new THREE.SphereGeometry(0.172, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.50),
      hairMat
    );
    hairCap.scale.set(0.99, 1.05, 1.02);
    hairCap.position.set(0, 0.026, -0.028);
    hairCap.rotation.x = -0.36;
    hairGroup.add(hairCap);

    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.162, 22, 18), hairMat);
    backHair.scale.set(0.97, 1.02, 0.85);
    backHair.position.set(0, -0.01, -0.068);
    hairGroup.add(backHair);

    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.03, 0.17, 0.052),
        new THREE.Vector3(side * 0.142, 0.112, 0.042),
        new THREE.Vector3(side * 0.164, -0.03, -0.016),
        new THREE.Vector3(side * 0.138, -0.17, -0.075)
      ]);
      hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.037, 10, false), hairMat));
    });

    const bunTie = new THREE.Mesh(
      new THREE.TorusGeometry(0.041, 0.012, 10, 20),
      makeMat(pal.accent || '#E9B95F', 0.48)
    );
    bunTie.position.set(0, 0.085, -0.192);
    bunTie.rotation.x = 0.55;
    hairGroup.add(bunTie);

    const ponyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.085, -0.192),
      new THREE.Vector3(0, 0.04, -0.268),
      new THREE.Vector3(0, -0.10, -0.285),
      new THREE.Vector3(0, -0.23, -0.235)
    ]);
    hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ponyCurve, 16, 0.055, 12, false), hairMat));

    const ponyTip = new THREE.Mesh(new THREE.SphereGeometry(0.053, 14, 12), hairMat);
    ponyTip.position.set(0, -0.23, -0.235);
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

  // Başın üzerinde süzülen nöral hale
  const neuralHaloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#E9B95F'),
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const neuralHalo = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.007, 10, 48), neuralHaloMat);
  neuralHalo.rotation.x = Math.PI / 2;
  neuralHalo.position.set(0, 0.275, 0);
  headCenter.add(neuralHalo);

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

    // Kol manşeti + ten bilek
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 18), topMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.205, 0);
    elbow.add(cuff);

    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.04, 12), skinMat);
    wrist.position.set(0, -0.22, 0);
    elbow.add(wrist);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), skinMat);
    hand.scale.set(0.86, 1.08, 0.68);
    hand.position.set(0, -0.255, 0.008);
    elbow.add(hand);

    return { shoulder, elbow, hand };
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

  // --- AKSESUARLAR (Kulaklık, Kalem, Canlı Reels Telefonu) ---
  const headphones = new THREE.Group();
  const hpBandMat = makeMat('#242222', 0.30, 0.45, { clearcoat: 0.5 });
  const hpPadMat = makeMat('#E9B95F', 0.48, 0.15);

  const bandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.172, 0.01, 0),
    new THREE.Vector3(-0.152, 0.16, 0),
    new THREE.Vector3(0, 0.212, 0),
    new THREE.Vector3(0.152, 0.16, 0),
    new THREE.Vector3(0.172, 0.01, 0)
  ]);
  headphones.add(new THREE.Mesh(new THREE.TubeGeometry(bandCurve, 24, 0.016, 10, false), hpBandMat));
  [-1, 1].forEach((side) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.036, 20), hpBandMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.178, -0.005, 0);
    headphones.add(cup);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.011, 10, 20), hpPadMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.164, -0.005, 0);
    headphones.add(ring);
  });
  headphones.visible = false;
  headCenter.add(headphones);

  const pencil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.16, 10),
    makeMat('#E5B25D', 0.45)
  );
  pencil.position.set(0, -0.25, 0.06);
  pencil.rotation.x = Math.PI / 2.4;
  pencil.visible = false;
  rightArm.elbow.add(pencil);

  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.02, -0.24, 0.075);
  phoneGroup.rotation.set(-0.52, 0.26, -0.14);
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

  leftArm.elbow.add(phoneGroup);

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
      headphones,
      pencil,
      phoneGroup,
      screenCanvas,
      screenTex,
      screenLight
    }
  };
}

/**
 * Metro vagonu için sade, sakin arka plan yolcusu (ana karakteri gölgelemez!).
 */
export function buildBackgroundPassenger({ gender = 'male', coatHex = '#5B5F68', pantsHex = '#2D3036', hairHex = '#3D2E27' } = {}) {
  const ch = buildStylizedCharacter(gender, {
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
  });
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
