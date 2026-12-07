/* The hero object of the second face: the real dotai UI, rebuilt from its own
   markup, CSS and strings (internal/server/web) with demo data. The helpers h,
   mount, sec, kv, op, lm, notice, actions, boardHead are the real ones; the
   boards read static demo state instead of the API. The UI starts in the page's
   theme and language and keeps both of its own from then on: nothing it does
   reaches the page (the header owns the page's theme, theme.js). */
import { DICT } from "./ui-dict.js";
import { isDark } from "./theme.js";
import { T } from "./util.js";
import { switchLocal, themeIcon } from "../theme-transition.js";

(() => {
"use strict";

/* ---- i18n (js/i18n.js) -------------------------------------------------- */
let L = /^en\b/i.test(document.documentElement.lang || "") ? "en" : "es";
const locale = () => L;
const fmtParam = (v) => (typeof v === "number" ? new Intl.NumberFormat(locale()).format(v) : String(v));
function t(key, params = {}, fallback) {
  let v = DICT[L][key] ?? DICT.en[key];
  if (v === undefined) return fallback !== undefined ? fallback : key;
  if (typeof v === "object") {
    const form = new Intl.PluralRules(locale()).select(Number(params.n) || 0);
    v = v[form] ?? v.other;
  }
  return v.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? fmtParam(params[k]) : m));
}
const lower = (s) => String(s).toLocaleLowerCase(locale());
const fmtDate = (d) => new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(d);
function fmtRelative(d) {
  const s = (d.getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  const a = Math.abs(s);
  if (a < 45) return rtf.format(0, "second");
  if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

/* ---- DOM helpers (js/dom.js, js/pathbreak.js) ----------------------------- */
const pathParts = (text) => String(text ?? "").split(/(?<=[/\\])/).filter((p) => p !== "").map((p) => ({ text: p, free: /\s/.test(p) }));
const isPathy = (text) => /[/\\]./.test(String(text ?? ""));
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  const pathText = typeof (props && props.class) === "string" && /(^|\s)t-path(\s|$)/.test(props.class);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "path" || (k === "text" && pathText)) setPath(el, v);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  append(el, kids);
  return el;
}
function setPath(el, text) {
  const s = String(text);
  if (!isPathy(s)) { el.textContent = s; return; }
  el.classList.add("pth");
  pathParts(s).forEach((p, i) => {
    if (i > 0) el.append(document.createElement("wbr"));
    el.append(p.free ? document.createTextNode(p.text) : h("span", { class: "part", text: p.text }));
  });
}
function append(el, kids) {
  for (const kid of kids) {
    if (kid === undefined || kid === null || kid === false) continue;
    if (Array.isArray(kid)) append(el, kid);
    else el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
}
function mount(el, ...kids) { el.replaceChildren(); append(el, kids); }
const svgNS = "http://www.w3.org/2000/svg";
const iconPaths = {
  chev: "M6 9l6 6 6-6",
  warn: "M12 3.5L21.5 20h-19z M12 10v4.5 M12 17.25v.25",
  plus: "M8 3.5 V12.5 M3.5 8 H12.5",
  sun: "M8 5.25 A2.75 2.75 0 1 0 8 10.75 A2.75 2.75 0 1 0 8 5.25 M8 1.75 V3 M8 13 V14.25 M1.75 8 H3 M13 8 H14.25 M3.6 3.6 L4.45 4.45 M11.55 11.55 L12.4 12.4 M3.6 12.4 L4.45 11.55 M11.55 4.45 L12.4 3.6",
  moon: "M12.9 9.6 A5.25 5.25 0 1 1 6.4 3.1 A4.25 4.25 0 0 0 12.9 9.6 Z",
};
function icon(name, size = 18) {
  const s = document.createElementNS(svgNS, "svg");
  const box = size === 16 ? 16 : 24;
  s.setAttribute("width", size); s.setAttribute("height", size);
  s.setAttribute("viewBox", `0 0 ${box} ${box}`);
  s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", box === 16 ? "1.25" : "1.5");
  s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(svgNS, "path");
  p.setAttribute("d", iconPaths[name] || ""); s.append(p);
  return s;
}
const hint = (text) => h("p", { class: "hint", text });
function sec(title, hintText, ...body) {
  return h("section", { class: "sec" }, h("h2", { text: title }), h("div", { class: "sc" }, hintText ? hint(hintText) : null, ...body));
}
function kv(pairs) {
  return h("dl", { class: "kv" }, pairs.filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v, mono]) =>
    [h("dt", { text: k }), typeof v === "string" && mono ? h("dd", { class: "mono", path: v }) : h("dd", { class: mono ? "mono" : null }, v)]));
}
function op(action, path, note, why) {
  return h("li", { class: "op" }, h("span", { class: "tag", "data-a": action, text: t("action." + action) }), h("span", { class: "p", path }),
    note ? h("span", { class: "n", text: note }) : null, why ? h("span", { class: "why", text: why }) : null);
}
function tech(detail) {
  return detail ? h("details", { class: "tech" }, h("summary", { text: t("common.tech") }), h("p", { class: "mono-text", text: detail })) : null;
}
function warning(code, text, detail) {
  return h("li", { class: "wn" }, icon("warn", 16), h("span", { class: "wt" }, code ? h("span", { class: "label", text: t("code." + code, {}, code) }) : null, text ? h("span", { class: "msg", text }) : null, tech(detail)));
}
function notice(kind, text, detail, extra) {
  return h("div", { class: "notice " + (kind || ""), role: kind === "bad" ? "alert" : "status" }, h("span", { class: "msg", text }), extra ? h("span", { class: "nd", text: extra }) : null, tech(detail));
}
function actions(buttons, note) {
  return h("div", { class: "actions" }, h("div", { class: "btns" }, buttons), note ? h("p", { class: "help", text: note }) : null);
}
function layerHue(name) {
  if (name === "base") return "2";
  let n = 0;
  for (const c of name || "") n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return String([0, 1, 3, 4][n % 4]);
}
const lm = (name) => h("span", { class: "lm", "data-h": layerHue(name), text: name });
const sections = { tree: "installed", plan: "installed", add: "packs", new: "packs", update: "packs" };
function boardHead(id) {
  const kicker = t("nav." + (sections[id] || id));
  return h("header", { class: "boardhead" }, kicker !== t(id + ".title") ? h("p", { class: "kicker", text: kicker }) : null,
    h("h1", { class: "h-board", id: "ui-" + id + "-h", text: t(id + ".title") }), h("p", { class: "lead", text: t(id + ".lead") }));
}
function menu(label, items) {
  const el = h("details", { class: "menu" }, h("summary", { class: "btn", "aria-label": label }, label), h("div", { class: "menu-list" }, items));
  return el;
}
const harnessName = (id) => (id ? t("harness." + id) : t("common.tools"));

