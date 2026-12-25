/**
 * Heightfield terrain mesh plus a distant outer mountain range ring so the
 * playable massif sits inside a vast alpine horizon with no visible edges.
 */
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { environment, vegetation, getModelMeta, probeAsset } from '../../data/assets.js';
import { sampleHeight, size, heightScale, onHeightFieldReady } from '../../lib/heightField.js';
import { createRandom } from '../../lib/random.js';
import { createTerrainMaterial, disposeTerrainMaterial } from './terrainMaterial.js';

function loadOptionalTexture(url, loader) {
  return probeAsset(url).then((exists) => {
    if (!exists) {
      if (import.meta.env.DEV) {
        console.warn(`[Terrain] Missing texture ${url}; using procedural PBR fallback.`);
      }
      return null;
    }
    return new Promise((resolve) => {
      loader.load(
        url,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = 4;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
  });
}

function buildHorizonRangeGeometry() {
  const radialSegs = 128;
  const ringSegs = 8;
  const innerR = 138;
  const outerR = 315;
  const positions = [];
  const colors = [];
  const indices = [];
  const rnd = createRandom(5151);

  const phaseA = rnd() * Math.PI * 2;
  const phaseB = rnd() * Math.PI * 2;
  const cLow = new THREE.Color('#272b33');
  const cMid = new THREE.Color('#474c56');
  const cSnow = new THREE.Color('#c6d2e2');
  const tmp = new THREE.Color();

  for (let r = 0; r <= ringSegs; r++) {
    const rt = r / ringSegs;
    const radius = innerR + (outerR - innerR) * rt;
    const ridgeEnv = Math.sin(rt * Math.PI);

    for (let a = 0; a <= radialSegs; a++) {
      const theta = (a / radialSegs) * Math.PI * 2;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;

      // Multi-harmonic alpine peaks wrapping 360° around the terrain
      const p1 = Math.pow(0.5 + 0.5 * Math.sin(theta * 5 + phaseA), 1.6);
      const p2 = Math.pow(0.5 + 0.5 * Math.cos(theta * 11 + phaseB), 1.8);
      const p3 = 0.5 + 0.5 * Math.sin(theta * 19 + rt * 4.5);
      const h = (14 + p1 * 56 + p2 * 30 + p3 * 12) * Math.pow(ridgeEnv, 0.72) - 8;

      positions.push(x, h, z);

      const hn = Math.max(0, Math.min(1, h / 66));
      if (hn < 0.58) {
        tmp.copy(cLow).lerp(cMid, hn / 0.58);
      } else {
        tmp.copy(cMid).lerp(cSnow, Math.min(1, (hn - 0.58) / 0.28));
      }
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  const stride = radialSegs + 1;
  for (let r = 0; r < ringSegs; r++) {
    for (let a = 0; a < radialSegs; a++) {
      const i0 = r * stride + a;
      const i1 = i0 + 1;
      const i2 = i0 + stride;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export default function Terrain({ segments = 256 }) {
  const [maps, setMaps] = useState({});
  const [hfVersion, setHfVersion] = useState(0);
  const [horizonGlb, setHorizonGlb] = useState(null);

  useEffect(() => {
    const meta = getModelMeta('horizon_mountains');
    if (!meta) return;
    let active = true;
    probeAsset(meta.file).then((exists) => {
      if (!exists || !active) return;
      const loader = new GLTFLoader();
      loader.load(
        meta.file,
        (gltf) => {
          if (!active) return;
          gltf.scene.traverse((obj) => {
            if (obj.isMesh) {
              obj.receiveShadow = true;
              if (obj.material) {
                obj.material.side = THREE.DoubleSide;
                obj.material.envMapIntensity = 0.65;
                obj.material.roughness = 0.94;
              }
            }
          });
          setHorizonGlb(gltf.scene);
        },
        undefined,
        () => {}
      );
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return onHeightFieldReady(() => {
      setHfVersion((v) => v + 1);
    });
  }, []);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    const tt = environment.terrainTextures;

    Promise.all([
      loadOptionalTexture(tt.rockColor, loader),
      loadOptionalTexture(tt.rockNormal, loader),
      loadOptionalTexture(tt.rockRough, loader),
      loadOptionalTexture(tt.grassColor, loader),
      loadOptionalTexture(tt.grassNormal, loader),
      loadOptionalTexture(tt.grassRough, loader),
      loadOptionalTexture(tt.snowColor, loader),
      loadOptionalTexture(tt.snowNormal, loader),
      loadOptionalTexture(tt.snowRough, loader),
    ]).then(
      ([
        rockColorMap,
        rockNormalMap,
        rockRoughMap,
        grassColorMap,
        grassNormalMap,
        grassRoughMap,
        snowColorMap,
        snowNormalMap,
        snowRoughMap,
      ]) => {
        if (!active) {
          [
            rockColorMap, rockNormalMap, rockRoughMap,
            grassColorMap, grassNormalMap, grassRoughMap,
            snowColorMap, snowNormalMap, snowRoughMap,
          ].forEach((t) => t?.dispose());
          return;
        }
        setMaps({
          rockColorMap, rockNormalMap, rockRoughMap,
          grassColorMap, grassNormalMap, grassRoughMap,
          snowColorMap, snowNormalMap, snowRoughMap,
        });
      }
    );

    return () => {
      active = false;
    };
  }, []);

  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(size, size, segments, segments);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, sampleHeight(x, z));
    }
    pos.needsUpdate = true;
    geom.computeVertexNormals();
    return geom;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segments, hfVersion]);

  const horizonGeo = useMemo(() => buildHorizonRangeGeometry(), []);
  const horizonMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.96,
        metalness: 0.0,
        side: THREE.DoubleSide,
        envMapIntensity: 0.55,
      }),
    []
  );

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useEffect(() => {
    return () => {
      horizonGeo.dispose();
      horizonMat.dispose();
    };
  }, [horizonGeo, horizonMat]);

  const material = useMemo(() => {
    return createTerrainMaterial({
      ...maps,
      treeline: vegetation.treeline,
      snowline: vegetation.snowline,
      heightScale,
      tiling: 0.12,
    });
  }, [maps]);

  useEffect(() => {
    return () => {
      disposeTerrainMaterial(material);
      Object.values(maps).forEach((t) => t?.dispose());
    };
  }, [material, maps]);

  return (
    <group name="terrain-system">
      <mesh
        name="terrain-mesh"
        geometry={geometry}
        material={material}
        receiveShadow
      />
      {horizonGlb ? (
        <primitive object={horizonGlb} name="horizon-mountain-range" />
      ) : (
        <mesh
          name="horizon-mountain-range"
          geometry={horizonGeo}
          material={horizonMat}
          receiveShadow
        />
      )}
    </group>
  );
}
