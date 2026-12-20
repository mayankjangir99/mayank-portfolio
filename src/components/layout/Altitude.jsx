/**
 * Altitude HUD readout updated directly through a DOM ref, throttled to 100ms
 * so scrolling never triggers React re-renders.
 */
import { useEffect, useRef } from 'react';
import { altitude } from '../../data/assets.js';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';

export default function Altitude() {
  const ref = useRef(null);

  useEffect(() => {
    let lastUpdate = 0;
    const format = (t) => {
      const m = Math.round(
        altitude.minMeters + (altitude.maxMeters - altitude.minMeters) * t
      );
      return `${m.toLocaleString('en-US')} m`;
    };

    if (ref.current) {
      ref.current.textContent = format(0);
    }

    return subscribeProgress((t) => {
      const now = performance.now();
      if (now - lastUpdate < 100 && t > 0.005 && t < 0.995) return;
      lastUpdate = now;
      if (ref.current) {
        ref.current.textContent = format(t);
      }
    });
  }, []);

  return (
    <span ref={ref} className="altitude-readout" aria-label="Current altitude">
      {altitude.minMeters.toLocaleString('en-US')} m
    </span>
  );
}