/* ---- demo data -------------------------------------------------------------- */
const MIN = 60000;
/* The demo pack is the page's own example (my-pack, the variants personal and work, the profile web), so the interface agrees with the copy around it and with the terminal beside it. */
const VA = T.variantA, VB = T.variantB;
const PACK = {
  name: T.pack, version: "0.1.0", path: "~/projects/" + T.pack, id: "local/" + T.pack, engine: ">=0.1.0", rulesync: "43.12.0",
  harnesses: ["claudecode", "antigravity-cli", "opencode"], variants: [VA, VB], defaultVariant: VA,
  profile: { name: "web", description: "Web projects with a JavaScript toolchain.", hints: ["package.json"] },
};
const LAYERS = {
  base: { path: "base", contents: { rules: ["overview"], skills: ["commit-message"], subagents: ["reviewer"], permissions: true, settings: ["claudecode", "opencode", "antigravity-cli"], tools: ["hello.sh", "hello.ps1"] } },
  variants: [
    { name: VA, path: "variants/" + VA, contents: { rules: [VA] } },
    { name: VB, path: "variants/" + VB, contents: { rules: [VB], subagents: ["reviewer"], permissions: true, settings: ["claudecode"] } },
  ],
  web: { name: "web", path: "profiles/web", contents: { rules: ["web"] } },
};
const ISO = { claudecode: "~/.dotai/isolated/claude", "antigravity-cli": "~/.dotai/isolated/gemini", opencode: "~/.dotai/isolated/opencode" };
const REP = { claudecode: "~/.claude", "antigravity-cli": "~/.gemini", opencode: "~/.config/opencode" };
const SKILLS = ["commit-message", "dotai-profiles"];
const hookKey = 'hooks.SessionStart[startup]: "~/.local/bin/dotai" onboarding hook --harness claudecode';
function filesOf(id, variant, mode) {
  const iso = mode === "isolated";
  const rule = variant + ".md";
  if (id === "claudecode") return [["CLAUDE.md"], ["agents/reviewer.md"], ["rules/" + rule], ["settings.json", t("plan.keys", { list: ["$schema", "claudeMdExcludes", hookKey, "model", "permissions"].join(", ") })], ...SKILLS.map((s) => ["skills/" + s + "/SKILL.md"])];
  if (id === "antigravity-cli") return [["GEMINI.md"], ["antigravity-cli/settings.json"], ["config/agents/reviewer.md"], ["config/hooks.json"], ["config/rules/" + rule], ...SKILLS.map((s) => ["config/skills/" + s + "/SKILL.md"])];
  const p = iso ? "config/opencode/" : "";
  return [[p + "AGENTS.md"], [p + "agents/reviewer.md"], [p + "memories/" + rule], [p + "opencode.jsonc"], [p + "plugins/rulesync-hooks.js"], ...SKILLS.map((s) => [p + "skills/" + s + "/SKILL.md"])];
}
const dirOf = (id, mode) => (mode === "isolated" ? ISO : REP)[id];
const TOOLS = ["~/.dotai/tools/hello.ps1", "~/.dotai/tools/hello.sh"];
const isoTargets = (variant, harnesses = PACK.harnesses) => [...harnesses.flatMap((id) => filesOf(id, variant, "isolated").map(([p]) => dirOf(id, "isolated") + "/" + p)), ...TOOLS];
const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.(\d{3})Z$/, ".$1Z");

const S = {
  variant: VB, mode: "isolated", harnesses: new Set(PACK.harnesses),
  inst: null, // { variant, mode, at, harnesses }
  backups: [{ id: stamp(new Date(Date.now() - 5 * MIN)) + "_apply", op: "apply", project: "~/projects/demo-app", at: new Date(Date.now() - 5 * MIN), targets: [] }],
  sel: null,
};
S.backups[0].targets = [".claude/rules/web.md", ".claude/skills/hello/hooks/hooks.json", ".claude/skills/hello/hooks/register.js", ".agents/rules/web.md", ".opencode/memories/web.md", ".git/info/exclude"].map((x) => "~/projects/demo-app/" + x);

