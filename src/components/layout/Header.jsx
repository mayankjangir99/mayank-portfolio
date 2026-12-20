/**
 * Fixed editorial HUD header.
 * Chapter name and gold progress bar are updated via refs, never React state.
 */
import { useEffect, useRef } from 'react';
import { name } from '../../data/content.js';
import { subscribeProgress } from '../../hooks/useScrollProgress.js';
import Altitude from './Altitude.jsx';

export default function Header({
  chapterLabelRef,
  onMenuOpen,
  onBrandClick,
  soundOn = false,
  onToggleSound,
  lookAround = false,
  onToggleLookAround,
}) {
  const progressFillRef = useRef(null);

  useEffect(() => {
    return subscribeProgress((t) => {
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${t})`;
      }
    });
  }, []);

  return (
    <header className="site-header">
      <a
        href="#chapter-base-camp"
        className="header-brand"
        onClick={(e) => {
          e.preventDefault();
          onBrandClick?.();
        }}
      >
        <span className="header-brand-mark">{name}</span>
      </a>

      <div ref={chapterLabelRef} className="header-chapter" aria-live="polite" />

      <div className="header-actions">
        <Altitude />
        {onToggleLookAround && (
          <button
            type="button"
            className={`sound-btn ${lookAround ? 'is-on' : ''}`}
            onClick={onToggleLookAround}
            aria-pressed={lookAround}
            aria-label={lookAround ? 'Disable free look mode' : 'Enable free look mode'}
          >
            <span>{lookAround ? 'Free Look ✓' : 'Free Look'}</span>
          </button>
        )}
        {onToggleSound && (
          <button
            type="button"
            className={`sound-btn ${soundOn ? 'is-on' : ''}`}
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
          >
            <span className="sound-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>{soundOn ? 'Sound' : 'Mute'}</span>
          </button>
        )}
        <button
          type="button"
          className="menu-btn"
          onClick={onMenuOpen}
          aria-haspopup="dialog"
          aria-label="Open navigation menu"
        >
          <span>Menu</span>
        </button>
      </div>

      <div className="header-progress" aria-hidden="true">
        <div ref={progressFillRef} className="header-progress-fill" />
      </div>
    </header>
  );
}
