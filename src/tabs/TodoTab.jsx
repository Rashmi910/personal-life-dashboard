import { useState } from 'react'
import { C, addBtn, card, editBadge, iconBtn, inp, pill } from '../constants'
import { DateBar, ProgressBar } from '../components'
import { fmt, friendlyDate } from '../utils'

export default function TodoTab({ data, sel, setSel, api }) {
  const today = fmt(new Date())
  const list = data.todos[sel] || []
  const done = list.filter((t) => t.done).length
  const pct = list.length ? Math.round((done / list.length) * 100) : 0
  const [text, setText] = useState('')

  const submit = () => {
    if (!text.trim()) return
    api.quickAddTodo(sel, text)
    setText('')
  }

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ fontWeight: 700, color: C.text }}>
          To-Do {sel !== today && <span style={editBadge}>📅 {friendlyDate(sel)}</span>}
        </div>
        <button onClick={() => api.openEditor('todo', 'add')} style={addBtn(C.blue)}>
          + To-Do
        </button>
      </div>
      <DateBar selected={sel} onChange={setSel} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '14px 0 4px' }}>
        <div style={{ flex: 1 }}>
          <ProgressBar pct={pct} color={C.blue} />
        </div>
        <div style={{ ...pill, color: C.blue, borderColor: C.blue + '55' }}>
          {done}/{list.length} · {pct}%
        </div>
      </div>
      {sel === today && (
        <div style={{ display: 'flex', gap: 8, margin: '14px 0' }}>
          <input
            style={{ ...inp, flex: 1 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
            }}
            placeholder="Add a to-do…"
          />
          <button onClick={submit} style={{ ...addBtn(C.blue), padding: '0 18px' }}>
            Add
          </button>
        </div>
      )}
      <div style={{ marginTop: 8 }}>
        {list.length === 0 && <div style={{ color: C.muted, fontSize: 14 }}>Nothing here yet.</div>}
        {list.map((t) => (
          <div key={t.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 0', borderBottom: `1px solid ${C.border}` }}>
            <button
              onClick={() => api.toggleTodo(sel, t.id)}
              aria-label={`${t.done ? 'Unmark' : 'Mark'} ${t.text}`}
              aria-pressed={t.done}
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                flexShrink: 0,
                marginTop: 1,
                border: `2px solid ${t.done ? C.blue : C.border}`,
                background: t.done ? C.blue : 'transparent',
                color: '#0a0e14',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {t.done ? '✓' : ''}
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: t.done ? C.muted : C.text, textDecoration: t.done ? 'line-through' : 'none', fontSize: 14 }}>{t.text}</div>
              {t.rolledFrom && <div style={{ fontSize: 11, color: C.orange, marginTop: 2 }}>↩ Carried from {friendlyDate(t.rolledFrom)}</div>}
            </div>
            <button onClick={() => api.openEditor('todo', 'edit', { ...t, date: sel })} aria-label={`Edit ${t.text}`} style={iconBtn}>
              ✏️
            </button>
            <button onClick={() => api.deleteTodo(sel, t.id)} aria-label={`Delete ${t.text}`} style={{ ...iconBtn, fontSize: 20 }}>
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