/* ---- shell ------------------------------------------------------------------- */
const el = {};
let board = "home";
let arg = "";
const navItems = ["home", "packs", "installed", "repos", "backups", "doctor"];
const navOf = { home: "home", packs: "packs", plan: "installed", done: "installed", installed: "installed", repos: "repos", backups: "backups", doctor: "doctor" };
// The sidebar counts what the list beside it lists. The demo's states are drawn ahead and swapped, so each one remembers its count (`navN`)
// and the sidebar shows the count and the board of the state on screen (`navShown`), as the real UI does after each load.
const navN = {};
let navShown = null;
const counts = () => ({ packs: 1, repos: 1, backups: navShown ? navShown.n : S.backups.length });
function renderNav() {
  const cur = navOf[navShown ? navShown.b : board];
  const c = counts();
  mount(el.nav, navItems.map((id) => h("li", {}, h("a", { class: "nav-e", href: "#/" + id, "data-go": id, "aria-current": id === cur ? "page" : null },
    h("span", { class: "nl", text: t("nav." + id) }), c[id] ? h("span", { class: "n", text: String(c[id]), "aria-label": t("nav.count." + id, { n: c[id] }) }) : null))));
}
// The UI's theme is its own: it starts as the page's and is then independent. It lives on the UI face (`data-ui-theme`, see tokens.css),
// so it never touches the page's `data-theme` or the shared `starlight-theme` key; the site header owns the page's (theme.js).
let isDarkUI = isDark();
const dark = () => isDarkUI;
function paintTheme() {
  document.querySelector("#uiwin")?.closest(".fl-ui")?.setAttribute("data-ui-theme", dark() ? "dark" : "light");
  document.querySelectorAll("#uiwin [data-theme-btn]").forEach((b) => {
    b.setAttribute("aria-label", t(dark() ? "shell.toLight" : "shell.toDark")); b.title = b.getAttribute("aria-label");
    themeIcon(b, dark());
  });
}
function paintShell() {
  document.getElementById("uiwin").lang = L; // the language of the UI alone: the page's `lang` is not touched
  el.brand.setAttribute("aria-label", t("shell.brand"));
  el.side.setAttribute("aria-label", t("shell.sections"));
  el.langs.setAttribute("aria-label", t("shell.language"));
  mount(el.langs, [["en", "EN", "English"], ["es", "ES", "Español"]].map(([id, short, name]) =>
    h("button", { class: "lang", type: "button", lang: id, title: name, "aria-pressed": String(id === L), text: short, onclick: () => { if (id === L) return; L = id; dropLayers(); paintShell(); renderNav(); draw(); } })));
  paintTheme();
}

const boards = { home, packs, plan, done, installed, repos, backups, doctor };
function go(name, a = "") {
  board = name; arg = a;
  renderNav();
  el.view.className = "view";
  draw();
}
function draw() {
  boards[board]();
  el.view.setAttribute("aria-labelledby", "ui-" + board + "-h");
  window.dispatchEvent(new CustomEvent("dotai-ui-draw", { detail: board }));
}
function link(cls, text, to, a, extra) {
  return h("a", { class: cls, href: "#/" + to, "data-go": to, "data-arg": a || null, ...(extra || {}) }, ...(Array.isArray(text) ? text : [text]));
}

/* ---- Home (js/home.js) ------------------------------------------------------- */
const list = (keys) => h("ul", { class: "facts" }, keys.map((k) => h("li", { text: t(k) })));
const fold = (title, ...body) => h("details", { class: "fold" }, h("summary", { text: title }), h("div", { class: "fold-body" }, ...body));
const level = (mark, key) => h("li", { class: "level" }, h("span", { class: "level-head" }, lm(mark), h("b", { text: t(key) })), h("span", { class: "help", text: t(key + "Body") }));
const SKILL_EXCERPT = [
  "# Set up this repository with the profiles of " + T.pack, "",
  "dotai generated this skill from the manifest of the pack " + T.pack + " 0.1.0, and `dotai install` writes it again. dotai never picks a profile: you propose, the user approves, and `dotai apply` writes.", "",
  "## Procedure", "",
  "1. Use only the profiles listed below, by their names. Never invent one.",
  "2. When `.dotai/state.json` exists at the top of the repository, profiles were applied already: follow \"Profiles applied\" below instead.",
  "3. Look at the working tree, tracked and untracked files, without `.git/` and `.dotai/`. When it holds nothing besides a README, a license or ignore files, the repository is empty: ask the user what the project will be, and propose profiles from the answers.",
].join("\n") + "\n…";
function home() {
  const pane = h("div", { class: "detail solo" });
  mount(el.view, boardHead("home"), pane);
  const harnesses = PACK.harnesses.map(harnessName);
  const next = S.inst ? ["installed", "home.next.installed"] : ["packs", "home.next.install"];
  mount(pane, h("div", { class: "col wide" },
    sec(t("home.flow"), t("home.flowHint"),
      h("ol", { class: "steps" }, ["1", "2", "3", "4"].map((n) => h("li", { text: t("home.flow." + n) }))),
      actions([link("btn primary", t(next[1]), next[0])], t(next[1] + "Note")),
      h("div", { class: "stack" }, h("p", { class: "h-sub", text: t("home.onboarding.dotai", { name: PACK.name }) }), h("pre", { class: "src", text: SKILL_EXCERPT }), h("p", { class: "hint", text: t("home.onboarding.author") }))),
    sec(t("home.supports"), "", h("p", { class: "body", text: t("home.supportsBody", { list: harnesses.join(", ") }) }), list(["home.supports.1", "home.supports.2", "home.supports.3"])),
    sec(t("home.not"), "", list(["home.not.1", "home.not.2", "home.not.3"])),
    sec(t("home.more"), "",
      fold(t("home.scopes"), h("dl", { class: "kv" }, h("dt", { text: t("home.scope.user") }), h("dd", { text: t("home.scope.userBody") }), h("dt", { text: t("home.scope.project") }), h("dd", { text: t("home.scope.projectBody") }))),
      fold(t("home.modes"), h("dl", { class: "kv" }, h("dt", { text: t("mode.isolated") }), h("dd", { text: t("mode.isolatedDesc") }), h("dt", { text: t("mode.replace") }), h("dd", { text: t("mode.replaceDesc") })), h("p", { class: "hint", text: t("home.modes.shared") })),
      fold(t("home.render"), h("dl", { class: "kv" }, h("dt", { text: "rulesync" }), h("dd", { text: t("home.render.rulesync") }), h("dt", { text: "dotai" }), h("dd", { text: t("home.render.dotai") }))),
      fold(t("home.levels"), h("p", { class: "hint", text: t("home.levelsHint") }), h("ol", { class: "levels" }, level("base", "home.level.base"), level("variant", "home.level.variant"), level("web", "home.level.profile"), level("hello", "home.level.mod")), h("p", { class: "body", text: t("home.merge") }), list(["home.merge.1", "home.merge.2", "home.merge.3"])),
      fold(t("home.example"), h("p", { class: "hint", text: t("home.exampleHint", { v: VB }) }), h("ul", { class: "facts" }, h("li", {}, lm("base"), " ", t("home.example.base")), h("li", {}, lm(VB), " ", t("home.example.tmux", { v: VB })), h("li", {}, lm("web"), " ", t("home.example.web"))), h("p", { class: "body", text: t("home.example.result", { v: VB }) })))));
}

