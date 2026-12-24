import { $, $$ } from "./util.js";

/* The sheet tag (components/landing/Frame.astro) names the sheet under the middle of the window: a section with `data-sheet` (its number) and
   `data-name`. Over a section that is not a sheet it is not shown. */
export function initSheets() {
  const tag = $(".dr-tag");
  if (!tag) return;
  const sections = $$("main > section");
  const update = () => {
    const cur = sections.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.5).pop() ?? sections[0];
    const n = cur?.dataset.sheet;
    tag.hidden = !n;
    if (!n) return;
    $("[data-sn]", tag).textContent = n;
    $("[data-st]", tag).textContent = cur.dataset.name;
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
