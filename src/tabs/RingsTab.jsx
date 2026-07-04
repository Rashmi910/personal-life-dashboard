import { C, card, editBadge } from '../constants'
import { dayPct, fmt, friendlyDate, isTargetDay, money } from '../utils'
import { DateBar, HabitRow, Ring, StatTile } from '../components'

export default function RingsTab({ data, sel, setSel, api }) {
  const { habits, completions } = data
  const now = new Date()
  const todayStr = fmt(now)
  const scheduled = habits.filter((h) => isTargetDay(sel, h.freq))
  const doneCount = scheduled.filter((h) => completions[sel] && completions[sel][h.id]).length
  const pct = scheduled.length ? Math.round((doneCount / scheduled.length) * 100) : 0

  const todayHabitPct = dayPct(habits, completions, todayStr)
  const todayTodoList = data.todos[todayStr] || []
  const todayTodoPct = todayTodoList.length
    ? Math.round((todayTodoList.filter((t) => t.done).length / todayTodoList.length) * 100)
    : 0
  const todayTasksPct = data.tasks.some((t) => t.date === todayStr) ? 100 : 0
  const todaySpend = data.expenses.filter((e) => e.date === todayStr).reduce((s, e) => s + Number(e.amount || 0), 0)

  return (
    <div>
      <div style={card}>
        <DateBar selected={sel} onChange={setSel} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 16 }}>
          <Ring pct={pct} size={160} stroke={18} color={C.purple} />
          <div style={{ color: C.label, marginTop: 8, fontSize: 14 }}>
            {doneCount} of {scheduled.length} habits done
          </div>
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, marginBottom: 6, color: C.text }}>
          Habits {sel !== todayStr && <span style={editBadge}>📅 {friendlyDate(sel)}</span>}
        </div>
        {scheduled.length === 0 && <div style={{ color: C.muted, fontSize: 14, paddingTop: 6 }}>No habits scheduled for this day.</div>}
        {scheduled.map((h) => (
          <HabitRow key={h.id} habit={h} ds={sel} data={data} api={api} />
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <StatTile label="TODAY HABITS" value={todayHabitPct + '%'} color={C.orange} />
        <StatTile label="TODAY TO-DO" value={todayTodoPct + '%'} color={C.blue} />
        <StatTile label="TODAY TASKS" value={todayTasksPct + '%'} color={C.purple} />
        <StatTile label="TODAY SPEND" value={money(todaySpend)} color={C.green} />
      </div>
    </div>
  )
}

