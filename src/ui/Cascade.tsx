import { useLayoutEffect, useRef, useState } from 'react'
import type { Path } from '../lib/graph.ts'
import { lastYear, lifespan, year } from '../lib/format.ts'
import { personById } from '../lib/data.ts'

/** Every life drawn to scale on one time axis. A yellow join marks the year two neighbours met. */
export function Cascade({ path, onPick }: { path: Path; onPick: (index: number) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [, fontsReady] = useState(false)
  useLayoutEffect(() => { document.fonts?.ready.then(() => fontsReady(true)) }, [])
  useLayoutEffect(() => {
    setWidth(box.current!.clientWidth)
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
  const to = Math.max(...lives.map(lastYear))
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
            const x0 = x(p.born), w = Math.max(2, x(lastYear(p)) - x0)
            const label = place(p.name, x0, w, width, named ? 16 : 14)
            return (
              <g key={p.id} className="life" style={{ animationDelay: `${Math.min(i * 14, 700)}ms` }} onClick={() => onPick(i)}>
                <title>{`${p.name}, ${lifespan(p)}`}</title>
                <rect className="hit" x={0} y={head + i * row} width={width} height={row} />
                <rect className="bar" x={x0} y={head + i * row + (row - bar) / 2} width={w} height={bar} />
                {showName(i) && <text className={label.inside ? 'inside' : undefined} style={{ fontSize: label.size }} x={label.x} textAnchor={label.anchor} y={head + i * row + row / 2} dominantBaseline="central">{label.text}</text>}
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

const pen = document.createElement('canvas').getContext('2d')
function measure(text: string, size: number) {
  if (!pen) return text.length * size * 0.5
  pen.font = `700 ${size}px "Alegreya Sans", "Gill Sans", sans-serif`
  return pen.measureText(text).width
}

interface Label { x: number; anchor: 'start' | 'end'; text: string; inside: boolean; size: number }

/** Put a name after its bar, or before it, or on it. If none of those fit, use smaller type, then shorten it. */
function place(name: string, x0: number, w: number, width: number, size: number): Label {
  const need = measure(name, size) + 8
  const after = width - x0 - w
  if (need <= after) return { x: x0 + w + 7, anchor: 'start', text: name, inside: false, size }
  if (need <= x0) return { x: x0 - 7, anchor: 'end', text: name, inside: false, size }
  if (need + 4 <= w) return { x: x0 + 6, anchor: 'start', text: name, inside: true, size }
  if (size > 14) return place(name, x0, w, width, 14)
  const room = Math.max(after, x0)
  // Cut between words only: "Tiberius I…" would name a different emperor.
  const words = name.split(' ')
  while (words.length > 1 && measure(words.join(' ') + '…', size) + 8 > room) words.pop()
  const text = words.join(' ') + '…'
  return after >= x0
    ? { x: x0 + w + 7, anchor: 'start', text, inside: false, size }
    : { x: x0 - 7, anchor: 'end', text, inside: false, size }
}
