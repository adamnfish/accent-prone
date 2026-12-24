import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { z } from 'zod'
import { packSchema, type Pack } from '../src/packs/schema.ts'
import { SETS } from '../src/phonetics/sets.ts'

export const PACKS_DIR = join(import.meta.dirname, '../packs')

export function parseWith<T extends z.ZodType>(schema: T, source: string, file: string): z.output<T> {
  const result = schema.safeParse(parse(source))
  if (result.success) return result.data
  const problems = result.error.issues.map((i) => `  ${i.path.join('.') || '(top level)'}: ${i.message}`)
  throw new Error(`${file} is not valid:\n${problems.join('\n')}`)
}

export interface LoadedPack { pack: Pack; audio: string[] }

export function loadPacks(dir = PACKS_DIR): LoadedPack[] {
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map(({ name }) => {
    const file = `packs/${name}/pack.yaml`
    const pack = parseWith(packSchema, readFileSync(join(dir, name, 'pack.yaml'), 'utf8'), file)
    if (pack.id !== name) throw new Error(`${file}: id "${pack.id}" must match its folder name`)
    const audioDir = join(dir, name, 'audio')
    const audio = existsSync(audioDir) ? readdirSync(audioDir).filter((f) => f.endsWith('.mp3')) : []
    const known = new Set(['anchor', ...SETS.map((s) => `vowel-${s}`), ...pack.sentences.map((s) => s.id)])
    for (const f of audio) {
      if (!known.has(f.replace('.mp3', ''))) throw new Error(`packs/${name}/audio/${f} doesn't match any clip id`)
    }
    return { pack, audio }
  }).sort((a, b) => a.pack.order - b.pack.order || a.pack.name.localeCompare(b.pack.name, 'en-GB'))
}
