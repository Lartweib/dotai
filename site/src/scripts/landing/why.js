import { $, $$, gsap, ScrollTrigger, reduce } from "./util.js";

/* ---- Why it exists: the quote, told by a scene beside it ---------------------------------------------------------------
 * Four beats, one for each idea of the quote. As a beat plays, its run of the quote (.w, data-b) lights up and the rest of the text stays a step dimmer.
 *   1  "I use these three agents"         config files of the three agents lie scattered, a little turned
 *   2  "my configuration in order"        they settle into one tidy group per agent
 *   3  "the same on every machine ..."    the groups take on the layers: base and variant are the same in all three, the profile changes with the project
 *   4  "if you use another agent ..."     a fourth, empty slot draws itself: an invitation, it names nobody
 * The markup (components/landing/Why.astro) and its stylesheet are the end state. This script starts from the mess and plays toward it once, when the scene comes
 * into view (about 6.6s). Nothing here scales, and every element ends with its transform cleared, so it rests on whole pixels. With reduced motion, or without
 * the script, the page is simply the end state: the full quote and the ordered groups.
 * ---------------------------------------------------------------------------------------------------------------- */
const PLAY_AT = "top 78%";
const BEATS = { scatter: 0, order: 1.5, layers: 3.4, slot: 4.95 };

/* a small seeded generator: the mess is the same on every load */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* Where each piece lies in the mess: a jittered grid over the panel (so it spreads), then a check against the pieces already placed (so none sits on another). */
function scatter(wk, pieces, size) {
  const rnd = seeded(11), box = wk.getBoundingClientRect();
  const q = parseFloat(getComputedStyle(wk).paddingLeft) || 16, gap = q * 0.4;
  const cols = box.width > box.height * 1.1 ? 4 : 3, rows = Math.ceil(pieces.length / cols);
  const cells = pieces.map((_, i) => i).sort(() => rnd() - 0.5);
  const placed = [];
  const info = pieces.map((el, i) => {
    const r = el.getBoundingClientRect(), w = r.width, h = r.height;
    const cx0 = r.left - box.left + w / 2, cy0 = r.top - box.top + h / 2;
    const c = cells[i], col = c % cols, row = Math.floor(c / cols);
    let best = null;
    for (let n = 0; n < 160; n++) {
      const deg = (rnd() < 0.5 ? -1 : 1) * (3 + rnd() * 11), a = (Math.abs(deg) * Math.PI) / 180;
      const hw = (w * Math.cos(a) + h * Math.sin(a)) / 2 + gap, hh = (h * Math.cos(a) + w * Math.sin(a)) / 2 + gap;
      const inCell = n < 70;
      const lo = (k, size, count) => (inCell ? (k / count) * size : 0), span = (size, count) => (inCell ? size / count : size);
      const cx = Math.min(box.width - q - hw + gap, Math.max(q + hw - gap, lo(col, box.width, cols) + rnd() * span(box.width, cols)));
      const cy = Math.min(box.height - q - hh + gap, Math.max(q + hh - gap, lo(row, box.height, rows) + rnd() * span(box.height, rows)));
      const hit = placed.reduce((s, p) => s + Math.max(0, Math.min(cx + hw, p.cx + p.hw) - Math.max(cx - hw, p.cx - p.hw)) * Math.max(0, Math.min(cy + hh, p.cy + p.hh) - Math.max(cy - hh, p.cy - p.hh)), 0);
      if (!best || hit < best.hit) best = { cx, cy, hw, hh, deg, hit };
      if (hit === 0) break;
    }
    placed.push(best);
    return { cx0, cy0, best };
  });
  // The chips of one group keep their left to right order on the way in: the leftmost spot of the mess goes to the leftmost chip, and so on. Then they
  // close in on each other in order, and a chip still on its way never has to cross one that has already landed. (`size`: the name, then the chips.)
  for (let g = 0; g < pieces.length; g += size) {
    const chips = info.slice(g + 1, g + size);
    const spots = chips.map((c) => c.best).sort((a, b) => a.cx - b.cx);
    chips.sort((a, b) => a.cx0 - b.cx0).forEach((c, k) => { c.best = spots[k]; });
  }
  return info.map(({ cx0, cy0, best }) => ({ x: best.cx - cx0, y: best.cy - cy0, rotation: best.deg }));
}

