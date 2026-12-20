/**
 * 10 Hobbies: emoji chips with short personal notes.
 */
import { hobbies, chapterContent } from '../../data/content.js';
import Chapter from './Chapter.jsx';

export default function Hobbies() {
  const meta = chapterContent.hobbies;

  return (
    <Chapter
      id="hobbies"
      kicker={meta.kicker}
      title={meta.title}
      body={meta.body}
      wide
    >
      <div className="hobby-grid">
        {hobbies.map((hobby) => (
          <article key={hobby.name} className="hobby-chip">
            <div className="hobby-head">
              <span aria-hidden="true">{hobby.emoji}</span>
              <span>{hobby.name}</span>
            </div>
            <p className="hobby-note">{hobby.note}</p>
          </article>
        ))}
      </div>
    </Chapter>
  );
}
