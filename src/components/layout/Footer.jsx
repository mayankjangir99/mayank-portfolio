/**
 * Minimal editorial footer with clean attribution and deduplicated asset credits.
 */
import { credits } from '../../data/assets.js';
import { name, github, linkedin, email } from '../../data/content.js';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  // Deduplicate strictly by source name so Poly Haven appears once
  const uniqueSources = Array.from(
    new Map(credits.map((c) => [c.source, c])).values()
  );

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span className="footer-copy">© {CURRENT_YEAR} {name}</span>

        <nav className="footer-links" aria-label="Footer links">
          <a href={github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a href={`mailto:${email}`}>Email</a>
        </nav>

        <span className="footer-credits-line">
          Assets:{' '}
          {uniqueSources.map((c, idx) => (
            <span key={c.source}>
              {idx > 0 && ' · '}
              <a href={c.url} target="_blank" rel="noopener noreferrer">
                {c.source}
              </a>{' '}
              ({c.license})
            </span>
          ))}
        </span>
      </div>
    </footer>
  );
}
