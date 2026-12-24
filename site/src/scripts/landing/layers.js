/* ---- sheet 3: the layers ------------------------------------------------------------------------------------------------
 * The three plates, assembled; scroll takes them apart, calls out each file layer by layer, and merges them again into one. Beside the drawing, the
 * step being read and the list of what the agent reads, which fills line by line in step (the base's reviewer.md struck through by the variant's).
 * Pinned, the scale under it marks the place and takes a click; elsewhere the drawing shows the variant and profile called out (`STILL`).
 * ---------------------------------------------------------------------------------------------------------------- */
import { $, $$, T, clamp } from "./util.js";
import { el, set, line, zoom } from "./draw.js";
import { W, D, T as THICK, CX, CY, PH, PARTS, layers, isometric, makePlates, drawPlate } from "./plates.js";
import { pinned, onLayout, PINNED } from "./pin.js";

const KEYS = [0, 0.38, 0.54, 0.69, 0.96];
const STILL = 0.74;
const seg = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/** Makes the drawing in `svg` at its present size and returns `render(p)`. */
function layerDrawing(svg) {
  const W_ = T.layers;
  svg.textContent = "";
  const z = zoom();
  const vw = svg.clientWidth / z, vh = svg.clientHeight / z, small = vw < 640;
  set(svg, { viewBox: `0 0 ${vw} ${vh}` });
  const labelW = small ? 6 : 172, lead = small ? 0 : 20;
  const plateW = (W + D) * CX, plateH = (W + D) * CY;
  const s = Math.max(0.34, Math.min((vw - 2 * (labelW + lead)) / plateW, (vh - 16) / (plateH + 3 * THICK + 2 * (small ? 130 : 160)), 1.2));
  const gapMax = Math.max(50, Math.min(small ? 165 : 196, ((vh - 20) / s - plateH - 3 * THICK - PH) / 2));
  const ox = vw / 2 - (W - D) / 2 * CX * s;

  const specs = layers(T.variantB);
  const back = el("g", {}, svg), plateG = el("g", {}, svg), over = el("g", {}, svg);
  const plates = makePlates(plateG, specs);
  const axes = [0, 1, 2, 3].map(() => el("path", { class: "axis" }, back));
  /* the section line A-A, which the exploded view opens along */
  const aa = el("g", {}, back);
  const aaLine = el("path", { class: "axis" }, aa);
  const aaEnds = [0, 1].map(() => {
    const g = el("g", {}, aa);
    const c = el("circle", { r: 11, class: "bal" }, g); c.style.stroke = "var(--ink-3)";
    const t = el("text", { class: "bal-t" }, g, "A");
    return { c, t };
  });
  const callouts = small ? [] : PARTS.map((part, i) => {
    const data = W_.callouts[i];
    const g = el("g", {}, over);
    const lead = el("path", { class: "cl", pathLength: 1, "stroke-dasharray": 1 }, g);
    const tx = el("g", {}, g);
    const anchor = data.side < 0 ? "end" : "start";
    const f = el("text", { class: "t-file", "text-anchor": anchor }, tx);
    el("tspan", {}, f, `${part.n}\u2002`).style.fill = specs[part.l].ink;
    el("tspan", {}, f, data.file);
    const note = el("text", { class: "t-note", "text-anchor": anchor }, tx, data.note);
    const strike = el("path", { fill: "none", "stroke-width": 1.2, pathLength: 1, "stroke-dasharray": 1 }, tx);
    strike.style.stroke = "var(--minus)";
    // measured once, here: the drawing is made again when the fonts arrive, and nothing is read from the layout while it plays
    const full = f.getComputedTextLength(), name = f.lastChild.getComputedTextLength();
    return { part, side: data.side, g, lead, tx, f, note, strike, full, name };
  });

  return (p) => {
    const explode = seg(p, 0.07, 0.29), merge = seg(p, 0.77, 0.93);
    const gap = lerp(7, gapMax, explode) * (1 - merge);
    const show = [seg(p, 0.29, 0.4), seg(p, 0.45, 0.55), seg(p, 0.6, 0.7)];
    const focus = [
      seg(p, 0.27, 0.32) * (1 - seg(p, 0.43, 0.48)),
      seg(p, 0.43, 0.48) * (1 - seg(p, 0.58, 0.63)),
      seg(p, 0.58, 0.63) * (1 - seg(p, 0.73, 0.79)),
    ];
    const any = PINNED.matches ? Math.max(...focus) : 0;
    const height = plateH + 3 * THICK + 2 * gap + PH - merge * 2 * THICK;
    const oy = (vh - height * s) / 2 + (2 * (THICK + gap) + THICK + PH - merge * 2 * THICK) * s;
    const iso = isometric(s, ox, oy);
    const anchors = {};
    plates.forEach((pl, i) => {
      const zz = lerp(i * (THICK + gap), 0, i ? merge : 0);
      drawPlate(pl, iso, s, zz, anchors);
      const text = i === 0 && merge > 0.6 ? W_.merged : specs[i].face;
      if (pl.label.textContent !== text) pl.label.textContent = text;
      pl.slab.style.opacity = i ? 1 - seg(merge, 0.02, 0.55) : 1;
      const dim = any * (1 - focus[i]);
      pl.g.style.opacity = 1 - 0.42 * dim;
      pl.g.style.filter = dim > 0.02 ? `blur(${(dim * 1.8).toFixed(2)}px)` : "none";
    });
    /* the base's reviewer.md is covered by the variant's as the plates merge */
    const covered = seg(merge, 0.5, 1);
    plates[0].parts.find((q) => q.p.n === 3).g.style.opacity = 1 - covered;
    [[0, D], [W, D], [W, 0], [0, 0]].forEach(([x, y], k) => {
      set(axes[k], { d: line(iso(x, y, 0), iso(x, y, 2 * (THICK + gap))) });
      axes[k].style.opacity = 0.8 * explode * (1 - merge);
    });
    const a1 = iso(-34, D / 2, 0), a2 = iso(W + 34, D / 2, 0);
    set(aaLine, { d: line(a1, a2) });
    [a1, a2].forEach((a, i) => { set(aaEnds[i].c, { cx: a[0], cy: a[1] }); set(aaEnds[i].t, { x: a[0], y: a[1] + 0.5 }); });
    aa.style.opacity = small ? 0 : 1 - seg(p, 0.05, 0.18);
    if (small) return;
    const colL = ox - D * CX * s - lead, colR = ox + W * CX * s + lead;
    [-1, 1].forEach((side) => {
      const list = callouts.filter((c) => c.side === side)
        .map((c) => ({ c, y: anchors[c.part.n][1] - 14 }))
        .sort((a, b) => (a.y - b.y) || (b.c.part.n - a.c.part.n));
      /* never closer than 46 to one another, never past the drawing's edges */
      let prev = -1e9;
      list.forEach((o) => { o.y = Math.max(o.y, prev + 46, 18); prev = o.y; });
      let next = vh - 22;
      for (let i = list.length - 1; i >= 0; i--) { list[i].y = Math.min(list[i].y, next); next = list[i].y - 46; }
      list.forEach(({ c, y }) => {
        const [ax, ay] = anchors[c.part.n];
        const lx = side < 0 ? colL : colR, ex = lx - side * 18;
        const r = 9 * Math.min(1, s), ang = Math.atan2(y - ay, ex - ax);
        const k = show[c.part.l];
        set(c.lead, { d: `M${ax + Math.cos(ang) * r} ${ay + Math.sin(ang) * r}L${ex} ${y}H${lx}`, "stroke-dashoffset": 1 - seg(k, 0, 0.7) });
        const tx = lx + side * 8;
        set(c.f, { x: tx, y: y + 1 });
        set(c.note, { x: tx, y: y + 17 });
        const gone = c.part.n === 3 ? covered : 0;
        set(c.strike, { d: `M${side < 0 ? tx - c.name : tx + c.full - c.name} ${y - 3}h${c.name}`, "stroke-dashoffset": 1 - gone });
        c.strike.style.opacity = gone ? 1 : 0;
        c.tx.style.opacity = seg(k, 0.4, 1) * (1 - 0.3 * gone);
        c.g.style.opacity = k > 0 ? 1 - 0.62 * any * (1 - focus[c.part.l]) : 0;
      });
    });
  };
}

