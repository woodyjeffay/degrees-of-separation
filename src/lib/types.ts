export type Grade = 'documented' | 'near-certain' | 'disputed'

/** Years are integers. BC years are negative: 44 BC is -44. There is no year 0. */
export interface Person {
  id: string
  name: string
  /** English Wikipedia title. Used only to look up dates on Wikidata for cross-checking. */
  wiki: string
  qid: string
  /** Earliest plausible birth year. */
  born: number
  /** Latest plausible death year. Absent only for people marked as living. */
  died?: number
  living?: true
  bornCirca?: boolean
  diedCirca?: boolean
  region: string
  role: string
}

export interface Source {
  id: string
  title: string
  author: string
  /** primary: written by a participant, a reporter at the time or an early historian. scholarly: later reference work, history or biography. */
  kind: 'primary' | 'scholarly'
  /** Year the text was finished. */
  written: number
  url: string
  /** True when the url leads to the book's page, not its text. The citation check skips these; reviewers read the passage. */
  book?: boolean
}

/** Ties close enough that Wikipedia is good enough evidence. */
export const RELATIONS = ['spouse', 'partner', 'parent', 'sibling', 'grandparent', 'aunt-uncle', 'in-law', 'cousin', 'step-family', 'colleague'] as const
export type Relation = (typeof RELATIONS)[number]

export interface Link {
  a: string
  b: string
  start: number
  end: number
  /** True when the year is an estimate rather than given by the source. */
  circa?: boolean
  place: string
  grade: Grade
  /** Id of the source, and where in it to look. */
  source: string
  locator: string
  /** The exact page, when it differs from the source's main address. */
  url?: string
  /** How they were obviously known to each other. Required when the source is Wikipedia, and only used then. */
  relation?: Relation
  /** One sentence, in our own words. */
  explain: string
  /** Words that must occur close together in the source text. Used by the source checker. */
  terms: string[]
}
