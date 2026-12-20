/**
 * 07 Achievements: vertical scroll-drawn timeline. Each node illuminates as
 * scroll progresses through the Achievements range.
 */
import { useEffect, useRef } from 'react';
import { achievements, chapterContent } from '../../data/content.js';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';
import Chapter from './Chapter.jsx';

export default function Timeline({ start, end, reducedMotion = false }) {
  const fillRef = useRef(null);
  const itemRefs = useRef([]);
  const meta = chapterContent.achievements;

  useEffect(() => {
    if (reducedMotion) {
      if (fillRef.current) fillRef.current.style.transform = 'scaleY(1)';
      itemRefs.current.forEach((el) => el?.classList.add('is-lit'));
      return undefined;
    }

    const span = Math.max(0.01, end - start);
    return subscribeProgress((t) => {
      const local = Math.max(0, Math.min(1, (t - start) / span));
      const draw = Math.min(1, local / 0.85);
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${draw.toFixed(3)})`;
      }
      achievements.forEach((_, idx) => {
        const threshold = idx / Math.max(1, achievements.length - 0.35);
        itemRefs.current[idx]?.classList.toggle('is-lit', draw >= threshold);
      });
    });
  }, [start, end, reducedMotion]);

  return (
    <Chapter id="achievements" kicker={meta.kicker} title={meta.title} body={meta.body}>
      <div className="timeline">
        <div className="timeline-track" aria-hidden="true">
          <div ref={fillRef} className="timeline-fill" />
        </div>
        {achievements.map((item, idx) => (
          <div
            key={`${item.title}-${item.year}`}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            className="timeline-item"
          >
            <span className="timeline-node" aria-hidden="true" />
            <div className="timeline-year">{item.year}</div>
            <h3 className="timeline-title">{item.title}</h3>
            <p className="timeline-event">{item.event}</p>
          </div>
        ))}
      </div>
    </Chapter>
  );
}
