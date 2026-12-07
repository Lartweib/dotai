import { $, $$, gsap, reduce, NARROW } from "./util.js";

/* ---- 1 · Three harnesses: the pack writes itself into three sets of files ------------------
 * On a phone the table is a stack of cards, each taller than the reveal is long: it is shown as it is, so no card is read half written. */
export function initHarnesses() {
  const mx = $(".mx"); if (!mx || reduce.matches || NARROW()) return;
  const rows = $$(".mx-row", mx);
  const cells = (r) => $$(".mx-t code", r);
  rows.forEach((r) => {
    gsap.set($(".mx-beam b", r), { scaleX: 0 });
    gsap.set($(".mx-beam u", r), { x: 0, opacity: 0 });
    gsap.set(cells(r), { clipPath: "inset(0 100% 0 0)", opacity: 0 });
  });
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: mx, start: "top 80%", end: "bottom 52%", scrub: 0.9, invalidateOnRefresh: true } });
  rows.forEach((r, i) => {
    const at = i * 0.5, beam = $(".mx-beam", r), u = $(".mx-beam u", r);
    tl.to($(".mx-beam b", r), { scaleX: 1, duration: 1.7, ease: "power2.inOut" }, at)
      .to(u, { x: () => beam.offsetWidth - 6, duration: 1.7, ease: "power2.inOut" }, at)
      .to(u, { opacity: 1, duration: 0.15 }, at)
      .to(u, { opacity: 0, duration: 0.25 }, at + 1.5);
    cells(r).forEach((c, k) => tl.to(c, { clipPath: "inset(0 0% 0 0)", opacity: 1, duration: 0.5, ease: "power2.out" }, at + 1.7 * [0.34, 0.58, 0.82][k]));
  });
}
