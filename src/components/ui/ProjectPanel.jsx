/**
 * Accessible project detail dialog:
 * - role="dialog", aria-modal="true", aria-labelledby
 * - Focus trap inside panel, Esc to close, focus returned to trigger
 * - GSAP slide-up and fade transition
 * - Pauses Lenis while open and resumes on close
 * - Hides Live Demo link when liveUrl is "none"
 */
import { useEffect, useRef, useState } from 'react';
import { gsap } from '../../lib/gsap.js';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function ProjectPanel({
  project,
  open,
  onClose,
  lenisRef,
  reducedMotion = false,
}) {
  const backdropRef = useRef(null);
  const panelRef = useRef(null);
  const closeBtnRef = useRef(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [project]);

  useEffect(() => {
    if (!open || !project) return undefined;

    const lenis = lenisRef?.current;
    lenis?.stop();

    const panel = panelRef.current;
    const backdrop = backdropRef.current;

    if (!reducedMotion && panel && backdrop) {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: 'power2.out' });
      gsap.fromTo(
        panel,
        { opacity: 0, y: 28 },
        { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }
      );
    }

    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const focusable = Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR));
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      lenis?.start();
    };
  }, [open, project, onClose, lenisRef, reducedMotion]);

  if (!open || !project) return null;

  const techList = Array.isArray(project.tech)
    ? project.tech
    : String(project.tech || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const hasLive = project.liveUrl && project.liveUrl.toLowerCase() !== 'none';

  return (
    <div
      ref={backdropRef}
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
      >
        <div className="dialog-header">
          <div>
            <p className="chapter-kicker">Project Expedition</p>
            <h2 id="project-dialog-title" className="dialog-title">
              {project.title}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="dialog-close"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        {!imgFailed && project.image ? (
          <img
            src={project.image}
            alt={`Preview of ${project.title}`}
            className="dialog-media"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="dialog-media portrait-fallback" aria-hidden="true">
            {project.title}
          </div>
        )}

        <p className="chapter-body">{project.description}</p>

        <ul className="skill-chips" style={{ marginTop: '1.25rem' }}>
          {techList.map((item) => (
            <li key={item} className="chip">
              {item}
            </li>
          ))}
        </ul>

        <div className="contact-actions" style={{ marginTop: '1.6rem' }}>
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            GitHub Repository
          </a>
          {hasLive && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Live Demo
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
