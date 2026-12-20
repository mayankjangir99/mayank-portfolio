/**
 * Shared mutable scroll state (no React re-renders per frame).
 * `progressRef.current` holds t in [0, 1].
 * `velocityRef.current` holds Lenis scroll velocity for marquee reactions.
 */
export const progressRef = { current: 0 };
export const velocityRef = { current: 0 };

const listeners = new Set();

export function subscribeProgress(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setProgressValue(t) {
  const clamped = Math.max(0, Math.min(1, t));
  progressRef.current = clamped;
  listeners.forEach((fn) => fn(clamped));
}

export function useScrollProgress() {
  return progressRef;
}
