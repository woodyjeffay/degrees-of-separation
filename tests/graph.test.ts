import { describe, expect, it } from 'vitest'
import { buildGraph, shortestPath, cutLinks, components } from '../src/lib/graph.ts'
import type { Grade, Link } from '../src/lib/types.ts'

const L = (a: string, b: string, grade: Grade = 'documented'): Link => ({
  a, b, grade, start: 1, end: 1, place: 'x', source: 't', locator: '1', explain: 'x', terms: ['x'],
})
const ids = (links: Link[], from: string, to: string, disputed = false) =>
  shortestPath(buildGraph(links, { disputed }), from, to)?.people

describe('path search', () => {
  const links = [L('a', 'b'), L('b', 'c'), L('c', 'd'), L('a', 'x', 'disputed'), L('x', 'd', 'disputed'), L('m', 'n')]
  it('finds the shortest chain', () => expect(ids([...links, L('a', 'c')], 'a', 'd')).toEqual(['a', 'c', 'd']))
  it('leaves disputed links out by default', () => expect(shortestPath(buildGraph(links), 'a', 'd')?.people).toEqual(['a', 'b', 'c', 'd']))
  it('uses disputed links only when asked', () => expect(ids(links, 'a', 'd', true)).toEqual(['a', 'x', 'd']))
  it('returns the link between each pair, in order', () => {
    const p = shortestPath(buildGraph(links), 'd', 'a')!
    expect(p.links).toHaveLength(p.people.length - 1)
    p.links.forEach((l, i) => expect([l.a, l.b].sort()).toEqual([p.people[i], p.people[i + 1]].sort()))
  })
  it('works in both directions', () => expect(ids(links, 'd', 'a')).toEqual(['d', 'c', 'b', 'a']))
  it('returns null when there is no chain', () => expect(shortestPath(buildGraph(links), 'a', 'm')).toBeNull())
  it('returns null for unknown people', () => expect(shortestPath(buildGraph(links), 'a', 'zzz')).toBeNull())
  it('returns one person for the same start and end', () => expect(ids(links, 'a', 'a')).toEqual(['a']))
  it('prefers documented over near-certain at equal length', () =>
    expect(ids([L('a', 'p', 'near-certain'), L('p', 'z', 'near-certain'), L('a', 'q'), L('q', 'z')], 'a', 'z')).toEqual(['a', 'q', 'z']))
  it('never lengthens a chain to get a better grade', () =>
    expect(ids([L('a', 'z', 'near-certain'), L('a', 'q'), L('q', 'z')], 'a', 'z')).toEqual(['a', 'z']))
  it('breaks remaining ties by detour, but never over grade or length', () => {
    const tie = [L('a', 'p'), L('p', 'z'), L('a', 'q'), L('q', 'z')]
    const via = (bad: string) => (_: string, to: string) => (to === bad ? 1000 : 0)
    const go = (es: Link[], bad: string) => shortestPath(buildGraph(es), 'a', 'z', via(bad))?.people
    expect(go(tie, 'p')).toEqual(['a', 'q', 'z'])
    expect(go(tie, 'q')).toEqual(['a', 'p', 'z'])
    expect(go([L('a', 'p'), L('p', 'z'), L('a', 'q', 'near-certain'), L('q', 'z')], 'p')).toEqual(['a', 'p', 'z'])
  })
  it('matches brute force on random graphs', () => {
    let s = 7
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let t = 0; t < 60; t++) {
      const n = 8, es: Link[] = []
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (rnd() < 0.22) es.push(L('' + i, '' + j))
      const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)))
      for (const e of es) d[+e.a][+e.b] = d[+e.b][+e.a] = 1
      for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j])
      const g = buildGraph(es)
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const p = shortestPath(g, '' + i, '' + j)
        expect(p ? p.links.length : i === j ? 0 : Infinity).toBe(d[i][j])
      }
    }
  })
})

it('finds links whose loss would split the chain', () => {
  const g = buildGraph([L('a', 'b'), L('b', 'c'), L('c', 'a'), L('c', 'd')])
  expect(cutLinks(g, shortestPath(g, 'a', 'd')!).map(l => [l.a, l.b])).toEqual([['c', 'd']])
})
it('groups people into connected components, largest first', () =>
  expect(components(buildGraph([L('a', 'b'), L('b', 'c'), L('m', 'n')])).map(c => c.length)).toEqual([3, 2]))
