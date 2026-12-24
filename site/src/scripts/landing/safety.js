/* ---- sheet 5: safety ----------------------------------------------------------------------------------------------------
 * The plan's rows and their symbols are drawn in order as they come into view, the isolated install slides in beside your own setup, and the backup
 * scale reads like a dock: the mark under the pointer grows and its backup shows below, with a leader to it. Tap or arrow keys do the same.
 * ---------------------------------------------------------------------------------------------------------------- */
import { $, $$, T, gsap, reduce } from "./util.js";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function history(sec) {
  const ruler = $(".sf-ruler", sec), detail = $(".sf-detail", sec), leadPath = $(".sf-lead path", sec);
  if (!ruler) return;
  const H = T.history, N = H.entries.length;
  let sel = N - 1;
  const lead = { x: 0 };
  const marks = H.entries.map((h, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sf-mark";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", `${h.d}: ${h.title}`);
    b.setAttribute("aria-controls", detail.id);
    const n = h.files.length + (h.deleted?.length ?? 0);
    const sheets = Array.from({ length: n }, (_, k) => { const o = (n - 1 - k) * 4; return `<path d="M${1 + o} ${9 - o}h13l5 5v19H${1 + o}z"/>`; }).join("");
    b.innerHTML = `<svg class="ic" viewBox="0 0 26 34" aria-hidden="true">${sheets}</svg><span class="d">${esc(h.d)}</span>`;
    ruler.appendChild(b);
    return b;
  });
  const icons = marks.map((m) => m.querySelector(".ic"));
  const markX = (i) => 28 + (ruler.clientWidth - 56) * (i / (N - 1));
  const drawLead = () => leadPath.setAttribute("d", `M${lead.x} 0V22H${ruler.clientWidth / 2}V44M${lead.x - 4} 4l4-4 4 4`);
  /* `px` is where the pointer is along the ruler; without it, only the chosen mark stands large */
  const magnify = (px) => {
    const small = ruler.clientWidth < 600;
    marks.forEach((m, i) => {
      const d = px == null ? (i === sel ? 0 : 1e4) : Math.abs(px - markX(i));
      const k = Math.exp(-((d / (small ? 46 : 120)) ** 2));
      gsap.to(icons[i], { scale: 1 + (small ? 0.7 : 1.5) * k, duration: reduce.matches ? 0.2 : 0.6, ease: "power3.out", overwrite: "auto" });
    });
  };
  let shown = sel;
  /* what the panel and the leader show: the chosen backup, or the one the pointer is over */
  const show = (i, move = true) => {
    const changed = i !== shown;
    shown = i;
    const h = H.entries[i];
    marks.forEach((m, k) => m.classList.toggle("is-shown", k === i));
    $("[data-when]", detail).textContent = `${h.d} : ${h.title}`;
    $("[data-cmd]", detail).textContent = `$ ${h.cmd}`;
    $("[data-note]", detail).innerHTML = i === N - 1 ? H.last : H.older;
    $("[data-files]", detail).innerHTML = [...h.files.map((f) => [f, H.replaced]), ...(h.deleted ?? []).map((f) => [f, H.deleted])]
      .map(([f, how]) => `<li>${esc(f)}<span>${esc(how)}, ${esc(H.copied)}</span></li>`).join("");
    if (!move) return;
    gsap.to(lead, { x: markX(i), duration: reduce.matches ? 0.2 : 0.7, ease: "power3.out", onUpdate: drawLead });
    if (changed && !reduce.matches) gsap.fromTo($$("li, h3, .cmd, .note", detail), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: "power2.out", overwrite: true });
  };
  /* a choice (click, tap, arrow keys) is what the tabs announce; a hover only previews */
  const select = (i, move = true) => {
    sel = i;
    const h = H.entries[i];
    marks.forEach((m, k) => { m.setAttribute("aria-selected", String(k === i)); m.tabIndex = k === i ? 0 : -1; });
    detail.setAttribute("aria-label", `${h.d}: ${h.title}`);
    show(i, move);
  };
  const layout = () => {
    marks.forEach((m, i) => { m.style.left = `${markX(i)}px`; });
    lead.x = markX(shown);
    drawLead();
    magnify(null);
  };
  marks.forEach((m, i) => {
    m.addEventListener("click", () => { select(i); magnify(null); });
    m.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(i); });
    m.addEventListener("keydown", (e) => {
      const to = { ArrowLeft: (i + N - 1) % N, ArrowRight: (i + 1) % N, Home: 0, End: N - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      select(to);
      marks[to].focus();
      magnify(null);
    });
  });
  ruler.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = ruler.getBoundingClientRect(); // in the ruler's own pixels, zoomed or not
    magnify(((e.clientX - r.left) * ruler.offsetWidth) / r.width);
  });
  ruler.addEventListener("pointerleave", () => { show(sel); magnify(null); });
  sec.classList.add("is-scaled");
  select(sel, false);
  layout();
  addEventListener("resize", () => { if (!document.documentElement.classList.contains("flat")) layout(); });
}

export function initSafety() {
  const sec = $("#safety");
  if (!sec) return;
  history(sec);
  if (reduce.matches) return;
  /* drawn in sequence, undone in reverse */
  const plan = $(".sf-plan", sec);
  const tl = gsap.timeline({ scrollTrigger: { trigger: plan, start: "top 82%", toggleActions: "play none none reverse" } });
  $$("li", plan).forEach((li, i) => {
    const at = i * 0.22;
    tl.from(li, { opacity: 0, x: -14, duration: 0.8, ease: "power3.out" }, at)
      .fromTo($$("path", li), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, at + 0.2);
    if (li.classList.contains("sf-del")) tl.fromTo($(".f", li), { "--k": 0 }, { "--k": 1, duration: 0.8, ease: "power2.inOut" }, at + 0.7);
  });
  const iso = $(".sf-iso svg", sec);
  gsap.fromTo($(".box.ours", iso), { x: -46, opacity: 0 }, { x: 0, opacity: 1, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: iso, start: "top 80%", toggleActions: "play none none reverse" } });
}
