/**
 * uiController.js
 * ------------------------------------------------------------
 * 3 ana deneyim modunu yönetir:
 *  1. Beyin Nedir? (4 adımlık giriş)
 *  2. Günlük Hayat (Kız/Erkek 3D karakter dioramaları -> "Beynin İçine Gir"
 *     sinematik dalış -> canlı lob & sinaps etkisi + Müzik / Reels detoks rehberi)
 *  3. Lobları Keşfet (7 anatomik bölgeyi serbestçe inceleme)
 */

import { getBrainIntroSteps } from '../data/brainIntro.js?v=v25';
import { getLobesData, LOBES_ORDER } from '../data/lobesData.js?v=v26';
import { getScenariosData } from '../data/scenariosData.js?v=v31';
import { getBrainGrowthData } from '../data/brainGrowthData.js?v=v5';
import { i18n } from '../i18n/i18n.js?v=v39';

export class UIController {
  constructor({
    brainModel,
    neuralPulse,
    activityDiorama,
    diveTransition,
    cameraController,
    soundEngine,
    pianoEngine = null,
    getTheme
  }) {
    this.brainModel = brainModel;
    this.neuralPulse = neuralPulse;
    this.diorama = activityDiorama;
    this.dive = diveTransition;
    this.camera = cameraController;
    this.sound = soundEngine;
    this.piano = pianoEngine;
    this._pianoManualPause = false;
    this._musicManualPause = false;
    this.getTheme = getTheme;

    this.mode = 'intro';
    this.introIndex = 0;
    this.scenarioId = 'music';
    this.scenarioStage = 'activity'; // 'activity' (dış karakter sahnesi) | 'brain' (beynin içi!)
    this.scenarioStepIndex = 0;
    this.characterGender = 'female';
    this.growthId = 'language';
    this.growthStage = 'activity'; // 'activity' (3D sahne) | 'brain' (beynin içi!)
    this.selectedLobeId = 'frontal';
    this.activeStudyFocus = 'overview';

    this.manualXray = false;
    this.autoRotate = false;

    // 4-4-6 Zihin Sıfırlama / Nefes Egzersizi
    this.breathingActive = false;
    this.breathingElapsed = 0;

    // Reels sahnesinde "Ara Ver · Cama Yaslan" animasyonlu mola durumu
    this.reelsBreakActive = false;

    // Beyin içi yüzen kısa bilgi notu (kullanıcı isterse küçültebilir)
    this.quickNoteCollapsed = false;

    // Mobil alt çekmece durumu: 'collapsed' (tam ekran 3B) | 'half' | 'expanded'
    this.mobileDrawerState = 'half';

    // DOM Referansları
    this.navButtons = Array.from(document.querySelectorAll('[data-mode-btn]'));
    this.panelContent = document.getElementById('panel-content');
    this.activeFlowPill = document.getElementById('active-flow-pill');

    this.quickNoteEl = document.getElementById('brain-quick-note');
    this.quickNoteCard = document.getElementById('bqn-card');
    this.quickNoteDot = document.getElementById('bqn-dot');
    this.quickNoteReopenDot = document.getElementById('bqn-reopen-dot');
    this.quickNoteLabel = document.getElementById('bqn-label');
    this.quickNoteStepCount = document.getElementById('bqn-step-count');
    this.quickNoteText = document.getElementById('bqn-text');
    this.btnQuickNotePrev = document.getElementById('bqn-prev');
    this.btnQuickNoteNext = document.getElementById('bqn-next');
    this.btnQuickNoteClose = document.getElementById('bqn-close');
    this.btnQuickNoteReopen = document.getElementById('bqn-reopen');

    this.btnXray = document.getElementById('btn-xray');
    this.btnRotate = document.getElementById('btn-rotate');
    this.btnReset = document.getElementById('btn-reset');
    this.btnQuickMute = document.getElementById('btn-quick-mute');
    this.btnDiveFloating = document.getElementById('btn-dive-floating');
    this.btnReelsBreakFloating = document.getElementById('btn-reels-break-floating');
    this.btnPanelToggle = document.getElementById('btn-panel-toggle');
    this.panelHandleDot = document.getElementById('panel-handle-dot');
    this.panelHandleTitle = document.getElementById('panel-handle-title');
    this.panelHandleActionText = document.getElementById('panel-handle-action-text');
    this.sidePanel = document.getElementById('side-panel');
    this.canvasHint = document.querySelector('.canvas-hint');
    this.mobileActiveModeEl = document.getElementById('mobile-active-mode');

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

  _getGrowthData() {
    return getBrainGrowthData(i18n.getLang());
  }

  _getCurrentGrowthItem() {
    const list = this._getGrowthData();
    return list.find((g) => g.id === this.growthId) || list[0];
  }

  _syncMobileActiveModeLabel() {
    if (!this.mobileActiveModeEl) return;
    const keyMap = {
      intro: 'navIntro',
      explore: 'navExplore',
      scenarios: 'navScenarios',
      growth: 'navGrowth'
    };
    this.mobileActiveModeEl.textContent = i18n.t(keyMap[this.mode] || 'navIntro');
  }

  _renderEvidenceAndRefsHtml({ evidenceLevel = null, evidenceNote = '', references = [] } = {}) {
    if (!evidenceLevel && (!references || !references.length)) return '';
    const isStrong = evidenceLevel === 'strong';
    const badgeHtml = evidenceLevel
      ? `<span class="evidence-badge ${isStrong ? 'is-strong' : 'is-mixed'}">${i18n.t(
          isStrong ? 'evidenceStrong' : 'evidenceMixed'
        )}</span>`
      : '';
    const noteHtml = evidenceNote ? `<p class="evidence-note">${evidenceNote}</p>` : '';
    const refsHtml =
      references && references.length
        ? `
          <details class="ref-details">
            <summary class="ref-summary">${i18n.t('referencesSummary', { count: references.length })}</summary>
            <ul class="ref-list">
              ${references
                .map(
                  (r) => `
                  <li class="ref-item">
                    <span class="ref-authors">${r.authors} (${r.year}).</span>
                    <span class="ref-title">${r.title}.</span>
                    <span class="ref-journal"><em>${r.journal}</em>.</span>
                    ${
                      r.doi
                        ? `<a class="ref-doi" href="https://doi.org/${r.doi}" target="_blank" rel="noopener noreferrer">DOI: ${r.doi} ↗</a>`
                        : ''
                    }
                  </li>
                `
                )
                .join('')}
            </ul>
          </details>
        `
        : '';

    return `
      <div class="evidence-card">
        <div class="evidence-head">
          <span class="evidence-heading">${i18n.t('referencesTitle')}</span>
          ${badgeHtml}
        </div>
        ${noteHtml}
        ${refsHtml}
      </div>
    `;
  }

  _refreshLanguage() {
    // Ses butonlarını güncelle
    this._syncHudMuteButton();
    this._syncMobileActiveModeLabel();

    // Aktif modu kamerayı oynatmadan yeniden çiz
    if (this.mode === 'intro') {
      this._applyIntroStep(false);
    } else if (this.mode === 'scenarios') {
      if (this.scenarioStage === 'activity') {
        this._setCanvasHint(i18n.t(this._getActivityHintKey()));
        this._renderActiveFlowPill([]);
        this._syncFloatingActionButtons();
      } else {
        this._setCanvasHint(i18n.t('hintInBrain'));
        const scenario = this._getEffectiveScenario();
        const step = scenario.steps[this.scenarioStepIndex];
        this._renderActiveFlowPill(step.activeRegions);
      }
      this._renderScenarioPanel();
    } else if (this.mode === 'growth') {
      if (this.growthStage === 'activity') {
        this._setCanvasHint(i18n.t('hintGrowthDiorama'));
        this._renderActiveFlowPill([]);
        this._syncFloatingActionButtons();
        this._renderGrowthPanel();
      } else {
        this._applyGrowthBrainView(false);
      }
    } else if (this.mode === 'explore') {
      this._applyExploreLobe(this.selectedLobeId, false);
    }
    this._renderQuickBrainNote();
    this._syncMobileHandleMeta();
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
        if (this.mode === 'growth' && this.growthStage === 'activity') {
          this.enterGrowthBrain();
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
        if (this.isViewingActivityDiorama()) {
          this.activeStudyFocus = 'overview';
          const preset = this.diorama.getCameraPreset();
          this.camera.flyTo(preset.position, preset.target, 0.85);
        } else {
          this.camera.flyToPreset('hero', 0.9);
        }
      });
    }

