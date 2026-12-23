import { RELATIONS, type Link, type Person, type Source } from './types.ts'
import { lastYear } from './format.ts'

const GRADES = ['documented', 'near-certain', 'disputed']
/** These can suggest a link but never prove one. Wikisource is allowed: it hosts the original texts. English Wikipedia is allowed for close ties only: see validateLink. */
const NOT_SOURCES = /(^|\.)((?<!^en\.)wikipedia|wikidata|dbpedia|fandom|geni|quora|reddit)\.(org|com)$/i
const WIKIPEDIA = /^https?:\/\/en\.wikipedia\.org\//i
/** Fan-written or gossip sites. Living people deserve the same standard of evidence, or a higher one. */
const UNRELIABLE = /(^|\.)(imdb|famousbirthdays|whosdatedwho|tmz|dailymail|thesun|knowyourmeme|everipedia|ethnicelebs|thefamouspeople|nationalenquirer)\.(com|co\.uk|org)$/i
const MAX_LIFESPAN = 115
/** An early source written longer than this after the event only supports a disputed link. */
export const MAX_SOURCE_GAP = 150

const isYear = (y: unknown): y is number => Number.isInteger(y)

export function validatePerson(p: Person): string[] {
  const e: string[] = []
  const thisYear = new Date().getFullYear()
  if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) e.push(`${p.id}: bad id`)
  if (!p.name || !p.role || !p.region) e.push(`${p.id}: missing name, role or region`)
  if (!/^Q\d+$/.test(p.qid ?? '')) e.push(`${p.id}: missing Wikidata id`)
  if (!isYear(p.born)) e.push(`${p.id}: missing birth year`)
  if (p.living && p.died !== undefined) e.push(`${p.id}: marked living but has a death year`)
  if (!p.living && (!isYear(p.died) || p.died > thisYear)) e.push(`${p.id}: must have died, or be marked living`)
  const end = lastYear(p)
  if (p.born === 0 || p.died === 0) e.push(`${p.id}: there is no year 0`)
  if (end < p.born) e.push(`${p.id}: died before being born`)
  if (end - p.born > MAX_LIFESPAN) e.push(`${p.id}: lived over ${MAX_LIFESPAN} years`)
  return e
}

export function validateSource(s: Source): string[] {
  const e: string[] = []
  if (!s.id || !s.title?.trim() || !s.author?.trim()) e.push(`${s.id}: source needs an id, title and author`)
  if (s.kind !== 'primary' && s.kind !== 'scholarly') e.push(`${s.id}: unknown source kind`)
  if (!isYear(s.written)) e.push(`${s.id}: source needs the year it was written`)
  e.push(...checkUrl(s.url, s.id))
  return e
}

function checkUrl(url: string, at: string): string[] {
  try {
    const { hostname, protocol } = new URL(url)
    if (!/^https?:$/.test(protocol)) return [`${at}: bad source url`]
    if (NOT_SOURCES.test(hostname) || UNRELIABLE.test(hostname)) return [`${at}: ${hostname} cannot be a source`]
    return []
  } catch { return [`${at}: bad source url`] }
}

export function validateLink(l: Link, people: Map<string, Person>, sources: Map<string, Source>): string[] {
  const at = `${l.a} – ${l.b}`
  const e: string[] = []
  if (l.a === l.b) e.push(`${at}: a person cannot meet themselves`)
  if (!GRADES.includes(l.grade)) e.push(`${at}: unknown grade "${l.grade}"`)
  if (!isYear(l.start) || !isYear(l.end)) e.push(`${at}: missing year`)
  if (l.start === 0 || l.end === 0) e.push(`${at}: there is no year 0`)
  if (l.end < l.start) e.push(`${at}: ends before it starts`)
  for (const id of [l.a, l.b]) {
    const p = people.get(id)
    if (!p) { e.push(`${at}: unknown person ${id}`); continue }
    if (l.start < p.born) e.push(`${at}: happens before ${id} was born (${p.born})`)
    if (l.end > lastYear(p)) e.push(p.living ? `${at}: is in the future` : `${at}: happens after ${id} died (${p.died})`)
  }
  if (!l.place?.trim()) e.push(`${at}: missing place`)
  if (!l.explain?.trim()) e.push(`${at}: missing explanation`)
  else if (l.explain.length > 260) e.push(`${at}: explanation too long (${l.explain.length})`)
  if (!l.terms?.length) e.push(`${at}: missing search terms`)
  if (!l.locator?.trim()) e.push(`${at}: missing locator`)
  if (l.url) e.push(...checkUrl(l.url, at))
  const src = sources.get(l.source)
  if (!src) e.push(`${at}: unknown source ${l.source}`)
  else if (WIKIPEDIA.test(l.url ?? src.url) && !RELATIONS.includes(l.relation!)) e.push(`${at}: Wikipedia is only a source for close ties, so this needs a "relation"`)
  else if (src.written < l.start) e.push(`${at}: ${src.id} was written before this happened`)
  else if (src.kind === 'primary' && l.grade !== 'disputed' && src.written - l.end > MAX_SOURCE_GAP)
    e.push(`${at}: ${src.id} was written ${src.written - l.end} years later, so this must be disputed`)
  return e
}

export function validateAll(people: Person[], links: Link[], sources: Map<string, Source>): string[] {
  const e: string[] = []
  const map = new Map<string, Person>()
  const qids = new Map<string, string>()
  for (const p of people) {
    if (map.has(p.id)) e.push(`${p.id}: duplicate person`)
    if (p.qid && qids.has(p.qid)) e.push(`${p.id}: same Wikidata id as ${qids.get(p.qid)}`)
    map.set(p.id, p)
    qids.set(p.qid, p.id)
    e.push(...validatePerson(p))
  }
  for (const s of sources.values()) e.push(...validateSource(s))
  const pairs = new Set<string>()
  for (const l of links) {
    const key = [l.a, l.b].sort().join('|')
    if (pairs.has(key)) e.push(`${key}: duplicate link`)
    pairs.add(key)
    e.push(...validateLink(l, map, sources))
  }
  return e
}
