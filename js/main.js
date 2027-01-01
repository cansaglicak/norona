/**
 * main.js
 * ------------------------------------------------------------
 * NÖRONA — İnsan Beyni Etkileşimli Atlası ana giriş noktası.
 * 3D Beyin, Aktivite Dioramaları (Metro, Evde Ders, Manzarada
 * Yürüyüş, Evde Reels), Beyne Dalış geçişi, Web Audio ve UI
 * modüllerini temiz biçimde birbirine bağlar.
 */

import * as THREE from 'three';
import { SceneManager } from './scene/sceneManager.js?v=v26';
import { CameraController } from './scene/cameraController.js?v=v31';
import { BrainModel } from './scene/brainModel.js?v=v29';
import { NeuralPulseSystem } from './scene/neuralPulse.js?v=v20';
import { ActivityDiorama } from './scene/activityDiorama.js?v=v33';
import { DiveTransition } from './scene/diveTransition.js?v=v11';
import { SoundEngine } from './audio/soundEngine.js?v=act3';
import { ThemeManager } from './ui/themeManager.js?v=v23';
import { BrainTooltip } from './ui/tooltip.js?v=v23';
import { UIController } from './ui/uiController.js?v=v31';
import { i18n } from './i18n/i18n.js?v=v24';

async function bootstrap() {
  // 0. Dil desteğini (TR / EN) hemen uygula ve üst çubuk düğmelerini bağla
  i18n.applyStaticDOM();
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      i18n.setLang(btn.dataset.langBtn);
    });
  });

  const canvas = document.getElementById('brain-canvas');
  const loaderOverlay = document.getElementById('loader-overlay');
  const loaderBar = document.getElementById('loader-progress-bar');
  const loaderStatus = document.getElementById('loader-status');
  const tooltipEl = document.getElementById('brain-tooltip');
  const themeBtn = document.getElementById('btn-theme');

  // 1. 3D Sahne, Kamera, Beyin, Aktivite Dioramaları & Dalış Geçişi
  const sceneManager = new SceneManager(canvas);
  const cameraController = new CameraController(sceneManager.camera, canvas);
  const brainModel = new BrainModel(sceneManager.scene, sceneManager);
  const neuralPulse = new NeuralPulseSystem(brainModel.rootGroup, brainModel);
  const activityDiorama = new ActivityDiorama(sceneManager.scene, sceneManager);
  const diveTransition = new DiveTransition({
    scene: sceneManager.scene,
    brainModel,
    activityDiorama,
    neuralPulse,
    cameraController
  });
  const soundEngine = new SoundEngine();
  const tooltip = new BrainTooltip(tooltipEl);

  let uiController = null;

  const syncMobileThemeColor = (theme) => {
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0f1622' : '#d1dce9');
    }
  };

  // 2. Açık / Koyu Tema Yöneticisi
  const themeManager = new ThemeManager(themeBtn, (theme) => {
    syncMobileThemeColor(theme);
    sceneManager.setTheme(theme);
    brainModel.setTheme(theme);
    neuralPulse.setTheme(theme);
    activityDiorama.setTheme(theme);
    uiController?.refreshThemeColors();
  });

  const initialTheme = themeManager.getTheme();
  syncMobileThemeColor(initialTheme);
  sceneManager.setTheme(initialTheme);
  neuralPulse.setTheme(initialTheme);
  activityDiorama.setTheme(initialTheme);

  // 3. UI Kontrolcüsü
  uiController = new UIController({
    brainModel,
    neuralPulse,
    activityDiorama,
    diveTransition,
    cameraController,
    soundEngine,
    getTheme: () => themeManager.getTheme()
  });

  // 4. Yüksek Çözünürlüklü 3D Beyin Modelini Yükle
  try {
    if (loaderStatus) loaderStatus.textContent = i18n.t('loaderLoadingModel');
    await brainModel.load('./assets/models/brain.glb?v=opt1', (pct) => {
      if (loaderBar) loaderBar.style.width = `${Math.max(12, pct)}%`;
      if (loaderStatus) loaderStatus.textContent = i18n.t('loaderGeometry', { pct });
    });
    brainModel.setTheme(themeManager.getTheme());

    // Tüm beyin + aktivite sahnelerinin GPU shader'larını açılışta 1 kez önceden derle
    // (ilk tıklamada ve beynin içine girerken 0 ms donma!)
    if (loaderStatus) loaderStatus.textContent = i18n.t('loaderOptimizing');
    activityDiorama.forEachScenePrewarm(() => {
      const prevLimbic = brainModel.limbicMesh?.visible ?? false;
      if (brainModel.limbicMesh) brainModel.limbicMesh.visible = true;
      sceneManager.prewarmShaders();
      if (brainModel.limbicMesh) brainModel.limbicMesh.visible = prevLimbic;
    });
  } catch (err) {
    console.error('3D model yüklenemedi:', err);
    if (loaderStatus) {
      loaderStatus.textContent = i18n.t('loaderError');
    }
    return;
  }

  // 5. Fare Etkileşimi (Beyin lobu seçimi & Dioramada karakterin başına tıklayıp beyne dalış!)
  setupPointerInteractions({
    canvas,
    camera: sceneManager.camera,
    brainModel,
    activityDiorama,
    diveTransition,
    tooltip,
    themeManager,
    uiController
  });

  // 6. Ana Optimize 60 FPS Render Döngüsü
  sceneManager.onUpdate((delta, elapsedTime) => {
    const audioEnergy = soundEngine.getEnergy();
    brainModel.setAudioEnergy(audioEnergy);
    neuralPulse.setAudioEnergy(audioEnergy);
    activityDiorama.setAudioEnergy(audioEnergy);

    diveTransition.update(delta);
    cameraController.update(delta);
    brainModel.update(delta, elapsedTime);
    neuralPulse.update(delta, elapsedTime);
    activityDiorama.update(delta, elapsedTime, sceneManager.camera, cameraController);
    uiController.update(delta);
  });

  // 7. Uygulamayı Başlat ve Yükleme Perdesini Kaldır
  uiController.init();
  sceneManager.start();

  if (loaderBar) loaderBar.style.width = '100%';
  window.setTimeout(() => {
    loaderOverlay?.classList.add('is-hidden');
  }, 240);
}