export function initLayers() {
  const sec = $("#layers");
  if (!sec) return;
  const svg = $("#layers-svg"), steps = $$(".ly-step", sec), ticks = $$(".ly-scale button", sec), cursor = $(".ly-cursor", sec), struck = $(".it.struck", sec);
  /* each line of the list comes in after the ones above it in its layer */
  const count = [0, 0, 0];
  const rows = $$(".it", sec).map((r) => { const l = +r.dataset.l; return { r, l, i: count[l]++ }; });
  let render, pin;
  const paint = (p) => {
    const flow = !PINNED.matches;
    render(p);
    const at = p < 0.22 ? 0 : p < 0.44 ? 1 : p < 0.59 ? 2 : p < 0.8 ? 3 : 4;
    steps.forEach((s, i) => s.classList.toggle("on", i === at));
    ticks.forEach((t, i) => t.classList.toggle("on", i === at));
    cursor.style.left = `${(p * 100).toFixed(2)}%`;
    const from = [0.27, 0.45, 0.6];
    rows.forEach(({ r, l, i }) => r.style.setProperty("--k", flow ? 1 : seg(p, from[l] + i * 0.018, from[l] + i * 0.018 + 0.05)));
    struck.style.setProperty("--s", flow ? 1 : seg(p, 0.47, 0.54));
  };
  ticks.forEach((t) => t.addEventListener("click", () => { if (pin) scrollTo({ top: pin.at(+t.dataset.p), behavior: "smooth" }); }));
  onLayout(() => {
    const last = pin?.value() ?? 0;
    pin?.kill();
    pin = undefined;
    delete sec.dataset.state;
    render = layerDrawing(svg);
    if (PINNED.matches) pin = pinned(sec, { keys: KEYS, map: (p) => p, paint, initial: last });
    else paint(STILL);
  });
}
