import type { Link, Person } from './types.ts'

export const year = (y: number) => (y < 0 ? `${-y} BC` : `${y}`)

/** The death year, or this year for someone still alive. */
export const lastYear = (p: Person) => p.died ?? new Date().getFullYear()

export function lifespan(p: Person): string {
  if (p.died === undefined) return `born ${p.bornCirca ? 'about ' : ''}${year(p.born)}`
  const b = (p.bornCirca ? 'c. ' : '') + (p.born < 0 && p.died < 0 && !p.diedCirca ? -p.born : year(p.born))
  const d = (p.diedCirca ? 'c. ' : '') + (p.born < 0 && p.died > 0 ? `AD ${p.died}` : year(p.died))
  return `${b}–${d}`
}

export function when(l: Link): string {
  const c = l.circa ? 'About ' : ''
  if (l.start === l.end) return c + year(l.start)
  if (l.end < 0) return `${c}${-l.start}–${-l.end} BC`
  if (l.start < 0) return `${c}${-l.start} BC–AD ${l.end}`
  return `${c}${l.start}–${l.end}`
}

/** Years between two dates. There is no year 0, so crossing BC to AD loses one. */
export const yearsBetween = (a: number, b: number) => Math.abs(b - a) - (Math.sign(a) !== Math.sign(b) ? 1 : 0)

export const fold = (s: string) =>
  s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036fʻ’'ʿʾ]/g, '').toLowerCase()

/** Name matches first, then role and region. */
export function search(people: Person[], q: string): Person[] {
  const words = fold(q).split(/\s+/).filter(Boolean)
  if (!words.length) return people
  const scored = people.flatMap(p => {
    const name = fold(p.name), rest = fold(`${p.role} ${p.region}`)
    if (!words.every(w => name.includes(w) || rest.includes(w))) return []
    const score = name.startsWith(words[0]) ? 0 : name.split(/[\s-]/).some(n => n.startsWith(words[0])) ? 1 : name.includes(words[0]) ? 2 : 3
    return [{ p, score }]
  })
  return scored.sort((a, b) => a.score - b.score).map(s => s.p)
}