/* ---- Packs (js/packs.js) ------------------------------------------------------ */
const types = ["rules", "skills", "subagents", "commands", "mcpServers", "hooks", "permissions", "settings", "tools", "mods"];
function layerBody(l, head) {
  const c = l.contents;
  const pairs = types.map((k) => {
    const v = c[k];
    if (v === true) return [t("type." + k), t("packs.included")];
    if (!Array.isArray(v) || v.length === 0) return null;
    if (k === "settings") return [t("type." + k), v.map(harnessName).join(", ")];
    return [t("type." + k), h("span", { class: "chips" }, v.map((x) => h("span", { class: "chip", text: x })))];
  }).filter(Boolean);
  return h("div", { class: "layer" }, h("div", { class: "layer-head" }, head), pairs.length ? kv(pairs) : h("p", { class: "quietp", text: t("packs.emptyLayer") }), h("p", { class: "src-path", text: t("packs.inFolder", { path: l.path + "/" }) }));
}
function packs() {
  const lst = h("section", { class: "listpane", "aria-label": t("packs.listLabel") });
  const detail = h("section", { class: "detail", "aria-label": t("packs.detailLabel") });
  mount(el.view, boardHead("packs"), lst, detail);
  const on = !!S.inst;
  mount(lst,
    h("div", { class: "listhead stack" }, h("span", { class: "t-meta", text: t("packs.known", { n: 1 }) }),
      h("div", { class: "listadd" }, h("button", { class: "btn quiet sm", type: "button" }, icon("plus", 16), t("packs.create")), h("button", { class: "btn quiet sm", type: "button" }, icon("plus", 16), t("packs.add")))),
    h("ul", { class: "rows gap" }, h("li", {}, h("button", { class: "rowbtn tall", type: "button", "aria-pressed": "true" },
      h("span", { class: "lead-dot" }, h("span", { class: on ? "dot on" : "dot" })),
      h("span", { class: "main" }, h("span", { class: "title" }, h("b", { text: PACK.name }), h("span", { class: "t-meta mono", text: PACK.version })),
        h("span", { class: "srcline" }, h("span", { class: "mono id", path: PACK.id }))),
      h("span", { class: "side-mark" }, on ? h("span", { class: "pill sm you", text: t("packs.installed") }) : null)))));
  const s = S.inst;
  const intro = h("div", { class: "col intro" },
    h("div", { class: "meta" },
      on ? h("span", { class: "pill you", text: t("packs.installedMode", { mode: lower(t("mode." + s.mode)) }) }) : h("span", { class: "pill state", text: t("packs.notInstalled") }),
      on ? h("span", { class: "t-meta", text: t("packs.installedSince", { variant: s.variant, date: fmtDate(s.at) }) }) : null),
    h("h2", { class: "h-page" }, PACK.name + " ", h("span", { class: "ver", text: PACK.version })),
    h("p", { class: "caps" }, h("span", { class: "t-path", text: PACK.path }), h("span", { class: "t-meta", text: t("packs.engine", { v: PACK.engine }) }), h("span", { class: "t-meta", text: t("packs.rulesync", { v: PACK.rulesync }) })),
    h("dl", { class: "kv origin" }, h("dt", { text: t("packs.identity") }), h("dd", { class: "mono", path: PACK.id }), h("dt", { text: t("packs.source") }), h("dd", { text: t("packs.localSource") })),
    actions([link("btn primary", t(on ? "packs.reinstall" : "packs.planInstall"), "plan"), link("btn", t("packs.seeFiles"), "installed"), menu(t("packs.more"), [h("button", { class: "menu-item", type: "button", text: t("packs.copy") }), h("button", { class: "menu-item", type: "button", text: t("packs.removeAsk") })])], t("packs.planNote")));
  const gives = [t("packs.hl.source", { list: PACK.harnesses.map(harnessName).join(", ") }), t("packs.hl.variants", { n: PACK.variants.length, list: PACK.variants.join(", ") }), t("packs.hl.profiles", { n: 1, list: "web" }), t("packs.hl.mods", { n: 1, list: "hello" }), t("packs.hl.onboardingDotai"), t("packs.hl.isolated")];
  mount(detail, intro, h("div", { class: "col" },
    sec(t("packs.gives"), "", h("ul", { class: "facts" }, gives.map((x) => h("li", { text: x })))),
    sec(t("packs.harnesses"), t("packs.harnessesAll"), h("ul", { class: "fls" }, PACK.harnesses.map((id) => h("li", { class: "fl" }, h("span", { class: "name", text: harnessName(id) }), h("span", { class: "id", text: id })))), hint(t("hint.harness"))),
    h("div", { class: "lanes" },
      sec(t("packs.base"), t("hint.base"), layerBody(LAYERS.base, [lm("base"), h("span", { class: "t-meta", text: t("packs.userScope") })])),
      sec(t("packs.variants"), t("hint.variant"), h("div", { class: "layers" }, LAYERS.variants.map((l) => layerBody(l, [lm(l.name), l.name === PACK.defaultVariant ? h("span", { class: "pill sm state", text: t("packs.default") }) : null, on && s.variant === l.name ? h("span", { class: "pill sm you", text: t("packs.installed") }) : null, l.name === "shared" ? h("span", { class: "t-meta", text: t("packs.sharedSkills") }) : null])))),
      sec(t("packs.profiles"), t("hint.profile"), h("div", { class: "layers" }, layerBody(LAYERS.web, [lm("web"), h("span", { class: "authored" }, h("span", { class: "by", text: t("packs.fromPack") }), PACK.profile.description), h("span", { class: "t-meta full", text: t("packs.hints", { list: "package.json" }) })]))),
      sec(t("packs.modsTitle"), t("hint.mod"), h("ul", { class: "fls" }, h("li", { class: "fl" }, h("span", { class: "name mono", text: "hello" }), h("span", { class: "t-meta", text: t("packs.namedBy", { list: "web" }) })))))));
}

