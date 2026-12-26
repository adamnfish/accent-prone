import type { Pack } from '../packs/schema.ts'
import { SETS, type LexicalSet } from '../phonetics/sets.ts'
import { parseVowel, precise, shiftsBetween, type Point } from '../phonetics/vowels.ts'

export const W = 640
export const H = 480
export interface Spot { x: number; y: number }
export interface Line { a: Spot; b: Spot }
export interface Box { left: number; right: number; top: number; bottom: number }

/** The mouth is wider at the top than the bottom, so the front edge slopes inwards. */
export const place = ({ x, y }: Point): Spot => ({ x: 80 + y * 190 + x * (480 - y * 190), y: 78 + y * 320 })
export const CORNERS = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }].map(place)

interface Dot { at: Spot; moved: boolean }
interface Glide extends Line { ipa: string }
interface Move extends Line { key: string; far: boolean }
interface Request { key: string; word: string; ipa: string; moved: boolean; target: Line }
export interface Label extends Request { box: Box; leader?: Line }
export interface Layout { dots: Dot[]; glides: Glide[]; moves: Move[]; labels: Label[] }

/**
 * Everything drawn on one chart. A vowel that changes is labelled once, on its arrow. Dots are only
 * labelled for vowels the learner already has, or for every vowel when there is no starting accent.
 */
export function layoutChart(pack: Pack, from: Pack | undefined, gliding: boolean): Layout {
  const word = (set: LexicalSet) => pack.vowels[set].examples[0]!
  const shifts = (from ? shiftsBetween(from, pack) : [])
  const moved = new Set(shifts.map((s) => s.set))
  const requests: Request[] = []

  const vowels = new Map<string, LexicalSet[]>()
  for (const set of SETS) {
    const ipa = precise(pack.vowels[set])
    if (parseVowel(ipa).glides === gliding) vowels.set(ipa, [...(vowels.get(ipa) ?? []), set])
  }
  const dots: Dot[] = []
  const glides: Glide[] = []
  for (const [ipa, sets] of vowels) {
    const { start, end } = parseVowel(ipa)
    const at = place(start)
    const same = sets.find((s) => !moved.has(s))
    dots.push({ at, moved: !same })
    if (gliding) glides.push({ ipa, a: at, b: place(end) })
    if (same) requests.push({ key: ipa, word: word(same), ipa, moved: false, target: { a: at, b: at } })
  }
  // Two vowels can share a position. Draw the ones that stay last, so they aren't hidden.
  dots.sort((a, b) => Number(b.moved) - Number(a.moved))

  const moves: Move[] = []
  for (const s of shifts) {
    const key = `${s.from}→${s.to}`
    const a = parseVowel(s.from)
    const b = parseVowel(s.to)
    if (b.glides !== gliding || moves.some((m) => m.key === key)) continue
    const far = Math.hypot(a.start.x - b.start.x, a.start.y - b.start.y) > 0.06
    const target = { a: place(a.start), b: place(far ? b.start : a.start) }
    moves.push({ key, far, ...target })
    requests.push({ key, word: word(s.set), ipa: `${s.from} → ${s.to}`, moved: true, target })
  }
  const circles = [...dots.map((d) => ({ at: d.at, r: 8 })), ...moves.map((m) => ({ at: m.a, r: 13 }))]
  const arrows = moves.filter((m) => m.far)
  const labels = arrange(requests, arrows, glides, circles)
  // On a crowded chart, look further out for spots that leave every arrow in view.
  const crowded = labels.some((l) => [...arrows, ...glides].some((line) => covered(line, l.box) > 0))
  return { dots, glides, moves, labels: crowded ? arrange(requests, arrows, glides, circles, true) : labels }
}

const between = ({ a, b }: Line, t: number): Spot => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const nearest = (box: Box, p: Spot): Spot => ({ x: Math.min(box.right, Math.max(box.left, p.x)), y: Math.min(box.bottom, Math.max(box.top, p.y)) })
const gap = (box: Box, p: Spot) => { const n = nearest(box, p); return Math.hypot(n.x - p.x, n.y - p.y) }
export const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** How much of a line lies inside a box, in chart units. */
export function covered({ a, b }: Line, box: Box): number {
  let from = 0
  let to = 1
  for (const [start, delta, low, high] of [[a.x, b.x - a.x, box.left, box.right], [a.y, b.y - a.y, box.top, box.bottom]] as const) {
    if (delta === 0) { if (start <= low || start >= high) return 0; continue }
    const [p, q] = [(low - start) / delta, (high - start) / delta]
    from = Math.max(from, Math.min(p, q))
    to = Math.min(to, Math.max(p, q))
  }
  return to > from ? (to - from) * Math.hypot(b.x - a.x, b.y - a.y) : 0
}

const LINE_HEIGHT = 25
const LEADER_FROM = 16

