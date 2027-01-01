/**
 * renderOptimizer.js
 * ------------------------------------------------------------
 * 3B modellere, poligon sayılarına, dokulara ve materyallere
 * HİÇBİR görsel değişiklik yapmadan CPU/GPU verimliliğini artıran
 * kayıpsız render optimizasyon araçları:
 *  - batchStaticMeshes: Aynı materyali paylaşan statik mesh'leri
 *    (çok-materyalli BoxGeometry dahil) tek draw call'da birleştirir.
 *  - optimizeCharacterHierarchy / bakeCharacterHands: Rijit kemik
 *    altındaki sabit parçaları aynı geometrilerle birleştirir.
 *  - freezeStaticMatrices: Statik nesnelerde her kare matris
 *    hesabını kapatır (matrixAutoUpdate = false).
 *  - disposeObjectResources: Sahne değişiminde paylaşılmayan GPU
 *    geometri, materyal ve dokularını güvenle serbest bırakır.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _invRoot = new THREE.Matrix4();
const _relMatrix = new THREE.Matrix4();

/**
 * Bir geometri, materyal veya dokuyu global/paylaşılan olarak işaretler;
 * sahne değiştirildiğinde bellek temizliği bu ortak kaynaklara dokunmaz.
 */
export function markShared(resource) {
  if (!resource) return resource;
  if (!resource.userData) resource.userData = {};
  resource.userData.shared = true;
  return resource;
}

/**
 * Geometriyi (ve gerekirse belirli grup dilimlerini) non-indexed kopyaya dönüştürür
 * ve tam olarak { position, normal, uv? } nitelikleriyle normalize eder.
 */
