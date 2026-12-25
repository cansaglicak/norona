/**
 * cameraController.js
 * ------------------------------------------------------------
 * OrbitControls sarmalayıcısı, yumuşak sinematik kamera geçişleri
 * ve sağ bilgi panelini kapatmayacak duyarlı kadraj hizalaması.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const CAMERA_PRESETS = {
  hero: {
    position: [3.82, 0.14, 0.36],
    target: [0.0, -0.06, -0.05]
  },
  threeQuarter: {
    position: [2.85, 0.68, 1.95],
    target: [0.0, -0.02, -0.02]
  },
  lateralRight: {
    position: [3.55, 0.14, 0.2],
    target: [0.0, -0.05, -0.04]
  },
  limbicView: {
    position: [2.65, 0.36, 1.7],
    target: [0.0, -0.02, 0.0]
  },
  exploreDefault: {
    position: [3.55, 0.14, 0.34],
    target: [0.0, -0.05, -0.03]
  }
};

export class CameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.8;
    this.controls.minDistance = 1.85;
    this.controls.maxDistance = 22.0;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.45;

    this._transition = null;
    this._userInteracting = false;
    this._externalControl = false;

    // Kullanıcı fareyle tuttuğu anda otomatik uçuşu bırak ki kontrolle kavga etmesin
    this.controls.addEventListener('start', () => {
      this._transition = null;
      this._userInteracting = true;
    });
    this.controls.addEventListener('end', () => {
      this._userInteracting = false;
    });

    this._applyFramingOffset();
    window.addEventListener('resize', () => this._applyFramingOffset());
  }

  /**
   * Masaüstü ekranlarda sağda bilgi paneli durduğu için 3D beyni
   * görsel olarak sol-merkeze dengeli yerleştirir (eksen merkezini bozmadan!).
   */
  _applyFramingOffset() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w >= 1024) {
      const shiftX = Math.round(w * 0.155);
      this.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else if (w >= 768) {
      const shiftX = Math.round(w * 0.1);
      this.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else {
      // Mobilde alt çekmeceye yer açmak için beyni hafif yukarı kadrajla
      const shiftY = Math.round(h * 0.11);
      this.camera.setViewOffset(w, h, 0, shiftY, w, h);
    }
    this.camera.updateProjectionMatrix();
  }

  setAutoRotate(enabled, speed = 0.45) {
    this.controls.autoRotate = Boolean(enabled);
    this.controls.autoRotateSpeed = speed;
  }

  flyToPreset(presetName, duration = 1.15) {
    const preset = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.hero;
    this.flyTo(preset.position, preset.target, duration);
  }

  flyTo(positionArr, targetArr = [0, 0, 0], duration = 1.1) {
    const endPos = new THREE.Vector3(...positionArr);
    const endTarget = new THREE.Vector3(...targetArr);

    this._transition = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      elapsed: 0,
      duration: Math.max(0.25, duration)
    };
  }

  cancelFlight() {
    this._transition = null;
  }

  /**
   * Yürüyüş sahnesinde karakter göl kenarında ilerlerken kamerayı ve odağı
   * aynı delta kadar pürüzsüzce kaydırır; kullanıcının serbest döndürme ve
   * yakınlaştırma açısını hiç bozmaz.
   */
  followTargetDelta(dx, dy, dz) {
    if (this._externalControl || this._transition) return;
    this.camera.position.x += dx;
    this.camera.position.y += dy;
    this.camera.position.z += dz;
    this.controls.target.x += dx;
    this.controls.target.y += dy;
    this.controls.target.z += dz;
  }

  /**
   * Dalış (DiveTransition) gibi harici sinematik geçişlerde OrbitControls'un
   * damping/autoRotate etkisinin kamerayla çakışmasını tamamen engeller.
   */
  setExternalControl(active) {
    const next = Boolean(active);
    if (this._externalControl === next) return;
    this._externalControl = next;
    if (next) {
      this._transition = null;
      this.controls.enabled = false;
    } else {
      this.controls.enabled = true;
      // Geçiş bitiminde eski damping momentumu kalmaması için tek kare temiz senkron
      const prevDamp = this.controls.enableDamping;
      const prevAuto = this.controls.autoRotate;
      this.controls.enableDamping = false;
      this.controls.autoRotate = false;
      this.controls.update();
      this.controls.enableDamping = prevDamp;
      this.controls.autoRotate = prevAuto;
    }
  }

  update(delta) {
    if (this._externalControl) return;

    if (this._transition) {
      this._transition.elapsed += delta;
      const rawT = Math.min(this._transition.elapsed / this._transition.duration, 1);
      // Cubic ease-in-out — sinematik yumuşak yavaşlama
      const t =
        rawT < 0.5
          ? 4 * rawT * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      this.camera.position.lerpVectors(
        this._transition.startPos,
        this._transition.endPos,
        t
      );
      this.controls.target.lerpVectors(
        this._transition.startTarget,
        this._transition.endTarget,
        t
      );

      if (rawT >= 1) {
        this._transition = null;
      }
    }

    this.controls.update();
  }
}
