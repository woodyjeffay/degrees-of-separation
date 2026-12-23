import { load } from './load.ts'
import { buildGraph, components, shortestPath } from '../src/lib/graph.ts'
const { people, links } = load()
const g = buildGraph(links)
const nm = new Map(people.map(p => [p.id, p]))
for (const c of components(g)) { const b = c.map(i => nm.get(i)?.died ?? 0); console.log(c.length, Math.min(...b), Math.max(...b), c.length < 25 ? c.join(' ') : '') }
const comp = components(g).find(c => c.includes('origen'))!
console.log('origen side, latest deaths:', comp.map(i => nm.get(i)!).filter(p=>p.died>245 && p.died<420).sort((a,b)=>b.died-a.died).map(p=>`${p.id}(${p.born}-${p.died})`).join(' '))
const c2 = components(g).find(c => c.includes('constantine'))!
console.log('constantine side, earliest births:', c2.map(i => nm.get(i)!).sort((a,b)=>a.born-b.born).slice(0,25).map(p=>`${p.id}(${p.born}-${p.died})`).join(' '))
