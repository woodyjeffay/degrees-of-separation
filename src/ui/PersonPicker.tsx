import { useEffect, useId, useRef, useState } from 'react'
import { lifespan, search } from '../lib/format.ts'
import type { Person } from '../lib/types.ts'

/** Drawing every name at once is slow on a phone, and nobody scrolls through thousands. */
const MOST = 80

interface Props { label: string; people: Person[]; value: Person; onChange: (id: string) => void }

export function PersonPicker({ label, people, value, onChange }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const matches = open ? search(people, text) : []
  const found = matches.slice(0, MOST)

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const show = () => { if (!open) { setText(''); setActive(0); setOpen(true) } }
  const choose = (p: Person | undefined) => {
    if (!p) return
    onChange(p.id)
    setOpen(false)
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return show()
      const n = found.length
      if (n) setActive(a => (a + (e.key === 'ArrowDown' ? 1 : n - 1)) % n)
    } else if (e.key === 'Enter' && open) { e.preventDefault(); choose(found[active]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="picker">
      <label htmlFor={id}>{label}</label>
      <input
        ref={input} id={id} role="combobox" type="text" autoComplete="off" autoCorrect="off" spellCheck={false}
        aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={open && found[active] ? `${id}-${found[active].id}` : undefined}
        placeholder={open ? value.name : undefined} value={open ? text : value.name}
        onFocus={show} onClick={show} onBlur={() => setOpen(false)} onKeyDown={onKey}
        onChange={e => { setText(e.target.value); setActive(0); setOpen(true) }}
      />
      {open && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} ref={list}>
          {found.map((p, i) => (
            <li key={p.id} id={`${id}-${p.id}`} role="option" aria-selected={i === active}
              onMouseDown={e => e.preventDefault()} onClick={() => { choose(p); input.current?.blur() }} onMouseMove={() => setActive(i)}>
              <strong>{p.name}</strong> <span>{p.role}, {lifespan(p)}</span>
            </li>
          ))}
          {matches.length > MOST && <li className="none">{(matches.length - MOST).toLocaleString('en')} more. Keep typing to narrow the list.</li>}
          {!found.length && <li className="none">Nobody called “{text}” here yet. Try a surname, a role or a region.</li>}
        </ul>
      )}
    </div>
  )
}
