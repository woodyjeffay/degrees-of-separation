import type { Path } from '../lib/graph.ts'
import { lifespan, when } from '../lib/format.ts'
import { personById, sourceById } from '../lib/data.ts'

const GRADE = { 'near-certain': 'Near certain', disputed: 'Disputed' } as const

export function Chain({ path }: { path: Path }) {
  return (
    <ol className="chain">
      {path.people.map((id, i) => {
        const p = personById.get(id)!
        const l = path.links[i]
        const s = l && sourceById.get(l.source)!
        return (
          <li key={id} id={`step-${i}`} tabIndex={-1} className={l ? l.grade : 'last'}>
            <h3>{p.name}</h3>
            <p className="who">{p.role}, {lifespan(p)}</p>
            {l && (
              <div className="meeting">
                <p className="where"><strong>{when(l)}{l.place !== 'Place not recorded' && `, ${l.place}`}</strong>{' '}{l.grade !== 'documented' && <span className="grade">{GRADE[l.grade]}</span>}</p>
                <p>{l.explain}</p>
                <p className="source">
                  <a href={l.url ?? s.url} target="_blank" rel="noreferrer">{s.title.includes(s.author) ? '' : `${s.author}, `}<cite>{s.title}</cite></a>, {l.locator}
                </p>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
