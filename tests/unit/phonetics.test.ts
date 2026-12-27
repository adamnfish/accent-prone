import { describe, expect, it } from 'vitest'
import { buildLexicon } from '../../scripts/build-lexicon.ts'
import { loadPacks } from '../../scripts/load-packs.ts'
import type { Pack } from '../../src/packs/schema.ts'
import { SETS, SET_OF, isVowelCode, type LexicalSet } from '../../src/phonetics/sets.ts'
import { listenFor } from '../../src/phonetics/listenFor.ts'
import { transcribe, type Word } from '../../src/phonetics/transcribe.ts'
import { comparable, describeShift, familiarWord, mainChanges, shiftsBetween } from '../../src/phonetics/vowels.ts'

const lexicon = buildLexicon()
const byId = Object.fromEntries(loadPacks().map((p) => [p.pack.id, p.pack])) as Record<string, Pack>
const rp = byId.rp!
const leeds = byId.leeds!
const liverpool = byId.liverpool!
const cali = byId.california!
const valleys = byId.valleys!
const eastLondon = byId['east-london']!
const australia = byId.australia!
const southernUs = byId['southern-us']!
const birmingham = byId.birmingham!
const scottish = byId.scottish!
const bristol = byId.bristol!
const manchester = byId.manchester!
const newcastle = byId.newcastle!
const words = (text: string, pack: Pack) => transcribe(text, pack, lexicon).filter((t): t is Word => t.kind === 'word')
const ipa = (text: string, pack: Pack) => words(text, pack).map((w) => w.ipa).join(' ')
const withRules = (rules: Partial<Pack['rules']>): Pack => ({ ...rp, rules: { ...rp.rules, ...rules } })

describe('lexicon', () => {
  it.each([
    ['bath', 'BATH'], ['dance', 'BATH'], ['baths', 'BATH'], ['laughing', 'BATH'], ['trap', 'TRAP'], ['cloth', 'CLOTH'], ['lot', 'LOT'],
    ['strut', 'STRUT'], ['foot', 'FOOT'], ['put', 'FOOT'], ['putt', 'STRUT'], ['palm', 'PALM'], ['start', 'START'], ['thought', 'THOUGHT'],
    ['north', 'NORTH'], ['force', 'FORCE'], ['nurse', 'NURSE'], ['near', 'NEAR'], ['square', 'SQUARE'], ['goat', 'GOAT'], ['goose', 'GOOSE'],
  ])('puts %s in %s', (word, set) => {
    const vowels = [...lexicon.get(word)!].filter(isVowelCode)
    expect(SET_OF[vowels[0]!]).toBe(set)
  })
})

describe('listenFor', () => {
  const said = (text: string, pack: Pack, focus: LexicalSet[], by?: 'respell') => listenFor(transcribe(text, pack, lexicon), focus, pack, by).map((s) => `${s.respell}: ${s.words.join(' ')}`)
  it('names every word that has each sound, including unstressed ones', () => {
    expect(said('Some butter would be lovely for my supper.', rp, ['STRUT', 'FOOT', 'lettER'])).toEqual(['u: butter lovely supper', 'uu: would', 'uh: some butter for supper'])
  })
  it('joins groups that sound the same in this accent', () => {
    expect(said('Some butter would be lovely for my supper.', leeds, ['STRUT', 'FOOT'])).toEqual(['uu: butter would lovely supper'])
  })
  it('finds the sound in words from a neighbouring group', () => {
    expect(said("It's a long way.", liverpool, ['LOT'])).toEqual(['o: long'])
  })
  it('joins sounds with the same simple spelling when only that is shown', () => {
    expect(said('Her first word was heard over the radio.', cali, ['NURSE', 'lettER'], 'respell')).toEqual(['er: her first word heard over'])
  })
  it('keeps capitals only where they belong', () => {
    expect(said('Oh no, I know Tony.', rp, ['GOAT', 'PRICE'])).toEqual(['oh: oh no know Tony', 'eye: I'])
  })
  it('names a repeated word once', () => {
    expect(said('Love, my love.', rp, ['STRUT'])).toEqual(['u: love'])
  })
})