function setupPointerInteractions({
  canvas,
  camera,
  brainModel,
  activityDiorama,
  diveTransition,
  tooltip,
  themeManager,
  uiController
}) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let isDragging = false;
  let downX = 0;
  let downY = 0;
  let lastRaycastTs = 0;
  let hoveredRegion = null;
  let hoveringHead = false;
  let hoveredInspectId = null;

  const updatePointerNdc = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const pickBrainRegion = (event) => {
    updatePointerNdc(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(brainModel.getRaycastTargets(), false);
    if (!hits.length) return null;
    return brainModel.classifyWorldPoint(hits[0].point, hits[0].object);
  };

  const pickCharacterHead = (event) => {
    updatePointerNdc(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(activityDiorama.getHeadRaycastTarget(), false);
    return hits.length > 0;
  };

  const pickInspectableTarget = (event) => {
    const targets = activityDiorama.getInspectableTargets?.() || [];
    if (!targets.length) return null;
    updatePointerNdc(event);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;
    return hits[0].object.userData?.inspectId || null;
  };

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = false;
    downX = e.clientX;
    downY = e.clientY;
    tooltip.hide();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (diveTransition.isTransitioning()) {
      tooltip.hide();
      return;
    }

    if (e.buttons > 0 || e.pointerType === 'touch') {
      const dragSlop = e.pointerType === 'touch' ? 12 : 6;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > dragSlop) {
        isDragging = true;
        tooltip.hide();
        canvas.style.cursor = 'grabbing';
      }
      return;
    }

    const now = performance.now();
    if (now - lastRaycastTs < 48) {
      if (hoveredRegion) {
        tooltip.show(hoveredRegion, e.clientX, e.clientY, themeManager.getTheme());
      }
      return;
    }
    lastRaycastTs = now;

    // Aktivite dioraması izleniyorsa karakterin başı ve yakınlaştırılabilir detaylar tıklanabilir davet gösterir
    if (uiController.isViewingActivityDiorama()) {
      hoveredRegion = null;
      brainModel.setHoveredRegion(null);
      hoveringHead = pickCharacterHead(e);
      if (hoveringHead) {
        hoveredInspectId = null;
        canvas.style.cursor = 'pointer';
        tooltip.showCustom(
          i18n.t('tooltipDiveTitle'),
          i18n.t('tooltipDiveSub'),
          '#E58A5E',
          e.clientX,
          e.clientY
        );
      } else {
        hoveredInspectId = pickInspectableTarget(e);
        if (hoveredInspectId === 'laptop') {
          canvas.style.cursor = 'pointer';
          tooltip.showCustom(
            i18n.t('tooltipLaptopTitle'),
            i18n.t('tooltipLaptopSub'),
            '#58B4FF',
            e.clientX,
            e.clientY
          );
        } else if (hoveredInspectId === 'bookshelf') {
          canvas.style.cursor = 'pointer';
          tooltip.showCustom(
            i18n.t('tooltipBookshelfTitle'),
            i18n.t('tooltipBookshelfSub'),
            '#E5B25D',
            e.clientX,
            e.clientY
          );
        } else {
          canvas.style.cursor = 'grab';
          tooltip.hide();
        }
      }
      return;
    }

    hoveringHead = false;
    hoveredInspectId = null;
    const hitRegion = pickBrainRegion(e);
    hoveredRegion = hitRegion;
    brainModel.setHoveredRegion(hitRegion);

    if (hitRegion) {
      canvas.style.cursor = 'pointer';
      tooltip.show(hitRegion, e.clientX, e.clientY, themeManager.getTheme());
    } else {
      canvas.style.cursor = 'grab';
      tooltip.hide();
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (diveTransition.isTransitioning()) return;
    canvas.style.cursor = hoveredRegion || hoveringHead || hoveredInspectId ? 'pointer' : 'grab';
    if (isDragging) return;

    const tapSlop = e.pointerType === 'touch' ? 12 : 6;
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (dist <= tapSlop) {
      if (uiController.isViewingActivityDiorama()) {
        if (pickCharacterHead(e)) {
          tooltip.hide();
          uiController.handleCharacterHeadClick();
        } else {
          const inspectId = pickInspectableTarget(e);
          if (inspectId) {
            tooltip.hide();
            uiController.focusStudyTarget(inspectId);
          }
        }
      } else {
        const hitRegion = pickBrainRegion(e);
        if (hitRegion) {
          uiController.handleRegionClick(hitRegion);
        }
      }
    }
  });

  canvas.addEventListener('pointerleave', () => {
    hoveredRegion = null;
    hoveringHead = false;
    hoveredInspectId = null;
    brainModel.setHoveredRegion(null);
    tooltip.hide();
  });
}

bootstrap();
