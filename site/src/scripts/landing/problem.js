/* ---- sheet 2: the problem ----------------------------------------------------------------------------------------------
 * The files kept by hand on two machines (and what each project adds), then the same in order: one pack in three layers, and each agent with its own
 * files. One drawing, painted at a progress `u`: 0.24 is the whole tangle, 1.04 the order. Pinned, scroll moves `u` and it rests only on those two
 * (pin.js); elsewhere both are drawn, one under the other. The projects and the "drifted" marks are an example, and the sheet says so.
 * ---------------------------------------------------------------------------------------------------------------- */
import { $, $$, T, clamp } from "./util.js";
import { el, set, outline, wash, zoom } from "./draw.js";
import { CX, CY, layers } from "./plates.js";
import { pinned, onLayout, PINNED } from "./pin.js";

const AGENTS = [
  { name: "Claude Code", home: "~/.claude/", iso: ["~/.dotai/isolated/claude/"], files: ["CLAUDE.md", "agents/reviewer.md", "settings.json"] },
  { name: "Antigravity CLI", home: "~/.gemini/", iso: ["~/.dotai/isolated/gemini/"], files: ["GEMINI.md", "config/agents/reviewer.md", "antigravity-cli/settings.json"] },
  { name: "OpenCode", home: "~/.config/opencode/", iso: ["~/.dotai/isolated/opencode/", "config/opencode/"], files: ["AGENTS.md", "agents/reviewer.md", "opencode.jsonc"] },
];
const PROJECTS = [
  ["tienda/", [".claude/rules/web.md", "AGENTS.md"]],
  ["api-pagos/", [".claude/settings.json", "GEMINI.md"]],
  ["panel/", [".claude/agents/reviewer.md", ".opencode/agents/reviewer.md"]],
];
/* the tangle, and the order with its caption: the pack alone, between them, would leave half the sheet empty, so nothing rests there */
const KEYS = [0.24, 1.04];

const seg = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
/* a filter only while something is in between: at rest every mark is crisp */
const blur = (n, t, px) => { n.style.filter = t > 0 && t < 1 ? `blur(${t * px}px)` : "none"; };

