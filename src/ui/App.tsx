import { useEffect, useMemo, useState } from 'react'
import { buildGraph, shortestPath } from '../lib/graph.ts'
import { links, people, personById } from '../lib/data.ts'
import { PersonPicker } from './PersonPicker.tsx'
import { Cascade } from './Cascade.tsx'
import { Chain } from './Chain.tsx'
import { About } from './About.tsx'
import { DEFAULT, EXAMPLES } from './examples.ts'

const sure = buildGraph(links)
const all = buildGraph(links, { disputed: true })
const withDisputed = people.filter(p => all.has(p.id))

interface Query { from: string; to: string; disputed: boolean }

function readUrl(): Query {
  const q = new URLSearchParams(location.search)
  const pick = (k: 'from' | 'to') => (personById.has(q.get(k) ?? '') ? q.get(k)! : DEFAULT[k])
  return inOrder({ from: pick('from'), to: pick('to'), disputed: q.get('disputed') === '1' })
}
const bornIn = (id: string) => personById.get(id)!.born
/** The older person always comes first, so every timeline runs down and to the right. */
const inOrder = (q: Query): Query => (bornIn(q.from) > bornIn(q.to) ? { ...q, from: q.to, to: q.from } : q)
/** Between equally good chains, prefer the one that steps back in time least. */
const backwards = (a: string, b: string) => Math.max(0, bornIn(a) - bornIn(b))
const toUrl = (q: Query) => `?from=${q.from}&to=${q.to}${q.disputed ? '&disputed=1' : ''}`
const nameOf = (id: string) => personById.get(id)!.name

export function App() {
  const [q, setQ] = useState(readUrl)
  const go = (next: Partial<Query>) => {
    const merged = inOrder({ ...q, ...next })
    setQ(merged)
    history.pushState(null, '', toUrl(merged))
  }
  useEffect(() => {
    const back = () => setQ(readUrl())
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])

  const graph = q.disputed ? all : sure
  const path = useMemo(() => shortestPath(graph, q.from, q.to, backwards), [graph, q.from, q.to])
  const a = personById.get(q.from)!, b = personById.get(q.to)!
  const n = path?.links.length

  const surprise = () => {
    const ids = [...graph.keys()]
    for (let i = 0; i < 200; i++) {
      const [x, y] = [0, 0].map(() => ids[Math.floor(Math.random() * ids.length)])
      const p = shortestPath(graph, x, y)
      if (p && p.links.length >= 4) return go({ from: x, to: y })
    }
  }
  const jump = (i: number) => {
    const el = document.getElementById(`step-${i}`)
    el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })
    el?.focus({ preventScroll: true })
  }

  return (
    <>
      <header className="top">
        <h1><a href="/">Degrees of Separation</a></h1>
        <a href="#checked">How this was made</a>
      </header>
      <main>
        <p className="intro">Pick two people, living or dead, to see the shortest chain of meetings between them.</p>

        <form className="ask" onSubmit={e => e.preventDefault()}>
          <PersonPicker label="Older person" people={withDisputed} value={a} onChange={from => go({ from })} />
          <PersonPicker label="Younger person" people={withDisputed} value={b} onChange={to => go({ to })} />
          <div className="options">
            <button type="button" onClick={surprise}>Random pair</button>
            <label><input type="checkbox" checked={q.disputed} onChange={e => go({ disputed: e.target.checked })} /> Include disputed meetings</label>
          </div>
        </form>

        <p className="try">Try {EXAMPLES.map((e, i) => (
          <span key={e.from + e.to}>{i > 0 && (i === EXAMPLES.length - 1 ? ' or ' : ', ')}
            <a href={toUrl({ ...e, disputed: false })} onClick={ev => { ev.preventDefault(); go({ ...e, disputed: false }) }}>{nameOf(e.from)} to {nameOf(e.to)}</a>
          </span>))}</p>

        <section className="result" aria-live="polite">
          {q.from === q.to ? <h2>Pick two different people</h2>
            : path ? (
              <>
                <h2>{n === 1 ? 'They met' : `${n} degrees of separation`}</h2>
                <Cascade path={path} onPick={jump} />
                <Chain path={path} />
              </>
            ) : <NoChain q={q} go={go} />}
        </section>
        <About />
      </main>
    </>
  )
}

function NoChain({ q, go }: { q: Query; go: (n: Partial<Query>) => void }) {
  const withThem = !q.disputed && shortestPath(all, q.from, q.to)
  return (
    <div className="empty">
      <h2>No chain found</h2>
      {withThem
        ? <p>{nameOf(q.from)} and {nameOf(q.to)} connect only through disputed meetings. <button type="button" onClick={() => go({ disputed: true })}>Include disputed meetings</button></p>
        : <p>We have no well-sourced link between {nameOf(q.from)} and {nameOf(q.to)}.</p>}
    </div>
  )
}
