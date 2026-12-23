import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { blockedBy } from './robots.ts'

const run = promisify(execFile)
const CACHE = new URL('../.cache/', import.meta.url).pathname
const UA = 'Mozilla/5.0 (compatible; history-source-checker)'

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', aelig: 'æ', AElig: 'Æ', eacute: 'é', egrave: 'è', uuml: 'ü', ouml: 'ö', auml: 'ä' }
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&(\w+);/g, (m, n) => ENT[n] ?? m)
    .replace(/ ?(&shy;|\u00ad) ?/g, '')
    .replace(/\s+/g, ' ')
}

const robots = new Map<string, Promise<string>>()
/** A missing file (4xx) means no rules, as the robots.txt standard says. Any other failure means we do not know, so we do not read. */
async function readRobots(origin: string): Promise<string> {
  let last = ''
  for (let i = 0; i < 3; i++) {
    try {
      const { stdout } = await run('curl', ['-sS', '-L', '--compressed', '-m', '15', '-A', UA, '-w', '\n%{http_code}', origin + '/robots.txt'], { maxBuffer: 5e6 })
      const cut = stdout.lastIndexOf('\n')
      last = stdout.slice(cut + 1)
      if (last.startsWith('2')) return stdout.slice(0, cut)
      if (last.startsWith('4')) return ''
      // Some old servers answer 500 for every missing file. Ask for one that cannot exist, to tell the two apart.
      if (last === '500') {
        const { stdout: code } = await run('curl', ['-sS', '-m', '15', '-A', UA, '-o', '/dev/null', '-w', '%{http_code}', origin + '/no-such-file-7319.txt'])
        if (code === '500') return ''
      }
    } catch (e) { last = (e as Error).message.split('\n')[0].slice(0, 80) }
    await new Promise(f => setTimeout(f, 800 * (i + 1)))
  }
  throw new Error(`BLOCKED: could not read ${origin}/robots.txt (${last}). Use another source.`)
}
export async function checkRobots(url: string) {
  const { origin, pathname, search } = new URL(url)
  if (!robots.has(origin)) robots.set(origin, readRobots(origin))
  const agent = blockedBy(await robots.get(origin)!, pathname + search)
  if (agent) throw new Error(`BLOCKED: robots.txt refuses ${agent === '*' ? 'automated readers' : 'Claude'} here. Use another source.`)
}

/** Downloads a page once, then reads it from .cache. Returns plain text. */
export async function fetchText(url: string): Promise<string> {
  url = url.replace(/#.*$/, '')
  mkdirSync(CACHE, { recursive: true })
  const file = CACHE + createHash('sha1').update(url).digest('hex') + '.txt'
  if (existsSync(file)) return readFileSync(file, 'utf8')
  await checkRobots(url)
  // curl copes with old servers and odd encodings better than fetch does.
  const { stdout } = await run('curl', ['-sS', '-L', '--compressed', '-m', '25', '--retry', '1', '-A', UA, '-w', '\n%{http_code} %{content_type}', url], { encoding: 'buffer', maxBuffer: 80e6 })
  const cut = stdout.lastIndexOf(10)
  const status = stdout.subarray(cut + 1).toString()
  if (!status.startsWith('200')) throw new Error(`HTTP ${status}`)
  let body = stdout.subarray(0, cut)
  if (body.subarray(0, 5).toString() === '%PDF-') throw new Error('PDF: not supported')
  const latin = /charset=["']?(iso-8859-1|windows-1252)/i.test(status + body.subarray(0, 3000).toString('latin1'))
  const raw = new TextDecoder(latin ? 'windows-1252' : 'utf-8').decode(body)
  const text = htmlToText(raw)
  if (text.length < 200) throw new Error('page is nearly empty')
  writeFileSync(file, text)
  return text
}

const fold = (s: string) => s.replace(/æ/g, 'ae').replace(/Æ/g, 'Ae').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase()

/** Finds the tightest stretches of text that contain every term. */
export function findPassages(text: string, terms: string[], window = 1200, max = 3, pad = 220): { at: number; span: number; text: string }[] {
  const chars = [...text].map(c => { const f = fold(c); return f.length === 1 ? f : f.length > 1 ? f[0] : ' ' }).join('')
  const src = [...text]
  const hits: { at: number; t: number; len: number }[] = []
  terms.forEach((term, t) => {
    const f = [...term].map(c => { const x = fold(c); return x.length === 1 ? x : x.length > 1 ? x[0] : ' ' }).join('')
    for (let i = chars.indexOf(f); i >= 0; i = chars.indexOf(f, i + 1)) hits.push({ at: i, t, len: f.length })
  })
  hits.sort((x, y) => x.at - y.at)
  const found: { at: number; end: number }[] = []
  const count = new Array(terms.length).fill(0)
  let have = 0, lo = 0
  for (let hi = 0; hi < hits.length; hi++) {
    if (count[hits[hi].t]++ === 0) have++
    while (have === terms.length) {
      const at = hits[lo].at, end = hits[hi].at + hits[hi].len
      if (end - at <= window) found.push({ at, end })
      if (--count[hits[lo].t] === 0) have--
      lo++
    }
  }
  found.sort((x, y) => (x.end - x.at) - (y.end - y.at))
  const keep: typeof found = []
  for (const f of found) if (keep.length < max && keep.every(k => Math.abs(k.at - f.at) > window)) keep.push(f)
  return keep.map(f => ({ at: f.at, span: f.end - f.at, text: src.slice(Math.max(0, f.at - pad), f.end + pad).join('').trim() }))
}
