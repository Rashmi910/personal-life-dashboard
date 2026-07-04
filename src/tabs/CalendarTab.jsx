import { C, DOW, MONTHF, card, navBtn } from '../constants'
import { dayPct, fmt, getMonthDates } from '../utils'

function CalCell({ ds, pct, future, isToday, isSel, onClick }) {
  const num = Number(ds.split('-')[2])
  const ringColor = pct === 100 ? C.green : pct >= 75 ? C.blue : pct >= 40 ? C.orange : pct > 0 ? C.pink : '#2a3648'
  const size = 36
  const stroke = 3
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const off = circ * (1 - pct / 100)

  return (
    <button
      onClick={onClick}
      disabled={future}
      style={{
        position: 'relative',
        aspectRatio: '1 / 1',
        background: isToday ? '#242f41' : isSel ? C.purple + '22' : 'transparent',
        border: isToday ? '1px solid #36465d' : isSel ? `1px solid ${C.purple}` : '1px solid transparent',
        borderRadius: 10,
        cursor: future ? 'default' : 'pointer',
        opacity: future ? 0.35 : 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
      }}
    >
      <svg width={size} height={size} style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%) rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#2a3648" strokeWidth={stroke} />
        {pct > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={ringColor} strokeWidth={stroke} strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round" />}
      </svg>
      <span style={{ fontSize: 13, color: C.text, zIndex: 1, fontWeight: isSel || isToday ? 700 : 400 }}>{num}</span>
    </button>
  )
}

function Legend() {
  const items = [
    ['100%', C.green],
    ['75%+', C.blue],
    ['40%+', C.orange],
    ['>0%', C.pink],
    ['0%', '#2a3648'],
  ]

  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14, justifyContent: 'center' }}>
      {items.map(([l, c]) => (
        <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: C.muted }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: c, display: 'inline-block' }} />
          {l}
        </div>
      ))}
    </div>
  )
}

function Calendar({ data, calY, calM, setCal, sel, setSel }) {
  const today = new Date()
  const todayStr = fmt(today)
  const isCurrentMonth = calY === today.getFullYear() && calM === today.getMonth()
  const firstDow = new Date(calY, calM, 1).getDay()
  const dates = getMonthDates(calY, calM)
  const cells = []
  for (let i = 0; i < firstDow; i++) cells.push(null)
  dates.forEach((ds) => cells.push(ds))

  const prevMonth = () => {
    const m = calM - 1
    if (m < 0) setCal(calY - 1, 11)
    else setCal(calY, m)
  }

  const nextMonth = () => {
    if (isCurrentMonth) return
    const m = calM + 1
    if (m > 11) setCal(calY + 1, 0)
    else setCal(calY, m)
  }

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <button onClick={prevMonth} style={navBtn}>
          ‹
        </button>
        <div style={{ fontWeight: 700, color: C.text }}>
          {MONTHF[calM]} {calY}
        </div>
        <button
          onClick={nextMonth}
          disabled={isCurrentMonth}
          style={{ ...navBtn, opacity: isCurrentMonth ? 0.5 : 1, cursor: isCurrentMonth ? 'default' : 'pointer' }}
        >
          ›
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 6 }}>
        {DOW.map((d) => (
          <div key={d} style={{ textAlign: 'center', fontSize: 11, color: C.muted }}>
            {d}
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {cells.map((ds, i) => {
          if (!ds) return <div key={'b' + i} />
          const future = ds > todayStr
          return (
            <CalCell
              key={ds}
              ds={ds}
              pct={dayPct(data.habits, data.completions, ds)}
              future={future}
              isToday={ds === todayStr}
              isSel={ds === sel}
              onClick={() => {
                if (!future) setSel(ds)
              }}
            />
          )
        })}
      </div>
      <Legend />
    </div>
  )
}

export default function CalendarTab({ data, sel, setSel, calY, calM, setCal }) {
  return <Calendar data={data} calY={calY} calM={calM} setCal={setCal} sel={sel} setSel={setSel} />
}

