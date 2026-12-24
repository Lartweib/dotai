import { $$, gsap,ScrollTrigger, reduce, U, clamp } from "./util.js";
import { guard, isFlat } from "./boot.js";

/* ---- What the pinned two faces needs ------------------------------------------------------
 * The scene plays pinned only where there is room for it: a wide, tall window with motion allowed. Everywhere else (phones, landscape phones, short
 * windows, reduced motion, no script) the same markup is a plain page of readable cards (the stylesheet's default). The two states use the same
 * query, here and in scenes.css, so the script never plays what the stylesheet laid out flat.
 * ---------------------------------------------------------------------------------------------------------------- */
export const PIN_QUERY = "(min-width: 901px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
export const pinMQ = matchMedia(PIN_QUERY);
/* The two faces need a taller window: the UI in it has to be usable. */
export const pinMQFaces = matchMedia(PIN_QUERY.replace("640px", "700px"));

export const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
export const prog = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

/**
 * Runs `make()` (which builds the pinned scene and returns { kill }) while the pinned layout applies, and tears it down when it stops applying.
 * It rebuilds when the width changes, keeping the scroll where it is.
 */
export function defineScene(sec, { make, flat, mq = pinMQ }) {
  let inst = null, w0 = innerWidth, h0 = innerHeight, timer = 0;
  const apply = () => {
    if (isFlat()) return; // the page gave up its scenes: nothing builds again
    guard("a scene", () => {
      if (inst) { inst.kill(); inst = null; }
      sec.classList.remove("is-ready");
      if (mq.matches && document.documentElement.classList.contains("js")) { sec.classList.add("is-pinned"); inst = make(); }
      else { sec.classList.remove("is-pinned"); flat && flat(); }
      ScrollTrigger.refresh();
    });
  };
  mq.addEventListener("change", apply);
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // a phone's address bar changes the height by a few dozen pixels; only a real change rebuilds
      if (innerWidth === w0 && Math.abs(innerHeight - h0) < 120) return;
      w0 = innerWidth; h0 = innerHeight;
      if (mq.matches) apply();
    }, 160);
  });
  apply();
}

/* Cards that are not pinned come in as they scroll into view: a light fade and rise. With reduced motion, or without the script, nothing is hidden. */
let io = null;
export function revealOnScroll(sec) {
  if (reduce.matches || !("IntersectionObserver" in window)) return;
  io ||= new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$("[data-rv]", sec).forEach((el) => io.observe(el));
  sec.classList.add("is-ready");
}

/** The scroll trigger every scene uses: from the moment it is pinned to the moment it lets go. */
export function scrub(sec, tl, onUpdate) {
  return gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: sec, start: () => "top top+=" + 60 * U(), end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
    onUpdate: onUpdate && (() => guard("a scene", onUpdate)),
  });
}
