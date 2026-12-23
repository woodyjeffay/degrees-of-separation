import raw from '../generated/data.json'
import type { Link, Person, Source } from './types.ts'

const data = raw as unknown as { people: Person[]; links: Link[]; sources: Source[] }
export const links = data.links
export const people = data.people
export const personById = new Map(people.map(p => [p.id, p]))
export const sourceById = new Map(data.sources.map(s => [s.id, s]))
