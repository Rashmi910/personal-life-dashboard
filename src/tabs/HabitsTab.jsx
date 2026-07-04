import { C, MONTHF, addBtn, card, editBadge, navBtn } from '../constants'
import { fmt, friendlyDate, habitMonthPct, overallMonthPct, stripEmoji } from '../utils'
import { DateBar, HabitRow, Ring } from '../components'

export default function HabitsTab({ data, sel, setSel, api, habitY, habitM, setHabitMonth }) {
  const today = new Date()
  const todayStr = fmt(today)
  const opct = overallMonthPct(data.habits, data.completions, habitY, habitM)
  const isCur = habitY === today.getFullYear() && habitM === today.getMonth()

  const prev = () => {
    const m = habitM - 1
    if (m < 0) setHabitMonth(habitY - 1, 11)
    else setHabitMonth(habitY, m)
  }

  const next = () => {
    if (isCur) return
    const m = habitM + 1
    if (m > 11) setHabitMonth(habitY + 1, 0)
    else setHabitMonth(habitY, m)
  }

  return (
    <div>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <button onClick={prev} style={navBtn}>
            ‹
          </button>
          <div style={{ fontWeight: 700, color: C.text }}>
            {MONTHF[habitM]} {habitY}
          </div>
          <button onClick={next} disabled={isCur} style={{ ...navBtn, opacity: isCur ? 0.5 : 1, cursor: isCur ? 'default' : 'pointer' }}>
            ›
          </button>
        </div>
        <div style={{ textAlign: 'center', fontSize: 13, color: C.label, marginBottom: 8 }}>Monthly Consistency</div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
          <Ring pct={opct} size={100} stroke={12} color={C.purple} />
        </div>
        {data.habits.length > 0 && (
          <div style={{ display: 'flex', gap: 14, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 8 }}>
            {data.habits.map((h) => (
              <div key={h.id} style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 70 }}>
                <Ring pct={habitMonthPct(h, data.completions, habitY, habitM)} size={65} stroke={7} color={h.color} />
                <div style={{ fontSize: 11, color: C.label, textAlign: 'center', maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {stripEmoji(h.name)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ fontWeight: 700, color: C.text }}>
            Habit Check-In {sel !== todayStr && <span style={editBadge}>📅 {friendlyDate(sel)}</span>}
          </div>
          <button onClick={() => api.openEditor('habit', 'add')} style={addBtn(C.purple)}>
            + Habit
          </button>
        </div>
        <DateBar selected={sel} onChange={setSel} />
        <div style={{ marginTop: 10 }}>
          {data.habits.length === 0 && <div style={{ color: C.muted, fontSize: 14 }}>No habits yet. Tap "+ Habit".</div>}
          {data.habits.map((h) => (
            <HabitRow key={h.id} habit={h} ds={sel} data={data} api={api} showHeatmap showFreq />
          ))}
        </div>
      </div>
    </div>
  )
}

