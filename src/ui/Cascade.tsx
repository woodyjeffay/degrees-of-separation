import { useLayoutEffect, useRef, useState } from 'react'
import type { Path } from '../lib/graph.ts'
import { lifespan, year } from '../lib/format.ts'
import { personById } from '../lib/data.ts'

/** Every life drawn to scale on one time axis. A yellow join marks the year two neighbours met. */
export function Cascade({ path, onPick }: { path: Path; onPick: (index: number) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])

  const lives = path.people.map(id => personById.get(id)!)
  const n = lives.length
  const row = n <= 8 ? 40 : n <= 16 ? 28 : n <= 30 ? 17 : 12
  const bar = Math.round(row * 0.55)
  const named = row >= 17
  /** In a long chain there is only room to name every third life. */
  const showName = (i: number) => named || i === n - 1 || (i % 3 === 0 && i < n - 2)
  const tall = n * row > 600
  const head = tall ? 24 : 0
  const from = Math.min(...lives.map(p => p.born))
  const to = Math.max(...lives.map(p => p.died))
  const x = (y: number) => ((y - from) / (to - from || 1)) * width
  const step = [10, 20, 25, 50, 100, 200, 250, 500].find(s => (s / (to - from)) * width >= 58) ?? 1000
  const ticks: number[] = []
  for (let t = Math.ceil(from / step) * step; t <= to; t += step) if (t !== 0 && x(t) < width - 34) ticks.push(t)
  const height = head + n * row + 26

  return (
    <div className="cascade" ref={box}>
      {width > 0 && (
        <svg width={width} height={height} role="img" key={path.people.join()}
          aria-label={`Timeline from ${year(from)} to ${year(to)}: ${n} overlapping lives, each joined to the next in the year they met. The same chain is written out below.`}>
          {ticks.map(t => (
            <g key={t} className="tick">
              {tall && <text x={x(t) + 4} y={13}>{year(t)}</text>}
              <line x1={x(t)} x2={x(t)} y1={0} y2={height - 20} />
              <text x={x(t) + 4} y={height - 6}>{year(t)}</text>
            </g>
          ))}
          {lives.map((p, i) => {
            const x0 = x(p.born), w = Math.max(2, x(p.died) - x0)
            const label = place(p.name, x0, w, width)
            return (
              <g key={p.id} className="life" style={{ animationDelay: `${Math.min(i * 14, 700)}ms` }} onClick={() => onPick(i)}>
                <title>{`${p.name}, ${lifespan(p)}`}</title>
                <rect className="hit" x={0} y={head + i * row} width={width} height={row} />
                <rect className="bar" x={x0} y={head + i * row + (row - bar) / 2} width={w} height={bar} />
                {showName(i) && <text className={[label.inside && 'inside', !named && 'small'].filter(Boolean).join(' ')} x={label.x} textAnchor={label.anchor} y={head + i * row + row / 2} dominantBaseline="central">{label.text}</text>}
              </g>
            )
          })}
          {path.links.map((l, i) => {
            const cx = x((l.start + l.end) / 2)
            const top = head + i * row + (row - bar) / 2
            return <rect key={i} className={`join ${l.grade}`} style={{ animationDelay: `${Math.min(i * 14 + 60, 760)}ms` }}
              x={cx - (named ? 2.5 : 1.5)} width={named ? 5 : 3} y={top} height={row + bar} />
          })}
        </svg>
      )}
    </div>
  )
}

/** Put a name after its bar, or before it, or on it. Shorten it only if none of those fit. */
function place(name: string, x0: number, w: number, width: number) {
  const need = name.length * 7.6 + 10
  const after = width - x0 - w
  if (need <= after) return { x: x0 + w + 7, anchor: 'start' as const, text: name, inside: false }
  if (need <= x0) return { x: x0 - 7, anchor: 'end' as const, text: name, inside: false }
  if (need <= w) return { x: x0 + 8, anchor: 'start' as const, text: name, inside: true }
  const room = Math.max(after, x0)
  // Cut between words only: "Tiberius I…" would name a different emperor.
  const words = name.split(' ')
  while (words.length > 1 && words.join(' ').length * 8 + 18 > room) words.pop()
  const text = words.join(' ') + '…'
  return after >= x0
    ? { x: x0 + w + 7, anchor: 'start' as const, text, inside: false }
    : { x: x0 - 7, anchor: 'end' as const, text, inside: false }
}
