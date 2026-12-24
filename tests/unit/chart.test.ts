import { describe, expect, it } from 'vitest'
import { loadPacks } from '../../scripts/load-packs.ts'
import { covered, layoutChart, overlaps } from '../../src/components/chartLayout.ts'
import { shiftsBetween } from '../../src/phonetics/vowels.ts'

const packs = loadPacks().map((p) => p.pack)
const pairs = packs.flatMap((to) => [undefined, ...packs.filter((p) => p !== to)].map((from) => ({ to, from, name: `${from?.id ?? 'no accent'} to ${to.id}` })))

describe.each(pairs)('vowel chart, $name', ({ to, from }) => {
  const charts = [false, true].map((gliding) => layoutChart(to, from, gliding))

  it('keeps labels off each other, and off arrows and circles', () => {
    for (const { labels, moves, glides, dots } of charts) {
      labels.forEach((l, i) => {
        for (const other of labels.slice(i + 1)) expect(overlaps(l.box, other.box), `${l.key} and ${other.key}`).toBe(false)
        for (const line of [...moves, ...glides]) expect(covered(line, l.box), `${l.key} hides an arrow`).toBe(0)
        for (const { x, y } of [...dots.map((d) => d.at), ...moves.map((m) => m.a)]) {
          expect(x > l.box.left && x < l.box.right && y > l.box.top && y < l.box.bottom, `${l.key} hides a circle`).toBe(false)
        }
      })
    }
  })
  it('labels every shift with where it starts and ends', () => {
    const labels = charts.flatMap((c) => c.labels.filter((l) => l.moved).map((l) => l.ipa))
    const shifts = from ? shiftsBetween(from, to).map((s) => `${s.from} → ${s.to}`) : []
    expect(new Set(labels)).toEqual(new Set(shifts))
    expect(labels).toHaveLength(new Set(shifts).size)
  })
})
