/**
 * uiController.js
 * ------------------------------------------------------------
 * 3 ana deneyim modunu yönetir:
 *  1. Beyin Nedir? (4 adımlık giriş)
 *  2. Günlük Hayat (Kız/Erkek 3D karakter dioramaları -> "Beynin İçine Gir"
 *     sinematik dalış -> canlı lob & sinaps etkisi + Müzik / Reels detoks rehberi)
 *  3. Lobları Keşfet (7 anatomik bölgeyi serbestçe inceleme)
 */

import { getBrainIntroSteps } from '../data/brainIntro.js?v=v23';
import { getLobesData, LOBES_ORDER } from '../data/lobesData.js?v=v23';
import { getScenariosData } from '../data/scenariosData.js?v=v23';
import { i18n } from '../i18n/i18n.js?v=v24';

export class UIController {
  constructor({
    brainModel,
    neuralPulse,
    activityDiorama,
    diveTransition,
    cameraController,
    soundEngine,
    getTheme
  }) {
    this.brainModel = brainModel;
    this.neuralPulse = neuralPulse;
    this.diorama = activityDiorama;
    this.dive = diveTransition;
    this.camera = cameraController;
    this.sound = soundEngine;
    this.getTheme = getTheme;

    this.mode = 'intro';
    this.introIndex = 0;
    this.scenarioId = 'music';
    this.scenarioStage = 'activity'; // 'activity' (dış karakter sahnesi) | 'brain' (beynin içi!)
    this.scenarioStepIndex = 0;
    this.characterGender = 'female';
    this.selectedLobeId = 'frontal';
    this.activeStudyFocus = 'overview';

    this.manualXray = false;
    this.autoRotate = false;

    // 4-4-6 Zihin Sıfırlama / Nefes Egzersizi
    this.breathingActive = false;
    this.breathingElapsed = 0;

    // DOM Referansları
    this.navButtons = Array.from(document.querySelectorAll('[data-mode-btn]'));
    this.panelContent = document.getElementById('panel-content');
    this.activeFlowPill = document.getElementById('active-flow-pill');

    this.btnXray = document.getElementById('btn-xray');
    this.btnRotate = document.getElementById('btn-rotate');
    this.btnReset = document.getElementById('btn-reset');
    this.btnQuickMute = document.getElementById('btn-quick-mute');
    this.btnDiveFloating = document.getElementById('btn-dive-floating');
    this.btnPanelToggle = document.getElementById('btn-panel-toggle');
    this.sidePanel = document.getElementById('side-panel');
    this.canvasHint = document.querySelector('.canvas-hint');

    this._eqBars = [];
    this._breathRing = null;
    this._breathPhaseText = null;
    this._breathCounterText = null;

    this._bindGlobalControls();
    this._bindSoundEvents();

    i18n.onChange(() => {
      this._refreshLanguage();
    });
  }

  _getIntroSteps() {
    return getBrainIntroSteps(i18n.getLang());
  }

  _getLobesData() {
    return getLobesData(i18n.getLang());
  }

  _getScenariosData() {
    return getScenariosData(i18n.getLang());
  }

  _refreshLanguage() {
    // Ses butonlarını güncelle
    if (this.btnQuickMute) {
      const isMuted = this.sound.isMuted;
      this.btnQuickMute.setAttribute(
        'aria-label',
        i18n.t(isMuted ? 'hudSoundUnmuteAria' : 'hudSoundMuteAria')
      );
      const txt = this.btnQuickMute.querySelector('span');
      if (txt) txt.textContent = i18n.t(isMuted ? 'hudSoundMuted' : 'hudSoundOn');
    }

    // Aktif modu kamerayı oynatmadan yeniden çiz
    if (this.mode === 'intro') {
      this._applyIntroStep(false);
    } else if (this.mode === 'scenarios') {
      if (this.scenarioStage === 'activity') {
        this._setCanvasHint(i18n.t(this.scenarioId === 'study' ? 'hintDioramaStudy' : 'hintDiorama'));
        this._renderActiveFlowPill([]);
      } else {
        this._setCanvasHint(i18n.t('hintInBrain'));
        const scenario = this._getCurrentScenario();
        const step = scenario.steps[this.scenarioStepIndex];
        this._renderActiveFlowPill(step.activeRegions);
      }
      this._renderScenarioPanel();
    } else if (this.mode === 'explore') {
      this._applyExploreLobe(this.selectedLobeId, false);
    }
  }

  init() {
    this.setMode('intro', { animateCamera: true });
  }

