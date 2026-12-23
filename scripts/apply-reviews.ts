// Applies the verdicts in data/reviews to the link files. Safe to run twice.
// Usage: node scripts/apply-reviews.ts [file-prefix …]
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const DATA = new URL('../data/', import.meta.url).pathname
const key = (l: any) => [l.a, l.b].sort().join('|')
const rows = (f: string) => readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l))
const verdicts = new Map<string, any>()
if (existsSync(DATA + 'reviews')) for (const f of readdirSync(DATA + 'reviews').filter(f => f.endsWith('.jsonl')).sort())
  for (const v of rows(`${DATA}reviews/${f}`)) verdicts.set(key(v), { ...verdicts.get(key(v)), ...v, set: { ...verdicts.get(key(v))?.set, ...v.set } })

const only = process.argv.slice(2)
const n = { keep: 0, change: 0, remove: 0, unreviewed: 0 }
const missing: string[] = []
for (const f of readdirSync(DATA + 'links').filter(f => !only.length || only.some(p => f.startsWith(p)))) {
  const out = rows(`${DATA}links/${f}`).flatMap(l => {
    const v = verdicts.get(key(l))
    if (!v) { n.unreviewed++; missing.push(`${f} ${key(l)}`); return [l] }
    n[v.verdict as keyof typeof n]++
    return v.verdict === 'remove' ? [] : [{ ...l, ...v.set }]
  })
  writeFileSync(`${DATA}links/${f}`, out.map(l => JSON.stringify(l)).join('\n') + '\n')
}
console.log(n)
if (missing.length) console.log('No verdict for:\n' + missing.join('\n'))