/* ---- Plan (js/plan.js) ------------------------------------------------------------ */
function planModel() {
  const harnesses = PACK.harnesses.filter((id) => S.harnesses.has(id));
  const groups = harnesses.map((id) => ({ id, name: harnessName(id), dir: dirOf(id, S.mode), rows: filesOf(id, S.variant, S.mode) }));
  const tools = S.mode === "isolated" ? TOOLS.map((x) => [x]) : [];
  return { harnesses, groups, tools, n: groups.reduce((n, g) => n + g.rows.length, 0) + tools.length };
}
function plan() {
  const pane = h("div", { class: "detail solo" });
  mount(el.view, boardHead("plan"), pane);
  const m = planModel();
  const roots = m.groups.map((g) => g.dir).join(", ");
  const go1 = h("button", { class: "btn primary", type: "button", text: t("plan.install"), "data-act": "install" });
  const draw2 = () => { plan(); };
  const harnessStep = h("fieldset", { class: "field" }, h("legend", { class: "label", text: t("plan.harnesses") }), hint(t("hint.harnessPick")),
    h("div", { class: "stack tight" }, PACK.harnesses.map((id) => {
      const box = h("input", { type: "checkbox", id: "ui-plan-h-" + id }); box.checked = S.harnesses.has(id);
      if (S.harnesses.size === 1 && box.checked) box.disabled = true;
      box.addEventListener("change", () => { box.checked ? S.harnesses.add(id) : S.harnesses.delete(id); draw2(); });
      return h("div", {}, h("label", { class: "check", for: "ui-plan-h-" + id }, box, h("span", { class: "check-text", text: harnessName(id) }), h("span", { class: "mono", text: " " + id })));
    })));
  const variantStep = h("fieldset", { class: "field" }, h("legend", { class: "label", text: t("plan.variant") }), hint(t("hint.variant")),
    h("div", { class: "tabs", role: "radiogroup", "aria-label": t("plan.variant") }, PACK.variants.map((v) =>
      h("button", { class: "btn sm", type: "button", role: "radio", "aria-checked": String(v === S.variant), "aria-selected": String(v === S.variant), onclick: () => { S.variant = v; draw2(); }, text: v }))));
  const modeStep = h("fieldset", { class: "field" }, h("legend", { class: "label", text: t("plan.mode") }),
    h("div", { class: "modes" }, ["isolated", "replace"].map((id) => {
      const input = h("input", { type: "radio", name: "ui-mode", value: id, onchange: () => { S.mode = id; draw2(); } }); input.checked = id === S.mode;
      return h("label", { class: "mode", "data-on": String(id === S.mode) }, input, h("span", {}, h("b", { text: t("mode." + id) }), h("span", { text: t("mode." + id + "Desc") })));
    })));
  const sectionsEl = [...m.groups.map((g) => sec(g.name, "", h("p", { class: "t-path", text: g.dir }),
    h("ul", { class: "list" }, g.rows.map(([p, why]) => op("create", p, "", why))))),
    m.tools.length ? sec(t("common.tools"), "", h("ul", { class: "list" }, m.tools.map(([p]) => op("create", p)))) : null];
  const warn = S.mode === "isolated" && S.harnesses.has("claudecode") ? h("ul", { class: "list" }, warning("relogin", t("plan.relogin", { n: 1, list: "Claude Code" }))) : h("p", { class: "quietp", text: t("plan.noWarnings") });
  const backupsDir = "~/.dotai/backups";
  mount(pane,
    h("div", { class: "col wide intro" },
      h("p", { class: "meta" }, h("a", { class: "t-meta", href: "#/packs", "data-go": "packs", text: PACK.name + " " + PACK.version }), h("span", { class: "pill sm state", text: t("plan.nothingYet") })),
      h("h2", { class: "h-page", text: t("plan.headingVariant", { name: PACK.name, variant: S.variant }) }),
      h("p", { class: "meta" }, lm(S.variant), h("span", { class: "t-meta", text: m.harnesses.map(harnessName).join(", ") }))),
    h("div", { class: "col wide form" }, variantStep, modeStep, harnessStep),
    h("div", { class: "col wide" },
      h("p", { class: "summary", text: t("plan.count.create", { n: m.n }) }),
      sectionsEl,
      sec(t("plan.warnings"), "", warn),
      sec(t("plan.backup"), t("hint.backup"), h("div", { class: "well" }, h("p", { class: "t-path ink", text: backupsDir + "/<time>_install" }), h("p", { class: "body", text: t(S.mode === "replace" ? "plan.backupReplace" : "plan.backupIsolated") })), h("p", { class: "help", text: t("plan.backupId") })),
      h("div", { class: "confirmbar" }, actions([go1, link("btn quiet", t("common.cancel"), "packs")], ""), h("p", { class: "help", text: t("plan.willWrite", { roots }) }), h("div", { class: "out" }))));
  go1.addEventListener("click", () => doInstall(go1));
}
/* The page plays the UI by scroll, so it needs the same actions without waiting: while `FAST` is on, what the UI would do after a pause happens at once. */
let FAST = false;
const later = (fn, ms) => (FAST ? fn() : setTimeout(fn, ms));
function doInstall(btn) {
  if (btn.disabled) return;
  btn.disabled = true;
  const out = el.view.querySelector(".confirmbar .out");
  if (out) mount(out, h("p", { class: "busy", role: "status", text: t("plan.installing") }));
  later(() => { finishInstall(); go("done"); }, 900);
}
function finishInstall() {
  const at = new Date();
  const m = planModel();
  S.inst = { variant: S.variant, mode: S.mode, at, harnesses: m.harnesses };
  const tg = S.mode === "isolated" ? isoTargets(S.variant, m.harnesses) : m.groups.flatMap((g) => g.rows.map(([p]) => g.dir + "/" + p));
  S.backups.unshift({ id: stamp(at) + "_install", op: "install", at, variant: S.variant, mode: S.mode, harnesses: m.harnesses, targets: tg.slice().sort() });
  S.sel = S.backups[0].id;
}
/* The three steps the page plays on the UI face, in sync with the terminal: the plan, the install, the restore preview. */
function resetState() { S.inst = null; S.backups = S.backups.filter((b) => b.op === "apply"); S.sel = null; S.variant = VB; S.mode = "isolated"; S.harnesses = new Set(PACK.harnesses); }
function stepTo(n) {
  const sc = document.getElementById("ui-scroll");
  resetState();
  if (n === 0) { go("plan"); if (sc) sc.scrollTop = 0; return; }
  finishInstall();
  if (n === 1) { go("done"); if (sc) sc.scrollTop = 0; return; }
  go("backups");
  const b = el.view.querySelector(".detail .btn.primary");
  if (b) b.click();
  // bring the restore preview into view
  const tgt = el.view.querySelector(".detail .sec:last-child");
  if (sc && tgt) { const top = tgt.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 16; sc.scrollTo({ top, behavior: "smooth" }); }
}
/* One named state of the demo, drawn from scratch: the page's pointer walks through them in order, packs > plan > done > backups > preview > restored. */
function scene(name) {
  const sc = document.getElementById("ui-scroll");
  FAST = true; navShown = null;
  try {
    resetState();
    if (name === "packs") go("packs");
    else if (name === "plan") go("plan");
    else if (name === "done") { finishInstall(); go("done"); }
    else {
      finishInstall(); go("backups");
      const pv = el.view.querySelector(".detail .btn.primary");
      if (name !== "backups" && pv) pv.click();
      if (name === "restored") { const go2 = el.view.querySelector(".detail .btn.primary"); if (go2) go2.click(); }
    }
  } finally { FAST = false; }
  if (sc) sc.scrollTop = 0;
  navN[name] = { n: S.backups.length, b: board };
  built = name; touched = false;
}
let built = "", touched = false;
/* The states the page plays are drawn once, ahead of time, and kept as detached nodes. The scroll then swaps one for another (a handful of nodes moved)
   and never builds a board on the beat, which is what made the scrub stutter. `live` draws the real one, with its handlers, once the UI is yours. */
