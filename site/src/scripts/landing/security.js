import { $, $$, gsap, T, clamp } from "./util.js";
import { defineScene, fit, placeWorld, snap, ease, makeTrack, revealOnScroll, scrub } from "./scenes.js";

/* ---- 3 · Safety: a file diff that applies, and rewinds ---------------------------------------------------------------------
 * One card, the plan: what will happen to each file. The install writes it (a bar sweeps down the rows and each one flips from what it said to what
 * it says now), after a backup. Then restore: the bar runs back up, row by row, and every file is what it was. The last beat is the isolated install,
 * next to the configuration that stays untouched.
 * Not pinned, the card is the finished diff and the two cards of the isolated install follow it in the page.
 * ---------------------------------------------------------------------------------------------------------------- */
const DH = 600, ROWH = 46, HEAD = 56, FOOT = 120;
const BOUNDS = [0, 3.0, 7.6, 11.8, 15.4];
const H_PLAN = HEAD + 5 * ROWH + 14, H_FULL = H_PLAN + FOOT;

export function initSecurity() {
  const sec = $("#safety"); if (!sec) return;
  const stage = $(".s-stage", sec), world = $(".sc-world", sec);
  const diff = $('[data-sg="diff"]', sec), mine = $('[data-sg="mine"]', sec), iso = $('[data-sg="iso"]', sec);
  const rows = $$(".df-row", diff), sweep = $(".df-sweep", diff), pill = $("[data-df-pill]", diff), track = $(".df-track", diff);
  const bullets = $$(".s-sg-list li", sec), cmdEl = $("[data-sg-cmd]", sec);
  const pills = (pill.dataset.t || "").split("|");
  const pk = T.pack, vr = T.variantB;
  const homes = new Map([[diff, diff.parentElement], [mine, mine.parentElement], [iso, iso.parentElement]]);
  const prog = makeTrack(sec, BOUNDS);
  const CMD = [[0, `dotai install ${pk} --variant ${vr} --dry-run`], [BOUNDS[1], `dotai install ${pk} --variant ${vr}`], [BOUNDS[2], "dotai restore"], [BOUNDS[3] + 0.1, `dotai install ${pk} --mode isolated`], [13.6, "dotai run claudecode"]];
  const FLAT_CMD = CMD[0][1];
  // the command, a word at a time: it wraps between words and never inside a flag
  const setCmd = (text) => {
    cmdEl.dataset.c = text; cmdEl.replaceChildren();
    text.split(" ").forEach((w, i) => { if (i) cmdEl.append(" "); const s = document.createElement("span"); s.className = "s-nb"; s.textContent = w; cmdEl.append(s); });
  };

  const clear = () => {
    [diff, mine, iso].forEach((e) => e.removeAttribute("style"));
    $$("li", sec).forEach((li) => { if (li.dataset.b === undefined) li.removeAttribute("style"); });
    [diff, track].forEach((e) => e.removeAttribute("style"));
    pill.textContent = pills[1]; pill.classList.remove("you");
    setCmd(FLAT_CMD);
    bullets.forEach((li) => li.classList.remove("is-on"));
    sec.querySelector(".s-stage").removeAttribute("aria-hidden");
  };
  const flat = () => {
    homes.forEach((home, el) => home.appendChild(el));
    clear(); revealOnScroll(sec);
  };

  const make = () => {
    const g = fit(stage, 880, DH, 0.9), { DW, s } = g;
    placeWorld(stage, world, g);
    stage.setAttribute("aria-hidden", "true");
    const DWc = Math.min(680, Math.round(DW - 120)), DX = Math.round((DW - DWc) / 2), COLW = Math.round((DW - 80) / 2), UX = 20, PX = DW - 20 - COLW;
    homes.forEach((_, el) => world.appendChild(el));
    const o = (x, y, w, h) => ({ x, y, w, h, op: 0 });
    const planY = Math.round((DH - H_PLAN) / 2 - 10), fullY = Math.round((DH - H_FULL) / 2 - 10), sideH = HEAD + 4 * 42 + 46 + 10, sideY = Math.round((DH - sideH) / 2);
    const sd = o(DX, planY + 50, DWc, H_PLAN), sm = o(UX, sideY + 36, COLW, sideH), si = o(PX, sideY + 36, COLW, sideH);
    const st = new Map([[diff, sd], [mine, sm], [iso, si]]);
    const D = { sw: 0, hp: 86, n1: 0, rp: 0, cap: 0, ft: 0 };
    const sig = new Map();
    const paint = () => {
      st.forEach((q, el) => {
        const x = snap(q.x, s), y = snap(q.y, s), key = x + "|" + y + "|" + q.w.toFixed(1) + "|" + q.h.toFixed(1) + "|" + q.op.toFixed(3);
        if (sig.get(el) === key) return; sig.set(el, key);
        el.style.transform = `translate(${x}px,${y}px)`; el.style.opacity = q.op.toFixed(3);
        el.style.width = q.w.toFixed(1) + "px"; el.style.height = q.h.toFixed(1) + "px";
      });
      rows.forEach((r, i) => {
        const f = clamp(D.sw - i, 0, 1), ap = ease(f), fl = Math.sin(Math.PI * f);
        r.style.setProperty("--ap", ap.toFixed(3)); r.style.setProperty("--fl", fl.toFixed(3));
      });
      sweep.style.transform = `translateY(${(D.sw * ROWH - 1).toFixed(1)}px)`;
      sweep.style.opacity = String(clamp(Math.min(D.sw, 5 - D.sw) * 6, 0, 1).toFixed(2));
      track.style.setProperty("--hp", D.hp.toFixed(2) + "%"); track.style.setProperty("--n1", D.n1.toFixed(3));
      diff.style.setProperty("--pulse", Math.sin(Math.PI * D.rp).toFixed(3)); diff.style.setProperty("--cap", D.cap.toFixed(3)); diff.style.setProperty("--ft", D.ft.toFixed(3));
    };
    const state = (t) => {
      const b = t < BOUNDS[1] ? 0 : t < BOUNDS[3] ? 1 : 2;
      bullets.forEach((li) => li.classList.toggle("is-on", +li.dataset.b === b));
      let c = CMD[0][1]; for (const [at, text] of CMD) if (t >= at) c = text;
      if (cmdEl.dataset.c !== c) setCmd(c);
      const p = t < 4.2 ? 0 : D.hp <= 52 ? 2 : 1; // the pill names the backup the playhead is on: "install 1" only once it has got there
      if (pill.dataset.s !== String(p)) { pill.dataset.s = String(p); pill.textContent = pills[p]; pill.classList.toggle("you", p === 1); }
      prog(t);
    };

    gsap.set($$("li", mine), { opacity: 0 }); gsap.set($$("li", iso), { opacity: 0 }); gsap.set(rows, { opacity: 0 });
    paint();
    const tl = scrub(sec, null, () => { paint(); state(tl.time()); });

    // the plan comes in flat, large, and its rows are read one at a time
    tl.to(sd, { y: planY, duration: 1.0, ease: "power3.out" }, 0).to(sd, { op: 1, duration: 0.55, ease: "power1.out" }, 0);
    tl.to(rows, { opacity: 1, duration: 0.5, ease: "power1.out", stagger: 0.14 }, 0.5);
    // the install: the card makes room for the backups, one is written, then the rows apply
    tl.to(sd, { h: H_FULL, y: fullY, duration: 0.8, ease: "power2.inOut" }, 3.2);
    tl.to(D, { ft: 1, duration: 0.4, ease: "power1.out" }, 3.8);
    tl.to(D, { n1: 1, duration: 0.5, ease: "back.out(2.2)" }, 4.0);
    tl.to(D, { sw: 5, duration: 2.0, ease: "power1.inOut" }, 4.2);
    // the restore: the same bar, run backwards, and the playhead goes back to the backup that held the files
    tl.to(D, { hp: 50, duration: 2.2, ease: "power2.inOut" }, 7.8);
    tl.to(D, { sw: 0, duration: 2.3, ease: "power1.inOut" }, 8.0);
    tl.to(D, { rp: 1, duration: 0.8, ease: "power2.out" }, 10.3);
    tl.to(D, { cap: 1, duration: 0.5, ease: "power1.out" }, 10.4);
    // the isolated install: your configuration stays where it is, the new one is built beside it
    tl.to(sd, { op: 0, y: fullY + 24, duration: 0.5, ease: "power1.in" }, 11.8);
    tl.to(sm, { y: sideY, op: 1, duration: 0.9, ease: "power3.out" }, 12.4);
    tl.to(si, { y: sideY, op: 1, duration: 0.9, ease: "power3.out" }, 12.6);
    tl.to($$("li", mine), { opacity: 1, duration: 0.45, ease: "power1.out", stagger: 0.1 }, 12.9);
    tl.to($$("li", iso), { opacity: 1, duration: 0.45, ease: "power1.out", stagger: 0.1 }, 13.2);
    tl.to({}, { duration: 0.01 }, BOUNDS[4]);
    paint(); state(0);
    window.__sgTl = tl;
    return {
      kill() {
        tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill();
        stage.removeAttribute("aria-hidden"); homes.forEach((home, el) => home.appendChild(el)); clear();
        world.removeAttribute("style"); world.parentElement.removeAttribute("style");
        rows.forEach((r) => r.style.setProperty("--ap", "1"));
      },
    };
  };
  defineScene(sec, { make, flat });
}
