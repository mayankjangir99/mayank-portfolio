/**
 * Editorial intro loader featuring Mayank Jangir's name with a staggered
 * clip-reveal, gold hairline draw, and smooth curtain fade into the mountain.
 */
import { useEffect, useState } from 'react';
import { name, branch } from '../../data/content.js';

export default function Loader({ ready = true }) {
  const [phase, setPhase] = useState('enter'); // enter -> ready -> exit
  const words = name.split(' ');

  useEffect(() => {
    const enterTimer = setTimeout(() => setPhase('drawn'), 90);
    if (!ready) {
      return () => clearTimeout(enterTimer);
    }
    const exitTimer = setTimeout(() => setPhase('exit'), 1450);
    return () => {
      clearTimeout(enterTimer);
      clearTimeout(exitTimer);
    };
  }, [ready]);

  return (
    <div
      className={`loader-overlay ${phase === 'drawn' ? 'is-drawn' : ''} ${phase === 'exit' ? 'is-done' : ''}`}
      aria-hidden={phase === 'exit'}
    >
      <div className="loader-center">
        <div className="loader-eyebrow">{branch}</div>
        <div className="loader-title" aria-label={name}>
          {words.map((word, idx) => (
            <span key={word} className="loader-word-mask">
              <span
                className="loader-word"
                style={{ transitionDelay: `${120 + idx * 140}ms` }}
              >
                {word}
              </span>
            </span>
          ))}
        </div>
        <div className="loader-bar">
          <div className="loader-bar-fill" />
        </div>
        <div className="loader-meta">Preparing the ascent</div>
      </div>
    </div>
  );
}
