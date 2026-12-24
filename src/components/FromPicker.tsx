import { useId } from 'react'
import { accents } from '../packs/index.ts'
import type { Pack } from '../packs/schema.ts'

export function FromPicker({ from, link, exclude }: { from?: Pack; link: (from?: string) => string; exclude?: string }) {
  const id = useId()
  return (
    <p className="field">
      <label htmlFor={id}>My own accent is closest to</label>
      <select id={id} value={from && from.id !== exclude ? from.id : ''} onChange={(e) => { window.location.hash = link(e.target.value || undefined) }}>
        <option value="">None of these / not sure</option>
        {accents.filter((a) => a.pack.id !== exclude).map(({ pack }) => <option key={pack.id} value={pack.id}>{pack.name}</option>)}
      </select>
    </p>
  )
}
