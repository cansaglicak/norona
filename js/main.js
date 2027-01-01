/**
 * main.js
 * ------------------------------------------------------------
 * NÖRONA — İnsan Beyni Etkileşimli Atlası ana giriş noktası.
 * 3D Beyin, Aktivite Dioramaları (Metro, Evde Ders, Manzarada
 * Yürüyüş, Evde Reels), Beyne Dalış geçişi, Web Audio ve UI
 * modüllerini temiz biçimde birbirine bağlar.
 */

import * as THREE from 'three';
import { SceneManager } from './scene/sceneManager.js?v=v32';
import { CameraController } from './scene/cameraController.js?v=v39';
import { BrainModel } from './scene/brainModel.js?v=v30';
import { NeuralPulseSystem } from './scene/neuralPulse.js?v=v20';
import { ActivityDiorama } from './scene/activityDiorama.js?v=v68';
import { DiveTransition } from './scene/diveTransition.js?v=v15';
import { SoundEngine } from './audio/soundEngine.js?v=calm7';
import { PianoEngine } from './audio/pianoEngine.js?v=v5';
import { ThemeManager } from './ui/themeManager.js?v=v39';
import { BrainTooltip } from './ui/tooltip.js?v=v40';
import { UIController } from './ui/uiController.js?v=v52';
import { i18n } from './i18n/i18n.js?v=v39';

const PREF_ONBOARDED_KEY = 'norona_onboarded_v1';
const PREF_LANG_KEY = 'norona_lang_v1';
const PREF_THEME_KEY = 'norona_theme_v1';

function hasSavedUserPreferences() {
  try {
    if (localStorage.getItem(PREF_ONBOARDED_KEY) === '1') return true;
    const savedLang = localStorage.getItem(PREF_LANG_KEY);
    const savedTheme = localStorage.getItem(PREF_THEME_KEY);
    return (savedLang === 'tr' || savedLang === 'en') && (savedTheme === 'light' || savedTheme === 'dark');
  } catch {
    return false;
  }
}

function persistCurrentPreferences(themeManager) {
  try {
    localStorage.setItem(PREF_LANG_KEY, i18n.getLang());
    if (themeManager) {
      localStorage.setItem(PREF_THEME_KEY, themeManager.getTheme());
    }
    localStorage.setItem(PREF_ONBOARDED_KEY, '1');
  } catch {
    // depolama kısıtlı olabilir
  }
}

