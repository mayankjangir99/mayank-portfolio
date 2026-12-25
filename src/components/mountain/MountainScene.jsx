/**
 * Fixed full-viewport R3F Canvas host for SUMMIT.
 * Pauses rendering when the tab is hidden or the container is offscreen.
 */
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { summits, terrain, vegetation } from '../../data/assets.js';
import Terrain from './Terrain.jsx';
import Vegetation from './Vegetation.jsx';
import Props from './Props.jsx';
import TrailDetails from './TrailDetails.jsx';
import Atmosphere from './Atmosphere.jsx';
import Weather from './Weather.jsx';
import CameraRig from './CameraRig.jsx';
import SummitMarker from './SummitMarker.jsx';
import PostFX from './PostFX.jsx';

export default function MountainScene({
  isMobile = false,
  isLowEnd = false,
  reducedMotion = false,
  lookAround = false,
  onSummitSelect,
}) {
  const hostRef = useRef(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const onVisibility = () => {
      setActive(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);

    let observer;
    if (hostRef.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          setActive(entry.isIntersecting && !document.hidden);
        },
        { threshold: 0.01 }
      );
      observer.observe(hostRef.current);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
    };
  }, []);

  const segments = isMobile ? 112 : terrain.segments;
  const pineCount = isMobile ? 180 : vegetation.pineCount;
  const enablePostFX = !isMobile && !isLowEnd && !reducedMotion;

  return (
    <div ref={hostRef} className="scene-layer" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, 1.25]}
        frameloop={active ? 'always' : 'demand'}
        camera={{ fov: 46, near: 0.25, far: 480, position: [-82, 16, -82] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <Suspense fallback={null}>
          <Atmosphere />
          <Terrain segments={segments} />
          <Vegetation pineCount={pineCount} />
          <Props />
          <TrailDetails reducedMotion={reducedMotion} />
          {summits.map((summit) => (
            <SummitMarker
              key={summit.id}
              summit={summit}
              onSelect={onSummitSelect}
            />
          ))}
          <Weather reducedMotion={reducedMotion} />
          <CameraRig reducedMotion={reducedMotion} lookAround={lookAround} />
          <PostFX enabled={enablePostFX} />
        </Suspense>
      </Canvas>
    </div>
  );
}
