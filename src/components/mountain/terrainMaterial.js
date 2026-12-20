/**
 * Photorealistic triplanar PBR terrain material patched via
 * MeshStandardMaterial.onBeforeCompile.
 *
 * Features:
 *   - Dual-scale anti-tiling triplanar sampling (0.12 + 0.028 repeats/m)
 *   - Baked 256×256 seamless-feeling procedural albedo + normal + roughness
 *     maps whenever external PBR JPGs are absent
 *   - Worn packed dirt/gravel trail ribbon blended from a pre-baked trail mask
 *   - Height + slope biome transitions (grass → scree/rock → alpine snow)
 *   - Macro color variation & subtle crevice AO darkening on steep concavities
 *   - Subtle sunlit snow crystal sparkle/glint above the snowline
 */
import * as THREE from 'three';
import { terrain, trail } from '../../data/assets.js';

function hash(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicNoise(x, y, period, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const x0 = ((ix % period) + period) % period;
  const y0 = ((iy % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;

  const a = hash(x0, y0, seed);
  const b = hash(x1, y0, seed);
  const c = hash(x0, y1, seed);
  const d = hash(x1, y1, seed);

  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function tileableFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += periodicNoise(u * period, v * period, period, seed + i * 19.3) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

/**
 * Generates a matched set of tileable albedo, tangent-normal, and roughness
 * DataTextures from a procedural heightfield so grazing sunlight catches real
 * micro-relief even before external scanned textures are added.
 */
function buildProceduralPBRSet({
  size = 256,
  baseHex,
  darkHex,
  highlightHex,
  period = 6,
  seed = 1,
  normalStrength = 2.6,
  roughMin = 0.65,
  roughMax = 0.95,
}) {
  const hField = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const f = tileableFbm(u, v, period, 5, seed);
      const fine = periodicNoise(u * 48, v * 48, 48, seed + 101);
      hField[y * size + x] = Math.max(0, Math.min(1, f * 0.78 + fine * 0.22));
    }
  }

  const cDark = new THREE.Color(darkHex);
  const cBase = new THREE.Color(baseHex);
  const cHigh = new THREE.Color(highlightHex);
  const tmp = new THREE.Color();

  const colorData = new Uint8Array(size * size * 4);
  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const h = hField[i];

      if (h < 0.5) {
        tmp.copy(cDark).lerp(cBase, h * 2);
      } else {
        tmp.copy(cBase).lerp(cHigh, (h - 0.5) * 2);
      }

      const o = i * 4;
      colorData[o] = Math.round(tmp.r * 255);
      colorData[o + 1] = Math.round(tmp.g * 255);
      colorData[o + 2] = Math.round(tmp.b * 255);
      colorData[o + 3] = 255;

      // Central difference normal calculation wrapped seamlessly
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      const dx = (hField[y * size + xp] - hField[y * size + xm]) * normalStrength;
      const dy = (hField[yp * size + x] - hField[ym * size + x]) * normalStrength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      normalData[o] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;

      // Lower crevices slightly rougher; exposed ridges slightly smoother
      const rVal = roughMax - h * (roughMax - roughMin);
      const rByte = Math.round(Math.max(0, Math.min(1, rVal)) * 255);
      roughData[o] = rByte;
      roughData[o + 1] = rByte;
      roughData[o + 2] = rByte;
      roughData[o + 3] = 255;
    }
  }

  const mkTex = (data, isSRGB) => {
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  };

  return {
    color: mkTex(colorData, true),
    normal: mkTex(normalData, false),
    rough: mkTex(roughData, false),
  };
}

/**
 * Bakes a smooth 256×256 world-space mask (1 on the trail, 0 off-trail) from
 * the trail polyline so the fragment shader blends dirt in a single texture fetch.
 */
