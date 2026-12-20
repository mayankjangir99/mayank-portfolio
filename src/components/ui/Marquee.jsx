/**
 * Scroll-velocity-reactive horizontal marquee.
 * Moves with Lenis scroll velocity (`velocityRef.current`), reversing direction
 * when the user scrolls up. Stays static under reduced motion.
 */
import { useEffect, useRef } from 'react';
import { velocityRef } from '../../hooks/useScrollProgress.js';

export default function Marquee({ items = [], reducedMotion = false }) {
  const trackRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const track = trackRef.current;
    if (!track) return undefined;

    let offset = 0;
    let rafId = 0;

    const tick = () => {
      const halfWidth = track.scrollWidth * 0.5 || 1;
      const v = velocityRef.current || 0;
      const speed = 0.45 + v * 0.45;
      offset -= speed;

      if (offset <= -halfWidth) offset += halfWidth;
      if (offset > 0) offset -= halfWidth;

      track.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  const doubled = [...items, ...items];

  return (
    <div className="marquee-shell" aria-hidden="true">
      <div ref={trackRef} className="marquee-track">
        {doubled.map((item, idx) => (
          <span key={`${item}-${idx}`} className="marquee-item">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