async function bootstrap() {
  // 0. Kayıtlı dil desteğini (TR / EN) hemen uygula ve üst çubuk düğmelerini bağla
  i18n.applyStaticDOM();
  document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      i18n.setLang(btn.dataset.langBtn);
      try {
        localStorage.setItem(PREF_LANG_KEY, i18n.getLang());
        localStorage.setItem(PREF_ONBOARDED_KEY, '1');
      } catch {
        // yoksay
      }
    });
  });

  const canvas = document.getElementById('brain-canvas');
  const loaderOverlay = document.getElementById('loader-overlay');
  const loaderBar = document.getElementById('loader-progress-bar');
  const loaderStatus = document.getElementById('loader-status');
  const tooltipEl = document.getElementById('brain-tooltip');
  const themeBtn = document.getElementById('btn-theme');
  const qualityBtn = document.getElementById('btn-quality');

  // 1. 3D Sahne, Kamera, Beyin, Aktivite Dioramaları & Dalış Geçişi
  const sceneManager = new SceneManager(canvas);
  const cameraController = new CameraController(sceneManager.camera, canvas);
  const brainModel = new BrainModel(sceneManager.scene, sceneManager);
  const neuralPulse = new NeuralPulseSystem(brainModel.rootGroup, brainModel);
  const soundEngine = new SoundEngine();
  const pianoEngine = new PianoEngine();
  const activityDiorama = new ActivityDiorama(sceneManager.scene, sceneManager, pianoEngine, soundEngine);
  const diveTransition = new DiveTransition({
    scene: sceneManager.scene,
    brainModel,
    activityDiorama,
    neuralPulse,
    cameraController
  });
  const tooltip = new BrainTooltip(tooltipEl);

  let uiController = null;

  const syncMobileThemeColor = (theme) => {
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0f1622' : '#dad5cb');
    }
  };

  // 2. Açık / Koyu Tema Yöneticisi
  const themeManager = new ThemeManager(themeBtn, (theme) => {
    try {
      localStorage.setItem(PREF_ONBOARDED_KEY, '1');
    } catch {
      // yoksay
    }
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

  // 2b. Dahili GPU Dostu Canlı Grafik Kalitesi Seçici (Düşük / Orta / Yüksek) + Mobil Hamburger Menü
  const syncQualityButton = (level = sceneManager.getQuality()) => {
    const labelKey =
      level === 'low' ? 'qualityLow' : level === 'high' ? 'qualityHigh' : 'qualityMedium';
    const labelText = i18n.t(labelKey);
    if (qualityBtn) {
      qualityBtn.dataset.quality = level;
      const span = qualityBtn.querySelector('.quality-label');
      if (span) span.textContent = labelText;
      qualityBtn.title = i18n.t('qualityBtnTitle', { level: labelText });
      qualityBtn.setAttribute('aria-label', i18n.t('qualityBtnAria', { level: labelText }));
    }
    document.querySelectorAll('[data-drawer-quality]').forEach((btn) => {
      const active = btn.dataset.drawerQuality === level;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };
  syncQualityButton();
  qualityBtn?.addEventListener('click', (e) => {
    if (e.shiftKey) {
      sceneManager.togglePerfHud();
      return;
    }
    sceneManager.cycleQuality();
  });
  document.querySelectorAll('[data-drawer-quality]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sceneManager.setQuality(btn.dataset.drawerQuality, { userChosen: true });
    });
  });
  sceneManager.onQualityChange((level) => {
    activityDiorama.applyQuality();
    syncQualityButton(level);
  });

  const syncDrawerThemeButtons = (theme = themeManager.getTheme()) => {
    document.querySelectorAll('[data-drawer-theme]').forEach((btn) => {
      const active = btn.dataset.drawerTheme === theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };
  syncDrawerThemeButtons();
  document.querySelectorAll('[data-drawer-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      themeManager.setTheme(btn.dataset.drawerTheme);
      syncDrawerThemeButtons(themeManager.getTheme());
    });
  });
  themeBtn?.addEventListener('click', () => {
    window.setTimeout(() => syncDrawerThemeButtons(themeManager.getTheme()), 0);
  });

  // Mobil & Tablet Hamburger Navigasyon Çekmecesi
  const mobileMenuBtn = document.getElementById('btn-mobile-menu');
  const mobileNavDrawer = document.getElementById('mobile-nav-drawer');
  const mobileNavBackdrop = document.getElementById('mobile-nav-backdrop');
  let mobileMenuOpen = false;

  const setMobileMenuOpen = (open) => {
    mobileMenuOpen = Boolean(open);
    if (!mobileMenuBtn || !mobileNavDrawer || !mobileNavBackdrop) return;
    mobileMenuBtn.classList.toggle('is-open', mobileMenuOpen);
    mobileMenuBtn.setAttribute('aria-expanded', String(mobileMenuOpen));
    mobileMenuBtn.setAttribute(
      'aria-label',
      i18n.t(mobileMenuOpen ? 'mobileMenuCloseAria' : 'mobileMenuOpenAria')
    );

    if (mobileMenuOpen) {
      mobileNavBackdrop.hidden = false;
      mobileNavDrawer.hidden = false;
      requestAnimationFrame(() => {
        mobileNavBackdrop.classList.add('is-open');
        mobileNavDrawer.classList.add('is-open');
      });
    } else {
      mobileNavBackdrop.classList.remove('is-open');
      mobileNavDrawer.classList.remove('is-open');
      window.setTimeout(() => {
        if (!mobileMenuOpen) {
          mobileNavBackdrop.hidden = true;
          mobileNavDrawer.hidden = true;
        }
      }, 240);
    }
  };

  mobileMenuBtn?.addEventListener('click', () => setMobileMenuOpen(!mobileMenuOpen));
  mobileNavBackdrop?.addEventListener('click', () => setMobileMenuOpen(false));
  document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => setMobileMenuOpen(false));
  });
  window.addEventListener('keydown', (e) => {
    if (mobileMenuOpen && e.key === 'Escape') setMobileMenuOpen(false);
  });
  window.addEventListener('resize', () => {
    if (mobileMenuOpen && window.innerWidth >= 768) setMobileMenuOpen(false);
  });

  i18n.onChange(() => {
    syncQualityButton();
    syncDrawerThemeButtons();
  });

  // 3. UI Kontrolcüsü
  uiController = new UIController({
    brainModel,
    neuralPulse,
    activityDiorama,
    diveTransition,
    cameraController,
    soundEngine,
    pianoEngine,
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
    const pianoPulse = pianoEngine.isPlaying ? pianoEngine.getActiveNotes().pulse * 0.55 : 0;
    const audioEnergy = Math.max(soundEngine.getEnergy(), pianoPulse);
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

  // 7. Uygulamayı Başlat, Yükleme Perdesini Kaldır ve İlk Ziyarette Dil/Tema Menüsünü Göster
  const welcomeModal = setupWelcomeModal(themeManager);
  uiController.init();
  sceneManager.start();

  const shouldShowWelcome = !hasSavedUserPreferences();
  if (loaderBar) loaderBar.style.width = '100%';
  window.setTimeout(() => {
    loaderOverlay?.classList.add('is-hidden');
    if (shouldShowWelcome) {
      welcomeModal?.open();
    }
  }, 240);
}

function setupWelcomeModal(themeManager) {
  const modal = document.getElementById('welcome-modal');
  if (!modal) return null;

  const langButtons = Array.from(modal.querySelectorAll('[data-welcome-lang]'));
  const themeButtons = Array.from(modal.querySelectorAll('[data-welcome-theme]'));
  const startBtn = document.getElementById('btn-welcome-start');

  const syncSelections = () => {
    const activeLang = i18n.getLang();
    const activeTheme = themeManager.getTheme();

    langButtons.forEach((btn) => {
      const active = btn.dataset.welcomeLang === activeLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    themeButtons.forEach((btn) => {
      const active = btn.dataset.welcomeTheme === activeTheme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      i18n.setLang(btn.dataset.welcomeLang);
      syncSelections();
    });
  });

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      themeManager.setTheme(btn.dataset.welcomeTheme);
      syncSelections();
    });
  });

  i18n.onChange(() => {
    syncSelections();
  });

  const close = () => {
    // İlk seçim tamamlandığında dil & tema tercihlerini kalıcı kaydet!
    persistCurrentPreferences(themeManager);
    if (!modal.classList.contains('is-visible')) return;
    modal.classList.remove('is-visible');
    window.setTimeout(() => {
      if (!modal.classList.contains('is-visible')) {
        modal.hidden = true;
      }
    }, 280);
  };

  const open = () => {
    syncSelections();
    modal.hidden = false;
    requestAnimationFrame(() => {
      modal.classList.add('is-visible');
    });
  };

  startBtn?.addEventListener('click', close);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  window.addEventListener('keydown', (e) => {
    if (modal.classList.contains('is-visible') && e.key === 'Escape') {
      close();
    }
  });

  syncSelections();
  return { open, close };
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
  const activeTouchIds = new Set();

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
    if (e.pointerType === 'touch') {
      activeTouchIds.add(e.pointerId);
      if (activeTouchIds.size > 1) {
        // İki parmakla yakınlaştırma (pinch-zoom) asla yanlışlıkla loba tıklama sayılmasın
        isDragging = true;
        tooltip.hide();
        return;
      }
    }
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
        } else if (hoveredInspectId === 'corkboard') {
          canvas.style.cursor = 'pointer';
          tooltip.showCustom(
            i18n.t('tooltipCorkboardTitle'),
            i18n.t('tooltipCorkboardSub'),
            '#5FB5A6',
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
    if (e.pointerType === 'touch') {
      activeTouchIds.delete(e.pointerId);
    }
    if (diveTransition.isTransitioning()) return;
    canvas.style.cursor = hoveredRegion || hoveringHead || hoveredInspectId ? 'pointer' : 'grab';
    if (isDragging) {
      if (e.pointerType === 'touch' && activeTouchIds.size === 0) {
        isDragging = false;
      }
      return;
    }

    const tapSlop = e.pointerType === 'touch' ? 14 : 6;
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

  const clearTouchPointer = (e) => {
    if (e.pointerType === 'touch') {
      activeTouchIds.delete(e.pointerId);
      if (activeTouchIds.size === 0) isDragging = false;
    }
  };
  window.addEventListener('pointerup', clearTouchPointer);
  window.addEventListener('pointercancel', clearTouchPointer);

  canvas.addEventListener('pointercancel', (e) => {
    clearTouchPointer(e);
    tooltip.hide();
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
