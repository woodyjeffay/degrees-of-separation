// Print a chain: node scripts/chain.ts <from> <to> [--disputed]
import { load } from './load.ts'
import { buildGraph, cutLinks, shortestPath } from '../src/lib/graph.ts'

const { people, links, sources } = load()
const [from, to] = process.argv.slice(2).filter(a => !a.startsWith('--'))
const g = buildGraph(links, { disputed: process.argv.includes('--disputed') })
const path = shortestPath(g, from, to)
if (!path) { console.log('No chain found.'); process.exit(1) }
const name = (id: string) => people.find(p => p.id === id)?.name ?? id
const cuts = new Set(cutLinks(g, path))
console.log(name(path.people[0]))
path.links.forEach((l, i) => {
  const s = sources.get(l.source)!
  console.log(`  ${cuts.has(l) ? '!' : '|'} ${l.start}${l.end !== l.start ? '…' + l.end : ''} ${l.place} [${l.grade}] ${s.author}, ${s.title}, ${l.locator}\n${name(path.people[i + 1])}`)
})
console.log(`\n${path.links.length} links. "!" marks a link with no way round it.`)