let lays = {};
const scroller = () => document.getElementById("ui-scroll");
const liveWrap = () => scroller().querySelector(":scope > .wrap:not(.ui-lay)");
/* Each state is a copy of the board, laid out once and kept in the window on top of one another; only one shows (visibility), so a swap costs no layout. */
function layer(name) {
  if (lays[name]) return lays[name];
  scene(name);
  const c = liveWrap().cloneNode(true);
  c.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  c.classList.add("ui-lay"); c.setAttribute("aria-hidden", "true"); c.inert = true;
  scroller().appendChild(c);
  return (lays[name] = c);
}
function show(name) {
  const l = layer(name);
  Object.values(lays).forEach((e) => e.classList.toggle("is-on", e === l));
  liveWrap().classList.add("ui-off");
  if (navShown !== navN[name]) { navShown = navN[name]; renderNav(); }  return l;
}
function warm(names, then) {
  const run = (i) => { if (i >= names.length) { then && then(); return; } layer(names[i]); setTimeout(() => run(i + 1), 0); };
  run(0);
}
function live(name) {
  if (built !== name || touched) scene(name); // the last state drawn is already the live one, unless it was used or another was drawn since
  Object.values(lays).forEach((e) => e.classList.remove("is-on"));
  liveWrap().classList.remove("ui-off");
  if (navShown !== null) { navShown = null; renderNav(); }
}
function dropLayers() { Object.values(lays).forEach((e) => e.remove()); lays = {}; }
function done() {
  const pane = h("div", { class: "detail solo" });
  mount(el.view, boardHead("plan"), pane);
  const b = S.backups.find((x) => x.op === "install");
  mount(pane, h("div", { class: "col wide intro" },
    h("p", { class: "meta" }, h("a", { class: "t-meta", href: "#/packs", "data-go": "packs", text: PACK.name + " " + PACK.version }), h("span", { class: "pill sm you", text: t("packs.installed") })),
    h("h2", { class: "h-page", text: t("plan.doneTitle", { name: PACK.name }) }),
    notice("good", b ? t("plan.doneBackup", { id: b.id }) : t("plan.doneNothing")),
    actions([link("btn primary", t("packs.seeFiles"), "installed"), link("btn", t("nav.backups"), "backups"), link("btn quiet", t("nav.packs"), "packs")])));
}

/* ---- Installed (js/installed.js) ---------------------------------------------------------- */
function installed() {
  const pane = h("div", { class: "detail solo" });
  mount(el.view, boardHead("installed"), pane);
  const s = S.inst;
  const home = h("div", { class: "stack" });
  const undo = h("div", { class: "out" });
  if (s) {
    mount(home,
      h("div", { class: "meta" }, h("span", { class: "dot on" }), h("span", { class: "pill you", text: t("packs.installedMode", { mode: lower(t("mode." + s.mode)) }) }), h("span", { class: "t-meta", text: fmtRelative(s.at) })),
      h("h2", { class: "h-page" }, PACK.name + " ", h("span", { class: "ver", text: PACK.version })),
      kv([[t("installed.k.variant"), s.variant], [t("installed.k.mode"), t("mode." + s.mode)], [t("installed.k.harnesses"), s.harnesses.map(harnessName).join(", ")], [t("installed.k.when"), fmtDate(s.at)], [t("installed.k.pack"), PACK.path, true]]),
      actions([link("btn primary", t("installed.reinstall"), "plan"), link("btn", t("packs.seeFiles"), "installed"), h("button", { class: "btn", type: "button", text: t("installed.uninstall"), onclick: () => restorePreview(undo, "home") })], t("installed.uninstallNote")), undo);
  } else {
    mount(home, h("h2", { class: "h-detail", text: t("installed.noneTitle") }), h("p", { class: "body", text: t("installed.noneBody") }),
      h("ul", { class: "fls" }, h("li", { class: "fl" }, h("span", { class: "name", text: PACK.name + " " + PACK.version }), h("span", { class: "t-path", text: PACK.path }), link("btn sm primary end", t("packs.planInstall"), "plan"))));
  }
  mount(pane, h("div", { class: "col wide" }, sec(t("installed.homeSec"), "", home),
    sec(t("installed.reposSec"), "", h("p", { class: "body" }, t("installed.reposSome", { n: 1 }), " ", link("", t("installed.reposLink"), "repos")))));
}

