import { $, $$, gsap, ScrollTrigger, reduce, K, U, clamp } from "./util.js";
import { guard, isFlat } from "./boot.js";

/* ---- What the three pinned scenes (layers, safety, two faces) share ------------------------------------------------------
 * A scene plays pinned only where there is room for it: a wide, tall window with motion allowed. Everywhere else (phones, landscape phones, short
 * windows, reduced motion, no script) the same markup is a plain page of readable cards (the stylesheet's default). The two states use the same
 * query, here and in scenes.css, so the script never plays what the stylesheet laid out flat.
 * ---------------------------------------------------------------------------------------------------------------- */
export const PIN_QUERY = "(min-width: 901px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
export const pinMQ = matchMedia(PIN_QUERY);
/* The two faces need a taller window: the UI in it has to be usable. */
export const pinMQFaces = matchMedia(PIN_QUERY.replace("640px", "700px"));

const dprNow = () => window.devicePixelRatio || 1;
/** A length in design units snapped to a whole device pixel at scale `s`: a layer drawn at a fractional offset is resampled and its text goes soft. */
export const snap = (v, s) => { const k = s * dprNow(); return Math.round(v * k) / k; };
export const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
export const prog = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

/** The drawing size the world of a scene is made at, and its scale: the world is laid out at its real size (`zoom`), never scaled up from a smaller drawing. */
export function fit(stage, DWmax, DH, pref = 0.92) {
  const w = stage.clientWidth, h = stage.clientHeight;
  const DW = clamp(Math.round(w / pref), 640, DWmax);
  const s = clamp(Math.min(w / DW, h / DH), 0.55, K() * 1.1);
  return { DW, DH, s, w, h };
}

/** Sets the world's size and scale and puts it, centred, on whole device pixels of the stage. */
export function placeWorld(stage, world, { DW, DH, s }) {
  const anchor = world.parentElement, dpr = dprNow();
  world.style.width = DW + "px"; world.style.height = DH + "px";
  world.style.zoom = Math.abs(s - 1) < 1e-4 ? "" : s.toFixed(4);
  const left = Math.max(0, Math.round(((stage.clientWidth - DW * s) / 2) * dpr) / dpr);
  const top = Math.max(0, Math.round(((stage.clientHeight - DH * s) / 2) * dpr) / dpr);
  anchor.style.left = left + "px"; anchor.style.top = top + "px";
}

/** The progress cue: a hairline in as many segments as the scene has beats; each fills as the scene plays, and the page's dot rides its leading edge. */
export function makeTrack(sec, bounds) {
  const root = $(".sc-track", sec); if (!root) return () => {};
  const segs = $$("i", root), dot = $(".sc-dot", root), end = bounds[bounds.length - 1];
  let last = "";
  return (t) => {
    const fs = segs.map((_, i) => prog(t, bounds[i], bounds[i + 1]));
    const key = fs.map((f) => f.toFixed(3)).join();
    if (key === last) return; last = key;
    segs.forEach((el, i) => el.style.setProperty("--f", fs[i].toFixed(3)));
    const n = segs.length, at = Math.min(n - 1, Math.max(0, bounds.findIndex((b, i) => i < n && t < bounds[i + 1])));
    const idx = t >= end ? n - 1 : at;
    const r = segs[idx].offsetLeft + segs[idx].offsetWidth * fs[idx];
    dot.style.transform = `translateX(${r.toFixed(1)}px)`;
    root.dataset.beat = String(idx);
  };
}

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
