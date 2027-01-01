/**
 * activityDiorama.js
 * ------------------------------------------------------------
 * 4 gerçekçi 360° ortamı (5 Vagonlu M2 Metro, Evde Ders, Bolu Gölcük
 * Tabiat Parkı Yürüyüşü, Evde Akşam Reels) ve Kız/Erkek karakterlerini koordine eder.
 *
 * Intel UHD 630 optimizasyonu:
 *  - Sahne başına PointLight oluşturmaz; SceneManager'daki 2 sabit
 *    ortak ışığı günceller (0 shader derleme takılması!).
 *  - Her kare 600 mesh gezen opacity taraması tamamen kaldırıldı;
 *    tüm opak nesneler donanım Early-Z hızlandırmasıyla çizilir.
 */

import * as THREE from 'three';
import { buildStylizedCharacter, setEyeGaze } from './characterBuilder.js?v=v21';
import { disposeObjectResources } from './renderOptimizer.js?v=v1';
import { buildMetroScene } from './dioramas/metroScene.js?v=v44';
import { buildHomeStudyScene } from './dioramas/homeStudyScene.js?v=v34';
import { buildHomeReadingScene } from './dioramas/homeReadingScene.js?v=v17';
import { buildScenicWalkScene } from './dioramas/scenicWalkScene.js?v=v33';
import { buildHomeReelsScene } from './dioramas/homeReelsScene.js?v=v51';
import {
  buildLanguageScene,
  buildMathLogicScene,
  buildChessScene,
  buildExerciseScene,
  buildInstrumentScene,
  buildSleepScene
} from './dioramas/growthScenes.js?v=v29';

// Aynı sahne geometrisini paylaşan takma adları tek kanonik anahtara bağlar
const CANONICAL_SCENE_KEY = {
  reading: 'reading_shared',
  growth_deepReading: 'reading_shared'
};

export class ActivityDiorama {
  constructor(scene, sceneManager, pianoEngine = null, soundEngine = null) {
    this.scene = scene;
    this.sceneManager = sceneManager;
    this.pianoEngine = pianoEngine;
    this.soundEngine = soundEngine;

    this.root = new THREE.Group();
    this.root.position.set(0, -0.82, 0);
    this.root.visible = false;
    this.scene.add(this.root);

    this.activeScenarioId = 'music';
    this.gender = 'female';
    this.opacity = 1.0;
    this.audioEnergy = 0;
    this.theme = 'dark';

    this.characters = {
      female: buildStylizedCharacter('female'),
      male: buildStylizedCharacter('male')
    };
    this.root.add(this.characters.female.root);
    this.root.add(this.characters.male.root);

    // İsteğe bağlı (Lazy) diorama fabrikaları: açılışta 11 sahneyi birden RAM/VRAM'e yığmaz!
    this._sceneFactories = {
      music: buildMetroScene,
      study: buildHomeStudyScene,
      reading_shared: buildHomeReadingScene,
      walk: buildScenicWalkScene,
      reels: buildHomeReelsScene,
      growth_language: buildLanguageScene,
      growth_mathLogic: buildMathLogicScene,
      growth_chess: buildChessScene,
      growth_exercise: buildExerciseScene,
      growth_instrument: buildInstrumentScene,
      growth_sleep: buildSleepScene
    };

    // Aktif + son kullanılan sahneleri tutan LRU havuzu (dahili GPU'larda %65+ VRAM tasarrufu!)
    this._loadedScenes = new Map();
    this._lruOrder = [];
    this.scenes = {};

    this._tmpHeadWorld = new THREE.Vector3();

    this.setGender('female');
    this.setScenario('music');
  }

  _canonicalKey(scenarioId) {
    return CANONICAL_SCENE_KEY[scenarioId] || scenarioId;
  }

  _ensureSceneLoaded(scenarioId) {
    const key = this._canonicalKey(scenarioId);
    let sc = this._loadedScenes.get(key);
    if (!sc) {
      const factory = this._sceneFactories[key];
      if (!factory) return null;
      sc = factory();
      sc.group.visible = false;
      this.root.add(sc.group);
      this._loadedScenes.set(key, sc);

      if (key === 'reading_shared') {
        this.scenes.reading = sc;
        this.scenes.growth_deepReading = sc;
      } else {
        this.scenes[scenarioId] = sc;
      }
    }

    const idx = this._lruOrder.indexOf(key);
    if (idx !== -1) this._lruOrder.splice(idx, 1);
    this._lruOrder.push(key);
    return sc;
  }

  _evictUnusedScenes(activeKey) {
    const limit = Math.max(1, this.sceneManager?.getLruSceneLimit?.() ?? 2);
    while (this._lruOrder.length > limit) {
      const oldestKey = this._lruOrder[0];
      if (oldestKey === activeKey) {
        if (this._lruOrder.length <= 1) break;
        const second = this._lruOrder.splice(1, 1)[0];
        this._disposeSceneByKey(second);
      } else {
        this._lruOrder.shift();
        this._disposeSceneByKey(oldestKey);
      }
    }
  }