/** Tries many spots around each vowel or arrow and keeps the one that hides least and sits closest. */
function arrange(requests: Request[], moves: Line[], glides: Line[], circles: { at: Spot; r: number }[], wide = false): Label[] {
  const distances = wide ? [14, 19, 24, 32, 40, 50, 60, 72, 85, 100, 115, 150, 190, 240] : [14, 24, 40, 60, 85, 115]
  const edges = CORNERS.map((a, i) => ({ a, b: CORNERS[(i + 1) % CORNERS.length]! }))
  const options = requests.map((request) => {
    const width = [...`${request.word} ${request.ipa}`.normalize('NFC')].length * 11.5 + 6
    const isArrow = request.target.a.x !== request.target.b.x || request.target.a.y !== request.target.b.y
    return (isArrow ? [0.5, 0.35, 0.65, 0.2, 0.8] : [0]).flatMap((t) => {
      const p = between(request.target, t)
      return distances.flatMap((d) => [-1, -0.5, 0, 0.5, 1].flatMap((i) => [-1, -0.5, 0, 0.5, 1].flatMap((j) => {
        if (Math.max(Math.abs(i), Math.abs(j)) < 1) return []
        const x = p.x + i * (width / 2 + d)
        const y = p.y + j * (LINE_HEIGHT / 2 + d)
        const box = { left: x - width / 2, right: x + width / 2, top: y - LINE_HEIGHT / 2, bottom: y + LINE_HEIGHT / 2 }
        if (box.left < 2 || box.right > W - 2 || box.top < 32 || box.bottom > H - 2) return []
        // "High" and "Low" sit in the left margin.
        if (box.left < 54 && [76, 396].some((level) => Math.abs(y - level) < 30)) return []
        if (wide && [...moves, ...glides].some((line) => covered(line, box) > 0)) return []
        const reach = gap(box, p)
        const leader = reach > LEADER_FROM ? { a: nearest(box, p), b: p } : undefined
        const cost = reach + Math.abs(t - 0.5) * (isArrow ? 10 : 0) + (leader ? 12 : 0)
          + moves.reduce((n, m) => n + (covered(m, box) > 0 ? 400 : 0) + (leader && crosses(leader, m) ? 40 : 0), 0)
          + glides.reduce((n, g) => n + (covered(g, box) > 0 ? 150 : 0) + (leader && crosses(leader, g) ? 25 : 0), 0)
          + edges.reduce((n, e) => n + covered(e, box) * 0.15, 0)
          + circles.reduce((n, c) => n + (gap(box, c.at) < c.r ? 400 : 0), 0)
          // Closer to someone else's dot than to its own vowel, a label reads as belonging to the dot.
          + (circles.some((c) => gap(box, c.at) < reach - 4 && !onTarget(request.target, c.at)) ? 15 : 0)
        return [{ box, leader, cost }]
      })))
    }).sort((a, b) => a.cost - b.cost).slice(0, wide ? 400 : 120)
  })
  const clash = (a: { box: Box; leader?: Line }, b: { box: Box; leader?: Line }) =>
    (overlaps(a.box, b.box) ? 1000 : 0)
    + (a.leader && covered(a.leader, b.box) > 0 ? 300 : 0) + (b.leader && covered(b.leader, a.box) > 0 ? 300 : 0)
    + (a.leader && b.leader && crosses(a.leader, b.leader) ? 60 : 0)

  type Choice = (typeof options)[number][number]
  const settle = (order: number[]) => {
    const chosen: (Choice | undefined)[] = options.map(() => undefined)
    const total = (i: number, s: Choice) => chosen.reduce((n, other, j) => (i === j || !other ? n : n + clash(s, other)), s.cost)
    // Place each label in turn, then let them move until nobody gains by moving.
    for (let round = 0, settled = false; round < 12 && !settled; round++) {
      settled = true
      for (const i of order) {
        let best = chosen[i]
        let least = best ? total(i, best) : Infinity
        for (const spot of options[i]!) {
          if (spot.cost >= least) break
          const cost = total(i, spot)
          if (cost < least) { best = spot; least = cost }
        }
        if (best !== chosen[i]) { chosen[i] = best; settled = false }
      }
    }
    const final = chosen as Choice[]
    const cost = final.reduce((n, s, i) => n + s.cost + final.slice(i + 1).reduce((m, other) => m + clash(s, other), 0), 0)
    return { final, cost }
  }
  // Whoever goes first gets the best spot, so give everyone a turn at going first and keep the best result.
  const indices = requests.map((_, i) => i)
  const tries = indices.map((n) => {
    const order = [...indices.slice(n), ...indices.slice(0, n)]
    return settle(n % 2 ? order.reverse() : order)
  })
  const best = tries.reduce<(typeof tries)[number] | undefined>((a, b) => (a && a.cost <= b.cost ? a : b), undefined)
  return requests.map((r, i) => ({ ...r, box: best!.final[i]!.box, leader: best!.final[i]!.leader }))
}

const onTarget = ({ a, b }: Line, p: Spot) => [a, b].some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 1)

function crosses(p: Line, q: Line): boolean {
  const side = (l: Line, s: Spot) => Math.sign((l.b.x - l.a.x) * (s.y - l.a.y) - (l.b.y - l.a.y) * (s.x - l.a.x))
  return side(p, q.a) * side(p, q.b) < 0 && side(q, p.a) * side(q, p.b) < 0
}