export function initWhy() {
  const wk = $(".wk"), quote = $(".why");
  if (!wk || !quote || reduce.matches) return;

  const groups = $$(".wg:not(.wg-slot)", wk), slot = $(".wg-slot", wk);
  const pieces = groups.flatMap((g) => [$(".wg-n", g), ...$$(".wc", g)]);
  const bgs = groups.map((g) => $(".wg-bg", g));
  const layer = (k) => groups.map((g) => $(`.lm[data-k="${k}"]`, g));
  const profiles = layer("profile");
  const runs = $$(".w", quote);
  const dash = $(".wk-dash", slot), mask = $(".wk-mr", slot), dot = $(".wk-dot", slot), arms = $$(".wk-plus i", slot);
  const lit = (n) => runs.forEach((r) => r.classList.toggle("is-lit", Number(r.dataset.b) === n));

  let tl, played = false;

  const reset = () => {
    if (tl) { tl.kill(); tl = undefined; }
    gsap.set([...pieces, ...bgs, ...profiles, ...layer("base"), ...layer("variant"), dot, ...arms, ...profiles.flatMap((p) => [...p.children])], { clearProps: "all" });
    mask.style.strokeDashoffset = ""; dash.style.opacity = "";
    quote.classList.remove("is-done"); runs.forEach((r) => r.classList.remove("is-lit"));
  };

  const arm = () => {
    reset();
    quote.classList.add("is-arm");
    const mess = scatter(wk, pieces, 1 + groups[0].querySelectorAll(".wc").length);
    const rise = 14;

    // the start state: the pieces lie where the mess puts them, unseen; the groups have no ground yet; the layers, the slot and its dot are not there
    pieces.forEach((el, i) => gsap.set(el, { x: mess[i].x, y: mess[i].y + rise, rotation: mess[i].rotation, opacity: 0 }));
    gsap.set(bgs, { opacity: 0 });
    gsap.set([...layer("base"), ...layer("variant"), ...profiles], { opacity: 0, y: 5 });
    profiles.forEach((p) => { gsap.set(p.children[0], { opacity: 0 }); gsap.set(p.children[1], { opacity: 1 }); });
    gsap.set(dot, { opacity: 0 });
    gsap.set(arms, { scaleX: 1, scaleY: 1 });
    gsap.set(arms[0], { scaleX: 0 }); gsap.set(arms[1], { scaleY: 0 });
    dash.style.opacity = "0"; mask.style.strokeDashoffset = "1";

    tl = gsap.timeline({ paused: true, defaults: { ease: "power2.out" }, onComplete: finish });

    // 1 · the mess
    tl.call(lit, [1], BEATS.scatter);
    tl.to(pieces, { opacity: 1, y: (i) => mess[i].y, duration: 0.9, ease: "power2.out", stagger: { each: 0.055, from: "random" } }, BEATS.scatter + 0.1);

    // 2 · the order: a group at a time, the ground under it first, its pieces following one by one
    tl.call(lit, [2], BEATS.order);
    groups.forEach((g, gi) => {
      const at = BEATS.order + gi * 0.3, mine = pieces.filter((p) => g.contains(p));
      tl.to(bgs[gi], { opacity: 1, duration: 0.9, ease: "power1.out" }, at);
      // a group's pieces start almost together and arrive together (a long soft settle), so none of them is still on its way across one that has landed
      tl.to(mine, { x: 0, y: 0, rotation: 0, duration: 1.3, ease: "power4.out", stagger: 0.035, clearProps: "transform" }, at + 0.05);
    });

    // 3 · the layers: base and variant the same in the three groups, then the profile that follows the project
    tl.call(lit, [3], BEATS.layers);
    const rise3 = { opacity: 1, y: 0, duration: 0.55, ease: "power2.out", stagger: 0.09, clearProps: "transform,opacity" };
    tl.to(layer("base"), rise3, BEATS.layers);
    tl.to(layer("variant"), rise3, BEATS.layers + 0.4);
    tl.to(profiles, rise3, BEATS.layers + 0.8);
    profiles.forEach((p, i) => {
      const [web, api] = p.children, at = BEATS.layers + 1.15 + i * 0.09;
      tl.to(api, { opacity: 0, duration: 0.35, ease: "power1.inOut", clearProps: "opacity" }, at);
      tl.to(web, { opacity: 1, duration: 0.35, ease: "power1.inOut", clearProps: "opacity" }, at);
    });

    // 4 · the invitation: a dot draws the dashed slot, settles in its middle, and the plus opens from it
    tl.call(lit, [4], BEATS.slot);
    const len = dash.getTotalLength(), w = slot.offsetWidth, h = slot.offsetHeight, run = { p: 0 };
    const at = (p) => dash.getPointAtLength(p * len);
    const walk = () => {
      const pt = at(run.p);
      mask.style.strokeDashoffset = String(1 - run.p);
      gsap.set(dot, { x: pt.x + 0.5 - w / 2, y: pt.y + 0.5 - h / 2 });
    };
    tl.set(dash, { opacity: 1 }, BEATS.slot);
    tl.to(dot, { opacity: 1, duration: 0.25, ease: "none" }, BEATS.slot);
    tl.call(walk, null, BEATS.slot);
    tl.to(run, { p: 1, duration: 1.1, ease: "power1.inOut", onUpdate: walk }, BEATS.slot);
    tl.to(dot, { x: 0, y: 0, duration: 0.5, ease: "power2.inOut", clearProps: "transform" }, BEATS.slot + 1.1);
    tl.to(arms[0], { scaleX: 1, duration: 0.45, ease: "power2.out", clearProps: "transform" }, BEATS.slot + 1.45);
    tl.to(arms[1], { scaleY: 1, duration: 0.45, ease: "power2.out", clearProps: "transform" }, BEATS.slot + 1.55);
    return tl;
  };

  // the end: every run bright, nothing left inline that would hold a piece off its place
  function finish() {
    lit(0); quote.classList.add("is-done");
    gsap.set([...pieces, ...bgs, dot, ...arms], { clearProps: "all" });
    mask.style.strokeDashoffset = ""; dash.style.opacity = "";
  }

  arm();
  if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (!played) arm(); });

  const play = () => { if (played) return; played = true; tl.play(0); };
  ScrollTrigger.create({ trigger: wk, start: PLAY_AT, once: true, onEnter: play });

  // a new width moves the places: lay the mess out again, as long as it has not started
  let w0 = innerWidth, timer = 0;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (innerWidth !== w0 && !played) { w0 = innerWidth; arm(); } }, 160);
  });
}
