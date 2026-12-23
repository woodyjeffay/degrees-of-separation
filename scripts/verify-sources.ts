// Opens every cited page and checks that the search terms sit close together in the text.
// This catches dead links and wrong citations. It does not prove the claim: that is what the review passes are for.
// Usage: node scripts/verify-sources.ts [file-prefix]
import { load } from './load.ts'
import { fetchText, findPassages } from './fetch-text.ts'

const { links, sources } = load()
const pick = (links as any[]).filter(l => !process.argv[2] || l.file.startsWith(process.argv[2]))
const byUrl = new Map<string, any[]>()
let books = 0
for (const l of pick) {
  const url = l.url ?? sources.get(l.source)?.url
  if (!url) { console.log(`NO SOURCE ${l.a} – ${l.b}: ${l.source}`); continue }
  if (!l.url && sources.get(l.source)?.book) { books++; continue }
  byUrl.set(url, [...(byUrl.get(url) ?? []), l])
}
let ok = 0, bad = 0
const queue = [...byUrl]
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let job = queue.pop(); job; job = queue.pop()) {
    const [url, ls] = job
    let text = '', err = ''
    try { text = await fetchText(url) } catch (e) { err = (e as Error).message.split('\n')[0] }
    for (const l of ls) {
      if (text && findPassages(text, l.terms, 1500, 1).length) { ok++; continue }
      bad++
      const missing = text ? l.terms.filter((t: string) => !findPassages(text, [t], 1500, 1).length) : []
      console.log(`${text ? 'NOT FOUND' : 'UNREADABLE'} ${l.file} ${l.a} – ${l.b}: ${err || (missing.length ? 'missing ' + JSON.stringify(missing) : 'terms too far apart')} ${url}`)
    }
  }
}))
console.log(`${ok} of ${ok + bad} citations confirmed${books ? `, ${books} skipped (books cited by their publisher or library page)` : ''}`)
process.exit(bad ? 1 : 0)