/** Makes the drawing in `svg` at its present size and returns `paint(u)`. */
function problemDrawing(svg) {
  const W = T.problem;
  svg.textContent = "";
  // a tablet gets the narrow drawing a step larger, or its names would be small in the room there is
  const z = svg.clientWidth < 860 ? clamp(Math.min(svg.clientWidth / 480, svg.clientHeight / 640), 1, 1.35) : zoom();
  const vw = svg.clientWidth / z, vh = svg.clientHeight / z, wide = vw >= 860;
  set(svg, { viewBox: `0 0 ${vw} ${vh}` });
  const chrome = el("g", {}, svg), lineG = el("g", {}, svg), cardG = el("g", {}, svg), fileG = el("g", {}, svg);
  const links = [], files = [], marks = [];
  const txt = (parent, cls, x, y, s, extra = {}) => el("text", { class: cls, x, y, ...extra }, parent, s);
  const link = (d, color, dash) => {
    const p = el("path", { d, fill: "none", "stroke-width": 0.8 }, lineG);
    p.style.stroke = color;
    links.push({ p, dash, len: 0 });
  };
  const mark = (x, y, label, warn, size) => {
    const t = txt(fileG, "t-copy", x, y, label, { "text-anchor": "end" });
    t.style.fontSize = `${size}px`;
    if (!warn) t.style.fill = "var(--ink-3)";
    marks.push(t);
  };
  const file = (x, y, s, size) => {
    const g = el("g", {}, fileG);
    el("path", { class: "cl", d: `M${x - 10} ${y - size}V${y - 3}h7` }, g);
    txt(g, "t-item", x, y, s).style.fontSize = `${size}px`;
    files.push({ g, cx: x + s.length * size * 0.3, cy: y - 4 });
  };

  /* ---- the tangle ---- */
  const rows = [[], []]; // rows[machine][agent * 3 + file]
  if (wide) {
    const cw = Math.min(292, vw * 0.27);
    const rh = clamp((vh - 30 - 50 - 3 * 16) / 12.9, 16, 32);
    const gh = rh * 4.1 + 16;
    const top = Math.max(2, (vh - (30 + 3 * gh + 40)) / 2);
    [0, vw - cw].forEach((x0, m) => {
      el("rect", { x: x0 + 0.5, y: top + 0.5, width: cw - 1, height: 26 + 3 * gh, fill: "none", stroke: "var(--rule-2)" }, chrome);
      el("path", { class: "cl", d: `M${x0} ${top + 10}V${top}H${x0 + 10}M${x0 + cw - 10} ${top}H${x0 + cw}V${top + 10}` }, chrome);
      txt(chrome, "t-head", x0 + 12, top + 22, W.machines[m]);
      AGENTS.forEach((a, ai) => {
        const y0 = top + 30 + ai * gh;
        el("path", { d: `M${x0} ${y0 + 6}H${x0 + cw}`, stroke: "var(--rule-2)", fill: "none" }, chrome);
        txt(chrome, "t-agent", x0 + 12, y0 + rh, a.name);
        txt(chrome, "t-path", x0 + cw - 10, y0 + rh, a.home, { "text-anchor": "end" });
        a.files.forEach((f, k) => {
          const y = y0 + rh * (2.1 + k);
          file(x0 + 24, y, f, 12);
          rows[m].push({ y: y - 4, x: m ? x0 : x0 + cw });
          if (k < 2) {
            const odd = (m === 0 && ai === 1 && k === 0) || (m === 1 && ai === 2 && k === 1);
            mark(x0 + cw - 9, y, odd ? W.drifted : `${W.copy} ${m * 3 + ai + 1}`, odd, 9.5);
          }
        });
      });
    });
    /* links across the two machines */
    [[0, 6], [3, 0], [6, 3], [1, 4], [4, 7], [7, 1], [2, 5], [5, 8], [8, 2], [0, 0], [4, 1]].forEach(([a, b], i) => {
      const A = rows[0][a], B = rows[1][b];
      const s1 = 12 + (i * 23) % 74, s2 = 12 + (i * 37) % 70;
      link(`M${A.x} ${A.y}h${s1}L${B.x - s2} ${B.y}h${s2}`, b % 3 === 1 && a === 4 ? "var(--warn)" : "var(--lane)");
    });
    /* copies inside one machine */
    [0, 1].forEach((m) => [[0, 3], [3, 6], [1, 7]].forEach(([a, b], i) => {
      const A = rows[m][a], B = rows[m][b], dir = m ? -1 : 1, d = 18 + i * 14;
      link(`M${A.x} ${A.y + 3}h${dir * d}V${B.y - 3}h${-dir * d}`, "var(--lane)");
    }));
    /* the projects, in the middle: the lines run behind them */
    const room = vw - 2 * cw, pw = Math.min(236, room * 0.46), px = (vw - pw) / 2;
    const ph = 66, total = clamp(9 * rh + 60, 234, Math.max(234, 3 * gh - 4));
    const py0 = top + 28 + (3 * gh - total) / 2;
    PROJECTS.forEach(([name, list], i) => {
      const y = py0 + i * (total - ph - 8) / 2;
      const g = el("g", {}, cardG);
      el("rect", { x: px, y, width: pw, height: ph + 8, fill: "var(--sheet)", stroke: "var(--rule-2)" }, g);
      el("path", { d: `M${px} ${y}h${pw}`, stroke: "var(--l-profile)", "stroke-width": 2 }, g);
      txt(g, "t-agent", px + 12, y + 22, `${W.project} ${name}`);
      list.forEach((f, k) => file(px + 24, y + 44 + k * 20, f, 11.5));
      /* each project repeats things both machines already have */
      [[0, 3 + i], [1, (i * 3 + 2) % 9]].forEach(([m, r], j) => {
        const R = rows[m][r], sx = m ? px + pw : px, dir = m ? 1 : -1;
        link(`M${sx} ${y + 22 + j * 20}h${dir * 14}L${R.x - dir * (20 + i * 9)} ${R.y}H${R.x}`, "var(--l-profile)", true);
      });
    });
    const by = top + 30 + 3 * gh + 22;
    el("path", { class: "cl", d: `M0 ${by - 8}v16M${vw} ${by - 8}v16M0 ${by}H${vw}M10 ${by - 4}L0 ${by}l10 4M${vw - 10} ${by - 4}l10 4-10 4` }, chrome);
    const gapBox = el("rect", { y: by - 10, height: 20, fill: "var(--ground)" }, chrome);
    const note = txt(chrome, "t-path", vw / 2, by + 4, W.byHand, { "text-anchor": "middle" });
    const w = note.getComputedTextLength() + 24;
    set(gapBox, { x: vw / 2 - w / 2, width: w });
  } else {
    const gut = vw < 330 ? 20 : 30;
    const cw = Math.min(vw - gut * 2, 340), x0 = (vw - cw) / 2;
    const rh = clamp((vh - 14) / 30.8, 11.5, 21);
    const size = Math.min(11, rh * 0.82, cw / 23.5);
    let y = Math.max(0, (vh - rh * 30.8 - 8) / 2);
    W.machines.forEach((name, m) => {
      el("rect", { x: x0 + 0.5, y: y + 0.5, width: cw - 1, height: rh * 13.3, fill: "none", stroke: "var(--rule-2)" }, chrome);
      txt(chrome, "t-head", x0 + 8, y + rh, name).style.fontSize = `${Math.min(15, rh + 1)}px`;
      y += rh * 1.2;
      AGENTS.forEach((a) => {
        txt(chrome, "t-agent", x0 + 8, y + rh * 0.85, a.name).style.fontSize = `${size + 1}px`;
        txt(chrome, "t-path", x0 + cw - 6, y + rh * 0.85, a.home, { "text-anchor": "end" }).style.fontSize = `${size - 1}px`;
        y += rh;
        a.files.forEach((f, k) => {
          const yy = y + rh * 0.8;
          file(x0 + 18, yy, f, size);
          const i = rows[m].push({ y: yy - 3.5 }) - 1;
          if (k < 2) {
            const odd = (m === 0 && i === 3) || (m === 1 && i === 7);
            mark(x0 + cw - 4, yy, odd ? W.drifted : `${W.copy} ${m * 3 + Math.floor(i / 3) + 1}`, odd, Math.min(9, size - 1));
          }
          y += rh;
        });
      });
      y += rh * 0.5;
    });
    const all = [...rows[0], ...rows[1]];
    const arc = (a, b, side, color) => {
      const x = side < 0 ? x0 : x0 + cw, d = side * Math.min(gut * 1.25, 8 + Math.abs(all[b].y - all[a].y) * 0.09);
      link(`M${x} ${all[a].y}C${x + d} ${all[a].y} ${x + d} ${all[b].y} ${x} ${all[b].y}`, color);
    };
    [[0, 9], [3, 15], [6, 12], [0, 3], [12, 15], [3, 9]].forEach(([a, b]) => arc(a, b, 1, "var(--lane)"));
    [[1, 10], [4, 16], [7, 13], [1, 7], [10, 16], [4, 10]].forEach(([a, b]) => arc(a, b, -1, a === 7 ? "var(--warn)" : "var(--lane)"));
    el("path", { d: `M${x0} ${y}h${cw}`, stroke: "var(--l-profile)", "stroke-width": 1.5 }, chrome);
    txt(chrome, "t-agent", x0 + 8, y + rh * 0.95, W.everyProject).style.fontSize = `${size + 1.5}px`;
    ["tienda/.claude/rules/web.md", "api-pagos/GEMINI.md", "panel/.claude/agents/reviewer.md"].forEach((f, i) => file(x0 + 18, y + rh * (2 + i), f, size));
  }
  links.forEach((l) => { l.len = l.p.getTotalLength(); });

  /* ---- the order: one pack, three agents ---- */
  const after = el("g", {}, svg);
  const k = wide ? clamp(vh / 460, 0.78, 1.35) : clamp(vh / 430, 0.8, 1.1);
  const s = (wide ? 0.8 : 0.42) * k;
  const bh = wide ? 144 * k : 80 * k, gapBox = wide ? 0 : 8;
  const stackH = (150 + 90) * CY * s + 3 * 14 * s + 2 * 24 * s;
  const busH = wide ? 56 * k : 18;
  const total = 24 + stackH + busH + (wide ? bh + 44 : 3 * bh + 2 * gapBox);
  const t0 = Math.max(0, (vh - total) / 2);
  const pcx = wide ? vw / 2 : vw * 0.34;
  const stackTop = t0 + 26;
  const baseY = stackTop + 2 * 14 * s + 2 * 24 * s + 14 * s;
  const iso = (x, y, zz) => [pcx + (x - y - 30) * CX * s, baseY + (x + y) * CY * s - zz * s];
  const labelText = wide ? ["base/", W.variants, "profiles/  web"] : ["base/", "variants/", "profiles/"];
  const plates = layers(T.variantB).map((L, i) => {
    const g = el("g", {}, after), zz = i * 38, top = zz + 14;
    const face = (points, pct) => { el("path", { class: "face", d: outline(points) }, g).style.cssText = `fill:${wash(L.color, pct)};stroke:${L.color}`; };
    face([iso(0, 90, top), iso(150, 90, top), iso(150, 90, zz), iso(0, 90, zz)], 36);
    face([iso(150, 0, top), iso(150, 90, top), iso(150, 90, zz), iso(150, 0, zz)], 56);
    face([iso(0, 0, top), iso(150, 0, top), iso(150, 90, top), iso(0, 90, top)], 14);
    const a = iso(150, 20, zz + 7), lx = iso(150, 0, 0)[0] + (wide ? 44 : 18);
    const ly = stackTop + (2 - i) * (wide ? 30 : 22) * Math.min(1, k) + (wide ? 34 : 20) * k;
    el("path", { class: "cl", d: `M${a[0]} ${a[1]}L${lx - 6} ${ly - 4}H${lx - 2}` }, g);
    const lt = txt(g, "t-item", lx + 2, ly, labelText[i]);
    lt.style.fill = L.ink;
    lt.style.fontSize = wide ? `${13.5 * Math.min(1.1, k)}px` : "11px";
    return g;
  });
  const title = txt(after, "t-head", pcx - 30 * CX * s, t0 + 14, T.pack, { "text-anchor": "middle" });
  title.style.fontSize = `${19 * Math.min(1.1, k)}px`;
  const bus = [], boxes = [];
  const y0 = baseY + (150 + 90) * CY * s + 4, start = pcx + (150 - 90 - 30) * CX * s;
  const boxTop = y0 + busH;
  AGENTS.forEach((a, i) => {
    const bw = wide ? Math.min(318, (vw - 40) / 3) : Math.min(vw - 26, 340);
    const bx = wide ? (vw / 2 + (i - 1) * Math.min(vw / 3, bw + 80)) - bw / 2 : Math.max(24, (vw - bw) / 2 + 8);
    const by = wide ? boxTop : boxTop + i * (bh + gapBox);
    const d = wide ? `M${start} ${y0}V${y0 + busH * 0.5}H${bx + bw / 2}V${by}` : `M${start} ${y0}V${y0 + busH * 0.45}H10V${by + bh / 2}H${bx}`;
    const p = el("path", { d, class: "cl pb-link", pathLength: 1, "stroke-dasharray": 1 }, after);
    p.style.stroke = "var(--ink-2)";
    bus.push(p);
    const g = el("g", { class: "pb-agent" }, after);
    el("rect", { x: bx, y: by, width: bw, height: bh, fill: "var(--sheet)", stroke: "var(--ink)", "stroke-width": 0.8 }, g);
    const rh = wide ? bh / 6.1 : bh / 6.3;
    const size = wide ? clamp(rh * 0.56, 12, 13.5) : Math.min(10.5, rh * 0.9);
    txt(g, "t-agent", bx + 10, by + rh * 1.15, a.name).style.fontSize = `${wide ? 18 : size + 2}px`;
    const two = a.iso.length > 1 && (bw < 292 || !wide);
    (two ? a.iso : [a.iso.join("")]).forEach((path, j) => { txt(g, "t-path", bx + 10, by + rh * (2.1 + j * 0.72), path).style.fontSize = `${wide ? 10.5 : size - 1}px`; });
    el("path", { d: `M${bx} ${by + rh * 3.05}h${bw}`, stroke: "var(--rule-2)" }, g);
    const lines = a.files.map((f, j) => {
      const t = txt(g, "t-item", bx + 10, by + rh * (4 + j * 0.88), f);
      t.style.fontSize = `${size}px`;
      return t;
    });
    boxes.push({ g, lines });
  });
  const notes = el("g", {}, after);
  if (wide) {
    const ny = boxTop + bh + 30;
    el("path", { class: "cl", d: `M20 ${ny - 16}v8H${vw - 20}v-8` }, notes);
    txt(notes, "t-path", vw / 2, ny + 8, W.commands, { "text-anchor": "middle" }).style.fontSize = "11.5px";
  }

  const target = [pcx, baseY];
  return (u) => {
    links.forEach((l, i) => {
      const t = (i % 11) / 11;
      const vis = seg(u, -0.07 + t * 0.1, 0.07 + t * 0.1) * (1 - seg(u, 0.3 + t * 0.06, 0.4 + t * 0.06));
      if (l.dash) {
        l.p.style.strokeDasharray = "4 3";
        l.p.style.opacity = vis * 0.75;
      } else {
        l.p.style.strokeDasharray = `${l.len} ${l.len}`;
        l.p.style.strokeDashoffset = l.len * (1 - vis);
        l.p.style.opacity = vis > 0.002 ? 1 : 0;
      }
    });
    marks.forEach((m, i) => {
      const a = seg(u, 0.02 + i * 0.006, 0.08 + i * 0.006), b = seg(u, 0.29, 0.37);
      m.style.opacity = a * (1 - b);
      blur(m, b, 4);
    });
    const out = seg(u, 0.36, 0.48);
    [chrome, cardG].forEach((g) => { g.style.opacity = 1 - out; blur(g, out, 5); });
    files.forEach((f, i) => {
      // wide, the names leave one after another; narrow, they shrink toward the pack as one body, so no name ever crosses another
      const d = wide ? (i % 9) / 9 * 0.07 : 0;
      const t = seg(u, 0.37 + d, (wide ? 0.5 : 0.48) + d), a = seg(u, -0.12 + i * 0.0012, -0.05 + i * 0.0012);
      const sc = 1 - (wide ? 0.5 : 0.85) * t;
      const x = wide ? lerp(f.cx, target[0], t) : target[0] + (f.cx - target[0]) * sc;
      const y = wide ? lerp(f.cy, target[1], t) : target[1] + (f.cy - target[1]) * sc;
      f.g.setAttribute("transform", `translate(${x} ${y}) scale(${sc}) translate(${-f.cx} ${-f.cy})`);
      f.g.style.opacity = a * (1 - (wide ? seg(t, 0.2, 0.8) : seg(t, 0.1, 0.7)));
      blur(f.g, t, 3.5);
    });
    plates.forEach((g, i) => {
      const t = seg(u, 0.43 + i * 0.03, 0.51 + i * 0.03);
      g.style.opacity = t;
      g.setAttribute("transform", `translate(0 ${(1 - t) * -26})`);
    });
    title.style.opacity = seg(u, 0.46, 0.54);
    bus.forEach((p, i) => {
      const t = seg(u, 0.65 + i * 0.025, 0.76 + i * 0.025);
      p.setAttribute("stroke-dashoffset", 1 - t);
      p.style.opacity = t > 0.002 ? 1 : 0;
    });
    boxes.forEach((b, i) => {
      const t = seg(u, 0.71 + i * 0.03, 0.8 + i * 0.03);
      b.g.style.opacity = t;
      blur(b.g, 1 - t, 4);
      b.lines.forEach((r, j) => { r.style.opacity = seg(u, 0.77 + i * 0.02 + j * 0.025, 0.82 + i * 0.02 + j * 0.025); });
    });
    notes.style.opacity = seg(u, 0.86, 0.94);
    after.style.visibility = u > 0.41 ? "visible" : "hidden";
  };
}

