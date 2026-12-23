import audit from '../../data/audit.json'
import { links, personById } from '../lib/data.ts'
import { cutLinks, buildGraph, shortestPath } from '../lib/graph.ts'
import { when } from '../lib/format.ts'
import { DEFAULT } from './examples.ts'

const count = (grade: string) => links.filter(l => l.grade === grade).length.toLocaleString('en')
const graph = buildGraph(links)
const longest = shortestPath(graph, DEFAULT.from, DEFAULT.to)
const needed = longest ? cutLinks(graph, longest).sort((a, b) => a.start - b.start) : []
const name = (id: string) => personById.get(id)!.name
const audited = audit.rounds.flatMap(r => r.links)
const faults = audited.filter(l => l.result !== 'right')
const unfounded = faults.filter(l => l.result === 'wrong')
const percent = (n: number) => `${Math.round((n / audited.length) * 100)}%`

export function About() {
  return (
    <div className="about">
      <section id="rule">
        <h2>What counts as a meeting</h2>
        <p>Both people were there and dealt with each other. Letters, video calls and living in the same city don’t count.</p>
        <p>For {count('documented')} of the {links.length.toLocaleString('en')} meetings, a reliable source describes the meeting or a relationship that needed one, such as tutor and pupil. The rest are labelled:</p>
        <dl>
          <dt>Near certain ({count('near-certain')})</dt>
          <dd>No source describes a meeting, but the relationship makes one hard to doubt, such as spouses who lived together.</dd>
          <dt>Disputed ({count('disputed')})</dt>
          <dd>Sources conflict, historians doubt it, or the earliest account is more than 150 years later. Left out unless you include them.</dd>
        </dl>
      </section>

      <section id="checked">
        <h2>How this was made</h2>
        <p>AI agents found the meetings in named sources, and a second agent tried to disprove each one. For relatives, spouses and close colleagues, the source may be Wikipedia. No historian has checked them.</p>
        <p>AI then reread {audited.length} random meetings against their sources. <strong>{faults.length} had a fault ({percent(faults.length)})</strong>{unfounded.length === 0
          ? ', such as a wrong or unsupported date or place. The sources supported every meeting.'
          : `, and in ${unfounded.length} the source did not support the meeting.`} We fixed those, but expect a similar share among the rest.</p>
        <details>
          <summary>The {audited.length} meetings</summary>
          <table>
            <thead><tr><th>Meeting</th><th>Result</th></tr></thead>
            <tbody>
              {audited.map(l => (
                <tr key={l.a + l.b}><td>{l.names}</td><td>{l.result === 'right' ? 'Right' : l.note}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      {longest && (
        <section id="weakest">
          <h2>Weak points between {name(DEFAULT.from)} and {name(DEFAULT.to)}</h2>
          <p>The third century is the thinnest stretch. The only undisputed way across runs through Persia: Shapur I captured the emperor Valerian in 260, and Shapur’s great-grandson Hormizd fled to the Roman court. The three father-and-son steps between them are near certain.</p>
          <p>Two people might give another way across. Iamblichus may have studied under Porphyry, but scholars disagree. A Faustus was tried with a bishop of Alexandria in 257 and another suffered with a later bishop around 311, but they may be different men.</p>
          <details>
            <summary>The {needed.length} meetings this chain can’t do without</summary>
            <ul>
              {needed.map(l => <li key={l.a + l.b}>{name(l.a)} and {name(l.b)}, {when(l)}</li>)}
            </ul>
          </details>
        </section>
      )}
    </div>
  )
}
