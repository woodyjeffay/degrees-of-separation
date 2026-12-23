// Check one cluster while others are still being written: node scripts/check.ts <file-prefix>
import { load } from './load.ts'
import { validateAll } from '../src/lib/validate.ts'

const prefix = process.argv[2] ?? ''
const { people, links, sources, errors } = load()
const mine = <T>(xs: T[]) => (xs as any[]).filter(x => x.file.startsWith(prefix))
const ps = mine(people), ls = mine(links)
const ids = new Set([...ps.map(p => p.id), ...ls.flatMap(l => [l.a, l.b])])
const pair = (l: any) => [l.a, l.b].sort().join('|')
const pairs = new Set(ls.map(pair))
const all = validateAll(
  people.filter(p => ids.has(p.id)).map(p => ({ ...p, qid: p.qid ?? 'Q0' + people.indexOf(p) })),
  links.filter(l => pairs.has(pair(l))),
  new Map([...sources].filter(([id]) => ls.some(l => l.source === id))),
)
const seen = [...errors, ...all]
const words = ls.filter(l => l.explain.split(/[.!?]\s/).length > 2).map(l => `${l.a} – ${l.b}: explanation must be one sentence`)
console.log([...seen, ...words].join('\n') || 'no errors')
console.log(`${ps.length} people, ${ls.length} links in ${prefix || 'all files'}`)
