/**
 * Alpine weather system:
 *   1. Soft falling snow particles above the snowline
 *   2. Fast horizontal wind-streaked spindrift wisps near the summit ridge
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { vegetation, terrain } from '../../data/assets.js';
import { progressRef } from '../../hooks/useScrollProgress.js';
import { createRandom } from '../../lib/random.js';

const SNOW_COUNT = 750;
const FIELD_RADIUS = 38;
const FIELD_HEIGHT = 24;
const SPINDRIFT_COUNT = 160;
const CANOPY_SNOW_COUNT = 520;
const CANOPY_RADIUS = 28;
const CANOPY_HEIGHT = 18;

function createSnowflakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(236, 243, 252, 0.7)');
  grad.addColorStop(1, 'rgba(236, 243, 252, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function Weather({ reducedMotion = false }) {
  const { camera } = useThree();
  const snowRef = useRef();
  const snowMatRef = useRef();
  const canopyRef = useRef();
  const canopyMatRef = useRef();
  const driftRef = useRef();
  const driftMatRef = useRef();

  const snowGeo = useMemo(() => {
    const rnd = createRandom(9001);
    const positions = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i++) {
      positions[i * 3] = (rnd() - 0.5) * FIELD_RADIUS * 2;
      positions[i * 3 + 1] = (rnd() - 0.5) * FIELD_HEIGHT;
      positions[i * 3 + 2] = (rnd() - 0.5) * FIELD_RADIUS * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  // Horizontal elongated line segments mimicking wind-swept alpine spindrift
  const driftGeo = useMemo(() => {
    const rnd = createRandom(4421);
    const positions = new Float32Array(SPINDRIFT_COUNT * 6);
    for (let i = 0; i < SPINDRIFT_COUNT; i++) {
      const x = (rnd() - 0.5) * 44;
      const y = (rnd() - 0.5) * 8 - 1.5;
      const z = (rnd() - 0.5) * 44;
      const len = 1.1 + rnd() * 1.9;
      positions[i * 6] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x + len;
      positions[i * 6 + 4] = y - 0.12;
      positions[i * 6 + 5] = z + len * 0.25;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  // Clustered soft snowflakes shedding off snowy pine canopies along the trail
  const { canopyGeo, canopyPhases } = useMemo(() => {
    const rnd = createRandom(6128);
    const positions = new Float32Array(CANOPY_SNOW_COUNT * 3);
    const phases = new Float32Array(CANOPY_SNOW_COUNT * 3);
    const clusterCount = 16;
    const clusters = Array.from({ length: clusterCount }, () => ({
      x: (rnd() - 0.5) * CANOPY_RADIUS * 1.9,
      y: (rnd() - 0.2) * CANOPY_HEIGHT,
      z: (rnd() - 0.5) * CANOPY_RADIUS * 1.9,
      spread: 2.2 + rnd() * 2.8,
    }));
    for (let i = 0; i < CANOPY_SNOW_COUNT; i++) {
      const c = clusters[i % clusterCount];
      positions[i * 3] = c.x + (rnd() - 0.5) * c.spread;
      positions[i * 3 + 1] = c.y - rnd() * 8.5;
      positions[i * 3 + 2] = c.z + (rnd() - 0.5) * c.spread;
      phases[i * 3] = rnd() * Math.PI * 2;        // sway phase
      phases[i * 3 + 1] = 0.8 + rnd() * 1.4;     // fall speed multiplier
      phases[i * 3 + 2] = 0.25 + rnd() * 0.55;   // lateral flutter amp
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { canopyGeo: geo, canopyPhases: phases };
  }, []);

  const snowTex = useMemo(() => createSnowflakeTexture(), []);

  useEffect(() => {
    return () => {
      snowGeo.dispose();
      canopyGeo.dispose();
      driftGeo.dispose();
      snowTex.dispose();
    };
  }, [snowGeo, canopyGeo, driftGeo, snowTex]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = progressRef.current;
    const normHeight = camera.position.y / terrain.heightScale;

    const byScroll = THREE.MathUtils.smoothstep(t, 0.56, 0.84);
    const byHeight = THREE.MathUtils.smoothstep(
      normHeight,
      vegetation.snowline - 0.12,
      vegetation.snowline + 0.08
    );
    const snowOpacity = Math.max(byScroll, byHeight) * 0.8;

    const snow = snowRef.current;
    if (snow && snowMatRef.current) {
      snow.position.copy(camera.position);
      snowMatRef.current.opacity = snowOpacity;
      snow.visible = snowOpacity > 0.01;

      if (snow.visible && !reducedMotion) {
        const pos = snow.geometry.attributes.position;
        const fall = 2.8 * dt;
        const wind = 0.85 * dt;
        const elapsed = clock.elapsedTime;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - fall;
          let x = pos.getX(i) + wind + Math.sin(elapsed + i) * 0.015;
          if (y < -FIELD_HEIGHT * 0.5) y = FIELD_HEIGHT * 0.5;
          if (x > FIELD_RADIUS) x = -FIELD_RADIUS;
          pos.setX(i, x);
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }
    }

    // Soft snow cascading & shedding continuously off the pine tree canopies
    const canopy = canopyRef.current;
    if (canopy && canopyMatRef.current) {
      canopy.position.copy(camera.position);
      // Strongest across the snowy forest & treeline chapters (0.04..0.72)
      const forestFade = 1.0 - THREE.MathUtils.smoothstep(t, 0.62, 0.84);
      const canopyOpacity = (0.34 + forestFade * 0.36);
      canopyMatRef.current.opacity = canopyOpacity;
      canopy.visible = canopyOpacity > 0.02;

      if (canopy.visible && !reducedMotion) {
        const pos = canopy.geometry.attributes.position;
        const elapsed = clock.elapsedTime;
        for (let i = 0; i < pos.count; i++) {
          const ph = canopyPhases[i * 3];
          const spd = canopyPhases[i * 3 + 1];
          const amp = canopyPhases[i * 3 + 2];
          let y = pos.getY(i) - dt * (1.25 * spd);
          let x = pos.getX(i) + Math.sin(elapsed * 1.4 + ph) * amp * dt + 0.38 * dt;
          let z = pos.getZ(i) + Math.cos(elapsed * 1.1 + ph) * amp * 0.7 * dt;
          if (y < -CANOPY_HEIGHT * 0.55) {
            y = CANOPY_HEIGHT * 0.45 + (ph % 1.8);
          }
          if (x > CANOPY_RADIUS) x = -CANOPY_RADIUS;
          if (z > CANOPY_RADIUS) z = -CANOPY_RADIUS;
          if (z < -CANOPY_RADIUS) z = CANOPY_RADIUS;
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      }
    }

    // Wind-driven ridge spindrift above t = 0.7
    const drift = driftRef.current;
    if (drift && driftMatRef.current) {
      drift.position.copy(camera.position);
      const driftOpacity = THREE.MathUtils.smoothstep(t, 0.7, 0.92) * 0.34;
      driftMatRef.current.opacity = driftOpacity;
      drift.visible = driftOpacity > 0.01;

      if (drift.visible && !reducedMotion) {
        const pos = drift.geometry.attributes.position;
        const speed = 18 * dt;
        for (let i = 0; i < SPINDRIFT_COUNT; i++) {
          const i0 = i * 6;
          let x0 = pos.array[i0] + speed;
          let x1 = pos.array[i0 + 3] + speed;
          if (x0 > 22) {
            const len = x1 - x0;
            x0 = -22;
            x1 = x0 + len;
          }
          pos.array[i0] = x0;
          pos.array[i0 + 3] = x1;
        }
        pos.needsUpdate = true;
      }
    }
  });

  return (
    <group name="weather-system">
      <points ref={snowRef} geometry={snowGeo} frustumCulled={false}>
        <pointsMaterial
          ref={snowMatRef}
          map={snowTex}
          color="#f4f8ff"
          size={0.42}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>
      <points ref={canopyRef} geometry={canopyGeo} frustumCulled={false}>
        <pointsMaterial
          ref={canopyMatRef}
          map={snowTex}
          color="#eef5ff"
          size={0.28}
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </points>
      <lineSegments ref={driftRef} geometry={driftGeo} frustumCulled={false}>
        <lineBasicMaterial
          ref={driftMatRef}
          color="#dfe7f2"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}
