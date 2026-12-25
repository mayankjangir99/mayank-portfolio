/**
 * Realistic instanced alpine vegetation & micro-details seeded via mulberry32:
 *   - Multi-mesh GLB loader that auto-normalizes scale & base-center origin
 *     from each model's true world-space Box3 (handles Sketchfab cm/m exports
 *     and multi-part trees cleanly while preserving every PBR material)
 *   - Falls back to procedural alpha-card pines & snow-capped rocks if missing
 *   - Instanced alpine grass tufts along the lower trail corridor
 *   - Stacked stone cairns guiding climbers above the treeline
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { vegetation, terrain, trail, getModelMeta, probeAsset } from '../../data/assets.js';
import {
  sampleHeight,
  sampleNormalizedHeight,
  sampleSlope,
  onHeightFieldReady,
} from '../../lib/heightField.js';
import { distanceToTrail } from '../../lib/trailCurve.js';
import { createRandom, randomRange } from '../../lib/random.js';

function createPineBoughTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const rnd = createRandom(3031);

  ctx.strokeStyle = '#3b2b1d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.96);
  ctx.lineTo(size * 0.5, size * 0.08);
  ctx.stroke();

  for (let i = 0; i < 420; i++) {
    const t = rnd();
    const y = size * (0.1 + t * 0.84);
    const maxSpread = size * (0.08 + t * 0.42);
    const side = rnd() < 0.5 ? -1 : 1;
    const len = maxSpread * (0.45 + rnd() * 0.65);
    const angle = -0.35 + rnd() * 0.65;
    const ex = size * 0.5 + side * len * Math.cos(angle);
    const ey = y + len * Math.sin(angle) * 0.55;
    const shade = 28 + Math.floor(rnd() * 38);
    ctx.strokeStyle = `rgb(${Math.floor(shade * 0.68)}, ${shade + 22}, ${Math.floor(shade * 0.62)})`;
    ctx.lineWidth = 2.2 + rnd() * 1.8;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createGrassBladeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const rnd = createRandom(6122);

  for (let i = 0; i < 28; i++) {
    const bx = size * (0.16 + rnd() * 0.68);
    const h = size * (0.38 + rnd() * 0.54);
    const bend = (rnd() - 0.5) * 34;
    const grad = ctx.createLinearGradient(bx, size, bx + bend, size - h);
    grad.addColorStop(0, '#2a331d');
    grad.addColorStop(0.6, '#4b5a33');
    grad.addColorStop(1, '#7c7e47');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3 + rnd() * 2.6;
    ctx.beginPath();
    ctx.moveTo(bx, size);
    ctx.quadraticCurveTo(bx + bend * 0.45, size - h * 0.55, bx + bend, size - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createProceduralPine() {
  const trunk = new THREE.CylinderGeometry(0.11, 0.28, 3.6, 6);
  trunk.translate(0, 1.8, 0);

  const cards = [];
  const tiers = [
    { y: 2.35, w: 3.9, h: 2.6, tilt: 0.46, count: 4 },
    { y: 3.85, w: 3.25, h: 2.45, tilt: 0.44, count: 4 },
    { y: 5.2, w: 2.5, h: 2.2, tilt: 0.4, count: 4 },
    { y: 6.4, w: 1.75, h: 1.9, tilt: 0.34, count: 3 },
  ];

  tiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const plane = new THREE.PlaneGeometry(tier.w, tier.h, 1, 1);
      plane.translate(0, tier.h * 0.32, 0);
      plane.rotateX(tier.tilt);
      plane.rotateY((i / tier.count) * Math.PI + tIdx * 0.48);
      plane.translate(0, tier.y, 0);
      cards.push(plane);
    }
  });

  const foliageGeo = mergeGeometries(cards, false);
  cards.forEach((c) => c.dispose());
  const boughTex = createPineBoughTexture();
  const windUniform = { value: 0 };

  const foliageMat = new THREE.MeshStandardMaterial({
    map: boughTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.7,
  });

  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#3f2e22',
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.6,
  });

  return { trunkGeo: trunk, trunkMat, foliageGeo, foliageMat, boughTex, windUniform };
}

function createProceduralRock(seed) {
  const geo = new THREE.IcosahedronGeometry(0.9, 1);
  const rnd = createRandom(seed);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const jitter = 0.72 + rnd() * 0.48;
    pos.setXYZ(i, pos.getX(i) * jitter, pos.getY(i) * jitter * 0.68, pos.getZ(i) * jitter);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.translate(0, 0.2, 0);

  const mat = new THREE.MeshStandardMaterial({
    color: seed === 101 ? '#5b5650' : seed === 202 ? '#4d4b4a' : '#655f57',
    roughness: 0.93,
    metalness: 0.03,
    envMapIntensity: 0.75,
  });

  return { geometry: geo, material: mat };
}

function createGrassTuft() {
  const p1 = new THREE.PlaneGeometry(0.95, 0.65);
  p1.translate(0, 0.28, 0);
  const p2 = new THREE.PlaneGeometry(0.95, 0.65);
  p2.translate(0, 0.28, 0);
  p2.rotateY(Math.PI / 2);
  const geo = mergeGeometries([p1, p2], false);
  p1.dispose();
  p2.dispose();
  const tex = createGrassBladeTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.0,
  });
  return { geometry: geo, material: mat, texture: tex };
}

function createCairnGeometry() {
  const stones = [];
  [
    { r: 0.42, y: 0.14, sx: 1.15, sy: 0.45, sz: 1.0 },
    { r: 0.33, y: 0.42, sx: 1.05, sy: 0.46, sz: 0.95 },
    { r: 0.25, y: 0.66, sx: 1.1, sy: 0.44, sz: 0.92 },
    { r: 0.17, y: 0.86, sx: 1.0, sy: 0.5, sz: 0.9 },
  ].forEach((s) => {
    const g = new THREE.DodecahedronGeometry(s.r, 0);
    g.scale(s.sx, s.sy, s.sz);
    g.translate(0, s.y, 0);
    stones.push(g);
  });
  const merged = mergeGeometries(stones, false);
  stones.forEach((s) => s.dispose());
  return {
    geometry: merged,
    material: new THREE.MeshStandardMaterial({ color: '#6e6a64', roughness: 0.92, metalness: 0.04 }),
  };
}

/**
 * Loads a GLB, collects mesh parts (up to `maxTris` per instance so heavy
 * photogrammetry scans never stall the GPU), centers X/Z, rests min.y at 0,
 * and scales uniformly to `targetSize`.
 */
