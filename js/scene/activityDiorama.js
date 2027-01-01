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
import { buildStylizedCharacter } from './characterBuilder.js?v=v2';
import { buildMetroScene } from './dioramas/metroScene.js?v=v28';
import { buildHomeStudyScene } from './dioramas/homeStudyScene.js?v=v18';
import { buildScenicWalkScene } from './dioramas/scenicWalkScene.js?v=v17';
import { buildHomeReelsScene } from './dioramas/homeReelsScene.js?v=v32';

export class ActivityDiorama {
  constructor(scene, sceneManager) {
    this.scene = scene;
    this.sceneManager = sceneManager;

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

    this.scenes = {
      music: buildMetroScene(),
      study: buildHomeStudyScene(),
      walk: buildScenicWalkScene(),
      reels: buildHomeReelsScene()
    };

    Object.values(this.scenes).forEach((sc) => {
      sc.group.visible = false;
      this.root.add(sc.group);
    });

    this._tmpHeadWorld = new THREE.Vector3();

    this.setGender('female');
    this.setScenario('music');
  }

  setTheme(theme) {
    this.theme = theme;
  }

  setGender(gender) {
    this.gender = gender === 'male' ? 'male' : 'female';
    this.characters.female.root.visible = this.gender === 'female';
    this.characters.male.root.visible = this.gender === 'male';
    this._syncAccessories();
  }

  setScenario(scenarioId) {
    this.activeScenarioId = scenarioId;
    Object.entries(this.scenes).forEach(([id, sc]) => {
      const isCurrent = id === scenarioId;
      sc.group.visible = isCurrent;
      if (isCurrent) sc.reset?.();
    });
    this._syncAccessories();
    this._syncDioramaLights();
  }

  _syncDioramaLights() {
    if (!this.sceneManager) return;
    if (!this.root.visible) {
      this.sceneManager.setDioramaLights(null, null);
      return;
    }
    const sc = this.scenes[this.activeScenarioId];
    const lightCfg = sc?.lightConfig;
    if (lightCfg) {
      const yOff = this.root.position.y;
      const shift = (c) =>
        c ? { ...c, pos: [c.pos[0], c.pos[1] + yOff, c.pos[2]] } : null;
      this.sceneManager.setDioramaLights(shift(lightCfg.a), shift(lightCfg.b));
    } else {
      this.sceneManager.setDioramaLights(null, null);
    }
  }

  _syncAccessories() {
    const sc = this.activeScenarioId;
    const haloColors = {
      music: '#58B4FF',
      study: '#E58A5E',
      walk: '#5FB5A6',
      reels: '#FF4E6B'
    };

    Object.values(this.characters).forEach((ch) => {
      const p = ch.parts;
      p.headphones.visible = sc === 'music';
      p.pencil.visible = sc === 'study';
      p.phoneGroup.visible = sc === 'reels';
      p.neuralHaloMat.color.set(haloColors[sc] || '#E9B95F');
    });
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
    return sc?.zoomProfile || null;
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
   * Açılış yüklemesinde tüm dioramaları 1 karelik shader ön-derlemesi için hazırlar.
   */
  forEachScenePrewarm(fn) {
    const prevRoot = this.root.visible;
    const prevStates = Object.entries(this.scenes).map(([id, sc]) => [id, sc.group.visible]);
    this.root.visible = true;
    Object.values(this.scenes).forEach((sc) => {
      sc.group.visible = true;
    });
    fn();
    prevStates.forEach(([id, vis]) => {
      this.scenes[id].group.visible = vis;
    });
    this.root.visible = prevRoot;
    this._syncDioramaLights();
  }

  update(delta, elapsedTime, camera = null, cameraController = null) {
    if (!this.root.visible) return;

    const ch = this.getActiveCharacter();
    const p = ch.parts;
    const scId = this.activeScenarioId;

    const haloPulse = 0.5 + 0.5 * Math.sin(elapsedTime * (scId === 'reels' ? 7.5 : 2.6));
    p.neuralHalo.scale.setScalar(0.94 + haloPulse * 0.1 + this.audioEnergy * 0.12);
    p.neuralHalo.rotation.z = elapsedTime * (scId === 'reels' ? 1.8 : 0.45);
    p.neuralHaloMat.opacity = 0.28 + haloPulse * 0.34;

    const currentScene = this.scenes[scId];
    if (currentScene) {
      currentScene.update(ch, delta, elapsedTime, this.audioEnergy, 1.0, camera, this.sceneManager, cameraController);
    }
  }
}
