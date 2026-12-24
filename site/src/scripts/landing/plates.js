/* The isometric plates: the three layers of a pack as slabs, each with its files standing on it. A drawing makes them once (`makePlates`) and
   lays them out on every change (`drawPlate`), with its own projection (`isometric`). The names in them are those of the example pack. */
import { el, set, outline, line, wash } from "./draw.js";

/** A plate is W by D and T thick, in drawing units; the projection leans CX across and CY down. */
export const W = 300, D = 180, T = 18, CX = 0.866, CY = 0.38;
/* a file on a plate: its footprint and height */
export const PW = 62, PD = 72, PH = 10;

/** Base, variant and profile, bottom up. */
export const layers = (variant) => [
  { color: "var(--l-base)", ink: "var(--l-base-ink)", face: "base/" },
  { color: "var(--l-variant)", ink: "var(--l-variant-ink)", face: `variants/${variant}` },
  { color: "var(--l-profile)", ink: "var(--l-profile-ink)", face: "profiles/web" },
];
/* number on the balloon, layer, column and row on the plate */
export const PARTS = [
  { n: 1, l: 0, c: 0, r: 0 }, { n: 2, l: 0, c: 1, r: 0 }, { n: 3, l: 0, c: 2, r: 0 }, { n: 4, l: 0, c: 3, r: 0 },
  { n: 5, l: 1, c: 0, r: 1 }, { n: 6, l: 1, c: 2, r: 0 },
  { n: 7, l: 2, c: 1, r: 1 }, { n: 8, l: 2, c: 2, r: 1 },
];

/** Plate units to the drawing's: `s` is its scale, `ox` and `oy` where the origin lands. */
export const isometric = (s, ox, oy) => (x, y, z) => [(x - y) * CX * s + ox, (x + y) * CY * s - z * s + oy];

export function makePlates(parent, specs) {
  return specs.map((spec, i) => {
    const g = el("g", { class: "dr-fade" }, parent);
    const slab = el("g", {}, g);
    const face = (node, group, pct) => { const p = el("path", { class: "face" }, group); p.style.cssText = `fill:${wash(node.color, pct)};stroke:${node.color}`; return p; };
    const left = face(spec, slab, 36), right = face(spec, slab, 56), top = face(spec, slab, 11);
    const hatch = el("path", { fill: "none", "stroke-width": 0.6, opacity: 0.45 }, slab);
    hatch.style.stroke = spec.color;
    const label = el("text", { class: "t-plate" }, slab, spec.face);
    const parts = PARTS.filter((p) => p.l === i).sort((a, b) => a.r - b.r || a.c - b.c).map((p) => {
      const pg = el("g", {}, g);
      const a = face(spec, pg, 48), b = face(spec, pg, 70), t = face(spec, pg, 11);
      t.style.fill = "var(--sheet)";
      const lines = el("path", { fill: "none", "stroke-width": 1 }, pg); lines.style.stroke = spec.color;
      const bal = el("circle", { class: "bal" }, pg); bal.style.stroke = spec.color;
      const num = el("text", { class: "bal-t" }, pg, p.n);
      return { p, g: pg, a, b, t, lines, bal, num };
    });
    return { spec, g, slab, left, right, top, hatch, label, parts };
  });
}

/** Lays out one plate whose underside is at height `z`, at the drawing's scale `s`. `anchors`, if given, collects where each balloon landed. */
export function drawPlate(plate, iso, s, z, anchors) {
  const A = z + T;
  set(plate.top, { d: outline([iso(0, 0, A), iso(W, 0, A), iso(W, D, A), iso(0, D, A)]) });
  set(plate.left, { d: outline([iso(0, D, A), iso(W, D, A), iso(W, D, z), iso(0, D, z)]) });
  set(plate.right, { d: outline([iso(W, 0, A), iso(W, D, A), iso(W, D, z), iso(W, 0, z)]) });
  let h = "";
  for (let y = 12; y < D; y += 9) h += line(iso(W, y, A), iso(W, y - 10, z));
  set(plate.hatch, { d: h });
  const o = iso(12, D, z + 5), len = Math.hypot(CX, CY);
  plate.label.setAttribute("transform", `matrix(${CX / len} ${CY / len} 0 1 ${o[0]} ${o[1]})`);
  plate.label.style.fontSize = `${Math.min(13, Math.max(8.5, 12.5 * s))}px`;
  for (const q of plate.parts) {
    const x = 10 + q.p.c * 72, y = 12 + q.p.r * 84, zb = A, zt = A + PH;
    set(q.t, { d: outline([iso(x, y, zt), iso(x + PW, y, zt), iso(x + PW, y + PD, zt), iso(x, y + PD, zt)]) });
    set(q.a, { d: outline([iso(x, y + PD, zt), iso(x + PW, y + PD, zt), iso(x + PW, y + PD, zb), iso(x, y + PD, zb)]) });
    set(q.b, { d: outline([iso(x + PW, y, zt), iso(x + PW, y + PD, zt), iso(x + PW, y + PD, zb), iso(x + PW, y, zb)]) });
    set(q.lines, { d: [[12, 40], [21, 48], [50, 32], [59, 42]].map(([yy, w]) => line(iso(x + 10, y + yy, zt), iso(x + 10 + w, y + yy, zt))).join("") });
    const c = iso(x + PW / 2, y + PD / 2, zt);
    if (anchors) anchors[q.p.n] = c;
    set(q.bal, { cx: c[0], cy: c[1], r: Math.min(9, Math.max(6, 8.5 * s)) });
    set(q.num, { x: c[0], y: c[1] + 0.5 });
    q.num.style.fontSize = `${Math.min(10.5, Math.max(8, 10 * s))}px`;
  }
}
