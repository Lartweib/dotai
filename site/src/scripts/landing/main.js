import { armBoot, flatPage, isFlat } from "./boot.js";
import { initTheme } from "./theme.js";
import { initInstall } from "./install.js";
import { initHero } from "./hero.js";
import { initSheets } from "./sheets.js";
import { initLayers } from "./layers.js";
import { initProblem } from "./problem.js";
import { initAgents } from "./agents.js";
import { initSafety } from "./safety.js";
import { initFlip } from "./flip.js";
import { initSignature } from "./signature.js";
import { initWhy } from "./why.js";
import { initMenu, initLang, initClose } from "./chrome.js";
import { keepFlags } from "./flags.js";
import "./ui-face.js";

armBoot();

/* Each part starts on its own: one that fails does not stop the others. A part that draws or hides something (the scenes, the hero drawing, the close) takes
 * the whole page back to its flat form (and the drawing parts after it do not start); one that only adds behaviour (the theme switch, the menu, the copy button) is logged and the page goes on. */
const run = (name, fn, shapesThePage) => {
  if (shapesThePage && isFlat()) return;
  try { fn(); } catch (err) {
    if (shapesThePage) flatPage(err, name); else console.error(`dotai: ${name} failed`, err);
  }
};

function boot() {
  run("flags", () => keepFlags(document.body, "pre, script, style, .flag, .s-nb, .uiwin"));
  run("theme", initTheme); run("menu", initMenu); run("language switch", initLang);
  run("close", initClose, true);
  run("install box", initInstall); run("signature", initSignature);
  run("hero", initHero, true); run("sheet tag", initSheets);
  run("problem", initProblem, true); run("layers", initLayers, true); run("agents", initAgents, true); run("safety", initSafety, true); run("two faces", initFlip, true);
  run("why", initWhy, true);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
