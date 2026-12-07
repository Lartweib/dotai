import { $, $$, gsap, K, clamp } from "./util.js";
import { defineScene, pinMQFaces, ease, prog, revealOnScroll, scrub } from "./scenes.js";

/* ---- 5 · Two faces: one sheet, terminal on one face, the real UI on the other ------------------------------------
 * Scroll plays everything. The terminal types, the sheet turns over, and a pointer walks the real interface:
 * Plan install > Install > Backups > Restore > Restore. When the sequence ends the UI is yours; until you click or tap it, the wheel and the
 * finger still scroll the page. Not pinned, the terminal and the UI are two ordinary blocks, the UI already live.
 * The six states of the UI are drawn once, ahead of time (ui-face.js, `warm`), so the scrub only swaps them.
 * ---------------------------------------------------------------------------------------------------------------- */
const T0 = [0.3, 3.0, 4.6], FLIP = 6.6;
const C = { show: 8.0, c: [9.2, 10.6, 12.0, 13.4, 14.8], end: 16.2 };
const SCN = ["packs", "plan", "done", "backups", "preview", "restored"];
const SEL = [".view .detail .btn.primary", ".view .confirmbar .btn.primary", '.view a.btn[data-go="backups"]', ".view .detail .btn.primary", ".view .detail .btn.primary"];
const END = "restored";

