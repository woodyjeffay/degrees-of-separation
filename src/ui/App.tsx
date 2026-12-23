import { useEffect, useMemo, useState } from 'react'
import { buildGraph, cutLinks, shortestPath } from '../lib/graph.ts'
import { links, people, personById } from '../lib/data.ts'
import { lastYear, yearsBetween } from '../lib/format.ts'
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
  return { from: pick('from'), to: pick('to'), disputed: q.get('disputed') === '1' }
}
const toUrl = (q: Query) => `?from=${q.from}&to=${q.to}${q.disputed ? '&disputed=1' : ''}`
const nameOf = (id: string) => personById.get(id)!.name
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`

export function App() {
  const [q, setQ] = useState(readUrl)
  const go = (next: Partial<Query>) => {
    const merged = { ...q, ...next }
    setQ(merged)
    history.pushState(null, '', toUrl(merged))
  }
  useEffect(() => {
    const back = () => setQ(readUrl())
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])

  const graph = q.disputed ? all : sure
  const path = useMemo(() => shortestPath(graph, q.from, q.to), [graph, q.from, q.to])
  const cuts = useMemo(() => new Set(path ? cutLinks(graph, path) : []), [graph, path])
  const a = personById.get(q.from)!, b = personById.get(q.to)!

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

  let years = 0
  if (path) {
    const mids = path.people.map(id => personById.get(id)!)
    years = yearsBetween(Math.min(...mids.map(p => p.born)), Math.max(...mids.map(lastYear)))
  }

  return (
    <>
      <header className="top">
        <a className="brand" href="/">Same Room</a>
        <nav><a href="#rule">What counts</a> <a href="#checked">How it was checked</a></nav>
      </header>
      <main>
        <h1>Who met whom, all the way back</h1>
        <p className="intro">Choose two well-known people, living or dead. You get the shortest chain of people who really met, with a source for every meeting.</p>

        <form className="ask" onSubmit={e => e.preventDefault()}>
          <PersonPicker label="From" people={withDisputed} value={a} onChange={from => go({ from })} />
          <button type="button" className="swap" onClick={() => go({ from: q.to, to: q.from })} aria-label="Swap the two people">⇄</button>
          <PersonPicker label="To" people={withDisputed} value={b} onChange={to => go({ to })} />
          <div className="options">
            <button type="button" onClick={surprise}>Pick two at random</button>
            <label><input type="checkbox" checked={q.disputed} onChange={e => go({ disputed: e.target.checked })} /> Allow disputed meetings</label>
          </div>
        </form>

        <p className="try">Or try {EXAMPLES.map((e, i) => (
          <span key={e.from + e.to}>{i > 0 && (i === EXAMPLES.length - 1 ? ' or ' : ', ')}
            <a href={toUrl({ ...e, disputed: false })} onClick={ev => { ev.preventDefault(); go({ ...e, disputed: false }) }}>{nameOf(e.from)} to {nameOf(e.to)}</a>
          </span>))}.</p>

        <section className="result" aria-live="polite">
          {q.from === q.to ? <h2>That is the same person twice. Choose someone else.</h2>
            : path ? (
              <>
                <h2>{path.links.length === 1 ? `${a.name} and ${b.name} met in person` : `${plural(path.links.length, 'meeting', 'meetings')} join ${a.name} and ${b.name}`}</h2>
                <p className="span">
                  {path.links.length === 1 ? 'No go-between needed.' : `${plural(path.people.length - 2, 'person stands', 'people stand')} between them. Together, these lives span ${years.toLocaleString('en')} years.`}
                </p>
                <Cascade path={path} onPick={jump} />
                <p className="key"><span className="k life">A life</span> <span className="k join">When they met</span></p>
                <Chain path={path} cuts={cuts} />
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
      <h2>We have no chain between {nameOf(q.from)} and {nameOf(q.to)}</h2>
      {withThem
        ? <p>One exists only if you accept meetings that historians dispute. <button type="button" onClick={() => go({ disputed: true })}>Allow disputed meetings</button></p>
        : <p>One of them belongs to a circle we have not yet joined to the rest with good evidence. We leave the gap open instead of filling it with a guess.</p>}
    </div>
  )
}
