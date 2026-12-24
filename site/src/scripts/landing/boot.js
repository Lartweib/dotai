import { gsap, ScrollTrigger } from "./util.js";

/* ---- When the page cannot play, it is the flat page -------------------------------------------------------------------
 * `html.js` (set in <head>, before paint) hides what the scenes reveal, so a page whose script fails must give it back. This is the one way to do that:
 * `flatPage` takes the page back to what it is without the script (no `js`, no scene left half built) and says why in the console. The layout also
 * runs a check in <head> for the case where this bundle never runs at all (it did not load, or it does not parse): it removes `js` once the page has loaded
 * and `data-boot` was never set (see `armBoot`).
 * ---------------------------------------------------------------------------------------------------------------- */
const root = document.documentElement;
let flat = false;
/** The inline `style` of every element as the server wrote it: what `flatPage` puts back. */
const served = new Map();

/** Marks the bundle as running (the check in <head> reads it), remembers the served styles, and watches for errors the init functions do not catch themselves. */
export function armBoot() {
  root.setAttribute("data-boot", "");
  document.querySelectorAll("body [style]").forEach((el) => served.set(el, el.getAttribute("style")));
  // An error in a timer, an event or a promise of this bundle while the page settles leaves it half drawn: it is the flat page too.
  const own = (src) => typeof src === "string" && src.includes("/_astro/");
  const onError = (e) => { if (own(e.filename)) flatPage(e.error || e.message, "script error"); };
  const onReject = (e) => { if (own(e.reason && e.reason.stack)) flatPage(e.reason, "rejected promise"); };
  addEventListener("error", onError);
  addEventListener("unhandledrejection", onReject);
  // after that, an error is a bug in one interaction and does not take the page down
  addEventListener("load", () => setTimeout(() => { removeEventListener("error", onError); removeEventListener("unhandledrejection", onReject); }, 5000), { once: true });
}

export const isFlat = () => flat;

/** Runs `fn`; if it throws, the page is the flat page. */
export function guard(where, fn) {
  try { return fn(); } catch (err) { flatPage(err, where); }
}

export function flatPage(err, where = "the landing") {
  if (flat) return;
  flat = true;
  try { console.error(`dotai: ${where} failed, showing the flat page`, err); } catch { /* no console */ }
  root.classList.remove("js");
  root.classList.add("flat");
  try { ScrollTrigger.getAll().forEach((t) => t.kill()); gsap.globalTimeline.clear(); } catch { /* nothing left to stop */ }
  // what the scripts drew or hid: the inline styles they set, and the states they marked
  for (const el of document.querySelectorAll("body [style]")) {
    if (el.closest("#uiwin") && !el.closest("#fl-cursor")) continue; // the UI's own drawing
    if (served.has(el)) el.setAttribute("style", served.get(el)); else el.removeAttribute("style");
  }
  document.querySelectorAll(".is-pinned, .is-ready").forEach((el) => el.classList.remove("is-pinned", "is-ready"));
  // a drawing that had taken names back to their start gives them their end again
  document.querySelectorAll(".ag-end").forEach((el) => el.classList.add("done"));
  document.querySelectorAll("[data-to]").forEach((el) => { el.textContent = el.dataset.to; });
  document.querySelectorAll(".fl-l.is-hid").forEach((el) => el.classList.remove("is-hid"));
}
