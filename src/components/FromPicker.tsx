import { useId } from 'react'
import { setMyAccent } from '../myAccent.ts'
import { accents, REGIONS } from '../packs/index.ts'
import type { Pack } from '../packs/schema.ts'

export function FromPicker({ from }: { from?: Pack }) {
  const id = useId()
  return (
    <p className="field">
      <label htmlFor={id}>My own accent is closest to</label>
      <select id={id} value={from?.id ?? ''} onChange={(e) => setMyAccent(e.target.value || undefined)}>
        <option value="">None of these / not sure</option>
        {REGIONS.map((region) => (
          <optgroup key={region} label={region}>
            {accents.filter((a) => a.pack.region === region).map(({ pack }) => <option key={pack.id} value={pack.id}>{pack.name}</option>)}
          </optgroup>
        ))}
      </select>
    </p>
  )
}
