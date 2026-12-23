import { readdirSync, readFileSync, existsSync } from 'node:fs'
import type { Link, Person, Source } from '../src/lib/types.ts'

const DATA = new URL('../data/', import.meta.url).pathname

function readJsonl<T>(path: string): T[] {
  return readFileSync(path, 'utf8').split('\n').flatMap((line, i) => {
    if (!line.trim()) return []
    try { return [JSON.parse(line) as T] } catch (e) { throw new Error(`${path}:${i + 1} ${(e as Error).message}`) }
  })
}
const readDir = <T>(dir: string) =>
  readdirSync(DATA + dir).filter(f => f.endsWith('.jsonl')).sort()
    .flatMap(f => readJsonl<T>(`${DATA}${dir}/${f}`).map(row => ({ ...row, file: f })))

export interface WikidataRow { qid: string; born: number[]; died: number[]; human: boolean }
export const wikidata: Record<string, WikidataRow> =
  existsSync(DATA + 'wikidata.json') ? JSON.parse(readFileSync(DATA + 'wikidata.json', 'utf8')) : {}

/** Only read the named cluster files (plus everything they may refer to) when `only` is given. */
export function load() {
  const people = readDir<Person>('people').map(p => ({ ...p, qid: p.qid ?? wikidata[p.wiki]?.qid }))
  const links = readDir<Link>('links')
  const sources = new Map<string, Source>()
  const errors: string[] = []
  const add = (s: Source, where: string) => {
    if (sources.has(s.id)) errors.push(`${where}: duplicate source ${s.id}`)
    sources.set(s.id, s)
  }
  readJsonl<Source>(DATA + 'sources.jsonl').forEach(s => add(s, 'sources.jsonl'))
  if (existsSync(DATA + 'sources')) readDir<Source & { file: string }>('sources').forEach(({ file, ...s }) => add(s, file))
  return { people, links, sources, errors }
}
