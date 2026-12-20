/**
 * Lighting, HDRI environment, physical-style sunset sky dome (with sun disc,
 * horizon scattering band, and twilight stars), drifting multi-layer cloud
 * deck below the summit, and scroll-linked color mood:
 *   - 0.0–0.3: warm golden hour (base camp)
 *   - 0.3–0.7: neutral crisp alpine daylight
 *   - 0.7–1.0: cool blue dusk above the clouds with twinkling stars
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { environment, probeAsset } from '../../data/assets.js';
import { progressRef } from '../../hooks/useScrollProgress.js';
import { createRandom } from '../../lib/random.js';

const SUN_GOLD = new THREE.Color('#ffd38e');
const SUN_DAY = new THREE.Color('#fff9f0');
const SUN_DUSK = new THREE.Color('#a4c2f2');

const FOG_GOLD = new THREE.Color('#5c4334');
const FOG_DAY = new THREE.Color('#5f7287');
const FOG_DUSK = new THREE.Color('#19253f');

const SKY_TOP_GOLD = new THREE.Color('#27314e');
const SKY_TOP_DAY = new THREE.Color('#2c5280');
const SKY_TOP_DUSK = new THREE.Color('#0c1429');

const SKY_HORIZON_GOLD = new THREE.Color('#e0935c');
const SKY_HORIZON_DAY = new THREE.Color('#9db5ce');
const SKY_HORIZON_DUSK = new THREE.Color('#354d78');

const CLOUD_GOLD = new THREE.Color('#f7cca3');
const CLOUD_DAY = new THREE.Color('#edf2f8');
const CLOUD_DUSK = new THREE.Color('#667fa8');

function createStarSpriteTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 250, 240, 1)');
  grad.addColorStop(0.28, 'rgba(240, 232, 220, 0.72)');
  grad.addColorStop(1, 'rgba(240, 232, 220, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const tmpSun = new THREE.Color();
const tmpFog = new THREE.Color();
const tmpTop = new THREE.Color();
const tmpHorizon = new THREE.Color();
const tmpCloud = new THREE.Color();
const sunDir = new THREE.Vector3(0.76, 0.21, -0.45).normalize();

export default function Atmosphere() {
  const { scene, camera } = useThree();
  const sunRef = useRef();
  const hemiRef = useRef();
  const fogRef = useRef();
  const starsMatRef = useRef();
  const [hasHdri, setHasHdri] = useState(false);

  useEffect(() => {
    let active = true;
    probeAsset(environment.hdri).then((exists) => {
      if (!active) return;
      if (!exists && import.meta.env.DEV) {
        console.warn(`[Atmosphere] Missing ${environment.hdri}; using procedural sunset Lightformers.`);
      }
      setHasHdri(exists);
    });
    return () => {
      active = false;
    };
  }, []);

  // Scattering-inspired sky dome with glowing sun disc
  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: SKY_TOP_GOLD.clone() },
        uHorizonColor: { value: SKY_HORIZON_GOLD.clone() },
        uSunColor: { value: SUN_GOLD.clone() },
        uSunDir: { value: sunDir.clone() },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        varying vec3 vDir;

        void main() {
          float elev = clamp(vDir.y, -0.25, 1.0);
          float h = clamp(elev * 1.18 + 0.06, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.68));

          // Warm Mie atmospheric scatter halo around the sun
          float sunDot = max(0.0, dot(normalize(vDir), normalize(uSunDir)));
          float halo = pow(sunDot, 12.0) * 0.42;
          float disc = smoothstep(0.9986, 0.9996, sunDot) * 2.2;
          float horizonBand = exp(-abs(elev) * 9.5) * 0.34;

          sky += uSunColor * (halo + disc + horizonBand * pow(sunDot, 2.0));
          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });
  }, []);

  // Layered FBM cloud deck sitting below the summit so climbers ascend above it
  const cloudMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: CLOUD_GOLD.clone() },
        uSunColor: { value: SUN_GOLD.clone() },
        uOpacity: { value: 0.42 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform vec3 uSunColor;
        uniform float uOpacity;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += noise(p) * a;
            p *= 2.08;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 p = (vUv - 0.5) * 9.0;
          vec2 drift = vec2(uTime * 0.045, uTime * 0.018);
          float c = fbm(p + drift);
          float detail = fbm(p * 1.9 - drift * 1.3);
          float density = smoothstep(0.46, 0.78, c * 0.75 + detail * 0.35);

          // Soft circular radial fade so cloud planes have no harsh corners
          float radial = 1.0 - smoothstep(0.28, 0.5, length(vUv - 0.5));
          float alpha = density * radial * uOpacity;
          if (alpha < 0.01) discard;

          vec3 col = mix(uColor * 0.72, uSunColor * 1.08, smoothstep(0.48, 0.85, c));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, []);

  // Starfield dome visible in upper dusk altitudes
  const starsGeo = useMemo(() => {
    const rnd = createRandom(8842);
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = rnd();
      const v = rnd();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(0.15 + v * 0.85); // upper hemisphere only
      const r = 340;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  const starTex = useMemo(() => createStarSpriteTexture(), []);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      cloudMaterial.dispose();
      starsGeo.dispose();
      starTex.dispose();
    };
  }, [skyMaterial, cloudMaterial, starsGeo, starTex]);

  useFrame(({ clock }) => {
    const t = progressRef.current;

    if (t <= 0.3) {
      const k = t / 0.3;
      tmpSun.copy(SUN_GOLD).lerp(SUN_DAY, k * 0.55);
      tmpFog.copy(FOG_GOLD).lerp(FOG_DAY, k * 0.45);
      tmpTop.copy(SKY_TOP_GOLD).lerp(SKY_TOP_DAY, k * 0.45);
      tmpHorizon.copy(SKY_HORIZON_GOLD).lerp(SKY_HORIZON_DAY, k * 0.45);
      tmpCloud.copy(CLOUD_GOLD).lerp(CLOUD_DAY, k * 0.45);
    } else if (t <= 0.7) {
      const k = (t - 0.3) / 0.4;
      tmpSun.copy(SUN_GOLD).lerp(SUN_DAY, 0.55 + k * 0.45);
      tmpFog.copy(FOG_DAY);
      tmpTop.copy(SKY_TOP_DAY);
      tmpHorizon.copy(SKY_HORIZON_DAY);
      tmpCloud.copy(CLOUD_DAY);
    } else {
      const k = (t - 0.7) / 0.3;
      tmpSun.copy(SUN_DAY).lerp(SUN_DUSK, k);
      tmpFog.copy(FOG_DAY).lerp(FOG_DUSK, k);
      tmpTop.copy(SKY_TOP_DAY).lerp(SKY_TOP_DUSK, k);
      tmpHorizon.copy(SKY_HORIZON_DAY).lerp(SKY_HORIZON_DUSK, k);
      tmpCloud.copy(CLOUD_DAY).lerp(CLOUD_DUSK, k);
    }

    if (fogRef.current) {
      fogRef.current.color.copy(tmpFog);
      // Softer golden valley mist clearing gently near summit altitude
      fogRef.current.density = THREE.MathUtils.lerp(0.0068, 0.0046, t);
    }
    scene.background = tmpFog;
    skyMaterial.uniforms.uTopColor.value.copy(tmpTop);
    skyMaterial.uniforms.uHorizonColor.value.copy(tmpHorizon);
    skyMaterial.uniforms.uSunColor.value.copy(tmpSun);

    // Subtle sun drop toward horizon near summit dusk
    sunDir.set(0.76, THREE.MathUtils.lerp(0.24, 0.11, t), -0.45).normalize();
    skyMaterial.uniforms.uSunDir.value.copy(sunDir);

    cloudMaterial.uniforms.uTime.value = clock.elapsedTime;
    cloudMaterial.uniforms.uColor.value.copy(tmpCloud);
    cloudMaterial.uniforms.uSunColor.value.copy(tmpSun);

    if (starsMatRef.current) {
      starsMatRef.current.opacity = THREE.MathUtils.smoothstep(t, 0.62, 0.94) * 0.9;
    }

    if (sunRef.current) {
      sunRef.current.color.copy(tmpSun);
      sunRef.current.intensity = THREE.MathUtils.lerp(3.45, 2.35, Math.max(0, (t - 0.7) / 0.3));
      sunRef.current.position.set(
        camera.position.x + sunDir.x * 115,
        camera.position.y + sunDir.y * 115,
        camera.position.z + sunDir.z * 115
      );
      sunRef.current.target.position.copy(camera.position);
      sunRef.current.target.updateMatrixWorld();
    }

    if (hemiRef.current) {
      hemiRef.current.color.copy(tmpSun);
    }
  });

  return (
    <group name="atmosphere-group">
      <fogExp2 ref={fogRef} attach="fog" args={['#5c4334', 0.0068]} />

      {/* Physical-style sunset sky dome */}
      <mesh material={skyMaterial} scale={[380, 380, 380]} name="sky-dome">
        <sphereGeometry args={[1, 32, 20]} />
      </mesh>

      {/* Twilight starfield fading in near summit with soft round sprites */}
      <points geometry={starsGeo} name="twilight-stars">
        <pointsMaterial
          ref={starsMatRef}
          map={starTex}
          color="#f8f2e6"
          size={3.2}
          sizeAttenuation={false}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>

      {/* Layered cloud deck sitting beneath the summit ridge */}
      <group name="cloud-deck">
        {[29, 34, 39].map((y, idx) => (
          <mesh
            key={`cloud-layer-${y}`}
            material={cloudMaterial}
            position={[0, y, 10 + idx * 14]}
            rotation={[-Math.PI / 2, 0, idx * 0.9]}
            scale={[560, 560, 1]}
          >
            <planeGeometry args={[1, 1]} />
          </mesh>
        ))}
      </group>

      {hasHdri ? (
        <Environment files={environment.hdri} environmentIntensity={0.95} background={false} />
      ) : (
        <Environment resolution={128} frames={1} environmentIntensity={0.85} background={false}>
          <Lightformer
            form="ring"
            intensity={2.0}
            color="#f0d9a6"
            position={[22, 7, -14]}
            scale={16}
          />
          <Lightformer
            form="rect"
            intensity={1.0}
            color="#7393c2"
            position={[0, 16, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[30, 30, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.48}
            color="#2b2420"
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[30, 30, 1]}
          />
        </Environment>
      )}

      <hemisphereLight ref={hemiRef} args={['#ffd38e', '#323a4f', 1.05]} />
      <directionalLight
        ref={sunRef}
        color="#ffd38e"
        intensity={3.45}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-camera-near={10}
        shadow-camera-far={260}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />
    </group>
  );
}
