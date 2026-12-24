/* ---- sheet 1: the hero ------------------------------------------------------------------------------------------------
 * The headline's last word takes turns (project, machine, agent) and the drawing beside it shows each: the profile's plate, the variant's, and all
 * three with a leader to the file each agent gets. Reduced motion, or no script, is the first word beside the whole drawing.
 * ---------------------------------------------------------------------------------------------------------------- */
import { $, $$, gsap, ScrollTrigger, reduce, T } from "./util.js";
import { isFlat } from "./boot.js";
import { el, set, line, zoom, drawIn } from "./draw.js";
import { W, D, T as THICK, CX, CY, layers, isometric, makePlates, drawPlate } from "./plates.js";

/* per word: the plates it lights (bottom up), and whether the agents' files show */
const FOCUS = [{ lit: [2] }, { lit: [1] }, { lit: [0, 1, 2], agents: true }];
const AGENTS = [["CLAUDE.md", "Claude Code"], ["GEMINI.md", "Antigravity CLI"], ["AGENTS.md", "OpenCode"]];

function heroDrawing(svg) {
  svg.textContent = "";
  const z = zoom();
  const vw = svg.clientWidth / z, vh = svg.clientHeight / z, small = vw < 460;
  set(svg, { viewBox: `0 0 ${vw} ${vh}` });
  const labelW = small ? 92 : 124, dimW = small ? 16 : 30, outH = small ? 52 : 62, gap = 112;
  const hUnits = (W + D) * CY + 3 * THICK + 2 * gap + 34;
  const s = Math.min((vw - labelW - dimW) / ((W + D) * CX), (vh - outH - 14) / hUnits, 1.3);
  const ox = dimW + D * CX * s + Math.max(0, (vw - labelW - dimW - (W + D) * CX * s) / 2);
  const oy = outH + (vh - outH - hUnits * s) / 2 + (2 * (THICK + gap) + THICK + 14) * s;
  const iso = isometric(s, ox, oy);

  const specs = layers(T.variantB);
  const back = el("g", {}, svg), plateG = el("g", {}, svg), over = el("g", {}, svg);
  const plates = makePlates(plateG, specs);
  const axes = [0, 1, 2, 3].map(() => el("path", { class: "axis" }, back));
  const ground = [0, 1, 2].map(() => el("path", { class: "cons", pathLength: 1 }, back));
  const labels = specs.map((spec, i) => {
    const g = el("g", { class: "dr-fade" }, over);
    const lead = el("path", { class: "cl", pathLength: 1 }, g);
    const dot = el("circle", { r: 2.5 }, g); dot.style.fill = spec.ink;
    const name = el("text", { class: "t-file" }, g, small ? `${spec.face.split("/")[0]}/` : spec.face); name.style.fill = spec.ink;
    const when = el("text", { class: "t-note" }, g, T.draw.when[i]);
    if (small) name.style.fontSize = when.style.fontSize = "11px";
    return { g, lead, dot, name, when };
  });
  const dim = el("g", { class: "dr-fade" }, over);
  const dimLine = el("path", { class: "cl", pathLength: 1 }, dim);
  const dimArrow = el("path", {}, dim); dimArrow.style.fill = "var(--edge)";
  const dimText = el("text", { class: "t-small", "text-anchor": "middle" }, dim, T.draw.order);
  const outG = el("g", { class: "dr-fade" }, over);
  outG.style.opacity = 0;
  const bw = small ? 74 : 94;
  const outs = AGENTS.map(([file, agent]) => {
    const lead = el("path", { class: "cl dr-lead", pathLength: 1 }, outG);
    const box = el("rect", { width: bw, height: 26, fill: "var(--sheet)", stroke: "var(--l-base)" }, outG);
    const t = el("text", { class: "t-file", "text-anchor": "middle" }, outG, file);
    const a = el("text", { class: "t-small", "text-anchor": "middle" }, outG, agent);
    if (small) { t.style.fontSize = "11px"; a.style.fontSize = "9px"; }
    return { lead, box, t, a };
  });

  const render = (spread = 0) => {
    const g = gap + spread, height = (i) => i * (THICK + g);
    plates.forEach((p, i) => drawPlate(p, iso, s, height(i)));
    [[0, D], [W, D], [W, 0], [0, 0]].forEach(([x, y], k) => set(axes[k], { d: line(iso(x, y, -30), iso(x, y, height(2) + THICK + 26)) }));
    [[[-40, D], [W + 40, D]], [[W, -40], [W, D + 40]], [[-40, 0], [W + 40, 0]]].forEach(([a, b], k) => set(ground[k], { d: line(iso(...a, 0), iso(...b, 0)) }));
    labels.forEach((l, i) => {
      const a = iso(W, 30, height(i) + THICK / 2), lx = vw - labelW + 10, ly = a[1] + (small ? 2 : 4);
      set(l.lead, { d: `M${a[0]} ${a[1]}L${lx - 6} ${ly}H${vw}` });
      set(l.dot, { cx: a[0], cy: a[1] });
      set(l.name, { x: lx, y: ly - 7 });
      set(l.when, { x: lx, y: ly + 16 });
    });
    const x = Math.max(9, iso(0, D, 0)[0] - (small ? 8 : 20));
    const y1 = iso(0, D, 0)[1], y2 = iso(0, D, height(2) + THICK)[1];
    set(dimLine, { d: `M${x + 7} ${y1}H${x - 7}M${x} ${y1}V${y2}M${x + 7} ${y2}H${x - 7}` });
    set(dimArrow, { d: `M${x} ${y2}l-3.5 10h7z` });
    set(dimText, { transform: `translate(${x - 6} ${(y1 + y2) / 2}) rotate(-90)` });
    const top = iso(W / 2, D / 2, height(2) + THICK);
    outs.forEach((o, i) => {
      const bx = vw / 2 + (i - 1) * (bw + (small ? 14 : 40));
      set(o.a, { x: bx, y: 11 });
      set(o.box, { x: bx - bw / 2, y: 18 });
      set(o.t, { x: bx, y: 35 });
      set(o.lead, { d: `M${top[0]} ${top[1]}L${bx} ${outH + 2}V44` });
    });
  };
  render();

  return {
    render,
    /* `word` is the headline's, or -1 for the whole drawing */
    focus(word) {
      const f = FOCUS[word];
      plates.forEach((p, i) => {
        const lit = !f || f.lit.includes(i);
        p.g.style.opacity = lit ? 1 : "var(--dr-dim)";
        labels[i].g.style.opacity = lit ? 1 : "var(--dr-dim)";
      });
      outG.style.opacity = f?.agents ? 1 : 0;
      outG.classList.toggle("is-drawn", !!f?.agents);
    },
    intro: () => drawIn(gsap, [...ground, dimLine, ...labels.map((l) => l.lead)], { stagger: 0.14, delay: 0.25 }),
  };
}

