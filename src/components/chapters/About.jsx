/**
 * 02 The Trail (About): bio words fade from 20% to 100% opacity smoothly
 * across the About scroll range.
 */
import { useEffect, useMemo, useRef } from 'react';
import { bio, branch, college, year, chapterContent } from '../../data/content.js';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';
import Chapter from './Chapter.jsx';

export default function About({ start, end, reducedMotion = false }) {
  const wordRefs = useRef([]);
  const words = useMemo(() => bio.split(/\s+/), []);

  useEffect(() => {
    if (reducedMotion) {
      wordRefs.current.forEach((el) => {
        if (el) el.style.opacity = '1';
      });
      return undefined;
    }

    const span = Math.max(0.01, end - start);
    return subscribeProgress((t) => {
      const local = Math.max(0, Math.min(1, (t - start) / span));
      // Reveal words quickly and keep unread words clearly legible (0.42..1.0)
      const revealProgress = Math.min(1, local / 0.58);
      const count = words.length;
      wordRefs.current.forEach((el, idx) => {
        if (!el) return;
        const wordStart = idx / count;
        const wordEnd = (idx + 1.5) / count;
        const k = Math.max(0, Math.min(1, (revealProgress - wordStart) / (wordEnd - wordStart)));
        el.style.opacity = (0.42 + k * 0.58).toFixed(2);
      });
    });
  }, [start, end, words.length, reducedMotion]);

  const meta = chapterContent['the-trail'];

  return (
    <Chapter id="the-trail" kicker={meta.kicker} title={meta.title} wide>
      <p className="about-words">
        {words.map((word, idx) => (
          <span
            key={`${word}-${idx}`}
            ref={(el) => {
              wordRefs.current[idx] = el;
            }}
            className="about-word"
          >
            {word}
          </span>
        ))}
      </p>
      <div className="meta-row">
        <span>
          <strong>Branch:</strong> {branch}
        </span>
        <span>
          <strong>College:</strong> {college}
        </span>
        <span>
          <strong>Year:</strong> {year}
        </span>
      </div>
    </Chapter>
  );
}
