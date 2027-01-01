/**
 * Ground-level micro-detailing along the alpine trail (purely additive, zero
 * risk to terrain shape or path clearance):
 *   - Weathered trail-border cobbles & flat stepping stones along the path
 *   - Mossy cut tree stumps with growth-ring tops & fallen pine branches
 *   - Subtle treeline snow-drift patches nestled beside rocks and trunks
 *   - Tiny golden alpine meadow blooms along lower shoulders
 *   - Warm glowing wooden trail-marker lanterns + cabin hearth/window glow
 *   - Drifting twilight fireflies around campfire & lanterns
 *   - Ground-hugging valley mist ribbons weaving between lower pine trunks
 *   - Gentle rising chimney smoke wisps above the grounded cabin
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { trail, getModelMeta, probeAsset } from '../../data/assets.js';
import { sampleHeight, sampleNormalizedHeight, onHeightFieldReady } from '../../lib/heightField.js';
import { createRandom, randomRange } from '../../lib/random.js';

function createSoftPuffTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(235, 228, 220, 0.85)');
  grad.addColorStop(0.48, 'rgba(205, 198, 194, 0.36)');
  grad.addColorStop(1, 'rgba(205, 198, 194, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createGlowDotTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 232, 168, 1)');
  grad.addColorStop(0.35, 'rgba(255, 200, 118, 0.52)');
  grad.addColorStop(1, 'rgba(255, 190, 100, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createStumpRingTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#8b6844';
  ctx.fillRect(0, 0, size, size);
  for (let r = 8; r < size * 0.48; r += 7) {
    ctx.strokeStyle = r % 14 === 0 ? 'rgba(62, 42, 24, 0.55)' : 'rgba(110, 82, 52, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const SMOKE_COUNT = 26;
const MOTE_COUNT = 160;
const FIREFLY_COUNT = 42;
const MIST_RIBBON_COUNT = 34;

export default function TrailDetails({ reducedMotion = false }) {
  const [hfVersion, setHfVersion] = useState(0);
  const pebblesRef = useRef();
  const stepsRef = useRef();
  const stumpsRef = useRef();
  const driftsRef = useRef();
  const twigsRef = useRef();
  const bloomsRef = useRef();
  const smokeRef = useRef();
  const motesRef = useRef();
  const firefliesRef = useRef();
  const valleyMistRef = useRef();
  const lanternLightRefs = useRef([]);
  const cabinGlowRef = useRef();
  const [glbAssets, setGlbAssets] = useState({});

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    const loadOne = (key, url, wantScene = false) => {
      probeAsset(url).then((exists) => {
        if (!exists || !active) return;
        loader.load(
          url,
          (gltf) => {
            if (!active) return;
            if (wantScene) {
              gltf.scene.traverse((c) => {
                if (c.isMesh) {
                  c.castShadow = true;
                  c.receiveShadow = true;
                }
              });
              setGlbAssets((prev) => ({ ...prev, [key]: gltf.scene }));
            } else {
              const parts = [];
              gltf.scene.traverse((c) => {
                if (c.isMesh) {
                  const g = c.geometry.clone();
                  g.applyMatrix4(c.matrixWorld);
                  const m = Array.isArray(c.material) ? c.material[0].clone() : c.material.clone();
                  parts.push({ geo: g, mat: m });
                }
              });
              if (parts.length) {
                setGlbAssets((prev) => ({ ...prev, [key]: parts }));
              }
            }
          },
          undefined,
          () => {}
        );
      });
    };

    loadOne('stump', '/models/stump.glb');
    loadOne('fallenLog', '/models/fallen_log.glb');
    loadOne('steppingStone', '/models/stepping_stone.glb');
    loadOne('lantern', '/models/trail_lantern.glb', true);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => onHeightFieldReady(() => setHfVersion((v) => v + 1)), []);

  const ringTex = useMemo(() => createStumpRingTexture(), []);
  const puffTex = useMemo(() => createSoftPuffTexture(), []);
  const moteTex = useMemo(() => createGlowDotTexture(), []);

  // Micro geometries (each instanced as a single draw call)
  const mats = useMemo(() => {
    const pebbleGeo = new THREE.DodecahedronGeometry(0.14, 0);
    pebbleGeo.scale(1.25, 0.65, 1.0);
    const pebbleMat = new THREE.MeshStandardMaterial({ color: '#5c554c', roughness: 0.94, metalness: 0.02 });

    const stepGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.09, 7);
    const stepMat = new THREE.MeshStandardMaterial({ color: '#59534b', roughness: 0.92, metalness: 0.02 });

    const stumpGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.48, 8);
    stumpGeo.translate(0, 0.22, 0);
    const stumpMat = new THREE.MeshStandardMaterial({ map: ringTex, color: '#a88a68', roughness: 0.92 });

    const driftGeo = new THREE.SphereGeometry(0.95, 8, 5);
    driftGeo.scale(1.45, 0.20, 1.15);
    const driftMat = new THREE.MeshStandardMaterial({ color: '#d8e3f0', roughness: 0.78 });

    const twigGeo = new THREE.CylinderGeometry(0.028, 0.042, 0.85, 6);
    twigGeo.rotateZ(Math.PI / 2);
    const twigMat = new THREE.MeshStandardMaterial({ color: '#3b291c', roughness: 0.96 });

    const b1 = new THREE.SphereGeometry(0.055, 6, 5);
    b1.translate(0, 0.24, 0);
    const stem = new THREE.CylinderGeometry(0.012, 0.015, 0.24, 4);
    stem.translate(0, 0.12, 0);
    const bloomGeo = mergeGeometries([b1, stem], false);
    b1.dispose();
    stem.dispose();
    const bloomMat = new THREE.MeshStandardMaterial({ color: '#d8b45c', roughness: 0.78 });

    const fencePostGeo = new THREE.BoxGeometry(0.11, 1.15, 0.11);
    fencePostGeo.translate(0, 0.55, 0);
    const fencePostMat = new THREE.MeshStandardMaterial({ color: '#463122', roughness: 0.92 });

    return {
      pebbleGeo, pebbleMat,
      stepGeo, stepMat,
      stumpGeo, stumpMat,
      driftGeo, driftMat,
      twigGeo, twigMat,
      bloomGeo, bloomMat,
      fencePostGeo, fencePostMat,
    };
  }, [ringTex]);

  useEffect(() => () => {
    mats.pebbleGeo.dispose(); mats.pebbleMat.dispose();
    mats.stepGeo.dispose(); mats.stepMat.dispose();
    mats.stumpGeo.dispose(); mats.stumpMat.dispose();
    mats.driftGeo.dispose(); mats.driftMat.dispose();
    mats.twigGeo.dispose(); mats.twigMat.dispose();
    mats.bloomGeo.dispose(); mats.bloomMat.dispose();
    mats.fencePostGeo.dispose(); mats.fencePostMat.dispose();
    ringTex.dispose(); puffTex.dispose(); moteTex.dispose();
  }, [mats, ringTex, puffTex, moteTex]);

  // Seeded trail-edge micro placements grounded on sampleHeight(x, z)
  const data = useMemo(() => {
    const rnd = createRandom(4281);
    const dummy = new THREE.Object3D();
    const pebbles = [];
    const steps = [];
    const stumps = [];
    const drifts = [];
    const twigs = [];
    const blooms = [];

    for (let i = 0; i < trail.length - 1; i++) {
      const [ax, az] = trail[i];
      const [bx, bz] = trail[i + 1];
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.max(1, Math.hypot(dx, dz));
      const nx = -dz / len;
      const nz = dx / len;

      // Trail-border cobbles
      for (let k = 0; k < 16; k++) {
        const f = rnd();
        const side = rnd() < 0.5 ? -1 : 1;
        const off = randomRange(1.45, 3.85, rnd) * side;
        const px = ax + dx * f + nx * off;
        const pz = az + dz * f + nz * off;
        dummy.position.set(px, sampleHeight(px, pz) + 0.02, pz);
        dummy.rotation.set(randomRange(-0.2, 0.2, rnd), randomRange(0, Math.PI * 2, rnd), randomRange(-0.2, 0.2, rnd));
        const sc = randomRange(0.7, 1.85, rnd);
        dummy.scale.set(sc, sc * randomRange(0.7, 1.15, rnd), sc);
        dummy.updateMatrix();
        pebbles.push(dummy.matrix.clone());
      }

      // Flat stepping stones along the lower & mid trail corridor
      if (i < 6) {
        const nStep = 5;
        for (let k = 0; k < nStep; k++) {
          const f = (k + 0.35 + rnd() * 0.3) / nStep;
          const off = (rnd() - 0.5) * 1.1;
          const sx = ax + dx * f + nx * off;
          const sz = az + dz * f + nz * off;
          dummy.position.set(sx, sampleHeight(sx, sz) + 0.015, sz);
          dummy.rotation.set(randomRange(-0.06, 0.06, rnd), randomRange(0, Math.PI * 2, rnd), randomRange(-0.06, 0.06, rnd));
          const sc = randomRange(0.75, 1.25, rnd);
          dummy.scale.set(sc, 1.0, sc * randomRange(0.85, 1.2, rnd));
          dummy.updateMatrix();
          steps.push(dummy.matrix.clone());
        }
      }

      // Mossy cut tree stumps & fallen branches in forested zones
      if (i < 8) {
        for (let k = 0; k < 2; k++) {
          const f = rnd();
          const side = rnd() < 0.5 ? -1 : 1;
          const off = randomRange(3.2, 8.2, rnd) * side;
          const sx = ax + dx * f + nx * off;
          const sz = az + dz * f + nz * off;
          if (sampleNormalizedHeight(sx, sz) > 0.55) continue;
          dummy.position.set(sx, sampleHeight(sx, sz) - 0.04, sz);
          dummy.rotation.set(randomRange(-0.08, 0.08, rnd), randomRange(0, Math.PI * 2, rnd), randomRange(-0.08, 0.08, rnd));
          const sc = randomRange(0.85, 1.4, rnd);
          dummy.scale.set(sc, sc * randomRange(0.8, 1.25, rnd), sc);
          dummy.updateMatrix();
          stumps.push(dummy.matrix.clone());
        }

        for (let k = 0; k < 5; k++) {
          const f = rnd();
          const side = rnd() < 0.5 ? -1 : 1;
          const off = randomRange(1.8, 5.2, rnd) * side;
          const tx = ax + dx * f + nx * off;
          const tz = az + dz * f + nz * off;
          if (sampleNormalizedHeight(tx, tz) > 0.58) continue;
          dummy.position.set(tx, sampleHeight(tx, tz) + 0.03, tz);
          dummy.rotation.set(0.05, randomRange(0, Math.PI * 2, rnd), randomRange(-0.18, 0.18, rnd));
          dummy.scale.setScalar(randomRange(0.75, 1.55, rnd));
          dummy.updateMatrix();
          twigs.push(dummy.matrix.clone());
        }
      }

      // Subtle snow drift patches tucked along treeline transition
      if (i >= 4 && i <= 9) {
        for (let k = 0; k < 4; k++) {
          const f = rnd();
          const side = rnd() < 0.5 ? -1 : 1;
          const off = randomRange(2.4, 7.6, rnd) * side;
          const dxp = ax + dx * f + nx * off;
          const dzp = az + dz * f + nz * off;
          const nh = sampleNormalizedHeight(dxp, dzp);
          if (nh < 0.40 || nh > 0.68) continue;
          dummy.position.set(dxp, sampleHeight(dxp, dzp) - 0.02, dzp);
          dummy.rotation.set(0, randomRange(0, Math.PI * 2, rnd), 0);
          dummy.scale.setScalar(randomRange(0.85, 1.65, rnd));
          dummy.updateMatrix();
          drifts.push(dummy.matrix.clone());
        }
      }

      // Golden alpine meadow blooms below snowline
      if (i < 7) {
        for (let k = 0; k < 10; k++) {
          const f = rnd();
          const side = rnd() < 0.5 ? -1 : 1;
          const off = randomRange(1.75, 5.6, rnd) * side;
          const fx = ax + dx * f + nx * off;
          const fz = az + dz * f + nz * off;
          if (sampleNormalizedHeight(fx, fz) > 0.54) continue;
          dummy.position.set(fx, sampleHeight(fx, fz) - 0.02, fz);
          dummy.rotation.set(randomRange(-0.1, 0.1, rnd), randomRange(0, Math.PI * 2, rnd), randomRange(-0.1, 0.1, rnd));
          dummy.scale.setScalar(randomRange(0.75, 1.4, rnd));
          dummy.updateMatrix();
          blooms.push(dummy.matrix.clone());
        }
      }
    }

    const lanternCoords = [
      [-76.5, -76.5],
      [-64.2, -62.4],
      [-39.2, -41.5],
      [-17.2, -26.5],
    ];
    const lanterns = lanternCoords.map(([lx, lz]) => ({
      pos: [lx, sampleHeight(lx, lz), lz],
    }));

    const cabinMeta = getModelMeta('cabin');
    const cabinBaseY = cabinMeta ? sampleHeight(cabinMeta.position[0], cabinMeta.position[2]) : 12;
    const cabinPos = cabinMeta
      ? [cabinMeta.position[0], cabinBaseY + 5.8, cabinMeta.position[2]]
      : [-43, 18, -40];
    // Warm hearth glow positioned gently in front of the cabin's doorway/window
    const cabinGlowPos = cabinMeta
      ? [cabinMeta.position[0] + 1.8, cabinBaseY + 2.5, cabinMeta.position[2] + 1.8]
      : [-41.2, 14.5, -38.2];

    return { pebbles, steps, stumps, drifts, twigs, blooms, lanterns, cabinPos, cabinGlowPos };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hfVersion]);

  useEffect(() => {
    const sync = (ref, list) => {
      if (!ref.current) return;
      list.forEach((m, i) => ref.current.setMatrixAt(i, m));
      ref.current.instanceMatrix.needsUpdate = true;
    };
    sync(pebblesRef, data.pebbles);
    sync(stepsRef, data.steps);
    sync(stumpsRef, data.stumps);
    sync(driftsRef, data.drifts);
    sync(twigsRef, data.twigs);
    sync(bloomsRef, data.blooms);
  }, [data]);

  // Rising cabin chimney smoke
  const { smokeGeo, smokePhases } = useMemo(() => {
    const rnd = createRandom(9132);
    const positions = new Float32Array(SMOKE_COUNT * 3);
    const phases = new Float32Array(SMOKE_COUNT);
    for (let i = 0; i < SMOKE_COUNT; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = rnd() * 7.5;
      positions[i * 3 + 2] = 0;
      phases[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { smokeGeo: g, smokePhases: phases };
  }, []);

  // Golden valley forest sun-motes
  const { moteGeo, motePhases } = useMemo(() => {
    const rnd = createRandom(7735);
    const positions = new Float32Array(MOTE_COUNT * 3);
    const phases = new Float32Array(MOTE_COUNT * 2);
    for (let i = 0; i < MOTE_COUNT; i++) {
      const seg = trail[Math.floor(rnd() * 7)];
      const mx = seg[0] + (rnd() - 0.5) * 18;
      const mz = seg[1] + (rnd() - 0.5) * 18;
      positions[i * 3] = mx;
      positions[i * 3 + 1] = sampleHeight(mx, mz) + 0.8 + rnd() * 5.2;
      positions[i * 3 + 2] = mz;
      phases[i * 2] = rnd() * Math.PI * 2;
      phases[i * 2 + 1] = 0.4 + rnd() * 0.6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { moteGeo: g, motePhases: phases };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hfVersion]);

  // Twilight fireflies gently orbiting Base Camp campfire & trail lanterns
  const { fireflyGeo, fireflyMeta } = useMemo(() => {
    const rnd = createRandom(6062);
    const positions = new Float32Array(FIREFLY_COUNT * 3);
    const anchors = [[-81, -70], [-76.5, -76.5], [-64.2, -62.4], [-39.2, -41.5], [-17.2, -26.5]];
    const meta = [];
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      const [ax, az] = anchors[i % anchors.length];
      const baseY = sampleHeight(ax, az) + 1.0 + rnd() * 1.9;
      positions[i * 3] = ax;
      positions[i * 3 + 1] = baseY;
      positions[i * 3 + 2] = az;
      meta.push({
        ax, az, baseY,
        rad: 0.7 + rnd() * 2.2,
        speed: 0.5 + rnd() * 0.8,
        phase: rnd() * Math.PI * 2,
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { fireflyGeo: g, fireflyMeta: meta };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hfVersion]);

  // Ground-hugging golden valley mist ribbons weaving between lower pines
  const { mistGeo, mistMeta } = useMemo(() => {
    const rnd = createRandom(3399);
    const positions = new Float32Array(MIST_RIBBON_COUNT * 3);
    const meta = [];
    for (let i = 0; i < MIST_RIBBON_COUNT; i++) {
      const seg = trail[Math.floor(rnd() * 6)];
      const mx = seg[0] + (rnd() - 0.5) * 32;
      const mz = seg[1] + (rnd() - 0.5) * 32;
      const my = sampleHeight(mx, mz) + 0.9 + rnd() * 1.6;
      positions[i * 3] = mx;
      positions[i * 3 + 1] = my;
      positions[i * 3 + 2] = mz;
      meta.push({ mx, my, mz, phase: rnd() * Math.PI * 2 });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { mistGeo: g, mistMeta: meta };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hfVersion]);

  useEffect(() => () => {
    smokeGeo.dispose();
    moteGeo.dispose();
    fireflyGeo.dispose();
    mistGeo.dispose();
  }, [smokeGeo, moteGeo, fireflyGeo, mistGeo]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    lanternLightRefs.current.forEach((light, i) => {
      if (light) {
        light.intensity = 4.6 + Math.sin(t * 4.2 + i * 2.1) * 0.55 + Math.cos(t * 8.7 + i) * 0.25;
      }
    });
    if (cabinGlowRef.current) {
      cabinGlowRef.current.intensity = 5.4 + Math.sin(t * 3.1) * 0.65 + Math.cos(t * 7.4) * 0.25;
    }

    if (reducedMotion) return;

    if (smokeRef.current) {
      const pos = smokeRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = (smokePhases[i] + t * 0.14) % 1.0;
        pos.setXYZ(
          i,
          Math.sin(t * 0.65 + i) * 0.45 + u * 2.6,
          u * 7.8,
          Math.cos(t * 0.5 + i) * 0.32 + u * 1.1
        );
      }
      pos.needsUpdate = true;
    }

    if (motesRef.current) {
      const pos = motesRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const ph = motePhases[i * 2];
        const spd = motePhases[i * 2 + 1];
        pos.setY(i, pos.getY(i) + Math.sin(t * spd + ph) * 0.004);
      }
      pos.needsUpdate = true;
    }

    if (firefliesRef.current) {
      const pos = firefliesRef.current.geometry.attributes.position;
      for (let i = 0; i < fireflyMeta.length; i++) {
        const f = fireflyMeta[i];
        const ang = t * f.speed + f.phase;
        pos.setXYZ(
          i,
          f.ax + Math.cos(ang) * f.rad,
          f.baseY + Math.sin(t * 1.7 + f.phase) * 0.45,
          f.az + Math.sin(ang * 0.9) * f.rad
        );
      }
      pos.needsUpdate = true;
    }

    if (valleyMistRef.current) {
      const pos = valleyMistRef.current.geometry.attributes.position;
      for (let i = 0; i < mistMeta.length; i++) {
        const m = mistMeta[i];
        pos.setX(i, m.mx + Math.sin(t * 0.14 + m.phase) * 3.8);
        pos.setZ(i, m.mz + Math.cos(t * 0.11 + m.phase) * 2.2);
      }
      pos.needsUpdate = true;
    }
  });

  const activeStepGeo = glbAssets.steppingStone?.[0]?.geo || mats.stepGeo;
  const activeStepMat = glbAssets.steppingStone?.[0]?.mat || mats.stepMat;
  const activeStumpGeo = glbAssets.stump?.[0]?.geo || mats.stumpGeo;
  const activeStumpMat = glbAssets.stump?.[0]?.mat || mats.stumpMat;
  const activeLogGeo = glbAssets.fallenLog?.[0]?.geo || mats.twigGeo;
  const activeLogMat = glbAssets.fallenLog?.[0]?.mat || mats.twigMat;

  const lanternClones = useMemo(() => {
    if (!glbAssets.lantern) return null;
    return data.lanterns.map(() => glbAssets.lantern.clone(true));
  }, [glbAssets.lantern, data.lanterns]);

  return (
    <group name="trail-micro-details">
      <instancedMesh ref={pebblesRef} args={[mats.pebbleGeo, mats.pebbleMat, data.pebbles.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={stepsRef} args={[activeStepGeo, activeStepMat, data.steps.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={stumpsRef} args={[activeStumpGeo, activeStumpMat, data.stumps.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={driftsRef} args={[mats.driftGeo, mats.driftMat, data.drifts.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={twigsRef} args={[activeLogGeo, activeLogMat, data.twigs.length]} receiveShadow frustumCulled={false} />
      <instancedMesh ref={bloomsRef} args={[mats.bloomGeo, mats.bloomMat, data.blooms.length]} frustumCulled={false} />

      {/* Warm forged-iron & cedar trail lanterns modeled in Blender */}
      {data.lanterns.map((l, idx) => (
        <group key={`lantern-${idx}`} position={l.pos} rotation={[0, idx * 1.15, 0]}>
          {lanternClones?.[idx] ? (
            <primitive object={lanternClones[idx]} />
          ) : (
            <>
              <mesh geometry={mats.fencePostGeo} material={mats.fencePostMat} castShadow />
              <mesh position={[0, 1.24, 0]}>
                <boxGeometry args={[0.17, 0.24, 0.17]} />
                <meshStandardMaterial color="#ffe09e" emissive="#ffae44" emissiveIntensity={1.9} toneMapped={false} />
              </mesh>
              <mesh position={[0, 1.38, 0]}>
                <boxGeometry args={[0.24, 0.05, 0.24]} />
                <meshStandardMaterial color="#2a221b" roughness={0.85} />
              </mesh>
            </>
          )}
          {/* Only illuminate the two hero trail lanterns to keep per-pixel shader lighting fast */}
          {idx % 2 === 0 && (
            <pointLight
              ref={(el) => { lanternLightRefs.current[idx] = el; }}
              position={[0.26, 1.12, 0]}
              color="#ffbd6b"
              intensity={4.6}
              distance={12.5}
              decay={2}
            />
          )}
        </group>
      ))}

      {/* Cozy warm hearth glow spilling from inside the grounded cabin */}
      <pointLight
        ref={cabinGlowRef}
        position={data.cabinGlowPos}
        color="#ffad52"
        intensity={5.4}
        distance={13}
        decay={2}
      />

      {/* Rising twilight smoke above cabin roof */}
      <points ref={smokeRef} geometry={smokeGeo} position={data.cabinPos}>
        <pointsMaterial map={puffTex} color="#dcd5ce" size={1.65} transparent opacity={0.28} depthWrite={false} />
      </points>

      {/* Subtle golden forest sun-motes */}
      <points ref={motesRef} geometry={moteGeo}>
        <pointsMaterial map={moteTex} color="#ffe3a8" size={0.22} transparent opacity={0.52} depthWrite={false} />
      </points>

      {/* Glowing warm twilight fireflies orbiting campfire & trail lanterns */}
      <points ref={firefliesRef} geometry={fireflyGeo}>
        <pointsMaterial map={moteTex} color="#ffe072" size={0.58} transparent opacity={0.96} depthWrite={false} />
      </points>

      {/* Ground-hugging valley mist ribbons weaving between lower pines */}
      <points ref={valleyMistRef} geometry={mistGeo}>
        <pointsMaterial map={puffTex} color="#e8cfa8" size={11.5} transparent opacity={0.26} depthWrite={false} />
      </points>
    </group>
  );
}