/* every word is shown twice, then the headline rests on the first */
const ROUNDS = 2;

export function initHero() {
  const svg = $("#hero-svg");
  if (!svg) return;
  const hero = $("#top"), column = $(".s-hero-l", hero), headline = $(".dr-h1", hero);
  const cycle = $(".dr-cycle"), words = $$(".dr-word", cycle), captions = $$(".dr-cap em", hero);
  let word = 0, shown = -1; // `shown` is -1 (nothing dimmed) until the first turn
  let drawing = heroDrawing(svg);
  let letters, turn, wait, spread, turns = 0;
  let away = false, hovered = false, focused = false;

  const caption = (i) => captions.forEach((c, k) => c.classList.toggle("on", k === i));
  const light = (i) => { shown = i; drawing.focus(i); };
  // the full stop follows the last letter of the word shown: the cycle is exactly as wide as that word
  const width = (i) => words[i].getBoundingClientRect().width;
  const settle = () => { if (letters && !isFlat()) gsap.set(cycle, { width: width(word) }); };

  /* The next step, held while the hero is off screen, or the pointer is on the headline, or the focus in its column (WCAG 2.2.2). */
  const held = () => away || hovered || focused;
  const hold = () => wait?.paused(held());
  const after = (seconds, step) => { wait = gsap.delayedCall(seconds, step).paused(held()); };

  const next = () => {
    const from = word;
    word = (word + 1) % words.length;
    turns += 1;
    turn = gsap.timeline()
      .to(letters[from], { opacity: 0, filter: "blur(16px)", y: -24, duration: 0.9, stagger: 0.045, ease: "power2.in" }, 0)
      .fromTo(letters[word], { opacity: 0, filter: "blur(16px)", y: 28 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 1.3, stagger: 0.055, ease: "power3.out" }, 0.6)
      .to(cycle, { width: width(word), duration: 1.3, ease: "power3.inOut" }, 0.5)
      .add(() => { caption(word); light(word); }, 0.6);
    if (turns < ROUNDS * words.length) after(4.6, next);
  };

  const play = () => {
    if (!letters) {
      letters = words.map((w) => {
        const text = [...w.textContent];
        w.textContent = "";
        return text.map((ch) => { const i = document.createElement("i"); i.textContent = ch; w.appendChild(i); return i; });
      });
      cycle.classList.add("is-ready");
      letters.forEach((l, i) => gsap.set(l, { opacity: i ? 0 : 1 }));
      settle();
      drawing.intro();
    }
    // the plates come apart a little as the hero leaves
    spread = ScrollTrigger.create({ trigger: hero, start: "top top", end: "bottom top", scrub: true, onUpdate: (self) => drawing.render(self.progress * 56) });
    if (turns >= ROUNDS * words.length) light(0);
    else after(1.6, () => { light(word); after(4, next); });
  };

  /* reduced motion: the first word beside the whole drawing */
  const rest = () => {
    wait?.kill(); turn?.kill(); spread?.kill();
    word = 0; shown = -1;
    if (letters) letters.forEach((l, i) => gsap.set(l, { opacity: i ? 0 : 1, y: 0, filter: "none" }));
    caption(0);
    drawing = heroDrawing(svg);
    settle();
  };

  new IntersectionObserver(([entry]) => { away = !entry.isIntersecting; hold(); }).observe(hero);
  headline.addEventListener("pointerenter", () => { hovered = true; hold(); });
  headline.addEventListener("pointerleave", () => { hovered = false; hold(); });
  column.addEventListener("focusin", (e) => { focused = e.target.matches(":focus-visible"); hold(); });
  column.addEventListener("focusout", () => { focused = false; hold(); });

  if (!reduce.matches) play();
  reduce.addEventListener("change", () => {
    if (isFlat()) return;
    if (reduce.matches) rest(); else play();
  });

  document.fonts?.ready.then(settle);
  let w0 = innerWidth, h0 = innerHeight, timer;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // the flat page hides the words and the drawing: measuring them there would give nothing
      if (isFlat()) return;
      // a phone's toolbar coming and going changes the height a little: that is not a new screen
      if (innerWidth === w0 && Math.abs(innerHeight - h0) < 90) return;
      w0 = innerWidth; h0 = innerHeight;
      turn?.progress(1); // a turn under way ends first, so it cannot put the old width back
      drawing = heroDrawing(svg);
      drawing.focus(shown);
      settle();
    }, 180);
  });
}
