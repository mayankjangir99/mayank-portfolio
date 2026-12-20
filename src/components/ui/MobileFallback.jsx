/**
 * Vertical editorial fallback rendered on mobile (< 768px), low-end devices,
 * or environments without WebGL support. Displays every chapter cleanly over
 * a CSS obsidian-gold atmospheric gradient.
 */
import { useState } from 'react';
import {
  name,
  tagline,
  bio,
  branch,
  college,
  year,
  photo,
  availableForInternships,
  school,
  collegeHighlight,
  projects,
  internship,
  achievements,
  skills,
  certifications,
  hobbies,
  email,
  phone,
  github,
  linkedin,
  resumeUrl,
} from '../../data/content.js';
import Footer from '../layout/Footer.jsx';

export default function MobileFallback({ onOpenProject }) {
  const [imgErr, setImgErr] = useState(false);
  const [copied, setCopied] = useState(false);

  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="fallback-page">
      <div style={{ maxWidth: '780px', margin: '0 auto' }}>
        <p className="fallback-note">The 3D climb works best on a desktop.</p>
      </div>

      <section className="fallback-section" aria-labelledby="fb-hero">
        {availableForInternships && (
          <div className="hero-badge" style={{ marginBottom: '1rem' }}>
            <span className="hero-badge-dot" aria-hidden="true" />
            <span>Available for internships</span>
          </div>
        )}
        <div className="hero-portrait-frame" style={{ marginBottom: '1.25rem' }}>
          {!imgErr ? (
            <img
              src={photo}
              alt={`Portrait of ${name}.`}
              className="hero-portrait"
              onError={() => setImgErr(true)}
            />
          ) : (
            <div className="portrait-fallback" aria-hidden="true">{initials}</div>
          )}
        </div>
        <p className="chapter-kicker">01 / Base Camp</p>
        <h1 id="fb-hero" className="chapter-title">{name}</h1>
        <p className="chapter-body">{tagline}</p>
      </section>

      <section className="fallback-section" aria-labelledby="fb-about">
        <p className="chapter-kicker">02 / The Trail</p>
        <h2 id="fb-about" className="chapter-title">About the Climb</h2>
        <p className="chapter-body">{bio}</p>
        <div className="meta-row" style={{ marginTop: '1.25rem' }}>
          <span><strong>Branch:</strong> {branch}</span>
          <span><strong>College:</strong> {college}</span>
          <span><strong>Year:</strong> {year}</span>
        </div>
      </section>

      <section className="fallback-section" aria-labelledby="fb-school">
        <p className="chapter-kicker">03 / Checkpoint</p>
        <h2 id="fb-school" className="chapter-title">School</h2>
        <p className="chapter-body">{school.name} ({school.years}) — {school.highlight}</p>
      </section>

      <section className="fallback-section" aria-labelledby="fb-college">
        <p className="chapter-kicker">04 / Ridge Camp</p>
        <h2 id="fb-college" className="chapter-title">College</h2>
        <p className="chapter-body">{college} · {year} · {branch}. {collegeHighlight}</p>
      </section>

      <section className="fallback-section" aria-labelledby="fb-projects">
        <p className="chapter-kicker">05 / Expeditions</p>
        <h2 id="fb-projects" className="chapter-title">Selected Projects</h2>
        <div className="project-grid">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              className="project-card"
              onClick={(e) => onOpenProject?.(p, e.currentTarget)}
            >
              <span className="project-card-title">{p.title}</span>
              <span className="project-card-desc">{p.description}</span>
              <span className="project-card-cta">Inspect project →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="fallback-section" aria-labelledby="fb-intern">
        <p className="chapter-kicker">06 / Base Fieldwork</p>
        <h2 id="fb-intern" className="chapter-title">Internship</h2>
        <p className="chapter-body">
          {internship.role
            ? `${internship.role} at ${internship.organization} (${internship.duration}). ${internship.description}`
            : 'No experience added yet.'}
        </p>
      </section>

      <section className="fallback-section" aria-labelledby="fb-achieve">
        <p className="chapter-kicker">07 / Ascent Log</p>
        <h2 id="fb-achieve" className="chapter-title">Achievements</h2>
        <div className="timeline">
          {achievements.map((a) => (
            <div key={a.title} className="timeline-item is-lit">
              <span className="timeline-node" aria-hidden="true" />
              <div className="timeline-year">{a.year}</div>
              <h3 className="timeline-title">{a.title}</h3>
              <p className="timeline-event">{a.event}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="fallback-section" aria-labelledby="fb-skills">
        <p className="chapter-kicker">08 / Gear</p>
        <h2 id="fb-skills" className="chapter-title">Skills & Craft</h2>
        <div className="skills-grid">
          {skills.map((group) => (
            <div key={group.category} className="skill-group">
              <h3 className="skill-cat">{group.category}</h3>
              <ul className="skill-chips">
                {group.items.map((item) => (
                  <li key={item} className="chip">{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="fallback-section" aria-labelledby="fb-certs">
        <p className="chapter-kicker">09 / Field Credentials</p>
        <h2 id="fb-certs" className="chapter-title">Certifications</h2>
        <ul className="cert-list">
          {certifications.map((c) => (
            <li key={c.title} className="cert-item">
              <a
                href={c.link}
                target="_blank"
                rel="noopener noreferrer"
                className="cert-link"
              >
                <span className="cert-title">{c.title}</span>
                <span className="cert-meta">
                  <span>{c.issuer}</span>
                  <span>{c.year}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="fallback-section" aria-labelledby="fb-hobbies">
        <p className="chapter-kicker">10 / Off Trail</p>
        <h2 id="fb-hobbies" className="chapter-title">Hobbies</h2>
        <div className="hobby-grid">
          {hobbies.map((h) => (
            <div key={h.name} className="hobby-chip">
              <div className="hobby-head">
                <span aria-hidden="true">{h.emoji}</span>
                <span>{h.name}</span>
              </div>
              <p className="hobby-note">{h.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="contact" className="fallback-section" aria-labelledby="fb-contact">
        <p className="chapter-kicker">11 / Summit</p>
        <h2 id="fb-contact" className="chapter-title">Reach the Top</h2>
        <p className="chapter-body">Thanks for climbing with me. Reach out to collaborate or discuss internships.</p>
        <p className="chapter-body" style={{ marginTop: '0.5rem', color: 'var(--accent-glow)' }}>
          {email} · {phone}
        </p>
        <div className="contact-actions">
          <button type="button" className="btn btn-primary" onClick={handleCopy}>
            {copied ? 'Copied' : `Copy ${email}`}
          </button>
          <a href={github} target="_blank" rel="noopener noreferrer" className="btn">GitHub</a>
          <a href={linkedin} target="_blank" rel="noopener noreferrer" className="btn">LinkedIn</a>
          <a
            href={resumeUrl}
            download="Mayank_Jangir_Resume.pdf"
            className="btn"
          >
            Download Resume ↓
          </a>
        </div>
      </section>

      <Footer />
    </main>
  );
}