/* scroll to progress: each key state is held for a stretch, and the change from one to the other is played over the stretch between */
const HOLDS = [0, 0.08, 0.9, 1];
const AT = [KEYS[0], KEYS[0], KEYS[1], KEYS[1]];
const map = (p) => {
  const i = Math.max(1, HOLDS.findIndex((h) => p <= h));
  return lerp(AT[i - 1], AT[i], clamp((p - HOLDS[i - 1]) / (HOLDS[i] - HOLDS[i - 1]), 0, 1));
};

export function initProblem() {
  const sec = $("#problem");
  if (!sec) return;
  const h2 = $$(".pb-head h2 > span", sec), count = $$(".pb-count > span", sec), caption = $(".pb-cap", sec);
  let paint, pin;
  /* one heading leaves before the other arrives, so two never overlap */
  const head = (u) => {
    const out = 1 - seg(u, 0.38, 0.44), inn = seg(u, 0.44, 0.5);
    [[h2[0], out], [h2[1], inn], [count[0], out], [count[1], inn], [caption, seg(u, 0.86, 0.95)]].forEach(([n, o]) => {
      n.style.opacity = o;
      n.style.filter = o > 0 && o < 1 ? `blur(${(1 - o) * 6}px)` : "none";
    });
  };
  const frame = (u) => { paint(u); head(u); };
  onLayout(() => {
    const last = pin?.value() ?? -0.12;
    pin?.kill();
    pin = undefined;
    delete sec.dataset.state;
    [...h2, ...count, caption].forEach((n) => { n.style.opacity = ""; n.style.filter = ""; });
    paint = problemDrawing($("#problem-svg"));
    if (PINNED.matches) pin = pinned(sec, { keys: KEYS, map, paint: frame, initial: last });
    else {
      paint(0.26);
      problemDrawing($("#problem-svg-still"))(1.04);
    }
  });
}
