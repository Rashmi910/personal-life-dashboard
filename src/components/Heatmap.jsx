import { C } from '../constants'
import { fmt, friendlyDate, isTargetDay } from '../utils'

export default function Heatmap({ habit, completions, sel }) {
  const days = []
  for (let i = 20; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(fmt(d))
  }

  return (
    <div style={{ display: 'flex', gap: 3, marginTop: 6, flexWrap: 'wrap' }}>
      {days.map((ds) => {
        const target = isTargetDay(ds, habit.freq)
        const done = completions[ds] && completions[ds][habit.id]
        const bg = !target ? C.bg : done ? habit.color : C.border
        return (
          <div
            key={ds}
            title={friendlyDate(ds)}
            style={{ width: 14, height: 14, borderRadius: 3, background: bg, border: ds === sel ? `1.5px solid ${C.purple}` : '1px solid transparent' }}
          />
        )
      })}
    </div>
  )
}

