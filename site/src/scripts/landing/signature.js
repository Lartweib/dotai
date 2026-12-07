import { $, reduce } from "./util.js";

/* ---- the footer signature: the two things its stylesheet cannot know ------------------------------------------------
 * Hover and keyboard focus write it with CSS alone (components/landing/Signature.astro). This adds:
 *  - data-signing: the one-time draw, the first time the signature is 80% in view, held for a moment;
 *  - data-instant: reduced motion, the finished signature at once, followed live.
 * The dot is dotai's own motif.
 * ---------------------------------------------------------------------------------------------------------------- */
const IN_VIEW = 0.8, HOLD_MS = 2600;
export function initSignature() {
  const sig = $("[data-sig]"); if (!sig) return;
  let io, hold;
  const apply = (reduced) => {
    sig.toggleAttribute("data-instant", reduced);
    if (reduced && io) { io.disconnect(); io = undefined; }
  };
  apply(reduce.matches);
  reduce.addEventListener("change", (e) => apply(e.matches));
  if (reduce.matches || typeof IntersectionObserver === "undefined") return;
  io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect(); io = undefined;
    sig.setAttribute("data-signing", "");
    hold = setTimeout(() => { hold = undefined; sig.removeAttribute("data-signing"); }, HOLD_MS);
  }, { threshold: IN_VIEW });
  io.observe(sig);
}
