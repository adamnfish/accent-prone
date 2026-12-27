import { expect, it } from 'vitest'
import { spellNumbers } from '../../src/phonetics/numbers.ts'

it.each([
  ['0 7 13 42 80', 'zero seven thirteen forty-two eighty'],
  ['105, 999', 'one hundred and five, nine hundred and ninety-nine'],
  ['10,000 or 1,001', 'ten thousand or one thousand and one'],
  ['1,234,567', 'one million two hundred and thirty-four thousand five hundred and sixty-seven'],
  ['1945, 1900, 1906, 2005, 2026', 'nineteen forty-five, nineteen hundred, nineteen oh six, two thousand and five, twenty twenty-six'],
  ['4500', 'four thousand five hundred'],
  ['the 1980s and the 60s', 'the nineteen eighties and the sixties'],
  ['1st 2nd 3rd 12th 20th 21st 100th', 'first second third twelfth twentieth twenty-first one hundredth'],
  ['3.5 is close.', 'three point five is close.'],
  ['I was 42.', 'I was forty-two.'],
  ['£1 £5 £3.50 $1500 £2.5m', 'one pound five pounds three pounds fifty one thousand five hundred dollars £2.5m'],
  ['50%', 'fifty per cent'],
  ['7pm, 7:30, 9:05 am, 12:00, 2.30pm', "seven pm, seven thirty, nine oh five a.m., twelve o'clock, two thirty pm"],
  ['call 0207', 'call zero two zero seven'],
  ['B12 and 4x4', 'B12 and 4x4'],
  ['No numbers – none!', 'No numbers – none!'],
])('writes "%s" as words', (text, expected) => expect(spellNumbers(text)).toBe(expected))
