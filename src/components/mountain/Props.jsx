/**
 * Storyline props grounded directly on sampleHeight(x, z):
 *   - Detailed alpine log cabin with plank walls, porch, warm lantern, snow-dusted
 *     roof, ContactShadows, and drifting chimney smoke
 *   - Signposts at each chapter with camera-facing Html labels
 *   - Base camp campfire with stone ring, flickering warm light, embers & smoke
 *   - Summit flag with waving cloth geometry & brass finial
 *   - Soaring ambient valley birds circling below the cloud deck
 *
 * Uses real GLB files whenever present in /public/models/.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Center, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { chapters, summits, getModelMeta, probeAsset } from '../../data/assets.js';
import { chapterContent } from '../../data/content.js';
import { sampleHeight, onHeightFieldReady } from '../../lib/heightField.js';
import { sampleCurve } from '../../lib/trailCurve.js';
import { createRandom } from '../../lib/random.js';

function useOptionalGLB(modelId) {
  const [scene, setScene] = useState(null);
  useEffect(() => {
    const meta = getModelMeta(modelId);
    if (!meta) return;
    let active = true;
    probeAsset(meta.file).then((exists) => {
      if (!exists) {
        if (import.meta.env.DEV) {
          console.warn(`[Props] Missing ${meta.file}; rendering detailed procedural prop.`);
        }
        return;
      }
      const loader = new GLTFLoader();
      loader.load(
        meta.file,
        (gltf) => {
          if (!active) return;
          gltf.scene.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              if (obj.material) obj.material.envMapIntensity = 0.9;
            }
          });
          setScene(gltf.scene);
        },
        undefined,
        () => {}
      );
    });
    return () => {
      active = false;
    };
  }, [modelId]);
  return scene;
}

function createPlankTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rnd = createRandom(2044);

  ctx.fillStyle = '#4e3523';
  ctx.fillRect(0, 0, size, size);

  const plankH = 24;
  for (let y = 0; y < size; y += plankH) {
    const l = 48 + Math.floor(rnd() * 24);
    ctx.fillStyle = `rgb(${l + 30}, ${l + 8}, ${l - 12})`;
    ctx.fillRect(0, y + 1, size, plankH - 2);
    // Horizontal wood grain streaks
    ctx.fillStyle = 'rgba(20, 12, 6, 0.22)';
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(0, y + 3 + rnd() * (plankH - 6), size, 1);
    }
    // Seam line between logs
    ctx.fillStyle = '#24170d';
    ctx.fillRect(0, y, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftDotTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 240, 200, 1)');
  grad.addColorStop(0.35, 'rgba(255, 210, 130, 0.7)');
  grad.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function ProceduralCabin() {
  const plankTex = useMemo(() => createPlankTexture(), []);
  useEffect(() => () => plankTex.dispose(), [plankTex]);

  return (
    <group>
      {/* Stone foundation */}
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.8, 0.65, 5.2]} />
        <meshStandardMaterial color="#4a4642" roughness={0.95} />
      </mesh>
      {/* Timber plank walls */}
      <mesh position={[0, 1.9, -0.3]} castShadow receiveShadow>
        <boxGeometry args={[5.1, 2.55, 3.8]} />
        <meshStandardMaterial map={plankTex} roughness={0.88} />
      </mesh>
      {/* Front porch deck */}
      <mesh position={[0, 0.68, 2.1]} castShadow receiveShadow>
        <boxGeometry args={[5.3, 0.14, 1.25]} />
        <meshStandardMaterial color="#473120" roughness={0.92} />
      </mesh>
      {/* Porch support posts */}
      {[-2.25, 2.25].map((px) => (
        <mesh key={px} position={[px, 1.78, 2.55]} castShadow>
          <cylinderGeometry args={[0.09, 0.1, 2.2, 6]} />
          <meshStandardMaterial color="#3c2818" roughness={0.94} />
        </mesh>
      ))}
      {/* Main pitched roof */}
      <mesh position={[0, 3.9, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <coneGeometry args={[4.45, 2.25, 4]} />
        <meshStandardMaterial color="#2a2623" roughness={0.92} />
      </mesh>
      {/* Light snow cap dusting on cabin roof */}
      <mesh position={[0, 4.18, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[3.95, 1.7, 4]} />
        <meshStandardMaterial color="#ced7e4" roughness={0.78} />
      </mesh>
      {/* Warm wooden front door */}
      <mesh position={[-0.95, 1.55, 1.62]}>
        <boxGeometry args={[0.92, 1.75, 0.08]} />
        <meshStandardMaterial color="#362214" roughness={0.9} />
      </mesh>
      {/* Lit cabin window with mullions */}
      <group position={[1.05, 1.92, 1.62]}>
        <mesh>
          <planeGeometry args={[1.22, 0.96]} />
          <meshStandardMaterial
            color="#f0c97f"
            emissive="#e5a74e"
            emissiveIntensity={1.65}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[1.28, 0.06, 0.04]} />
          <meshStandardMaterial color="#2b1b10" />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[0.06, 1.0, 0.04]} />
          <meshStandardMaterial color="#2b1b10" />
        </mesh>
      </group>
      {/* Porch lantern casting subtle warm glow */}
      <mesh position={[-0.1, 2.52, 2.48]}>
        <boxGeometry args={[0.18, 0.24, 0.18]} />
        <meshStandardMaterial
          color="#f4d89f"
          emissive="#ffae4a"
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        position={[0.2, 2.2, 2.6]}
        color="#ffbb6e"
        intensity={4.2}
        distance={11}
        decay={2}
      />
      {/* Stone chimney */}
      <mesh position={[1.55, 4.35, -0.9]} castShadow>
        <boxGeometry args={[0.72, 2.1, 0.72]} />
        <meshStandardMaterial color="#3e3a36" roughness={0.95} />
      </mesh>
    </group>
  );
}

