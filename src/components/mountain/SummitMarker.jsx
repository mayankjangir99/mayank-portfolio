/**
 * Realistic alpine checkpoint flag grounded on a small stone base directly at
 * sampleHeight(x, z). Pennant cloth waves gently in the mountain wind and
 * shifts from weathered slate to obsidian gold once reached on scroll.
 *
 * Clicking the flag or its compact label scrolls smoothly via Lenis (and opens
 * ProjectPanel for project stops).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { sampleHeight, onHeightFieldReady } from '../../lib/heightField.js';
import { progressRef } from '../../hooks/useScrollProgress.js';

const COLOR_IDLE = new THREE.Color('#6f6c68');
const COLOR_REACHED = new THREE.Color('#d4af6a');
const COLOR_EMISSIVE_IDLE = new THREE.Color('#1a1816');
const COLOR_EMISSIVE_REACHED = new THREE.Color('#8c6a3b');

export default function SummitMarker({ summit, onSelect }) {
  const clothRef = useRef();
  const matRef = useRef();
  const finialRef = useRef();
  const labelRef = useRef(null);
  const [hfVersion, setHfVersion] = useState(0);

  useEffect(() => {
    return onHeightFieldReady(() => setHfVersion((v) => v + 1));
  }, []);

  const position = useMemo(() => {
    return [summit.x, sampleHeight(summit.x, summit.z) - 0.04, summit.z];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summit.x, summit.z, hfVersion]);

  // Tapered alpine pennant geometry attached cleanly along x = 0 pole edge
  const pennantGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.18, 0.56, 12, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 0.59; // shift left edge to pole at x = 0
      const taper = 1 - (x / 1.18) * 0.72;
      pos.setX(i, x);
      pos.setY(i, pos.getY(i) * taper);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => () => pennantGeo.dispose(), [pennantGeo]);

  useFrame(({ clock }) => {
    const elapsed = clock.elapsedTime;
    const t = progressRef.current;
    const reached = t >= summit.t - 0.025;

    // Gentle wind ripple across pennant vertices
    if (clothRef.current) {
      const pos = clothRef.current.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const amp = Math.max(0, x / 1.18);
        const z =
          Math.sin(x * 4.4 - elapsed * 4.8 + summit.t * 12 + y * 1.4) * 0.095 * amp +
          Math.sin(x * 9.0 - elapsed * 8.2) * 0.02 * amp;
        pos.setZ(i, z);
      }
      pos.needsUpdate = true;
    }

    if (matRef.current) {
      matRef.current.color.lerp(reached ? COLOR_REACHED : COLOR_IDLE, 0.08);
      matRef.current.emissive.lerp(
        reached ? COLOR_EMISSIVE_REACHED : COLOR_EMISSIVE_IDLE,
        0.08
      );
      matRef.current.emissiveIntensity = reached
        ? 0.55 + Math.sin(elapsed * 2.5) * 0.1
        : 0.08;
    }

    if (finialRef.current) {
      finialRef.current.emissiveIntensity = reached ? 0.9 : 0.15;
    }

    // Show the label pill only when close to this checkpoint on the trail
    if (labelRef.current) {
      const dist = Math.abs(t - summit.t);
      const alpha = Math.max(0, Math.min(1, 1 - Math.max(0, dist - 0.022) / 0.032));
      labelRef.current.style.opacity = alpha.toFixed(2);
      labelRef.current.style.display = alpha > 0.02 ? 'inline-block' : 'none';
      labelRef.current.style.pointerEvents = alpha > 0.25 ? 'auto' : 'none';
    }
  });

  return (
    <group
      position={position}
      name={summit.id}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(summit);
      }}
    >
      {/* Small stacked stone base grounding the flagpole in the terrain */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color="#4f4a45" roughness={0.95} />
      </mesh>
      <mesh position={[0.14, 0.09, 0.16]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#5c5650" roughness={0.95} />
      </mesh>
      <mesh position={[-0.16, 0.08, -0.12]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#45413d" roughness={0.95} />
      </mesh>

      {/* Tapered anodized bronze flagpole */}
      <mesh position={[0, 1.32, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.044, 2.55, 8]} />
        <meshStandardMaterial color="#6e5e4b" metalness={0.78} roughness={0.34} />
      </mesh>

      {/* Small brass top finial */}
      <mesh position={[0, 2.63, 0]}>
        <sphereGeometry args={[0.065, 10, 10]} />
        <meshStandardMaterial
          ref={finialRef}
          color="#d4af6a"
          emissive="#8c6a3b"
          emissiveIntensity={0.2}
          metalness={0.88}
          roughness={0.22}
        />
      </mesh>

      {/* Waving pennant cloth */}
      <mesh
        ref={clothRef}
        geometry={pennantGeo}
        position={[0.02, 2.26, 0]}
        castShadow
      >
        <meshStandardMaterial
          ref={matRef}
          color="#6f6c68"
          emissive="#1a1816"
          emissiveIntensity={0.08}
          roughness={0.62}
          metalness={0.14}
          side={THREE.DoubleSide}
        />
      </mesh>

      <Html position={[0.35, 2.98, 0]} center zIndexRange={[20, 10]}>
        <button
          ref={labelRef}
          type="button"
          className="marker-label"
          onClick={() => onSelect?.(summit)}
        >
          {summit.label}
        </button>
      </Html>
    </group>
  );
}
