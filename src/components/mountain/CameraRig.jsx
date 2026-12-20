/**
 * Scroll-driven camera rig following the precomputed trail curve.
 *
 * Cinematic realism upgrades:
 *   - Dynamic panoramic FOV widening from 46° on the trail to 55° at the summit
 *   - Subtle velocity-linked footstep/breathing sway that settles smoothly at rest
 *   - Zero GC allocations inside useFrame
 */
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { progressRef, velocityRef } from '../../hooks/useScrollProgress.js';
import { sampleCurve, MIN_CLEARANCE } from '../../lib/trailCurve.js';
import { sampleHeight } from '../../lib/heightField.js';

const LOOKAHEAD = 0.025;
const PARALLAX_MAX = 0.4;
const BASE_FOV = 46;
const SUMMIT_FOV = 55;

const targetPos = new THREE.Vector3();
const lookPos = new THREE.Vector3();
const smoothPos = new THREE.Vector3();
const smoothLook = new THREE.Vector3();
const mouseTarget = { x: 0, y: 0 };
const mouseSmooth = { x: 0, y: 0 };
const orbitDrag = { active: false, lastX: 0, lastY: 0, yaw: 0, pitch: 0.06, smoothYaw: 0, smoothPitch: 0.06 };

export default function CameraRig({ reducedMotion = false, lookAround = false }) {
  const { camera } = useThree();
  const initialized = useRef(false);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const onPointerMove = (e) => {
      mouseTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseTarget.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (lookAround && orbitDrag.active) {
        const dx = e.clientX - orbitDrag.lastX;
        const dy = e.clientY - orbitDrag.lastY;
        orbitDrag.lastX = e.clientX;
        orbitDrag.lastY = e.clientY;
        orbitDrag.yaw -= dx * 0.0055;
        orbitDrag.pitch = Math.max(-0.28, Math.min(0.62, orbitDrag.pitch + dy * 0.004));
      }
    };
    const onPointerDown = (e) => {
      if (!lookAround) return;
      orbitDrag.active = true;
      orbitDrag.lastX = e.clientX;
      orbitDrag.lastY = e.clientY;
    };
    const onPointerUp = () => {
      orbitDrag.active = false;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [reducedMotion, lookAround]);

  useEffect(() => {
    if (!lookAround) {
      orbitDrag.yaw = 0;
      orbitDrag.pitch = 0.06;
    }
  }, [lookAround]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = progressRef.current;

    sampleCurve(t, targetPos);
    sampleCurve(Math.min(1, t + LOOKAHEAD), lookPos);

    // Global Free Look mode: adds drag yaw/pitch relative to the trail's forward direction
    // so you can smoothly scroll AND pan left/right/up/down anywhere on the mountain.
    if (lookAround && !reducedMotion) {
      orbitDrag.smoothYaw = THREE.MathUtils.damp(orbitDrag.smoothYaw, orbitDrag.yaw, 6, dt);
      orbitDrag.smoothPitch = THREE.MathUtils.damp(orbitDrag.smoothPitch, orbitDrag.pitch, 6, dt);

      const dx = lookPos.x - targetPos.x;
      const dy = lookPos.y - targetPos.y;
      const dz = lookPos.z - targetPos.z;
      const baseYaw = Math.atan2(dx, dz);
      const horizLen = Math.max(0.001, Math.hypot(dx, dz));
      const basePitch = Math.atan2(dy, horizLen);

      const yaw = baseYaw + orbitDrag.smoothYaw;
      const pitch = Math.max(-0.45, Math.min(0.68, basePitch + orbitDrag.smoothPitch));
      const radius = 14;

      lookPos.set(
        targetPos.x + Math.sin(yaw) * Math.cos(pitch) * radius,
        targetPos.y + Math.sin(pitch) * radius,
        targetPos.z + Math.cos(yaw) * Math.cos(pitch) * radius
      );
    } else if (t > 0.94) {
      // At the summit overlook, lift gaze softly toward the flag and open horizon
      const k = (t - 0.94) / 0.06;
      lookPos.z += 6.5 * k;
      lookPos.y += 1.8 * k;
    }

    if (!initialized.current) {
      smoothPos.copy(targetPos);
      smoothLook.copy(lookPos);
      camera.position.copy(smoothPos);
      camera.lookAt(smoothLook);
      initialized.current = true;
      return;
    }

    if (reducedMotion) {
      smoothPos.copy(targetPos);
      smoothLook.copy(lookPos);
    } else {
      mouseSmooth.x = THREE.MathUtils.damp(mouseSmooth.x, mouseTarget.x, 4, dt);
      mouseSmooth.y = THREE.MathUtils.damp(mouseSmooth.y, mouseTarget.y, 4, dt);

      // Gentle velocity-linked stride sway while scrolling + subtle alpine breathing
      const velMag = Math.min(1, Math.abs(velocityRef.current || 0) * 0.08);
      const breathY = Math.sin(clock.elapsedTime * 1.15) * 0.045;
      const stepBob = Math.sin(t * 165) * 0.14 * velMag;

      targetPos.x += mouseSmooth.x * PARALLAX_MAX;
      targetPos.y += -mouseSmooth.y * PARALLAX_MAX * 0.65 + breathY + stepBob;

      const minY = sampleHeight(targetPos.x, targetPos.z) + MIN_CLEARANCE;
      if (targetPos.y < minY) targetPos.y = minY;

      smoothPos.x = THREE.MathUtils.damp(smoothPos.x, targetPos.x, 5.5, dt);
      smoothPos.y = THREE.MathUtils.damp(smoothPos.y, targetPos.y, 5.5, dt);
      smoothPos.z = THREE.MathUtils.damp(smoothPos.z, targetPos.z, 5.5, dt);

      smoothLook.x = THREE.MathUtils.damp(smoothLook.x, lookPos.x, 6, dt);
      smoothLook.y = THREE.MathUtils.damp(smoothLook.y, lookPos.y, 6, dt);
      smoothLook.z = THREE.MathUtils.damp(smoothLook.z, lookPos.z, 6, dt);

      // Gently widen FOV into a panoramic vista near the summit
      const targetFov = THREE.MathUtils.lerp(
        BASE_FOV,
        SUMMIT_FOV,
        THREE.MathUtils.smoothstep(t, 0.72, 1.0)
      );
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4, dt);
        camera.updateProjectionMatrix();
      }
    }

    camera.position.copy(smoothPos);
    camera.lookAt(smoothLook);
  });

  return null;
}
