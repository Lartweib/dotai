import { $, $$, T } from "./util.js";
import { cmdHtml } from "./cmd.js";

/* ---- install command + copy ------------------------------------------------- */
const CMD = {
  unix: { p: "$", c: "curl -fsSL https://raw.githubusercontent.com/Lartweib/dotai/main/install.sh | sh" },
  win: { p: "PS>", c: "irm https://raw.githubusercontent.com/Lartweib/dotai/main/install.ps1 | iex" },
};
export function initInstall() { $$(".s-install").forEach(initInstallBox); }
function initInstallBox(box) {
  const cmdEl = $("[data-cmd]", box), copy = $("[data-copy]", box), status = $("[data-copy-status]", box);
  let os = /Win/i.test(navigator.userAgent) ? "win" : "unix";
  const paint = () => {
    cmdEl.innerHTML = cmdHtml(CMD[os].c, CMD[os].p);
    $$("[data-os]", box).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.os === os)));
  };
  $$("[data-os]", box).forEach((b) => b.addEventListener("click", () => { os = b.dataset.os; paint(); }));
  let timer;
  // The button is an icon: "Copy" is its name (aria-label) and its tooltip; once copied the icon becomes a check, the tooltip says so, and the live region announces it.
  const say = (state, text) => {
    copy.dataset.state = state; copy.dataset.tip = text; status.textContent = state ? text : "";
  };
  copy.addEventListener("click", async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(CMD[os].c); ok = true; } catch { /* fall back to a selection */ }
    if (!ok) { const r = document.createRange(); r.selectNodeContents(cmdEl); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    say(ok ? "copied" : "select", ok ? T.copied : T.selectCopy);
    clearTimeout(timer); timer = setTimeout(() => { say("", T.copy); }, 1800);
  });
  paint();
}
