/**
 * Full-screen chapter navigation overlay with circular clip-path reveal and
 * staggered links that scroll smoothly through Lenis.
 */
import { useEffect, useRef } from 'react';
import { chapters } from '../../data/assets.js';
import { chapterContent, email, name } from '../../data/content.js';
import { gsap } from '../../lib/gsap.js';

export default function MenuOverlay({
  open,
  onClose,
  onNavigate,
  reducedMotion = false,
}) {
  const overlayRef = useRef(null);
  const linkRefs = useRef([]);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return undefined;

    const links = linkRefs.current.filter(Boolean);

    if (open) {
      el.classList.add('is-open');
      if (reducedMotion) {
        gsap.set(el, { clipPath: 'circle(150% at calc(100% - 3rem) 2rem)' });
        gsap.set(links, { opacity: 1, y: 0 });
      } else {
        gsap.fromTo(
          el,
          { clipPath: 'circle(0% at calc(100% - 3rem) 2rem)' },
          {
            clipPath: 'circle(150% at calc(100% - 3rem) 2rem)',
            duration: 0.65,
            ease: 'power3.inOut',
          }
        );
        gsap.fromTo(
          links,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.035,
            delay: 0.18,
            ease: 'power2.out',
          }
        );
      }
      links[0]?.focus({ preventScroll: true });
    } else if (reducedMotion) {
      gsap.set(el, { clipPath: 'circle(0% at calc(100% - 3rem) 2rem)' });
      el.classList.remove('is-open');
    } else {
      gsap.to(el, {
        clipPath: 'circle(0% at calc(100% - 3rem) 2rem)',
        duration: 0.45,
        ease: 'power3.in',
        onComplete: () => el.classList.remove('is-open'),
      });
    }

    const onKeyDown = (e) => {
      if (open && e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, reducedMotion]);

  return (
    <div
      ref={overlayRef}
      className="menu-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Chapter navigation"
      aria-hidden={!open}
    >
      <div className="menu-top">
        <span className="header-brand-mark">MAYANK JANGIR</span>
        <button type="button" className="menu-close" onClick={onClose}>
          Close
        </button>
      </div>

      <nav className="menu-nav" aria-label="Chapters">
        {chapters.map((ch, idx) => {
          const info = chapterContent[ch.id];
          return (
            <button
              key={ch.id}
              ref={(el) => {
                linkRefs.current[idx] = el;
              }}
              type="button"
              className="menu-link"
              onClick={() => {
                onNavigate?.((ch.start + ch.end) * 0.5);
                onClose?.();
              }}
            >
              <span className="menu-link-index">{String(idx + 1).padStart(2, '0')}</span>
              <span className="menu-link-title">{info?.title || ch.id}</span>
            </button>
          );
        })}
      </nav>

      <div className="menu-footer">
        <span>{name}</span>
        <span>{email}</span>
      </div>
    </div>
  );
}