function CampfireProp({ position }) {
  const glb = useOptionalGLB('campfire');
  const lightRef = useRef();
  const embersRef = useRef();

  const stoneRing = useMemo(() => {
    const stones = [];
    const count = 9;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      stones.push([Math.cos(a) * 0.72, 0.1, Math.sin(a) * 0.72, a]);
    }
    return stones;
  }, []);

  const emberGeo = useMemo(() => {
    const rnd = createRandom(7701);
    const count = 34;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rnd() - 0.5) * 0.75;
      positions[i * 3 + 1] = rnd() * 2.4;
      positions[i * 3 + 2] = (rnd() - 0.5) * 0.75;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  const emberTex = useMemo(() => createSoftDotTexture(), []);
  useEffect(() => () => {
    emberGeo.dispose();
    emberTex.dispose();
  }, [emberGeo, emberTex]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (lightRef.current) {
      lightRef.current.intensity = 6.5 + Math.sin(t * 7.2) * 1.2 + Math.cos(t * 13.4) * 0.75;
    }
    const pts = embersRef.current;
    if (pts) {
      const pos = pts.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + delta * (0.72 + (i % 5) * 0.09);
        if (y > 2.8) y = 0.25;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group position={position} name="campfire-prop">
      {glb ? (
        <Center top>
          <primitive object={glb} />
        </Center>
      ) : (
        <group>
          {/* Circular stone fire ring */}
          {stoneRing.map(([sx, sy, sz, rot], idx) => (
            <mesh key={idx} position={[sx, sy, sz]} rotation={[0, rot, 0]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.18, 0]} />
              <meshStandardMaterial color="#4e4944" roughness={0.95} />
            </mesh>
          ))}
          <mesh rotation={[0, 0.3, Math.PI / 2]} position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 1.05, 6]} />
            <meshStandardMaterial color="#3c281b" roughness={0.95} />
          </mesh>
          <mesh rotation={[0, -0.8, Math.PI / 2]} position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 1.05, 6]} />
            <meshStandardMaterial color="#352216" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <coneGeometry args={[0.3, 0.68, 6]} />
            <meshStandardMaterial
              color="#f2a84c"
              emissive="#ff741c"
              emissiveIntensity={2.35}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
      <pointLight
        ref={lightRef}
        position={[0, 1.05, 0]}
        color="#ffad5c"
        intensity={6.5}
        distance={16}
        decay={2}
      />
      <points ref={embersRef} geometry={emberGeo}>
        <pointsMaterial
          map={emberTex}
          color="#f4d89f"
          size={0.22}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

