import { $, $$, gsap, T, clamp } from "./util.js";
import { defineScene, fit, placeWorld, snap, makeTrack, revealOnScroll, scrub } from "./scenes.js";

/* ---- 2 · Layers: each layer is read, filed, and then the three become one ------------------------------------------------
 * A card comes in flat to the screen, large enough to read, and is held there. Then it tips back and files itself into the pile, a tidy fan in which
 * every card keeps its header showing. The pile closes into a ream, and the one setup the agent works with is built out of it: a larger sheet, opaque,
 * flat, lies over the room the cards left, and each line slides out of the ream into its place, in the colour of the layer it came from. Where a
 * variant declares an override, the line it replaces is pushed out of its slot by the variant's. Then the ream goes into the sheet and is gone.
 * A card is only ever tilted while it moves; at rest everything is flat and sits on whole device pixels.
 * Not pinned (phones, landscape, short windows, reduced motion, no script) the cards, and then the finished sheet, are simply read one after the other.
 * ---------------------------------------------------------------------------------------------------------------- */
const DH = 640, HEAD = 56, ROW = 42, PAD = 10, STRIP = 56, SLOTS = [DH - 72, DH - 116, DH - 160]; // base, variant, profile: the pile reads from the bottom up, base lowest, profile highest; each card covers the foot of the one above it (z-order in scenes.css)
// The last beat, the fuse, runs S times slower than it was drawn (the times below are as drawn, from 10.0); the earlier beats keep their pace. It ends in a
// short rest on the finished sheet before the pin lets go. The section is as long as this timeline needs (scenes.css: 1 unit of the timeline is the same
// amount of scroll in every beat).
const S = 1.33, W = (t) => 10 + (t - 10) * S;
const BOUNDS = [0, 3.0, 7.0, 10.0, W(15.1) + 0.5];
// the single sheet: its parts are laid out in whole rows (scenes.css), so its height is known: header, two scopes (a label and their rows), the gap between
const FH = 58 + 40 + 5 * 42 + 8 + 40 + 2 * 42 + 14;
// The sheet is built just above the ream, which it later covers: it comes out of the ream's top edge (CLIP_Y), is filled there (WORK_Y), and then lowers onto the ream.
const WORK_Y = 20, CLIP_Y = WORK_Y + FH + 4, REAM_Y = [CLIP_Y, CLIP_Y + 5, CLIP_Y + 10], FROM_Y = CLIP_Y + 46; // where lines start: inside the ream
const FLY = 0.55 * S, GAP = 0.07 * S, SWAP = 0.5 * S; // how long a line travels, the beat between two lines, and how long a variant's line waits for the one it replaces
const PUSH = 25; // the room a line gives the one that replaces it, a little more than its own height
const T_FUSE = W(13.7); // the moment the sheet goes over the ream: from here it lies over it, and it is no longer cut at the ream's edge

