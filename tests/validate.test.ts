import { describe, expect, it } from 'vitest'
import { validateLink as check, validatePerson, validateSource, validateAll } from '../src/lib/validate.ts'
import type { Link, Person, Source } from '../src/lib/types.ts'

const P = (id: string, born: number, died: number): Person => ({ id, name: id, wiki: id, qid: 'Q1', born, died, region: 'Europe', role: 'Test' })
const people = new Map([P('cleo', -69, -30), P('caesar', -100, -44), P('nero', 37, 68), P('old', 1, 90)].map(p => [p.id, p]))
const S = (o: Partial<Source> = {}): Source => ({ id: 'war', title: 'Alexandrian War', author: 'Unknown', kind: 'primary', written: -40, url: 'https://example.org/x', ...o })
const sources = new Map([S(), S({ id: 'late', written: 200 }), S({ id: 'modern', written: 1890, kind: 'scholarly' })].map(s => [s.id, s]))
const validateLink = (l: Link, p: Map<string, Person>) => check(l, p, sources)
const L = (o: Partial<Link> = {}): Link => ({
  a: 'cleo', b: 'caesar', start: -48, end: -47, place: 'Alexandria', grade: 'documented',
  source: 'war', locator: '33',
  explain: 'Caesar restored her to the throne while living in the palace.', terms: ['Cleopatra', 'Caesar'], ...o,
})

describe('date checks', () => {
  it('accepts a meeting inside both lifetimes', () => expect(validateLink(L(), people)).toEqual([]))
  it('rejects a meeting after one person died', () => expect(validateLink(L({ start: -43, end: -43 }), people).join()).toMatch(/after caesar died/))
  it('rejects a meeting before one person was born', () => expect(validateLink(L({ a: 'nero', b: 'old', start: 30, end: 30 }), people).join()).toMatch(/before nero was born/))
  it('rejects a range that only partly fits', () => expect(validateLink(L({ start: -48, end: -40 }), people)).not.toEqual([]))
  it('rejects people whose lives never overlapped', () => expect(validateLink(L({ b: 'nero', start: -40, end: -40 }), people)).not.toEqual([]))
  it('rejects a reversed range', () => expect(validateLink(L({ start: -47, end: -48 }), people).join()).toMatch(/ends before/))
  it('rejects the year zero', () => expect(validateLink(L({ start: 0, end: 0 }), people).join()).toMatch(/year 0/))
  it('accepts a meeting in the year of death or birth', () => {
    expect(validateLink(L({ start: -44, end: -44 }), people)).toEqual([])
    expect(validateLink(L({ a: 'nero', b: 'old', start: 37, end: 37, source: 'late', grade: 'disputed' }), people)).toEqual([])
  })
  it('handles lives that cross the BC/AD line', () => {
    const m = new Map([P('x', -20, 14), P('y', -10, 30)].map(p => [p.id, p]))
    expect(validateLink(L({ a: 'x', b: 'y', start: -5, end: 10, source: 'late', grade: 'disputed' }), m)).toEqual([])
  })
})

describe('evidence checks', () => {
  it('accepts Wikipedia for close ties only', () => {
    const url = 'https://en.wikipedia.org/wiki/X'
    expect(validateLink(L({ url, relation: 'spouse' }), people)).toEqual([])
    expect(validateLink(L({ url }), people).join()).toMatch(/only a source for close ties/)
    expect(validateLink(L({ url, relation: 'pen friend' as never }), people).join()).toMatch(/only a source for close ties/)
  })
  it('rejects Wikidata and other Wikipedias as sources', () => {
    for (const url of ['https://fr.wikipedia.org/wiki/X', 'https://www.wikidata.org/wiki/Q1']) {
      expect(validateLink(L({ url }), people).join()).toMatch(/cannot be a source/)
      expect(validateSource(S({ url })).join()).toMatch(/cannot be a source/)
    }
  })
  it('allows Wikisource, which hosts the original texts', () =>
    expect(validateLink(L({ url: 'https://en.wikisource.org/wiki/X' }), people)).toEqual([]))
  it('forces late narratives to be disputed', () => {
    expect(validateLink(L({ source: 'late' }), people).join()).toMatch(/must be disputed/)
    expect(validateLink(L({ source: 'late', grade: 'disputed' }), people)).toEqual([])
  })
  it('does not apply that rule to modern scholarship', () =>
    expect(validateLink(L({ source: 'modern' }), people)).toEqual([]))
  it('rejects a source older than the event', () =>
    expect(validateLink(L({ a: 'nero', b: 'old', start: 60, end: 60 }), people).join()).toMatch(/written before/))
  it('rejects missing evidence fields', () => {
    expect(validateLink(L({ place: '' }), people)).not.toEqual([])
    expect(validateLink(L({ explain: '' }), people)).not.toEqual([])
    expect(validateLink(L({ terms: [] }), people)).not.toEqual([])
    expect(validateLink(L({ locator: '' }), people)).not.toEqual([])
    expect(validateLink(L({ source: 'nope' }), people).join()).toMatch(/unknown source/)
  })
  it('rejects unknown people, self links and bad grades', () => {
    expect(validateLink(L({ b: 'nobody' }), people).join()).toMatch(/unknown person/)
    expect(validateLink(L({ b: 'cleo' }), people).join()).toMatch(/themselves/)
    expect(validateLink(L({ grade: 'probable' as never }), people).join()).toMatch(/grade/)
  })
})

describe('people', () => {
  it('rejects anyone without a death year', () => expect(validatePerson({ ...P('x', 1900, 1980), died: undefined as never }).join()).toMatch(/must have died/))
  it('accepts a living person only when marked as living', () => {
    const { died: _, ...alive } = P('x', 1961, 2000)
    expect(validatePerson({ ...alive, living: true })).toEqual([])
    expect(validatePerson({ ...P('x', 1961, 2000), living: true }).join()).toMatch(/living but has a death year/)
    expect(validatePerson({ ...alive, born: 1850, living: true }).join()).toMatch(/lived over/)
  })
  it('rejects a meeting with a living person in the future', () => {
    const { died: _, ...alive } = P('caesar', 1961, 2000)
    const now = new Map([['caesar', { ...alive, living: true as const }], ['cleopatra', P('cleopatra', 1950, 2020)]])
    expect(validateLink(L({ start: 2999, end: 2999 }), now).join()).toMatch(/in the future/)
  })
  it('rejects fan sites and gossip sites as sources', () =>
    expect(validateSource({ id: 's', title: 'T', author: 'A', kind: 'primary', written: 2020, url: 'https://www.imdb.com/name/x' }).join()).toMatch(/cannot be a source/))
  it('rejects a death in the future', () => expect(validatePerson(P('x', 1900, 2999)).join()).toMatch(/must have died/))
  it('rejects impossible lifespans', () => {
    expect(validatePerson(P('x', 1900, 1850))).not.toEqual([])
    expect(validatePerson(P('x', 1000, 1200))).not.toEqual([])
  })
})

it('rejects the same pair twice, in either order', () =>
  expect(validateAll([...people.values()], [L(), L({ a: 'caesar', b: 'cleo' })], sources).join()).toMatch(/duplicate/))