function SummitFlagProp({ position, rotation, scale }) {
  const glb = useOptionalGLB('flag');
  const clothRef = useRef();

  const clothGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.25, 1.32, 18, 10);
    g.translate(1.125, 0, 0);
    return g;
  }, []);

  useEffect(() => () => clothGeo.dispose(), [clothGeo]);

  useFrame(({ clock }) => {
    if (!clothRef.current) return;
    const t = clock.elapsedTime;
    const pos = clothRef.current.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const amp = Math.max(0, x / 2.25);
      const wave =
        Math.sin(x * 3.1 - t * 4.4 + y * 0.9) * 0.16 +
        Math.sin(x * 6.5 - t * 7.1) * 0.04;
      pos.setZ(i, wave * amp);
    }
    pos.needsUpdate = true;
  });

  return (
    <group position={position} rotation={rotation} scale={scale} name="summit-flag">
      {glb ? (
        <Center top>
          <primitive object={glb} />
        </Center>
      ) : (
        <group>
          <mesh position={[0, 2.35, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.085, 4.7, 8]} />
            <meshStandardMaterial color="#b5a895" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 4.76, 0]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial
              color="#d4af6a"
              emissive="#8c6a3b"
              emissiveIntensity={0.95}
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>
          <mesh ref={clothRef} geometry={clothGeo} position={[0, 3.92, 0]} castShadow>
            <meshStandardMaterial
              color="#d4af6a"
              emissive="#8c6a3b"
              emissiveIntensity={0.38}
              roughness={0.55}
              metalness={0.18}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Flock of high-detail Blender-modeled Alpine Golden Eagles soaring and flapping
 * lazily over the sunlit valley and mountain ridges.
 */
function ValleyBirds() {
  const birdScene = useOptionalGLB('bird');
  const groupRefs = useRef([]);
  const leftWings = useRef([]);
  const rightWings = useRef([]);

  const specs = useMemo(() => {
    const rnd = createRandom(3318);
    return Array.from({ length: 7 }, (_, i) => ({
      radius: 17 + rnd() * 20,
      height: 23 + rnd() * 14,
      speed: 0.14 + rnd() * 0.10,
      offset: (i / 7) * Math.PI * 2,
      flapSpeed: 3.1 + rnd() * 1.4,
      glidePhase: rnd() * Math.PI * 2,
      scale: 1.35 + rnd() * 0.5,
      centerX: i < 5 ? -35 : -10,
      centerZ: i < 5 ? -35 : 42,
      bobAmp: 1.1 + rnd() * 0.8,
      bankAngle: 0.24 + rnd() * 0.14,
    }));
  }, []);

  const clones = useMemo(() => {
    if (!birdScene) return [];
    return specs.map((spec) => {
      const root = birdScene.clone(true);
      root.scale.setScalar(spec.scale);
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = false;
          obj.receiveShadow = false;
          if (obj.material) {
            obj.material.envMapIntensity = 1.05;
          }
        }
      });
      return {
        root,
        wingL: root.getObjectByName('Bird_Wing_Left') || null,
        wingR: root.getObjectByName('Bird_Wing_Right') || null,
      };
    });
  }, [birdScene, specs]);

  useEffect(() => {
    clones.forEach((c, i) => {
      leftWings.current[i] = c.wingL;
      rightWings.current[i] = c.wingR;
    });
  }, [clones]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    specs.forEach((b, i) => {
      const grp = groupRefs.current[i];
      if (!grp) return;

      const angle = t * b.speed + b.offset;
      const bob = Math.sin(t * 0.62 + i * 1.3) * b.bobAmp;
      const bobVel = Math.cos(t * 0.62 + i * 1.3) * 0.62 * b.bobAmp;

      grp.position.set(
        b.centerX + Math.cos(angle) * b.radius,
        b.height + bob,
        b.centerZ + Math.sin(angle) * b.radius
      );
      // Tangent heading along circular path (+Z is forward in bird.glb)
      grp.rotation.y = -angle;
      // Natural banking into the turn + gentle pitch with vertical climb/descent
      grp.rotation.z = -b.bankAngle + Math.sin(t * 0.45 + b.glidePhase) * 0.06;
      grp.rotation.x = THREE.MathUtils.clamp(-bobVel * 0.14, -0.18, 0.18);

      // Alternating soaring glide and slow powerful golden-eagle wingbeats
      const glideCycle = Math.sin(t * 0.48 + b.glidePhase);
      const flapBlend = THREE.MathUtils.smoothstep(glideCycle, -0.15, 0.55);
      const soarDihedral = 0.12 + Math.sin(t * 1.1 + b.offset) * 0.035;
      const flapWave = Math.sin(t * b.flapSpeed + b.offset) * 0.42;
      const wingAngle = THREE.MathUtils.lerp(soarDihedral, flapWave, flapBlend);

      if (leftWings.current[i]) leftWings.current[i].rotation.z = -wingAngle;
      if (rightWings.current[i]) rightWings.current[i].rotation.z = wingAngle;
    });
  });

  if (!clones.length) return null;

  return (
    <group name="valley-birds">
      {clones.map((c, i) => (
        <group key={i} ref={(el) => { groupRefs.current[i] = el; }}>
          <primitive object={c.root} />
        </group>
      ))}
    </group>
  );
}