/* ---- Repositories (js/repos.js) -------------------------------------------------------------- */
function repos() {
  const pane = h("div", { class: "detail solo" });
  mount(el.view, boardHead("repos"), pane);
  const out = h("div", { class: "out" });
  const ap = S.backups.find((b) => b.op === "apply");
  mount(pane, h("div", { class: "col wide" },
    sec(t("repos.listSec"), t("repos.appliedHint"), h("ul", { class: "repos" }, h("li", { class: "repo" },
      h("div", { class: "repo-main" }, h("div", { class: "title" }, h("b", { text: "demo-app" }), h("span", { class: "t-meta", text: PACK.name }), lm("web"), h("span", { class: "t-meta", text: t("repos.lastApplied", { when: fmtRelative(ap ? ap.at : new Date()) }) })), h("span", { class: "t-path", text: "~/projects/demo-app" })),
      h("div", { class: "btns" }, h("button", { class: "btn sm", type: "button", text: t("repos.open") }), h("button", { class: "btn sm", type: "button", text: t("repos.restorePreview"), onclick: () => restorePreview(out, "project") })), out))),
    h("details", { class: "fold manual" }, h("summary", { text: t("repos.byHand") }), h("div", { class: "fold-body" }, h("p", { class: "help", text: t("repos.byHandNote") })))));
}

/* ---- Backups (js/backups.js, js/flows.js) ------------------------------------------------------ */
const opName = (o) => t("backups.op." + o, {}, o);
const baseName = (p) => p.split(/[\\/]/).filter(Boolean).pop() || p;
function restorePreview(area, kind, after) {
  const b = kind === "home" ? S.backups.find((x) => x.op === "install" && !x.restored) : S.backups.find((x) => x.op === "apply" && !x.restored);
  if (!b) return;
  const rows = kind === "home" ? b.targets.slice(0, 6).map((x) => op("remove", x)) : b.targets.filter((x) => !x.endsWith("exclude")).map((x) => op("remove", x.replace("~/projects/demo-app/", ""))).concat(op("replace", "~/projects/demo-app/.git/info/exclude", t("restore.excludeLeaves")));
  const go2 = h("button", { class: "btn primary", type: "button", text: t(kind === "home" ? "restore.go" : "restore.goProject") });
  const out = h("div", { class: "out" });
  go2.addEventListener("click", () => {
    go2.disabled = true; mount(out, h("p", { class: "busy", role: "status", text: t("restore.running") }));
    later(() => {
      b.restored = true; if (kind === "home") S.inst = null;
      const nb = { id: stamp(new Date()) + "_restore", op: "restore", at: new Date(), targets: b.targets.slice(), project: kind === "home" ? "" : b.project };
      S.backups.unshift(nb);
      renderNav(); if (after) after();
      mount(area, notice("good", t("restore.done", { id: nb.id })), actions([h("button", { class: "btn", type: "button", onclick: () => draw(), text: t("common.showAgain") })]));
    }, 800);
  });
  mount(area, h("div", { class: "stack" }, h("p", { class: "body", text: kind === "home" ? t("restore.homeLeadNone", { n: 1 }) : t("restore.projectLead") }),
    h("ul", { class: "list" }, rows, kind === "home" && b.targets.length > 6 ? h("li", { class: "quietp", text: "+ " + (b.targets.length - 6) + " …" }) : null),
    actions([go2], kind === "home" ? t("restore.homeSays") : t("restore.projectSays", { path: "~/projects/demo-app" })), out));
}
function backups() {
  const lst = h("section", { class: "listpane", "aria-label": t("backups.listLabel") });
  const detail = h("section", { class: "detail", "aria-label": t("backups.detailLabel") });
  mount(el.view, boardHead("backups"), lst, detail);
  let groups, all, headId, cur;
  // what the list lists, read again from the state: at first, and after a restore adds its own backup
  const load = () => {
    const homeItems = S.backups.filter((b) => !b.project);
    const projItems = S.backups.filter((b) => b.project);
    groups = [{ scope: "home", label: t("backups.home"), items: homeItems }, projItems.length ? { scope: "project", label: projItems[0].project, project: projItems[0].project, items: projItems } : null].filter(Boolean);
    all = groups.flatMap((g) => g.items.map((b) => ({ b, g })));
    const live = S.inst && homeItems.find((b) => b.op === "install" && !b.restored);
    headId = live ? live.id : null;
  };
  load();
  cur = all.find((x) => x.b.id === S.sel) || all[0];
  const named = (b) => b.op === "install" || b.op === "restore" && !b.project ? PACK : null;
  const title = (b, g) => (b.op === "install" ? t("backups.titleNamed", { op: opName(b.op), name: PACK.name }) : g.project ? t("backups.titleIn", { op: opName(b.op), name: baseName(g.project) }) : opName(b.op));
  const badge = (b, headId) => (b.restored ? t("backups.restored") : b.id === headId ? t("backups.current") : "");
  const paintList = () => {
    mount(lst,
      h("div", { class: "listhead" }, h("span", { class: "t-meta", text: t("backups.count", { n: all.length }) }), h("span", { class: "grow" }), h("span", { class: "t-meta", text: t("backups.newest") })),
      groups.map((g) => h("div", { class: "group" }, h("div", { class: "gh" }, h("h2", { path: g.label }), h("span", { class: "cnt", text: String(g.items.length) })),
        h("ul", { class: "rows" }, g.items.length ? g.items.map((b) => h("li", {}, h("button", { class: "rowbtn", type: "button", "aria-pressed": String(cur && cur.b === b), onclick: () => { cur = all.find((x) => x.b === b); S.sel = b.id; paint(); } },
          h("span", { class: "main" }, h("span", { class: "title" }, h("b", { text: title(b, g) }), badge(b, headId) ? h("span", { class: "pill sm state", text: badge(b, headId) }) : null),
            b.variant ? h("span", { class: "t-meta", text: [b.variant, lower(t("mode." + b.mode))].join(" · ") }) : null),
          h("span", { class: "when", title: fmtDate(b.at), text: fmtRelative(b.at) })))) : h("li", { class: "help empty", text: t("backups.noneHere") })))));
  };
  const paint = () => { paintList(); show(); };
  const show = () => {
    if (!cur) { mount(detail, h("div", { class: "col intro" }, h("h2", { class: "h-detail", text: t("backups.emptyTitle") }), h("p", { class: "body", text: t("backups.emptyBody") }))); return; }
    const { b, g } = cur;
    const action = h("div", { class: "stack" });
    const headline = b.op === "install" ? t(b.mode === "replace" ? "backups.headReplace" : "backups.headInstall", { name: PACK.name, version: PACK.version }) : g.project ? t("backups.headIn", { op: opName(b.op), path: g.project }) : opName(b.op);
    mount(detail,
      h("div", { class: "col intro" }, h("p", { class: "meta" }, h("span", { class: "pill state", text: opName(b.op) }), badge(b, headId) ? h("span", { class: "pill state", text: badge(b, headId) }) : null, h("span", { class: "t-meta", title: fmtDate(b.at), text: fmtRelative(b.at) })),
        h("h2", { class: "h-detail", text: headline }), b.id === headId ? hint(t("backups.currentHint")) : null),
      h("div", { class: "col" },
        sec(t("backups.details"), "", kv([[t("backups.k.created"), fmtDate(b.at)], [t("backups.k.pack"), b.op === "install" || b.project ? PACK.name + " " + PACK.version : ""], [t("backups.k.variant"), b.variant || (b.project ? "standalone" : "")], [t("backups.k.mode"), b.mode ? t("mode." + b.mode) : ""], [t("backups.k.harnesses"), (b.harnesses || (b.project ? PACK.harnesses : [])).map(harnessName).join(", ")], [t("backups.k.project"), g.project || "", true], [t("backups.k.id"), b.id, true], [t("backups.k.directory"), "~/.dotai/backups/" + b.id, true]])),
        sec(t("backups.files", { n: b.targets.length }), t("backups.filesHint"), b.targets.length ? h("ul", { class: "paths" }, b.targets.map((x) => h("li", { class: "t-path ink", text: x }))) : h("p", { class: "quietp", text: t("backups.noTargets") })),
        b.op === "restore" ? null : sec(t("backups.restoreSec"), "", action)));
    if (b.op === "restore") return;
    const kind = g.scope === "home" ? "home" : "project";
    if (b.restored) { mount(action, h("p", { class: "body", text: t("backups.restored") })); return; }
    mount(action, h("p", { class: "body", text: t(kind === "home" ? "backups.restoreHome" : "backups.restoreProject") }),
      actions([h("button", { class: "btn primary", type: "button", onclick: () => restorePreview(action, kind, () => { const id = cur && cur.b.id; load(); cur = all.find((x) => x.b.id === id) || all[0]; paint(); }), text: t(kind === "home" ? "backups.preview" : "repos.restorePreview") })], t("backups.previewNote")));
  };
  paint();
}

