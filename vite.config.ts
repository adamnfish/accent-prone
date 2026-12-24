import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { buildLexicon } from './scripts/build-lexicon.ts'
import { loadComingSoon, loadPacks, PACKS_DIR } from './scripts/load-packs.ts'

/** Serves everything in packs/ as `virtual:packs`, validated, with the words their sentences need. */
function packs(): Plugin {
  const ID = '\0virtual:packs'
  return {
    name: 'accent-packs',
    resolveId: (id) => (id === 'virtual:packs' ? ID : undefined),
    load(id) {
      if (id !== ID) return
      const loaded = loadPacks()
      const lexicon = buildLexicon()
      const words = new Set(loaded.flatMap(({ pack }) => [pack.anchor.text, ...pack.sentences.map((s) => s.text), ...Object.values(pack.vowels).flatMap((v) => v.examples)])
        .flatMap((t) => t.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) ?? []))
      const mini = [...words].flatMap((w) => (lexicon.has(w) ? [[w, lexicon.get(w)]] : []))
      const imports: string[] = []
      const entries = loaded.map(({ pack, audio }) => {
        const clips = audio.map((file) => {
          const name = `clip${imports.length}`
          imports.push(`import ${name} from ${JSON.stringify(join(PACKS_DIR, pack.id, 'audio', file) + '?url')}`)
          return `${JSON.stringify(file.replace('.mp3', ''))}: ${name}`
        })
        return `{ pack: ${JSON.stringify(pack)}, clips: { ${clips.join(', ')} } }`
      })
      return `${imports.join('\n')}
export const packs = [${entries.join(',\n')}]
export const comingSoon = ${JSON.stringify(loadComingSoon())}
export const miniLexicon = ${JSON.stringify(mini)}`
    },
    configureServer(server) {
      server.watcher.add(PACKS_DIR)
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(PACKS_DIR)) return
      const module = server.moduleGraph.getModuleById(ID)
      if (module) server.moduleGraph.invalidateModule(module)
      server.ws.send({ type: 'full-reload' })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), packs()],
  test: { include: ['tests/unit/**/*.test.ts'] },
})
