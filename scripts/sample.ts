// Draws a random sample of links for the hand audit: node scripts/sample.ts <count> <seed>
import { load } from './load.ts'

const [count, seed] = [+(process.argv[2] ?? 50), +(process.argv[3] ?? 1)]
let s = seed >>> 0
const random = () => { // mulberry32
  s = (s + 0x6d2b79f5) >>> 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const { links, sources } = load()
const pool = links.map(l => l).sort((x, y) => (x.a + x.b < y.a + y.b ? -1 : 1))
for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
for (const l of pool.slice(0, count)) {
  const src = sources.get(l.source)!
  console.log(JSON.stringify({ a: l.a, b: l.b, when: [l.start, l.end], place: l.place, grade: l.grade, explain: l.explain, source: `${src.author}, ${src.title}, ${l.locator}`, url: l.url ?? src.url, terms: l.terms }))
}
