import { $, $$, gsap, NARROW, reduce, T, K, clamp } from "./util.js";

/* ---- 0 · Hero: dotai branching out. pack > your machine (base + variant) > projects (+ profiles) > sessions ----------
 * Flat and crisp: it is laid out at design size, every card is as big as its content needs, and the whole drawing is
 * scaled by the page factor (K) on wide screens.
 * ---------------------------------------------------------------------------------------------------------------- */
/* The drawing's own scale: it grows 1.5 times as fast as the scene scale, so on a big screen it fills the room around it. The page reserves its height
   with the same figure (`.g-wrap` in landing.css: 413 units tall at design size). */
const hk = () => 1 + (K() - 1) * 1.5;
export function initHeroGraph() {
  const hs = $("#hs"); if (!hs) return;
  const G = T.graph;
  const wrap = $("#g-wrap"), plane = $("#g-plane"), svg = $(".g-svg", plane);
  const NS = "http://www.w3.org/2000/svg";
  const VAR = T.variantB; // a variant of the example pack
  const PROJ = [{ n: "demo-app", p: ["web"] }, { n: "api", p: ["api"] }, { n: "docs", p: ["docs", "web"] }];
  const PACK = T.pack;
  const AGENTS = ["Claude Code", "Antigravity CLI", "OpenCode"];
  const chip = (t, h) => `<span class="lm" data-h="${h}">${t}</span>`;
  const mk = (cls, html, attrs) => { const e = document.createElement("div"); e.className = "gn " + cls; e.innerHTML = html; Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); plane.appendChild(e); return e; };
  const col = (t) => { const e = document.createElement("span"); e.className = "g-col"; e.textContent = t; plane.appendChild(e); return e; };
  const cols = G.cols.map(col);
  const pack = mk("gn-pack", `<span class="gn-k">${G.pack}</span><b class="gn-t">${PACK}</b><span class="gn-m">${chip(G.base, 2)}${chip(G.variants, 0)}${chip(G.profiles, 3)}</span>`);
  const mach = mk("gn-mach", `<span class="gn-k">${G.machine}</span><b class="gn-t">${G.machineT}</b><span class="gn-m">${chip(G.base, 2)}${chip(VAR, 0)}</span>`);
  const projs = PROJ.map((p) => mk("gn-proj", `<span class="gn-k">${G.project}</span><b class="gn-t">${p.n}</b><span class="gn-m">${p.p.map((x) => chip(x, 3)).join("")}</span>`));
  const leaves = PROJ.map((p) => AGENTS.map((a) => mk("gn-leaf", `<b class="gn-a">${a}</b><span class="gn-m">${chip(G.base, 2)}${chip(VAR, 0)}${p.p.map((x) => chip(x, 3)).join("")}</span>`)));
  // The drawing is one picture (role img on the page): its cards are not controls, so none of them takes focus.
  // The lines carry the layer colours along the way the configuration flows: the base leaves the pack, the variant joins at the machine, the profile at the
  // project. Each line is one stroke; its colour is a gradient laid over the whole drawing (in the drawing's own units), so it is the same wherever two lines meet.
  const STOPS = [[0, "--l-base"], [0.2, "--l-base"], [0.42, "--l-variant"], [0.58, "--l-variant"], [0.8, "--l-profile"], [1, "--l-profile"]];
  const defs = document.createElementNS(NS, "defs");
  const grad = (id, dim) => {
    const g = document.createElementNS(NS, "linearGradient"); g.setAttribute("id", id); g.setAttribute("gradientUnits", "userSpaceOnUse");
    STOPS.forEach(([o, v]) => { const s = document.createElementNS(NS, "stop"); s.setAttribute("offset", o); s.style.stopColor = dim ? `color-mix(in oklab, var(${v}) 24%, var(--ground))` : `var(${v})`; g.appendChild(s); });
    defs.appendChild(g); return g;
  };
  const grads = [grad("g-grad", false), grad("g-grad-dim", true)];
  svg.appendChild(defs);
  const edge = (cls) => { const e = document.createElementNS(NS, "path"); e.setAttribute("class", "g-edge " + cls); e.setAttribute("pathLength", "1"); e.setAttribute("fill", "none"); svg.appendChild(e); return e; };
  const e0 = edge("g-b"), e1 = projs.map(() => edge("g-b")), lb = leaves.map((r) => r.map(() => edge("g-b")));
  const flatLeaves = leaves.flat();
  const all = { nodes: [pack, mach, ...projs, ...flatLeaves], edges: [e0, ...e1, ...lb.flat()] };

  const R = (e) => e._r;
  // A card has a width and a left; its height is whatever its content needs.
  const put = (e, x, y, w) => { e.style.left = x + "px"; e.style.top = y + "px"; e.style.width = w + "px"; e._r = { x, y, w, h: e.offsetHeight }; };
  const natural = (n) => { n.style.width = "max-content"; return n.offsetWidth; };
  let M = false;
  const layout = () => {
    M = NARROW();
    hs.classList.toggle("is-cols", !M); // the column heads name the cards, so the cards do not repeat them
    const k = hk(); // the drawing grows faster than the page, so it fills the extra room
    const W = Math.round(wrap.clientWidth / k);
    plane.style.width = W + "px"; plane.style.transform = `scale(${k})`;
    all.nodes.forEach((n) => { n.style.minHeight = ""; });
    let H;
    if (!M) {
      // Widths come from the content, within a range; the session column takes what is left, so its chips stay on one line when they can.
      const gMin = 40;
      let wp = clamp(natural(pack), 170, 240), wm = clamp(natural(mach), 170, 240), wj = clamp(Math.max(...projs.map(natural)), 170, 240);
      const wlN = Math.max(...flatLeaves.map(natural));
      let wl = wlN;
      if (wp + wm + wj + wl + 3 * gMin > W) {
        wl = Math.max(250, W - 3 * gMin - (wp + wm + wj));
        if (wp + wm + wj + wl + 3 * gMin > W) { const s = (W - 3 * gMin - wl) / (wp + wm + wj); wp *= s; wm *= s; wj *= s; }
      }
      const g = (W - wp - wm - wj - wl) / 3, xs = [0, wp + g, wp + wm + 2 * g, wp + wm + wj + 3 * g], top = 26;
      flatLeaves.forEach((l) => { l.style.width = wl + "px"; });
      const hl = Math.max(...flatLeaves.map((l) => l.offsetHeight)), gap = 8, grp = 18, pitch = hl + gap;
      const lyOf = (j, kk) => top + j * (3 * pitch - gap + grp) + kk * pitch;
      leaves.forEach((r, j) => r.forEach((l, kk) => { l.style.minHeight = hl + "px"; put(l, xs[3], lyOf(j, kk), wl); }));
      const mids = [];
      projs.forEach((p, j) => { p.style.width = wj + "px"; const mid = lyOf(j, 1) + hl / 2; mids.push(mid); put(p, xs[2], mid - p.offsetHeight / 2, wj); });
      const my = (mids[0] + mids[2]) / 2;
      [[mach, xs[1], wm], [pack, xs[0], wp]].forEach(([n, x, w]) => { n.style.width = w + "px"; put(n, x, my - n.offsetHeight / 2, w); });
      cols.forEach((c, i) => { c.style.cssText = `left:${xs[i]}px;top:0`; });
      H = lyOf(2, 2) + hl + 6;
    } else {
      const g = 8, wj = (W - 2 * g) / 3;
      cols.forEach((c) => { c.style.cssText = "display:none"; });
      const wp = Math.min(176, W);
      put(pack, W / 2 - wp / 2, 0, wp);
      const yM = R(pack).h + 22; put(mach, W / 2 - wp / 2, yM, wp);
      const yP = yM + R(mach).h + 34;
      projs.forEach((p, j) => put(p, j * (wj + g), yP, wj));
      const hp = Math.max(...projs.map((p) => R(p).h));
      let yL = yP + hp + 22; leaves.flat().forEach((l) => { l.style.width = wj + "px"; });
      const hl = Math.max(...flatLeaves.map((l) => l.offsetHeight));
      leaves.forEach((r, j) => r.forEach((l, kk) => { l.style.minHeight = hl + "px"; put(l, j * (wj + g), yL + kk * (hl + 8), wj); }));
      H = yL + 3 * hl + 16 + 6;
    }
    plane.style.height = H + "px"; wrap.style.height = Math.round(H * k) + "px";
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
    // the colour runs from the pack's edge to the first session, along the drawing's main direction
    const first = R(leaves[0][0]), last = R(pack);
    grads.forEach((g) => {
      const a = M ? [0, last.y + last.h, 0, first.y] : [last.x + last.w, 0, first.x, 0];
      ["x1", "y1", "x2", "y2"].forEach((n, i) => g.setAttribute(n, a[i]));
    });
    // A line starts and ends on the card's own edge, half a pixel into its 1px ring, and never under the card. A card that is dimmed
    // is see-through, so a line that ran under it showed as a stub of another color inside its border.
    const E = 0.5;
    const d = (a, b) => {
      const A = R(a), B = R(b);
      if (!M) { const x1 = A.x + A.w + E, y1 = A.y + A.h / 2, x2 = B.x - E, y2 = B.y + B.h / 2, dx = (x2 - x1) * 0.5; return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`; }
      const x1 = A.x + A.w / 2, y1 = A.y + A.h + E, x2 = B.x + B.w / 2, y2 = B.y - E, dy = (y2 - y1) * 0.5;
      return `M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}`;
    };
    e0.setAttribute("d", d(pack, mach));
    projs.forEach((p, j) => {
      e1[j].setAttribute("d", d(mach, p));
      leaves[j].forEach((l, kk) => lb[j][kk].setAttribute("d", d(p, l)));
    });
  };
  layout();

  // hover or focus on a session lights its whole path and sends a pulse along it
  let chain = null, hot = false;
  const chainOf = (j, kk) => ({ nodes: [pack, mach, projs[j], leaves[j][kk]], edges: [e0, e1[j], lb[j][kk]], steps: [[e0], [e1[j]], [lb[j][kk]]] });
  // The pulse is a short comet. It travels only the middle of a line (its tail stays clear of both joins) and its brightness is tied to
  // where it is, not to the clock: it is dark while it is near either card, so no bright stub is ever drawn at a join.
  const COMET = 0.12, FROM = 0.17, TO = 0.9;
  const soft = (x) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
  const pulse = (c) => {
    c.steps.forEach((es, i) => es.forEach((e) => {
      const p = document.createElementNS(NS, "path"); p.setAttribute("d", e.getAttribute("d")); p.setAttribute("pathLength", "1"); p.setAttribute("class", "g-pulse"); p.setAttribute("stroke-dasharray", `${COMET} 3`);
      p.style.opacity = "0";
      const o = { p: 0 };
      gsap.to(o, {
        p: 1, duration: 0.8, delay: i * 0.5, ease: "sine.inOut",
        onStart: () => svg.appendChild(p),
        onUpdate: () => { p.setAttribute("stroke-dashoffset", (COMET - (FROM + (TO - FROM) * o.p)).toFixed(4)); p.style.opacity = (0.85 * soft(o.p / 0.25) * soft((1 - o.p) / 0.3)).toFixed(3); },
        onComplete: () => p.remove(),
      });
    }));
  };
  const light = (j, kk) => {
    unlight(); chain = chainOf(j, kk); hot = true;
    hs.classList.add("is-hot");
    [...chain.nodes, ...chain.edges].forEach((e) => e.classList.add("is-on"));
    chain.edges.forEach((e) => svg.appendChild(e)); // the lit path is painted over the lines that step back, so no pale line crosses it at a join
    if (!reduce.matches) pulse(chain);
  };
  function unlight() { if (!chain) return; hs.classList.remove("is-hot"); [...all.nodes, ...all.edges].forEach((e) => e.classList.remove("is-on")); chain = null; hot = false; }
  const arm = () => {
    leaves.forEach((r, j) => r.forEach((l, kk) => {
      l.addEventListener("pointerenter", () => light(j, kk)); l.addEventListener("pointerleave", unlight);
      l.addEventListener("focus", () => light(j, kk)); l.addEventListener("blur", unlight);
    }));
    if (reduce.matches) return;
    setInterval(() => {
      const r = hs.getBoundingClientRect();
      if (hot || document.hidden || r.bottom < 0 || r.top > innerHeight) return;
      pulse(chainOf(Math.floor(Math.random() * 3), Math.floor(Math.random() * 3)));
    }, 4600);
  };
  let w0 = innerWidth;
  const onResize = () => { if (innerWidth === w0) return; w0 = innerWidth; layout(); };
  window.addEventListener("resize", onResize);
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

  gsap.set(all.edges, { strokeDasharray: 1, strokeDashoffset: 1 });
  if (reduce.matches) { gsap.set(all.edges, { strokeDashoffset: 0 }); arm(); fontsReady.then(layout); return; }
  gsap.set(all.nodes, { opacity: 0, y: 14, scale: 0.97 }); gsap.set(cols, { opacity: 0 }); gsap.set($(".g-legend", hs), { opacity: 0 });
  const lms = (n) => $$(".lm", n);
  gsap.set([...projs.flatMap(lms), ...flatLeaves.flatMap(lms)], { opacity: 0, scale: 0.6 });
  const tl = gsap.timeline({ paused: true });
  const drop = (n, at, dur = 0.6) => tl.to(n, { y: 0, scale: 1, duration: dur, ease: "power3.out" }, at).to(n, { opacity: 1, duration: 0.3, ease: "power1.out" }, at);
  const draw = (e, at, dur = 0.5) => tl.to(e, { strokeDashoffset: 0, duration: dur, ease: "power2.inOut" }, at);
  const pop = (n, at) => tl.to(lms(n), { opacity: 1, scale: 1, duration: 0.32, ease: "back.out(2)", stagger: 0.05 }, at);
  tl.to(cols, { opacity: 1, duration: 0.5, stagger: 0.12 }, 0.1);
  drop(pack, 0.05, 0.7); // pack chips are part of its html: shown with it
  draw(e0, 0.5, 0.45); drop(mach, 0.8, 0.6);
  projs.forEach((p, j) => { draw(e1[j], 1.15 + j * 0.1, 0.5); drop(p, 1.35 + j * 0.1, 0.55); pop(p, 1.7 + j * 0.1); });
  leaves.forEach((r, j) => r.forEach((l, kk) => {
    const at = 1.9 + j * 0.2 + kk * 0.07;
    draw(lb[j][kk], at, 0.45); drop(l, at + 0.25, 0.5); pop(l, at + 0.5);
  }));
  tl.to($(".g-legend", hs), { opacity: 1, duration: 0.7, ease: "power2.out" }, 3.0);
  tl.eventCallback("onComplete", arm);
  window.__hsTl = tl;
  const start = () => {
    layout();
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(() => tl.play(0), 200); } }, { threshold: 0.3 });
    io.observe(hs);
  };
  fontsReady.then(start);
}