describe('transcribe', () => {
  it.each([
    [rp, 'The car is far away.', 'ðə kɑːɹ ɪz fɑːɹ əˈweɪ'],
    [rp, 'I have new water.', 'aɪ hæv njuː ˈwɔːtə'],
    [leeds, 'Come on, love, have another cup.', 'kʊm ɒn lʊv hav əˈnʊðə kʊp'],
    [leeds, 'It was a late bath.', 'ɪʔ wəz ə leːʔ baθ'],
    [leeds, 'My heart, my shirt.', 'maɪ haːʔ maɪ ʃɜːʔ'],
    [leeds, 'Half past.', 'haːf past'],
    [liverpool, 'Her hair is back at work.', 'heː heːɹ ɪz bax ət weːx'],
    [liverpool, 'A cool long night, walking in water.', 'ə kuːl lɒŋɡ naɪθ̠ ˈwɔːxɪn ɪn ˈwɔːθ̠ə'],
    [valleys, 'Come home, love.', 'kəm hoːm ləv'],
    [valleys, 'My nurse is working at the house.', 'məɪ nøːs ɪz ˈwøːkɪn ət ðə həʊs'],
    [valleys, 'A last dance near the door.', 'ə laːst dans niːə ðə doː'],
    [eastLondon, 'My brother thinks the bottle is old.', 'mɑɪ ˈbɹʌvə fɪŋks ðə ˈbɒʔəl ɪz ɒʊod'],
    [eastLondon, 'Put the milk outside the house.', 'pʊʔ ðə mɪok ˈæːʔˈsɑɪd ðə æːs'],
    [eastLondon, 'Slowly go home.', 'ˈslʌʊli ɡʌʊ ʌʊm'],
    [australia, 'No mate, the car is over there.', 'nəʉ mæɪt ðə kɐːɹ ɪz ˈəʉvə ðeː'],
    [australia, "I can't dance on the old demand.", 'ɑe kɐːnt dæns ɔn ði ɔʊld dɪˈmænd'],
    [australia, 'He waited for water.', 'hiː ˈwæɪɾəd fə ˈwoːɾə'],
    [southernUs, 'My wife tried ten nice pies.', 'maː waɪf tɹaːd tɪn naɪs paːz'],
    [southernUs, 'The boss said nothing on Friday.', 'ðə bɔs sɛd ˈnʌθɪn ɔn ˈfɹaːɾi'],
    [birmingham, 'The singer had one nice day.', 'ðə ˈsɪŋɡə had wɒn nɒɪs dʌɪ'],
    [birmingham, 'Come home after a laugh.', 'kʊm hʌʊm ˈaftəɹ ə lɑːf'],
    [scottish, 'The first nurse heard.', 'ðə fɪɹst nʌɹs hɛɹd'],
    [scottish, 'Five nice horses by the door.', 'faev nʌɪs ˈhɔɹsɪz bae ðə doɹ'],
    [scottish, 'Look at the poor bird in the world.', 'luk ət ðə puɹ bɪɹd ɪn ðə wʌɹld'],
    [scottish, 'Fire service.', 'ˈfaeəɹ ˈsɛɹvɪs'],
    [bristol, 'Park the car over there.', 'paːɹk ðə kaːɹ ˈɔʊvɚ ðɛːɹ'],
    [bristol, "That's a better bath.", 'ðats ə ˈbɛtɚ baːθ'],
    [manchester, "The singer's really happy.", 'ðə ˈsɪŋɡəz ˈɹɪəlɛ ˈhapɛ'],
    [manchester, 'One late cup in the area.', 'wɒn lɛɪʔ kʊp ɪn ði ˈɛːɹiə'],
    [newcastle, 'Her five nice knives.', 'høː faɪv nɛɪs naɪvz'],
    [newcastle, 'Half the wanted boats came late.', 'hɑːf ðə ˈwɒntəd boːts keːm leːt'],
    [cali, 'New water in the car.', 'nu ˈwɑɾɚ ɪn ðə kɑɹ'],
    [cali, 'My hand and bad back.', 'maɪ hɛənd ənd bæd bæk'],
    [cali, 'A very happy hurry.', 'ə ˈvɛɹi ˈhæpi ˈhɝi'],
  ])('$0.id: %s', (pack, text, expected) => expect(ipa(text, pack)).toBe(expected))

  it('uses full forms at the end of a sentence', () => {
    expect(ipa('What was it for?', rp)).toMatch(/fɔː$/)
    expect(ipa('for tea', rp)).toMatch(/^fə /)
  })
  it('prefers the variant whose stress matches', () => expect(ipa('hello', rp)).toBe('hɛˈləʊ'))
  it.each([
    ['ballet', 'ˈbæleɪ', 'bæˈleɪ'], ['cafe', 'ˈkæfeɪ', 'kæˈfeɪ'], ['cafes', 'ˈkæfeɪz', 'ˌkæˈfeɪz'], ['brochure', 'ˈbɹəʊʃə', 'bɹoʊˈʃʊɹ'],
    ['resource', 'ɹɪˈsɔːs', 'ˈɹisɔɹs'], ['mutate', 'mjuːˈteɪt', 'ˈmjuˌteɪt'],
  ])('stresses "%s" the British or American way', (word, british, american) => {
    expect([ipa(word, rp), ipa(word, cali)]).toEqual([british, american])
  })
  it('only treats stress as regional when it is', () => {
    for (const word of ['import', 'present', 'contrast']) expect(lexicon.get(word)).not.toContain('|')
  })
  it("doesn't borrow vowels from an unrelated word", () => {
    expect(ipa('themed', rp)).toBe('θiːmd')
    expect(ipa("That's caned", rp)).toBe('ðæts keɪnd')
  })
  it('ends "wanted" and "horses" with a weak vowel', () => {
    expect(ipa('wanted started waited horses', rp)).toBe('ˈwɒntɪd ˈstɑːtɪd ˈweɪtɪd ˈhɔːsɪz')
    expect(ipa('wanted started waited horses', cali)).toBe('ˈwɑntəd ˈstɑɹɾəd ˈweɪɾəd ˈhɔɹsəz')
  })
  it('keeps the T in "thirty", unless the accent taps it', () => {
    expect(ipa('thirty', rp)).toBe('ˈθɜːti')
    expect(ipa('thirty', cali)).toBe('ˈθɝɾi')
  })
  it('only taps T and D inside a word or at its end', () => {
    expect(ipa('go to the demand, get a red apple', cali)).toBe('ɡoʊ tə ðə dɪˈmɛənd ɡɛɾ ə ɹɛd ˈæpəl')
  })
  it.each([
    [leeds, "Half's calves, aunts' halves.", 'haːfs kaːvz aːnts haːvz'],
    [scottish, 'surly surer', 'ˈsʌɹli ˈʃuɹəɹ'],
    [southernUs, 'costly bosses', 'ˈkɔstli ˈbɔsəz'],
    [scottish, 'tied tide cried sighed bride', 'taed tʌɪd kɹaed saed bɹʌɪd'],
    [rp, 'Dr. Evans', 'ˈdɒktəɹ ˈɛvənz'],
    [rp, "I'd've gone, innit, 'cause I'm 'ere with 'em.", 'ˈaɪdəv ɡɒn ˈɪnɪt kɒz aɪm ɪə wɪð əm'],
    [rp, 'The cause was lost', 'ðə kɔːz wəz lɒst'],
    [rp, 'at five a.m.', 'ət faɪv eɪ ɛm'],
    [rp, 'She will go', 'ʃiː wɪl ɡəʊ'],
  ])('$0.id: reads "%s"', (pack, text, expected) => expect(ipa(text, pack)).toBe(expected))
  it.each([
    ['various houses', 'ˈvɛːɹiəs ˈhaʊzɪz'], ['medium serial historian', 'ˈmiːdiəm ˈsɪəɹiəl hɪˈstɔːɹiən'],
    ['tunic', 'ˈtjuːnɪk'], ['dodgy duvet councillor', 'ˈdɒdʒi ˈduːveɪ ˈkaʊnslə'], ['visualisation', 'ˌvɪʒuːəlaɪˈzeɪʃən'],
    ['lead live', 'liːd lɪv'], ['tunics duvets', 'ˈtjuːnɪks ˈduːveɪz'], ['military', 'ˈmɪlɪtəɹi'],
  ])('uses the British vowels of "%s"', (text, expected) => expect(ipa(text, rp)).toBe(expected))
  it("keeps American vowels where Britain's are weaker", () => {
    expect([ipa('military', rp), ipa('military', cali)]).toEqual(['ˈmɪlɪtəɹi', 'ˈmɪləˌtɛɹi'])
  })
  it('never stresses "uh"', () => {
    const bad = [...lexicon].filter(([word, code]) => word !== 'the' && code.includes("'2"))
    expect(bad.map(([w]) => w)).toEqual([])
  })
  it('keeps "cure" apart from "sure" in RP', () => expect(ipa('cure sure poor', rp)).toBe('kjʊə ʃɔː pɔː'))
  it('ignores British stress marks we do not trust', () => {
    for (const word of ['contact', 'linguist']) expect(ipa(word, rp)).toMatch(/^ˈ/)
    for (const word of ['lapel', 'surmise', 'syntactic']) expect(ipa(word, rp)).not.toMatch(/^ˈ/)
  })
  it('changes "the" and "to" before a vowel', () => expect(ipa('the end', rp)).toBe('ði ɛnd'))
  it("doesn't link R across a pause", () => expect(ipa('car, is', rp)).toBe('kɑː ɪz'))
  it('flags words it cannot find and leaves them blank', () => {
    expect(words('Zxqv 42 cup', rp).map((w) => [w.status, w.ipa === ''])).toEqual([['unknown', true], ['unknown', true], ['known', false]])
  })
  it('flags words with two pronunciations', () => expect(words('I read it', rp)[1]!.status).toBe('approximate'))
  it('handles curly apostrophes, possessives and dropped Gs', () => {
    expect(ipa('don’t', rp)).toBe('dəʊnt')
    expect(words("goin' to the teapot's lid", rp).every((w) => w.status !== 'unknown')).toBe(true)
  })
  it('keeps all the original text', () => {
    const text = '“Well,” she said – don’t you dare! (Beat.)'
    expect(transcribe(text, rp, lexicon).map((t) => t.text).join('')).toBe(text.replace('’', "'"))
  })
  it('capitalises the stressed syllable in the simple guide', () => expect(words('about', rp)[0]!.respell).toBe('uh-BOWT'))
})

