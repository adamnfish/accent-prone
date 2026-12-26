import { useId } from 'react'
import { accents, REGIONS } from '../packs/index.ts'
import type { Pack } from '../packs/schema.ts'

export function FromPicker({ from, link, exclude }: { from?: Pack; link: (from?: string) => string; exclude?: string }) {
  const id = useId()
  const choices = accents.filter((a) => a.pack.id !== exclude)
  return (
    <p className="field">
      <label htmlFor={id}>My own accent is closest to</label>
      <select id={id} value={from && from.id !== exclude ? from.id : ''} onChange={(e) => { window.location.hash = link(e.target.value || undefined) }}>
        <option value="">None of these / not sure</option>
        {REGIONS.map((region) => {
          const inRegion = choices.filter((a) => a.pack.region === region)
          return inRegion.length > 0 && (
            <optgroup key={region} label={region}>
              {inRegion.map(({ pack }) => <option key={pack.id} value={pack.id}>{pack.name}</option>)}
            </optgroup>
          )
        })}
      </select>
    </p>
  )
}
