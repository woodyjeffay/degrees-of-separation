// Look inside a source: node scripts/evidence.ts <url> <term> [<term>…] [-w 1200] [-n 2]
// Many at once:         node scripts/evidence.ts --batch lookups.txt   (one "url | term | term" per line)
import { readFileSync } from 'node:fs'
import { fetchText, findPassages } from './fetch-text.ts'

const args = process.argv.slice(2)
const opt = (f: string, d: number) => { const i = args.indexOf(f); return i < 0 ? d : +args.splice(i, 2)[1] }
const w = opt('-w', 1200), n = opt('-n', 2)
const jobs = args[0] === '--batch'
  ? readFileSync(args[1], 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('//')).map(l => l.split(' | ').map(s => s.trim()))
  : [args]

const out = await Promise.all(jobs.map(async ([url, ...terms]) => {
  const head = `\n=== ${url}  [${terms.join(' + ')}]\n`
  try {
    const ps = findPassages(await fetchText(url), terms, w, n)
    return head + (ps.length ? ps.map(p => `--- at ${p.at}, span ${p.span}\n${p.text}`).join('\n') : 'NOT FOUND')
  } catch (e) { return head + 'FAILED: ' + (e as Error).message.split('\n')[0] }
}))
console.log(out.join('\n'))
