import { z } from 'zod'
import { SETS } from '../phonetics/sets.ts'

const text = z.string().trim().min(1)
const link = z.strictObject({ title: text, url: z.url() })

/** Weak vowels with the same quality as a stressed one, so they may share its simple spelling. */
const UNSTRESSED_FORM_OF: Record<string, string> = { i: 'iː', ɚ: 'ɝ' }

export const vowelSchema = z.strictObject({
  ipa: text.describe('Broad transcription, used in pronunciation guides'),
  narrow: text.optional().describe('More precise transcription, used for the chart and shifts'),
  respell: text.regex(/^[a-z]+$/, 'use lower-case letters only'),
  shape: text,
  examples: z.array(text).min(3),
  tip: text.optional(),
  variants: z.array(z.strictObject({
    /** "open" is the end of a word, another vowel, or V, Z, R and similar: "my", "fire", "five". */
    before: z.enum(['nasal', 'l', 'g', 'voiceless', 'vowel', 'open']).optional(),
    spelt: z.array(text.regex(/^[a-z]+$/)).min(1).optional().describe('Used when the vowel is written with any of these letters'),
    except: z.array(text.regex(/^[a-z']+$/)).default([]).describe('Words that keep the usual vowel'),
    ipa: text,
    respell: text.regex(/^[a-z]+$/),
    note: text,
  }).refine((v) => (v.before === undefined) !== (v.spelt === undefined), 'give either "before" or "spelt"')).default([]),
})

export const rulesSchema = z.strictObject({
  pronouncedR: z.boolean().default(false),
  americanWords: z.boolean().default(false),
  yodDropping: z.boolean().default(false),
  weakVowelMerger: z.boolean().default(false),
  tFlapping: z.boolean().default(false),
  glottalT: z.enum(['none', 'final', 'widespread']).default('none'),
  /** K and T after a stressed vowel let air through, as in Liverpool. */
  softStops: z.boolean().default(false),
  /** "long" ends in a real G, and "singer" rhymes with "finger". */
  hardNG: z.boolean().default(false),
  hDropping: z.boolean().default(false),
  gDropping: z.boolean().default(false),
  thFronting: z.boolean().default(false),
  lVocalisation: z.boolean().default(false),
})

export const packSchema = z.strictObject({
  id: text.regex(/^[a-z0-9-]+$/),
  name: text,
  region: z.enum(['Southern England', 'The Midlands', 'Northern England', 'Scotland and Wales', 'US', 'Australia']),
  place: text,
  /** Lower numbers are listed first. Packs with the same number are listed by name. */
  order: z.number().int().default(100),
  status: z.enum(['draft', 'reviewed']),
  /** Shows "Draft" beside the accent's name. */
  draftLabel: z.boolean().default(false),
  tagline: text,
  summary: z.array(text).min(1),
  anchor: z.strictObject({ text, why: text }),
  posture: z.strictObject({ placement: text, jaw: text, lips: text, tongue: text }),
  vowels: z.strictObject(Object.fromEntries(SETS.map((s) => [s, vowelSchema])) as Record<(typeof SETS)[number], typeof vowelSchema>),
  signature: z.array(z.enum(SETS)).min(3).max(6),
  rules: rulesSchema,
  /** Words whose stressed vowel belongs to a different group in this accent. */
  exceptions: z.record(text.regex(/^[a-z']+$/), z.enum(SETS)).default({}),
  consonants: z.array(z.strictObject({ name: text, detail: text, examples: z.array(text).min(1) })).min(1),
  melody: z.array(text).min(1),
  sentences: z.array(z.strictObject({
    id: text.regex(/^[a-z0-9-]+$/),
    text,
    focus: z.array(z.enum(SETS)).min(1),
    note: text.optional(),
    overrides: z.record(text, z.strictObject({ ipa: text, respell: text })).default({}),
  })).min(3),
  listening: z.array(link).default([]),
  sources: z.array(link).min(1),
}).superRefine((pack, ctx) => {
  // The simple guide must be unambiguous: one spelling, one sound.
  const seen = new Map<string, string>()
  for (const set of SETS) {
    const v = pack.vowels[set]
    for (const [written, respell] of [[v.ipa, v.respell], ...v.variants.map((x) => [x.ipa, x.respell])] as [string, string][]) {
      const ipa = UNSTRESSED_FORM_OF[written] ?? written
      const earlier = seen.get(respell)
      if (earlier !== undefined && earlier !== ipa) {
        ctx.addIssue({ code: 'custom', path: ['vowels', set, 'respell'], message: `"${respell}" already stands for /${earlier}/, so it can't also mean /${ipa}/` })
      }
      seen.set(respell, ipa)
    }
  }
})
export type Pack = z.infer<typeof packSchema>
export type Vowel = Pack['vowels']['KIT']
export type Rules = Pack['rules']
