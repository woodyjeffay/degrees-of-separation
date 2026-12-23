import { describe, expect, it } from 'vitest'
import { lifespan, search, when, yearsBetween } from '../src/lib/format.ts'
import type { Link, Person } from '../src/lib/types.ts'

const P = (o: Partial<Person>): Person => ({ id: 'x', name: 'X', wiki: 'X', qid: 'Q1', born: 1, died: 2, region: 'Europe', role: 'Queen', ...o })
const L = (o: Partial<Link>) => ({ start: 1, end: 1, ...o }) as Link

describe('dates in words', () => {
  it('formats lives', () => {
    expect(lifespan(P({ born: -70, died: -30 }))).toBe('70–30 BC')
    expect(lifespan(P({ born: -63, died: 14 }))).toBe('63 BC–AD 14')
    expect(lifespan(P({ born: 1961, died: undefined, living: true }))).toBe('born 1961')
    expect(lifespan(P({ born: 742, bornCirca: true, died: 814 }))).toBe('c. 742–814')
  })
  it('formats meetings', () => {
    expect(when(L({ start: -30, end: -30 }))).toBe('30 BC')
    expect(when(L({ start: -48, end: -47 }))).toBe('48–47 BC')
    expect(when(L({ start: -1, end: 14, circa: true }))).toBe('About 1 BC–AD 14')
  })
  it('skips the missing year 0', () => {
    expect(yearsBetween(-1, 1)).toBe(1)
    expect(yearsBetween(-30, 814)).toBe(843)
    expect(yearsBetween(1000, 1066)).toBe(66)
  })
})

it('finds names typed without accents', () => {
  const ps = [P({ id: 'a', name: 'Eanflæd' }), P({ id: 'b', name: 'Möngke Khan' }), P({ id: 'c', name: 'Liliʻuokalani' })]
  expect(search(ps, 'eanflaed').map(p => p.id)).toEqual(['a'])
  expect(search(ps, 'mongke').map(p => p.id)).toEqual(['b'])
  expect(search(ps, 'liliuo').map(p => p.id)).toEqual(['c'])
})