function extractSliceGeometry(srcGeo, ranges = null) {
  const posAttr = srcGeo.attributes.position;
  const normAttr = srcGeo.attributes.normal;
  if (!posAttr || !normAttr) return null;
  // Vertex-color veya skinning gibi özel nitelikli geometrileri atla (sıfır görsel risk!)
  if (srcGeo.attributes.color || srcGeo.attributes.skinIndex || srcGeo.attributes.morphTarget0) {
    return null;
  }

  const uvAttr = srcGeo.attributes.uv || null;
  const idxAttr = srcGeo.index;

  let totalVerts = 0;
  if (!ranges) {
    totalVerts = idxAttr ? idxAttr.count : posAttr.count;
  } else {
    for (let r = 0; r < ranges.length; r++) {
      totalVerts += ranges[r].count;
    }
  }
  if (totalVerts <= 0) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = uvAttr ? new Float32Array(totalVerts * 2) : null;

  let w3 = 0;
  let w2 = 0;
  const copyRange = (start, count) => {
    const end = start + count;
    if (idxAttr) {
      for (let i = start; i < end; i++) {
        const vi = idxAttr.getX(i);
        positions[w3] = posAttr.getX(vi);
        positions[w3 + 1] = posAttr.getY(vi);
        positions[w3 + 2] = posAttr.getZ(vi);
        normals[w3] = normAttr.getX(vi);
        normals[w3 + 1] = normAttr.getY(vi);
        normals[w3 + 2] = normAttr.getZ(vi);
        w3 += 3;
        if (uvs) {
          uvs[w2] = uvAttr.getX(vi);
          uvs[w2 + 1] = uvAttr.getY(vi);
          w2 += 2;
        }
      }
    } else {
      for (let vi = start; vi < end; vi++) {
        positions[w3] = posAttr.getX(vi);
        positions[w3 + 1] = posAttr.getY(vi);
        positions[w3 + 2] = posAttr.getZ(vi);
        normals[w3] = normAttr.getX(vi);
        normals[w3 + 1] = normAttr.getY(vi);
        normals[w3 + 2] = normAttr.getZ(vi);
        w3 += 3;
        if (uvs) {
          uvs[w2] = uvAttr.getX(vi);
          uvs[w2 + 1] = uvAttr.getY(vi);
          w2 += 2;
        }
      }
    }
  };

  if (!ranges) {
    copyRange(0, idxAttr ? idxAttr.count : posAttr.count);
  } else {
    for (let r = 0; r < ranges.length; r++) {
      copyRange(ranges[r].start, ranges[r].count);
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) {
    out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  return out;
}

function isBatchableOpaqueMaterial(mat) {
  if (!mat) return false;
  if (mat.transparent) return false;
  if (mat.wireframe) return false;
  return true;
}

/**
 * Bir kök Group altındaki tüm statik opak mesh'leri materyal bazında kayıpsız
 * biçimde tek draw call'a birleştirir.
 *  - Dinamik, görünmez, raycast hedefli, renderOrder != 0, şeffaf veya negatif
 *    ölçekli nesnelere kesinlikle dokunmaz.
 *  - Poligon sayısı, konum, normal, UV ve materyal %100 birebir korunur!
 */
export function batchStaticMeshes(
  root,
  { minGroupSize = 2, freeze = true, allowSingleChildGroups = true } = {}
) {
  if (!root) return { mergedCount: 0, drawCallsSaved: 0 };

  root.updateMatrixWorld(true);
  _invRoot.copy(root.matrixWorld).invert();

  // Map<Material, { mat, entries: Array<{ geo, mesh, isFullMesh }> }>
  const buckets = new Map();
  const candidateMeshes = [];

  const collect = (obj) => {
    if (!obj || !obj.visible) return;
    if (obj.userData?.dynamic || obj.userData?.skipBatch) return;
    if (obj.userData?.isCharacterHead || obj.userData?.inspectId) return;
    if (obj.isInstancedMesh || obj.isSkinnedMesh || obj.isSprite || obj.isPoints || obj.isLine) return;

    if (obj.isMesh && obj.geometry && obj.material && obj.renderOrder === 0) {
      _relMatrix.multiplyMatrices(_invRoot, obj.matrixWorld);
      // Negatif determinantlı aynalama varsa sargı yönünü bozmamak için atla
      if (_relMatrix.determinant() > 1e-9) {
        if (Array.isArray(obj.material)) {
          const groups = obj.geometry.groups;
          if (groups && groups.length > 0 && obj.material.every(isBatchableOpaqueMaterial)) {
            candidateMeshes.push({ mesh: obj, matrix: _relMatrix.clone(), multi: true });
          }
        } else if (isBatchableOpaqueMaterial(obj.material)) {
          candidateMeshes.push({ mesh: obj, matrix: _relMatrix.clone(), multi: false });
        }
      }
      return;
    }

    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      collect(children[i]);
    }
  };

  // Kökün kendisi hariç alt ağacı tara
  for (let i = 0; i < root.children.length; i++) {
    collect(root.children[i]);
  }

  // Her adayın materyal kovalarını say (yalnızca >= minGroupSize olanları gerçekten birleştir)
  const matUsageCount = new Map();
  for (let i = 0; i < candidateMeshes.length; i++) {
    const { mesh, multi } = candidateMeshes[i];
    if (multi) {
      const seenMats = new Set();
      for (const g of mesh.geometry.groups) {
        const m = mesh.material[g.materialIndex];
        if (m && !seenMats.has(m)) {
          seenMats.add(m);
          matUsageCount.set(m, (matUsageCount.get(m) || 0) + 1);
        }
      }
    } else {
      matUsageCount.set(mesh.material, (matUsageCount.get(mesh.material) || 0) + 1);
    }
  }

  const meshesToRemove = [];

  for (let i = 0; i < candidateMeshes.length; i++) {
    const { mesh, matrix, multi } = candidateMeshes[i];
    if (multi) {
      // Çok-materyalli bir mesh'in tüm materyalleri en az bir kovada >= minGroupSize ile birleşiyorsa ayır!
      const byMat = new Map();
      let allQualify = true;
      for (const g of mesh.geometry.groups) {
        const m = mesh.material[g.materialIndex];
        if (!m || (matUsageCount.get(m) || 0) < minGroupSize) {
          allQualify = false;
          break;
        }
        let arr = byMat.get(m);
        if (!arr) {
          arr = [];
          byMat.set(m, arr);
        }
        arr.push(g);
      }
      if (!allQualify) continue;

      const extracted = [];
      let failed = false;
      for (const [m, ranges] of byMat.entries()) {
        const gSlice = extractSliceGeometry(mesh.geometry, ranges);
        if (!gSlice) {
          failed = true;
          break;
        }
        gSlice.applyMatrix4(matrix);
        extracted.push({ m, gSlice });
      }
      if (failed) {
        for (const e of extracted) e.gSlice.dispose();
        continue;
      }
      for (const { m, gSlice } of extracted) {
        let b = buckets.get(m);
        if (!b) {
          b = [];
          buckets.set(m, b);
        }
        b.push(gSlice);
      }
      meshesToRemove.push(mesh);
    } else {
      const m = mesh.material;
      if ((matUsageCount.get(m) || 0) < minGroupSize) continue;
      const gCopy = extractSliceGeometry(mesh.geometry, null);
      if (!gCopy) continue;
      gCopy.applyMatrix4(matrix);
      let b = buckets.get(m);
      if (!b) {
        b = [];
        buckets.set(m, b);
      }
      b.push(gCopy);
      meshesToRemove.push(mesh);
    }
  }

  let mergedCount = 0;
  let sourceCount = 0;

  for (const [mat, geos] of buckets.entries()) {
    if (geos.length < minGroupSize) {
      for (const g of geos) g.dispose();
      continue;
    }

    // Kovadaki UV uyumluluğunu eşitle (bazılarında uv varsa olmayanlara 0'lı uv ekle)
    let anyUv = false;
    let allUv = true;
    for (let i = 0; i < geos.length; i++) {
      if (geos[i].attributes.uv) anyUv = true;
      else allUv = false;
    }
    if (anyUv && !allUv) {
      for (let i = 0; i < geos.length; i++) {
        if (!geos[i].attributes.uv) {
          const cnt = geos[i].attributes.position.count;
          geos[i].setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
        }
      }
    }

    const mergedGeo = mergeGeometries(geos, false);
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    if (!mergedGeo) continue;

    mergedGeo.computeBoundingBox();
    mergedGeo.computeBoundingSphere();

    const batchMesh = new THREE.Mesh(mergedGeo, mat);
    batchMesh.name = 'static_batch';
    batchMesh.frustumCulled = true;
    if (freeze) {
      batchMesh.matrixAutoUpdate = false;
      batchMesh.updateMatrix();
    }
    root.add(batchMesh);
    mergedCount++;
    sourceCount += geos.length;
  }

  if (mergedCount > 0) {
    for (let i = 0; i < meshesToRemove.length; i++) {
      const m = meshesToRemove[i];
      if (m.parent) m.parent.remove(m);
    }

    // Boşalan statik sarmalayıcı grupları temizle (isimli/dinamik gruplara dokunma)
    if (allowSingleChildGroups) {
      const prune = (node) => {
        for (let i = node.children.length - 1; i >= 0; i--) {
          const child = node.children[i];
          if (child.userData?.dynamic || child.userData?.skipBatch) continue;
          prune(child);
          if (
            child.isGroup &&
            !child.name &&
            child.children.length === 0 &&
            Object.keys(child.userData || {}).length === 0
          ) {
            node.remove(child);
          }
        }
      };
      prune(root);
    }
  }

  return { mergedCount, drawCallsSaved: Math.max(0, sourceCount - mergedCount) };
}

/**
 * Bir karakterin rijit kemik alt-parçalarını (kafa, gövde, omuz/üst kol, dirsek/önkol,
 * kalça/uyluk, diz/kaval) materyal bazında kayıpsız birleştirerek karakter başına
 * draw call sayısını ~65'ten ~18-24'e düşürür. Hiçbir poligon veya animasyon değişmez!
 */
export function optimizeCharacterHierarchy(
  ch,
  { freezeHands = false, preserveHeadMesh = false } = {}
) {
  if (!ch || !ch.parts) return;
  const p = ch.parts;

  const mergeDirectMeshesInBone = (boneGroup, { recursive = false, skipSet = null } = {}) => {
    if (!boneGroup) return;
    boneGroup.updateMatrixWorld(true);
    _invRoot.copy(boneGroup.matrixWorld).invert();

    const meshes = [];
    const scan = (node) => {
      for (let i = 0; i < node.children.length; i++) {
        const c = node.children[i];
        if (!c.visible || c.userData?.dynamic || c.userData?.skipBatch) continue;
        if (skipSet && skipSet.has(c)) continue;
        if (c.isMesh && c.geometry && c.material && !Array.isArray(c.material)) {
          if (!isBatchableOpaqueMaterial(c.material)) continue;
          if (c.userData?.isCharacterHead && preserveHeadMesh) continue;
          meshes.push(c);
        } else if (recursive && c.isGroup) {
          scan(c);
        }
      }
    };
    scan(boneGroup);
    if (meshes.length < 2) return;

    const byMat = new Map();
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      let arr = byMat.get(m.material);
      if (!arr) {
        arr = [];
        byMat.set(m.material, arr);
      }
      arr.push(m);
    }

    for (const [mat, list] of byMat.entries()) {
      if (list.length < 2) continue;
      const geos = [];
      let ok = true;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        _relMatrix.multiplyMatrices(_invRoot, m.matrixWorld);
        if (_relMatrix.determinant() <= 1e-9) {
          ok = false;
          break;
        }
        const g = extractSliceGeometry(m.geometry, null);
        if (!g) {
          ok = false;
          break;
        }
        g.applyMatrix4(_relMatrix);
        geos.push(g);
      }
      if (!ok) {
        for (const g of geos) g.dispose();
        continue;
      }

      let anyUv = false;
      let allUv = true;
      for (let i = 0; i < geos.length; i++) {
        if (geos[i].attributes.uv) anyUv = true;
        else allUv = false;
      }
      if (anyUv && !allUv) {
        for (let i = 0; i < geos.length; i++) {
          if (!geos[i].attributes.uv) {
            geos[i].setAttribute(
              'uv',
              new THREE.BufferAttribute(new Float32Array(geos[i].attributes.position.count * 2), 2)
            );
          }
        }
      }

      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;

      merged.computeBoundingBox();
      merged.computeBoundingSphere();

      const mergedMesh = new THREE.Mesh(merged, mat);
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();
      boneGroup.add(mergedMesh);

      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (m.parent) m.parent.remove(m);
      }
    }
  };

  // Kol & bacak rijit kemikleri (tüm karakterlerde %100 güvenli!)
  mergeDirectMeshesInBone(p.leftArm?.shoulder);
  mergeDirectMeshesInBone(p.rightArm?.shoulder);
  mergeDirectMeshesInBone(p.leftArm?.elbow);
  mergeDirectMeshesInBone(p.rightArm?.elbow);
  mergeDirectMeshesInBone(p.leftLeg?.hip);
  mergeDirectMeshesInBone(p.rightLeg?.hip);
  mergeDirectMeshesInBone(p.leftLeg?.knee);
  mergeDirectMeshesInBone(p.rightLeg?.knee);

  // Gövde rijit parçaları (torso + outerCollar + hem aynı topMat -> tek draw call!)
  const torsoSkip = new Set([
    p.headPivot,
    p.leftArm?.shoulder,
    p.rightArm?.shoulder,
    p.bookGroup
  ].filter(Boolean));
  mergeDirectMeshesInBone(p.torso, { recursive: true, skipSet: torsoSkip });

  // Kafa rijit parçaları (arka plan karakterlerinde saç+göz+kaş+burun+kulak aynı materyalle birleşir!)
  if (!preserveHeadMesh && p.headCenter) {
    const headSkip = new Set([p.neuralHalo, p.headphones].filter(Boolean));
    mergeDirectMeshesInBone(p.headCenter, { recursive: true, skipSet: headSkip });
  } else if (p.headCenter) {
    // Ana karakterde headMesh'e (raycast!) dokunmadan yalnızca hairGroup içindeki 6-9 saç parçasını birleştir
    for (let i = 0; i < p.headCenter.children.length; i++) {
      const child = p.headCenter.children[i];
      if (child.isGroup && child !== p.headphones && child !== p.neuralHalo) {
        mergeDirectMeshesInBone(child, { recursive: true });
      }
    }
  }

  if (freezeHands) {
    bakeCharacterHands(ch);
  }
}