  _bindGlobalControls() {
    this.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.modeBtn;
        this.setMode(nextMode, { animateCamera: true, fromUserGesture: true });
      });
    });

    if (this.btnXray) {
      this.btnXray.addEventListener('click', () => {
        if (this.mode === 'scenarios' && this.scenarioStage === 'activity') {
          this.enterScenarioBrain(0);
          return;
        }
        this.manualXray = !this.manualXray;
        this._syncXrayState(this.manualXray);
      });
    }

    if (this.btnRotate) {
      this.btnRotate.addEventListener('click', () => {
        this.autoRotate = !this.autoRotate;
        this.camera.setAutoRotate(this.autoRotate, 0.24);
        this._syncRotateButton();
      });
    }

    if (this.btnReset) {
      this.btnReset.addEventListener('click', () => {
        if (this.mode === 'scenarios' && this.scenarioStage === 'activity') {
          this.activeStudyFocus = 'overview';
          this._syncStudyFocusButtons();
          const preset = this.diorama.getCameraPreset();
          this.camera.flyTo(preset.position, preset.target, 0.85);
        } else {
          this.camera.flyToPreset('hero', 0.9);
        }
      });
    }

    if (this.btnQuickMute) {
      this.btnQuickMute.addEventListener('click', () => {
        this.sound.toggleMute();
      });
    }

    if (this.btnDiveFloating) {
      this.btnDiveFloating.addEventListener('click', () => {
        if (this.mode === 'scenarios' && this.scenarioStage === 'activity') {
          this.enterScenarioBrain(0);
        }
      });
    }

    if (this.btnPanelToggle && this.sidePanel) {
      const setCollapsed = (collapsed) => {
        this.sidePanel.classList.toggle('is-collapsed', collapsed);
        this.btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
        this.camera.setMobileDrawerCollapsed?.(collapsed);
      };

      this.btnPanelToggle.addEventListener('click', () => {
        const nextCollapsed = !this.sidePanel.classList.contains('is-collapsed');
        setCollapsed(nextCollapsed);
      });

      // Mobilde tutamacı aşağı/yukarı kaydırarak çekmeceyi kapatıp açma desteği
      let swipeStartY = null;
      this.btnPanelToggle.addEventListener('pointerdown', (e) => {
        swipeStartY = e.clientY;
      });
      this.btnPanelToggle.addEventListener('pointerup', (e) => {
        if (swipeStartY === null) return;
        const dy = e.clientY - swipeStartY;
        swipeStartY = null;
        if (dy > 26) setCollapsed(true);
        else if (dy < -26) setCollapsed(false);
      });
    }

    // Klavye ok tuşları (sunumda kolay ilerleme)
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (this.mode === 'intro') {
        const steps = this._getIntroSteps();
        if (e.key === 'ArrowRight' && this.introIndex < steps.length - 1) {
          this.introIndex++;
          this._applyIntroStep(true);
        } else if (e.key === 'ArrowLeft' && this.introIndex > 0) {
          this.introIndex--;
          this._applyIntroStep(true);
        }
      } else if (this.mode === 'scenarios') {
        const scenario = this._getCurrentScenario();
        if (this.scenarioStage === 'activity' && e.key === 'ArrowRight') {
          this.enterScenarioBrain(0);
        } else if (this.scenarioStage === 'brain') {
          if (e.key === 'ArrowRight' && this.scenarioStepIndex < scenario.steps.length - 1) {
            this.scenarioStepIndex++;
            this._applyScenarioBrainStep(true);
          } else if (e.key === 'ArrowLeft') {
            if (this.scenarioStepIndex > 0) {
              this.scenarioStepIndex--;
              this._applyScenarioBrainStep(true);
            } else {
              this.returnToScenarioActivity();
            }
          }
        }
      }
    });
  }

  _bindSoundEvents() {
    this.sound.onChange(({ isPlaying, isMuted }) => {
      if (this.btnQuickMute) {
        this.btnQuickMute.hidden = !isPlaying;
        this.btnQuickMute.classList.toggle('is-muted', isMuted);
        this.btnQuickMute.setAttribute(
          'aria-label',
          i18n.t(isMuted ? 'hudSoundUnmuteAria' : 'hudSoundMuteAria')
        );
        const txt = this.btnQuickMute.querySelector('span');
        if (txt) txt.textContent = i18n.t(isMuted ? 'hudSoundMuted' : 'hudSoundOn');
      }

      const playBtn = this.panelContent.querySelector('[data-audio-toggle]');
      if (playBtn) {
        playBtn.textContent = i18n.t(isPlaying ? 'audioPause' : 'audioStart');
        playBtn.classList.toggle('is-playing', isPlaying);
      }

      const muteBtn = this.panelContent.querySelector('[data-audio-mute]');
      if (muteBtn) {
        muteBtn.textContent = i18n.t(isMuted ? 'audioUnmute' : 'audioMute');
        muteBtn.classList.toggle('is-muted', isMuted);
      }
    });
  }

  setMode(newMode, { animateCamera = true, fromUserGesture = false } = {}) {
    const prevMode = this.mode;
    this.mode = newMode;
    this._stopBreathingExercise();

    if (newMode !== 'scenarios' || this.scenarioId !== 'music') {
      this.sound.stop();
    }

    this.navButtons.forEach((btn) => {
      const active = btn.dataset.modeBtn === newMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (newMode === 'intro') {
      if (prevMode !== 'intro') {
        this.introIndex = 0;
      }
      this._setFloatingDiveVisible(false);
      this.dive.showBrainImmediate();
      this._syncCameraZoomProfile();
      this.brainModel.setHoveredRegion(null);
      this.brainModel.setCalmFactor(0);
      this.neuralPulse.setCalmFactor(0);
      this.brainModel.setEffectMode('normal');
      this.neuralPulse.setPulseMode('harmonic');
      this._applyIntroStep(animateCamera);
    } else if (newMode === 'scenarios') {
      this._selectScenario(this.scenarioId, {
        useDefaultGender: false,
        fromUserGesture,
        immediateSwitch: true
      });
    } else if (newMode === 'explore') {
      this._setFloatingDiveVisible(false);
      this.dive.showBrainImmediate();
      this._syncCameraZoomProfile();
      this.brainModel.setHoveredRegion(null);
      this.brainModel.setCalmFactor(0);
      this.neuralPulse.setCalmFactor(0);
      this.brainModel.setEffectMode('normal');
      this.neuralPulse.setPulseMode('harmonic');
      this._applyExploreLobe(this.selectedLobeId, animateCamera);
    }
  }

  /**
   * 3D sahnede bir loba tıklandığında çağrılır.
   */
  handleRegionClick(regionId) {
    if (!this._getLobesData()[regionId]) return;
    this.selectedLobeId = regionId;
    if (this.mode !== 'explore') {
      this.setMode('explore', { animateCamera: true });
    } else {
      this._applyExploreLobe(regionId, true);
    }
    if (this.sidePanel?.classList.contains('is-collapsed')) {
      this.sidePanel.classList.remove('is-collapsed');
    }
  }

  /**
   * Aktivite dioraması izlenirken doğrudan karakterin başına tıklandığında
   * sinematik şekilde beynin içine dalar!
   */
  handleCharacterHeadClick() {
    if (this.mode === 'scenarios' && this.scenarioStage === 'activity') {
      this.enterScenarioBrain(0);
    }
  }

  isViewingActivityDiorama() {
    return this.mode === 'scenarios' && this.scenarioStage === 'activity';
  }

  _syncCameraZoomProfile() {
    if (this.mode === 'scenarios' && this.scenarioStage === 'activity') {
      const profile = this.diorama.getZoomProfile?.();
      this.camera.setZoomProfile(profile || {});
    } else {
      this.camera.setZoomProfile();
    }
  }

  _syncStudyFocusButtons() {
    this.panelContent.querySelectorAll('[data-study-focus]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.studyFocus === this.activeStudyFocus);
    });
  }

  focusStudyTarget(focusId) {
    if (!this.isViewingActivityDiorama()) return;
    const preset = this.diorama.getFocusPreset?.(focusId);
    if (!preset) return;
    this.activeStudyFocus = focusId;
    this._syncStudyFocusButtons();
    this.camera.flyTo(preset.position, preset.target, 0.85);
  }

  // =========================================================================
  // MOD 1: BEYİN NEDİR? (GİRİŞ)
  // =========================================================================

  _applyIntroStep(animateCamera = true) {
    const steps = this._getIntroSteps();
    const step = steps[this.introIndex];
    const isLast = this.introIndex === steps.length - 1;
    const isFirst = this.introIndex === 0;

    this._setCanvasHint(i18n.t('hintBrain'));

    this.brainModel.setActiveRegions(step.highlightRegions);
    this.neuralPulse.setPathways(step.pulsePaths);
    this._syncXrayState(step.translucentCortex);
    this.autoRotate = step.autoRotate;
    this.camera.setAutoRotate(this.autoRotate, 0.22);
    this._syncRotateButton();

    if (animateCamera) {
      this.camera.flyToPreset(step.cameraPreset, 1.15);
    }

    this._renderActiveFlowPill(step.highlightRegions);

    const dotsHtml = steps
      .map(
        (s, i) => `
        <button
          type="button"
          class="step-dot ${i === this.introIndex ? 'is-active' : ''}"
          data-intro-jump="${i}"
          aria-label="${i18n.t('introStepAria', { num: i + 1, title: s.title })}"
        ></button>
      `
      )
      .join('');

    this.panelContent.innerHTML = `
      <div class="panel-stage animate-enter">
        <div class="stage-meta">
          <span class="mono-tag">${step.stepLabel}</span>
          <span class="eyebrow">${step.eyebrow}</span>
        </div>

        <h1 class="editorial-title">${step.title}</h1>
        <p class="editorial-body">${step.body}</p>

        <div class="stat-callout">
          <div class="stat-number">${step.statValue}</div>
          <div class="stat-desc">${step.statLabel}</div>
        </div>

        <div class="step-dots-row">${dotsHtml}</div>

        <div class="stage-actions">
          ${
            !isFirst
              ? `<button type="button" class="btn btn-ghost" data-intro-prev>${i18n.t('introBack')}</button>`
              : `<button type="button" class="btn btn-ghost" data-goto-mode="explore">${i18n.t('introSeeLobes')}</button>`
          }
          ${
            !isLast
              ? `<button type="button" class="btn btn-primary" data-intro-next>${i18n.t('introNext')}</button>`
              : `<button type="button" class="btn btn-primary" data-goto-mode="scenarios">${i18n.t('introGoScenarios')}</button>`
          }
        </div>
      </div>
    `;

    this.panelContent.querySelectorAll('[data-intro-jump]').forEach((el) => {
      el.addEventListener('click', () => {
        this.introIndex = Number(el.dataset.introJump);
        this._applyIntroStep(true);
      });
    });

    this.panelContent.querySelector('[data-intro-prev]')?.addEventListener('click', () => {
      if (this.introIndex > 0) {
        this.introIndex--;
        this._applyIntroStep(true);
      }
    });

    this.panelContent.querySelector('[data-intro-next]')?.addEventListener('click', () => {
      if (this.introIndex < this._getIntroSteps().length - 1) {
        this.introIndex++;
        this._applyIntroStep(true);
      }
    });

    this.panelContent.querySelectorAll('[data-goto-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        this.setMode(el.dataset.gotoMode, {
          animateCamera: true,
          fromUserGesture: true
        });
      });
    });
  }

  // =========================================================================
  // MOD 2: GÜNLÜK HAYAT (AKTİVİTE DİORAMASI <-> BEYNİN İÇİNE DALIŞ!)
  // =========================================================================

  _getCurrentScenario() {
    const list = this._getScenariosData();
    return list.find((s) => s.id === this.scenarioId) || list[0];
  }

  _selectScenario(
    scenarioId,
    { useDefaultGender = true, fromUserGesture = false, immediateSwitch = false } = {}
  ) {
    this._stopBreathingExercise();
    this.scenarioId = scenarioId;
    this.scenarioStepIndex = 0;

    const scenario = this._getCurrentScenario();
    if (useDefaultGender && scenario.defaultGender) {
      this.characterGender = scenario.defaultGender;
    }

    this.diorama.setGender(this.characterGender);
    this.diorama.setScenario(scenario.id);

    // Müzik senaryosunda canlı Web Audio ritmini başlat
    if (scenario.hasAudio) {
      if (fromUserGesture && !this.sound.isPlaying) {
        this.sound.start();
      }
    } else {
      this.sound.stop();
    }

    // Yeni aktivite seçilince önce dış sahnede aktiviteyi yapan karakteri göster!
    this.scenarioStage = 'activity';
    this.activeStudyFocus = 'overview';
    this.autoRotate = false;
    this.camera.setAutoRotate(false);
    this._syncCameraZoomProfile();
    this._syncRotateButton();
    this._syncXrayState(false);

    if (!immediateSwitch && this.dive.viewState === 'brain') {
      this.dive.emergeToActivity();
    } else {
      this.dive.showActivityImmediate(true);
    }

    this._renderActiveFlowPill([]);
    this._setFloatingDiveVisible(true, scenario.impactTone === 'negative');
    this._setCanvasHint(i18n.t(scenario.id === 'study' ? 'hintDioramaStudy' : 'hintDiorama'));

    this._renderScenarioPanel();
  }

  /**
   * Karakterin başından beynin içine sinematik dalış başlatır!
   */
  enterScenarioBrain(stepIndex = 0) {
    const scenario = this._getCurrentScenario();
    this.scenarioStage = 'brain';
    this.scenarioStepIndex = stepIndex;
    const step = scenario.steps[stepIndex];

    this._syncCameraZoomProfile();
    this._setFloatingDiveVisible(false);
    this._setCanvasHint(i18n.t('hintInBrain'));

    // Beyin lobu ve etki modunu dalış sırasında hemen hazırla
    this.brainModel.setActiveRegions(step.activeRegions);
    this.brainModel.setEffectMode(step.effectMode || 'normal');
    this.neuralPulse.setPulseMode(scenario.pulseMode || 'harmonic');
    this.neuralPulse.setPathways(step.pulsePaths);
    this._syncXrayState(step.translucentCortex);

    this.autoRotate = scenario.id === 'music';
    this.camera.setAutoRotate(this.autoRotate, 0.25);
    this._syncRotateButton();

    this.dive.diveIntoBrain(step.camera, scenario.accentColor);
    this._renderActiveFlowPill(step.activeRegions);
    this._renderScenarioPanel();
  }

  /**
   * Beynin içinden çıkıp tekrar aktiviteyi yapan 3D karaktere sinematik dönüş!
   */
  returnToScenarioActivity() {
    this._stopBreathingExercise();
    const scenario = this._getCurrentScenario();
    this.scenarioStage = 'activity';
    this.activeStudyFocus = 'overview';

    this.autoRotate = false;
    this.camera.setAutoRotate(false);
    this._syncCameraZoomProfile();
    this._syncRotateButton();
    this._syncXrayState(false);

    this.dive.emergeToActivity();
    this._renderActiveFlowPill([]);
    this._setFloatingDiveVisible(true, scenario.impactTone === 'negative');
    this._setCanvasHint(i18n.t(scenario.id === 'study' ? 'hintDioramaStudy' : 'hintDiorama'));
    this._renderScenarioPanel();
  }

  _applyScenarioBrainStep(animateCamera = true) {
    if (this.dive.isTransitioning()) {
      this.dive.showBrainImmediate();
    }
    const scenario = this._getCurrentScenario();
    const step = scenario.steps[this.scenarioStepIndex];

    this.brainModel.setActiveRegions(step.activeRegions);
    this.brainModel.setEffectMode(step.effectMode || 'normal');
    this.neuralPulse.setPulseMode(scenario.pulseMode || 'harmonic');
    this.neuralPulse.setPathways(step.pulsePaths);
    this._syncXrayState(step.translucentCortex);

    if (animateCamera) {
      this.camera.flyTo(step.camera.position, step.camera.target, 1.0);
    }

    this._renderActiveFlowPill(step.activeRegions);
    this._renderScenarioPanel();
  }

  _renderScenarioPanel() {
    const scenarios = this._getScenariosData();
    const lobes = this._getLobesData();
    const scenario = this._getCurrentScenario();
    const step = scenario.steps[this.scenarioStepIndex];
    const isNegative = scenario.impactTone === 'negative';
    const inBrain = this.scenarioStage === 'brain';

    const tabsHtml = scenarios
      .map(
        (sc) => `
        <button
          type="button"
          class="scenario-pill ${sc.id === scenario.id ? 'is-active' : ''}"
          data-scenario-id="${sc.id}"
        >
          <span class="pill-dot" style="background:${sc.accentColor}"></span>
          <span>${sc.shortTitle}</span>
        </button>
      `
      )
      .join('');

    const toolbarHtml = `
      <div class="activity-toolbar">
        <span class="impact-badge ${isNegative ? 'is-negative' : 'is-positive'}">
          ${scenario.impactLabel}
        </span>
        <div class="gender-switch" role="group" aria-label="${i18n.t('genderAria')}">
          <button type="button" class="gender-btn ${this.characterGender === 'female' ? 'is-active' : ''}" data-gender="female">${i18n.t('genderFemale')}</button>
          <button type="button" class="gender-btn ${this.characterGender === 'male' ? 'is-active' : ''}" data-gender="male">${i18n.t('genderMale')}</button>
        </div>
      </div>
    `;

    const audioWidgetHtml = scenario.hasAudio
      ? `
        <div class="audio-card">
          <div class="audio-header">
            <div>
              <div class="audio-label">${i18n.t('audioLabel')}</div>
              <div class="audio-sub">${i18n.t('audioSub')}</div>
            </div>
            <div class="audio-controls">
              <button type="button" class="btn-chip ${this.sound.isPlaying ? 'is-playing' : ''}" data-audio-toggle>
                ${i18n.t(this.sound.isPlaying ? 'audioPause' : 'audioStart')}
              </button>
              <button type="button" class="btn-chip btn-chip-subtle ${this.sound.isMuted ? 'is-muted' : ''}" data-audio-mute>
                ${i18n.t(this.sound.isMuted ? 'audioUnmute' : 'audioMute')}
              </button>
            </div>
          </div>
          <div class="eq-bars" id="audio-eq-bars" aria-hidden="true">
            ${Array.from({ length: 16 }, () => '<span class="eq-bar"></span>').join('')}
          </div>
        </div>
      `
      : '';

    const timelineHtml = scenario.steps
      .map((st, idx) => {
        const lobe = lobes[st.region];
        const isCurrent = inBrain && idx === this.scenarioStepIndex;
        const isPast = inBrain && idx < this.scenarioStepIndex;
        return `
          <button
            type="button"
            class="timeline-step ${isCurrent ? 'is-active' : ''} ${isPast ? 'is-done' : ''}"
            data-scenario-step="${idx}"
          >
            <span class="timeline-marker">0${idx + 1}</span>
            <span class="timeline-content">
              <span class="timeline-region">${lobe ? lobe.name : ''}</span>
              <span class="timeline-title">${st.title.replace(/^\d+\.\s*/, '')}</span>
            </span>
          </button>
        `;
      })
      .join('');

    const breathingWidgetHtml =
      inBrain && scenario.hasBreathingExercise
        ? `
        <div class="breath-card ${this.breathingActive ? 'is-running' : ''}">
          <div class="breath-visual">
            <div class="breath-ring" id="breath-ring"></div>
            <div class="breath-center">
              <span class="breath-phase" id="breath-phase">4 · 4 · 6</span>
              <span class="breath-counter" id="breath-counter">${i18n.t('breathReady')}</span>
            </div>
          </div>
          <div class="breath-info">
            <div class="breath-title">${i18n.t('breathTitle')}</div>
            <p class="breath-desc">${i18n.t('breathDesc')}</p>
            <button type="button" class="btn btn-primary btn-sm" data-breath-toggle>
              ${i18n.t(this.breathingActive ? 'breathStop' : 'breathStart')}
            </button>
          </div>
        </div>
      `
        : '';

    const studyFocusHtml =
      !inBrain && scenario.id === 'study'
        ? `
        <div class="study-focus-bar" role="group" aria-label="${i18n.t('studyFocusLabel')}">
          <span class="study-focus-label">${i18n.t('studyFocusLabel')}</span>
          <div class="study-focus-pills">
            <button type="button" class="study-focus-btn ${this.activeStudyFocus === 'overview' ? 'is-active' : ''}" data-study-focus="overview">${i18n.t('studyFocusOverview')}</button>
            <button type="button" class="study-focus-btn ${this.activeStudyFocus === 'laptop' ? 'is-active' : ''}" data-study-focus="laptop">${i18n.t('studyFocusLaptop')}</button>
            <button type="button" class="study-focus-btn ${this.activeStudyFocus === 'bookshelf' ? 'is-active' : ''}" data-study-focus="bookshelf">${i18n.t('studyFocusBookshelf')}</button>
          </div>
        </div>
      `
        : '';

    const stageBodyHtml = !inBrain
      ? `
        <div class="activity-stage-box ${isNegative ? 'is-negative' : ''}">
          <p class="activity-caption">${scenario.activityCaption}</p>
          ${studyFocusHtml}
          <button type="button" class="btn btn-primary btn-dive ${isNegative ? 'is-negative' : ''}" data-dive-in>
            ${i18n.t('diveInBtn')}
          </button>
        </div>

        <div class="timeline-list">
          ${timelineHtml}
        </div>
      `
      : `
        <div class="back-to-activity-bar">
          <span>${i18n.t('inBrainBarTitle')}</span>
          <button type="button" class="btn-link" data-dive-out>${i18n.t('backToActivity')}</button>
        </div>

        <div class="timeline-list">
          ${timelineHtml}
        </div>

        <div class="step-detail-box">
          <div class="step-detail-head">
            <span class="step-detail-title">${step.title}</span>
          </div>
          <p class="step-detail-text">${step.text}</p>
          <div class="step-nav-mini">
            <button type="button" class="btn-link" data-step-prev>
              ${this.scenarioStepIndex === 0 ? i18n.t('backToActivity') : i18n.t('prevStep')}
            </button>
            <button type="button" class="btn-link" data-step-next ${
              this.scenarioStepIndex >= scenario.steps.length - 1 ? 'disabled' : ''
            }>${i18n.t('nextStep')}</button>
          </div>
        </div>
      `;

    this.panelContent.innerHTML = `
      <div class="panel-stage animate-enter">
        <div class="scenario-tabs" role="tablist" aria-label="${i18n.t('scenariosNavAria')}">
          ${tabsHtml}
        </div>

        ${toolbarHtml}

        <h2 class="editorial-title editorial-title-sm">${scenario.title}</h2>
        <p class="editorial-lead">${scenario.lead}</p>

        ${audioWidgetHtml}
        ${stageBodyHtml}
        ${breathingWidgetHtml}

        <div class="tip-callout">
          <div class="tip-title">${scenario.dailyTipTitle}</div>
          <p class="tip-body">${scenario.dailyTip}</p>
        </div>
      </div>
    `;

    this._eqBars = Array.from(this.panelContent.querySelectorAll('.eq-bar'));
    this._breathRing = this.panelContent.querySelector('#breath-ring');
    this._breathPhaseText = this.panelContent.querySelector('#breath-phase');
    this._breathCounterText = this.panelContent.querySelector('#breath-counter');

    // Senaryo seçimi
    this.panelContent.querySelectorAll('[data-scenario-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._selectScenario(btn.dataset.scenarioId, {
          useDefaultGender: true,
          fromUserGesture: true
        });
      });
    });

    // Kız / Erkek karakter değiştirici
    this.panelContent.querySelectorAll('[data-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.characterGender = btn.dataset.gender;
        this.diorama.setGender(this.characterGender);
        this.panelContent.querySelectorAll('[data-gender]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.gender === this.characterGender);
        });
      });
    });

    // Beynin içine dalış / Aktiviteye dönüş
    this.panelContent.querySelectorAll('[data-study-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.focusStudyTarget(btn.dataset.studyFocus);
      });
    });

    this.panelContent.querySelector('[data-dive-in]')?.addEventListener('click', () => {
      this.enterScenarioBrain(0);
    });

    this.panelContent.querySelector('[data-dive-out]')?.addEventListener('click', () => {
      this.returnToScenarioActivity();
    });

    // Zaman çizelgesinde herhangi bir aşamaya tıklamak (dışarıdaysa direkt dalış yapar!)
    this.panelContent.querySelectorAll('[data-scenario-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.scenarioStep);
        if (this.scenarioStage === 'activity') {
          this.enterScenarioBrain(idx);
        } else {
          this.scenarioStepIndex = idx;
          this._applyScenarioBrainStep(true);
        }
      });
    });

    this.panelContent.querySelector('[data-step-prev]')?.addEventListener('click', () => {
      if (this.scenarioStepIndex > 0) {
        this.scenarioStepIndex--;
        this._applyScenarioBrainStep(true);
      } else {
        this.returnToScenarioActivity();
      }
    });

    this.panelContent.querySelector('[data-step-next]')?.addEventListener('click', () => {
      if (this.scenarioStepIndex < scenario.steps.length - 1) {
        this.scenarioStepIndex++;
        this._applyScenarioBrainStep(true);
      }
    });

    this.panelContent.querySelector('[data-audio-toggle]')?.addEventListener('click', () => {
      this.sound.togglePlay();
    });

    this.panelContent.querySelector('[data-audio-mute]')?.addEventListener('click', () => {
      this.sound.toggleMute();
    });

    this.panelContent.querySelector('[data-breath-toggle]')?.addEventListener('click', () => {
      if (this.breathingActive) {
        this._stopBreathingExercise();
      } else {
        this._startBreathingExercise();
      }
      const btn = this.panelContent.querySelector('[data-breath-toggle]');
      const card = this.panelContent.querySelector('.breath-card');
      if (btn) btn.textContent = i18n.t(this.breathingActive ? 'breathStop' : 'breathStart');
      if (card) card.classList.toggle('is-running', this.breathingActive);
    });
  }

  _startBreathingExercise() {
    this.breathingActive = true;
    this.breathingElapsed = 0;

    this.brainModel.setActiveRegions(['frontal', 'limbic', 'brainstem']);
    this.brainModel.setEffectMode('calm');
    this.neuralPulse.setPulseMode('vital');
    this.neuralPulse.setPathways([
      ['brainstem', 'frontal'],
      ['frontal', 'limbic']
    ]);
    this._syncXrayState(true);
    this.brainModel.setCalmFactor(0.95);
  }

  _stopBreathingExercise() {
    this.breathingActive = false;
    this.breathingElapsed = 0;
    this.brainModel.setCalmFactor(0);
    this.brainModel.setBreathScaleOffset(0);
    this.neuralPulse.setCalmFactor(0);
    if (this._breathRing) this._breathRing.style.transform = 'scale(0.76)';
    if (this._breathPhaseText) this._breathPhaseText.textContent = '4 · 4 · 6';
    if (this._breathCounterText) this._breathCounterText.textContent = i18n.t('breathReady');
  }

  // =========================================================================
  // MOD 3: LOBLARI KEŞFET (SERBEST 3D İNCELEME)
  // =========================================================================

  _applyExploreLobe(lobeId, animateCamera = true) {
    const lobes = this._getLobesData();
    this.selectedLobeId = lobeId;
    const lobe = lobes[lobeId];
    if (!lobe) return;

    this._setCanvasHint(i18n.t('hintBrain'));

    const isDark = this.getTheme() === 'dark';
    const accent = isDark ? lobe.colorDark : lobe.colorLight;

    this.brainModel.setActiveRegions([lobeId]);
    this.neuralPulse.setPathways([]);
    this._syncXrayState(lobe.needsTranslucentCortex);

    this.autoRotate = false;
    this.camera.setAutoRotate(false);
    this._syncRotateButton();

    if (animateCamera) {
      this.camera.flyTo(lobe.camera.position, lobe.camera.target, 1.05);
    }

    this._renderActiveFlowPill([lobeId]);

    const chipsHtml = LOBES_ORDER.map((id) => {
      const item = lobes[id];
      const dotCol = isDark ? item.colorDark : item.colorLight;
      return `
        <button
          type="button"
          class="lobe-chip ${id === lobeId ? 'is-active' : ''}"
          data-lobe-select="${id}"
        >
          <span class="pill-dot" style="background:${dotCol}"></span>
          <span>${item.shortName || item.name}</span>
        </button>
      `;
    }).join('');

    const functionsHtml = lobe.functions.map((fn) => `<li>${fn}</li>`).join('');

    this.panelContent.innerHTML = `
      <div class="panel-stage animate-enter">
        <div class="explore-hint">${i18n.t('exploreHint')}</div>

        <div class="lobe-chips-grid" role="tablist" aria-label="${i18n.t('exploreRegionsAria')}">
          ${chipsHtml}
        </div>

        <div class="lobe-header">
          <div class="lobe-badge" style="--badge-accent:${accent}">
            <span class="pill-dot" style="background:${accent}"></span>
            <span>${lobe.roleTag}</span>
          </div>
          <h2 class="editorial-title editorial-title-sm">${lobe.name}</h2>
          <div class="latin-name">${lobe.latinName}</div>
        </div>

        <p class="editorial-body">${lobe.summary}</p>

        <div class="detail-section">
          <h3 class="detail-heading">${i18n.t('exploreFunctionsHeading')}</h3>
          <ul class="detail-list">${functionsHtml}</ul>
        </div>

        <div class="detail-section">
          <h3 class="detail-heading">${i18n.t('exploreDailySignHeading')}</h3>
          <p class="detail-para">${lobe.dailySign}</p>
        </div>

        <div class="tip-callout">
          <div class="tip-title">${i18n.t('exploreTipHeading')}</div>
          <p class="tip-body">${lobe.dailyTip}</p>
        </div>
      </div>
    `;

    this.panelContent.querySelectorAll('[data-lobe-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._applyExploreLobe(btn.dataset.lobeSelect, true);
      });
    });
  }

  refreshThemeColors() {
    const isDark = this.getTheme() === 'dark';
    const lobes = this._getLobesData();

    if (this.mode === 'explore') {
      this.panelContent.querySelectorAll('[data-lobe-select]').forEach((btn) => {
        const item = lobes[btn.dataset.lobeSelect];
        const dot = btn.querySelector('.pill-dot');
        if (item && dot) {
          dot.style.background = isDark ? item.colorDark : item.colorLight;
        }
      });
      const activeLobe = lobes[this.selectedLobeId];
      const badgeDot = this.panelContent.querySelector('.lobe-badge .pill-dot');
      if (activeLobe && badgeDot) {
        badgeDot.style.background = isDark ? activeLobe.colorDark : activeLobe.colorLight;
      }
      this._renderActiveFlowPill([this.selectedLobeId]);
    } else if (this.mode === 'scenarios' && this.scenarioStage === 'brain') {
      this._renderActiveFlowPill(
        this._getCurrentScenario().steps[this.scenarioStepIndex].activeRegions
      );
    } else if (this.mode === 'intro') {
      this._renderActiveFlowPill(this._getIntroSteps()[this.introIndex].highlightRegions);
    }
  }

  // =========================================================================
  // YARDIMCI DURUM GÜNCELLEYİCİLER & HER KARE GÜNCELLEMESİ
  // =========================================================================

  _setFloatingDiveVisible(visible, isNegative = false) {
    if (!this.btnDiveFloating) return;
    this.btnDiveFloating.hidden = !visible;
    this.btnDiveFloating.classList.toggle('is-negative', Boolean(isNegative));
  }

  _setCanvasHint(text) {
    if (this.canvasHint) {
      this.canvasHint.textContent = text;
    }
  }

  _syncXrayState(enabled) {
    this.manualXray = Boolean(enabled);
    this.brainModel.setTranslucentCortex(this.manualXray);
    if (this.btnXray) {
      this.btnXray.classList.toggle('is-active', this.manualXray);
      this.btnXray.setAttribute('aria-pressed', String(this.manualXray));
    }
  }

  _syncRotateButton() {
    if (!this.btnRotate) return;
    this.btnRotate.classList.toggle('is-active', this.autoRotate);
    this.btnRotate.setAttribute('aria-pressed', String(this.autoRotate));
  }

  _renderActiveFlowPill(regionIds = []) {
    if (!this.activeFlowPill) return;
    if (!regionIds || !regionIds.length) {
      this.activeFlowPill.classList.remove('is-visible');
      return;
    }

    const isDark = this.getTheme() === 'dark';
    const lobes = this._getLobesData();
    const items = regionIds
      .map((id) => {
        const lobe = lobes[id];
        if (!lobe) return '';
        const col = isDark ? lobe.colorDark : lobe.colorLight;
        return `
          <span class="flow-chip">
            <span class="pill-dot" style="background:${col}"></span>
            <span>${lobe.shortName || lobe.name}</span>
          </span>
        `;
      })
      .filter(Boolean);

    this.activeFlowPill.innerHTML = items.join('<span class="flow-arrow">→</span>');
    this.activeFlowPill.classList.add('is-visible');
  }

  update(delta) {
    // 1. Müzik ekolayzır çubukları
    if (this._eqBars.length && this.mode === 'scenarios' && this.scenarioId === 'music') {
      const bars = this.sound.getSpectrumBars(this._eqBars.length);
      for (let i = 0; i < this._eqBars.length; i++) {
        this._eqBars[i].style.transform = `scaleY(${bars[i].toFixed(3)})`;
      }
    }

    // 2. 4-4-6 Zihin Dinlendirme / Nefes döngüsü
    if (this.breathingActive) {
      this.breathingElapsed += delta;
      const t = this.breathingElapsed % 14;

      let phaseLabel = '';
      let remaining = 0;
      let norm = 0;

      if (t < 4) {
        phaseLabel = i18n.t('breathInhale');
        remaining = Math.ceil(4 - t);
        norm = t / 4;
      } else if (t < 8) {
        phaseLabel = i18n.t('breathHold');
        remaining = Math.ceil(8 - t);
        norm = 1;
      } else {
        phaseLabel = i18n.t('breathExhale');
        remaining = Math.ceil(14 - t);
        norm = 1 - (t - 8) / 6;
      }

      const eased = 0.5 - 0.5 * Math.cos(norm * Math.PI);
      if (this._breathRing) {
        this._breathRing.style.transform = `scale(${(0.72 + eased * 0.36).toFixed(3)})`;
      }
      if (this._breathPhaseText) this._breathPhaseText.textContent = phaseLabel;
      if (this._breathCounterText) {
        this._breathCounterText.textContent = `${remaining} ${i18n.t('breathSecUnit')}`;
      }

      this.brainModel.setBreathScaleOffset(eased * 0.036);
      this.neuralPulse.setCalmFactor(0.85);
    }
  }
}
