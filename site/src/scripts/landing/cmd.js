/* An install command as html that breaks only after a slash, and never inside a word or at a space: each run between slashes is one `.s-nb` (no wrap) and
   a `<wbr>` follows it. The prompt rides with the first run. The break hints are `<wbr>`, so what is copied is still the plain command (the copy button
   writes the string, not the page's text). `https://` keeps its two slashes together; the host is the next run. */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export function cmdHtml(cmd, prompt = "") {
  const runs = [];
  let cur = "";
  for (let i = 0; i < cmd.length; i++) {
    cur += cmd[i];
    if (cmd[i] === "/" && cmd[i + 1] !== "/") { runs.push(cur); cur = ""; }
  }
  if (cur) runs.push(cur);
  const lead = prompt ? `<span class="s-prompt" aria-hidden="true">${esc(prompt)}</span> ` : "";
  return runs.map((r, i) => `<span class="s-nb">${i === 0 ? lead : ""}${esc(r)}</span>`).join("<wbr>");
}
