import { C, addBtn, card, editBadge, iconBtn } from '../constants'
import { DateBar } from '../components'
import { fmt, friendlyDate } from '../utils'

export default function TasksTab({ data, sel, setSel, api }) {
  const today = fmt(new Date())
  const last6 = new Set()
  for (let i = 0; i < 6; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    last6.add(fmt(d))
  }

  const dayTasks = data.tasks.filter((t) => t.date === sel).sort((a, b) => b.ts - a.ts)
  const older = data.tasks
    .filter((t) => !last6.has(t.date))
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 10)

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ fontWeight: 700, color: C.text }}>
          Task Log {sel !== today && <span style={editBadge}>📅 {friendlyDate(sel)}</span>}
        </div>
        <button onClick={() => api.openEditor('task', 'add')} style={addBtn(C.yellow)}>
          + Task
        </button>
      </div>
      <DateBar selected={sel} onChange={setSel} />
      <div style={{ marginTop: 12 }}>
        {dayTasks.length === 0 && <div style={{ color: C.muted, fontSize: 14 }}>No tasks logged for this day.</div>}
        {dayTasks.map((t) => (
          <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 16 }}>✅</span>
            <div style={{ flex: 1, minWidth: 0, color: C.text, fontSize: 14 }}>{t.text}</div>
            <button onClick={() => api.openEditor('task', 'edit', t)} aria-label={`Edit ${t.text}`} style={iconBtn}>
              ✏️
            </button>
            <button onClick={() => api.deleteTask(t.id)} aria-label={`Delete ${t.text}`} style={{ ...iconBtn, fontSize: 20 }}>
              ×
            </button>
          </div>
        ))}
      </div>
      {older.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.label, marginBottom: 8 }}>Older Tasks</div>
          {older.map((t) => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: `1px solid ${C.border}`, opacity: 0.85 }}>
              <span style={{ fontSize: 14 }}>✅</span>
              <div style={{ flex: 1, minWidth: 0, fontSize: 13, color: C.label }}>{t.text}</div>
              <span style={{ fontSize: 11, color: C.muted }}>{friendlyDate(t.date)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