function loadNormalizedGLBParts(
  meta,
  loader,
  { targetSize = 7.5, fitAxis = 'height', meshIndex = null, maxTris = 8000 }
) {
  if (!meta) return Promise.resolve(null);
  return probeAsset(meta.file).then((exists) => {
    if (!exists) {
      if (import.meta.env.DEV) {
        console.warn(`[Vegetation] Missing ${meta.file}; using procedural fallback.`);
      }
      return null;
    }
    return new Promise((resolve) => {
      loader.load(
        meta.file,
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const allMeshes = [];
          gltf.scene.traverse((child) => {
            if (child.isMesh && child.geometry) allMeshes.push(child);
          });

          const selected =
            meshIndex !== null
              ? (allMeshes[meshIndex] ? [allMeshes[meshIndex]] : [])
              : allMeshes;

          if (selected.length === 0) {
            resolve(null);
            return;
          }

          let totalTris = 0;
          selected.forEach((child) => {
            const g = child.geometry;
            totalTris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
          });

          if (totalTris > maxTris) {
            if (import.meta.env.DEV) {
              console.warn(
                `[Vegetation] Skipping heavy ${meta.file} (${Math.round(totalTris)} tris > ${maxTris} limit) for 60 FPS instancing.`
              );
            }
            resolve(null);
            return;
          }

          const rawParts = selected.map((child) => {
            const geo = child.geometry.clone();
            geo.applyMatrix4(child.matrixWorld);
            const mat = Array.isArray(child.material)
              ? child.material[0].clone()
              : child.material.clone();
            mat.envMapIntensity = 0.88;
            if (mat.name && (mat.name.includes('Spruce_Snowy') || mat.name.includes('Spruce_Green'))) {
              mat.alphaTest = 0.32;
              mat.transparent = false;
              mat.side = THREE.DoubleSide;
              mat.depthWrite = true;
            }
            return { geometry: geo, material: mat, matKey: child.material?.uuid || 'default' };
          });

          const box = new THREE.Box3();
          rawParts.forEach((p) => {
            p.geometry.computeBoundingBox();
            box.union(p.geometry.boundingBox);
          });
          const dim = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(dim);
          box.getCenter(center);

          const refDim =
            fitAxis === 'height'
              ? Math.max(0.001, dim.y)
              : Math.max(0.001, dim.x, dim.y, dim.z);
          const scale = targetSize / refDim;

          const normMatrix = new THREE.Matrix4()
            .makeScale(scale, scale, scale)
            .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));

          rawParts.forEach((p) => {
            p.geometry.applyMatrix4(normMatrix);
          });

          const grouped = new Map();
          rawParts.forEach((p) => {
            if (!grouped.has(p.matKey)) {
              grouped.set(p.matKey, { geos: [], material: p.material });
            } else {
              p.material.dispose();
            }
            grouped.get(p.matKey).geos.push(p.geometry);
          });

          const parts = [];
          grouped.forEach(({ geos, material }) => {
            if (geos.length === 1) {
              parts.push({ geometry: geos[0], material });
              return;
            }
            const merged = mergeGeometries(geos, false);
            if (merged) {
              geos.forEach((g) => g.dispose());
              parts.push({ geometry: merged, material });
            } else {
              geos.forEach((g) => parts.push({ geometry: g, material }));
            }
          });

          resolve(parts);
        },
        undefined,
        () => resolve(null)
      );
    });
  });
}

