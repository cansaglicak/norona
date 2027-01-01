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
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE
    };

    this._transition = null;
    this._userInteracting = false;
    this._externalControl = false;
    this._roomBounds = null;
    this._targetBounds = null;
    this._baseFov = 38;
    this._targetFov = 38;
    this._customFov = null;
    this._mobileDrawerCollapsed = false;
    this._currentShiftY = 0;
    this._targetShiftY = 0;
    this._hasAppliedFraming = false;

    // Balkon gibi doğal göz-hizası serbest etrafa bakış (First-Person Head-Look) durumu
    this._fp = {
      active: false,
      dragging: false,
      pointerId: null,
      lastX: 0,
      lastY: 0,
      anchor: new THREE.Vector3(),
      centerYaw: Math.PI / 2,
      yawOffset: 0,
      yawTarget: 0,
      pitch: -0.08,
      pitchTarget: -0.08,
      yawLimit: 1.33,
      pitchMin: -0.52,
      pitchMax: 0.46,
      minFov: 36,
      maxFov: 58,
      _dir: new THREE.Vector3(),
      _lookTarget: new THREE.Vector3()
    };

    // Kullanıcı fareyle tuttuğu anda otomatik uçuşu bırak ki kontrolle kavga etmesin
    this.controls.addEventListener('start', () => {
      this._transition = null;
      this._userInteracting = true;
    });
    this.controls.addEventListener('end', () => {
      this._userInteracting = false;
    });

    this._bindFirstPersonListeners();
    this._applyFramingOffset();
    this._onViewportChange = () => this._applyFramingOffset();
    window.addEventListener('resize', this._onViewportChange);
    window.addEventListener('orientationchange', () => {
      this._applyFramingOffset();
      window.setTimeout(() => this._applyFramingOffset(), 140);
    });
    window.visualViewport?.addEventListener('resize', this._onViewportChange);
  }

  _getViewportSize() {
    const w = Math.max(1, Math.round(this.domElement?.clientWidth || window.innerWidth || 360));
    const h = Math.max(1, Math.round(this.domElement?.clientHeight || window.innerHeight || 640));
    return { w, h };
  }

  _bindFirstPersonListeners() {
    const el = this.domElement;
    if (!el) return;

    const activePointers = new Map();
    let lastPinchDist = 0;

    const onPointerDown = (e) => {
      if (!this._fp.active || this._externalControl) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this._fp.dragging = false;
        return;
      }
      this._fp.dragging = true;
      this._fp.pointerId = e.pointerId;
      this._fp.lastX = e.clientX;
      this._fp.lastY = e.clientY;
      this._userInteracting = true;
      this._transition = null;
      try { el.setPointerCapture?.(e.pointerId); } catch (_) {}
    };

    const onPointerMove = (e) => {
      if (!this._fp.active || this._externalControl) return;
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      // Dokunmatik ekranlarda balkonda 2 parmakla yumuşak FOV yakınlaştırma!
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          const deltaDist = dist - lastPinchDist;
          const nextFov = THREE.MathUtils.clamp(
            this._targetFov - deltaDist * 0.06,
            this._fp.minFov,
            this._fp.maxFov
          );
          this._customFov = nextFov;
          this._targetFov = nextFov;
        }
        lastPinchDist = dist;
        return;
      }

      if (!this._fp.dragging) return;
      if (this._fp.pointerId !== null && e.pointerId !== this._fp.pointerId) return;
      const dx = e.clientX - this._fp.lastX;
      const dy = e.clientY - this._fp.lastY;
      this._fp.lastX = e.clientX;
      this._fp.lastY = e.clientY;

      const sens = e.pointerType === 'touch' ? 0.0044 : 0.0034;
      // Doğal kafa + üst gövde sınırları içinde yumuşak etrafa bakış (360° duvar içi dönme yok!)
      this._fp.yawTarget = THREE.MathUtils.clamp(
        this._fp.yawTarget + dx * sens,
        -this._fp.yawLimit,
        this._fp.yawLimit
      );
      this._fp.pitchTarget = THREE.MathUtils.clamp(
        this._fp.pitchTarget + dy * sens,
        this._fp.pitchMin,
        this._fp.pitchMax
      );
    };

    const onPointerUp = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      if (!this._fp.dragging) return;
      if (this._fp.pointerId !== null && e.pointerId !== undefined && e.pointerId !== this._fp.pointerId) return;
      this._fp.dragging = false;
      this._fp.pointerId = null;
      this._userInteracting = false;
      try { el.releasePointerCapture?.(e.pointerId); } catch (_) {}
    };

    const onWheel = (e) => {
      if (!this._fp.active || this._externalControl) return;
      e.preventDefault();
      const nextFov = THREE.MathUtils.clamp(
        this._targetFov + Math.sign(e.deltaY) * 2.2,
        this._fp.minFov,
        this._fp.maxFov
      );
      this._customFov = nextFov;
      this._targetFov = nextFov;
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });
  }

  /**
   * Doğal baş/bakış açısı sınırlarıyla yerinde özgürce etrafa bakış modunu (örn. balkon POV) etkinleştirir.
   * Kamera asla kilitlenmez ve zaman aşımıyla geri dönmez; kullanıcı istediği kadar çevreyi inceleyebilir!
   */
  enableFirstPersonLook(
    anchorVec,
    {
      centerYaw = Math.PI / 2,
      yawLimit = 1.33,
      pitchMin = -0.52,
      pitchMax = 0.46,
      minFov = 36,
      maxFov = 58,
      defaultFov = 50,
      preserveCurrentView = true
    } = {}
  ) {
    const fp = this._fp;
    fp.anchor.copy(anchorVec);
    fp.centerYaw = centerYaw;
    fp.yawLimit = yawLimit;
    fp.pitchMin = pitchMin;
    fp.pitchMax = pitchMax;
    fp.minFov = minFov;
    fp.maxFov = maxFov;

    if (preserveCurrentView) {
      fp._dir.subVectors(this.controls.target, this.camera.position);
      if (fp._dir.lengthSq() > 1e-5) {
        fp._dir.normalize();
        const curYaw = Math.atan2(-fp._dir.x, -fp._dir.z);
        let relYaw = curYaw - centerYaw;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        const curPitch = Math.asin(THREE.MathUtils.clamp(fp._dir.y, -0.95, 0.95));
        fp.yawOffset = THREE.MathUtils.clamp(relYaw, -yawLimit, yawLimit);
        fp.yawTarget = fp.yawOffset;
        fp.pitch = THREE.MathUtils.clamp(curPitch, pitchMin, pitchMax);
        fp.pitchTarget = fp.pitch;
      } else {
        fp.yawOffset = 0;
        fp.yawTarget = 0;
        fp.pitch = -0.08;
        fp.pitchTarget = -0.08;
      }
    } else {
      fp.yawOffset = 0;
      fp.yawTarget = 0;
      fp.pitch = -0.08;
      fp.pitchTarget = -0.08;
    }

    fp.active = true;
    fp.dragging = false;
    this._transition = null;
    this.controls.enabled = false;
    this._customFov = defaultFov;
    this._targetFov = Math.max(this._baseFov, defaultFov);
    this._applyFirstPersonCamera();
  }

  disableFirstPersonLook() {
    if (!this._fp.active) return;
    this._fp.active = false;
    this._fp.dragging = false;
    this._fp.pointerId = null;
    this._userInteracting = false;
    if (!this._externalControl) {
      this.controls.enabled = true;
      const prevDamp = this.controls.enableDamping;
      const prevAuto = this.controls.autoRotate;
      this.controls.enableDamping = false;
      this.controls.autoRotate = false;
      this.controls.update();
      this.controls.enableDamping = prevDamp;
      this.controls.autoRotate = prevAuto;
    }
  }

  isFirstPersonLookActive() {
    return this._fp.active;
  }

  getFirstPersonLookAngles() {
    return {
      active: this._fp.active,
      yawOffset: this._fp.yawOffset,
      pitch: this._fp.pitch
    };
  }

  _applyFirstPersonCamera() {
    const fp = this._fp;
    const absYaw = fp.centerYaw + fp.yawOffset;
    const cosP = Math.cos(fp.pitch);
    fp._dir.set(
      -Math.sin(absYaw) * cosP,
      Math.sin(fp.pitch),
      -Math.cos(absYaw) * cosP
    );
    this.camera.position.copy(fp.anchor);
    fp._lookTarget.copy(fp.anchor).addScaledVector(fp._dir, 6.0);
    this.controls.target.copy(fp._lookTarget);
    this.camera.lookAt(fp._lookTarget);
  }

  setMobileDrawerCollapsed(collapsed) {
    const next = Boolean(collapsed);
    if (this._mobileDrawerCollapsed === next) return;
    this._mobileDrawerCollapsed = next;
    this._applyFramingOffset(true);
  }

  /**
   * Masaüstü ekranlarda sağda bilgi paneli durduğu için 3D beyni
   * görsel olarak sol-merkeze dengeli yerleştirir; dikey telefon
   * ekranlarında ise görüş açısını (FOV) otomatik genişletip beyni
   * alt çekmecenin üstündeki görünür alana sığdırır.
   */
  _applyFramingOffset(animateShift = false) {
    const { w, h } = this._getViewportSize();
    const aspect = w / Math.max(1, h);
    const isShortMobileLandscape = w < 768 && h <= 500 && w > h;

    if (w >= 1024) {
      this._baseFov = 38;
      this._currentShiftY = 0;
      this._targetShiftY = 0;
      const shiftX = Math.round(w * 0.155);
      this.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else if (w >= 768) {
      this._baseFov = aspect < 1.1 ? 43 : 40;
      this._currentShiftY = 0;
      this._targetShiftY = 0;
      const shiftX = Math.round(w * 0.145);
      this.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else if (isShortMobileLandscape) {
      // Yatay telefon görünümünde panel sağ yana yaslanır; 3B sahneyi sol alana ortala
      this._baseFov = 41;
      this._currentShiftY = 0;
      this._targetShiftY = 0;
      const shiftX = Math.round(w * 0.165);
      this.camera.setViewOffset(w, h, shiftX, 0, w, h);
    } else {
      // Dikey telefon ekranlarında beynin ve 3B sahnelerin sağdan/soldan kesilmemesi için
      // dar en-boy oranında FOV'u akıllıca genişlet (38° -> en fazla 56°)
      const portraitBoost = THREE.MathUtils.clamp((0.85 - aspect) * 42, 0, 18);
      this._baseFov = 38 + portraitBoost;
      // Alt çekmece açıkken sahneyi üst görünür alana, aşağı indirildiğinde merkeze hizala
      this._targetShiftY = this._mobileDrawerCollapsed ? Math.round(h * -0.02) : Math.round(h * 0.14);
      if (!animateShift || !this._hasAppliedFraming) {
        this._currentShiftY = this._targetShiftY;
      }
      this.camera.setViewOffset(w, h, 0, Math.round(this._currentShiftY), w, h);
    }
    this._targetFov = this._customFov != null ? Math.max(this._baseFov, this._customFov) : this._baseFov;
    if (!this._hasAppliedFraming) {
      this.camera.fov = this._targetFov;
    }
    this._hasAppliedFraming = true;
    this.camera.updateProjectionMatrix();
  }

  setAutoRotate(enabled, speed = 0.45) {
    this.controls.autoRotate = Boolean(enabled);
    this.controls.autoRotateSpeed = speed;
  }

  /**
   * Sahneye göre yakınlaştırma (min/max mesafe), açı, kaydırma (pan) ve
   * kapalı oda sınırlarını (bounds) ayarlar.
   * Ev / oda içi sahnelerde kullanıcının zoom out ile duvarların dışına çıkmasını engeller!
   */
  setZoomProfile({
    minDistance = 1.85,
    maxDistance = 22.0,
    enablePan = false,
    zoomSpeed = 0.8,
    minPolarAngle = 0.08,
    maxPolarAngle = Math.PI - 0.08,
    bounds = null,
    targetBounds = null,
    fov = null,
    allowFirstPersonLook = false
  } = {}) {
    if (!allowFirstPersonLook && this._fp.active) {
      this.disableFirstPersonLook();
    }
    this.controls.minDistance = minDistance;
    this.controls.maxDistance = maxDistance;
    this.controls.enablePan = Boolean(enablePan);
    this.controls.zoomSpeed = zoomSpeed;
    this.controls.minPolarAngle = minPolarAngle;
    this.controls.maxPolarAngle = maxPolarAngle;
    this._roomBounds = bounds || null;
    this._targetBounds = targetBounds || null;
    this._customFov = typeof fov === 'number' ? THREE.MathUtils.clamp(fov, 32, 62) : null;
    this._targetFov = this._customFov != null ? Math.max(this._baseFov, this._customFov) : this._baseFov;
  }

  _enforceRoomBounds() {
    const b = this._roomBounds;
    if (!b) return;

    const tb = this._targetBounds || b;
    const p = this.camera.position;
    const t = this.controls.target;

    const tMinX = tb.minX ?? -Infinity;
    const tMaxX = tb.maxX ?? Infinity;
    const tMinY = tb.minY ?? -Infinity;
    const tMaxY = tb.maxY ?? Infinity;
    const tMinZ = tb.minZ ?? -Infinity;
    const tMaxZ = tb.maxZ ?? Infinity;

    const padX = Number.isFinite(tMinX) && Number.isFinite(tMaxX) ? Math.min(0.14, (tMaxX - tMinX) * 0.12) : 0;
    const padY = Number.isFinite(tMinY) && Number.isFinite(tMaxY) ? Math.min(0.12, (tMaxY - tMinY) * 0.12) : 0;
    const padZ = Number.isFinite(tMinZ) && Number.isFinite(tMaxZ) ? Math.min(0.14, (tMaxZ - tMinZ) * 0.12) : 0;

    t.x = THREE.MathUtils.clamp(t.x, tMinX + padX, tMaxX - padX);
    t.y = THREE.MathUtils.clamp(t.y, tMinY + padY, tMaxY - padY);
    t.z = THREE.MathUtils.clamp(t.z, tMinZ + padZ, tMaxZ - padZ);

    const minX = b.minX ?? -Infinity;
    const maxX = b.maxX ?? Infinity;
    const minY = b.minY ?? -Infinity;
    const maxY = b.maxY ?? Infinity;
    const minZ = b.minZ ?? -Infinity;
    const maxZ = b.maxZ ?? Infinity;

    // Ayrı targetBounds tanımlıysa kamera pozisyonunu oda/balkon sınırında tutarken uzak şehir ufkuna bakışa izin ver!
    if (!this._targetBounds) {
      const dx = p.x - t.x;
      const dy = p.y - t.y;
      const dz = p.z - t.z;
      let s = 1.0;

      if (dx > 1e-6 && p.x > maxX) s = Math.min(s, (maxX - t.x) / dx);
      if (dx < -1e-6 && p.x < minX) s = Math.min(s, (minX - t.x) / dx);
      if (dy > 1e-6 && p.y > maxY) s = Math.min(s, (maxY - t.y) / dy);
      if (dy < -1e-6 && p.y < minY) s = Math.min(s, (minY - t.y) / dy);
      if (dz > 1e-6 && p.z > maxZ) s = Math.min(s, (maxZ - t.z) / dz);
      if (dz < -1e-6 && p.z < minZ) s = Math.min(s, (minZ - t.z) / dz);

      if (s < 1.0) {
        const safeS = Math.max(0.05, s);
        p.set(t.x + dx * safeS, t.y + dy * safeS, t.z + dz * safeS);
      }
    }

    p.x = THREE.MathUtils.clamp(p.x, minX, maxX);
    p.y = THREE.MathUtils.clamp(p.y, minY, maxY);
    p.z = THREE.MathUtils.clamp(p.z, minZ, maxZ);
  }

  flyToPreset(presetName, duration = 1.15) {
    const preset = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.hero;
    this.flyTo(preset.position, preset.target, duration);
  }

  flyTo(positionArr, targetArr = [0, 0, 0], duration = 1.1) {
    if (this._fp.active) {
      const targetPos = new THREE.Vector3(...positionArr);
      if (targetPos.distanceTo(this._fp.anchor) < 0.45) {
        // Balkon serbest bakışındayken "Sıfırla" basıldığında kamerayı kilitlemeden yumuşakça ufka ortala!
        const dir = new THREE.Vector3(...targetArr).sub(this._fp.anchor);
        if (dir.lengthSq() > 1e-5) {
          dir.normalize();
          const curYaw = Math.atan2(-dir.x, -dir.z);
          let relYaw = curYaw - this._fp.centerYaw;
          while (relYaw > Math.PI) relYaw -= Math.PI * 2;
          while (relYaw < -Math.PI) relYaw += Math.PI * 2;
          this._fp.yawTarget = THREE.MathUtils.clamp(relYaw, -this._fp.yawLimit, this._fp.yawLimit);
          this._fp.pitchTarget = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95)), this._fp.pitchMin, this._fp.pitchMax);
        } else {
          this._fp.yawTarget = 0;
          this._fp.pitchTarget = -0.08;
        }
        return;
      }
      this.disableFirstPersonLook();
    }
    if (this._roomBounds) {
      this._enforceRoomBounds();
    }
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
    const adaptiveDuration = baseDuration + angleFactor * 0.52;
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
      arcLift: this._roomBounds ? 0 : (isCloseFocus ? angleFactor * 0.05 : angleFactor * 0.24),
      elapsed: 0,
      duration: adaptiveDuration,
      _tmpSph: new THREE.Spherical(),
      _tmpOffset: new THREE.Vector3()
    };
  }

  /**
   * Farklı bir 3B oda veya aktivite sahnesine geçerken kamerayı eski odanın
   * koordinatlarından duvarların/karakterin içinden geçirmek yerine, yeni
   * sahnenin GÜVENLİ sınırları içindeki doğal bir başlangıç açısından hedef
   * kadraja ipeksi yumuşaklıkta süzerek yerleştirir!
   */
  glideIntoScene(positionArr, targetArr = [0, 0, 0], duration = 0.74) {
    if (this._fp.active) {
      this.disableFirstPersonLook();
    }
    const endPos = new THREE.Vector3(...positionArr);
    const endTarget = new THREE.Vector3(...targetArr);

    // Hedef konumun oda sınırları içinde olduğundan emin ol
    this.controls.target.copy(endTarget);
    this.camera.position.copy(endPos);
    this._enforceRoomBounds();
    const safeEndTarget = this.controls.target.clone();
    const safeEndPos = this.camera.position.clone();

    const endOffset = safeEndPos.clone().sub(safeEndTarget);
    const endSph = new THREE.Spherical().setFromVector3(endOffset);

    // Balkon gibi uzak-ufuklu (yarıçap > 4m) POV sahnelerde büyük küresel yay duvar içi
    // savrulma yaratacağından güvenli yerel doğrusal süzülüş kullan!
    if (endSph.radius > 4.0 || this._targetBounds) {
      const viewDir = safeEndTarget.clone().sub(safeEndPos);
      if (viewDir.lengthSq() > 1e-6) viewDir.normalize();
      else viewDir.set(-1, 0, 0);
      const sideDir = new THREE.Vector3().crossVectors(viewDir, new THREE.Vector3(0, 1, 0));
      if (sideDir.lengthSq() > 1e-6) sideDir.normalize();

      const startPos = safeEndPos.clone().addScaledVector(viewDir, -0.18).addScaledVector(sideDir, 0.08);
      this.controls.target.copy(safeEndTarget);
      this.camera.position.copy(startPos);
      this._enforceRoomBounds();
      this.camera.lookAt(this.controls.target);

      this._transition = {
        mode: 'linear',
        startPos: this.camera.position.clone(),
        endPos: safeEndPos,
        startTarget: this.controls.target.clone(),
        endTarget: safeEndTarget,
        elapsed: 0,
        duration: Math.max(0.45, duration)
      };
      return;
    }

    // Standart oda & dış mekân sahneleri: güvenli, abartısız yaklaşım yayı (0 duvar/karakter çakışması!)
    const minPol = Math.max(0.18, this.controls.minPolarAngle ?? 0.2);
    const maxPol = Math.min(Math.PI * 0.52, this.controls.maxPolarAngle ?? Math.PI * 0.52);
    const safeThetaShift = Math.min(0.11, 0.24 / Math.max(1.2, endSph.radius));
    const startSph = new THREE.Spherical(
      Math.min(this.controls.maxDistance || 22, endSph.radius * 1.08),
      THREE.MathUtils.clamp(endSph.phi - 0.025, minPol, maxPol),
      endSph.theta - safeThetaShift
    );

    const startOffset = new THREE.Vector3().setFromSpherical(startSph);
    this.controls.target.copy(safeEndTarget);
    this.camera.position.copy(safeEndTarget).add(startOffset);
    this._enforceRoomBounds();
    this.camera.lookAt(this.controls.target);

    // Kırpılmış gerçek başlangıç küresel koordinatlarını al (ilk karede 0 sekme!)
    const actualStartTarget = this.controls.target.clone();
    const actualStartSph = new THREE.Spherical().setFromVector3(
      this.camera.position.clone().sub(actualStartTarget)
    );
    let deltaTheta = endSph.theta - actualStartSph.theta;
    while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
    while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;

    this._transition = {
      mode: 'spherical',
      startTarget: actualStartTarget,
      endTarget: safeEndTarget,
      startRadius: actualStartSph.radius,
      endRadius: endSph.radius,
      startPhi: actualStartSph.phi,
      endPhi: endSph.phi,
      startTheta: actualStartSph.theta,
      deltaTheta,
      arcLift: 0,
      elapsed: 0,
      duration: Math.max(0.45, duration),
      _tmpSph: new THREE.Spherical(),
      _tmpOffset: new THREE.Vector3()
    };
  }

  cancelFlight() {
    this._transition = null;
  }

  /**
   * Koşu (Aerobik Spor) ve Yürüyüş sahnelerinde hareketli karakter ilerlerken
   * kamerayı, odağı VE aktif kamera geçişini aynı delta kadar pürüzsüzce kaydırır!
   * Böylece karakter geçiş sırasında bile kadrajdan ASLA çıkmaz.
   */
  followTargetDelta(dx, dy, dz) {
    if (this._externalControl) return;
    if (this._transition) {
      if (this._transition.startPos) {
        this._transition.startPos.x += dx;
        this._transition.startPos.y += dy;
        this._transition.startPos.z += dz;
        this._transition.endPos.x += dx;
        this._transition.endPos.y += dy;
        this._transition.endPos.z += dz;
      }
      this._transition.startTarget.x += dx;
      this._transition.startTarget.y += dy;
      this._transition.startTarget.z += dz;
      this._transition.endTarget.x += dx;
      this._transition.endTarget.y += dy;
      this._transition.endTarget.z += dz;
    }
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
      if (this._fp.active) {
        this._fp.active = false;
        this._fp.dragging = false;
        this._fp.pointerId = null;
      }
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
      this._enforceRoomBounds();
      this.controls.enableDamping = prevDamp;
      this.controls.autoRotate = prevAuto;
    }
  }

  update(delta) {
    // Görüş açısı (FOV) geçişlerini kontrollü ve pürüzsüz uygula (ör. balkonda doğal geniş şehir manzarası!)
    if (Math.abs(this.camera.fov - this._targetFov) > 0.04) {
      const fovK = 1 - Math.exp(-Math.min(delta, 0.05) * 4.5);
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this._targetFov, fovK);
      if (Math.abs(this.camera.fov - this._targetFov) <= 0.04) {
        this.camera.fov = this._targetFov;
      }
      this.camera.updateProjectionMatrix();
    }

    // Mobilde (dikey modda) alt çekmece açılıp kapanırken 3D kadrajı pürüzsüz kaydır
    const { w: vpW, h: vpH } = this._getViewportSize();
    const isShortMobileLandscape = vpW < 768 && vpH <= 500 && vpW > vpH;
    if (vpW < 768 && !isShortMobileLandscape && Math.abs(this._targetShiftY - this._currentShiftY) > 0.4) {
      const k = 1 - Math.exp(-Math.min(delta, 0.05) * 11);
      this._currentShiftY = THREE.MathUtils.lerp(this._currentShiftY, this._targetShiftY, k);
      if (Math.abs(this._targetShiftY - this._currentShiftY) <= 0.4) {
        this._currentShiftY = this._targetShiftY;
      }
      this.camera.setViewOffset(vpW, vpH, 0, Math.round(this._currentShiftY), vpW, vpH);
      this.camera.updateProjectionMatrix();
    }

    if (this._externalControl) return;

    // Balkon serbest baş-hareketi bakış modu (kilitlenmez, 360° dönmez, yumuşak sönümlemeli!)
    if (this._fp.active) {
      const fp = this._fp;
      const alpha = 1 - Math.exp(-Math.min(delta, 0.05) * 12.0);
      fp.yawOffset = THREE.MathUtils.lerp(fp.yawOffset, fp.yawTarget, alpha);
      fp.pitch = THREE.MathUtils.lerp(fp.pitch, fp.pitchTarget, alpha);
      this._applyFirstPersonCamera();
      return;
    }

    if (this._transition) {
      const tr = this._transition;
      tr.elapsed += Math.min(delta, 0.1);
      const rawT = Math.min(tr.elapsed / tr.duration, 1);

      // Quintic smootherstep (başlangıçta ve varışta sıfır ivme sıçraması — ipeksi yumuşaklık)
      const t = rawT * rawT * rawT * (rawT * (rawT * 6 - 15) + 10);

      this.controls.target.lerpVectors(tr.startTarget, tr.endTarget, t);

      if (tr.mode === 'linear') {
        this.camera.position.lerpVectors(tr.startPos, tr.endPos, t);
      } else {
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
      }
      this._enforceRoomBounds();
      this.camera.lookAt(this.controls.target);

      if (rawT >= 1) {
        this._transition = null;
        // Damping birikimi olmadan OrbitControls'a temiz devir
        const prevDamp = this.controls.enableDamping;
        const prevAuto = this.controls.autoRotate;
        this.controls.enableDamping = false;
        this.controls.autoRotate = false;
        this.controls.update();
        this._enforceRoomBounds();
        this.controls.enableDamping = prevDamp;
        this.controls.autoRotate = prevAuto;
      }
      return;
    }

    this.controls.update();
    this._enforceRoomBounds();
  }
}
