/* One theme for the whole site. Starlight's own key and attribute, so the docs agree with the landing. */
import { switchTheme, themeIcon } from "../theme-transition.js";
const KEY = "starlight-theme";
const root = document.documentElement;

export const isDark = () => {
  const th = root.dataset.theme;
  return th ? th === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
};

export function setTheme(next) {
  root.dataset.theme = next;
  try { localStorage.setItem(KEY, next); } catch { /* per visit */ }
  paint();
  window.dispatchEvent(new CustomEvent("dotai-theme", { detail: next }));
}

function paint() {
  const labels = JSON.parse(document.getElementById("landing-i18n")?.textContent || "{}").theme || {};
  document.querySelectorAll("[data-theme-btn]:not(#uiwin *)").forEach((b) => {
    const label = isDark() ? labels.toLight : labels.toDark;
    if (label) { b.setAttribute("aria-label", label); b.title = label; }
    themeIcon(b, isDark());
  });
}

// The theme the last click asked for, until its motion ends: a fast second click flips that, not the page as it still is.
let wanted = null;

export function initTheme() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme-btn]");
    if (!b || b.closest("#uiwin")) return; // the embedded UI's button is the UI's own (ui-face.js)
    const next = (wanted ?? (isDark() ? "dark" : "light")) === "dark" ? "light" : "dark";
    wanted = next;
    switchTheme(() => setTheme(next), b).then(() => { if (wanted === next) wanted = null; });
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { paint(); window.dispatchEvent(new CustomEvent("dotai-theme")); });
  paint();
}
