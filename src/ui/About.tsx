import audit from '../../data/audit.json'
import { links, people, personById } from '../lib/data.ts'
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
        <h2>What counts as meeting</h2>
        <p>Two people are linked only if they were in each other’s presence and dealt with each other. Letters don’t count. Nor does living in the same city, being alive at the same time, or being related to someone you may never have met. For people alive today, a video call or a part in the same film is not enough either.</p>
        <dl>
          <dt>Documented ({count('documented')})</dt>
          <dd>A reliable source describes the meeting, or a relationship that could not happen at a distance, such as tutor and pupil.</dd>
          <dt>Near certain ({count('near-certain')})</dt>
          <dd>The source describes no meeting, but gives a relationship that makes one hard to doubt, such as spouses who lived together.</dd>
          <dt>Disputed ({count('disputed')})</dt>
          <dd>Sources conflict, historians doubt it, or the only early account was written more than 150 years later. These are left out unless you allow them.</dd>
        </dl>
        <p>The shortest chain always wins. If two chains are equally short, you get the one with more documented meetings. A shorter chain may exist through meetings we have not recorded.</p>
      </section>

      <section id="checked">
        <h2>How it was checked</h2>
        <p>The {links.length.toLocaleString('en')} meetings between {people.length.toLocaleString('en')} people were gathered and checked by AI agents, not by historians. Every meeting had to be found in a passage of a named source. A second agent then reopened that source and tried to prove the meeting wrong. Dates that cannot be true, such as a meeting before someone’s birth, are rejected automatically.</p>
        <p>Last, {audited.length} meetings were drawn at random and read against their sources once more, also by AI: {audit.rounds.map(r => `${r.links.length} ${r.of}`).join(' and ')}. <strong>{faults.length} of the {audited.length} had a fault ({percent(faults.length)})</strong>. {unfounded.length === 0
          ? 'In each case a detail such as the date or place was wrong or unsupported, but the source did support the meeting.'
          : `In ${unfounded.length} of those, the source did not support the meeting at all. In the rest, a detail such as the date or place was.`} We corrected what we found, so expect a similar share of faults among the meetings we did not sample.</p>
        <details>
          <summary>See all {audited.length} audited meetings</summary>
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
          <h2>Where the long chain could break</h2>
          <p>The chain from {name(DEFAULT.from)} to {name(DEFAULT.to)} has {longest.links.length} meetings, and none is disputed. We expected it to break in the early Middle Ages, but Bede and the Frankish writers carry it through.</p>
          <p>The thinnest stretch is the third century. The only undisputed way we found across it leaves Rome: Persia’s King Shapur I captured the emperor Valerian in 260, and Shapur’s great-grandson Hormizd later fled to the Roman court. The three steps from Shapur to that Hormizd are fathers and sons, graded near certain because no early source describes them together.</p>
          <p>If that fails, two people might bridge the gap. The philosopher Iamblichus may have studied under Porphyry, but the account was written about a century later and scholars disagree about it. A priest named Faustus suffered with Bishop Peter of Alexandria around 311, and a Faustus stood trial beside an earlier bishop in 257, but nobody can be sure they were the same man.</p>
          <details>
            <summary>See the {needed.length} meetings with no way round them</summary>
            <p>If one of these is wrong, the chain breaks there.</p>
            <ul>
              {needed.map(l => <li key={l.a + l.b}>{name(l.a)} and {name(l.b)}, {when(l)}</li>)}
            </ul>
          </details>
        </section>
      )}
    </div>
  )
}
