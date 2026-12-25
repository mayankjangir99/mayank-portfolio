/**
 * SUMMIT — Asset and scroll-range metadata.
 *
 * All model metadata (position, rotation, scale, credit) lives here.
 * Coordinates use 1 unit = 1 meter. Terrain covers [-120, 120] on X and Z.
 * Chapter ranges cover 0.00 to 1.00 continuously with no gaps.
 */

export const terrain = {
  size: 240,        // meters; 1 unit = 1 meter
  heightScale: 60,  // meters; heightmap value [0..1] * heightScale
  segments: 160,    // smooth & fast on laptops; mobile overrides to 112
};

/**
 * Trail points [x, z] from base camp to summit, winding through the terrain.
 * The camera follows a CatmullRomCurve3 built from these points.
 */
export const trail = [
  [-82, -82], // 0.00 — Base camp clearing
  [-68, -68], // ~0.07 — Leaving base camp
  [-52, -56], // ~0.15 — The trail & forest entry
  [-36, -42], // ~0.22 — School (cabin checkpoint)
  [-20, -28], // ~0.29 — College ridge
  [-4, -14],  // ~0.37 — Project 1 overlook
  [14, -2],   // ~0.44 — Project 2 switchback
  [26, 14],   // ~0.51 — Project 3 granite ledge
  [18, 32],   // ~0.59 — Internship saddle
  [4, 48],    // ~0.66 — Achievements ascent
  [-10, 62],  // ~0.73 — Skills alpine ridge (snowline)
  [-16, 76],  // ~0.81 — Certifications crest
  [-8, 86],   // ~0.89 — Hobbies high traverse
  [0, 94],    // 1.00 — Summit peak & flag
];

/**
 * Chapter scroll ranges. start/end are normalized scroll positions (0 to 1).
 * Every chapter id must have a matching entry in content.js (chapterContent).
 * Slight continuity with zero gaps; each chapter fades in over its first 15%
 * and fades out over its last 15%.
 */
export const chapters = [
  { id: 'base-camp', start: 0.00, end: 0.09 },
  { id: 'the-trail', start: 0.09, end: 0.18 },
  { id: 'school', start: 0.18, end: 0.26 },
  { id: 'college', start: 0.26, end: 0.34 },
  { id: 'projects', start: 0.34, end: 0.50 },
  { id: 'internship', start: 0.50, end: 0.58 },
  { id: 'achievements', start: 0.58, end: 0.68 },
  { id: 'skills', start: 0.68, end: 0.77 },
  { id: 'certifications', start: 0.77, end: 0.85 },
  { id: 'hobbies', start: 0.85, end: 0.92 },
  { id: 'summit', start: 0.92, end: 1.00 },
];

/**
 * Summit markers placed along the trail.
 * `t` is the scroll progress value where the camera reaches the marker.
 */
export const summits = [
  // Offset slightly off the trail centerline onto the side opposite each chapter card
  { id: 'summit-school', label: 'School', x: -40.5, z: -38.5, chapterId: 'school', t: 0.22 },
  { id: 'summit-college', label: 'LPU', x: -15.5, z: -31.5, chapterId: 'college', t: 0.30 },
  { id: 'summit-project-0', label: 'Student Mgmt', x: -12, z: -15, chapterId: 'projects', projectIndex: 0, t: 0.36 },
  { id: 'summit-project-1', label: 'Prizm-Design', x: 10, z: -11, chapterId: 'projects', projectIndex: 1, t: 0.40 },
  { id: 'summit-project-2', label: 'AI Stock Bot', x: 14, z: 7, chapterId: 'projects', projectIndex: 2, t: 0.44 },
  { id: 'summit-project-3', label: 'Expense Share', x: 30, z: 11, chapterId: 'projects', projectIndex: 3, t: 0.48 },
  { id: 'summit-internship', label: 'LPU Training', x: 13.5, z: 35.5, chapterId: 'internship', t: 0.54 },
];

/**
 * Asset paths referenced by terrain, atmosphere, and UI.
 */
export const environment = {
  hdri: '/hdri/sunset.hdr',
  heightmap: '/textures/terrain/heightmap.png',
  terrainTextures: {
    rockColor: '/textures/terrain/rock_color.jpg',
    rockNormal: '/textures/terrain/rock_normal.jpg',
    rockRough: '/textures/terrain/rock_rough.jpg',
    grassColor: '/textures/terrain/grass_color.jpg',
    grassNormal: '/textures/terrain/grass_normal.jpg',
    grassRough: '/textures/terrain/grass_rough.jpg',
    snowColor: '/textures/terrain/snow_color.jpg',
    snowNormal: '/textures/terrain/snow_normal.jpg',
    snowRough: '/textures/terrain/snow_rough.jpg',
  },
  portrait: '/images/me.jpg',
  resume: '/resume.pdf',
};

