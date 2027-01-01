/**
 * diveTransition.js
 * ------------------------------------------------------------
 * Intel UHD 630 dahil tüm sistemlerde 60 FPS akıcı, SIFIR takılmalı
 * "Beynin İçine Dalış" ve "Aktiviteye Dönüş" geçişi:
 *  - Geçişin hiçbir karesinde Diorama + 250K üçgenlik Beyin aynı anda
 *    çizilmez (GPU yükünü yarıya indirir!).
 *  - İki aşamalı sahne-duyarlı kamera mimarisi (swapAt = 0.44):
 *      · Dalış (in): Önce diorama içinde kameranın MEVCUT konumundan
 *        (ör. balkon POV) karakterin başına doğal göz-hizasında yaklaşır,
 *        örtü zirvesinde beyin sahnesine geçip hedef beyin açısına süzülür.
 *      · Çıkış (out): Önce beyinden yumuşakça çekilir, örtü zirvesinde
 *        diorama içinde karakter başının yakınındaki GÜVENLİ oda/balkon
 *        noktasından hedef POV açısına doğrudan yerleşir (asla uzaktan
 *        veya duvar/gökyüzü dışından uçarak gelmez!).
 */

import * as THREE from 'three';

function smootherstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

function easeOutCubic(t) {
  const c = 1 - Math.max(0, Math.min(1, t));
  return 1 - c * c * c;
}

export class DiveTransition {
  constructor({ scene, brainModel, activityDiorama, neuralPulse, cameraController }) {
    this.scene = scene;
    this.brain = brainModel;
    this.diorama = activityDiorama;
    this.neuralPulse = neuralPulse;
    this.camera = cameraController;

    this.viewState = 'brain'; // 'brain' | 'activity' | 'diving_in' | 'emerging_out'
    this._anim = null;
    this._sceneVeil = null;
    this._headPos = new THREE.Vector3();
    this._zeroVec = new THREE.Vector3(0, 0, 0);
    this._tmpPos = new THREE.Vector3();
    this._tmpTarget = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();

    this._veilEl = document.getElementById('dive-transition-veil');
  }

  _setVeil(opacity, accentHex = null) {
    if (!this._veilEl) return;
    if (accentHex) {
      this._veilEl.style.setProperty('--veil-accent', accentHex);
    }
    this._veilEl.style.opacity = opacity > 0.005 ? opacity.toFixed(3) : '0';
  }

  /**
   * Kamera noktasını aktif oda/balkon sınırları içine (duvar/tavan içinden geçmeden) sıkıştırır.
   */
  _clampToRoomBounds(vec) {
    const b = this.camera?._roomBounds;
    if (!b) return vec;
    const pad = 0.04;
    if (Number.isFinite(b.minX) && Number.isFinite(b.maxX) && b.maxX - b.minX > pad * 2) {
      vec.x = THREE.MathUtils.clamp(vec.x, b.minX + pad, b.maxX - pad);
    }
    if (Number.isFinite(b.minY) && Number.isFinite(b.maxY) && b.maxY - b.minY > pad * 2) {
      vec.y = THREE.MathUtils.clamp(vec.y, b.minY + pad, b.maxY - pad);
    }
    if (Number.isFinite(b.minZ) && Number.isFinite(b.maxZ) && b.maxZ - b.minZ > pad * 2) {
      vec.z = THREE.MathUtils.clamp(vec.z, b.minZ + pad, b.maxZ - pad);
    }
    return vec;
  }

  isTransitioning() {
    return this._anim !== null;
  }

  showBrainImmediate() {
    this._anim = null;
    this._sceneVeil = null;
    this.viewState = 'brain';
    this.camera.setExternalControl(false);
    this._setVeil(0);
    this.diorama.setVisible(false);
    this.brain.setDiveTransform(1.0, 1.0, this._zeroVec, 0);
    this.neuralPulse.setVisible(true);
  }

