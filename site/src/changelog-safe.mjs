// CHANGELOG.md is written by release-please from commit subjects, and a subject is free text. The page renders it as Markdown, and Markdown
// passes raw HTML through, so a subject with a tag in it would reach the page as markup. These two steps keep the changelog to what Markdown itself makes:
// `plainText` turns raw HTML into visible text before rendering, and `safeLinks` drops a link that runs a script after it.

const AUTOLINK = /^<(?:[A-Za-z][A-Za-z0-9+.-]{1,31}:[^\s<>]*|[^\s@<>]+@[^\s@<>]+)>/
const FENCE = /^ {0,3}(`{3,}|~{3,})/

/** Escapes the `<` that would open a tag, a comment or a declaration, outside code, and leaves autolinks (`<https://…>`) alone. */
function escapeLine(line) {
  let out = "", i = 0
  while (i < line.length) {
    const c = line[i]
    if (c === "\\" && i + 1 < line.length) { out += c + line[i + 1]; i += 2; continue }
    if (c === "`") {
      const run = /^`+/.exec(line.slice(i))[0]
      const close = line.indexOf(run, i + run.length)
      // a code span is kept as it is; an opening run with no closing one is plain text
      if (close >= 0 && line[close + run.length] !== "`") { out += line.slice(i, close + run.length); i = close + run.length; continue }
      out += run; i += run.length; continue
    }
    if (c === "<" && /[A-Za-z/!?]/.test(line[i + 1] ?? "") && !AUTOLINK.test(line.slice(i))) { out += "&lt;"; i++; continue }
    out += c; i++
  }
  return out
}

export function plainText(markdown) {
  let fence = null
  return markdown.split("\n").map((line) => {
    const m = FENCE.exec(line)
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && line.trim() === m[1]) fence = null
      return line
    }
    if (m) { fence = m[1]; return line }
    return escapeLine(line)
  }).join("\n")
}

/** A link whose address runs a script (javascript:, vbscript:, data:) points nowhere. Browsers ignore control characters and spaces inside the scheme, so these are removed to read it. */
export function safeLinks(html) {
  // only inside a tag, so a code sample that shows `href="javascript:…"` as text is left as it is
  const TAG = /<[A-Za-z][\w-]*(?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g
  return html.replace(TAG, (tag) => tag.replace(/(\s(?:href|src|xlink:href)\s*=\s*)(["'])(.*?)\2/gi, (all, attr, q, value) => {
    const bare = value.replace(/[\u0000- ]/g, "").toLowerCase()
    return /^(?:javascript|vbscript|data):/.test(bare) ? `${attr}${q}#${q}` : all
  }))
}
