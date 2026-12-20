/**
 * 09 Certifications: list with year visible and issuer revealed on hover/focus.
 */
import { certifications, chapterContent } from '../../data/content.js';
import Chapter from './Chapter.jsx';

export default function Certifications() {
  const meta = chapterContent.certifications;

  return (
    <Chapter
      id="certifications"
      kicker={meta.kicker}
      title={meta.title}
      body={meta.body}
      wide
    >
      <ul className="cert-list">
        {certifications.map((cert) => (
          <li key={cert.title} className="cert-item">
            <a
              href={cert.link}
              target="_blank"
              rel="noopener noreferrer"
              className="cert-link"
            >
              <span className="cert-title">{cert.title}</span>
              <span className="cert-meta">
                <span className="cert-issuer">{cert.issuer}</span>
                <span>{cert.year}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}
