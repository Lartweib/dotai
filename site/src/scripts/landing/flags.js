/* A flag is one word: "--dry-run" never breaks at its hyphens, in a code span or in plain prose. Text under `skip` (code blocks, scripts) is left as it is.
 * A code span that is only a flag gets the class; a flag inside other text is wrapped in a span with it. The class is `.flag` (white-space: nowrap). */
// no lookbehind (Safari before 16.4 does not parse it, and the whole bundle with it): the character before the flag is matched and skipped
const HAS = /(?:^|[^\w-])--[a-z]/;
const ALL = /(^|[^\w-])(--[a-z][a-z0-9-]*)/g;
const ONLY = /^--?[a-z][\w-]*(=\S*)?$/i;

export function keepFlags(root, skip = "pre, script, style, .flag") {
  if (!root) return;
  for (const code of root.querySelectorAll("code")) if (!code.closest("pre") && ONLY.test(code.textContent || "")) code.classList.add("flag");
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (!HAS.test(n.nodeValue || "") || (n.parentElement && n.parentElement.closest(skip)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const text = n.nodeValue || "", frag = document.createDocumentFragment();
    let at = 0;
    for (const m of text.matchAll(ALL)) {
      const from = m.index + m[1].length;
      frag.append(text.slice(at, from));
      const s = document.createElement("span");
      s.className = "flag"; s.textContent = m[2];
      frag.append(s);
      at = from + m[2].length;
    }
    frag.append(text.slice(at));
    n.replaceWith(frag);
  }
}
