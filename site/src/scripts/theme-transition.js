/*
 * The theme switch, drawn as the dot opening up: the new theme grows as a circle from the control that was
 * pressed until it covers the page, with a thin accent edge on the circle's rim. One module for the three
 * places that switch a theme (landing, docs, the UI embedded in the landing); the look is in
 * styles/theme-transition.css.
 *
 * - `switchTheme(apply, origin)`: the page. `apply` must set the theme (idempotent); the View Transitions API
 *   keeps the old frame until it has run. No support, `prefers-reduced-motion`, or a hidden tab: it switches at once.
 * - `switchLocal(host, apply, origin)`: the UI embedded in the page. A page-wide view transition would involve the
 *   whole document, so the old face is kept as a ghost inside `host` and opened with the same circle.
 * - `themeIcon(button, dark)`: one sun and moon icon that morphs between the two (it is the target theme's icon).
 */
const DURATION = 640;
const EASE = "cubic-bezier(0.33, 0.5, 0.2, 1)"; // a confident ease-out
const root = document.documentElement;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const canPage = () => typeof document.startViewTransition === "function";
const canLocal = () => typeof Element.prototype.animate === "function" && !!(window.CSS && CSS.registerProperty);

/** No motion: apply with every colour transition held back, so nothing fades at its own pace. */
function instant(scope, apply) {
  scope.classList.add("tt-on");
  try { apply(); } finally {
    void scope.offsetWidth; // the new colours settle while transitions are off
    requestAnimationFrame(() => scope.classList.remove("tt-on"));
  }
}

const centre = (el) => {
  if (!el) return [innerWidth / 2, innerHeight / 2];
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};
const reach = (x, y, w, h) => Math.hypot(Math.max(x, w - x), Math.max(y, h - y));

let page = null;

/** Switch the page's theme. Returns a promise that settles when the motion is over. */
export function switchTheme(apply, origin) {
  if (!canPage() || reduced() || document.visibilityState === "hidden") {
    instant(root, apply);
    return Promise.resolve();
  }
  page?.skipTransition(); // a click during a transition skips it instead of queueing behind it
  const [x, y] = centre(origin);
  root.style.setProperty("--tt-x", x + "px");
  root.style.setProperty("--tt-y", y + "px");
  root.classList.add("tt-on");
  const vt = document.startViewTransition(() => { apply(); });
  page = vt;
  vt.ready.then(() => {
    // The old and the new frame each read the same radius, animated on them.
    const to = reach(x, y, innerWidth, innerHeight) + 4 + "px";
    for (const pseudo of ["::view-transition-old(root)", "::view-transition-new(root)"]) {
      root.animate({ "--tt-r": ["0px", to] }, { duration: DURATION, easing: EASE, fill: "forwards", pseudoElement: pseudo });
    }
  }).catch(() => {});
  return vt.finished.catch(() => {}).then(() => {
    if (page !== vt) return; // a newer transition owns the page now
    page = null;
    root.classList.remove("tt-on");
    root.style.removeProperty("--tt-x");
    root.style.removeProperty("--tt-y");
  });
}

let ghost = null;

/** Switch the theme of a UI embedded in the page, inside `host`, without touching anything else. */
export function switchLocal(host, apply, origin) {
  ghost?.stop();
  const face = host.querySelector(".uiwin");
  if (!face || !canLocal() || reduced() || document.visibilityState === "hidden") {
    instant(host, apply);
    return;
  }
  // The ghost is the face as it is now, in its old theme. Positions are local: the host may be tilted in 3D.
  let x = host.offsetWidth / 2, y = host.offsetHeight / 2;
  if (origin) {
    let ox = origin.offsetWidth / 2, oy = origin.offsetHeight / 2, el = origin;
    while (el && el !== host) { ox += el.offsetLeft; oy += el.offsetTop; el = el.offsetParent; }
    if (el === host) { x = ox; y = oy; }
  }
  const was = host.getAttribute("data-ui-theme");
  const copy = face.cloneNode(true);
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  copy.querySelectorAll(".fl-cursor").forEach((n) => n.remove());
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("inert", "");
  const was$ = [...face.querySelectorAll("*")];
  const ghostEl = document.createElement("div");
  ghostEl.className = "tt-ghost";
  if (was) ghostEl.setAttribute("data-ui-theme", was);
  ghostEl.append(copy);
  const ring = document.createElement("div");
  ring.className = "tt-ring";
  for (const el of [ghostEl, ring]) { el.style.setProperty("--tt-x", x + "px"); el.style.setProperty("--tt-y", y + "px"); }

  host.classList.add("tt-on");
  apply();
  host.append(ghostEl, ring);
  // Scrolled areas of the copy keep the place they had, so nothing shifts under the circle.
  copy.querySelectorAll("*").forEach((n, i) => { const t = was$[i]; if (t && (t.scrollTop || t.scrollLeft)) { n.scrollTop = t.scrollTop; n.scrollLeft = t.scrollLeft; } });

  const to = reach(x, y, host.offsetWidth, host.offsetHeight) + 4 + "px";
  const runs = [ghostEl, ring].map((el) => el.animate({ "--tt-r": ["0px", to] }, { duration: DURATION, easing: EASE, fill: "forwards" }));
  const me = {
    stop() {
      if (ghost !== me) return;
      ghost = null;
      runs.forEach((a) => a.cancel());
      ghostEl.remove(); ring.remove();
      host.classList.remove("tt-on");
    },
  };
  ghost = me;
  runs[0].finished.then(me.stop, me.stop);
}

const SVG = "http://www.w3.org/2000/svg";
const SUN = "M8 5.25 A2.75 2.75 0 1 0 8 10.75 A2.75 2.75 0 1 0 8 5.25 M8 1.75 V3 M8 13 V14.25 M1.75 8 H3 M13 8 H14.25 M3.6 3.6 L4.45 4.45 M11.55 11.55 L12.4 12.4 M3.6 12.4 L4.45 11.55 M11.55 4.45 L12.4 3.6";
const MOON = "M12.9 9.6 A5.25 5.25 0 1 1 6.4 3.1 A4.25 4.25 0 0 0 12.9 9.6 Z";

/** The button offers the other theme: a sun while it is dark, a moon while it is light. Built once, then morphed. */
export function themeIcon(button, dark, size = 16) {
  let svg = button.querySelector("svg.tt-i");
  if (!svg) {
    svg = document.createElementNS(SVG, "svg");
    for (const [k, v] of Object.entries({ width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.25", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", class: "tt-i" })) svg.setAttribute(k, v);
    for (const [cls, d] of [["tt-sun", SUN], ["tt-moon", MOON]]) {
      const g = document.createElementNS(SVG, "g");
      g.setAttribute("class", cls);
      const p = document.createElementNS(SVG, "path");
      p.setAttribute("d", d);
      g.append(p); svg.append(g);
    }
    svg.dataset.icon = dark ? "sun" : "moon";
    button.replaceChildren(svg);
    return;
  }
  svg.dataset.icon = dark ? "sun" : "moon";
}
