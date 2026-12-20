/**
 * Creates and syncs Lenis smooth scrolling with GSAP ScrollTrigger.
 * Keeps a stable ticker callback reference so cleanup removes it cleanly.
 */
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap.js';

export function createLenis(options = {}) {
  const lenis = new Lenis({
    duration: 1.75,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.48,
    touchMultiplier: 0.95,
    ...options,
  });

  const onScroll = () => {
    ScrollTrigger.update();
  };

  const onTick = (time) => {
    lenis.raf(time * 1000);
  };

  lenis.on('scroll', onScroll);
  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  function destroy() {
    gsap.ticker.remove(onTick);
    lenis.off('scroll', onScroll);
    lenis.destroy();
  }

  return { lenis, destroy };
}