function InstancedPartsGroup({ parts, matrices }) {
  const meshRefs = useRef([]);

  useEffect(() => {
    meshRefs.current.forEach((mesh) => {
      if (!mesh) return;
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, [parts, matrices]);

  if (!parts || parts.length === 0 || matrices.length === 0) return null;

  return (
    <>
      {parts.map((part, idx) => (
        <instancedMesh
          key={`part-${idx}-${part.geometry.uuid}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, matrices.length]}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      ))}
    </>
  );
}

/**
 * Glistening ice & frost flecks detaching and tumbling directly down
 * from the actual pine tree canopy coordinates (1 InstancedMesh draw call).
 */
function TreeIceDrops({ pineMatrices }) {
  const meshRef = useRef();
  const [flakeGeo, setFlakeGeo] = useState(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fallbackGeo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.085, 0);
    g.scale(1.2, 0.45, 1.0);
    return g;
  }, []);
  const iceMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d8eeff',
        emissive: '#3a5878',
        emissiveIntensity: 0.22,
        roughness: 0.16,
        metalness: 0.08,
        transparent: true,
        opacity: 0.86,
      }),
    []
  );

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    probeAsset('/models/ice_flake.glb').then((exists) => {
      if (!exists || !active) return;
      loader.load(
        '/models/ice_flake.glb',
        (gltf) => {
          if (!active) return;
          let found = null;
          gltf.scene.traverse((c) => {
            if (!found && c.isMesh) found = c.geometry.clone();
          });
          if (found) setFlakeGeo(found);
        },
        undefined,
        () => {}
      );
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => () => {
    fallbackGeo.dispose();
    iceMat.dispose();
    if (flakeGeo) flakeGeo.dispose();
  }, [fallbackGeo, iceMat, flakeGeo]);

  // Spawn 3 ice/frost shards per tree across up to 140 pine trees right under their branches
  const drops = useMemo(() => {
    if (!pineMatrices || !pineMatrices.length) return [];
    const rnd = createRandom(8421);
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const list = [];
    const maxTrees = Math.min(pineMatrices.length, 150);
    const step = Math.max(1, Math.floor(pineMatrices.length / maxTrees));

    for (let ti = 0; ti < pineMatrices.length; ti += step) {
      pineMatrices[ti].decompose(pos, quat, scl);
      const treeH = 7.8 * scl.y;
      const canopyR = 1.9 * scl.x;
      for (let k = 0; k < 3; k++) {
        const ang = rnd() * Math.PI * 2;
        const rad = canopyR * (0.28 + rnd() * 0.68);
        const startY = pos.y + treeH * (0.42 + rnd() * 0.44);
        list.push({
          bx: pos.x + Math.cos(ang) * rad,
          bz: pos.z + Math.sin(ang) * rad,
          topY: startY,
          groundY: pos.y + 0.05,
          phase: rnd(),
          speed: 0.24 + rnd() * 0.22,
          spinX: (rnd() - 0.5) * 4.2,
          spinZ: (rnd() - 0.5) * 4.2,
          scale: 0.65 + rnd() * 0.95,
          sway: 0.18 + rnd() * 0.34,
          swayPhase: rnd() * Math.PI * 2,
        });
      }
    }
    return list;
  }, [pineMatrices]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh || !drops.length) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const u = (d.phase + t * d.speed) % 1.0;
      const span = Math.max(1.5, d.topY - d.groundY);
      const y = d.topY - u * span;
      const x = d.bx + Math.sin(t * 1.8 + d.swayPhase) * d.sway + u * 0.65;
      const z = d.bz + Math.cos(t * 1.4 + d.swayPhase) * d.sway * 0.7;
      // Soft pop-in right as shard detaches from branch tip
      const fade = u < 0.08 ? u / 0.08 : (u > 0.92 ? (1.0 - u) / 0.08 : 1.0);
      dummy.position.set(x, y, z);
      dummy.rotation.set(t * d.spinX + i, t * 1.2 + i, t * d.spinZ);
      dummy.scale.setScalar(d.scale * fade);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!drops.length) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[flakeGeo || fallbackGeo, iceMat, drops.length]}
      frustumCulled={false}
      name="tree-ice-drops"
    />
  );
}

export default function Vegetation({ pineCount = vegetation.pineCount }) {
  const pineFallbackRef = useRef();
  const trunkFallbackRef = useRef();
  const grassRef = useRef();
  const cairnRef = useRef();
  const [hfVersion, setHfVersion] = useState(0);
  const [loaded, setLoaded] = useState({});

  useEffect(() => {
    return onHeightFieldReady(() => setHfVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    Promise.all([
      // Guards against ultra-high-poly pine GLBs (> 6k tris) stalling laptops
      loadNormalizedGLBParts(getModelMeta('pine'), loader, { targetSize: 7.5, fitAxis: 'height', maxTris: 6000 }),
      // Pull all 3 lightweight sculpted Blender rock variants (320 tris each) from rock_a.glb
      loadNormalizedGLBParts(getModelMeta('rock_a'), loader, { targetSize: 1.5, fitAxis: 'max', meshIndex: 0, maxTris: 6000 }),
      loadNormalizedGLBParts(getModelMeta('rock_a'), loader, { targetSize: 1.75, fitAxis: 'max', meshIndex: 1, maxTris: 6000 }),
      loadNormalizedGLBParts(getModelMeta('rock_a'), loader, { targetSize: 1.35, fitAxis: 'max', meshIndex: 2, maxTris: 6000 }),
      loadNormalizedGLBParts(getModelMeta('cairn'), loader, { targetSize: 1.15, fitAxis: 'height', maxTris: 6000 }),
    ]).then(([pine, rockA, rockB, rockC, cairnGlb]) => {
      if (!active) {
        [pine, rockA, rockB, rockC, cairnGlb].forEach((arr) =>
          arr?.forEach((p) => {
            p.geometry.dispose();
            p.material.dispose();
          })
        );
        return;
      }
      setLoaded({ pine, rockA, rockB, rockC, cairn: cairnGlb });
    });
    return () => {
      active = false;
    };
  }, []);

  const proceduralPine = useMemo(() => createProceduralPine(), []);
  const proceduralRocks = useMemo(
    () => [createProceduralRock(101), createProceduralRock(202), createProceduralRock(303)],
    []
  );
  const grassTuft = useMemo(() => createGrassTuft(), []);
  const cairn = useMemo(() => createCairnGeometry(), []);

  useEffect(() => {
    return () => {
      proceduralPine.trunkGeo.dispose();
      proceduralPine.trunkMat.dispose();
      proceduralPine.foliageGeo.dispose();
      proceduralPine.foliageMat.dispose();
      proceduralPine.boughTex.dispose();
      proceduralRocks.forEach((r) => {
        r.geometry.dispose();
        r.material.dispose();
      });
      grassTuft.geometry.dispose();
      grassTuft.material.dispose();
      grassTuft.texture.dispose();
      cairn.geometry.dispose();
      cairn.material.dispose();
    };
  }, [proceduralPine, proceduralRocks, grassTuft, cairn]);

  const matrices = useMemo(() => {
    const rnd = createRandom(4242);
    const half = terrain.size * 0.46;
    const dummy = new THREE.Object3D();

    const pineMatrices = [];
    let attempts = 0;
    while (pineMatrices.length < pineCount && attempts < pineCount * 16) {
      attempts++;
      const x = randomRange(-half, half, rnd);
      const z = randomRange(-half, half, rnd);
      const nh = sampleNormalizedHeight(x, z);
      if (nh < 0.06 || nh > vegetation.treeline) continue;
      if (sampleSlope(x, z) > 0.45) continue;
      if (distanceToTrail(x, z) < vegetation.avoidTrailRadius) continue;

      const y = sampleHeight(x, z) - 0.16;
      const scale = randomRange(0.75, 1.32, rnd);
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        randomRange(-0.04, 0.04, rnd),
        randomRange(0, Math.PI * 2, rnd),
        randomRange(-0.04, 0.04, rnd)
      );
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      pineMatrices.push(dummy.matrix.clone());
    }

    const rockBuckets = [[], [], []];
    attempts = 0;
    const targetRocks = vegetation.rockCount;
    while (
      rockBuckets[0].length + rockBuckets[1].length + rockBuckets[2].length < targetRocks &&
      attempts < targetRocks * 14
    ) {
      attempts++;
      const x = randomRange(-half, half, rnd);
      const z = randomRange(-half, half, rnd);
      const trailDist = distanceToTrail(x, z);
      const slope = sampleSlope(x, z);

      const onTrailEdge = trailDist > 2.8 && trailDist < 8.8;
      if (!onTrailEdge && slope < 0.18) continue;
      if (trailDist < 2.3) continue;

      const y = sampleHeight(x, z) - 0.18;
      const scale = onTrailEdge ? randomRange(0.45, 1.15, rnd) : randomRange(0.85, 2.4, rnd);
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        randomRange(-0.2, 0.2, rnd),
        randomRange(0, Math.PI * 2, rnd),
        randomRange(-0.2, 0.2, rnd)
      );
      dummy.scale.set(
        scale * randomRange(0.85, 1.25, rnd),
        scale * randomRange(0.65, 1.1, rnd),
        scale * randomRange(0.85, 1.25, rnd)
      );
      dummy.updateMatrix();
      rockBuckets[Math.floor(rnd() * 3)].push(dummy.matrix.clone());
    }

    const grassMatrices = [];
    const targetGrass = Math.min(240, pineCount);
    attempts = 0;
    while (grassMatrices.length < targetGrass && attempts < targetGrass * 12) {
      attempts++;
      const segIdx = Math.floor(rnd() * (trail.length - 1));
      const [ax, az] = trail[segIdx];
      const [bx, bz] = trail[segIdx + 1];
      const frac = rnd();
      const side = rnd() < 0.5 ? -1 : 1;
      const offset = randomRange(1.8, 7.2, rnd);
      const x = ax + (bx - ax) * frac + side * offset;
      const z = az + (bz - az) * frac - side * offset * 0.45;
      const nh = sampleNormalizedHeight(x, z);
      if (nh > vegetation.treeline - 0.04) continue;
      if (distanceToTrail(x, z) < 1.6) continue;

      dummy.position.set(x, sampleHeight(x, z) - 0.04, z);
      dummy.rotation.set(0, randomRange(0, Math.PI * 2, rnd), 0);
      const gs = randomRange(0.75, 1.5, rnd);
      dummy.scale.set(gs, gs * randomRange(0.8, 1.35, rnd), gs);
      dummy.updateMatrix();
      grassMatrices.push(dummy.matrix.clone());
    }

    const cairnMatrices = [];
    for (let i = 6; i < trail.length - 1; i++) {
      const [tx, tz] = trail[i];
      const side = i % 2 === 0 ? 2.6 : -2.6;
      const cx = tx + side;
      const cz = tz - side * 0.4;
      dummy.position.set(cx, sampleHeight(cx, cz) - 0.05, cz);
      dummy.rotation.set(0, randomRange(0, Math.PI * 2, rnd), 0);
      dummy.scale.setScalar(randomRange(0.85, 1.25, rnd));
      dummy.updateMatrix();
      cairnMatrices.push(dummy.matrix.clone());
    }

    return { pineMatrices, rockBuckets, grassMatrices, cairnMatrices };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pineCount, hfVersion]);

  useEffect(() => {
    if (!loaded.pine) {
      if (pineFallbackRef.current) {
        matrices.pineMatrices.forEach((m, i) => pineFallbackRef.current.setMatrixAt(i, m));
        pineFallbackRef.current.instanceMatrix.needsUpdate = true;
      }
      if (trunkFallbackRef.current) {
        matrices.pineMatrices.forEach((m, i) => trunkFallbackRef.current.setMatrixAt(i, m));
        trunkFallbackRef.current.instanceMatrix.needsUpdate = true;
      }
    }
    if (grassRef.current) {
      matrices.grassMatrices.forEach((m, i) => grassRef.current.setMatrixAt(i, m));
      grassRef.current.instanceMatrix.needsUpdate = true;
    }
    if (cairnRef.current) {
      matrices.cairnMatrices.forEach((m, i) => cairnRef.current.setMatrixAt(i, m));
      cairnRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [matrices, loaded.pine]);

  useFrame(() => {
    // Reserved for procedural animations
  });

  const rockPartSets = [
    loaded.rockA || [proceduralRocks[0]],
    loaded.rockB || [proceduralRocks[1]],
    loaded.rockC || [proceduralRocks[2]],
  ];

  return (
    <group name="vegetation-group">
      {loaded.pine ? (
        <InstancedPartsGroup parts={loaded.pine} matrices={matrices.pineMatrices} />
      ) : (
        <>
          <instancedMesh
            ref={pineFallbackRef}
            args={[proceduralPine.foliageGeo, proceduralPine.foliageMat, matrices.pineMatrices.length]}
            castShadow
            receiveShadow
            frustumCulled={false}
          />
          <instancedMesh
            ref={trunkFallbackRef}
            args={[proceduralPine.trunkGeo, proceduralPine.trunkMat, matrices.pineMatrices.length]}
            castShadow
            receiveShadow
            frustumCulled={false}
          />
        </>
      )}

      {rockPartSets.map((parts, idx) => (
        <InstancedPartsGroup
          key={`rock-set-${idx}`}
          parts={parts}
          matrices={matrices.rockBuckets[idx]}
        />
      ))}

      <instancedMesh
        ref={grassRef}
        args={[grassTuft.geometry, grassTuft.material, matrices.grassMatrices.length]}
        receiveShadow
        frustumCulled={false}
      />

      {loaded.cairn ? (
        <InstancedPartsGroup parts={loaded.cairn} matrices={matrices.cairnMatrices} />
      ) : (
        <instancedMesh
          ref={cairnRef}
          args={[cairn.geometry, cairn.material, matrices.cairnMatrices.length]}
          castShadow
          receiveShadow
          frustumCulled={false}
        />
      )}

      <TreeIceDrops pineMatrices={matrices.pineMatrices} />
    </group>
  );
}
