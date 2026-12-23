// Checks every record, then writes the single file the site loads. Any error stops the build.
import { mkdirSync, writeFileSync } from 'node:fs'
import { load } from './load.ts'
import { validateAll } from '../src/lib/validate.ts'
import { buildGraph, components } from '../src/lib/graph.ts'

const { people, links, sources, errors } = load()
errors.push(...validateAll(people, links, sources))
if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} errors`); process.exit(1) }

// People whose last meeting was rejected in review are kept in data/people but not shown.
const met = new Set(links.flatMap(l => [l.a, l.b]))
const shown = people.filter(p => met.has(p.id))
const used = new Set(links.map(l => l.source))
mkdirSync(new URL('../src/generated', import.meta.url), { recursive: true })
writeFileSync(new URL('../src/generated/data.json', import.meta.url), JSON.stringify({
  people: shown.map(({ wiki, file, ...p }: any) => p).sort((a, b) => a.name.localeCompare(b.name)),
  links: links.map(({ terms, file, ...l }: any) => l),
  sources: [...sources.values()].filter(s => used.has(s.id)),
}))
const count = (g: string) => links.filter(l => l.grade === g).length
console.log(`${shown.length} people, ${links.length} meetings (${count('documented')} documented, ${count('near-certain')} near certain, ${count('disputed')} disputed), ${used.size} sources`)
const groups = components(buildGraph(links))
console.log(`connected groups without disputed links: ${groups.map(g => g.length).join(', ')}`)
const inMain = new Set(groups[0])
const out = shown.filter(p => !inMain.has(p.id)).map(p => p.id)
if (out.length) console.log(`outside the main group: ${out.join(', ')}`)