/* ---- Doctor (js/doctor.js) ---------------------------------------------------------------------------- */
function doctor() {
  const lst = h("section", { class: "listpane", "aria-label": t("doctor.listLabel") });
  const detail = h("section", { class: "detail", "aria-label": t("doctor.detailLabel") });
  mount(el.view, boardHead("doctor"), lst, detail);
  const checked = new Intl.DateTimeFormat(locale(), { timeStyle: "short" }).format(new Date());
  mount(lst, h("div", { class: "listhead stack" }, h("p", { class: "t-meta" }, t("doctor.noProblems"), " · ", h("span", { class: "nowrap", text: t("doctor.checkedAt", { time: checked }) })),
    actions([h("button", { class: "btn", type: "button", onclick: () => doctor(), text: t("doctor.again") })], ""), null), h("p", { class: "help empty", text: t("doctor.clean") }));
  mount(detail, h("div", { class: "col intro" }, h("h2", { class: "h-detail", text: t("doctor.allClear") }), h("p", { class: "body", text: S.inst ? t("doctor.allClearBody", { n: 1 }) : t("doctor.allClearNoState", { n: 1 }) })));
}

/* ---- boot ------------------------------------------------------------------------------------------- */
function init() {
  el.view = document.getElementById("ui-view"); el.nav = document.getElementById("ui-nav");
  el.side = document.getElementById("ui-side"); el.langs = document.getElementById("ui-langs"); el.brand = document.getElementById("ui-brand");
  const root = document.getElementById("uiwin");
  document.addEventListener("click", (e) => {
    const a = e.target.closest("#uiwin a[href^='#/'], #uiwin a[data-go]");
    if (a) { e.preventDefault(); const g = a.dataset.go || a.getAttribute("href").slice(2); if (boards[g]) go(g, a.dataset.arg || ""); }
  });
  root.addEventListener("click", () => { touched = true; }, true);
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme-btn]");
    if (!b) return;
    isDarkUI = !isDarkUI;
    const face = root.closest(".fl-ui");
    if (face) switchLocal(face, paintTheme, b); else paintTheme(); // the circle opens inside the UI's own window, never on the page
  });
  document.getElementById("ui-version").textContent = T.version ? "dotai " + T.version : "dotai";
  document.getElementById("ui-home").textContent = "~/.dotai";
  paintShell(); renderNav(); draw();
  window.DotaiUI = { go, S, root, restore: resetState, stepTo, scene, renderNav, show, warm, live, layer };
  window.dispatchEvent(new CustomEvent("dotai-ui-ready"));
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
/* keys the boards build from parts: "home.title" "home.lead" "packs.title" "packs.lead" "plan.title" "plan.lead"
   "installed.title" "installed.lead" "repos.title" "repos.lead" "backups.title" "backups.lead" "doctor.title"
   "doctor.lead" "home.next.installNote" "home.next.installedNote" "home.flow.1" "home.flow.2" "home.flow.3" "home.flow.4"
   "home.level.baseBody" "home.level.variantBody" "home.level.profileBody" "home.level.modBody" "mode.isolatedDesc" "mode.replaceDesc" */
})();