describe('single rules', () => {
  it.each([
    [{ hDropping: true }, 'house', 'aʊs'],
    [{ thFronting: true }, 'think brother', 'fɪŋk ˈbɹʌvə'],
    [{ glottalT: 'widespread' as const }, 'water', 'ˈwɔːʔə'],
    [{ lVocalisation: true }, 'milk', 'mɪok'],
    [{ gDropping: true }, 'going king', 'ˈɡəʊɪn kɪŋ'],
    [{ hardNG: true }, 'singer finger sings length think', 'ˈsɪŋɡə ˈfɪŋɡə sɪŋɡz lɛŋkθ θɪŋk'],
  ])('%o: %s', (rules, text, expected) => expect(ipa(text, withRules(rules))).toBe(expected))
})

describe('variants', () => {
  const withVariants = (set: LexicalSet, variants: Partial<Pack['vowels']['KIT']['variants'][number]>[]): Pack =>
    ({ ...rp, vowels: { ...rp.vowels, [set]: { ...rp.vowels[set], variants: variants.map((v) => ({ except: [], respell: 'x', note: 'x', ...v })) } } }) as Pack
  it('"open" covers the end of a word, vowels, V, Z and R', () => {
    const pack = withVariants('PRICE', [{ before: 'open', ipa: 'ae' }])
    expect(ipa('my five fire rise nice side time', pack)).toBe('mae faev ˈfaeə ɹaez naɪs saɪd taɪm')
  })
  it('"vowel" covers a vowel in the same word, or after "the"', () => {
    expect(ipa('happy Andy, the area', withVariants('happY', [{ before: 'vowel', ipa: 'e' }]))).toBe('ˈhæpi ˈændi ðe ˈɛːɹeə')
  })
  it('matches a vowel before R to the letters before the R', () => {
    const pack = withVariants('NURSE', [{ spelt: ['e'], ipa: 'ɛː' }, { spelt: ['i'], ipa: 'ɪ' }])
    expect(ipa('nurse service whirled heard journey', pack)).toBe('nɜːs ˈsɛːvɪs wɪld hɛːd ˈdʒɜːni')
  })
})

