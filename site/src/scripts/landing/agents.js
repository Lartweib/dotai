/* ---- sheet 4: one file, three agents -------------------------------------------------------------------------------------
 * The markup is the finished drawing. Where it can play, each end starts as the pack's `overview.md` and turns, letter by letter, into the file its
 * agent expects: the letters two names share travel to their new place, the rest dissolve. The routed lines are drawn as the sheet comes in.
 * Wide and tall, the sheet pins and each agent takes its turn; elsewhere each turns as it reaches the middle of the screen. Reduced motion: as written.
 * ---------------------------------------------------------------------------------------------------------------- */
import { $, $$, gsap, ScrollTrigger, reduce } from "./util.js";
import { el } from "./draw.js";

const SOURCE = "overview.md";
export const STICKY = matchMedia("(min-width: 901px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)");

const chars = (node, text) => {
  node.textContent = "";
  return [...text].map((ch) => { const s = document.createElement("span"); s.className = "c"; s.textContent = ch; node.appendChild(s); return s; });
};
function morph(node, text) {
  const a = node.dataset.t ?? node.textContent;
  if (a === text) return;
  $$("span", node).forEach((c) => gsap.killTweensOf(c));
  const old = chars(node, a).map((s) => ({ ch: s.textContent, x: s.offsetLeft, y: s.offsetTop }));
  node.dataset.t = text;
  const now = chars(node, text);
  if (reduce.matches) return;
  /* the longest run of letters the two names share, in order */
  const n = a.length, m = text.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === text[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const kept = new Map(), used = new Set();
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === text[j]) { kept.set(j, i); used.add(i); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  old.forEach((o, i) => {
    if (used.has(i)) return;
    const g = document.createElement("span");
    g.textContent = o.ch;
    g.style.cssText = `position:absolute;left:${o.x}px;top:${o.y}px;white-space:pre`;
    node.appendChild(g);
    gsap.to(g, { opacity: 0, filter: "blur(10px)", y: -18, duration: 0.7, delay: i * 0.015, onComplete: () => g.remove() });
  });
  now.forEach((s, j) => {
    if (kept.has(j)) gsap.fromTo(s, { x: old[kept.get(j)].x - s.offsetLeft }, { x: 0, duration: 1.2, ease: "power3.inOut" });
    else gsap.fromTo(s, { opacity: 0, filter: "blur(10px)", y: 20 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 1, delay: 0.4 + j * 0.025, ease: "power3.out" });
  });
}

export function initAgents() {
  const sec = $("#agents");
  if (!sec) return;
  const box = $(".ag-box", sec), svg = $(".ag-routes", sec), pack = $(".ag-pack", sec), ends = $$(".ag-end", sec), names = $$(".ag-morph", sec);
  const done = (i, on) => {
    if (ends[i].classList.contains("done") === on) return;
    ends[i].classList.toggle("done", on);
    morph(names[i], on ? names[i].dataset.to : SOURCE);
  };

  /* the lines from the pack to each agent: down and across on a wide screen, down a margin on a narrow one */
  let routes = [], drawn = 1;
  const setRoutes = (k) => { drawn = k; routes.forEach((p) => { p.setAttribute("stroke-dashoffset", 1 - k); p.style.opacity = k > 0.002 ? 1 : 0; }); };
  const drawRoutes = () => {
    const b = box.getBoundingClientRect(), pf = pack.getBoundingClientRect(), stacked = innerWidth <= 900;
    svg.textContent = "";
    routes = ends.map((end) => {
      const h = $("h3", end).getBoundingClientRect(), m = $(".ag-morph", end).getBoundingClientRect();
      const x0 = pf.left + pf.width / 2 - b.left, x1 = h.left + h.width / 2 - b.left, y0 = pf.bottom - b.top, y1 = h.top - b.top;
      const d = stacked
        ? `M${pf.left - b.left} ${pf.top + pf.height / 2 - b.top}H8V${m.top + m.height / 2 - b.top}H${end.getBoundingClientRect().left - b.left - 6}`
        : `M${x0} ${y0}V${y0 + (y1 - y0) / 2}H${x1}V${y1}`;
      const p = el("path", { d, class: "cl", pathLength: 1, "stroke-dasharray": 1 }, svg);
      if (!stacked) el("circle", { cx: x1, cy: y1, r: 3, fill: "var(--edge)" }, svg);
      return p;
    });
    setRoutes(drawn);
  };

  let triggers = [];
  const play = () => {
    // a media query can change after the page gave up its drawings: it stays flat
    if (document.documentElement.classList.contains("flat")) return;
    triggers.forEach((t) => t.kill());
    triggers = [];
    if (reduce.matches) { ends.forEach((_, i) => done(i, true)); drawn = 1; drawRoutes(); return; }
    ends.forEach((_, i) => done(i, false));
    drawn = 0;
    drawRoutes();
    const r = { k: 0 };
    triggers.push(ScrollTrigger.create({
      trigger: sec, start: "top 60%", once: true,
      onEnter: () => gsap.to(r, { k: 1, duration: 1.8, ease: "power2.inOut", onUpdate: () => setRoutes(r.k) }),
    }));
    if (STICKY.matches) {
      triggers.push(ScrollTrigger.create({
        trigger: sec, start: "top top", end: "bottom bottom",
        onUpdate: (s) => ends.forEach((_, i) => done(i, s.progress > 0.12 + i * 0.24)),
      }));
    } else {
      ends.forEach((end, i) => triggers.push(ScrollTrigger.create({ trigger: end, start: "top 68%", onEnter: () => done(i, true), onLeaveBack: () => done(i, false) })));
    }
  };

  play();
  STICKY.addEventListener("change", play);
  reduce.addEventListener("change", play);
  let w0 = innerWidth, h0 = innerHeight, timer;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (document.documentElement.classList.contains("flat") || (innerWidth === w0 && Math.abs(innerHeight - h0) < 90)) return;
      w0 = innerWidth; h0 = innerHeight;
      drawRoutes();
    }, 180);
  });
  document.fonts?.ready.then(() => { if (!document.documentElement.classList.contains("flat")) drawRoutes(); });
}
