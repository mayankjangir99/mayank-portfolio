/**
 * Checkpoint narrative component shared by School, College, Projects, and
 * Internship summit stops.
 */
import { chapterContent, projects, internship } from '../../data/content.js';
import Chapter from './Chapter.jsx';

export default function SummitStory({
  chapterId,
  variant = 'default',
  onOpenProject,
}) {
  const info = chapterContent[chapterId];

  if (variant === 'projects') {
    const handlePointerMove = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
    };

    return (
      <Chapter
        id={chapterId}
        kicker={info.kicker}
        title={info.title}
        body={info.body}
        wide
      >
        <div className="project-grid">
          {projects.map((project, idx) => (
            <button
              key={project.id}
              type="button"
              className="project-card"
              onPointerMove={handlePointerMove}
              onClick={(e) => onOpenProject?.(project, e.currentTarget)}
            >
              <span className="chapter-kicker" style={{ marginBottom: '0.35rem' }}>
                Checkpoint {String(idx + 1).padStart(2, '0')}{project.date ? ` · ${project.date}` : ''}
              </span>
              <span className="project-card-title">{project.title}</span>
              <span className="project-card-desc">{project.description}</span>
              <span className="project-card-cta">Open expedition →</span>
            </button>
          ))}
        </div>
      </Chapter>
    );
  }

  if (variant === 'internship') {
    const hasExperience = Boolean(internship.role);
    return (
      <Chapter
        id={chapterId}
        kicker={info.kicker}
        title={info.title}
        body={
          hasExperience
            ? internship.description
            : 'No experience added yet.'
        }
      >
        {hasExperience ? (
          <div className="meta-row" style={{ marginTop: '1.25rem' }}>
            <span>
              <strong>Role:</strong> {internship.role}
            </span>
            <span>
              <strong>Organization:</strong> {internship.organization}
            </span>
            <span>
              <strong>Duration:</strong> {internship.duration}
            </span>
          </div>
        ) : (
          <p className="summit-badge" style={{ marginTop: '1rem', marginBottom: 0 }}>
            ● Open to upcoming engineering internships
          </p>
        )}
      </Chapter>
    );
  }

  return (
    <Chapter
      id={chapterId}
      kicker={info.kicker}
      title={info.title}
      body={info.body}
    >
      <p className="summit-badge" style={{ marginTop: '1.1rem', marginBottom: 0 }}>
        ● Trail checkpoint reached on scroll
      </p>
    </Chapter>
  );
}
