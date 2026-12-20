/**
 * Tall scroll track (scroll.trackVh = 900vh) hosting the master ScrollTrigger
 * that writes normalized climb progress `t` (0..1) into `progressRef.current`.
 * Also renders the fixed trail progress rail with clickable summit markers.
 */
import { useEffect, useRef } from 'react';
import { chapters, scroll as scrollCfg } from '../../data/assets.js';
import { chapterContent } from '../../data/content.js';
import { gsap, ScrollTrigger } from '../../lib/gsap.js';
import { setProgressValue } from '../../hooks/useScrollProgress.js';

// Show every chapter stop from Base Camp to Contact on the right-side trail rail
const railStops = chapters.map((ch) => ({
  id: ch.id,
  t: (ch.start + ch.end) * 0.5,
  label: ch.id === 'base-camp' ? 'Base Camp' : (chapterContent[ch.id]?.title || ch.id),
}));

export default function ScrollTrack({
  onScrollToT,
  onActiveChapterChange,
  reducedMotion = false,
  children,
}) {
  const trackRef = useRef(null);
  const railFillRef = useRef(null);
  const markerRefs = useRef([]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;

    const ctx = gsap.context(() => {
      const snapConfig =
        !reducedMotion && scrollCfg.snapToChapters
          ? {
              snapTo: chapters.map((c) => (c.start + c.end) * 0.5),
              duration: { min: 0.6, max: 1.1 },
              ease: 'power2.out',
            }
          : false;

      let lastChapterId = chapters[0]?.id;

      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: reducedMotion ? false : 1.45,
        snap: snapConfig,
        onUpdate: (self) => {
          const t = self.progress;
          setProgressValue(t);

          if (railFillRef.current) {
            railFillRef.current.style.transform = `scaleY(${t})`;
          }

          // Update chapter rail dots directly on DOM classes (no React re-renders)
          railStops.forEach((stop, idx) => {
            const btn = markerRefs.current[idx];
            if (btn) {
              btn.classList.toggle('is-reached', t >= stop.t - 0.02);
            }
          });

          // Find active chapter and push DOM update via callback (no React state).
          let current = chapters[0];
          for (let i = 0; i < chapters.length; i++) {
            const ch = chapters[i];
            if (t >= ch.start && t <= ch.end) {
              current = ch;
              break;
            }
          }
          if (current && current.id !== lastChapterId) {
            lastChapterId = current.id;
            onActiveChapterChange?.(current.id);
          }
        },
      });
    }, el);

    return () => ctx.revert();
  }, [onActiveChapterChange, reducedMotion]);

  return (
    <>
      <nav className="trail-rail" aria-label="Summit trail markers">
        <div className="trail-rail-track">
          <div ref={railFillRef} className="trail-rail-fill" />
          {railStops.map((stop, idx) => (
            <button
              key={stop.id}
              ref={(el) => {
                markerRefs.current[idx] = el;
              }}
              type="button"
              className={`trail-marker-btn ${idx === 0 ? 'is-reached' : ''}`}
              style={{ top: `${stop.t * 100}%` }}
              data-label={stop.label}
              aria-label={`Scroll to ${stop.label}`}
              onClick={() => onScrollToT?.(stop.t)}
            />
          ))}
        </div>
      </nav>

      <div
        id="scroll-track"
        ref={trackRef}
        className="scroll-track"
        style={{ height: `${scrollCfg.trackVh}vh` }}
      >
        <div className="sticky-stage">
          <div className="stage-scrim" aria-hidden="true" />
          {children}
        </div>
      </div>
    </>
  );
}