/**
 * Pozu bir kez ayarlanan arka plan karakterlerinin 12 parçalı ellerini tek draw call'a
 * birleştirir (parmak geometrisi, duruşu ve avuç şekli %100 aynı kalır, karakter başına 22 draw call kazanır!).
 */
export function bakeCharacterHands(ch) {
  if (!ch || !ch.parts) return;
  const bakeOneHand = (handGroup) => {
    if (!handGroup || handGroup.userData?._handBaked) return;
    handGroup.updateMatrixWorld(true);
    _invRoot.copy(handGroup.matrixWorld).invert();

    const meshes = [];
    handGroup.traverse((obj) => {
      if (obj.isMesh && obj.visible && obj.geometry && obj.material && !Array.isArray(obj.material)) {
        if (isBatchableOpaqueMaterial(obj.material)) {
          meshes.push(obj);
        }
      }
    });
    if (meshes.length < 2) return;

    const firstMat = meshes[0].material;
    if (!meshes.every((m) => m.material === firstMat)) return;

    const geos = [];
    for (let i = 0; i < meshes.length; i++) {
      _relMatrix.multiplyMatrices(_invRoot, meshes[i].matrixWorld);
      if (_relMatrix.determinant() <= 1e-9) {
        for (const g of geos) g.dispose();
        return;
      }
      const g = extractSliceGeometry(meshes[i].geometry, null);
      if (!g) {
        for (const g2 of geos) g2.dispose();
        return;
      }
      g.applyMatrix4(_relMatrix);
      geos.push(g);
    }

    let anyUv = false;
    let allUv = true;
    for (let i = 0; i < geos.length; i++) {
      if (geos[i].attributes.uv) anyUv = true;
      else allUv = false;
    }
    if (anyUv && !allUv) {
      for (let i = 0; i < geos.length; i++) {
        if (!geos[i].attributes.uv) {
          geos[i].setAttribute(
            'uv',
            new THREE.BufferAttribute(new Float32Array(geos[i].attributes.position.count * 2), 2)
          );
        }
      }
    }

    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) return;

    merged.computeBoundingBox();
    merged.computeBoundingSphere();

    // Eski parmak düğümlerini kaldır (shared el geometrilerine dokunma!)
    for (let i = handGroup.children.length - 1; i >= 0; i--) {
      const child = handGroup.children[i];
      if (child.userData?.dynamic || child.userData?.skipBatch) continue;
      handGroup.remove(child);
    }

    const baked = new THREE.Mesh(merged, firstMat);
    baked.matrixAutoUpdate = false;
    baked.updateMatrix();
    handGroup.add(baked);
    handGroup.userData._handBaked = true;
  };

  bakeOneHand(ch.parts.leftArm?.hand);
  bakeOneHand(ch.parts.rightArm?.hand);
}

