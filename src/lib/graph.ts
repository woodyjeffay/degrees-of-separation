import type { Link } from './types.ts'

export type Graph = Map<string, { to: string; link: Link }[]>
export interface Path { people: string[]; links: Link[] }

/** Used only to choose between chains of equal length. */
const PENALTY = { documented: 0, 'near-certain': 1, disputed: 100 } as const

/** Disputed links are left out unless asked for. */
export function buildGraph(links: Link[], opts: { disputed?: boolean } = {}): Graph {
  const g: Graph = new Map()
  const add = (from: string, to: string, link: Link) => {
    if (!g.has(from)) g.set(from, [])
    g.get(from)!.push({ to, link })
  }
  for (const link of links) {
    if (link.grade === 'disputed' && !opts.disputed) continue
    add(link.a, link.b, link)
    add(link.b, link.a, link)
  }
  return g
}

/**
 * Breadth-first search, one layer at a time. Fewest links always wins.
 * Within a layer we keep the best-evidenced way of reaching each person.
 * `detour` (0 to 1000 per step) settles what is still a tie: the lowest total wins.
 */
export function shortestPath(g: Graph, from: string, to: string, detour: (from: string, to: string) => number = () => 0): Path | null {
  if (!g.has(from) || !g.has(to)) return null
  if (from === to) return { people: [from], links: [] }
  const best = new Map<string, { prev: string; link: Link | null; cost: number }>([[from, { prev: '', link: null, cost: 0 }]])
  let layer = [from]
  while (layer.length && !best.has(to)) {
    const next = new Map<string, { prev: string; link: Link; cost: number }>()
    for (const id of layer) {
      for (const { to: n, link } of g.get(id)!) {
        if (best.has(n)) continue
        const cost = best.get(id)!.cost + PENALTY[link.grade] * 1e6 + detour(id, n)
        const seen = next.get(n)
        if (!seen || cost < seen.cost) next.set(n, { prev: id, link, cost })
      }
    }
    for (const [id, step] of next) best.set(id, step)
    layer = [...next.keys()]
  }
  if (!best.has(to)) return null
  const people = [to]
  const links: Link[] = []
  for (let id = to; id !== from; ) {
    const step = best.get(id)!
    links.unshift(step.link!)
    people.unshift(step.prev)
    id = step.prev
  }
  return { people, links }
}

/** Links on a path with no detour: remove one and the two ends are cut off. */
export function cutLinks(g: Graph, path: Path): Link[] {
  const [from, to] = [path.people[0], path.people[path.people.length - 1]]
  return path.links.filter(cut => {
    const without: Graph = new Map([...g].map(([id, es]) => [id, es.filter(e => e.link !== cut)]))
    return shortestPath(without, from, to) === null
  })
}

export function components(g: Graph): string[][] {
  const seen = new Set<string>()
  const out: string[][] = []
  for (const start of g.keys()) {
    if (seen.has(start)) continue
    seen.add(start)
    const group = [start]
    for (let i = 0; i < group.length; i++)
      for (const { to } of g.get(group[i])!) if (!seen.has(to)) { seen.add(to); group.push(to) }
    out.push(group)
  }
  return out.sort((a, b) => b.length - a.length)
}