function createSignTextTexture(label) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // Weathered dark cedar background
  ctx.fillStyle = '#4c3523';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle horizontal grain lines
  ctx.fillStyle = 'rgba(20, 12, 6, 0.28)';
  for (let y = 8; y < canvas.height; y += 14) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  // Painted border
  ctx.strokeStyle = 'rgba(212, 175, 106, 0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Carved cream/gold lettering
  ctx.fillStyle = '#f4efe6';
  ctx.font = '600 44px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase().slice(0, 18), canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function SignpostItem({ position, label, facePoint }) {
  const textTex = useMemo(() => createSignTextTexture(label), [label]);
  useEffect(() => () => textTex.dispose(), [textTex]);

  // Gently angle the wooden board to face the approaching climber on the trail
  const yaw = useMemo(() => {
    if (!facePoint) return 0;
    return Math.atan2(facePoint[0] - position[0], facePoint[2] - position[2]);
  }, [facePoint, position]);

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Grounded stone collar */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#4e4944" roughness={0.95} />
      </mesh>
      {/* Square weathered timber post (sits behind the plank so it never clips text) */}
      <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 1.92, 0.14]} />
        <meshStandardMaterial color="#3f2c1e" roughness={0.92} />
      </mesh>
      {/* Double-sided wooden trail board mounted cleanly in front of the post */}
      <mesh position={[0, 1.56, 0.11]} castShadow receiveShadow>
        <boxGeometry args={[1.76, 0.5, 0.08]} />
        <meshStandardMaterial color="#4a3423" roughness={0.86} />
      </mesh>
      {/* Front carved text plate (clear of the post) */}
      <mesh position={[0, 1.56, 0.155]}>
        <planeGeometry args={[1.66, 0.44]} />
        <meshStandardMaterial map={textTex} roughness={0.78} />
      </mesh>
      {/* Back carved text plate (mounted behind post) */}
      <mesh position={[0, 1.56, -0.11]} castShadow>
        <boxGeometry args={[1.76, 0.5, 0.08]} />
        <meshStandardMaterial color="#4a3423" roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.56, -0.155]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.66, 0.44]} />
        <meshStandardMaterial map={textTex} roughness={0.78} />
      </mesh>
      {/* Small weather cap on post */}
      <mesh position={[0, 1.95, 0]} castShadow>
        <boxGeometry args={[0.22, 0.06, 0.22]} />
        <meshStandardMaterial color="#2f2218" roughness={0.9} />
      </mesh>
    </group>
  );
}

export default function Props() {
  const cabinGlb = useOptionalGLB('cabin');
  const [hfVersion, setHfVersion] = useState(0);

  useEffect(() => {
    return onHeightFieldReady(() => setHfVersion((v) => v + 1));
  }, []);

  const placements = useMemo(() => {
    const cabinMeta = getModelMeta('cabin');
    const flagMeta = getModelMeta('flag');
    const campMeta = getModelMeta('campfire');

    const cabinPos = [
      cabinMeta.position[0],
      sampleHeight(cabinMeta.position[0], cabinMeta.position[2]) - 0.14,
      cabinMeta.position[2],
    ];
    const flagPos = [
      flagMeta.position[0],
      sampleHeight(flagMeta.position[0], flagMeta.position[2]) - 0.05,
      flagMeta.position[2],
    ];
    const campPos = [
      campMeta.position[0],
      sampleHeight(campMeta.position[0], campMeta.position[2]),
      campMeta.position[2],
    ];

    const markerChapters = new Set(summits.map((s) => s.chapterId));
    const signpostList = chapters
      .filter((ch) => !markerChapters.has(ch.id) && ch.id !== 'base-camp')
      .map((ch, i) => {
        const midT = (ch.start + ch.end) * 0.5;
        const sample = sampleCurve(midT);
        const approach = sampleCurve(Math.max(0, ch.start - 0.02));
        const sideOffset = i % 2 === 0 ? -4.4 : 4.4;
        const x = sample.x + sideOffset;
        const z = sample.z - sideOffset * 0.35;
        return {
          id: ch.id,
          label: chapterContent[ch.id]?.title || ch.id,
          position: [x, sampleHeight(x, z), z],
          facePoint: [approach.x, approach.y, approach.z],
        };
      });

    return {
      cabinPos,
      cabinRot: cabinMeta.rotation,
      cabinScale: cabinMeta.scale,
      flagPos,
      flagRot: flagMeta.rotation,
      flagScale: flagMeta.scale,
      campPos,
      signpostList,
      summitCount: summits.length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hfVersion]);

  return (
    <group name="props-group">
      <group
        position={placements.cabinPos}
        rotation={placements.cabinRot}
        scale={placements.cabinScale}
        name="cabin-prop"
      >
        {cabinGlb ? (
          <primitive object={cabinGlb} />
        ) : (
          <ProceduralCabin />
        )}
        <ContactShadows
          frames={1}
          position={[0, 0.04, 0]}
          opacity={0.55}
          scale={13}
          blur={1.8}
          far={6}
        />
      </group>

      <CampfireProp position={placements.campPos} />

      <SummitFlagProp
        position={placements.flagPos}
        rotation={placements.flagRot}
        scale={placements.flagScale}
      />

      <ValleyBirds />

      {placements.signpostList.map((sign) => (
        <SignpostItem
          key={sign.id}
          position={sign.position}
          label={sign.label}
          facePoint={sign.facePoint}
        />
      ))}
    </group>
  );
}