  showActivityImmediate(animateCamera = true) {
    this._anim = null;
    this.viewState = 'activity';
    this.camera.setExternalControl(false);
    this.brain.setDiveTransform(0.0, 0.72, this._zeroVec, 0);
    this.neuralPulse.setVisible(false);
    this.diorama.setVisible(true);

    if (animateCamera) {
      // Farklı sahneler arası geçişte hafif optik geçiş örtüsü + güvenli oda içi süzülüş!
      this._sceneVeil = { elapsed: 0, duration: 0.28 };
      this._setVeil(0.50);
      const preset = this.diorama.getCameraPreset();
      this.camera.glideIntoScene(preset.position, preset.target, 0.74);
    } else {
      this._sceneVeil = null;
      this._setVeil(0);
    }
  }

  /**
   * Karakterin başından beynin içine sahne-duyarlı, doğal göz-hizalı sinematik dalış!
   * Balkon gibi uzak-ufuklu POV'larda bile kamerayı gökyüzüne fırlatmaz;
   * mevcut POV'dan yumuşakça başa yönelip yaklaşır ve beyin açısına süzülür.
   */
  diveIntoBrain(brainCameraTarget, accentHex = '#FFE2B2', onComplete = null) {
    this._sceneVeil = null;
    if (this.viewState === 'brain' && !this._anim) {
      if (brainCameraTarget) {
        this.camera.flyTo(brainCameraTarget.position, brainCameraTarget.target, 0.95);
      }
      onComplete?.();
      return;
    }

    this.viewState = 'diving_in';
    const headWorld = this.diorama.getHeadWorldPosition(this._headPos).clone();
    const startPos = this.camera.camera.position.clone();
    const startTarget = this.camera.controls.target.clone();

    // Aşama 1 hedefi: mevcut kamera konumundan karakterin başına doğru güvenli yaklaşım (baş/duvar içi geçme %0!)
    const toCam = startPos.clone().sub(headWorld);
    const curHeadDist = toCam.length();
    const approachPos = startPos.clone();
    if (curHeadDist > 0.56) {
      toCam.normalize();
      const targetHeadDist = Math.max(0.46, Math.min(curHeadDist * 0.56, 0.72));
      approachPos.copy(headWorld).addScaledVector(toCam, targetHeadDist);
    } else if (curHeadDist > 1e-4) {
      // Zaten başın çok yakınındaysak (ör. balkon POV) yalnızca 16cm yumuşakça odaklan, kafanın içine girme!
      toCam.normalize();
      approachPos.copy(headWorld).addScaledVector(toCam, Math.max(0.42, curHeadDist - 0.14));
    }
    this._clampToRoomBounds(approachPos);

    // Aşama 2 (beyin içi): temiz yakın varış noktasından hedef beyin açısına kadifemsi açılış
    const endPos = new THREE.Vector3(...(brainCameraTarget?.position || [3.35, 0.16, 0.38]));
    const endTarget = new THREE.Vector3(...(brainCameraTarget?.target || [0, -0.04, 0]));
    const brainOffset = endPos.clone().sub(endTarget);
    const brainArriveOffset = brainOffset.clone().multiplyScalar(0.80);
    brainArriveOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.14);
    const brainStartPos = endTarget.clone().add(brainArriveOffset);

    this.camera.setExternalControl(true);
    this._setVeil(0, accentHex);

