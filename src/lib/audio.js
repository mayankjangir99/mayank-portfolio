/**
 * Procedural Web Audio API soundscape (zero external MP3 assets).
 *
 * Layers:
 *   - Alpine wind (filtered noise scaling frequency & gain with climb progress t)
 *   - Campfire warmth (soft crackle pops fading out as you leave base camp)
 *   - Summit chime (subtle harmonic chord when crossing a trail checkpoint flag)
 */
import { chapters, summits } from '../data/assets.js';

let ctx = null;
let masterGain = null;
let windGain = null;
let windFilter = null;
let fireGain = null;
let crackleTimer = null;
let isEnabled = false;
let lastChapterId = chapters[0]?.id || 'base-camp';
const chimed = new Set();

function createNoiseBuffer(audioCtx, durationSec = 3) {
  const sampleRate = audioCtx.sampleRate;
  const length = sampleRate * durationSec;
  const buffer = audioCtx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-ish smoothing so wind sounds warm instead of harsh static
    data[i] = (last + 0.028 * white) / 1.028;
    last = data[i];
    data[i] *= 2.4;
  }
  return buffer;
}

function scheduleCrackle() {
  if (!isEnabled || !ctx || !fireGain) return;
  const delay = 140 + Math.random() * 520;
  crackleTimer = window.setTimeout(() => {
    if (!isEnabled || !ctx || !fireGain) return;
    if (fireGain.gain.value > 0.015) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600 + Math.random() * 1400, ctx.currentTime);
      g.gain.setValueAtTime(0.018 * (0.5 + Math.random() * 0.8), ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.028);
      osc.connect(g);
      g.connect(fireGain);
      osc.start();
      osc.stop(ctx.currentTime + 0.03);
    }
    scheduleCrackle();
  }, delay);
}

function ensureContext() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  ctx = new AudioCtx();
  masterGain = ctx.createGain();
  masterGain.gain.value = 0.0;
  masterGain.connect(ctx.destination);

  // Wind bed
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = createNoiseBuffer(ctx, 4);
  noiseSrc.loop = true;

  windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 260;
  windFilter.Q.value = 0.85;

  windGain = ctx.createGain();
  windGain.gain.value = 0.22;

  noiseSrc.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(masterGain);
  noiseSrc.start();

  // Campfire gain bus (driven by crackle pulses)
  fireGain = ctx.createGain();
  fireGain.gain.value = 0.55;
  fireGain.connect(masterGain);

  return ctx;
}

export function setAudioEnabled(nextEnabled) {
  isEnabled = Boolean(nextEnabled);
  if (isEnabled) {
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.32, audioCtx.currentTime + 0.6);
    if (!crackleTimer) scheduleCrackle();
    playTick();
    return true;
  }

  if (crackleTimer) {
    clearTimeout(crackleTimer);
    crackleTimer = null;
  }
  if (ctx && masterGain) {
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.35);
  }
  return false;
}

export function updateAudioForScroll(t) {
  if (!isEnabled || !ctx || !windFilter || !windGain || !fireGain) return;
  const now = ctx.currentTime;

  // Higher altitude brings a slightly brighter, brisker alpine wind
  const cutoff = 220 + t * 520;
  const wVol = 0.14 + t * 0.26;
  windFilter.frequency.setTargetAtTime(cutoff, now, 0.2);
  windGain.gain.setTargetAtTime(wVol, now, 0.2);

  // Campfire crackle fades out as you leave base camp (0..0.24)
  const fVol = Math.max(0, 1 - t / 0.24) * 0.65;
  fireGain.gain.setTargetAtTime(fVol, now, 0.2);

  // Play a delicate golden chime when crossing each summit flag for the first time
  for (let i = 0; i < summits.length; i++) {
    const s = summits[i];
    if (t >= s.t - 0.01 && !chimed.has(s.id)) {
      chimed.add(s.id);
      playSummitChime(i);
    } else if (t < s.t - 0.08 && chimed.has(s.id)) {
      chimed.delete(s.id);
    }
  }

  // Also play a soft chapter chime when entering chapters like About Me, Skills, Contact, etc.
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    if (t >= ch.start && t <= ch.end) {
      if (ch.id !== lastChapterId) {
        lastChapterId = ch.id;
        if (ch.id !== 'base-camp') {
          playChapterChime(i);
        }
      }
      break;
    }
  }
}

export function playChapterChime(index = 0) {
  if (!isEnabled || !ctx || !masterGain) return;
  const now = ctx.currentTime;
  const notes = [329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
  const f = notes[index % notes.length];
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.055, now + 0.035);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(now);
  osc.stop(now + 1.0);
}

export function playSummitChime(index = 0) {
  if (!isEnabled || !ctx || !masterGain) return;
  const now = ctx.currentTime;
  const baseFreqs = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99];
  const f = baseFreqs[index % baseFreqs.length];

  [f, f * 1.5].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(idx === 0 ? 0.09 : 0.035, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 1.5);
  });
}

export function playTick() {
  if (!isEnabled || !ctx || !masterGain) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(640, now);
  g.gain.setValueAtTime(0.04, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.05);
}
