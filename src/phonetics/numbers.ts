const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const SCALES: [bigint, string][] = [[1_000_000_000_000n, 'trillion'], [1_000_000_000n, 'billion'], [1_000_000n, 'million'], [1000n, 'thousand']]
const ORDINALS: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }

function underHundred(n: number): string {
  if (n < 20) return ONES[n]!
  return TENS[Math.floor(n / 10)]! + (n % 10 ? `-${ONES[n % 10]}` : '')
}

function underThousand(n: number): string {
  if (n < 100) return underHundred(n)
  return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${underHundred(n % 100)}` : ''}`
}

function cardinal(n: bigint): string {
  if (n < 1000n) return underThousand(Number(n))
  const [size, name] = SCALES.find(([s]) => n >= s)!
  const rest = n % size
  return `${cardinal(n / size)} ${name}${rest ? `${rest < 100n ? ' and' : ''} ${cardinal(rest)}` : ''}`
}

/** Four digits without a comma are nearly always a year in a script: "nineteen forty-five". */
function year(n: number): string {
  const [century, rest] = [Math.floor(n / 100), n % 100]
  if (century % 10 === 0) return rest < 10 ? cardinal(BigInt(n)) : `${underHundred(century)} ${underHundred(rest)}`
  return `${underHundred(century)} ${rest === 0 ? 'hundred' : rest < 10 ? `oh ${ONES[rest]}` : underHundred(rest)}`
}

const digits = (s: string) => [...s].map((d) => ONES[Number(d)]).join(' ')
const endWith = (words: string, change: (last: string) => string) => words.replace(/[a-z]+$/, change)
const ordinal = (words: string) => endWith(words, (w) => ORDINALS[w] ?? (w.endsWith('y') ? `${w.slice(0, -1)}ieth` : `${w}th`))
const plural = (words: string) => endWith(words, (w) => (w.endsWith('y') ? `${w.slice(0, -1)}ies` : w.endsWith('x') ? `${w}es` : `${w}s`))

function whole(written: string): string {
  const plain = written.replaceAll(',', '')
  if (/^0\d/.test(plain) || plain.length > 15) return digits(plain)
  return /^[12]\d{3}$/.test(written) ? year(Number(plain)) : cardinal(BigInt(plain))
}

/** "am" would be read as the word, as in "I am". */
const letters = (half: string) => (/a/i.test(half) ? 'a.m.' : 'pm')
const CURRENCY: Record<string, [one: string, many: string]> = { '£': ['pound', 'pounds'], $: ['dollar', 'dollars'], '€': ['euro', 'euros'] }

/**
 * Writes numbers as words, so they can be looked up: "42", "10,000", "1945", "21st", "1980s", "3.5",
 * "£3.50", "50%", "7:30pm". Numbers joined to other letters, such as "B12", are left alone.
 */
export function spellNumbers(text: string): string {
  const START = String.raw`(?<![\p{L}\p{N}]|\d[.,:])`
  const END = String.raw`(?![\p{L}\p{N}]|[.,:]\d)`
  return text
    .replace(new RegExp(String.raw`${START}(\d{1,2})[:.](\d\d)( ?[ap]m)${END}|${START}(\d{1,2}):(\d\d)${END}`, 'giu'),
      (all, h1?: string, m1?: string, half = '', h2?: string, m2?: string) => {
        const [hour, minute] = [Number(h1 ?? h2), Number(m1 ?? m2)]
        if (hour > 23 || minute > 59) return all
        const past = minute === 0 ? (half ? '' : " o'clock") : minute < 10 ? ` oh ${ONES[minute]}` : ` ${underHundred(minute)}`
        return `${underHundred(hour)}${past}${half && ` ${letters(half)}`}`
      })
    .replace(new RegExp(String.raw`${START}([£$€]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(st|nd|rd|th|['’]?s|%| ?[ap]m)?${END}`, 'giu'),
      (_, symbol: string, integer: string, fraction?: string, ending = '') => {
        const money = CURRENCY[symbol]
        if (money) {
          const amount = /^\d{4}$/.test(integer) ? cardinal(BigInt(integer)) : whole(integer)
          const coins = fraction?.length === 2 ? (fraction === '00' ? '' : ` ${underHundred(Number(fraction))}`) : undefined
          if (fraction && coins === undefined) return `${amount} point ${digits(fraction)} ${money[1]}${ending}`
          return `${amount} ${money[amount === 'one' ? 0 : 1]}${coins ?? ''}${ending}`
        }
        const words = whole(integer) + (fraction ? ` point ${digits(fraction)}` : '')
        if (ending === '%') return `${words} per cent`
        if (/m$/i.test(ending)) return `${words} ${letters(ending)}`
        return !ending ? words : /s$/i.test(ending) ? plural(words) : ordinal(words)
      })
}
