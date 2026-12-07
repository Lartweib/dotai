// The author's signature: one hand-drawn monoline stroke that reads "Lartweib", the author's own mark, shared by the author's sites.
// The path is a signature, not an icon: it is not redrawn or tidied. Each site gives the dot of the i its own motif; here it is dotai's round
// accent dot, which lands as the stroke ends.
// Everything is a pure function or a constant, so the stroke's length (the dash length the CSS needs) is known at build time.

/** The signature's own box, in svg user units. The component scales it to the typeset name's width, so only the aspect matters. */
export const SIG_BOX = { w: 102, h: 34 } as const

/** The word: baseline 25, x-height 11, ascenders to 5, letters joined, nothing under the baseline. One subpath. */
export const SIG_WORD = 'M4.8 13.6c1.4-1.7 2.9-3.7 4.1-5c1.3-1.3 3-3.1 3.8-3.4c.8-.3 1.9-.3 2.4 .2c.4 .5 .2 1.6-.1 3c-.3 1.4-1.1 3-1.8 4.8c-.6 1.8-1.5 4.1-2.1 5.6c-.6 1.5-1.7 3.4-1.8 4.2c-.2 .8-.3 1.6 .2 2.2c.5 .6 1.7 .6 2.9 .7c1.2 .1 2.8-.2 3.9-.6c1.1-.4 1.8-.8 2.9-1.9c1.1-1.1 1.8-2.8 3.1-4.4c1.3-1.6 4.8-4.5 4.6-4.8c-.1-.3-1.6 0-2.5 .5c-.8 .4-1.6 1.4-2.1 2.4c-.5 1-.9 2.3-.9 3.3c0 1.1 .3 2.4 .7 3c.5 .7 1.3 1.3 2 1.5c.8 .1 1.7-.2 2.5-.7c.8-.6 1.6-1.6 2.1-2.6c.4-1 .7-2.3 .7-3.4c0-1-1.2-2.3-.8-2.8c.3-.6 2.3-1 2.9-.4c.7 .6-.2 3.5-.4 5c-.1 1.5-.7 4-.3 4.4c.5 .4 1.5 .3 2.4-.4c.9-.7 1-2.8 1.6-4.4c.6-1.6 1.3-4.9 1.8-5c.5-.1 1 1.2 1.6 1.2c.6 0 1.3-1.2 2-1.4c.7-.2 1.6 .2 2.4 .4c.7 .2 1.3 .9 2.2 .8c1-.1 2.6-.6 3.1-1.6c.5-1-.1-3.7-.3-4.2c-.3-.5-.8-1-1.3-.8c-.6 .2-.6 2-.9 4c-.4 2-.8 5.4-1 7c-.1 1.6-.7 3.5-.3 4.2c.3 .7 1 1.4 2 1.2c1-.2 2-2.4 3.1-4.2c1-1.8 2.2-6.3 2.5-6.2c.4 .1-.2 3.3 0 5c.2 1.7 .5 4.9 1.3 5c.7 .1 2.1-3.3 2.9-5c.9-1.7 1.6-5.3 2.1-5.2c.4 .1 .2 3.5 .5 5.2c.4 1.7 .7 4.9 1.5 5c.7 .1 2-3.3 2.9-5c1-1.7 1.9-4.9 2.5-5.4c.6-.5 1.1-1 1.9-.4c.8 .6 .2 5.3 .8 5.8c.7 .5 2.1-.4 3.2-.8c1-.4 2.5-1 3.2-1.4c.7-.4 1.9-1.2 1.9-1.2c0 0-.1 .3-.6 .2c-.4-.2-.9-2.1-1.7-2.5c-.7-.4-1.7-.3-2.7 .1c-.9 .4-1.8 1.4-2.4 2.5c-.6 1.1-1 2.7-1 3.8c0 1.1 .4 2.6 1 3.2c.5 .6 1.5 1.1 2.4 1.1c.9-.1 1.9-.7 2.7-1.6c.8-.8 1.4-3.5 1.7-3.4c.4 0 0 3.4 .6 3.6c.5 .2 1.7-1 2.8-2.6c1.1-1.6 2.4-6.7 2.6-6.6c.3 .1-.5 4-.7 5.6c-.1 1.6-.7 4-.3 4.4c.5 .4 1.2 .4 2.5-.4c1.3-.8 2.5-2.6 4-5c1.5-2.4 3.2-6.7 4.2-8.6c.9-1.9 2-5.2 2.4-5.2c.4 0 .9 .4 .9 1.8c0 1.4-2.4 4-3.3 6c-1 2-1.9 4.1-2.4 6c-.5 1.9-1.2 5.3-.7 5.8c.4 .5 1.8-.2 2.6-.2c.9 0 1.6 .4 2.4 .1c.9-.2 1.7-.9 2.3-1.7c.7-.8 1.2-2 1.4-3c.2-1 .3-2.4 0-3.2c-.2-.8-.8-1.8-1.4-2.2c-.6-.4-1.5-.6-2.3-.4c-.8 .1-1.7 .7-2.4 1.5c-.7 .7-1 1.9-1.6 2.9'

/** The dot of the i: dotai's round accent dot (the logo's dot, the heading stop) over the top of its stem. `r` is its radius, in the same units as the stroke. */
export const SIG_DOT = { cx: 81.8, cy: 8.6, r: 3.3 } as const

interface Point {
  x: number
  y: number
}

/** Parses a path made of one M followed by C (absolute) and c (relative) commands only. */
function parsePath(d: string) {
  const tokens = d.match(/[MCc]|-?\d*\.?\d+/g) ?? []
  let i = 0
  let cmd = ''
  let cur: Point = { x: 0, y: 0 }
  let start: Point = { x: 0, y: 0 }
  const cubics: [Point, Point, Point][] = []
  const num = () => Number(tokens[i++])
  while (i < tokens.length) {
    if (/[MCc]/.test(tokens[i]!)) cmd = tokens[i++]!
    if (cmd === 'M') {
      cur = start = { x: num(), y: num() }
      cmd = 'C'
    } else {
      const rel = cmd === 'c'
      const at = (): Point => {
        const x = num()
        const y = num()
        return rel ? { x: cur.x + x, y: cur.y + y } : { x, y }
      }
      const a = at()
      const b = at()
      const c = at()
      cubics.push([a, b, c])
      cur = c
    }
  }
  return { start, cubics }
}

const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Length of one cubic by adaptive subdivision (de Casteljau) until the control polygon matches the chord. */
function cubicLength(p0: Point, p1: Point, p2: Point, p3: Point, depth = 0): number {
  const chord = dist(p0, p3)
  const poly = dist(p0, p1) + dist(p1, p2) + dist(p2, p3)
  if (poly - chord < 1e-4 || depth > 18) return (poly + chord) / 2
  const p01 = mid(p0, p1)
  const p12 = mid(p1, p2)
  const p23 = mid(p2, p3)
  const p012 = mid(p01, p12)
  const p123 = mid(p12, p23)
  const m = mid(p012, p123)
  return cubicLength(p0, p01, p012, m, depth + 1) + cubicLength(m, p123, p23, p3, depth + 1)
}

function pathLength(d: string): number {
  const { start, cubics } = parsePath(d)
  let from = start
  let total = 0
  for (const [a, b, c] of cubics) {
    total += cubicLength(from, a, b, c)
    from = c
  }
  return total
}

/** The dash length the stroke needs (rounded up so the dash always covers the whole stroke). */
export const SIG_LEN = Math.ceil(pathLength(SIG_WORD))