function buildTrailMaskTexture(texSize = 256) {
  const data = new Uint8Array(texSize * texSize * 4);
  const half = terrain.size * 0.5;

  for (let py = 0; py < texSize; py++) {
    for (let px = 0; px < texSize; px++) {
      const wx = (px / (texSize - 1)) * terrain.size - half;
      const wz = (py / (texSize - 1)) * terrain.size - half;

      let minDistSq = Infinity;
      for (let i = 0; i < trail.length - 1; i++) {
        const [ax, az] = trail[i];
        const [bx, bz] = trail[i + 1];
        const vx = bx - ax;
        const vz = bz - az;
        const lenSq = vx * vx + vz * vz;
        let proj = 0;
        if (lenSq > 0) {
          proj = Math.max(0, Math.min(1, ((wx - ax) * vx + (wz - az) * vz) / lenSq));
        }
        const dx = wx - (ax + vx * proj);
        const dz = wz - (az + vz * proj);
        const dSq = dx * dx + dz * dz;
        if (dSq < minDistSq) minDistSq = dSq;
      }

      const d = Math.sqrt(minDistSq);
      // Slight organic edge jitter
      const jitter = (periodicNoise(px * 0.25, py * 0.25, 64, 9.7) - 0.5) * 0.8;
      const mask = 1 - Math.max(0, Math.min(1, (d + jitter - 1.15) / 2.2));
      const byte = Math.round(mask * mask * (3 - 2 * mask) * 255);
      const o = (py * texSize + px) * 4;
      data[o] = byte;
      data[o + 1] = byte;
      data[o + 2] = byte;
      data[o + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, texSize, texSize, THREE.RGBAFormat);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainMaterial({
  rockColorMap = null,
  rockNormalMap = null,
  rockRoughMap = null,
  grassColorMap = null,
  grassNormalMap = null,
  grassRoughMap = null,
  snowColorMap = null,
  snowNormalMap = null,
  snowRoughMap = null,
  treeline = 0.55,
  snowline = 0.72,
  heightScale = 60,
  tiling = 0.12,
} = {}) {
  const ownedTextures = [];
  const track = (t) => {
    ownedTextures.push(t);
    return t;
  };

  const rockSet =
    rockColorMap && rockNormalMap && rockRoughMap
      ? null
      : buildProceduralPBRSet({
          darkHex: '#2e2b29',
          baseHex: '#59534e',
          highlightHex: '#847b72',
          period: 6,
          seed: 3.1,
          normalStrength: 4.8,
          roughMin: 0.76,
          roughMax: 0.96,
        });

  const grassSet =
    grassColorMap && grassNormalMap && grassRoughMap
      ? null
      : buildProceduralPBRSet({
          darkHex: '#24301c',
          baseHex: '#3e4f2f',
          highlightHex: '#636d40',
          period: 8,
          seed: 14.7,
          normalStrength: 2.8,
          roughMin: 0.74,
          roughMax: 0.94,
        });

  const snowSet =
    snowColorMap && snowNormalMap && snowRoughMap
      ? null
      : buildProceduralPBRSet({
          darkHex: '#b4c2d8',
          baseHex: '#d7e0ec',
          highlightHex: '#f1f5fa',
          period: 5,
          seed: 29.4,
          normalStrength: 1.9,
          roughMin: 0.42,
          roughMax: 0.72,
        });

  const dirtSet = buildProceduralPBRSet({
    darkHex: '#33281e',
    baseHex: '#5b4837',
    highlightHex: '#7d6650',
    period: 10,
    seed: 44.2,
    normalStrength: 3.4,
    roughMin: 0.82,
    roughMax: 0.97,
  });

  if (rockSet) {
    track(rockSet.color); track(rockSet.normal); track(rockSet.rough);
  }
  if (grassSet) {
    track(grassSet.color); track(grassSet.normal); track(grassSet.rough);
  }
  if (snowSet) {
    track(snowSet.color); track(snowSet.normal); track(snowSet.rough);
  }
  track(dirtSet.color); track(dirtSet.normal); track(dirtSet.rough);

  const trailMaskTex = track(buildTrailMaskTexture(256));

  const rCol = rockColorMap || rockSet.color;
  const gCol = grassColorMap || grassSet.color;
  const sCol = snowColorMap || snowSet.color;
  const dCol = dirtSet.color;

  const rNrm = rockNormalMap || rockSet.normal;
  const gNrm = grassNormalMap || grassSet.normal;
  const sNrm = snowNormalMap || snowSet.normal;
  const dNrm = dirtSet.normal;

  const rRgh = rockRoughMap || rockSet.rough;
  const gRgh = grassRoughMap || grassSet.rough;
  const sRgh = snowRoughMap || snowSet.rough;
  const dRgh = dirtSet.rough;

  [rCol, gCol, sCol, dCol].forEach((map) => {
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
  });
  [rNrm, gNrm, sNrm, dNrm, rRgh, gRgh, sRgh, dRgh].forEach((map) => {
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.NoColorSpace;
  });

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.85,
  });

  material.userData.ownedTextures = ownedTextures;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTreeline = { value: treeline };
    shader.uniforms.uSnowline = { value: snowline };
    shader.uniforms.uHeightScale = { value: heightScale };
    shader.uniforms.uTerrainSize = { value: terrain.size };
    shader.uniforms.uTiling = { value: tiling };

    shader.uniforms.uRockColor = { value: rCol };
    shader.uniforms.uGrassColor = { value: gCol };
    shader.uniforms.uSnowColor = { value: sCol };
    shader.uniforms.uDirtColor = { value: dCol };

    shader.uniforms.uRockNormal = { value: rNrm };
    shader.uniforms.uGrassNormal = { value: gNrm };
    shader.uniforms.uSnowNormal = { value: sNrm };
    shader.uniforms.uDirtNormal = { value: dNrm };

    shader.uniforms.uRockRough = { value: rRgh };
    shader.uniforms.uGrassRough = { value: gRgh };
    shader.uniforms.uSnowRough = { value: sRgh };
    shader.uniforms.uDirtRough = { value: dRgh };

    shader.uniforms.uTrailMask = { value: trailMaskTex };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vTriWorldPos;
        varying vec3 vTriWorldNormal;
        `
      )
      .replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 triWp = modelMatrix * vec4(transformed, 1.0);
        vTriWorldPos = triWp.xyz;
        vTriWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
        #include <common>
        uniform float uTreeline;
        uniform float uSnowline;
        uniform float uHeightScale;
        uniform float uTerrainSize;
        uniform float uTiling;
        uniform sampler2D uRockColor;
        uniform sampler2D uGrassColor;
        uniform sampler2D uSnowColor;
        uniform sampler2D uDirtColor;
        uniform sampler2D uRockNormal;
        uniform sampler2D uGrassNormal;
        uniform sampler2D uSnowNormal;
        uniform sampler2D uDirtNormal;
        uniform sampler2D uRockRough;
        uniform sampler2D uGrassRough;
        uniform sampler2D uSnowRough;
        uniform sampler2D uDirtRough;
        uniform sampler2D uTrailMask;
        varying vec3 vTriWorldPos;
        varying vec3 vTriWorldNormal;

        vec3 triWeights(vec3 n) {
          vec3 w = pow(abs(n), vec3(4.5));
          return w / max(w.x + w.y + w.z, 1e-5);
        }

        // Dual-scale anti-tiling triplanar color lookup
        vec3 sampleTriColor(sampler2D tex, vec3 p, vec3 w) {
          float s1 = uTiling;
          float s2 = uTiling * 0.23;
          vec3 c1 = texture2D(tex, p.zy * s1).rgb * w.x +
                    texture2D(tex, p.xz * s1).rgb * w.y +
                    texture2D(tex, p.xy * s1).rgb * w.z;
          vec3 c2 = texture2D(tex, (p.zy + 17.3) * s2).rgb * w.x +
                    texture2D(tex, (p.xz - 11.9) * s2).rgb * w.y +
                    texture2D(tex, (p.xy + 6.4) * s2).rgb * w.z;
          return mix(c1, c2, 0.36);
        }

        float sampleTriFloat(sampler2D tex, vec3 p, vec3 w) {
          float s1 = uTiling;
          return texture2D(tex, p.zy * s1).r * w.x +
                 texture2D(tex, p.xz * s1).r * w.y +
                 texture2D(tex, p.xy * s1).r * w.z;
        }

        vec3 sampleTriNormalDetail(sampler2D tex, vec3 p, vec3 w) {
          float s1 = uTiling;
          vec3 nx = texture2D(tex, p.zy * s1).xyz * 2.0 - 1.0;
          vec3 ny = texture2D(tex, p.xz * s1).xyz * 2.0 - 1.0;
          vec3 nz = texture2D(tex, p.xy * s1).xyz * 2.0 - 1.0;
          return nx * w.x + ny * w.y + nz * w.z;
        }

        float sparkleHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        `
      )
      .replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        vec3 triW = triWeights(vTriWorldNormal);
        float triSlope = 1.0 - clamp(vTriWorldNormal.y, 0.0, 1.0);
        float triHeight = clamp(vTriWorldPos.y / max(uHeightScale, 0.001), 0.0, 1.0);

        // Low-frequency organic warp breaks up straight contour lines
        float macroNoise = sin(vTriWorldPos.x * 0.055) * cos(vTriWorldPos.z * 0.055);
        float warpedHeight = triHeight + macroNoise * 0.045;

        float rockSlopeMask = smoothstep(0.16, 0.29, triSlope);
        float snowMask = smoothstep(uSnowline - 0.08, uSnowline + 0.05, warpedHeight) *
                         (1.0 - smoothstep(0.24, 0.40, triSlope));
        float grassMask = (1.0 - smoothstep(uTreeline - 0.06, uTreeline + 0.05, warpedHeight)) *
                          (1.0 - rockSlopeMask) * (1.0 - snowMask);
        float rockMask = clamp(1.0 - grassMask - snowMask, 0.0, 1.0);

        // Trail dirt mask lookup mapped from [-size/2, size/2]
        vec2 trailUv = (vTriWorldPos.xz + uTerrainSize * 0.5) / uTerrainSize;
        float trailMask = texture2D(uTrailMask, clamp(trailUv, 0.0, 1.0)).r;
        // Fade trail softly into snow near the very peak
        trailMask *= (1.0 - smoothstep(uSnowline + 0.02, uSnowline + 0.16, triHeight) * 0.72);

        vec3 rockAlbedo = sampleTriColor(uRockColor, vTriWorldPos, triW);
        vec3 grassAlbedo = sampleTriColor(uGrassColor, vTriWorldPos, triW);
        vec3 snowAlbedo = sampleTriColor(uSnowColor, vTriWorldPos, triW);
        vec3 dirtAlbedo = sampleTriColor(uDirtColor, vTriWorldPos, triW);

        // Subtle macro warmth/coolness variation across the massif
        float macroTint = 0.90 + 0.18 * (0.5 + 0.5 * sin(vTriWorldPos.x * 0.04 + vTriWorldPos.z * 0.032));
        vec3 baseCol = (rockAlbedo * rockMask + grassAlbedo * grassMask + snowAlbedo * snowMask) * macroTint;
        // Slight rock darkening on sheer cliffs mimics crevice ambient occlusion
        baseCol *= (1.0 - rockSlopeMask * 0.18);

        diffuseColor.rgb = mix(baseCol, dirtAlbedo * 0.95, trailMask * 0.88);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        float roughnessFactor = roughness;
        float rRock = sampleTriFloat(uRockRough, vTriWorldPos, triW);
        float rGrass = sampleTriFloat(uGrassRough, vTriWorldPos, triW);
        float rSnow = sampleTriFloat(uSnowRough, vTriWorldPos, triW);
        float rDirt = sampleTriFloat(uDirtRough, vTriWorldPos, triW);
        float bioRough = rRock * rockMask + rGrass * grassMask + rSnow * snowMask;
        roughnessFactor *= mix(bioRough, rDirt, trailMask * 0.85);
        `
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
        #include <normal_fragment_maps>
        vec3 nBio = sampleTriNormalDetail(uRockNormal, vTriWorldPos, triW) * rockMask * 1.15
                  + sampleTriNormalDetail(uGrassNormal, vTriWorldPos, triW) * grassMask * 0.65
                  + sampleTriNormalDetail(uSnowNormal, vTriWorldPos, triW) * snowMask * 0.42;
        vec3 nDirt = sampleTriNormalDetail(uDirtNormal, vTriWorldPos, triW) * 0.85;
        vec3 nFinal = mix(nBio, nDirt, trailMask * 0.88);
        normal = normalize(normal + nFinal * 0.52);
        `
      )
      .replace(
        '#include <dithering_fragment>',
        `
        // Sunlit snow micro-facet crystal glint
        if (snowMask > 0.2) {
          vec2 cell = floor(vTriWorldPos.xz * 7.5);
          float sp = sparkleHash(cell);
          float glint = pow(max(0.0, sp - 0.96) * 25.0, 2.5);
          gl_FragColor.rgb += vec3(0.95, 0.92, 0.86) * glint * snowMask * 0.35;
        }
        #include <dithering_fragment>
        `
      );
  };

  material.customProgramCacheKey = () => `summit-triplanar-v2-${treeline}-${snowline}-${tiling}`;
  return material;
}

export function disposeTerrainMaterial(material) {
  if (!material) return;
  const owned = material.userData?.ownedTextures || [];
  owned.forEach((t) => t.dispose());
  material.dispose();
}
