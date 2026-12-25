/**
 * 11 Summit (Contact): refined editorial finale with copyable email & phone,
 * clean aligned action grid, direct Resume PDF button, 360° Look-Around &
 * Back-to-Base controls, and a luxury national-park-style summit postcard.
 */
import { useState } from 'react';
import {
  name,
  email,
  phone,
  github,
  linkedin,
  resumeUrl,
  photo,
  chapterContent,
} from '../../data/content.js';
import { altitude } from '../../data/assets.js';

function PostcardArtwork() {
  return (
    <svg
      viewBox="0 0 400 280"
      className="postcard-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pcSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#121a2d" />
          <stop offset="60%" stopColor="#26283a" />
          <stop offset="100%" stopColor="#6a4c35" />
        </linearGradient>
        <linearGradient id="pcRidge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d4af6a" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#0e0e11" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <rect width="400" height="280" fill="url(#pcSky)" />
      {/* Subtle dusk stars */}
      <g fill="#f4efe6" opacity="0.65">
        <circle cx="62" cy="48" r="1.4" />
        <circle cx="118" cy="34" r="1" />
        <circle cx="195" cy="56" r="1.2" />
        <circle cx="246" cy="28" r="1" />
        <circle cx="310" cy="64" r="1.3" />
        <circle cx="88" cy="84" r="0.9" />
      </g>
      {/* Horizon glow sun */}
      <circle cx="200" cy="148" r="34" fill="#f0d9a6" opacity="0.16" />
      <circle cx="200" cy="148" r="16" fill="#f0d9a6" opacity="0.28" />
      {/* Far mountain silhouette */}
      <path d="M0 198 L72 136 L140 176 L220 112 L304 166 L360 128 L400 162 V280 H0 Z" fill="#181c28" />
      {/* Foreground gold-lit peak */}
      <path d="M0 232 L98 164 L168 196 L200 144 L232 198 L312 152 L400 220 V280 H0 Z" fill="url(#pcRidge)" />
      <path
        d="M98 164 L168 196 L200 144 L232 198 L312 152"
        fill="none"
        stroke="#d4af6a"
        strokeWidth="1.25"
        strokeOpacity="0.6"
      />
      {/* Monogram */}
      <text
        x="200"
        y="246"
        textAnchor="middle"
        fill="#f0d9a6"
        fontFamily="Instrument Serif, Georgia, serif"
        fontSize="18"
        letterSpacing="4"
        opacity="0.9"
      >
        LPU · PUNJAB
      </text>
    </svg>
  );
}

export default function Contact({ onBackToBase, onToggleLookAround, lookAround = false }) {
  const meta = chapterContent.summit;
  const [copied, setCopied] = useState(false);
  const [imgErr, setImgErr] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement('input');
      input.value = email;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="chapter-inner chapter-inner--contact">
      <div className="contact-layout">
        <div className="contact-left">
          <p className="chapter-kicker">{meta.kicker}</p>
          <h2 id="heading-summit" className="contact-title">
            Let&apos;s build something together.
          </h2>
          <p className="contact-subtitle">
            Thanks for climbing through my portfolio. Open to collaborations,
            freelance work, and engineering roles.
          </p>

          <div className="contact-direct">
            <a href={`mailto:${email}`} className="contact-email">
              {email}
            </a>
            <a href={`tel:${phone.replace(/\s+/g, '')}`} className="contact-phone">
              {phone}
            </a>
          </div>

          <div className="contact-btn-row">
            <button type="button" className="btn btn-primary" onClick={copyEmail}>
              {copied ? 'Copied ✓' : 'Copy Email'}
            </button>
            <a
              href={resumeUrl}
              download="Mayank_Jangir_Resume.pdf"
              className="btn"
            >
              Download Resume ↓
            </a>
            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost"
            >
              View PDF ↗
            </a>
          </div>

          <div className="contact-socials">
            <a href={github} target="_blank" rel="noopener noreferrer" className="contact-link">
              GitHub ↗
            </a>
            <a href={linkedin} target="_blank" rel="noopener noreferrer" className="contact-link">
              LinkedIn ↗
            </a>
          </div>

          <div className="contact-utility">
            {onToggleLookAround && (
              <button
                type="button"
                className={`utility-link ${lookAround ? 'is-active' : ''}`}
                onClick={onToggleLookAround}
                aria-pressed={lookAround}
              >
                {lookAround ? 'Exit 360° View' : 'Look Around 360°'}
              </button>
            )}
            {onBackToBase && (
              <button type="button" className="utility-link" onClick={onBackToBase}>
                ↑ Back to Base Camp
              </button>
            )}
          </div>
        </div>

        <figure className="postcard" aria-label="Contact postcard">
          <div className="postcard-frame">
            {!imgErr ? (
              <img
                src={photo}
                alt={`Portrait of ${name}.`}
                className="postcard-image"
                onError={() => setImgErr(true)}
              />
            ) : (
              <PostcardArtwork />
            )}
          </div>
          <figcaption className="postcard-caption">
            <span>{name}</span>
            <span>{altitude.maxMeters.toLocaleString('en-US')} M · 2026</span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