export function initFlip() {
  const sec = $("#faces"); if (!sec) return;
  const stage = $(".fl-stage", sec), sheet = $("#fl-sheet"), uiwin = $("#uiwin", sec), sc = $("#ui-scroll", sec), face = $(".fl-ui", sec), term = $(".fl-term", sec);
  const lines = $$(".fl-l", sec), steps = $$(".fl-steps li[data-s]", sec), hint = $("[data-fl-hint]", sec), box = $("[data-fl-lines]", sec);
  const cursor = $("#fl-cursor", sec), ring = $(".fl-ring", cursor), tryBtn = $("[data-fl-try]", sec);
  const UIx = () => window.DotaiUI;
  const per = [[], [], []]; lines.forEach((l) => per[+l.dataset.s].push(l));
  const at = new Map(); per.forEach((arr, s) => arr.forEach((l, i) => at.set(l, T0[s] + (i === 0 ? 0 : 0.8 + (i - 1) * 0.12))));
  const stepOf = (t) => (t >= FLIP + 1 ? (t < C.c[1] ? 0 : t < C.c[3] ? 1 : 2) : t < T0[1] - 0.05 ? 0 : t < T0[2] - 0.05 ? 1 : 2);
  const sceneAt = (t) => SCN[C.c.filter((c) => t >= c + 0.04).length];

  /* ---- the UI is yours: only once you click, tap or focus it does it take the wheel and the finger -------------------- */
  const engage = (on) => uiwin.classList.toggle("is-engaged", on);
  // a finger that starts on the UI may be scrolling the page: only a tap (a click) takes it over, while a mouse or pen takes it on press
  uiwin.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch") engage(true); });
  uiwin.addEventListener("click", () => engage(true));
  uiwin.addEventListener("focusin", () => engage(true));
  uiwin.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !uiwin.contains(document.activeElement)) engage(false); });
  document.addEventListener("pointerdown", (e) => { if (!uiwin.contains(e.target)) engage(false); }, true);
  addEventListener("keydown", (e) => { if (e.key === "Escape") engage(false); });

  const goLive = (on) => {
    sheet.classList.toggle("is-live", on); uiwin.classList.toggle("is-live", on);
    face.toggleAttribute("inert", !on);
    if (!on) engage(false);
  };
  const clearLines = () => { lines.forEach((l) => { l.classList.remove("is-hid"); l.style.clipPath = ""; }); box.style.removeProperty("--fl-fs"); term.style.removeProperty("--fl-fs"); };

  const flat = () => {
    clearLines();
    steps.forEach((li) => li.classList.add("is-on")); hint.classList.add("is-on");
    sheet.removeAttribute("style"); sheet.style.removeProperty("zoom"); stage.style.perspective = ""; delete sheet.dataset.face;
    $$(".fl-tilt, .fl-spin", sec).forEach((e) => e.removeAttribute("style"));
    cursor.style.opacity = "0";
    // drawing the UI may move focus into it (the boards do); it is inert meanwhile, and starts as a page that scrolls
    const go = () => { face.setAttribute("inert", ""); UIx().live(END); face.removeAttribute("inert"); engage(false); uiwin.classList.add("is-live"); sheet.classList.add("is-live"); };
    if (UIx()) go(); else addEventListener("dotai-ui-ready", go, { once: true });
    revealOnScroll(sec);
  };

  const make = () => {
    const ui = UIx();
    const s = K();
    const Wd = Math.min(1120, Math.round(stage.clientWidth / s)), Hd = Math.round(stage.clientHeight / s);
    sheet.style.width = Wd + "px"; sheet.style.height = Hd + "px";
    // laid out at its real size (zoom) and not scaled: a layer under a perspective is drawn from pixels made at its laid-out size, so a scale came out soft
    sheet.style.zoom = s === 1 ? "" : s.toFixed(4);
    // the terminal is sized to what it prints: 22 lines fill its face
    const fs = clamp(((Hd - 48 - 44) / 24) / 1.6, 11.5, 16); term.style.setProperty("--fl-fs", fs.toFixed(2) + "px");
    gsap.set(sheet, { xPercent: -50, yPercent: -50, rotationY: 0, z: 0, transformOrigin: "50% 50%" });
    gsap.set($$(".fl-tilt, .fl-spin", sec), { rotationX: 0, rotationZ: 0 });
    lines.forEach((l) => { l.classList.add("is-hid"); l._v = false; });
    goLive(false);
    hint.classList.remove("is-on");

    // where a target sits in the UI window's own pixels (the face is mirrored until it turns, hence the right edge)
    const place = (el) => {
      const u = uiwin.getBoundingClientRect(), r = el.getBoundingClientRect(), z = u.width / uiwin.offsetWidth;
      return { x: (u.right - (r.left + r.width * 0.42)) / z, y: (r.top + r.height * 0.56 - u.top) / z };
    };
    const anchors = [], need = [];
    const measure = () => {
      SCN.forEach((name, i) => {
        const lay = ui.show(name); sc.scrollTop = 0;
        const el = i < SEL.length ? $(SEL[i], lay) : null;
        if (!el) { anchors.push({ x: 0, y: 0 }); need.push(0); return; }
        const sr = sc.getBoundingClientRect(), er = el.getBoundingClientRect(), z = sr.width / sc.offsetWidth;
        const mid = (er.top - sr.top) / z + er.height / z / 2;
        need.push(clamp(mid - sc.clientHeight * 0.6, 0, Math.max(0, lay.offsetHeight - sc.clientHeight)));
        sc.scrollTop = need[i];
        anchors.push(place(el));
      });
      sc.scrollTop = 0;
    };
    measure();
    let curLay = ui.show(SCN[0]);
    const size = { w: uiwin.offsetWidth, h: uiwin.offsetHeight };

    let curScene = SCN[0], tgt = null, pointedKey = "", boxKey = -1, persp = null, lastLive = false, lastScroll = -1, lastStep = -1;
    const tl = scrub(sec, null, () => render(tl.time()));
    const render = (t) => {
      const rest = t < FLIP - 0.02 || t > FLIP + 1.85;
      if (rest !== persp) { persp = rest; stage.style.perspective = rest ? "none" : ""; }
      // The face turned away is also hidden (scenes.css), well clear of the edge-on turn: backface-visibility alone leaves it painted in a browser that cannot cull in 3D.
      const turn = gsap.getProperty(sheet, "rotationY"), facing = turn < 85 ? "term" : turn > 95 ? "ui" : "";
      if (facing !== sheet.dataset.face) sheet.dataset.face = facing;
      let changed = false;
      lines.forEach((l) => {
        const a = at.get(l), vis = t >= a;
        if (vis !== l._v) { l._v = vis; l.classList.toggle("is-hid", !vis); changed = true; }
        if (l.classList.contains("fl-c")) { const p = Math.round(clamp((t - a) / 0.75, 0, 1) * 40) / 40; if (p !== l._p) { l._p = p; l.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(1)}% 0 0)`; } }
      });
      if (changed) box.scrollTop = box.scrollHeight;
      const st = stepOf(t);
      if (st !== lastStep) { lastStep = st; steps.forEach((li) => { li.classList.toggle("is-on", +li.dataset.s === st); li.classList.toggle("is-done", +li.dataset.s < st); }); }
      const live = t >= C.end - 0.2;
      if (live !== lastLive) {
        lastLive = live; goLive(live); hint.classList.toggle("is-on", live);
        if (live) { ui.live(END); sc.scrollTop = 0; curScene = "live"; tgt = null; } else { curScene = ""; }
      }
      const name = live ? "live" : sceneAt(t);
      if (!live && name !== curScene) { curScene = name; curLay = ui.show(name); tgt = null; lastScroll = -1; pointedKey = ""; $$("#uiwin .is-pointed, #uiwin .is-pressed").forEach((e) => e.classList.remove("is-pointed", "is-pressed")); }
      if (!live) {
        // the page inside the window scrolls to what the pointer is about to press, then back to the top at the end
        const idx = SCN.indexOf(name);
        const from = idx === 0 ? C.show : C.c[idx - 1] + 0.04;
        let y = idx < 5 ? need[idx] * ease(prog(t, from + 0.2, C.c[idx] - 0.55)) : need[4] * (1 - ease(prog(t, C.c[4] + 1.3, C.end - 0.35)));
        y = Math.round(y);
        if (y !== lastScroll) { lastScroll = y; sc.scrollTop = y; }
      }
      // the pointer: start > A > B > C > D > E > rest
      const w = size.w, h = size.h;
      const pts = [{ x: w * 0.8, y: h * 0.86 }, ...anchors.slice(0, 5), { x: w * 0.7, y: h * 0.8 }];
      const segs = [[C.show + 0.1, C.c[0] - 0.4], [C.c[0] + 0.2, C.c[1] - 0.45], [C.c[1] + 0.2, C.c[2] - 0.45], [C.c[2] + 0.2, C.c[3] - 0.45], [C.c[3] + 0.8, C.c[4] - 0.45], [C.c[4] + 0.7, C.end - 0.1]];
      let i = 0; while (i < segs.length - 1 && t >= segs[i + 1][0]) i++;
      const p = ease(prog(t, segs[i][0], segs[i][1])), a = pts[i], b = pts[i + 1];
      const arc = Math.sin(Math.PI * p) * Math.min(26, Math.hypot(b.x - a.x, b.y - a.y) * 0.12);
      const x = a.x + (b.x - a.x) * p + arc, y = a.y + (b.y - a.y) * p - arc * 0.6;
      const vis = live ? 0 : Math.min(prog(t, C.show, C.show + 0.5), 1 - prog(t, C.end - 0.7, C.end - 0.1));
      const k = C.c.findIndex((c) => t < c + 0.5), last = k < 0 ? -1 : k;
      const down = C.c.some((c) => t >= c - 0.08 && t < c + 0.14);
      cursor.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      cursor.style.opacity = vis.toFixed(2);
      cursor.classList.toggle("is-down", down);
      const rp = last >= 0 ? prog(t, C.c[last], C.c[last] + 0.55) : 0;
      ring.style.opacity = rp > 0 && rp < 1 ? (0.7 * (1 - rp)).toFixed(2) : "0";
      ring.style.transform = `scale(${(0.3 + rp * 1.1).toFixed(2)})`;
      // the button under the pointer wears its hover and press states
      const idx = SCN.indexOf(name);
      if (!tgt && idx >= 0 && idx < SEL.length) tgt = $(SEL[idx], curLay);
      const want = tgt && vis > 0.5 && t > C.c[idx] - 0.45 ? (down ? "p" : "h") : "";
      if (want !== pointedKey) {
        pointedKey = want;
        if (tgt) { tgt.classList.toggle("is-pointed", want !== ""); tgt.classList.toggle("is-pressed", want === "p"); }
      }
    };

    tl.fromTo(sheet, { opacity: 0, z: 320 }, { opacity: 1, z: 0, duration: 1.0, ease: "power4.out" }, 0)
      // the turn: the sheet lifts, rolls over its vertical axis and settles with the UI facing you
      .to(sheet, { rotationY: 180, duration: 1.8, ease: "power3.inOut" }, FLIP)
      .to(sheet, { z: 60, duration: 0.9, ease: "power2.out" }, FLIP)
      .to(sheet, { z: 0, duration: 0.9, ease: "power2.in" }, FLIP + 0.9)
      .to($(".fl-tilt", sec), { rotationX: -5, duration: 0.9, ease: "sine.out" }, FLIP)
      .to($(".fl-tilt", sec), { rotationX: 0, duration: 0.9, ease: "sine.in" }, FLIP + 0.9)
      .to({}, { duration: 0.01 }, C.end + 0.5);
    render(0);

    // a keyboard visitor cannot scrub: this plays the sequence to its end and hands over the UI
    const jump = () => {
      const trig = tl.scrollTrigger;
      if (trig) window.scrollTo({ top: trig.end - 2, behavior: "instant" });
      tl.progress(1); render(tl.time());
      requestAnimationFrame(() => { const first = $("#ui-nav a", uiwin); if (first) first.focus({ preventScroll: true }); });
    };
    tryBtn.addEventListener("click", jump);
    return {
      kill() {
        tryBtn.removeEventListener("click", jump);
        tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill();
        gsap.set(sheet, { clearProps: "all" }); sheet.removeAttribute("style"); delete sheet.dataset.face;
        $$(".fl-tilt, .fl-spin", sec).forEach((e) => e.removeAttribute("style"));
        stage.style.perspective = ""; cursor.style.opacity = "0";
        $$("#uiwin .is-pointed, #uiwin .is-pressed").forEach((e) => e.classList.remove("is-pointed", "is-pressed"));
        clearLines();
      },
    };
  };

  const boot = () => {
    // the six states are drawn one to a task, ahead of the section coming into view
    const go = () => defineScene(sec, { make, flat, mq: pinMQFaces });
    if (pinMQFaces.matches) UIx().warm(SCN, go); else go();
  };
  if (UIx()) boot(); else window.addEventListener("dotai-ui-ready", boot, { once: true });
}