    this._anim = {
      type: 'in',
      elapsed: 0,
      duration: 0.98,
      swapAt: 0.44,
      swapped: false,
      startPos,
      startTarget,
      approachPos,
      headWorld,
      brainStartPos,
      endPos,
      endTarget,
      onComplete
    };
  }

  /**
   * Beynin içinden aktivite sahnesine (balkon POV dahil) TAM doğru göz-hizası
   * ve güvenli yakın çıkış noktasından pürüzsüz dönüş!
   */
  emergeToActivity(onComplete = null) {
    this._sceneVeil = null;
    if (this.viewState === 'activity' && !this._anim) {
      const preset = this.diorama.getCameraPreset();
      this.camera.glideIntoScene(preset.position, preset.target, 0.74);
      onComplete?.();
      return;
    }

    this.viewState = 'emerging_out';
    const headWorld = this.diorama.getHeadWorldPosition(this._headPos).clone();
    const preset = this.diorama.getCameraPreset();

    const startPos = this.camera.camera.position.clone();
    const startTarget = this.camera.controls.target.clone();
    const endPos = new THREE.Vector3(...preset.position);
    const endTarget = new THREE.Vector3(...preset.target);

    // Aşama 1 (beyinden çıkış): beyin merkezine hafif yumuşak yaklaşım
    const brainExitOffset = startPos.clone().sub(startTarget).multiplyScalar(0.84);
    brainExitOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.10);
    const brainExitPos = startTarget.clone().add(brainExitOffset);

    // Aşama 2 (diorama çıkışı): hedef POV'un hemen yanından başlar -> asla 7m uzaktan/gökyüzünden gelmez!
    const viewDist = endPos.distanceTo(endTarget);
    const isLongHorizonPOV = viewDist > 4.2 || Boolean(this.camera._targetBounds);
    const emergeStartPos = endPos.clone();
    const emergeStartTarget = endTarget.clone();

    if (isLongHorizonPOV) {
      // Balkon gibi göz-hizalı uzun ufuklu POV: karakter başından yalnızca 22cm önden çekilip TAM balkon POV'a oturur!
      const toHead = headWorld.clone().sub(endPos);
      const dHead = toHead.length();
      if (dHead > 0.44) {
        toHead.normalize();
        const pull = Math.min(0.22, dHead - 0.42);
        emergeStartPos.addScaledVector(toHead, pull);
      }
      this._clampToRoomBounds(emergeStartPos);
      // Başlangıçta hafifçe karakter başı yönünden şehir ufkuna doğru yumuşakça açılır
      emergeStartTarget.lerp(headWorld, 0.22);
    } else {
      // Oda / açık alan sahneleri: hedef kameranın karakter başına bakan güvenli yakın noktasından süzülür!
      const fromHead = endPos.clone().sub(headWorld);
      const dHead = fromHead.length();
      if (dHead > 0.65) {
        fromHead.normalize();
        const nearHeadPos = headWorld.clone().addScaledVector(fromHead, Math.max(0.56, dHead * 0.66));
        emergeStartPos.lerpVectors(endPos, nearHeadPos, 0.55);
      }
      // Hafif sinematik açı farkı (duvar içi geçmeden)
      const rel = emergeStartPos.clone().sub(endTarget);
      rel.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.06);
      emergeStartPos.copy(endTarget).add(rel);
      this._clampToRoomBounds(emergeStartPos);
      emergeStartTarget.lerp(headWorld, 0.34);
    }

    this.camera.setExternalControl(true);
    this._setVeil(0);

    this._anim = {
      type: 'out',
      elapsed: 0,
      duration: 0.90,
      swapAt: 0.42,
      swapped: false,
      startPos,
      startTarget,
      brainExitPos,
      emergeStartPos,
      emergeStartTarget,
      emergeDeltaPos: emergeStartPos.clone().sub(endPos),
      emergeDeltaTarget: emergeStartTarget.clone().sub(endTarget),
      endPos,
      endTarget,
      headWorld,
      onComplete
    };
  }

  update(delta) {
    // Bölümler arası yumuşak optik geçiş örtüsü
    if (this._sceneVeil) {
      this._sceneVeil.elapsed += Math.min(delta, 0.05);
      const u = Math.min(1, this._sceneVeil.elapsed / this._sceneVeil.duration);
      const op = (1 - smootherstep(u)) * 0.50;
      this._setVeil(op);
      if (u >= 1) {
        this._sceneVeil = null;
        this._setVeil(0);
      }
    }

    if (!this._anim) return;

    const a = this._anim;
    a.elapsed += Math.min(delta, 0.08);
    const raw = Math.min(1, a.elapsed / a.duration);
    const swapAt = a.swapAt;

    // 1. Yumuşak ve berrak GPU radyal ışık örtüsü (zirve = swapAt -> 0.74'te tamamen şeffaf!)
    let veilOpacity = 0;
    if (raw < swapAt) {
      veilOpacity = smootherstep(THREE.MathUtils.clamp((raw - 0.14) / (swapAt - 0.14), 0, 1)) * 0.82;
    } else {
      veilOpacity = (1 - smootherstep(THREE.MathUtils.clamp((raw - swapAt) / (0.74 - swapAt), 0, 1))) * 0.82;
    }
    this._setVeil(veilOpacity);

    if (a.type === 'in') {
      if (raw < swapAt) {
        // AŞAMA 1 (Diorama görünür): Mevcut POV'dan karakter başına doğal yaklaşım
        const u1 = smootherstep(raw / swapAt);
        this._tmpPos.lerpVectors(a.startPos, a.approachPos, u1);
        this._tmpTarget.lerpVectors(a.startTarget, a.headWorld, easeOutCubic(raw / swapAt));
        this.camera.camera.position.copy(this._tmpPos);
        this.camera.controls.target.copy(this._tmpTarget);
        this.camera.camera.lookAt(this._tmpTarget);
      } else {
        if (!a.swapped) {
          a.swapped = true;
          this.diorama.setVisible(false);
          this.neuralPulse.setVisible(true);
        }
        // AŞAMA 2 (Beyin görünür): Yakın varış noktasından hedef beyin kadrajına kadifemsi açılış
        const u2 = smootherstep(THREE.MathUtils.clamp((raw - swapAt) / (1 - swapAt), 0, 1));
        this._tmpPos.lerpVectors(a.brainStartPos, a.endPos, u2);
        this.camera.camera.position.copy(this._tmpPos);
        this.camera.controls.target.copy(a.endTarget);
        this.camera.camera.lookAt(a.endTarget);

        const scale = 0.78 + u2 * 0.22;
        const rotSweep = (1 - u2) * -0.14;
        this.brain.setDiveTransform(1.0, scale, this._zeroVec, rotSweep);
      }

      if (raw >= 1) {
        this.viewState = 'brain';
        this._setVeil(0);
        this.diorama.setVisible(false);
        this.brain.setDiveTransform(1.0, 1.0, this._zeroVec, 0);
        this.neuralPulse.setVisible(true);
        this.camera.camera.position.copy(a.endPos);
        this.camera.controls.target.copy(a.endTarget);
        this.camera.camera.lookAt(a.endTarget);
        const done = a.onComplete;
        this._anim = null;
        this.camera.setExternalControl(false);
        done?.();
      }
    } else {
      if (raw < swapAt) {
        // AŞAMA 1 (Beyin görünür): Beyin merkezine yumuşak odaklanıp örtüye geçiş
        const u1 = smootherstep(raw / swapAt);
        this._tmpPos.lerpVectors(a.startPos, a.brainExitPos, u1);
        this.camera.camera.position.copy(this._tmpPos);
        this.camera.controls.target.copy(a.startTarget);
        this.camera.camera.lookAt(a.startTarget);
        this.brain.setDiveTransform(1.0, 1.0 - u1 * 0.20, this._zeroVec, u1 * 0.10);
      } else {
        if (!a.swapped) {
          a.swapped = true;
          this.brain.setDiveTransform(0.0, 0.72, this._zeroVec, 0);
          this.neuralPulse.setVisible(false);
          this.diorama.setVisible(true);
        }

        // Hareketli sahnelerde (Aerobik Spor, Doğa Yürüyüşü) canlı preset konumunu anlık takip et!
        const livePreset = this.diorama.getCameraPreset();
        if (livePreset) {
          a.endPos.set(...livePreset.position);
          a.endTarget.set(...livePreset.target);
        }

        // AŞAMA 2 (Diorama görünür): Yakın ve güvenli başlangıç noktasından TAM hedef POV'a yumuşak varış
        const u2 = smootherstep(THREE.MathUtils.clamp((raw - swapAt) / (1 - swapAt), 0, 1));
        const rem = 1 - u2;
        this._tmpPos.copy(a.endPos).addScaledVector(a.emergeDeltaPos, rem);
        this._clampToRoomBounds(this._tmpPos);
        this._tmpTarget.copy(a.endTarget).addScaledVector(a.emergeDeltaTarget, rem);

        this.camera.camera.position.copy(this._tmpPos);
        this.camera.controls.target.copy(this._tmpTarget);
        this.camera.camera.lookAt(this._tmpTarget);
      }

      if (raw >= 1) {
        this.viewState = 'activity';
        this._setVeil(0);
        this.brain.setDiveTransform(0, 0.72, this._zeroVec, 0);
        this.diorama.setVisible(true);
        const livePreset = this.diorama.getCameraPreset();
        if (livePreset) {
          this.camera.camera.position.set(...livePreset.position);
          this.camera.controls.target.set(...livePreset.target);
          this.camera.camera.lookAt(this.camera.controls.target);
        }
        const done = a.onComplete;
        this._anim = null;
        this.camera.setExternalControl(false);
        done?.();
      }
    }
  }
}
