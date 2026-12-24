import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduce = matchMedia("(prefers-reduced-motion: reduce)");

/* The strings the scripts show, per locale: written by the page (landing-i18n). */
export const T = (() => {
  try { return JSON.parse(document.getElementById("landing-i18n")?.textContent || "{}"); } catch { return {}; }
})();

export const NARROW = () => matchMedia("(max-width: 900px)").matches;
/* The scene scale: the same number as `--k` in landing.css (1 up to 1440px, 1.7 at 3840) and in drawing.css (2.2 on a very wide and tall screen). The
   scenes are drawn at design size and scaled by it. */
export const K = () => (matchMedia("(min-width: 3200px) and (min-height: 1800px)").matches ? 2.2 : Math.min(1.7, Math.max(1, 0.5765 + innerWidth / 3400)));
/* The chrome scale: the same number as `--u` (1 up to 1440px, 1.26 at 3840). The pinned stages start below a bar that is 60u tall. */
export const U = () => Math.min(1.26, Math.max(1, 0.844 + innerWidth / 9231));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
