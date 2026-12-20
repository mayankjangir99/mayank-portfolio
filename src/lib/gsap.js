/**
 * Registers GSAP ScrollTrigger once. Import gsap and ScrollTrigger from here
 * across the entire app so plugin registration never duplicates.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };
