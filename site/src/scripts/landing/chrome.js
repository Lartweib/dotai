import { $, $$, reduce } from "./util.js";

/* ---- the bar's menu: the section links on a phone ------------------------------------------------------------------
 * It is a <details>, so it opens with no script. This closes it the way a menu closes: when a link is followed, on Escape, and on a tap
 * outside, and it lets the panel leave (the reverse of how it came in) before it is shut.
 * ---------------------------------------------------------------------------------------------------------------- */
export function initMenu() {
  const menu = $(".s-menu"); if (!menu) return;
  let timer;
  const close = (focus) => {
    if (!menu.open) return;
    if (reduce.matches) { menu.open = false; if (focus) $("summary", menu).focus(); return; }
    menu.classList.add("is-leaving");
    clearTimeout(timer);
    timer = setTimeout(() => { menu.open = false; menu.classList.remove("is-leaving"); if (focus) $("summary", menu).focus(); }, 220);
  };
  menu.addEventListener("click", (e) => { if (e.target.closest(".s-menu-p a")) close(false); });
  menu.addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); });
  document.addEventListener("click", (e) => { if (menu.open && !menu.contains(e.target)) close(false); });
  // the menu is for narrow screens: widening the window while it is open puts it away
  matchMedia("(min-width: 901px)").addEventListener("change", (e) => { if (e.matches) menu.open = false; });
}

/* ---- the language switch keeps your place -------------------------------------------------------------------------------
 * Both languages are the same page, scene for scene, and their scenes are as long as the screen is tall; only the hero's text differs in length. So below
 * the hero the place is kept as the distance from the end of the page, and in the hero as the distance from its top. The other page puts the visitor back
 * there once it has laid out its scenes.
 * ---------------------------------------------------------------------------------------------------------------- */
const KEY = "dotai-place";
export function initLang() {
  const hero = () => $("#top").offsetHeight;
  $$("[data-lang-link]").forEach((a) => a.addEventListener("click", () => {
    if (a.getAttribute("aria-current") === "true") return;
    const end = document.documentElement.scrollHeight - scrollY;
    try { sessionStorage.setItem(KEY, JSON.stringify({ top: scrollY, end, below: scrollY > hero(), t: Date.now() })); } catch { /* the page opens at the top */ }
  }));
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); } catch { saved = null; }
  if (!saved || Date.now() - saved.t > 15000 || location.hash) return;
  history.scrollRestoration = "manual";
  const go = () => scrollTo({ top: Math.round(saved.below ? document.documentElement.scrollHeight - saved.end : saved.top), behavior: "instant" });
  // the scenes are measured when the script boots and again once fonts are in; restore after both, and once more if the page grew
  const done = () => { go(); requestAnimationFrame(go); };
  if (document.readyState === "complete") setTimeout(done, 60); else addEventListener("load", () => setTimeout(done, 60), { once: true });
}

/* ---- the close: the three layers rise one after the other when it comes into view ----------------------------------------
 * Without the script, or with reduced motion, the sheets are simply there (the stylesheet only hides them under `html.js`).
 * ---------------------------------------------------------------------------------------------------------------- */
export function initClose() {
  const sec = $("[data-close]"); if (!sec) return;
  if (reduce.matches || typeof IntersectionObserver === "undefined") { sec.classList.add("is-in"); return; }
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    sec.classList.add("is-in");
  }, { threshold: 0.25 });
  io.observe(sec);
}
