/* What every drawing on the page is made with: SVG elements and the little arithmetic of laying them out. The styles of the strokes and texts
   (`.cl`, `.cons`, `.axis`, `.t-file` ...) are in styles/drawing.css. */
const NS = "http://www.w3.org/2000/svg";

export function el(tag, attrs = {}, parent, text) {
  const n = document.createElementNS(NS, tag);
  set(n, attrs);
  if (text != null) n.textContent = text;
  if (parent) parent.appendChild(n);
  return n;
}
export function set(n, attrs) {
  for (const k in attrs) n.setAttribute(k, attrs[k]);
}

const pt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
/** A closed outline through the points. */
export const outline = (points) => `M${points.map(pt).join("L")}Z`;
export const line = (a, b) => `M${pt(a)}L${pt(b)}`;
/** A colour washed into the sheet: `pct` of `color`, the rest paper. */
export const wash = (color, pct) => `color-mix(in oklab, ${color} ${pct}%, var(--sheet))`;

/* Drawings are laid out in logical units; a very wide screen gets them a step larger, and one that is tall too keeps the 1440x900 proportion. */
export const zoom = () => Math.max(1, Math.min(1.4, innerWidth / 1760), Math.min(2.2, innerWidth / 1600, innerHeight / 900));

/** Draws the strokes of `paths` in (they carry `pathLength="1"`). */
export function drawIn(gsap, paths, vars) {
  gsap.fromTo(paths, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut", ...vars });
}
