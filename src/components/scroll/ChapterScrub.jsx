/**
 * Drives a single chapter overlay's opacity and vertical offset directly from
 * its [start, end] scroll range in assets.js.
 *
 * Math:
 *   local = (t - start) / (end - start) in [0, 1]
 *   Fade in over the first 15% of the range (0..0.15)
 *   Hold at full opacity across 0.15..0.85
 *   Fade out over the last 15% of the range (0.85..1.0)
 *
 * Reduced motion switches opacity instantly with zero vertical translation.
 */
import { useEffect, useRef } from 'react';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';

export default function ChapterScrub({
  id,
  start,
  end,
  align = 'left',
  reducedMotion = false,
  onProgress,
  children,
}) {
  const slotRef = useRef(null);

  useEffect(() => {
    const el = slotRef.current;
    if (!el) return undefined;

    const range = Math.max(0.001, end - start);
    const isFirst = start <= 0.001;
    const isLast = end >= 0.999;

    const apply = (t) => {
      const local = (t - start) / range;
      const inRange = (isFirst ? t >= start : t >= start - 0.005) &&
                      (isLast ? t <= end : t <= end + 0.005);

      if (!inRange) {
        el.style.opacity = '0';
        el.classList.remove('is-active');
        if (!reducedMotion) {
          el.style.transform = local < 0 ? 'translate3d(0, 28px, 0)' : 'translate3d(0, -28px, 0)';
        } else {
          el.style.transform = 'none';
        }
        onProgress?.(Math.max(0, Math.min(1, local)));
        return;
      }

      const clampedLocal = Math.max(0, Math.min(1, local));
      onProgress?.(clampedLocal);

      if (reducedMotion) {
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.classList.add('is-active');
        return;
      }

      // Fade in over first 15% (skip fade-in on Hero at t = 0)
      const fadeIn = isFirst ? 1 : Math.min(1, clampedLocal / 0.15);
      // Fade out over last 15% (skip fade-out on Contact at t = 1)
      const fadeOut = isLast ? 1 : Math.min(1, (1 - clampedLocal) / 0.15);
      const opacity = Math.max(0, Math.min(fadeIn, fadeOut));

      // Gentle vertical slide through the chapter
      const yOffset = (0.5 - clampedLocal) * 34;

      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0)`;
      el.classList.toggle('is-active', opacity > 0.04);
    };

    apply(0);
    return subscribeProgress(apply);
  }, [start, end, reducedMotion, onProgress]);

  const alignClass =
    align === 'center'
      ? 'chapter-slot chapter-slot--center'
      : align === 'right'
        ? 'chapter-slot chapter-slot--right'
        : 'chapter-slot';

  return (
    <section
      ref={slotRef}
      id={`chapter-${id}`}
      className={alignClass}
      aria-labelledby={`heading-${id}`}
    >
      {children}
    </section>
  );
}
