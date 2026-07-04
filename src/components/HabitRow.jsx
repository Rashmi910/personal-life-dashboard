import { useMemo } from 'react'
import { C, iconBtn } from '../constants'
import { calcStreak, freqLabel, habitMonthPct } from '../utils'
import Heatmap from './Heatmap'

export default function HabitRow({ habit, ds, data, api, showHeatmap, showFreq }) {
  const done = !!(data.completions[ds] && data.completions[ds][habit.id])
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const streak = useMemo(() => calcStreak(habit, data.completions), [habit, data.completions])
  const mpct = useMemo(() => habitMonthPct(habit, data.completions, y, m), [habit, data.completions, y, m])

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: `1px solid ${C.border}` }}>
      <button
        onClick={() => api.toggleCompletion(habit.id, ds)}
        aria-label={`${done ? 'Unmark' : 'Mark'} ${habit.name}`}
        aria-pressed={done}
        style={{
          width: 30,
          height: 30,
          borderRadius: '50%',
          flexShrink: 0,
          cursor: 'pointer',
          border: `2px solid ${habit.color}`,
          background: done ? habit.color : 'transparent',
          boxShadow: done ? `0 0 8px ${habit.color}88` : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#0a0e14',
          fontWeight: 700,
        }}
      >
        {done ? '✓' : ''}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ color: C.text, fontWeight: 500 }}>{habit.name}</div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
          {showFreq && <span>{freqLabel(habit.freq)} · </span>}🔥 {streak} day streak
        </div>
        {showHeatmap && <Heatmap habit={habit} completions={data.completions} sel={ds} />}
      </div>
      <button onClick={() => api.openEditor('habit', 'edit', habit)} aria-label={`Edit ${habit.name}`} style={iconBtn}>
        ✏️
      </button>
    </div>
  )
}