    if (this.btnQuickMute) {
      this.btnQuickMute.addEventListener('click', () => {
        if (this.mode === 'growth' && this.growthId === 'instrument' && this.piano?.isPlaying) {
          this.piano.toggleMute();
        } else {
          this.sound.toggleMute();
        }
      });
    }

    if (this.btnDiveFloating) {
      this.btnDiveFloating.addEventListener('click', () => {
        if (this.mode === 'scenarios' && this.scenarioStage === 'activity') {
          this.enterScenarioBrain(0);
        } else if (this.mode === 'growth' && this.growthStage === 'activity') {
          this.enterGrowthBrain();
        }
      });
    }

    if (this.btnReelsBreakFloating) {
      this.btnReelsBreakFloating.addEventListener('click', () => {
        if (this.mode === 'scenarios' && this.scenarioId === 'reels') {
          this.toggleReelsBreak();
        }
      });
    }

    if (this.btnQuickNotePrev) {
      this.btnQuickNotePrev.addEventListener('click', () => {
        if (
          this.mode === 'scenarios' &&
          this.scenarioStage === 'brain' &&
          !this.breathingActive &&
          this.scenarioStepIndex > 0
        ) {
          this.scenarioStepIndex--;
          this._applyScenarioBrainStep(true);
        } else if (this.mode === 'growth' && this.growthStage === 'brain') {
          const list = this._getGrowthData();
          const idx = list.findIndex((g) => g.id === this.growthId);
          if (idx > 0) {
            this.growthId = list[idx - 1].id;
            this._pianoManualPause = false;
            this.diorama.setScenario(`growth_${this.growthId}`);
            this._syncPianoPlayback();
            this._applyGrowthBrainView(true);
          }
        }
      });
    }

    if (this.btnQuickNoteNext) {
      this.btnQuickNoteNext.addEventListener('click', () => {
        if (this.mode === 'scenarios' && this.scenarioStage === 'brain' && !this.breathingActive) {
          const scenario = this._getEffectiveScenario();
          if (this.scenarioStepIndex < scenario.steps.length - 1) {
            this.scenarioStepIndex++;
            this._applyScenarioBrainStep(true);
          }
        } else if (this.mode === 'growth' && this.growthStage === 'brain') {
          const list = this._getGrowthData();
          const idx = list.findIndex((g) => g.id === this.growthId);
          if (idx >= 0 && idx < list.length - 1) {
            this.growthId = list[idx + 1].id;
            this._pianoManualPause = false;
            this.diorama.setScenario(`growth_${this.growthId}`);
            this._syncPianoPlayback();
            this._applyGrowthBrainView(true);
          }
        }
      });
    }

    if (this.btnQuickNoteClose) {
      this.btnQuickNoteClose.addEventListener('click', () => {
        this.quickNoteCollapsed = true;
        this._renderQuickBrainNote();
      });
    }

    if (this.btnQuickNoteReopen) {
      this.btnQuickNoteReopen.addEventListener('click', () => {
        this.quickNoteCollapsed = false;
        this._renderQuickBrainNote();
      });
    }

