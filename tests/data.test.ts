import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { load, wikidata } from '../scripts/load.ts'
import { validateAll } from '../src/lib/validate.ts'
import { buildGraph, shortestPath } from '../src/lib/graph.ts'

const { people, links, sources, errors } = load()
const pair = (l: { a: string; b: string }) => [l.a, l.b].sort().join('|')

describe('the published data', () => {
  it('has no format errors, impossible dates or missing sources', () =>
    expect([...errors, ...validateAll(people, links, sources)]).toEqual([]))
  it('has a separate review verdict for every link, and none that says remove', () => {
    const dir = new URL('../data/reviews/', import.meta.url)
    const verdicts = new Map<string, string>()
    if (existsSync(dir)) for (const f of readdirSync(dir)) for (const row of readFileSync(new URL(f, dir), 'utf8').split('\n').filter(Boolean)) {
      const v = JSON.parse(row)
      verdicts.set(pair(v), v.verdict)
    }
    expect(links.filter(l => !['keep', 'change'].includes(verdicts.get(pair(l)) ?? '')).map(pair)).toEqual([])
  })
  it('agrees with Wikidata on who is still alive', () => {
    const dead = (p: (typeof people)[number]) => !!wikidata[p.wiki]?.died.length
    expect(people.filter(p => (p.living ? dead(p) : p.born > 1900 && !dead(p))).map(p => p.id)).toEqual([])
  })
  it('joins the 20th century to Cleopatra without disputed links', () => {
    const path = shortestPath(buildGraph(links), 'elizabeth-ii', 'cleopatra')
    expect(path).not.toBeNull()
    expect(path!.links.some(l => l.grade === 'disputed')).toBe(false)
  })
})
