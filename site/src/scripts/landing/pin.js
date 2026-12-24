/* The pinned sheets (the problem, the layers): a section taller than the screen whose content sticks while scroll plays its drawing. While the
   visitor scrolls, the drawing follows the hand; when the scroll stops, it goes on to the nearest key state, so it never rests half faded.
   The stylesheet (styles/sheets.css) pins under the same query: elsewhere the sheet is in flow and the drawing shows an end state. */
import { gsap, ScrollTrigger, clamp } from "./util.js";
import { guard } from "./boot.js";

export const PINNED = matchMedia("(min-height: 560px) and (prefers-reduced-motion: no-preference)");

/**
 * `map` turns the section's scroll (0..1) into the drawing's own progress `u`; `keys` are the values of `u` it may rest at; `paint` draws `u`.
 * The section's `data-state` is the index of the key it rests at, and is removed while it moves. Returns { kill, value }.
 */
export function pinned(sec, { keys, map, paint, from = keys[0], initial = from }) {
  const state = { u: initial };
  let tween, idle;
  const draw = () => guard("a pinned sheet", () => paint(state.u));
  const go = (u, duration, ease, done) => {
    tween?.kill();
    tween = gsap.to(state, { u, duration, ease, onUpdate: draw, onComplete: done });
  };
  const nearest = (u) => keys.reduce((best, k, i) => (Math.abs(k - u) < Math.abs(keys[best] - u) ? i : best), 0);
  const rest = () => {
    const i = nearest(state.u);
    const done = () => { sec.dataset.state = String(i); };
    if (Math.abs(keys[i] - state.u) < 0.002) return done();
    go(keys[i], clamp(Math.abs(keys[i] - state.u) * 4, 0.4, 2.4), "power2.inOut", done);
  };
  const follow = (p) => {
    delete sec.dataset.state;
    idle?.kill();
    go(map(p), 0.6, "power3.out");
    idle = gsap.delayedCall(0.45, rest);
  };
  const st = ScrollTrigger.create({ trigger: sec, start: "top top", end: "bottom bottom", onUpdate: (self) => follow(self.progress) });
  // the first state is drawn in as the sheet comes up, before it pins
  const enter = ScrollTrigger.create({
    trigger: sec, start: "top 75%", once: true,
    onEnter: () => { if (st.progress === 0) go(map(0), 1.8, "power2.inOut", () => { sec.dataset.state = "0"; }); },
  });
  draw();
  // arriving below the start (a reload, a link): the state that place shows, drawn at once
  if (st.progress > 0) { state.u = keys[nearest(map(st.progress))]; sec.dataset.state = String(nearest(state.u)); draw(); }
  return {
    kill() { tween?.kill(); idle?.kill(); st.kill(); enter.kill(); },
    value: () => state.u,
    /** Where to scroll to for the section to be at `p` of its scroll. */
    at: (p) => st.start + (st.end - st.start) * p,
  };
}

/** Calls `build` now, when the window changes for real (not a phone's toolbar), when the pinned layout starts or stops applying, and once fonts are in. */
export function onLayout(build) {
  let w0 = innerWidth, h0 = innerHeight, timer;
  const run = () => guard("a sheet", build);
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (document.documentElement.classList.contains("flat") || (innerWidth === w0 && Math.abs(innerHeight - h0) < 90)) return;
      w0 = innerWidth; h0 = innerHeight;
      run();
      ScrollTrigger.refresh();
    }, 180);
  });
  PINNED.addEventListener("change", () => {
    if (document.documentElement.classList.contains("flat")) return;
    run();
    ScrollTrigger.refresh();
  });
  document.fonts?.ready.then(() => { if (!document.documentElement.classList.contains("flat")) { run(); ScrollTrigger.refresh(); } });
  run();
}
