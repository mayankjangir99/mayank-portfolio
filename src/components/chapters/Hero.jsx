/**
 * 01 Base Camp (Hero): portrait, internship badge, SplitReveal name,
 * tagline, and "Scroll to climb" cue that fades out after first scroll.
 */
import { useEffect, useRef, useState } from 'react';
import {
  name,
  tagline,
  photo,
  branch,
} from '../../data/content.js';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';
import SplitReveal from '../ui/SplitReveal.jsx';

export default function Hero({ endBoundary = 0.09, reducedMotion = false }) {
  const cueRef = useRef(null);
  const [photoLoaded, setPhotoLoaded] = useState(false);

  useEffect(() => {
    return subscribeProgress((t) => {
      if (cueRef.current) {
        const opacity = Math.max(0, 1 - t / 0.03);
        cueRef.current.style.opacity = opacity.toFixed(2);
      }
    });
  }, []);

  return (
    <div className="chapter-inner chapter-inner--hero">
      <div className="hero-layout">
        {/* Render circular portrait only when a real photo exists at /images/me.jpg */}
        <img
          src={photo}
          alt={`Portrait of ${name}.`}
          className={photoLoaded ? 'hero-portrait-clean' : 'sr-only'}
          onLoad={() => setPhotoLoaded(true)}
          onError={() => setPhotoLoaded(false)}
        />

        <p className="hero-eyebrow">{branch}</p>

        <SplitReveal
          id="heading-base-camp"
          text={name}
          endBoundary={endBoundary}
          reducedMotion={reducedMotion}
          className="hero-name"
        />

        <p className="hero-tagline">{tagline}</p>
      </div>

      <div ref={cueRef} className="scroll-cue" aria-hidden="true">
        <span>Scroll to climb</span>
        <span className="scroll-cue-line" />
      </div>
    </div>
  );
}
