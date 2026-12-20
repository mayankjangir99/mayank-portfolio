/**
 * SUMMIT — Root application orchestrator.
 *
 * Connects Lenis smooth scrolling, keyboard navigation, ScrollTrack, the fixed
 * 3D MountainScene, all 11 editorial chapters, MenuOverlay, ProjectPanel, and
 * the MobileFallback experience.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { chapters } from './data/assets.js';
import { chapterContent, projects } from './data/content.js';
import { createLenis } from './lib/lenis.js';
import { setAudioEnabled, updateAudioForScroll, playTick } from './lib/audio.js';
import { velocityRef, setProgressValue, subscribeProgress } from './hooks/useScrollProgress.js';
import { useMediaQuery } from './hooks/useMediaQuery.js';
import { useWebGL } from './hooks/useWebGL.js';
import { useLowEndDevice } from './hooks/useLowEndDevice.js';
import { useReducedMotion } from './hooks/useReducedMotion.js';
import { useDialog } from './hooks/useDialog.js';

import MountainScene from './components/mountain/MountainScene.jsx';
import ScrollTrack from './components/scroll/ScrollTrack.jsx';
import ChapterScrub from './components/scroll/ChapterScrub.jsx';
import Header from './components/layout/Header.jsx';
import MenuOverlay from './components/layout/MenuOverlay.jsx';
import Footer from './components/layout/Footer.jsx';
import Loader from './components/layout/Loader.jsx';
import Hero from './components/chapters/Hero.jsx';
import About from './components/chapters/About.jsx';
import SummitStory from './components/chapters/SummitStory.jsx';
import Timeline from './components/chapters/Timeline.jsx';
import Skills from './components/chapters/Skills.jsx';
import Certifications from './components/chapters/Certifications.jsx';
import Hobbies from './components/chapters/Hobbies.jsx';
import Contact from './components/chapters/Contact.jsx';
import ProjectPanel from './components/ui/ProjectPanel.jsx';
import MobileFallback from './components/ui/MobileFallback.jsx';
import Instructions from './components/ui/Instructions.jsx';
import CustomCursor from './components/ui/CustomCursor.jsx';

const CHAPTER_ALIGN = {
  'base-camp': 'center',
  'the-trail': 'left',
  school: 'right',
  college: 'left',
  projects: 'center',
  internship: 'right',
  achievements: 'left',
  skills: 'center',
  certifications: 'left',
  hobbies: 'right',
  summit: 'center',
};

export default function App() {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const hasWebGL = useWebGL();
  const isLowEnd = useLowEndDevice();
  const reducedMotion = useReducedMotion();

  const useFallback = isMobile || !hasWebGL || isLowEnd;

  const lenisRef = useRef(null);
  const chapterLabelRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [soundOn, setSoundOn] = useState(false);
  const [lookAround, setLookAround] = useState(false);
  const { open: projectOpen, openDialog, closeDialog } = useDialog();

  // Keep procedural ambient soundscape synced to scroll progress
  useEffect(() => {
    return subscribeProgress((t) => {
      updateAudioForScroll(t);
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => setAudioEnabled(!prev));
  }, []);

  const handleToggleLookAround = useCallback(() => {
    playTick();
    setLookAround((prev) => !prev);
  }, []);

  const scrollToT = useCallback(
    (t) => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const y = Math.max(0, Math.min(1, t)) * maxScroll;

      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(y, { duration: 1.35 });
      } else {
        window.scrollTo({ top: y, behavior: 'auto' });
        if (reducedMotion) setProgressValue(t);
      }
    },
    [reducedMotion]
  );

  const handleActiveChapterChange = useCallback((chapterId) => {
    const label = chapterLabelRef.current;
    if (label) {
      label.textContent = chapterId === 'base-camp' ? '' : (chapterContent[chapterId]?.title || chapterId);
    }
  }, []);

  const handleOpenProject = useCallback(
    (project, triggerEl) => {
      playTick();
      setSelectedProject(project);
      openDialog(triggerEl);
    },
    [openDialog]
  );

  const handleSummitSelect = useCallback(
    (summit) => {
      scrollToT(summit.t);
      if (typeof summit.projectIndex === 'number' && projects[summit.projectIndex]) {
        handleOpenProject(projects[summit.projectIndex], document.activeElement);
      }
    },
    [scrollToT, handleOpenProject]
  );

  // Initialize Lenis smooth scroll (disabled on reduced motion & mobile fallback)
  useEffect(() => {
    if (reducedMotion || useFallback) {
      lenisRef.current = null;
      return undefined;
    }

    const { lenis, destroy } = createLenis();
    lenisRef.current = lenis;

    const onVelocity = ({ velocity }) => {
      velocityRef.current = velocity || 0;
    };
    lenis.on('scroll', onVelocity);

    return () => {
      lenis.off('scroll', onVelocity);
      destroy();
      lenisRef.current = null;
      velocityRef.current = 0;
    };
  }, [reducedMotion, useFallback]);

  // Keyboard scrolling via Lenis: Arrow keys, Page Up/Down, Space
  useEffect(() => {
    if (useFallback) return undefined;

    const onKeyDown = (e) => {
      if (menuOpen || projectOpen) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') {
        return;
      }

      let delta = 0;
      const vh = window.innerHeight;
      if (e.key === 'ArrowDown') delta = vh * 0.14;
      else if (e.key === 'ArrowUp') delta = -vh * 0.14;
      else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) delta = vh * 0.42;
      else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) delta = -vh * 0.42;

      if (delta === 0) return;
      e.preventDefault();

      const nextY = Math.max(
        0,
        Math.min(
          document.documentElement.scrollHeight - window.innerHeight,
          window.scrollY + delta
        )
      );

      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(nextY, { duration: 0.95 });
      } else {
        window.scrollTo({ top: nextY, behavior: 'auto' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [useFallback, menuOpen, projectOpen, reducedMotion]);

  const chapterMap = Object.fromEntries(chapters.map((c) => [c.id, c]));

  return (
    <>
      <a
        href="#chapter-summit"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          if (useFallback) {
            document.getElementById('contact')?.scrollIntoView({ behavior: 'auto' });
          } else {
            scrollToT(1);
          }
        }}
      >
        Skip to Contact
      </a>

      <CustomCursor disabled={useFallback || reducedMotion} />
      <div className="film-grain" aria-hidden="true" />

      <Header
        chapterLabelRef={chapterLabelRef}
        onMenuOpen={() => {
          playTick();
          setMenuOpen(true);
        }}
        onBrandClick={() => {
          playTick();
          scrollToT(0);
        }}
        soundOn={useFallback ? undefined : soundOn}
        onToggleSound={useFallback ? undefined : handleToggleSound}
        lookAround={useFallback || reducedMotion ? undefined : lookAround}
        onToggleLookAround={useFallback || reducedMotion ? undefined : handleToggleLookAround}
      />

      <MenuOverlay
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onNavigate={(t) => {
          if (useFallback) {
            const idx = Math.min(
              chapters.length - 1,
              Math.floor(t * chapters.length)
            );
            const sections = document.querySelectorAll('.fallback-section');
            sections[idx]?.scrollIntoView({ behavior: 'auto' });
          } else {
            scrollToT(t);
          }
        }}
        reducedMotion={reducedMotion}
      />

      {useFallback ? (
        <MobileFallback onOpenProject={handleOpenProject} />
      ) : (
        <main>
          <Loader ready />
          <MountainScene
            isMobile={isMobile}
            isLowEnd={isLowEnd}
            reducedMotion={reducedMotion}
            lookAround={lookAround}
            onSummitSelect={handleSummitSelect}
          />
          {lookAround && (
            <button
              type="button"
              className="lookaround-exit-pill"
              onClick={handleToggleLookAround}
            >
              Drag to look around · Scroll to climb · Exit
            </button>
          )}
          <Instructions />

          <div className={lookAround ? 'chapters-dimmed' : ''}>
          <ScrollTrack
            onScrollToT={scrollToT}
            onActiveChapterChange={handleActiveChapterChange}
            reducedMotion={reducedMotion}
          >
            {chapters.map((ch) => {
              const align = CHAPTER_ALIGN[ch.id] || 'left';
              let body = null;

              if (ch.id === 'base-camp') {
                body = (
                  <Hero
                    endBoundary={chapterMap['base-camp'].end}
                    reducedMotion={reducedMotion}
                  />
                );
              } else if (ch.id === 'the-trail') {
                body = (
                  <About
                    start={ch.start}
                    end={ch.end}
                    reducedMotion={reducedMotion}
                  />
                );
              } else if (ch.id === 'school') {
                body = <SummitStory chapterId="school" />;
              } else if (ch.id === 'college') {
                body = <SummitStory chapterId="college" />;
              } else if (ch.id === 'projects') {
                body = (
                  <SummitStory
                    chapterId="projects"
                    variant="projects"
                    onOpenProject={handleOpenProject}
                  />
                );
              } else if (ch.id === 'internship') {
                body = <SummitStory chapterId="internship" variant="internship" />;
              } else if (ch.id === 'achievements') {
                body = (
                  <Timeline
                    start={ch.start}
                    end={ch.end}
                    reducedMotion={reducedMotion}
                  />
                );
              } else if (ch.id === 'skills') {
                body = <Skills reducedMotion={reducedMotion} />;
              } else if (ch.id === 'certifications') {
                body = <Certifications />;
              } else if (ch.id === 'hobbies') {
                body = <Hobbies />;
              } else if (ch.id === 'summit') {
                body = (
                  <Contact
                    onBackToBase={() => {
                      playTick();
                      setLookAround(false);
                      scrollToT(0);
                    }}
                    onToggleLookAround={
                      reducedMotion
                        ? undefined
                        : () => {
                            playTick();
                            setLookAround((prev) => !prev);
                          }
                    }
                    lookAround={lookAround}
                  />
                );
              }

              return (
                <ChapterScrub
                  key={ch.id}
                  id={ch.id}
                  start={ch.start}
                  end={ch.end}
                  align={align}
                  reducedMotion={reducedMotion}
                >
                  {body}
                </ChapterScrub>
              );
            })}
          </ScrollTrack>
          </div>

          <Footer />
        </main>
      )}

      <ProjectPanel
        project={selectedProject}
        open={projectOpen}
        onClose={closeDialog}
        lenisRef={lenisRef}
        reducedMotion={reducedMotion}
      />
    </>
  );
}