export function initLayers() {
  const sec = $("#layers"); if (!sec) return;
  const stage = $(".s-stage", sec), world = $(".sc-world", sec);
  const base = $('.ly[data-l="base"]', sec), vari = $('.ly[data-l="variant"]', sec), prof = $('.ly[data-l="profile"]', sec);
  const rs = $("[data-rs]", sec), dot = $(".rs-dot", rs);
  const steps = $$(".s-step", sec), legend = $$(".s-legend li", sec), tabs = $$(".ly-tabs span", vari), bodies = $$(".ly-bodies > ul", vari);
  const vname = $("[data-vname]", vari);
  const homes = new Map([[base, base.parentElement], [vari, vari.parentElement], [prof, prof.parentElement], [rs, rs.parentElement]]);
  const rowsOf = (e) => $$("li", e);
  const track = makeTrack(sec, BOUNDS);

  const setStep = (n) => {
    steps.forEach((s) => s.classList.toggle("is-on", +s.dataset.step === n));
    legend.forEach((li) => li.classList.toggle("is-on", n >= 3 || (n === 0 && li.dataset.l === "base") || (n === 1 && li.dataset.l === "variant") || (n === 2 && li.dataset.l === "profile")));
  };
  const setTab = (name) => {
    tabs.forEach((s) => s.classList.toggle("is-on", s.dataset.t === name));
    bodies.forEach((b) => b.classList.toggle("is-on", b.dataset.v === name));
    vname.textContent = name === "b" ? T.variantB : T.variantA; vname.dataset.h = name === "b" ? "0" : "1";
  };
  const clear = () => {
    [base, vari, prof, rs].forEach((e) => { e.removeAttribute("style"); });
    $$("li, .rs-it, .rs-clip, .rs-tag, .rs-dot, .rs-bl", sec).forEach((li) => li.removeAttribute("style"));
    world.classList.remove("is-fused");
    steps.forEach((s) => s.classList.remove("is-on")); steps[0].classList.add("is-on");
    legend.forEach((li) => li.classList.remove("is-on"));
    $$(".s-step", sec).forEach((s) => s.classList.remove("is-on")); // the page lists every step
    setTab("b");
  };
  const flat = () => {
    homes.forEach((home, el) => home.appendChild(el));
    clear(); revealOnScroll(sec);
  };

  const make = () => {
    const g = fit(stage, 880, DH), { DW, s } = g;
    placeWorld(stage, world, g);
    const CW = DW - 280;
    world.style.setProperty("--kwd", (CW < 500 ? 104 : 130) + "px");
    const SX = Math.round((DW - CW) / 2);
    const FW = clamp(DW - 110, 520, 760), FX = Math.round((DW - FW) / 2), REST_Y = Math.round((DH - FH) / 2);
    rs.style.setProperty("--kw", (FW < 600 ? 104 : 124) + "px");
    // the cards live in the world while the scene plays, and in the page's flow otherwise
    homes.forEach((_, el) => world.appendChild(el));
    const hOf = { base: HEAD + 5 * ROW + PAD, variant: HEAD + 4 * ROW + PAD, profile: HEAD + 2 * ROW + PAD };
    const spot = (h) => ({ x: SX, y: Math.round((DH - h) / 2 - 24) });
    const st = new Map();
    const mk = (el, w, h, x = SX) => { const o = { x, y: 0, w, h, rx: 0, op: 0 }; el.style.width = w + "px"; st.set(el, o); return o; };
    const sb = mk(base, CW, hOf.base), sv = mk(vari, CW, hOf.variant), sp = mk(prof, CW, hOf.profile), sr = mk(rs, FW, FH, FX);
    sr.y = CLIP_Y; sr.op = 1; sr.clip = CLIP_Y;
    [[sb, spot(hOf.base)], [sv, spot(hOf.variant)], [sp, spot(hOf.profile)]].forEach(([o, p]) => { o.x = p.x; o.y = p.y + 90; });

    let sig = new Map();
    const paint = () => {
      st.forEach((o, el) => {
        const x = snap(o.x, s), y = snap(o.y, s);
        const tr = o.rx > 0.05 ? `translate(${x}px,${y}px) perspective(1500px) rotateX(${o.rx.toFixed(2)}deg)` : `translate(${x}px,${y}px)`;
        // while it is built the sheet is only seen above the ream's top edge: it comes out of the ream. (The sides keep room for its shadow.)
        const cut = o.clip === undefined || o.clip > DH ? "none" : o.clip - o.y < 1 ? "inset(100%)" : `inset(-2px -40px ${(o.y + o.h - o.clip).toFixed(1)}px -40px)`;
        const key = tr + "|" + o.w.toFixed(1) + "|" + o.h.toFixed(1) + "|" + o.op.toFixed(3) + "|" + cut;
        if (sig.get(el) === key) return; sig.set(el, key);
        el.style.transform = tr; el.style.opacity = o.op.toFixed(3); el.style.clipPath = cut;
        el.style.width = o.w.toFixed(1) + "px"; el.style.height = o.h.toFixed(1) + "px";
      });
    };
    const all = [base, vari, prof];
    all.forEach((e) => { e.style.height = st.get(e).h + "px"; });
    rs.style.height = FH + "px";
    gsap.set([...rowsOf(base), ...rowsOf(vari.querySelector('[data-v="b"]')), ...rowsOf(prof)], { opacity: 0 });
    paint();

    // where each line of the sheet rests, measured in the sheet's own units, so it can start inside the ream and slide to it
    const fr = rs.getBoundingClientRect(), k = fr.width / FW;
    const rest = (el) => { const r = el.getBoundingClientRect(); return { top: (r.top - fr.top) / k, h: r.height / k }; };
    const rise = (el) => { const r = rest(el); return FROM_Y - (WORK_Y + r.top + r.h / 2); };

    setStep(0); setTab("a"); paint();
    const stepAt = (t) => (t < BOUNDS[1] ? 0 : t < BOUNDS[2] ? 1 : t < BOUNDS[3] ? 2 : 3);
    // A line that a variant replaces is pushed out of its slot by the one that replaces it: it keeps exactly a line's height (PUSH) from the arriving
    // one, so the two never touch, and when the arriving one is home it leaves through the top of the slot.
    const pushes = [];
    const settle = (t) => pushes.forEach(({ old, bro, tArr }) => {
      const by = gsap.getProperty(bro, "y"), g = clamp((t - tArr) / (0.25 * S), 0, 1);
      const y = -(Math.max(0, PUSH - by) + (40 - PUSH) * (1 - (1 - g) * (1 - g)));
      old.style.transform = y < -0.01 ? `translate(0px, ${y.toFixed(2)}px)` : "";
    });
    const tl = scrub(sec, null, () => { const t = tl.time(); paint(); settle(t); setStep(stepAt(t)); setTab(t < 5.0 ? "a" : "b"); world.classList.toggle("is-fused", t >= T_FUSE); track(t); });
    const reveal = (el, at, gap = 0.1) => tl.to(rowsOf(el), { opacity: 1, duration: 0.5, ease: "power1.out", stagger: gap }, at);
    const enter = (o, at, y) => tl.to(o, { y, duration: 1.0, ease: "power3.out" }, at).to(o, { op: 1, duration: 0.55, ease: "power1.out" }, at);
    // tips back while it travels, then lies flat: the tilt only exists in motion
    const file = (o, at, to, d = 1.1) => {
      const v = { y: to.y, h: to.h, duration: d, ease: "power3.inOut" };
      if (to.x !== undefined) v.x = to.x;
      if (to.w !== undefined) v.w = to.w;
      tl.to(o, v, at);
      tl.to(o, { rx: 38, duration: d * 0.45, ease: "power2.out" }, at).to(o, { rx: 0, duration: d * 0.55, ease: "power2.inOut" }, at + d * 0.45);
    };

    // 1 · base
    enter(sb, 0, spot(hOf.base).y); reveal(base, 0.45, 0.11);
    file(sb, 2.4, { y: SLOTS[0], h: STRIP });
    // 2 · variant: read with its first example, switch to the second (the card grows to hold it), file
    const hA = HEAD + ROW + PAD; sv.h = hA; sv.y = spot(hA).y + 90;
    enter(sv, 3.2, spot(hA).y);
    tl.to(sv, { h: hOf.variant, y: spot(hOf.variant).y, duration: 0.7, ease: "power2.inOut" }, 4.9);
    reveal(vari.querySelector('[data-v="b"]'), 5.0, 0.1);
    file(sv, 6.4, { y: SLOTS[1], h: STRIP });
    // 3 · profile
    enter(sp, 7.2, spot(hOf.profile).y); reveal(prof, 7.65, 0.12);
    file(sp, 9.2, { y: SLOTS[2], h: STRIP });

    // 4 · the three become one. The pile closes into a ream, and a larger sheet slides out of its top edge
    // (the ream is as wide as the sheet that comes out of it)
    file(sp, W(10.4), { x: FX, w: FW, y: REAM_Y[0], h: STRIP }, 0.7 * S);
    file(sv, W(10.4), { x: FX, w: FW, y: REAM_Y[1], h: STRIP }, 0.8 * S);
    file(sb, W(10.4), { x: FX, w: FW, y: REAM_Y[2], h: STRIP }, 0.9 * S);
    tl.to(sr, { y: WORK_Y, duration: 0.85 * S, ease: "power3.out" }, W(11.0));
    // every line slides out of the ream to its place, the sheet filled from the top down so that a line never crosses one that is already home
    let at = W(11.55);
    $$(".rs-rows > li", rs).forEach((li) => {
      const its = $$(".rs-its > :not(.rs-tag)", li);
      its.forEach((node) => {
        const slot = node.classList.contains("rs-slot");
        const lines = slot ? [$(".rs-clip", node), $(":scope > .rs-it", node)] : [node];
        const from = lines.map(rise); // measured before any of them is moved
        lines.forEach((el, n) => tl.fromTo(el, { y: from[n] }, { y: 0, duration: FLY, ease: "power2.out" }, at + n * SWAP));
        if (slot) {
          // the variant's line arrives, and the base's gives way: pushed out of the slot through its top (see `settle`)
          pushes.push({ old: $(".rs-it", lines[0]), bro: lines[1], tArr: at + SWAP + FLY });
          const tag = $(".rs-tag", li);
          if (tag) tl.fromTo(tag, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: 0.3 * S, ease: "power1.out" }, at + SWAP + FLY);
          at += SWAP;
        }
        at += slot ? FLY * 0.3 : GAP;
      });
    });
    // once every line is home, the two quiet marks say where each part really lives on disk
    $$(".rs-bl", rs).forEach((bl, i) => tl.fromTo(bl, { opacity: 0 }, { opacity: 1, duration: 0.5 * S, ease: "power1.out", immediateRender: true }, at + (0.1 + i * 0.2) * S));
    // 5 · the sheet lowers onto the ream, covers it, and settles where the cards were: three layers, one sheet
    tl.set(sr, { clip: 9999 }, T_FUSE);
    tl.to(sr, { y: REST_Y, duration: 0.85 * S, ease: "power2.inOut" }, T_FUSE + 0.05 * S);
    tl.set([sp, sv, sb], { op: 0 }, T_FUSE + 0.95 * S);
    tl.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.5 * S, ease: "back.out(2.4)" }, T_FUSE + 0.9 * S);
    tl.to({}, { duration: 0.01 }, BOUNDS[4]);
    paint(); track(0);
    window.__lyTl = tl;
    return { kill() { tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); homes.forEach((home, el) => home.appendChild(el)); clear(); world.removeAttribute("style"); world.parentElement.removeAttribute("style"); } };
  };
  defineScene(sec, { make, flat });
}