  _disposeSceneByKey(key) {
    const sc = this._loadedScenes.get(key);
    if (!sc) return;
    sc.group.visible = false;
    if (sc.group.parent) sc.group.parent.remove(sc.group);
    disposeObjectResources(sc.group);
    this._loadedScenes.delete(key);

    if (key === 'reading_shared') {
      delete this.scenes.reading;
      delete this.scenes.growth_deepReading;
    } else {
      delete this.scenes[key];
    }
  }

  applyQuality() {
    this.sceneManager?.applyQualityToObject?.(this.root);
    this._evictUnusedScenes(this._canonicalKey(this.activeScenarioId));
  }

  setTheme(theme) {
    this.theme = theme;
  }

  setGender(gender) {
    this.gender = gender === 'male' ? 'male' : 'female';
    this._syncCharacterVisibility();
    this._syncAccessories();
  }

  _syncCharacterVisibility() {
    const sc = this.scenes?.[this.activeScenarioId];
    if (sc?.getOverrideCharacter) {
      this.characters.female.root.visible = false;
      this.characters.male.root.visible = false;
      sc.getOverrideCharacter(this.gender);
    } else {
      this.characters.female.root.visible = this.gender === 'female';
      this.characters.male.root.visible = this.gender === 'male';
    }
  }

  setScenario(scenarioId) {
    const key = this._canonicalKey(scenarioId);
    const wasLoaded = this._loadedScenes.has(key);
    const targetScene = this._ensureSceneLoaded(scenarioId);

    this.activeScenarioId = scenarioId;
    const targetGroup = targetScene?.group;
    for (const sc of this._loadedScenes.values()) {
      sc.group.visible = sc.group === targetGroup;
    }
    targetScene?.reset?.();

    Object.values(this.characters).forEach((ch) => {
      ch.parts.leftLeg.foot.rotation.set(0, 0, 0);
      ch.parts.rightLeg.foot.rotation.set(0, 0, 0);
      setEyeGaze(ch, 0, 0, 0);
    });
    this._syncCharacterVisibility();
    this._syncAccessories();
    this._syncDioramaLights();
    this._evictUnusedScenes(key);

    // Yeni oluşturulan sahnenin GPU shader'larını tek sefer önceden derle (ilk karede 0 takılma!)
    if (!wasLoaded && targetScene && this.sceneManager?.renderer) {
      const prevRoot = this.root.visible;
      this.root.visible = true;
      targetScene.group.visible = true;
      this.sceneManager.prewarmShaders();
      this.root.visible = prevRoot;
    }
  }

  _syncDioramaLights() {
    if (!this.sceneManager) return;
    if (!this.root.visible) {
      this.sceneManager.setDioramaLights(null, null, 1.0);
      return;
    }
    const sc = this.scenes[this.activeScenarioId];
    const lightCfg = sc?.lightConfig;
    if (lightCfg) {
      const yOff = this.root.position.y;
      const shift = (c) =>
        c ? { ...c, pos: [c.pos[0], c.pos[1] + yOff, c.pos[2]] } : null;
      this.sceneManager.setDioramaLights(
        shift(lightCfg.a),
        shift(lightCfg.b),
        lightCfg.ambientScale ?? 1.0
      );
    } else {
      this.sceneManager.setDioramaLights(null, null, 1.0);
    }
  }

  setReelsBreakMode(enabled) {
    this.scenes.reels?.setBreakMode?.(Boolean(enabled));
    this._syncAccessories();
  }

  isReelsBreakActive() {
    return Boolean(this.scenes.reels?.isBreakActive?.());
  }

  _syncAccessories() {
    const sc = this.activeScenarioId;
    const isReelsBreak = sc === 'reels' && this.isReelsBreakActive();
    const haloColors = {
      music: '#58B4FF',
      study: '#E58A5E',
      reading: '#B78CE8',
      walk: '#5FB5A6',
      reels: isReelsBreak ? '#5FB5A6' : '#FF4E6B',
      growth_language: '#E9B95F',
      growth_mathLogic: '#6E9CE8',
      growth_chess: '#E58A5E',
      growth_exercise: '#5FB5A6',
      growth_instrument: '#58B4FF',
      growth_deepReading: '#B78CE8',
      growth_sleep: '#8295E8'
    };

    Object.values(this.characters).forEach((ch) => {
      const p = ch.parts;
      p.headphones.visible = sc === 'music' || sc === 'growth_language';
      p.pencil.visible = sc === 'study' || sc === 'growth_mathLogic';
      p.phoneGroup.visible = sc === 'reels' && !isReelsBreak;
      if (p.bookGroup) p.bookGroup.visible = sc === 'reading' || sc === 'growth_deepReading';
      p.neuralHaloMat.color.set(haloColors[sc] || '#E9B95F');
    });

    const activeCh = this.getActiveCharacter();
    if (activeCh?.parts?.neuralHaloMat) {
      activeCh.parts.neuralHaloMat.color.set(haloColors[sc] || '#E9B95F');
    }
  }

  setVisible(visible) {
    this.root.visible = Boolean(visible);
    this._syncDioramaLights();
  }

