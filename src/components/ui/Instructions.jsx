/**
 * Minimal bottom-left coordinate readout (no cluttered box borders).
 */
import { useEffect, useRef } from 'react';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';

export default function Instructions() {
  const coordRef = useRef(null);

  useEffect(() => {
    let last = 0;
    return subscribeProgress((t) => {
      if (!coordRef.current) return;
      // Always hide immediately near the footer (never throttle visibility!)
      coordRef.current.style.opacity = t > 0.90 ? '0' : '1';
      coordRef.current.style.visibility = t > 0.90 ? 'hidden' : 'visible';

      const now = performance.now();
      if (now - last < 120 && t > 0.005 && t < 0.995) return;
      last = now;
      const lat = (31.2554 + t * 0.0182).toFixed(4);
      const lng = (75.7049 + t * 0.0146).toFixed(4);
      coordRef.current.textContent = `${lat}° N · ${lng}° E`;
    });
  }, []);

  return (
    <div className="hud-bottom-left" aria-hidden="true">
      <div ref={coordRef} className="coords-hud">
        31.2554° N · 75.7049° E
      </div>
    </div>
  );
}
