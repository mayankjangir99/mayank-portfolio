/**
 * Builds a CatmullRomCurve3 from trail points and precomputes a dense lookup
 * table so CameraRig never allocates vectors or evaluates spline math every frame.
 *
 * Each sample stores { t, x, y, z } with y = terrain height + 2.2m offset and
 * a hard minimum clearance of 1.2m above the terrain directly beneath it.
 */
import * as THREE from 'three';
import { trail } from '../data/assets.js';
import { sampleHeight, onHeightFieldReady } from './heightField.js';

export const CAMERA_HEIGHT_OFFSET = 2.2;
export const MIN_CLEARANCE = 1.2;
export const SAMPLE_COUNT = 1000;

let curve = null;
let samples = [];

function buildCurve() {
  const controlPoints = trail.map(
    ([x, z]) => new THREE.Vector3(x, sampleHeight(x, z) + CAMERA_HEIGHT_OFFSET, z)
  );
  curve = new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.5);

  const nextSamples = new Array(SAMPLE_COUNT + 1);
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const t = i / SAMPLE_COUNT;
    const p = curve.getPoint(t);
    const ground = sampleHeight(p.x, p.z);
    // Guarantee the camera never dips beneath the terrain between control points.
    const y = Math.max(p.y, ground + MIN_CLEARANCE);
    nextSamples[i] = { t, x: p.x, y, z: p.z };
  }
  samples = nextSamples;
}

buildCurve();
onHeightFieldReady(buildCurve);

/**
 * Fast interpolated lookup along the precomputed sample array for t in [0, 1].
 */
export function sampleCurve(t, target) {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * SAMPLE_COUNT;
  const i0 = Math.floor(scaled);
  const i1 = Math.min(i0 + 1, SAMPLE_COUNT);
  const frac = scaled - i0;

  const a = samples[i0];
  const b = samples[i1];
  const x = a.x + (b.x - a.x) * frac;
  const y = a.y + (b.y - a.y) * frac;
  const z = a.z + (b.z - a.z) * frac;

  if (target) {
    target.set(x, y, z);
    return target;
  }
  return { t: clamped, x, y, z };
}

/**
 * Distance from (x, z) to the closest polyline segment of the trail.
 */
export function distanceToTrail(x, z) {
  let minDistSq = Infinity;
  for (let i = 0; i < trail.length - 1; i++) {
    const [ax, az] = trail[i];
    const [bx, bz] = trail[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz;
    let proj = 0;
    if (lenSq > 0) {
      proj = ((x - ax) * vx + (z - az) * vz) / lenSq;
      proj = Math.max(0, Math.min(1, proj));
    }
    const px = ax + vx * proj;
    const pz = az + vz * proj;
    const dx = x - px;
    const dz = z - pz;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) minDistSq = dSq;
  }
  return Math.sqrt(minDistSq);
}

export function getCurve() {
  return curve;
}

export function getSamples() {
  return samples;
}