  setFadeOpacity(alpha) {
    this.opacity = THREE.MathUtils.clamp(alpha, 0, 1);
    this.setVisible(this.opacity > 0.015);
  }

  setAudioEnergy(energy) {
    this.audioEnergy = THREE.MathUtils.clamp(energy, 0, 1);
  }

  getActiveCharacter() {
    const sc = this.scenes?.[this.activeScenarioId];
    if (sc?.getOverrideCharacter) {
      return sc.getOverrideCharacter(this.gender);
    }
    return this.characters[this.gender];
  }

  getHeadWorldPosition(targetVec = this._tmpHeadWorld) {
    const ch = this.getActiveCharacter();
    this.root.updateMatrixWorld(true);
    ch.parts.headCenter.getWorldPosition(targetVec);
    return targetVec;
  }

  getHeadRaycastTarget() {
    if (!this.root.visible) return [];
    return [this.getActiveCharacter().parts.headMesh];
  }

  getInspectableTargets() {
    if (!this.root.visible) return [];
    const sc = this.scenes[this.activeScenarioId];
    return sc?.inspectableTargets || [];
  }

  getZoomProfile() {
    const sc = this.scenes[this.activeScenarioId];
    const raw = sc?.getZoomProfile ? sc.getZoomProfile() : sc?.zoomProfile;
    if (!raw) return null;
    if (!raw.bounds && !raw.targetBounds) return raw;
    const yOff = this.root.position.y;
    const shiftBounds = (b) => b ? ({
      ...b,
      minY: b.minY != null ? b.minY + yOff : undefined,
      maxY: b.maxY != null ? b.maxY + yOff : undefined
    }) : undefined;
    return {
      ...raw,
      bounds: shiftBounds(raw.bounds),
      targetBounds: shiftBounds(raw.targetBounds)
    };
  }

  getFocusPreset(focusId) {
    const sc = this.scenes[this.activeScenarioId];
    const p = sc?.focusPresets?.[focusId];
    if (!p) return null;
    return {
      position: [p.position[0], p.position[1] + this.root.position.y, p.position[2]],
      target: [p.target[0], p.target[1] + this.root.position.y, p.target[2]]
    };
  }

  getCameraPreset() {
    const sc = this.scenes[this.activeScenarioId];
    const p = sc?.getCameraPreset ? sc.getCameraPreset() : sc?.cameraPreset;
    if (!p) {
      return { position: [2.4, 0.9, 2.8], target: [0, 0.25, 0] };
    }
    return {
      position: [p.position[0], p.position[1] + this.root.position.y, p.position[2]],
      target: [p.target[0], p.target[1] + this.root.position.y, p.target[2]]
    };
  }

  /**
   * Açılış yüklemesinde yalnızca o an yüklü aktif diorama + beyin shader'larını
   * 1 karelik ön-derleme için hazırlar (11 sahneyi birden RAM'e yüklemez!).
   */
  forEachScenePrewarm(fn) {
    const prevRoot = this.root.visible;
    const prevStates = Array.from(this._loadedScenes.entries()).map(([k, sc]) => [k, sc.group.visible]);
    this.root.visible = true;
    for (const sc of this._loadedScenes.values()) {
      sc.group.visible = true;
    }
    fn();
    for (const [k, vis] of prevStates) {
      const sc = this._loadedScenes.get(k);
      if (sc) sc.group.visible = vis;
    }
    this.root.visible = prevRoot;
    this._syncDioramaLights();
  }

  update(delta, elapsedTime, camera = null, cameraController = null) {
    if (!this.root.visible) return;

    const ch = this.getActiveCharacter();
    const p = ch.parts;
    const scId = this.activeScenarioId;
    const currentScene = this.scenes[scId];
    const breakBlend = scId === 'reels' ? (currentScene?.getBreakProgress?.() || 0) : 0;

    const haloFreq = scId === 'reels' ? THREE.MathUtils.lerp(7.5, 1.9, breakBlend) : 2.6;
    const haloSpin = scId === 'reels' ? THREE.MathUtils.lerp(1.8, 0.38, breakBlend) : 0.45;
    const haloPulse = 0.5 + 0.5 * Math.sin(elapsedTime * haloFreq);
    p.neuralHalo.scale.setScalar(0.94 + haloPulse * 0.1 + this.audioEnergy * 0.12);
    p.neuralHalo.rotation.z = elapsedTime * haloSpin;
    p.neuralHaloMat.opacity = 0.28 + haloPulse * 0.34;
    if (scId === 'reels') {
      p.neuralHaloMat.color.set('#FF4E6B').lerp(
        this._calmHaloColor || (this._calmHaloColor = new THREE.Color('#5FB5A6')),
        breakBlend
      );
    }

    if (currentScene) {
      const audioSyncState = scId === 'growth_instrument'
        ? (this.pianoEngine?.getActiveNotes?.() || null)
        : scId === 'music'
          ? (this.soundEngine?.getRhythmState?.() || null)
          : null;
      currentScene.update(
        ch,
        delta,
        elapsedTime,
        this.audioEnergy,
        1.0,
        camera,
        this.sceneManager,
        cameraController,
        audioSyncState
      );
    }
  }
}