describe('shifts', () => {
  it('finds the big RP to Leeds changes', () => {
    const sets = shiftsBetween(rp, leeds).map((s) => s.set)
    for (const set of ['BATH', 'STRUT', 'GOAT', 'FACE']) expect(sets).toContain(set)
    for (const set of ['LOT', 'NURSE', 'CHOICE']) expect(sets).not.toContain(set)
  })
  it('merges identical moves and leads with signature vowels', () => {
    const changes = mainChanges(rp, leeds)
    expect(changes[0]!.set).toBe('GOAT')
    expect(changes.find((c) => c.sets.includes('START'))!.sets).toContain('PALM')
  })
  it("doesn't mistake a missing length mark for a shorter vowel", () => {
    const moves = [...shiftsBetween(leeds, cali), ...shiftsBetween(cali, rp)].flatMap((s) => s.moves)
    expect(moves.filter((m) => /shorter|longer/.test(m))).toEqual([])
    expect(shiftsBetween(leeds, cali).map((s) => s.set)).not.toContain('FLEECE')
  })
  it('merges "nurse" and "square" in Liverpool', () => {
    expect(ipa('fur', liverpool)).toBe(ipa('fair', liverpool))
    expect(ipa('fur', leeds)).not.toBe(ipa('fair', leeds))
  })
  it('keeps "four" apart from "for" in the Valleys, but not in Liverpool', () => {
    expect(ipa('four', valleys)).not.toBe(ipa('for', valleys))
    expect(ipa('four', liverpool)).toBe(ipa('for', liverpool))
  })
  it.each([
    ['stale tail', 'steːl teɪl'], ['late day', 'leːt deɪ'], ['toes tows', 'toːz toʊz'], ['no know', 'noː noʊ'],
    ['waist', 'weːst'], ['gateway', 'ˈɡeːˌtweɪ'], ['going', 'ˈɡoːɪn'], ['homework', 'ˈhoːmˌwøːk'], ['outgoing', 'ˈəʊtˌɡoːɪn'],
  ])('follows the spelling in the Valleys: %s', (text, expected) => expect(ipa(text, valleys)).toBe(expected))
  it('writes a vowel the same way in any two accents that share it', () => {
    for (const a of Object.values(byId)) for (const b of Object.values(byId)) {
      const level = comparable(a, b)
      const shifted = new Set(shiftsBetween(a, b).map((s) => s.set))
      for (const set of SETS) {
        if (!shifted.has(set)) expect(level(a.vowels[set].ipa), `${set}: ${a.id} and ${b.id}`).toBe(level(b.vowels[set].ipa))
      }
    }
  })
  it('reverses direction', () => {
    expect(describeShift('ʌ', 'ʊ')).toContain('round the lips')
    expect(describeShift('ʊ', 'ʌ')).toContain('relax the lips, no rounding')
  })
  it('describes losing a glide and gaining an R', () => {
    expect(describeShift('eɪ', 'eː')).toEqual(['hold one steady sound, with no glide'])
    expect(describeShift('ɜː', 'ɝ')).toContain('curl or bunch the tongue for the R')
  })
  it('points to a word the learner already says with the target vowel', () => expect(familiarWord(rp, leeds, 'STRUT')).toBe('foot'))
})
