/**
 * Single source of truth for terrain elevation (meters).
 *
 * Loads /textures/terrain/heightmap.png into an offscreen canvas once and reads
 * RGBA pixels once. sampleHeight(x, z) maps world coordinates [-size/2, size/2]
 * to pixel coordinates and applies bilinear interpolation.
 *
 * When heightmap.png is absent, falls back to a smooth eroded alpine mountain
 * with carved ridge gullies and a softly benched trail path following `trail`
 * in assets.js so the climb looks grounded and intentional.
 */
import { terrain, trail, environment } from '../data/assets.js';

export const size = terrain.size;
export const heightScale = terrain.heightScale;

let heightData = null;
let mapWidth = 0;
let mapHeight = 0;
let isReady = false;
let loadError = null;
const readyListeners = new Set();

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function smoothRange(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fz = smoothstep(z - iz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

function fbm2D(x, z, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += valueNoise2D(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return value / norm;
}

/**
 * Ridged multifractal noise mimicking sharp alpine spines and erosion gullies.
 */
function ridgedFbm2D(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let weight = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    n = n * n * weight;
    weight = Math.max(0.25, Math.min(1, n * 1.45));
    sum += n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.12;
  }
  return sum / norm;
}

/**
 * Distance from (x, z) to the closest segment of the trail polyline.
 */
function distanceToTrailPolyline(x, z) {
  let minDistSq = Infinity;
  for (let i = 0; i < trail.length - 1; i++) {
    const [ax, az] = trail[i];
    const [bx, bz] = trail[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz;
    let proj = 0;
    if (lenSq > 0) {
      proj = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / lenSq));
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

/**
 * Procedural alpine mountain fallback normalized to [0, 1].
 * Includes a main peak at (0, 94), sculpted secondary ridges, hydraulic-style
 * erosion gullies, and a softly carved walking path along the trail.
 */
function proceduralMountain(x, z) {
  const peakX = 0;
  const peakZ = 94;
  const dx = x - peakX;
  const dz = z - peakZ;
  const distToPeak = Math.sqrt(dx * dx + dz * dz);

  // Domain warp for natural sweeping ridges rather than symmetric cones
  const warpX = (fbm2D(x * 0.012 + 3.1, z * 0.012 + 8.7, 3) - 0.5) * 26;
  const warpZ = (fbm2D(x * 0.012 - 5.4, z * 0.012 + 1.9, 3) - 0.5) * 26;

  // Main massif cone
  const massif = Math.exp(-(distToPeak * distToPeak) / (2 * 78 * 78));

  // Secondary shoulder near middle switchbacks
  const sx = x - 28;
  const sz = z - 10;
  const shoulder = 0.34 * Math.exp(-(sx * sx + sz * sz) / (2 * 44 * 44));

  // Flanking west crag for dramatic golden-hour silhouette
  const wx = x + 50;
  const wz = z - 36;
  const westRidge = 0.44 * Math.exp(-(wx * wx + wz * wz) / (2 * 40 * 40));

  // Far northeast peak framing the summit vista
  const ex = x - 56;
  const ez = z - 74;
  const eastPeak = 0.36 * Math.exp(-(ex * ex + ez * ez) / (2 * 38 * 38));

  // Ridged erosion gullies & rocky micro-relief
  const broad = fbm2D((x + warpX) * 0.018 + 11.4, (z + warpZ) * 0.018 - 7.1, 5);
  const ridge = ridgedFbm2D((x + warpX * 0.5) * 0.028 - 2.3, (z + warpZ * 0.5) * 0.028 + 4.8, 4);
  const gully = Math.pow(ridge, 1.35);

  const reliefMask = 0.25 + 0.75 * Math.max(massif, westRidge * 0.9, eastPeak * 0.8);
  let raw =
    massif * 0.86 +
    shoulder * 0.95 +
    westRidge +
    eastPeak +
    (broad - 0.48) * 0.16 * reliefMask +
    (gully - 0.35) * 0.18 * reliefMask;

  // Carve a subtle flattened bench along the trail so the path feels trodden
  const trailDist = distanceToTrailPolyline(x, z);
  const carveMask = 1 - smoothRange(1.4, 5.2, trailDist);
  const smoothBench = raw - (gully - 0.35) * 0.11 * carveMask * reliefMask;
  raw = smoothBench - 0.008 * (1 - smoothRange(0.0, 2.2, trailDist));

  return Math.max(0.02, Math.min(1, raw));
}

function notifyReady() {
  isReady = true;
  readyListeners.forEach((cb) => cb());
}

export function onHeightFieldReady(callback) {
  if (isReady) {
    callback();
    return () => {};
  }
  readyListeners.add(callback);
  return () => readyListeners.delete(callback);
}

function initHeightmap() {
  if (typeof Image === 'undefined') {
    notifyReady();
    return;
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, img.width, img.height);
      heightData = imageData.data;
      mapWidth = img.width;
      mapHeight = img.height;
    } catch (err) {
      loadError = err;
      if (import.meta.env.DEV) {
        console.warn('[heightField] Could not read heightmap pixels; using procedural mountain:', err);
      }
    }
    notifyReady();
  };
  img.onerror = () => {
    loadError = new Error('heightmap.png missing');
    if (import.meta.env.DEV) {
      console.warn(`[heightField] Missing ${environment.heightmap}; using procedural alpine fallback.`);
    }
    notifyReady();
  };
  img.src = environment.heightmap;
}

initHeightmap();

/**
 * Sample terrain elevation in world meters at (x, z).
 * Uses bilinear interpolation across heightmap pixels when loaded.
 */
export function sampleHeight(x, z) {
  if (!heightData || mapWidth < 2 || mapHeight < 2) {
    return proceduralMountain(x, z) * heightScale;
  }

  const half = size * 0.5;
  const u = Math.max(0, Math.min(1, (x + half) / size));
  const v = Math.max(0, Math.min(1, (z + half) / size));

  const px = u * (mapWidth - 1);
  const py = v * (mapHeight - 1);

  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const x1 = Math.min(x0 + 1, mapWidth - 1);
  const y1 = Math.min(y0 + 1, mapHeight - 1);

  const fx = px - x0;
  const fy = py - y0;

  const idx = (i, j) => (j * mapWidth + i) * 4;
  const h00 = heightData[idx(x0, y0)];
  const h10 = heightData[idx(x1, y0)];
  const h01 = heightData[idx(x0, y1)];
  const h11 = heightData[idx(x1, y1)];

  const top = h00 + (h10 - h00) * fx;
  const bottom = h01 + (h11 - h01) * fx;
  const value = top + (bottom - top) * fy;

  return (value / 255) * heightScale;
}

/**
 * Normalized height in [0, 1] for biome blending and vegetation placement.
 */
export function sampleNormalizedHeight(x, z) {
  return Math.max(0, Math.min(1, sampleHeight(x, z) / heightScale));
}

/**
 * Approximate terrain normal slope value: 0 = flat, 1 = vertical.
 */
export function sampleSlope(x, z, eps = 1.0) {
  const hL = sampleHeight(x - eps, z);
  const hR = sampleHeight(x + eps, z);
  const hD = sampleHeight(x, z - eps);
  const hU = sampleHeight(x, z + eps);

  const dx = (hR - hL) / (2 * eps);
  const dz = (hU - hD) / (2 * eps);
  const ny = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
  return 1 - ny;
}

export function hasHeightmap() {
  return Boolean(heightData);
}

export { loadError };