    if (this.btnPanelToggle && this.sidePanel) {
      const COLLAPSED_BAR_H = 54;
      let dragActive = false;
      let hasDragged = false;
      let suppressNextClick = false;
      let startY = 0;
      let startTs = 0;
      let startState = 'half';
      let baseOffset = 0;
      let maxOffset = 0;
      let lastDy = 0;

      this.btnPanelToggle.addEventListener('click', () => {
        if (suppressNextClick) {
          suppressNextClick = false;
          return;
        }
        const nextState = this.mobileDrawerState === 'collapsed' ? 'half' : 'collapsed';
        this._setMobileDrawerState(nextState);
      });

      // Mobilde tutamacı parmakla canlı 1:1 sürükleme (aşağı indir / yukarı aç / genişlet)
      this.btnPanelToggle.addEventListener('pointerdown', (e) => {
        if (!this._isMobilePortrait()) return;
        dragActive = true;
        hasDragged = false;
        startY = e.clientY;
        startTs = performance.now();
        startState = this.mobileDrawerState;
        lastDy = 0;

        const rect = this.sidePanel.getBoundingClientRect();
        maxOffset = Math.max(0, rect.height - COLLAPSED_BAR_H);
        baseOffset = startState === 'collapsed' ? maxOffset : 0;

        try {
          this.btnPanelToggle.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      });

      this.btnPanelToggle.addEventListener('pointermove', (e) => {
        if (!dragActive) return;
        const dy = e.clientY - startY;
        lastDy = dy;

        if (!hasDragged && Math.abs(dy) > 6) {
          hasDragged = true;
          this.sidePanel.classList.add('is-dragging');
        }
        if (!hasDragged) return;

        let targetY = baseOffset + dy;
        if (targetY < 0) {
          // Yukarı doğru yumuşak esneme (genişletme ipucu)
          targetY = Math.max(-56, targetY * 0.42);
        } else if (targetY > maxOffset) {
          targetY = maxOffset + Math.min(14, (targetY - maxOffset) * 0.25);
        }
        this.sidePanel.style.transform = `translate3d(0, ${targetY.toFixed(1)}px, 0)`;
      });

      const finishDrag = (e) => {
        if (!dragActive) return;
        dragActive = false;
        this.sidePanel.classList.remove('is-dragging');
        this.sidePanel.style.transform = '';

        try {
          if (this.btnPanelToggle.hasPointerCapture?.(e.pointerId)) {
            this.btnPanelToggle.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }

        if (!hasDragged) return;
        suppressNextClick = true;
        window.setTimeout(() => {
          suppressNextClick = false;
        }, 220);

        const dt = Math.max(16, performance.now() - startTs);
        const vy = lastDy / dt; // px/ms

        let nextState = startState;
        if (startState === 'collapsed') {
          if (lastDy < -160 || vy < -0.95) nextState = 'expanded';
          else if (lastDy < -34 || vy < -0.32) nextState = 'half';
        } else if (startState === 'half') {
          if (lastDy > 36 || vy > 0.32) nextState = 'collapsed';
          else if (lastDy < -42 || vy < -0.38) nextState = 'expanded';
        } else if (startState === 'expanded') {
          if (lastDy > 140 || vy > 0.65) nextState = 'collapsed';
          else if (lastDy > 38 || vy > 0.3) nextState = 'half';
        }
        this._setMobileDrawerState(nextState);
      };

      this.btnPanelToggle.addEventListener('pointerup', finishDrag);
      this.btnPanelToggle.addEventListener('pointercancel', finishDrag);

      // Panel en üstteyken içerikten aşağı çekerek kapatabilme kolaylığı
      if (this.panelContent) {
        let touchStartY = null;
        let touchStartX = null;
        this.panelContent.addEventListener(
          'touchstart',
          (e) => {
            if (!this._isMobilePortrait() || e.touches.length !== 1) return;
            if (this.panelContent.scrollTop <= 1) {
              touchStartY = e.touches[0].clientY;
              touchStartX = e.touches[0].clientX;
            } else {
              touchStartY = null;
            }
          },
          { passive: true }
        );
        this.panelContent.addEventListener(
          'touchend',
          (e) => {
            if (touchStartY === null || !e.changedTouches.length) return;
            const dy = e.changedTouches[0].clientY - touchStartY;
            const dx = e.changedTouches[0].clientX - touchStartX;
            touchStartY = null;
            touchStartX = null;
            if (this.panelContent.scrollTop <= 1 && dy > 52 && Math.abs(dy) > Math.abs(dx) * 1.4) {
              const nextState = this.mobileDrawerState === 'expanded' ? 'half' : 'collapsed';
              this._setMobileDrawerState(nextState);
            }
          },
          { passive: true }
        );
      }

      window.addEventListener('resize', () => {
        if (!this._isMobilePortrait()) {
          this.sidePanel.classList.remove('is-dragging');
          this.sidePanel.style.transform = '';
        }
      });
    }

    // Klavye ok tuşları (sunumda kolay ilerleme)
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (document.getElementById('welcome-modal')?.classList.contains('is-visible')) return;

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
        const scenario = this._getEffectiveScenario();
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
      } else if (this.mode === 'growth') {
        const list = this._getGrowthData();
        const idx = list.findIndex((g) => g.id === this.growthId);
        if (this.growthStage === 'activity' && e.key === 'ArrowRight') {
          this.enterGrowthBrain();
        } else if (this.growthStage === 'brain') {
          if (e.key === 'ArrowRight' && idx >= 0 && idx < list.length - 1) {
            this.growthId = list[idx + 1].id;
            this._pianoManualPause = false;
            this.diorama.setScenario(`growth_${this.growthId}`);
            this._syncPianoPlayback();
            this._applyGrowthBrainView(true);
          } else if (e.key === 'ArrowLeft') {
            if (idx > 0) {
              this.growthId = list[idx - 1].id;
              this._pianoManualPause = false;
              this.diorama.setScenario(`growth_${this.growthId}`);
              this._syncPianoPlayback();
              this._applyGrowthBrainView(true);
            } else {
              this.returnToGrowthActivity();
            }
          }
        }
      }
    });
  }

  _syncHudMuteButton() {
    if (!this.btnQuickMute) return;
    const pianoActive = Boolean(this.piano?.isPlaying && this.mode === 'growth' && this.growthId === 'instrument');
    const soundActive = Boolean(this.sound?.isPlaying);
    const anyPlaying = pianoActive || soundActive;
    const isMuted = pianoActive ? this.piano.isMuted : this.sound.isMuted;

    this.btnQuickMute.hidden = !anyPlaying;
    this.btnQuickMute.classList.toggle('is-muted', isMuted);
    this.btnQuickMute.setAttribute(
      'aria-label',
      i18n.t(isMuted ? 'hudSoundUnmuteAria' : 'hudSoundMuteAria')
    );
    const txt = this.btnQuickMute.querySelector('span');
    if (txt) txt.textContent = i18n.t(isMuted ? 'hudSoundMuted' : 'hudSoundOn');
  }

  _syncPianoPlayback() {
    if (!this.piano) return;
    const inInstrument = this.mode === 'growth' && this.growthId === 'instrument';
    if (inInstrument) {
      if (!this._pianoManualPause) {
        this.piano.resume();
      }
    } else {
      // Başka bölüme geçince Beethoven Moonlight Sonata kaldığı notayı saklayarak duraklar!
      this.piano.pause();
    }
    this._syncHudMuteButton();
  }

  _bindSoundEvents() {
    this.sound.onChange(({ isPlaying, isMuted }) => {
      this._syncHudMuteButton();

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

    this.piano?.onChange(({ isPlaying, isMuted, measure, totalMeasures }) => {
      this._syncHudMuteButton();

      const pToggle = this.panelContent.querySelector('[data-piano-toggle]');
      if (pToggle) {
        pToggle.textContent = i18n.t(isPlaying ? 'pianoPause' : 'pianoPlay');
        pToggle.classList.toggle('is-playing', isPlaying);
      }
      const pMute = this.panelContent.querySelector('[data-piano-mute]');
      if (pMute) {
        pMute.textContent = i18n.t(isMuted ? 'audioUnmute' : 'audioMute');
        pMute.classList.toggle('is-muted', isMuted);
      }
      const pMeasure = this.panelContent.querySelector('[data-piano-measure]');
      if (pMeasure) {
        pMeasure.textContent = i18n.t('pianoMeasure', { cur: measure, total: totalMeasures });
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
    if (newMode !== 'growth') {
      this.piano?.pause();
      this._syncHudMuteButton();
    }

    this.navButtons.forEach((btn) => {
      const active = btn.dataset.modeBtn === newMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    this._syncMobileActiveModeLabel();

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
      this._renderQuickBrainNote();
    } else if (newMode === 'scenarios') {
      this._selectScenario(this.scenarioId, {
        useDefaultGender: false,
        fromUserGesture,
        immediateSwitch: true
      });
    } else if (newMode === 'growth') {
      this._selectGrowthActivity(this.growthId, { immediateSwitch: true });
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
      this._renderQuickBrainNote();
    }
  }

  /**
   * 3D sahnede bir loba tıklandığında çağrılır.
   */
  handleRegionClick(regionId) {
    if (!this._getLobesData()[regionId]) return;
    const wasInExplore = this.mode === 'explore';
    this.selectedLobeId = regionId;
    if (!wasInExplore) {
      this.setMode('explore', { animateCamera: true });
    } else {
      this._applyExploreLobe(regionId, true);
    }

    // Mobilde kullanıcı lobları tam ekran görmek için paneli aşağı indirdiyse
    // yeni loba tıklayınca paneli zorla yüzüne açma; alttaki çubuğu güncelle!
    const isMobile = window.innerWidth <= 767;
    if (!isMobile || !wasInExplore) {
      if (this.mobileDrawerState === 'collapsed') {
        this._setMobileDrawerState('half');
      }
    }
  }

  /**
   * Aktivite dioraması izlenirken doğrudan karakterin başına tıklandığında
   * sinematik şekilde beynin içine dalar!
   */
  handleCharacterHeadClick() {
    if (this.mode === 'scenarios' && this.scenarioStage === 'activity') {
      this.enterScenarioBrain(0);
    } else if (this.mode === 'growth' && this.growthStage === 'activity') {
      this.enterGrowthBrain();
    }
  }

  isViewingActivityDiorama() {
    return (
      (this.mode === 'scenarios' && this.scenarioStage === 'activity') ||
      (this.mode === 'growth' && this.growthStage === 'activity')
    );
  }

  _syncCameraZoomProfile() {
    if (this.isViewingActivityDiorama()) {
      const profile = this.diorama.getZoomProfile?.();
      this.camera.setZoomProfile(profile || {});
    } else {
      this.camera.setZoomProfile();
    }
  }

  focusStudyTarget(focusId) {
    if (!this.isViewingActivityDiorama()) return;
    const nextFocus = focusId === 'overview' || this.activeStudyFocus === focusId ? 'overview' : focusId;
    const preset = this.diorama.getFocusPreset?.(nextFocus);
    if (!preset) return;
    this.activeStudyFocus = nextFocus;
    this.camera.flyTo(preset.position, preset.target, 0.85);
    this.panelContent.querySelectorAll('[data-study-focus]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.studyFocus === this.activeStudyFocus);
    });
    if (this._isMobilePortrait() && nextFocus !== 'overview') {
      this._setMobileDrawerState('collapsed');
    }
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
    this._syncMobileHandleMeta();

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

        ${this._renderEvidenceAndRefsHtml({ references: step.references })}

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

  _getEffectiveScenario(scenario = this._getCurrentScenario()) {
    if (scenario?.id === 'reels' && this.reelsBreakActive && scenario.breakMode) {
      return {
        ...scenario,
        ...scenario.breakMode
      };
    }
    return scenario;
  }

  _getActivityHintKey() {
    if (this.scenarioId === 'study') return 'hintDioramaStudy';
    if (this.scenarioId === 'reading') return 'hintDioramaReading';
    if (this.scenarioId === 'reels') {
      return this.reelsBreakActive ? 'hintDioramaReelsBreak' : 'hintDioramaReels';
    }
    return 'hintDiorama';
  }

  toggleReelsBreak(forceValue = null) {
    if (this.mode !== 'scenarios' || this.scenarioId !== 'reels') return;
    const next = forceValue === null ? !this.reelsBreakActive : Boolean(forceValue);
    if (this.reelsBreakActive === next) return;

    this.reelsBreakActive = next;
    this.diorama.setReelsBreakMode(this.reelsBreakActive);

    if (this.scenarioStage === 'activity') {
      this._syncCameraZoomProfile();
      // homeReelsScene içindeki yürüyüş-senkronize balkon kamera takibinin her seferinde güvenilir devreye girmesi için
      // eski geçiş ve olası tıklama kaynaklı etkileşim kilidini temizle!
      this.camera.cancelFlight?.();
      this.camera._userInteracting = false;
      this._syncFloatingActionButtons();
      this._setCanvasHint(i18n.t(this._getActivityHintKey()));
      this._renderScenarioPanel();
      if (this._isMobilePortrait() && this.reelsBreakActive) {
        this._setMobileDrawerState('collapsed');
      }
    } else {
      if (this.breathingActive) {
        this._stopBreathingExercise();
      }
      this.scenarioStepIndex = 0;
      this.quickNoteCollapsed = false;
      this._applyScenarioBrainStep(true);
    }
  }

  _selectScenario(
    scenarioId,
    { useDefaultGender = true, fromUserGesture = false, immediateSwitch = false } = {}
  ) {
    this._stopBreathingExercise();
    this.scenarioId = scenarioId;
    this.scenarioStepIndex = 0;
    this.reelsBreakActive = false;

    const scenario = this._getCurrentScenario();
    if (useDefaultGender && scenario.defaultGender) {
      this.characterGender = scenario.defaultGender;
    }

    this.diorama.setGender(this.characterGender);
    this.diorama.setScenario(scenario.id);
    this.diorama.setReelsBreakMode(false);

    // Müzik senaryosunda sakin 72 BPM canlı Web Audio ritmini başlat (elle duraklatılmadıysa devam eder)
    if (scenario.hasAudio) {
      if (fromUserGesture && !this._musicManualPause && !this.sound.isPlaying) {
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
    this._syncFloatingActionButtons();
    this._setCanvasHint(i18n.t(this._getActivityHintKey()));
    this._renderQuickBrainNote();

    this._renderScenarioPanel();
  }

  /**
   * Karakterin başından beynin içine sinematik dalış başlatır!
   */
  enterScenarioBrain(stepIndex = 0) {
    const scenario = this._getEffectiveScenario();
    this.scenarioStage = 'brain';
    this.scenarioStepIndex = Math.min(stepIndex, scenario.steps.length - 1);
    this.quickNoteCollapsed = false;
    const step = scenario.steps[this.scenarioStepIndex];

    this._syncCameraZoomProfile();
    this._setFloatingDiveVisible(false);
    this._setCanvasHint(i18n.t('hintInBrain'));

    // Beyin lobu ve etki modunu dalış sırasında hemen hazırla
    const calmVal = step.calmFactor || 0;
    this.brainModel.setActiveRegions(step.activeRegions);
    this.brainModel.setEffectMode(step.effectMode || 'normal');
    this.brainModel.setCalmFactor(calmVal);
    this.neuralPulse.setPulseMode(scenario.pulseMode || 'harmonic');
    this.neuralPulse.setCalmFactor(calmVal);
    this.neuralPulse.setPathways(step.pulsePaths);
    this._syncXrayState(step.translucentCortex);

    this.autoRotate = scenario.id === 'music';
    this.camera.setAutoRotate(this.autoRotate, 0.25);
    this._syncRotateButton();

    this.dive.diveIntoBrain(step.camera, scenario.accentColor);
    this._renderActiveFlowPill(step.activeRegions);
    this._renderQuickBrainNote();
    this._renderScenarioPanel();
  }

  /**
   * Beynin içinden çıkıp tekrar aktiviteyi yapan 3D karaktere sinematik dönüş!
   */
  returnToScenarioActivity() {
    this._stopBreathingExercise();
    this.scenarioStage = 'activity';
    this.activeStudyFocus = 'overview';

    this.autoRotate = false;
    this.camera.setAutoRotate(false);
    this._syncCameraZoomProfile();
    this._syncRotateButton();
    this._syncXrayState(false);

    this.dive.emergeToActivity();
    this._renderActiveFlowPill([]);
    this._syncFloatingActionButtons();
    this._setCanvasHint(i18n.t(this._getActivityHintKey()));
    this._renderQuickBrainNote();
    this._renderScenarioPanel();
  }

  _applyScenarioBrainStep(animateCamera = true) {
    if (this.breathingActive) {
      this._stopBreathingExercise();
    }
    if (this.dive.isTransitioning()) {
      this.dive.showBrainImmediate();
    }
    const scenario = this._getEffectiveScenario();
    const step = scenario.steps[this.scenarioStepIndex];

    const calmVal = step.calmFactor || 0;
    this.brainModel.setActiveRegions(step.activeRegions);
    this.brainModel.setEffectMode(step.effectMode || 'normal');
    this.brainModel.setCalmFactor(calmVal);
    this.neuralPulse.setPulseMode(scenario.pulseMode || 'harmonic');
    this.neuralPulse.setCalmFactor(calmVal);
    this.neuralPulse.setPathways(step.pulsePaths);
    this._syncXrayState(step.translucentCortex);

    if (animateCamera) {
      this.camera.flyTo(step.camera.position, step.camera.target, 1.0);
    }

    this._renderActiveFlowPill(step.activeRegions);
    this._renderQuickBrainNote();
    this._renderScenarioPanel();
  }

  _renderScenarioPanel() {
    const scenarios = this._getScenariosData();
    const lobes = this._getLobesData();
    const scenario = this._getEffectiveScenario();
    const step = scenario.steps[this.scenarioStepIndex];
    const isNegative = scenario.impactTone === 'negative';
    const inBrain = this.scenarioStage === 'brain';
    const isReels = scenario.id === 'reels';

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

    const reelsBreakActionHtml =
      !inBrain && isReels
        ? `
        <button type="button" class="btn btn-break ${this.reelsBreakActive ? 'is-active' : ''}" data-reels-break>
          ${i18n.t(this.reelsBreakActive ? 'reelsResumeBtn' : 'reelsBreakBtn')}
        </button>
      `
        : '';

    const reelsBrainSwitchHtml =
      inBrain && isReels
        ? `
        <button type="button" class="btn btn-break btn-break-brain ${this.reelsBreakActive ? 'is-active' : ''}" data-reels-break>
          ${i18n.t(this.reelsBreakActive ? 'reelsBackToScrollBrainBtn' : 'reelsBreakBrainBtn')}
        </button>
      `
        : '';

    const stageBodyHtml = !inBrain
      ? `
        <div class="activity-stage-box ${isNegative ? 'is-negative' : ''}">
          <p class="activity-caption">${scenario.activityCaption}</p>
          <div class="activity-stage-actions">
            ${reelsBreakActionHtml}
            <button type="button" class="btn btn-primary btn-dive ${isNegative ? 'is-negative' : ''}" data-dive-in>
              ${i18n.t('diveInBtn')}
            </button>
          </div>
        </div>

        <div class="timeline-list">
          ${timelineHtml}
        </div>
      `
      : `
        <div class="back-to-activity-bar">
          <span>${i18n.t(isReels && this.reelsBreakActive ? 'inBrainBreakBarTitle' : 'inBrainBarTitle')}</span>
          <button type="button" class="btn-link" data-dive-out>${i18n.t('backToActivity')}</button>
        </div>

        ${reelsBrainSwitchHtml}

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

    const studyHotspotsHtml =
      !inBrain && scenario.id === 'study'
        ? `
        <div class="study-hotspots-bar" role="group" aria-label="${i18n.t('studyHotspotsLabel')}">
          <span class="study-hotspots-label">${i18n.t('studyHotspotsLabel')}</span>
          <div class="study-hotspots-row">
            <button type="button" class="study-hotspot-chip ${this.activeStudyFocus === 'overview' ? 'is-active' : ''}" data-study-focus="overview">${i18n.t('studyHotspotOverview')}</button>
            <button type="button" class="study-hotspot-chip ${this.activeStudyFocus === 'laptop' ? 'is-active' : ''}" data-study-focus="laptop">${i18n.t('studyHotspotLaptop')}</button>
            <button type="button" class="study-hotspot-chip ${this.activeStudyFocus === 'bookshelf' ? 'is-active' : ''}" data-study-focus="bookshelf">${i18n.t('studyHotspotBookshelf')}</button>
            <button type="button" class="study-hotspot-chip ${this.activeStudyFocus === 'corkboard' ? 'is-active' : ''}" data-study-focus="corkboard">${i18n.t('studyHotspotCorkboard')}</button>
          </div>
        </div>
      `
        : '';

    this.panelContent.innerHTML = `
      <div class="panel-stage animate-enter">
        <div class="scenario-tabs" role="tablist" aria-label="${i18n.t('scenariosNavAria')}">
          ${tabsHtml}
        </div>

        ${toolbarHtml}

        <h2 class="editorial-title editorial-title-sm">${scenario.title}</h2>
        <p class="editorial-lead">${scenario.lead}</p>

        ${audioWidgetHtml}
        ${studyHotspotsHtml}
        ${stageBodyHtml}
        ${breathingWidgetHtml}

        <div class="tip-callout">
          <div class="tip-title">${scenario.dailyTipTitle}</div>
          <p class="tip-body">${scenario.dailyTip}</p>
        </div>

        ${this._renderEvidenceAndRefsHtml({
          evidenceLevel: scenario.evidenceLevel,
          evidenceNote: scenario.evidenceNote,
          references: scenario.references
        })}
      </div>
    `;

    this._eqBars = Array.from(this.panelContent.querySelectorAll('.eq-bar'));
    this._breathRing = this.panelContent.querySelector('#breath-ring');
    this._breathPhaseText = this.panelContent.querySelector('#breath-phase');
    this._breathCounterText = this.panelContent.querySelector('#breath-counter');
    this._syncMobileHandleMeta();
    this._scrollActiveChipIntoView('.scenario-tabs .scenario-pill.is-active');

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

    this.panelContent.querySelectorAll('[data-study-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.focusStudyTarget(btn.dataset.studyFocus);
      });
    });

    // Beynin içine dalış / Aktiviteye dönüş
    this.panelContent.querySelector('[data-dive-in]')?.addEventListener('click', () => {
      this.enterScenarioBrain(0);
    });

    this.panelContent.querySelector('[data-reels-break]')?.addEventListener('click', () => {
      this.toggleReelsBreak();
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
      if (this.sound.isPlaying) {
        this._musicManualPause = true;
        this.sound.stop();
      } else {
        this._musicManualPause = false;
        this.sound.start();
      }
    });

    this.panelContent.querySelector('[data-audio-mute]')?.addEventListener('click', () => {
      this.sound.toggleMute();
    });

    this.panelContent.querySelector('[data-breath-toggle]')?.addEventListener('click', () => {
      if (this.breathingActive) {
        this._stopBreathingExercise();
        this._applyScenarioBrainStep(false);
        return;
      }
      this._startBreathingExercise();
      const btn = this.panelContent.querySelector('[data-breath-toggle]');
      const card = this.panelContent.querySelector('.breath-card');
      if (btn) btn.textContent = i18n.t(this.breathingActive ? 'breathStop' : 'breathStart');
      if (card) card.classList.toggle('is-running', this.breathingActive);
    });
  }

  _startBreathingExercise() {
    this.breathingActive = true;
    this.breathingElapsed = 0;
    this.quickNoteCollapsed = false;

    this.brainModel.setActiveRegions(['frontal', 'limbic', 'brainstem']);
    this.brainModel.setEffectMode('calm');
    this.neuralPulse.setPulseMode('vital');
    this.neuralPulse.setPathways([
      ['brainstem', 'frontal'],
      ['frontal', 'limbic']
    ]);
    this._syncXrayState(true);
    this.brainModel.setCalmFactor(0.95);
    this._renderQuickBrainNote();
    this._syncMobileHandleMeta();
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
    this._renderQuickBrainNote();
    this._syncMobileHandleMeta();
  }

  // =========================================================================
  // MOD 3: ZİHİN GELİŞİMİ (3B AKTİVİTE DİORAMASI <-> BEYNİN İÇİNE DALIŞ!)
  // =========================================================================

  _selectGrowthActivity(growthId, { immediateSwitch = false, useDefaultGender = true } = {}) {
    const list = this._getGrowthData();
    const item = list.find((g) => g.id === growthId) || list[0];
    if (!item) return;

    this.growthId = item.id;
    this.growthStage = 'activity';
    this._pianoManualPause = false;
    if (useDefaultGender && item.defaultGender) {
      this.characterGender = item.defaultGender;
    }
    this.diorama.setGender(this.characterGender);
    this.diorama.setScenario(`growth_${item.id}`);
    this._syncPianoPlayback();

    this.autoRotate = false;
    this.camera.setAutoRotate(false);
    this._syncCameraZoomProfile();
    this._syncRotateButton();
    this._syncXrayState(false);
    this.brainModel.setHoveredRegion(null);

    if (!immediateSwitch && this.dive.viewState === 'brain') {
      this.dive.emergeToActivity();
    } else {
      this.dive.showActivityImmediate(true);
    }

    this._renderActiveFlowPill([]);
    this._syncFloatingActionButtons();
    this._setCanvasHint(i18n.t('hintGrowthDiorama'));
    this._renderQuickBrainNote();
    this._renderGrowthPanel();
  }

  enterGrowthBrain() {
    const item = this._getCurrentGrowthItem();
    if (!item) return;

    this.growthStage = 'brain';
    this.quickNoteCollapsed = false;

    this._syncCameraZoomProfile();
    this._setFloatingDiveVisible(false);
    this._setCanvasHint(i18n.t('hintGrowth'));

    const calmVal = item.calmFactor || 0;
    this.brainModel.setActiveRegions(item.activeRegions);
    this.brainModel.setEffectMode(item.effectMode || 'harmonic');
    this.brainModel.setCalmFactor(calmVal);
    this.neuralPulse.setPulseMode(item.pulseMode || 'harmonic');
    this.neuralPulse.setCalmFactor(calmVal);
    this.neuralPulse.setPathways(item.pulsePaths);
    this._syncXrayState(Boolean(item.translucentCortex));

    this.autoRotate = false;
    this.camera.setAutoRotate(false);
    this._syncRotateButton();

    this.dive.diveIntoBrain(item.camera, item.accentColor);
    this._renderActiveFlowPill(item.activeRegions);
    this._renderQuickBrainNote();
    this._renderGrowthPanel();
  }

  returnToGrowthActivity() {
    this.growthStage = 'activity';
    this.autoRotate = false;
    this.camera.setAutoRotate(false);
    this._syncCameraZoomProfile();
    this._syncRotateButton();
    this._syncXrayState(false);
    this.brainModel.setCalmFactor(0);
    this.neuralPulse.setCalmFactor(0);

    this.dive.emergeToActivity();
    this._renderActiveFlowPill([]);
    this._syncFloatingActionButtons();
    this._setCanvasHint(i18n.t('hintGrowthDiorama'));
    this._renderQuickBrainNote();
    this._renderGrowthPanel();
  }

  _applyGrowthBrainView(animateCamera = true) {
    if (this.dive.isTransitioning()) {
      this.dive.showBrainImmediate();
    }
    const item = this._getCurrentGrowthItem();
    if (!item) return;

    this._setCanvasHint(i18n.t('hintGrowth'));

    const calmVal = item.calmFactor || 0;
    this.brainModel.setActiveRegions(item.activeRegions);
    this.brainModel.setEffectMode(item.effectMode || 'harmonic');
    this.brainModel.setCalmFactor(calmVal);
    this.neuralPulse.setPulseMode(item.pulseMode || 'harmonic');
    this.neuralPulse.setCalmFactor(calmVal);
    this.neuralPulse.setPathways(item.pulsePaths);
    this._syncXrayState(Boolean(item.translucentCortex));

    if (animateCamera && item.camera) {
      this.camera.flyTo(item.camera.position, item.camera.target, 1.05);
    }

    this._renderActiveFlowPill(item.activeRegions);
    this._renderQuickBrainNote();
    this._renderGrowthPanel();
  }

  _renderGrowthPanel() {
    const list = this._getGrowthData();
    const item = this._getCurrentGrowthItem();
    const lobes = this._getLobesData();
    const isDark = this.getTheme() === 'dark';
    const inBrain = this.growthStage === 'brain';

    const tabsHtml = list
      .map(
        (g) => `
        <button
          type="button"
          class="scenario-pill ${g.id === item.id ? 'is-active' : ''}"
          data-growth-id="${g.id}"
        >
          <span class="pill-dot" style="background:${g.accentColor}"></span>
          <span>${g.shortTitle}</span>
        </button>
      `
      )
      .join('');

    const toolbarHtml = `
      <div class="activity-toolbar">
        <div class="lobe-badge growth-badge" style="margin-bottom:0">
          <span class="pill-dot" style="background:${item.accentColor}"></span>
          <span>${item.badge}</span>
        </div>
        <div class="gender-switch" role="group" aria-label="${i18n.t('genderAria')}">
          <button type="button" class="gender-btn ${this.characterGender === 'female' ? 'is-active' : ''}" data-growth-gender="female">${i18n.t('genderFemale')}</button>
          <button type="button" class="gender-btn ${this.characterGender === 'male' ? 'is-active' : ''}" data-growth-gender="male">${i18n.t('genderMale')}</button>
        </div>
      </div>
    `;

    const regionChipsHtml = item.activeRegions
      .map((rid) => {
        const lobe = lobes[rid];
        if (!lobe) return '';
        const col = isDark ? lobe.colorDark : lobe.colorLight;
        return `
          <button type="button" class="growth-region-pill" data-growth-lobe="${rid}">
            <span class="pill-dot" style="background:${col}"></span>
            <span>${lobe.shortName || lobe.name}</span>
          </button>
        `;
      })
      .join('');

    const effectsHtml = item.effects.map((ef) => `<li>${ef}</li>`).join('');

    const stageActionHtml = !inBrain
      ? `
        <div class="activity-stage-box">
          <button type="button" class="btn btn-primary btn-dive" data-growth-dive-in>
            ${i18n.t('diveInBtn')}
          </button>
        </div>
      `
      : `
        <div class="back-to-activity-bar">
          <span>${i18n.t('inBrainGrowthBarTitle')}</span>
          <button type="button" class="btn-link" data-growth-dive-out>${i18n.t('backToActivity')}</button>
        </div>
      `;

    const pianoCardHtml =
      item.id === 'instrument' && this.piano
        ? `
        <div class="audio-card">
          <div class="audio-header" style="margin-bottom:0">
            <div>
              <div class="audio-label">
                ${i18n.t('pianoLabel')} · <span data-piano-measure>${i18n.t('pianoMeasure', {
                  cur: Math.floor(this.piano.stepIndex / 12) + 1,
                  total: 12
                })}</span>
              </div>
              <div class="audio-sub">${i18n.t('pianoSub')}</div>
            </div>
            <div class="audio-controls">
              <button type="button" class="btn-chip ${this.piano.isPlaying ? 'is-playing' : ''}" data-piano-toggle>
                ${i18n.t(this.piano.isPlaying ? 'pianoPause' : 'pianoPlay')}
              </button>
              <button type="button" class="btn-chip btn-chip-subtle ${this.piano.isMuted ? 'is-muted' : ''}" data-piano-mute>
                ${i18n.t(this.piano.isMuted ? 'audioUnmute' : 'audioMute')}
              </button>
            </div>
          </div>
        </div>
      `
        : '';

    this.panelContent.innerHTML = `
      <div class="panel-stage animate-enter">
        <div class="explore-hint">${i18n.t('growthEyebrow')}</div>

        <div class="growth-tabs" role="tablist" aria-label="${i18n.t('growthNavAria')}">
          ${tabsHtml}
        </div>

        ${toolbarHtml}

        <h2 class="editorial-title editorial-title-sm">${item.title}</h2>
        <p class="editorial-lead">${item.summary}</p>

        ${pianoCardHtml}
        ${stageActionHtml}

        <div class="detail-section">
          <h3 class="detail-heading">${i18n.t('growthRegionsHeading')}</h3>
          <div class="growth-regions-row">${regionChipsHtml}</div>
        </div>

        <div class="detail-section">
          <h3 class="detail-heading">${i18n.t('growthEffectsHeading')}</h3>
          <ul class="detail-list">${effectsHtml}</ul>
        </div>

        <div class="tip-callout">
          <div class="tip-title">${i18n.t('growthTipHeading')}</div>
          <p class="tip-body">${item.practiceTip}</p>
        </div>

        ${this._renderEvidenceAndRefsHtml({
          evidenceLevel: item.evidenceLevel,
          evidenceNote: item.evidenceNote,
          references: item.references
        })}
      </div>
    `;

    this._syncMobileHandleMeta();
    this._scrollActiveChipIntoView('.growth-tabs .scenario-pill.is-active');

    this.panelContent.querySelectorAll('[data-growth-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._selectGrowthActivity(btn.dataset.growthId);
      });
    });

    this.panelContent.querySelectorAll('[data-growth-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.characterGender = btn.dataset.growthGender;
        this.diorama.setGender(this.characterGender);
        this.panelContent.querySelectorAll('[data-growth-gender]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.growthGender === this.characterGender);
        });
      });
    });

    this.panelContent.querySelector('[data-growth-dive-in]')?.addEventListener('click', () => {
      this.enterGrowthBrain();
    });

    this.panelContent.querySelector('[data-growth-dive-out]')?.addEventListener('click', () => {
      this.returnToGrowthActivity();
    });

    this.panelContent.querySelectorAll('[data-growth-lobe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.handleRegionClick(btn.dataset.growthLobe);
      });
    });

    this.panelContent.querySelector('[data-piano-toggle]')?.addEventListener('click', () => {
      if (!this.piano) return;
      if (this.piano.isPlaying) {
        this._pianoManualPause = true;
        this.piano.pause();
      } else {
        this._pianoManualPause = false;
        this.piano.resume();
      }
    });

    this.panelContent.querySelector('[data-piano-mute]')?.addEventListener('click', () => {
      this.piano?.toggleMute();
    });
  }

  // =========================================================================
  // MOD 4: LOBLARI KEŞFET (SERBEST 3D İNCELEME)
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
    this._syncMobileHandleMeta();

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
    this._scrollActiveChipIntoView('.lobe-chips-grid .lobe-chip.is-active');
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
        this._getEffectiveScenario().steps[this.scenarioStepIndex].activeRegions
      );
      this._renderQuickBrainNote();
    } else if (this.mode === 'growth') {
      const item = this._getCurrentGrowthItem();
      this.panelContent.querySelectorAll('[data-growth-lobe]').forEach((btn) => {
        const lobe = lobes[btn.dataset.growthLobe];
        const dot = btn.querySelector('.pill-dot');
        if (lobe && dot) {
          dot.style.background = isDark ? lobe.colorDark : lobe.colorLight;
        }
      });
      if (this.growthStage === 'brain') {
        this._renderActiveFlowPill(item.activeRegions);
      }
      this._renderQuickBrainNote();
    } else if (this.mode === 'intro') {
      this._renderActiveFlowPill(this._getIntroSteps()[this.introIndex].highlightRegions);
    }
    this._syncMobileHandleMeta();
  }

  _isMobilePortrait() {
    if (window.innerWidth > 767) return false;
    if (window.innerHeight <= 500 && window.innerWidth > window.innerHeight) return false;
    return true;
  }

  _scrollActiveChipIntoView(selector) {
    if (window.innerWidth > 767 || !this.panelContent) return;
    const activeEl = this.panelContent.querySelector(selector);
    if (!activeEl) return;
    requestAnimationFrame(() => {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  }

  _setMobileDrawerState(state) {
    const valid = state === 'collapsed' || state === 'expanded' ? state : 'half';
    this.mobileDrawerState = valid;
    const isCollapsed = valid === 'collapsed';
    const isExpanded = valid === 'expanded';

    if (this.sidePanel) {
      this.sidePanel.classList.toggle('is-collapsed', isCollapsed);
      this.sidePanel.classList.toggle('is-expanded', isExpanded);
    }
    if (this.btnPanelToggle) {
      this.btnPanelToggle.setAttribute('aria-expanded', String(!isCollapsed));
    }
    this.camera.setMobileDrawerCollapsed?.(isCollapsed);
    this._syncMobileHandleMeta();
  }

  _syncMobileHandleMeta() {
    if (!this.panelHandleTitle || !this.panelHandleActionText) return;

    const isDark = this.getTheme() === 'dark';
    const isCollapsed = this.mobileDrawerState === 'collapsed';
    let dotColor = 'var(--accent)';
    let titleText = i18n.t('panelHandle');

    if (this.mode === 'explore') {
      const lobe = this._getLobesData()[this.selectedLobeId];
      if (lobe) {
        dotColor = isDark ? lobe.colorDark : lobe.colorLight;
        titleText = lobe.name;
      }
    } else if (this.mode === 'scenarios') {
      const sc = this._getEffectiveScenario();
      if (sc) {
        dotColor = sc.accentColor;
        if (this.scenarioStage === 'brain') {
          const step = sc.steps[this.scenarioStepIndex];
          const lobe = this._getLobesData()[step?.region];
          titleText = lobe ? `${lobe.shortName || lobe.name} · ${this.scenarioStepIndex + 1}/${sc.steps.length}` : sc.shortTitle;
        } else {
          titleText = sc.id === 'reels' && this.reelsBreakActive ? sc.impactLabel.split('·')[1]?.trim() || sc.shortTitle : sc.shortTitle;
        }
      }
    } else if (this.mode === 'growth') {
      const list = this._getGrowthData();
      const idx = list.findIndex((g) => g.id === this.growthId);
      const item = list[idx] || list[0];
      if (item) {
        dotColor = item.accentColor;
        titleText = `${item.shortTitle} · ${idx + 1}/${list.length}`;
      }
    } else if (this.mode === 'intro') {
      const step = this._getIntroSteps()[this.introIndex];
      if (step) {
        titleText = `${step.stepLabel} · ${step.eyebrow}`;
      }
    }

    if (this.panelHandleDot) {
      this.panelHandleDot.style.background = dotColor;
    }
    this.panelHandleTitle.textContent = titleText;
    this.panelHandleActionText.textContent = isCollapsed
      ? i18n.t(this.mode === 'explore' ? 'panelDetailsUp' : 'panelSlideUp')
      : i18n.t('panelSlideDown');
  }

  // =========================================================================
  // YARDIMCI DURUM GÜNCELLEYİCİLER & HER KARE GÜNCELLEMESİ
  // =========================================================================

  _setFloatingDiveVisible(visible, isNegative = false) {
    if (this.btnDiveFloating) {
      this.btnDiveFloating.hidden = !visible;
      this.btnDiveFloating.classList.toggle('is-negative', Boolean(isNegative));
    }
    if (!visible && this.btnReelsBreakFloating) {
      this.btnReelsBreakFloating.hidden = true;
    }
  }

  _syncFloatingActionButtons() {
    const inScenarioActivity = this.mode === 'scenarios' && this.scenarioStage === 'activity';
    const inGrowthActivity = this.mode === 'growth' && this.growthStage === 'activity';
    if (!inScenarioActivity && !inGrowthActivity) {
      this._setFloatingDiveVisible(false);
      return;
    }

    if (inGrowthActivity) {
      this._setFloatingDiveVisible(true, false);
      if (this.btnReelsBreakFloating) this.btnReelsBreakFloating.hidden = true;
      return;
    }

    const scenario = this._getEffectiveScenario();
    this._setFloatingDiveVisible(true, scenario.impactTone === 'negative');

    if (this.btnReelsBreakFloating) {
      const showBreak = this.scenarioId === 'reels';
      this.btnReelsBreakFloating.hidden = !showBreak;
      this.btnReelsBreakFloating.classList.toggle('is-active', this.reelsBreakActive);
      const lbl = this.btnReelsBreakFloating.querySelector('.break-cta-label');
      if (lbl) {
        lbl.textContent = i18n.t(this.reelsBreakActive ? 'reelsResumeBtn' : 'reelsBreakFloatingBtn');
      }
    }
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

  /**
   * Günlük Hayat modunda beynin içine girildiğinde mobil ve masaüstünde
   * göze batmadan okunabilen kısa, özet beyin bilgi notunu günceller.
   */
  _renderQuickBrainNote() {
    if (!this.quickNoteEl) return;

    const inScenarioBrain = this.mode === 'scenarios' && this.scenarioStage === 'brain';
    const inGrowth = this.mode === 'growth' && this.growthStage === 'brain';
    if (!inScenarioBrain && !inGrowth) {
      this.quickNoteEl.hidden = true;
      return;
    }

    const isDark = this.getTheme() === 'dark';
    const lobes = this._getLobesData();

    let accent = 'var(--accent)';
    let label = '';
    let noteHtml = '';
    let isNegative = false;
    let hideNav = false;
    let curIdx = 0;
    let totalCount = 0;

    if (inGrowth) {
      const list = this._getGrowthData();
      curIdx = Math.max(0, list.findIndex((g) => g.id === this.growthId));
      totalCount = list.length;
      const item = list[curIdx] || list[0];
      accent = item.accentColor;
      label = item.shortTitle;
      noteHtml = item.quickNote;
      hideNav = totalCount <= 1;
    } else {
      const scenario = this._getEffectiveScenario();
      const step = scenario.steps[this.scenarioStepIndex];
      const lobe = lobes[step.region];
      curIdx = this.scenarioStepIndex;
      totalCount = scenario.steps.length;

      accent = scenario.accentColor;
      label = scenario.shortTitle;
      noteHtml = step.quickNote || step.text;

      if (this.breathingActive) {
        accent = isDark ? '#5cc4b2' : '#257e72';
        label = i18n.t('quickNoteBreathingLabel');
        noteHtml = i18n.t('quickNoteBreathingText');
        hideNav = true;
      } else {
        isNegative = scenario.impactTone === 'negative';
        if (isNegative) {
          accent = isDark ? '#f06a7a' : '#c83446';
        } else if (lobe) {
          accent = isDark ? lobe.colorDark : lobe.colorLight;
        }
        label = lobe ? lobe.name : scenario.shortTitle;
        hideNav = totalCount <= 1;
      }
    }

    this.quickNoteEl.style.setProperty('--bqn-accent', accent);
    if (this.quickNoteDot) this.quickNoteDot.style.background = accent;
    if (this.quickNoteReopenDot) this.quickNoteReopenDot.style.background = accent;
    if (this.quickNoteLabel) this.quickNoteLabel.textContent = label;
    if (this.quickNoteText) this.quickNoteText.innerHTML = noteHtml;

    if (this.quickNoteStepCount) {
      this.quickNoteStepCount.hidden = hideNav;
      this.quickNoteStepCount.textContent = `${curIdx + 1}/${totalCount}`;
    }
    if (this.btnQuickNotePrev) {
      this.btnQuickNotePrev.hidden = hideNav;
      this.btnQuickNotePrev.disabled = curIdx <= 0;
    }
    if (this.btnQuickNoteNext) {
      this.btnQuickNoteNext.hidden = hideNav;
      this.btnQuickNoteNext.disabled = curIdx >= totalCount - 1;
    }

    if (this.quickNoteCard) {
      this.quickNoteCard.classList.toggle('is-negative', isNegative);
      this.quickNoteCard.hidden = this.quickNoteCollapsed;
    }
    if (this.btnQuickNoteReopen) {
      this.btnQuickNoteReopen.hidden = !this.quickNoteCollapsed;
    }

    this.quickNoteEl.hidden = false;
  }

  update(delta) {
    // 1. Müzik ekolayzır çubukları (gerçek zamanlı Web Audio FFT — ~30 Hz DOM hız sınırlı, duraklatıldığında 0 yazma!)
    if (this._eqBars.length && this.mode === 'scenarios' && this.scenarioId === 'music') {
      if (this.sound.isPlaying) {
        this._eqWasReset = false;
        this._eqAccum = (this._eqAccum || 0) + delta;
        if (this._eqAccum >= 0.032) {
          this._eqAccum = 0;
          const bars = this.sound.getSpectrumBars(this._eqBars.length);
          for (let i = 0; i < this._eqBars.length; i++) {
            this._eqBars[i].style.transform = `scaleY(${bars[i].toFixed(3)})`;
          }
        }
      } else if (!this._eqWasReset) {
        this._eqWasReset = true;
        for (let i = 0; i < this._eqBars.length; i++) {
          this._eqBars[i].style.transform = 'scaleY(0.080)';
        }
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