/**
 * Model metadata. Every GLB from the brief is referenced here.
 * Origins are assumed to be at base center; wrap in <Center top> if off.
 */
export const models = [
  {
    id: 'pine',
    file: '/models/pine.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Poly Haven',
      author: 'Poly Haven',
      license: 'CC0',
      url: 'https://polyhaven.com/models/nature',
    },
  },
  {
    id: 'rock_a',
    file: '/models/rock_a.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Poly Haven',
      author: 'Poly Haven',
      license: 'CC0',
      url: 'https://polyhaven.com/models/nature',
    },
  },
  {
    id: 'rock_b',
    file: '/models/rock_b.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Poly Haven',
      author: 'Poly Haven',
      license: 'CC0',
      url: 'https://polyhaven.com/models/nature',
    },
  },
  {
    id: 'rock_c',
    file: '/models/rock_c.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Poly Haven',
      author: 'Poly Haven',
      license: 'CC0',
      url: 'https://polyhaven.com/models/nature',
    },
  },
  {
    id: 'cabin',
    file: '/models/cabin.glb',
    position: [-43, 0, -40],
    rotation: [0, 0.72, 0],
    scale: [3.2, 3.2, 3.2],
    credit: {
      source: 'Sketchfab',
      author: 'Rustic Wooden Hut',
      license: 'CC-BY-4.0',
      url: 'https://sketchfab.com',
    },
  },
  {
    id: 'signpost',
    file: '/models/signpost.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Poly Haven',
      author: 'Poly Haven',
      license: 'CC0',
      url: 'https://polyhaven.com',
    },
  },
  {
    id: 'flag',
    file: '/models/flag.glb',
    position: [0, 0, 96],
    rotation: [0, -0.55, 0],
    scale: [1.1, 1.1, 1.1],
    credit: {
      source: 'Poly Haven',
      author: 'Poly Haven',
      license: 'CC0',
      url: 'https://polyhaven.com',
    },
  },
  {
    id: 'campfire',
    file: '/models/campfire.glb',
    position: [-81, 0, -70],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Blender (Custom)',
      author: 'Custom Summit Asset',
      license: 'CC0',
      url: 'https://www.blender.org',
    },
  },
  {
    id: 'cairn',
    file: '/models/cairn.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Blender (Custom)',
      author: 'Custom Summit Asset',
      license: 'CC0',
      url: 'https://www.blender.org',
    },
  },
  {
    id: 'bird',
    file: '/models/bird.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Blender (Custom)',
      author: 'Custom Alpine Golden Eagle',
      license: 'CC0',
      url: 'https://www.blender.org',
    },
  },
  {
    id: 'horizon_mountains',
    file: '/models/horizon_mountains.glb',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    credit: {
      source: 'Blender (Custom)',
      author: 'Custom Alpine Horizon Range',
      license: 'CC0',
      url: 'https://www.blender.org',
    },
  },
];

export const vegetation = {
  pineCount: 280,     // fast, lush desktop canopy; mobile uses 180
  rockCount: 140,     // total across scanned rock variants
  avoidTrailRadius: 7,
  treeline: 0.55,     // normalized height (0–1) above which pines stop
  snowline: 0.72,     // normalized height (0–1) above which snow fades in
};

export const scroll = {
  trackVh: 1450,
  snapToChapters: false,
};

/**
 * Deduplicated credits derived from all models and terrain/environment assets.
 */
export const credits = [
  ...models.map((m) => ({ item: m.id, ...m.credit })),
  {
    item: 'Terrain PBR textures (rock, grass, snow)',
    source: 'Poly Haven',
    author: 'Poly Haven',
    license: 'CC0',
    url: 'https://polyhaven.com/textures',
  },
  {
    item: 'Sunset HDRI environment',
    source: 'Poly Haven',
    author: 'Poly Haven',
    license: 'CC0',
    url: 'https://polyhaven.com/hdris',
  },
];

/**
 * Helper to look up model metadata by id.
 */
export function getModelMeta(id) {
  return models.find((m) => m.id === id) || null;
}

/**
 * Altitude mapping (meters above sea level) shown in the header HUD.
 */
export const altitude = {
  minMeters: 1240,
  maxMeters: 3840,
};

const assetProbeCache = new Map();

/**
 * Checks whether a public asset exists and is not an SPA index.html fallback.
 * Results are cached per session so repeated mounts never re-request.
 */
export function probeAsset(url) {
  if (assetProbeCache.has(url)) {
    return assetProbeCache.get(url);
  }
  const promise = fetch(url, { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) return false;
      const contentType = res.headers.get('content-type') || '';
      return !contentType.includes('text/html');
    })
    .catch(() => false);
  assetProbeCache.set(url, promise);
  return promise;
}
