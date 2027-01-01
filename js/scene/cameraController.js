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
    this.controls.screenSpacePanning = true;
    this.controls.panSpeed = 0.72;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.8;
    this.controls.minDistance = 1.85;
    this.controls.maxDistance = 22.0;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.45;

    this._transition = null;
    this._userInteracting = false;
    this._externalControl = false;
    this._mobileDrawerCollapsed = false;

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

  setMobileDrawerCollapsed(collapsed) {
    const next = Boolean(collapsed);
    if (this._mobileDrawerCollapsed === next) return;
    this._mobileDrawerCollapsed = next;
    this._applyFramingOffset();
  }

  /**
   * Masaüstü ekranlarda sağda bilgi paneli durduğu için 3D beyni
   * görsel olarak sol-merkeze dengeli yerleştirir; dikey telefon
   * ekranlarında ise görüş açısını (FOV) otomatik genişletip beyni
   * alt çekmecenin üstündeki görünür alana sığdırır.
   */
  _applyFramingOffset() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / Math.max(1, h);

    if (w >= 1024) {
      this.camera.fov = 38;
      const shiftX = Math.round(w * 0.155);
      this.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else if (w >= 768) {
      this.camera.fov = 40;
      const shiftX = Math.round(w * 0.1);
      this.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else {
      // Dikey telefon ekranlarında beynin sağdan/soldan kesilmemesi için
      // dar en-boy oranında FOV'u akıllıca genişlet (38° -> en fazla 56°)
      const portraitBoost = THREE.MathUtils.clamp((0.85 - aspect) * 42, 0, 18);
      this.camera.fov = 38 + portraitBoost;
      // Alt çekmece açıkken beyni üst %55'lik alana ortala, kapalıyken tam ekrana al
      const shiftY = this._mobileDrawerCollapsed ? Math.round(h * 0.02) : Math.round(h * 0.15);
      this.camera.setViewOffset(w, h, 0, shiftY, w, h);
    }
    this.camera.updateProjectionMatrix();
  }

  setAutoRotate(enabled, speed = 0.45) {
    this.controls.autoRotate = Boolean(enabled);
    this.controls.autoRotateSpeed = speed;
  }

  /**
   * Sahneye göre yakınlaştırma (min/max mesafe) ve kaydırma (pan) sınırlarını ayarlar.
   * Evde Ders sahnesinde laptop ve kitaplık detaylarına çok yakından bakılabilmesini sağlar.
   */
  setZoomProfile({
    minDistance = 1.85,
    maxDistance = 22.0,
    enablePan = false,
    zoomSpeed = 0.8
  } = {}) {
    this.controls.minDistance = minDistance;
    this.controls.maxDistance = maxDistance;
    this.controls.enablePan = Boolean(enablePan);
    this.controls.zoomSpeed = zoomSpeed;
  }

  flyToPreset(presetName, duration = 1.15) {
    const preset = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.hero;
    this.flyTo(preset.position, preset.target, duration);
  }

  flyTo(positionArr, targetArr = [0, 0, 0], duration = 1.1) {
    const startPos = this.camera.position.clone();
    const endPos = new THREE.Vector3(...positionArr);
    const startTarget = this.controls.target.clone();
    const endTarget = new THREE.Vector3(...targetArr);

    const startOffset = startPos.clone().sub(startTarget);
    const endOffset = endPos.clone().sub(endTarget);

    // Küresel (orbital) koordinatlara çevir: uzak loba giderken beynin içinden
    // düz çizgiyle kesmek yerine etrafından pürüzsüz bir yay çizerek süzülür!
    const startSph = new THREE.Spherical().setFromVector3(startOffset);
    const endSph = new THREE.Spherical().setFromVector3(endOffset);

    // En kısa yatay dönüş açısını seç (-PI .. +PI)
    let deltaTheta = endSph.theta - startSph.theta;
    while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
    while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;

    // Açısal mesafeye göre süreyi otomatik uyarla (uzak loblar ani dönmesin)
    const startDir = startOffset.lengthSq() > 1e-6 ? startOffset.clone().normalize() : new THREE.Vector3(0, 0, 1);
    const endDir = endOffset.lengthSq() > 1e-6 ? endOffset.clone().normalize() : new THREE.Vector3(0, 0, 1);
    const angularDist = startDir.angleTo(endDir); // 0 .. PI
    const angleFactor = angularDist / Math.PI; // 0 .. 1

    const baseDuration = Math.max(0.35, duration);
    const adaptiveDuration = baseDuration + angleFactor * 0.68;
    const isCloseFocus = endSph.radius < 1.5;

    this._transition = {
      startTarget,
      endTarget,
      startRadius: startSph.radius,
      endRadius: endSph.radius,
      startPhi: startSph.phi,
      endPhi: endSph.phi,
      startTheta: startSph.theta,
      deltaTheta,
      arcLift: isCloseFocus ? angleFactor * 0.06 : angleFactor * 0.28, // Yakın odaklanmada duvardan taşmadan düz süzül
      elapsed: 0,
      duration: adaptiveDuration,
      _tmpSph: new THREE.Spherical(),
      _tmpOffset: new THREE.Vector3()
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
      const tr = this._transition;
      tr.elapsed += Math.min(delta, 0.1);
      const rawT = Math.min(tr.elapsed / tr.duration, 1);

      // Quintic smootherstep (başlangıçta ve varışta sıfır ivme sıçraması — ipeksi yumuşaklık)
      const t = rawT * rawT * rawT * (rawT * (rawT * 6 - 15) + 10);

      this.controls.target.lerpVectors(tr.startTarget, tr.endTarget, t);

      const radius =
        THREE.MathUtils.lerp(tr.startRadius, tr.endRadius, t) +
        Math.sin(t * Math.PI) * tr.arcLift;
      const phi = THREE.MathUtils.clamp(
        THREE.MathUtils.lerp(tr.startPhi, tr.endPhi, t),
        0.08,
        Math.PI - 0.08
      );
      const theta = tr.startTheta + tr.deltaTheta * t;

      tr._tmpSph.set(radius, phi, theta);
      tr._tmpOffset.setFromSpherical(tr._tmpSph);
      this.camera.position.copy(this.controls.target).add(tr._tmpOffset);
      this.camera.lookAt(this.controls.target);

      if (rawT >= 1) {
        this._transition = null;
        // Damping birikimi olmadan OrbitControls'a temiz devir
        const prevDamp = this.controls.enableDamping;
        this.controls.enableDamping = false;
        this.controls.update();
        this.controls.enableDamping = prevDamp;
      }
      return;
    }

    this.controls.update();
  }
}
