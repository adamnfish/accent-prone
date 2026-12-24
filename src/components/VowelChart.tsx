import type { Pack } from '../packs/schema.ts'
import { SETS, type LexicalSet } from '../phonetics/sets.ts'
import { parseVowel, precise, shiftsBetween, type Point } from '../phonetics/vowels.ts'

const W = 640
const H = 450
/** The mouth is wider at the top than the bottom, so the front edge slopes inwards. */
export const place = ({ x, y }: Point) => ({ cx: 80 + y * 190 + x * (480 - y * 190), cy: 78 + y * 320 })

interface Mark { key: string; ipa: string; sets: LexicalSet[]; start: Point; end: Point; glides: boolean }

function marksFor(pack: Pack): Mark[] {
  const groups = new Map<string, Mark>()
  for (const set of SETS) {
    const ipa = precise(pack.vowels[set])
    const known = groups.get(ipa)
    if (known) { known.sets.push(set); continue }
    const { start, end, glides } = parseVowel(ipa)
    groups.set(ipa, { key: ipa, ipa, sets: [set], start, end, glides })
  }
  return [...groups.values()]
}

/** Finds a free spot beside each dot, so labels don't cover each other or other dots. */
function arrange(marks: Mark[], label: (m: Mark) => string) {
  const dots = marks.map((m) => place(m.start))
  const placed: { mark: Mark; x: number; y: number; width: number }[] = []
  for (const mark of [...marks].sort((a, b) => b.start.x - a.start.x)) {
    const { cx, cy } = place(mark.start)
    const width = label(mark).length * 11.5
    const side = 18 + width / 2
    const options = [[side, 6], [-side, 6], [0, -15], [0, 28], [side, -16], [-side, -16], [side, 28], [-side, 28], [0, -36], [0, 49], [side, 50], [-side, 50]]
      .map(([dx, dy]) => ({ x: cx + dx!, y: cy + dy! }))
    const clear = options.find((o) => o.x - width / 2 > 0 && o.x + width / 2 < W && o.y > 44 && o.y < H - 4
      && placed.every((p) => Math.abs(p.x - o.x) > (p.width + width) / 2 + 4 || Math.abs(p.y - o.y) > 23)
      && dots.every((d) => Math.abs(d.cx - o.x) > width / 2 + 8 || Math.abs(d.cy - (o.y - 6)) > 14))
    placed.push({ mark, width, ...(clear ?? options[2]!) })
  }
  return placed
}

export function VowelChart({ pack, from }: { pack: Pack; from?: Pack }) {
  const corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }].map(place)
  const shifts = from ? shiftsBetween(from, pack) : []
  const moved = new Set(shifts.map((s) => s.set))
  const arrows = new Map(shifts.map((s) => [`${s.from}→${s.to}`, s]))
  const line = (a: Point, b: Point) => { const p = place(a); const q = place(b); return { x1: p.cx, y1: p.cy, x2: q.cx, y2: q.cy } }
  const marks = marksFor(pack)
  const keyword = (m: Mark) => pack.vowels[m.sets.find((s) => moved.has(s)) ?? m.sets[0]!].examples[0]!
  const steady = marks.filter((m) => !m.glides)
  const gliding = marks.filter((m) => m.glides)

  const chart = (title: string, shown: Mark[], glides: boolean) => (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} in ${pack.name}. The same information is in the vowel list.`}>
        <defs>
          {['glide', 'shift'].map((kind) => (
            <marker key={kind} id={`${kind}-${glides}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 10 5 0 10z" className={`${kind}-head`} />
            </marker>
          ))}
        </defs>
        <polygon className="mouth" points={corners.map((c) => `${c.cx},${c.cy}`).join(' ')} />
        <g className="grid">
          {[1 / 3, 2 / 3].map((y) => <line key={y} {...line({ x: 0, y }, { x: 1, y })} />)}
          <line {...line({ x: 0.5, y: 0 }, { x: 0.5, y: 1 })} />
        </g>
        <g className="axis">
          <text x="80" y="24">Front of mouth</text>
          <text x="560" y="24" textAnchor="end">Back of mouth</text>
          <text x="50" y="82" textAnchor="end">High</text>
          <text x="50" y="402" textAnchor="end">Low</text>
        </g>
        {shown.map((m) => m.glides && <line key={m.key} className="glide" {...line(m.start, m.end)} markerEnd={`url(#glide-${glides})`} />)}
        {[...arrows].map(([key, s]) => {
          const a = parseVowel(s.from)
          const b = parseVowel(s.to)
          if (b.glides !== glides) return null
          const far = Math.hypot(a.start.x - b.start.x, a.start.y - b.start.y) > 0.06
          return (
            <g key={key}>
              <circle className="was" cx={place(a.start).cx} cy={place(a.start).cy} r="11" />
              {far && <line className="shift" {...line(a.start, b.start)} markerEnd={`url(#shift-${glides})`} />}
            </g>
          )
        })}
        {arrange(shown, (m) => `${keyword(m)} ${m.ipa}`).map(({ mark, x, y }) => (
          <g key={mark.key} className={mark.sets.some((s) => moved.has(s)) ? 'vowel moved' : 'vowel'}>
            <circle cx={place(mark.start).cx} cy={place(mark.start).cy} r="7" />
            <text x={x} y={y} textAnchor="middle">{keyword(mark)} <tspan className="symbol">{mark.ipa}</tspan></text>
          </g>
        ))}
      </svg>
      <figcaption>{title}</figcaption>
    </figure>
  )

  return (
    <div className="charts">
      {chart('Steady vowels', steady, false)}
      {chart('Gliding vowels', gliding, true)}
    </div>
  )
}
