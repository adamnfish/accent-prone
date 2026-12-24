declare module 'virtual:packs' {
  export const packs: { pack: import('./packs/schema.ts').Pack; clips: Record<string, string> }[]
  export const miniLexicon: [string, string][]
}
