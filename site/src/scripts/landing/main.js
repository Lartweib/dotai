import { initTheme } from "./theme.js";
import { initInstall } from "./install.js";
import { initHeroGraph } from "./hero-graph.js";
import { initLayers } from "./layers.js";
import { initHarnesses } from "./harnesses.js";
import { initSecurity } from "./security.js";
import { initFlip } from "./flip.js";
import { initSignature } from "./signature.js";
import { initWhy } from "./why.js";
import { initMenu, initLang, initClose } from "./chrome.js";
import { keepFlags } from "./flags.js";
import "./ui-face.js";

function boot() {
  keepFlags(document.body, "pre, script, style, .flag, .s-nb, .uiwin");
  initTheme();
  initMenu(); initLang(); initClose();
  initInstall(); initSignature();
  initHeroGraph();
  try { initLayers(); initHarnesses(); initSecurity(); initFlip(); } catch (e) { document.documentElement.classList.remove("js"); throw e; } // a scene that cannot play leaves the flat page
  initWhy();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
