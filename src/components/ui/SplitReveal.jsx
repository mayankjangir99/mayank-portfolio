/**
 * Splits a display string into per-character spans that separate gracefully
 * as scroll progress moves from 0 to `endBoundary` (the first chapter edge).
 */
import { useEffect, useMemo, useRef } from 'react';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';

export default function SplitReveal({
  text,
  endBoundary = 0.09,
  reducedMotion = false,
  className = '',
  id,
}) {
  const charRefs = useRef([]);
  const chars = useMemo(() => Array.from(text), [text]);

  useEffect(() => {
    if (reducedMotion) return undefined;

    const mid = (chars.length - 1) * 0.5;
    return subscribeProgress((t) => {
      const k = Math.max(0, Math.min(1, t / Math.max(0.01, endBoundary)));
      charRefs.current.forEach((el, idx) => {
        if (!el) return;
        const spread = (idx - mid) * 14 * k;
        const lift = -Math.abs(idx - mid) * 3.5 * k;
        el.style.transform = `translate3d(${spread.toFixed(1)}px, ${lift.toFixed(1)}px, 0)`;
        el.style.opacity = String(1 - k * 0.45);
      });
    });
  }, [chars.length, endBoundary, reducedMotion]);

  return (
    <h1 id={id} className={className} aria-label={text}>
      {chars.map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          ref={(el) => {
            charRefs.current[idx] = el;
          }}
          className="split-char"
          aria-hidden="true"
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </h1>
  );
}
