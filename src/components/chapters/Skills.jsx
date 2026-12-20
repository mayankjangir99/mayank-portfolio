/**
 * 08 Skills: categorized grid paired with a scroll-velocity-reactive marquee.
 */
import { useMemo } from 'react';
import { skills, chapterContent } from '../../data/content.js';
import Chapter from './Chapter.jsx';
import Marquee from '../ui/Marquee.jsx';

export default function Skills({ reducedMotion = false }) {
  const meta = chapterContent.skills;
  const flatSkills = useMemo(() => skills.flatMap((group) => group.items), []);

  return (
    <Chapter
      id="skills"
      kicker={meta.kicker}
      title={meta.title}
      body={meta.body}
      wide
    >
      <div className="skills-grid">
        {skills.map((group) => (
          <div key={group.category} className="skill-group">
            <h3 className="skill-cat">{group.category}</h3>
            <ul className="skill-chips">
              {group.items.map((item) => (
                <li key={item} className="chip">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Marquee items={flatSkills} reducedMotion={reducedMotion} />
    </Chapter>
  );
}
