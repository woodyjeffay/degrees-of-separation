// Usage: node scripts/wikidata.ts [file-prefix]. With a prefix it only prints, and saves nothing.
// Looks up each person's Wikidata id and life dates, so ours can be cross-checked. Results are kept in data/wikidata.json.
import { writeFileSync } from 'node:fs'
import { load, wikidata, type WikidataRow } from './load.ts'

const UA = { 'User-Agent': 'history-source-checker/1.0' }
const get = async (u: string): Promise<any> => {
  for (let i = 0; ; i++) {
    const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) })
    if (r.ok) return r.json()
    if (i === 5) throw new Error(`HTTP ${r.status}`)
    const wait = +(r.headers.get('retry-after') ?? 0) || 4 * (i + 1)
    console.error(`HTTP ${r.status}, waiting ${wait}s`)
    await new Promise(f => setTimeout(f, (wait + 1) * 1000))
  }
}
const chunk = <T>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))

const prefix = process.argv[2] ?? ''
const people = (load().people as any[]).filter(p => p.file.startsWith(prefix))
const todo = [...new Set(people.map(p => p.wiki))].filter(t => t && !wikidata[t])
const qids = new Map<string, string>()
// One request at a time: Wikimedia rate-limits parallel calls.
for (const titles of chunk(todo, 50)) {
  const r = await get(`https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(titles.join('|'))}`)
  const alias = new Map<string, string>()
  for (const x of [...(r.query.normalized ?? []), ...(r.query.redirects ?? [])]) alias.set(x.from, x.to)
  const byTitle = new Map(Object.values<any>(r.query.pages).map(p => [p.title, p.pageprops?.wikibase_item]))
  for (const t of titles) {
    let x = t
    while (alias.has(x)) x = alias.get(x)!
    if (byTitle.get(x)) qids.set(t, byTitle.get(x))
  }
}
// Saved after every batch, so a run that is cut short can carry on where it stopped.
function save() {
  if (prefix) return
  const sorted = Object.fromEntries(Object.entries(wikidata).sort(([a], [b]) => a < b ? -1 : 1))
  writeFileSync(new URL('../data/wikidata.json', import.meta.url), JSON.stringify(sorted).replaceAll('},"', '},\n"') + '\n')
}
const years = (claims: any[] = []) => claims.filter(c => c.rank !== 'deprecated').flatMap(c => {
  const v = c.mainsnak.datavalue?.value
  return v && v.precision >= 7 ? [+v.time.slice(0, v.time.indexOf('-', 1))] : []
})
for (const part of chunk([...qids], 50)) {
  const r = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${part.map(p => p[1]).join('|')}`)
  for (const [title, qid] of part) {
    const c = r.entities[qid]?.claims ?? {}
    wikidata[title] = {
      qid, born: years(c.P569), died: years(c.P570),
      human: (c.P31 ?? []).some((x: any) => x.mainsnak.datavalue?.value?.id === 'Q5'),
    } satisfies WikidataRow
  }
  save()
}

for (const p of people) {
  const w = wikidata[p.wiki]
  if (!w) { console.log(`NO MATCH  ${p.id}: no Wikidata item for "${p.wiki}"`); continue }
  if (!w.human) console.log(`NOT HUMAN ${p.id}: ${w.qid}`)
  const far = (ys: number[], y: number, slack: number) => ys.length && !ys.some(x => Math.abs(x - y) <= slack)
  if (p.living && w.died.length) console.log(`HAS DIED  ${p.id}: Wikidata ${w.died}`)
  if (!p.living && !w.died.length) console.log(`NO DEATH  ${p.id}: Wikidata has no death date`)
  if (far(w.born, p.born, p.bornCirca ? 12 : 1)) console.log(`BIRTH     ${p.id}: ours ${p.born}, Wikidata ${w.born}`)
  if (!p.living && far(w.died, p.died, p.diedCirca ? 12 : 1)) console.log(`DEATH     ${p.id}: ours ${p.died}, Wikidata ${w.died}`)
}
console.log(`${people.length} people checked`)
