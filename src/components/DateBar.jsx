import { DOW, C } from '../constants'
import { fmt } from '../utils'

export default function DateBar({ selected, onChange }) {
  const today = fmt(new Date())
  const days = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d)
  }

  return (
    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 2 }}>
      {days.map((d) => {
        const ds = fmt(d)
        const isSel = ds === selected
        const isToday = ds === today
        return (
          <button
            key={ds}
            onClick={() => onChange(ds)}
            style={{
              flexShrink: 0,
              minWidth: 52,
              padding: '8px 4px',
              borderRadius: 14,
              cursor: 'pointer',
              textAlign: 'center',
              background: isSel ? C.purple + '22' : 'transparent',
              border: `1px solid ${isSel ? C.purple : C.border}`,
              boxShadow: isSel ? `0 0 10px ${C.purple}55` : 'none',
              color: isSel ? C.text : C.muted,
            }}
          >
            <div style={{ fontSize: 11, opacity: 0.8 }}>{DOW[d.getDay()]}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: isSel ? C.purple : C.text }}>{d.getDate()}</div>
            {isToday && <div style={{ fontSize: 8, fontWeight: 700, color: C.purple, letterSpacing: 0.5 }}>TODAY</div>}
          </button>
        )
      })}
    </div>
  )
}