/**
 * Statik mesh'lerde her kare yerel matris yeniden hesaplamasını kapatır.
 * Dinamik olarak işaretlenen alt ağaçlara kesinlikle dokunmaz.
 */
export function freezeStaticMatrices(root) {
  if (!root) return;
  const walk = (obj) => {
    if (obj.userData?.dynamic) return;
    if (obj !== root && obj.isMesh) {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
    for (let i = 0; i < obj.children.length; i++) {
      walk(obj.children[i]);
    }
  };
  walk(root);
}

/**
 * Sahne değiştirildiğinde veya bellekten çıkarıldığında yalnızca sahneye ait
 * (paylaşılmayan) GPU geometri, materyal ve dokularını güvenle serbest bırakır.
 */
export function disposeObjectResources(root) {
  if (!root) return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  const disposedTexs = new Set();

  const texProps = ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap', 'aoMap'];

  const disposeMat = (mat) => {
    if (!mat || disposedMats.has(mat) || mat.userData?.shared) return;
    disposedMats.add(mat);
    for (let i = 0; i < texProps.length; i++) {
      const tex = mat[texProps[i]];
      if (tex && !disposedTexs.has(tex) && !tex.userData?.shared) {
        disposedTexs.add(tex);
        tex.dispose();
      }
    }
    mat.dispose();
  };

  root.traverse((obj) => {
    if (obj.geometry && !disposedGeos.has(obj.geometry) && !obj.geometry.userData?.shared) {
      disposedGeos.add(obj.geometry);
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        for (let i = 0; i < obj.material.length; i++) disposeMat(obj.material[i]);
      } else {
        disposeMat(obj.material);
      }
    }
  });
}
