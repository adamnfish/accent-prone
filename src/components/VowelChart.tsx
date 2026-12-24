import { useMemo } from 'react'
import type { Pack } from '../packs/schema.ts'
import type { Point } from '../phonetics/vowels.ts'
import { CORNERS, H, layoutChart, place, W, type Layout, type Line } from './chartLayout.ts'

const ends = ({ a, b }: Line) => ({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })
const across = (a: Point, b: Point) => ends({ a: place(a), b: place(b) })

export function VowelChart({ pack, from }: { pack: Pack; from?: Pack }) {
  const steady = useMemo(() => layoutChart(pack, from, false), [pack, from])
  const gliding = useMemo(() => layoutChart(pack, from, true), [pack, from])

  const chart = (title: string, id: string, { dots, glides, moves, labels }: Layout) => (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} in ${pack.name}. The same information is in the vowel list.`}>
        <defs>
          {['glide', 'shift'].map((kind) => (
            <marker key={kind} id={`${kind}-${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 10 5 0 10z" className={`${kind}-head`} />
            </marker>
          ))}
        </defs>
        <polygon className="mouth" points={CORNERS.map((c) => `${c.x},${c.y}`).join(' ')} />
        <g className="grid">
          {[1 / 3, 2 / 3].map((y) => <line key={y} {...across({ x: 0, y }, { x: 1, y })} />)}
          <line {...across({ x: 0.5, y: 0 }, { x: 0.5, y: 1 })} />
        </g>
        <g className="axis">
          <text x="80" y="24">Front of mouth</text>
          <text x="560" y="24" textAnchor="end">Back of mouth</text>
          <text x="50" y="82" textAnchor="end">High</text>
          <text x="50" y="402" textAnchor="end">Low</text>
        </g>
        {labels.map((l) => l.leader && <line key={l.key} className="leader" {...ends(l.leader)} />)}
        {glides.map((g) => <line key={g.ipa} className="glide" {...ends(g)} markerEnd={`url(#glide-${id})`} />)}
        {moves.map((m) => (
          <g key={m.key}>
            <circle className="was" cx={m.a.x} cy={m.a.y} r="11" />
            {m.far && <line className="shift" {...ends(m)} markerEnd={`url(#shift-${id})`} />}
          </g>
        ))}
        {dots.map((d, i) => <circle key={i} className={d.moved ? 'dot moved' : 'dot'} cx={d.at.x} cy={d.at.y} r="7" />)}
        {labels.map((l) => (
          <text key={l.key} className={l.moved ? 'vowel moved' : 'vowel'} x={(l.box.left + l.box.right) / 2} y={l.box.bottom - 6} textAnchor="middle">
            {l.word} <tspan className="symbol">{l.ipa}</tspan>
          </text>
        ))}
      </svg>
      <figcaption>{title}</figcaption>
    </figure>
  )

  return (
    <div className="charts">
      {chart('Steady vowels', 'steady', steady)}
      {chart('Gliding vowels', 'gliding', gliding)}
    </div>
  )
}
