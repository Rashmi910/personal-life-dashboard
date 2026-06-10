import { useState, useEffect, useMemo, useRef } from 'react'

/* ============================================================================
 * Personal Life Dashboard — single-file React app
 * Habit tracker · Calendar · Finance manager · To-Do (auto-rollover) · Task log
 * Persistence: localStorage. No backend. No external UI libraries.
 * ==========================================================================*/

// ---- Theme ----------------------------------------------------------------
const C = {
  bg: '#0a0e14',
  card: '#111827',
  border: '#1e2a3a',
  text: '#e6edf3',
  muted: '#6e7b8b',
  label: '#8b9ab0',
  green: '#34d399',
  blue: '#38bdf8',
  purple: '#a78bfa',
  orange: '#f97316',
  pink: '#f472b6',
  yellow: '#fbbf24',
  red: '#f87171',
}
const PALETTE = ['#34d399', '#38bdf8', '#a78bfa', '#f97316', '#f472b6', '#fbbf24', '#60a5fa', '#f87171']

const KEY = 'dashboard_v1'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DOWF = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const EXPENSE_CATS = [
  { label: 'Food', emoji: '🍔' },
  { label: 'Transport', emoji: '🚗' },
  { label: 'Shopping', emoji: '🛍️' },
  { label: 'Housing', emoji: '🏠' },
  { label: 'Health', emoji: '💊' },
  { label: 'Entertainment', emoji: '🎮' },
  { label: 'Education', emoji: '📚' },
  { label: 'Utilities', emoji: '💡' },
  { label: 'Travel', emoji: '✈️' },
  { label: 'Other', emoji: '💰' },
]
const INCOME_SRCS = [
  { label: 'Salary', emoji: '💼' },
  { label: 'Business', emoji: '🏢' },
  { label: 'Freelance', emoji: '🎯' },
  { label: 'Investment', emoji: '📈' },
  { label: 'Gift', emoji: '🎁' },
  { label: 'Other Income', emoji: '💰' },
]
const catEmoji = (label) => (EXPENSE_CATS.find((c) => c.label === label) || {}).emoji || '💰'
const srcEmoji = (label) => (INCOME_SRCS.find((c) => c.label === label) || {}).emoji || '💰'

const DEFAULT_HABITS = [
  { name: '💧 Drink Water', freq: 'daily', color: '#38bdf8' },
  { name: '🏃 Exercise', freq: [1, 3, 5], color: '#f97316' },
  { name: '📖 Read 20 min', freq: 'daily', color: '#a78bfa' },
  { name: '🧘 Meditate', freq: 'daily', color: '#34d399' },
  { name: '🛌 Sleep by 11', freq: 'daily', color: '#f472b6' },
]

// ---- Helpers --------------------------------------------------------------
const fmt = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}` // local date — avoids the UTC shift from toISOString()
}
const parseDate = (str) => {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const uid = () => Math.random().toString(36).slice(2, 9)

const isTargetDay = (dateStr, freq) => {
  const dow = parseDate(dateStr).getDay() // 0=Sun .. 6=Sat
  if (freq === 'daily') return true
  if (freq === 'weekdays') return dow >= 1 && dow <= 5
  if (freq === 'weekends') return dow === 0 || dow === 6
  if (Array.isArray(freq)) return freq.includes(dow)
  return false
}

const friendlyDate = (dateStr) => {
  const today = fmt(new Date())
  const y = new Date()
  y.setDate(y.getDate() - 1)
  const yest = fmt(y)
  if (dateStr === today) return 'Today'
  if (dateStr === yest) return 'Yesterday'
  const d = parseDate(dateStr)
  return `${DOW[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}`
}
const longDate = (dateStr) => {
  const d = parseDate(dateStr)
  return `${DOWF[d.getDay()]}, ${d.getDate()} ${MONTHF[d.getMonth()]} ${d.getFullYear()}`
}

const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate()
const getMonthDates = (y, m) => {
  const n = getDaysInMonth(y, m)
  const out = []
  for (let d = 1; d <= n; d++) out.push(fmt(new Date(y, m, d)))
  return out
}

const stripEmoji = (s) => s.replace(/^[^A-Za-z0-9]+/, '').trim() || s

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
const signed = (n) => (n < 0 ? '-' : '') + money(Math.abs(n))

const freqLabel = (freq) => {
  if (freq === 'daily') return 'Every day'
  if (freq === 'weekdays') return 'Weekdays'
  if (freq === 'weekends') return 'Weekends'
  if (Array.isArray(freq)) return freq.length ? freq.map((d) => DOW[d]).join(' ') : 'No days'
  return ''
}

// Streak: walk backwards from today. Skip non-scheduled days. Stop at the first
// MISSED scheduled day. Today is exempt from "missed" (the day isn't over yet).
const calcStreak = (habit, completions) => {
  let streak = 0
  const today = fmt(new Date())
  const d = new Date()
  for (let i = 0; i < 400; i++) {
    const ds = fmt(d)
    if (isTargetDay(ds, habit.freq)) {
      if (completions[ds] && completions[ds][habit.id]) streak++
      else if (ds !== today) break // today not-yet-done doesn't break the streak
    }
    d.setDate(d.getDate() - 1)
  }
  return streak
}

const habitMonthPct = (habit, completions, y, m) => {
  const today = fmt(new Date())
  const dates = getMonthDates(y, m).filter((ds) => ds <= today && isTargetDay(ds, habit.freq))
  if (!dates.length) return 0
  const done = dates.filter((ds) => completions[ds] && completions[ds][habit.id]).length
  return Math.round((done / dates.length) * 100)
}
const overallMonthPct = (habits, completions, y, m) => {
  const today = fmt(new Date())
  let total = 0
  let done = 0
  habits.forEach((h) => {
    const dates = getMonthDates(y, m).filter((ds) => ds <= today && isTargetDay(ds, h.freq))
    total += dates.length
    done += dates.filter((ds) => completions[ds] && completions[ds][h.id]).length
  })
  return total ? Math.round((done / total) * 100) : 0
}
const dayPct = (habits, completions, ds) => {
  const scheduled = habits.filter((h) => isTargetDay(ds, h.freq))
  if (!scheduled.length) return 0
  const done = scheduled.filter((h) => completions[ds] && completions[ds][h.id]).length
  return Math.round((done / scheduled.length) * 100)
}

// Validate an untrusted blob (stale localStorage, imported file) into the
// expected shape. Malformed collections fall back to empty; malformed entries
// are dropped. Never throws on objects (JSON.parse failures are the caller's).
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const validFreq = (f) =>
  f === 'daily' || f === 'weekdays' || f === 'weekends' || (Array.isArray(f) && f.every((d) => Number.isInteger(d) && d >= 0 && d <= 6))
const validDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
function sanitizeData(d) {
  if (!isObj(d)) d = {}
  const habits = (Array.isArray(d.habits) ? d.habits : [])
    .filter((h) => isObj(h) && typeof h.id === 'string' && typeof h.name === 'string' && validFreq(h.freq))
    .map((h) => ({ id: h.id, name: h.name, freq: h.freq, color: typeof h.color === 'string' ? h.color : PALETTE[0] }))
  const completions = {}
  if (isObj(d.completions)) {
    Object.keys(d.completions).forEach((ds) => {
      if (validDate(ds) && isObj(d.completions[ds])) completions[ds] = { ...d.completions[ds] }
    })
  }
  const entry = (e, extra) =>
    isObj(e) && typeof e.id === 'string' && Number(e.amount) > 0 && validDate(e.date)
      ? { id: e.id, amount: Number(e.amount), note: typeof e.note === 'string' ? e.note : '', date: e.date, ...extra(e) }
      : null
  const expenses = (Array.isArray(d.expenses) ? d.expenses : [])
    .map((e) => entry(e, (x) => ({ category: typeof x.category === 'string' ? x.category : 'Other' })))
    .filter(Boolean)
  const incomes = (Array.isArray(d.incomes) ? d.incomes : [])
    .map((e) => entry(e, (x) => ({ source: typeof x.source === 'string' ? x.source : 'Other Income' })))
    .filter(Boolean)
  const todos = {}
  if (isObj(d.todos)) {
    Object.keys(d.todos).forEach((ds) => {
      if (!validDate(ds) || !Array.isArray(d.todos[ds])) return
      const list = d.todos[ds]
        .filter((t) => isObj(t) && typeof t.id === 'string' && typeof t.text === 'string')
        .map((t) => ({ id: t.id, text: t.text, done: !!t.done, ...(t.rolledFrom ? { rolledFrom: t.rolledFrom } : {}) }))
      if (list.length) todos[ds] = list
    })
  }
  const tasks = (Array.isArray(d.tasks) ? d.tasks : [])
    .filter((t) => isObj(t) && typeof t.id === 'string' && typeof t.text === 'string' && validDate(t.date))
    .map((t) => ({ id: t.id, text: t.text, date: t.date, ts: Number(t.ts) || 0 }))
  return { habits, completions, expenses, incomes, todos, tasks }
}

function loadData() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return sanitizeData(JSON.parse(raw))
  } catch (e) {
    /* fall through to defaults */
  }
  return {
    habits: DEFAULT_HABITS.map((h) => ({ id: uid(), ...h })),
    completions: {},
    expenses: [],
    incomes: [],
    todos: {},
    tasks: [],
  }
}

// ---- Shared style objects -------------------------------------------------
const card = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: 16, marginBottom: 14 }
const pill = { fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20, border: `1px solid ${C.border}`, whiteSpace: 'nowrap' }
const iconBtn = { background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 16, opacity: 0.7, padding: 4, color: C.muted, lineHeight: 1 }
const editBadge = { fontSize: 11, color: C.orange, background: C.orange + '22', padding: '3px 8px', borderRadius: 20, marginLeft: 8, fontWeight: 600 }
const navBtn = { background: C.bg, border: `1px solid ${C.border}`, color: C.text, width: 34, height: 34, borderRadius: 8, fontSize: 18, cursor: 'pointer' }
const smallBtn = { fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 8, border: '1px solid', cursor: 'pointer' }
const inp = { width: '100%', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: '11px 12px', color: C.text, fontSize: 15, outline: 'none' }
const dayBtn = { width: 40, height: 36, borderRadius: 8, border: '1px solid', fontSize: 12, fontWeight: 600, cursor: 'pointer' }
const deleteBtn = { width: '100%', background: C.red + '22', color: C.red, border: `1px solid ${C.red}55`, borderRadius: 8, padding: '11px', fontWeight: 600, fontSize: 14, cursor: 'pointer', marginTop: 8 }
const miniTile = { borderRadius: 14, padding: '12px 6px', textAlign: 'center', border: `1px solid ${C.border}` }
const tileLbl = { fontSize: 10, color: C.muted, letterSpacing: 0.5, fontWeight: 600 }
const tileVal = { fontSize: 20, fontWeight: 700, marginTop: 4 }
const entryRow = { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${C.border}` }
const tag = { fontSize: 10, fontWeight: 700, padding: '3px 7px', borderRadius: 6, letterSpacing: 0.5 }
const addBtn = (color) => ({ background: color + '22', color, border: `1px solid ${color}55`, borderRadius: 8, padding: '7px 12px', fontWeight: 600, fontSize: 13, cursor: 'pointer' })

// ===========================================================================
// Shared components
// ===========================================================================

// Animated SVG arc ring. Animates 0 -> pct (ease-out cubic, 900ms). Re-triggers
// whenever `pct` changes (pct is the effect dependency).
function Ring({ pct, size = 120, stroke = 14, color = C.purple, bg = C.border, label }) {
  const [anim, setAnim] = useState(0)
  useEffect(() => {
    const start = performance.now()
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 900)
      const eased = 1 - Math.pow(1 - t, 3)
      setAnim(pct * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [pct])

  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const off = circ * (1 - anim / 100)
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={bg} strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circ}
            strokeDashoffset={off}
            strokeLinecap="round"
            style={{ filter: anim > 0.5 ? `drop-shadow(0 0 8px ${color}88)` : 'none' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.max(11, size * 0.22),
            fontWeight: 700,
            color: C.text,
          }}
        >
          {Math.round(anim)}%
        </div>
      </div>
      {label && <div style={{ fontSize: 12, color: C.label }}>{label}</div>}
    </div>
  )
}

// Horizontal pill strip: today + 5 days back.
function DateBar({ selected, onChange }) {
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
            {isToday && (
              <div style={{ fontSize: 8, fontWeight: 700, color: C.purple, letterSpacing: 0.5 }}>TODAY</div>
            )}
          </button>
        )
      })}
    </div>
  )
}

function ProgressBar({ pct, color, over }) {
  const fill = over ? C.red : color
  return (
    <div style={{ height: 10, background: C.bg, borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.border}` }}>
      <div
        style={{
          height: '100%',
          width: Math.min(100, Math.max(0, pct)) + '%',
          background: fill,
          borderRadius: 20,
          boxShadow: pct > 0 ? `0 0 8px ${fill}88` : 'none',
          transition: 'width 0.4s ease',
        }}
      />
    </div>
  )
}

// Bottom-sheet modal. Slides up. Clicking the overlay closes it.
function EditSheet({ title, onClose, onSave, children }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(r)
  }, [])
  const close = () => {
    setShown(false)
    setTimeout(onClose, 200)
  }
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div
      onClick={close}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        zIndex: 100,
        opacity: shown ? 1 : 0,
        transition: 'opacity 0.2s',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.card,
          borderRadius: '20px 20px 0 0',
          border: `1px solid ${C.border}`,
          width: '100%',
          maxWidth: 480,
          maxHeight: '82vh',
          overflowY: 'auto',
          padding: 20,
          transform: shown ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform 0.25s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 18, color: C.text }}>{title}</div>
          <button onClick={close} aria-label="Close" style={{ ...iconBtn, fontSize: 24, opacity: 1 }}>
            ×
          </button>
        </div>
        {children}
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <button
            onClick={close}
            style={{ flex: 1, background: 'transparent', border: `1px solid ${C.border}`, color: C.label, borderRadius: 8, padding: '12px', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            style={{ flex: 1, background: C.purple, border: 'none', color: '#0a0e14', borderRadius: 8, padding: '12px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

// Presentational label wrapper. (Inputs themselves are written inline in the
// modal render so they are never remounted mid-typing.)
function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 12, color: C.label, marginBottom: 6, fontWeight: 600 }}>{label}</div>
      {children}
    </div>
  )
}

function StatTile({ label, value, color }) {
  return (
    <div style={{ ...card, marginBottom: 0, padding: 14 }}>
      <div style={{ fontSize: 11, color: C.muted, letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color, marginTop: 6 }}>{value}</div>
    </div>
  )
}

// 21-day completion heatmap for a habit.
function Heatmap({ habit, completions, sel }) {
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

// One habit row used across Rings / Calendar / Habits tabs.
function HabitRow({ habit, ds, data, api, showHeatmap, showFreq }) {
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
      <div style={{ ...pill, color: habit.color, borderColor: habit.color + '55' }}>{mpct}%</div>
      <button onClick={() => api.openEditor('habit', 'edit', habit)} aria-label={`Edit ${habit.name}`} style={iconBtn}>
        ✏️
      </button>
    </div>
  )
}

// ===========================================================================
// Tab 1 — Rings
// ===========================================================================
function RingsTab({ data, sel, setSel, api }) {
  const { habits, completions } = data
  const now = new Date()
  const todayStr = fmt(now)
  const scheduled = habits.filter((h) => isTargetDay(sel, h.freq))
  const doneCount = scheduled.filter((h) => completions[sel] && completions[sel][h.id]).length
  const pct = scheduled.length ? Math.round((doneCount / scheduled.length) * 100) : 0

  // Quick-stats grid always reflects TODAY, regardless of which day is selected
  // for habit editing above. (Spec calls these "Today …" tiles.)
  const todayHabitPct = dayPct(habits, completions, todayStr)
  const todayTodoList = data.todos[todayStr] || []
  const todayTodoPct = todayTodoList.length
    ? Math.round((todayTodoList.filter((t) => t.done).length / todayTodoList.length) * 100)
    : 0
  const monthPct = overallMonthPct(habits, completions, now.getFullYear(), now.getMonth())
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
        <StatTile label="MONTH HABITS" value={monthPct + '%'} color={C.purple} />
        <StatTile label="TODAY SPEND" value={money(todaySpend)} color={C.green} />
      </div>
    </div>
  )
}

// ===========================================================================
// Tab 2 — Calendar
// ===========================================================================
function CalCell({ ds, pct, future, isToday, isSel, onClick }) {
  const num = Number(ds.split('-')[2])
  const ringColor = pct === 100 ? C.green : pct >= 75 ? C.blue : pct >= 40 ? C.orange : pct > 0 ? C.pink : '#21262d'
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
        background: isToday ? '#21262d' : isSel ? C.purple + '22' : 'transparent',
        border: isToday ? '1px solid #30363d' : isSel ? `1px solid ${C.purple}` : '1px solid transparent',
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
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#21262d" strokeWidth={stroke} />
        {pct > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={ringColor} strokeWidth={stroke} strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round" />
        )}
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
    ['0%', '#21262d'],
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

function CalendarTab({ data, sel, setSel, api, calY, calM, setCal }) {
  const scheduled = data.habits.filter((h) => isTargetDay(sel, h.freq))
  const pct = dayPct(data.habits, data.completions, sel)
  return (
    <div>
      <Calendar data={data} calY={calY} calM={calM} setCal={setCal} sel={sel} setSel={setSel} />
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          <Ring pct={pct} size={72} stroke={9} color={C.purple} />
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: C.text }}>{friendlyDate(sel)}</div>
            <div style={{ fontSize: 13, color: C.muted }}>{longDate(sel)}</div>
          </div>
        </div>
        {scheduled.length > 0 && (
          <div style={{ display: 'flex', gap: 14, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 8 }}>
            {scheduled.map((h) => {
              const done = !!(data.completions[sel] && data.completions[sel][h.id])
              return (
                <div key={h.id} style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 72 }}>
                  <Ring pct={done ? 100 : 0} size={62} stroke={7} color={h.color} />
                  <div style={{ fontSize: 11, color: C.label, textAlign: 'center', maxWidth: 72, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {stripEmoji(h.name)}
                  </div>
                  <button
                    onClick={() => api.toggleCompletion(h.id, sel)}
                    style={{ ...smallBtn, background: done ? h.color : 'transparent', color: done ? '#0a0e14' : h.color, borderColor: h.color }}
                  >
                    {done ? '✓' : 'Mark'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
        <div style={{ marginTop: 8 }}>
          {scheduled.length === 0 && <div style={{ color: C.muted, fontSize: 14 }}>No habits scheduled.</div>}
          {scheduled.map((h) => (
            <HabitRow key={h.id} habit={h} ds={sel} data={data} api={api} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ===========================================================================
// Tab 3 — Habits
// ===========================================================================
function HabitsTab({ data, sel, setSel, api, habitY, habitM, setHabitMonth }) {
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
          {data.habits.length === 0 && <div style={{ color: C.muted, fontSize: 14 }}>No habits yet. Tap “+ Habit”.</div>}
          {data.habits.map((h) => (
            <HabitRow key={h.id} habit={h} ds={sel} data={data} api={api} showHeatmap showFreq />
          ))}
        </div>
      </div>
    </div>
  )
}

// ===========================================================================
// Tab 4 — Expenses
// ===========================================================================
function ExpensesTab({ data, sel, setSel, api, expY, expM, setExpMonth }) {
  const now = new Date()
  const isCurMonth = expY === now.getFullYear() && expM === now.getMonth()
  const ym = `${expY}-${String(expM + 1).padStart(2, '0')}`
  const monthExp = data.expenses.filter((e) => e.date.slice(0, 7) === ym)
  const monthInc = data.incomes.filter((e) => e.date.slice(0, 7) === ym)

  const prevMonth = () => {
    const m = expM - 1
    if (m < 0) setExpMonth(expY - 1, 11)
    else setExpMonth(expY, m)
  }
  const nextMonth = () => {
    if (isCurMonth) return
    const m = expM + 1
    if (m > 11) setExpMonth(expY + 1, 0)
    else setExpMonth(expY, m)
  }
  const totalExp = monthExp.reduce((s, e) => s + Number(e.amount || 0), 0)
  const totalInc = monthInc.reduce((s, e) => s + Number(e.amount || 0), 0)
  const balance = totalInc - totalExp
  const expPctOfInc = totalInc > 0 ? Math.round((totalExp / totalInc) * 100) : totalExp > 0 ? 100 : 0

  const catMap = {}
  monthExp.forEach((e) => {
    catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount || 0)
  })
  const cats = Object.entries(catMap).sort((a, b) => b[1] - a[1])

  const todayStr = fmt(now)
  const dayInc = data.incomes.filter((e) => e.date === sel)
  const dayExp = data.expenses.filter((e) => e.date === sel)
  const dIn = dayInc.reduce((s, e) => s + Number(e.amount || 0), 0)
  const dOut = dayExp.reduce((s, e) => s + Number(e.amount || 0), 0)

  return (
    <div>
      <div style={card}>
        <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <button onClick={() => api.openEditor('income', 'add')} style={{ ...addBtn(C.green), flex: 1 }}>
            + Income
          </button>
          <button onClick={() => api.openEditor('expense', 'add')} style={{ ...addBtn(C.blue), flex: 1 }}>
            + Expense
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <button onClick={prevMonth} style={navBtn} aria-label="Previous month">
            ‹
          </button>
          <div style={{ fontWeight: 700, color: C.text, fontSize: 14 }}>
            {MONTHF[expM]} {expY}
          </div>
          <button
            onClick={nextMonth}
            disabled={isCurMonth}
            aria-label="Next month"
            style={{ ...navBtn, opacity: isCurMonth ? 0.5 : 1, cursor: isCurMonth ? 'default' : 'pointer' }}
          >
            ›
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
          <div style={{ ...miniTile, background: C.green + '14' }}>
            <div style={tileLbl}>INCOME</div>
            <div style={{ ...tileVal, color: C.green }}>{money(totalInc)}</div>
          </div>
          <div style={{ ...miniTile, background: C.red + '14' }}>
            <div style={tileLbl}>EXPENSES</div>
            <div style={{ ...tileVal, color: C.orange }}>{money(totalExp)}</div>
          </div>
          <div style={{ ...miniTile, background: (balance >= 0 ? C.green : C.red) + '14' }}>
            <div style={tileLbl}>BALANCE</div>
            <div style={{ ...tileVal, color: balance >= 0 ? C.green : C.red }}>{signed(balance)}</div>
          </div>
        </div>
        <ProgressBar pct={expPctOfInc} color={C.blue} over={expPctOfInc > 100} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, color: C.muted }}>
          <span>{expPctOfInc}% of income spent</span>
          <span style={{ color: balance >= 0 ? C.green : C.red, fontWeight: 600 }}>{balance >= 0 ? '✓ Surplus' : '⚠ Deficit'}</span>
        </div>
        {cats.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.label, marginBottom: 10 }}>Categories</div>
            {cats.map(([label, amt]) => {
              const pc = totalExp ? Math.round((amt / totalExp) * 100) : 0
              return (
                <div key={label} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: C.text, marginBottom: 4 }}>
                    <span>
                      {catEmoji(label)} {label}
                    </span>
                    <span style={{ color: C.muted }}>
                      {money(amt)} · {pc}%
                    </span>
                  </div>
                  <ProgressBar pct={pc} color={C.blue} />
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div style={card}>
        <div style={{ fontWeight: 700, color: C.text, marginBottom: 10 }}>
          Daily Entries {sel !== todayStr && <span style={editBadge}>📅 {friendlyDate(sel)}</span>}
        </div>
        <DateBar selected={sel} onChange={setSel} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, margin: '12px 0' }}>
          <div style={{ ...miniTile, background: C.green + '14' }}>
            <div style={tileLbl}>IN</div>
            <div style={{ ...tileVal, color: C.green, fontSize: 18 }}>{money(dIn)}</div>
          </div>
          <div style={{ ...miniTile, background: C.red + '14' }}>
            <div style={tileLbl}>OUT</div>
            <div style={{ ...tileVal, color: C.orange, fontSize: 18 }}>{money(dOut)}</div>
          </div>
          <div style={{ ...miniTile, background: (dIn - dOut >= 0 ? C.green : C.red) + '14' }}>
            <div style={tileLbl}>NET</div>
            <div style={{ ...tileVal, color: dIn - dOut >= 0 ? C.green : C.red, fontSize: 18 }}>{signed(dIn - dOut)}</div>
          </div>
        </div>
        {dayInc.length === 0 && dayExp.length === 0 && <div style={{ color: C.muted, fontSize: 14 }}>No entries for this day.</div>}
        {dayInc.map((e) => (
          <div key={e.id} style={entryRow}>
            <span style={{ ...tag, background: C.green + '22', color: C.green }}>INCOME</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: C.text, fontSize: 14 }}>
                {srcEmoji(e.source)} {e.source}
              </div>
              {e.note && <div style={{ fontSize: 12, color: C.muted }}>{e.note}</div>}
            </div>
            <div style={{ color: C.green, fontWeight: 700 }}>+{money(e.amount)}</div>
            <button onClick={() => api.openEditor('income', 'edit', e)} aria-label="Edit income entry" style={iconBtn}>
              ✏️
            </button>
          </div>
        ))}
        {dayExp.map((e) => (
          <div key={e.id} style={entryRow}>
            <span style={{ fontSize: 18 }}>{catEmoji(e.category)}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: C.text, fontSize: 14 }}>{e.category}</div>
              {e.note && <div style={{ fontSize: 12, color: C.muted }}>{e.note}</div>}
            </div>
            <div style={{ color: C.orange, fontWeight: 700 }}>-{money(e.amount)}</div>
            <button onClick={() => api.openEditor('expense', 'edit', e)} aria-label="Edit expense entry" style={iconBtn}>
              ✏️
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ===========================================================================
// Tab 5 — To-Do
// ===========================================================================
function TodoTab({ data, sel, setSel, api }) {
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

// ===========================================================================
// Tab 6 — Tasks
// ===========================================================================
function TasksTab({ data, sel, setSel, api }) {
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

// ===========================================================================
// Header + Tab bar
// ===========================================================================
const TABS = [
  ['🫧', 'Rings'],
  ['📅', 'Calendar'],
  ['🔄', 'Habits'],
  ['💸', 'Expenses'],
  ['✅', 'To-Do'],
  ['📝', 'Tasks'],
]

// All data lives in localStorage, so a cleared cache wipes everything —
// export/import is the user's only backup path.
function Header({ data, onImport }) {
  const today = fmt(new Date())
  const fileRef = useRef(null)

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `life-dashboard-backup-${today}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importFile = (e) => {
    const file = e.target.files && e.target.files[0]
    e.target.value = '' // allow re-selecting the same file
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        onImport(parsed)
      } catch {
        alert('Import failed: not a valid backup file.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
      <div>
        <div style={{ fontSize: 24, fontWeight: 700, color: C.text }}>Life Dashboard</div>
        <div style={{ fontSize: 13, color: C.muted }}>{longDate(today)}</div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button onClick={exportData} title="Export backup" aria-label="Export backup" style={{ ...iconBtn, fontSize: 15, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 9px' }}>
          ⬇
        </button>
        <button onClick={() => fileRef.current && fileRef.current.click()} title="Import backup" aria-label="Import backup" style={{ ...iconBtn, fontSize: 15, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 9px' }}>
          ⬆
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={importFile} style={{ display: 'none' }} />
      </div>
    </div>
  )
}

function TabBar({ tab, setTab }) {
  return (
    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', marginBottom: 16, paddingBottom: 4 }}>
      {TABS.map((t, i) => {
        const active = tab === i
        return (
          <button
            key={i}
            onClick={() => setTab(i)}
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 14px',
              borderRadius: 20,
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              background: active ? C.purple : 'transparent',
              color: active ? '#0a0e14' : C.label,
              border: `1px solid ${active ? C.purple : C.border}`,
              boxShadow: active ? `0 0 12px ${C.purple}66` : 'none',
            }}
          >
            <span>{t[0]}</span>
            <span>{t[1]}</span>
          </button>
        )
      })}
    </div>
  )
}

const sheetTitle = (ed) => {
  const verb = ed.mode === 'edit' ? 'Edit' : 'Add'
  const n = { habit: 'Habit', expense: 'Expense', income: 'Income', todo: 'To-Do', task: 'Task' }[ed.kind]
  return `${verb} ${n}`
}

// ===========================================================================
// App
// ===========================================================================
export default function App() {
  const [data, setData] = useState(loadData)
  const [tab, setTab] = useState(0)
  const [todayStr, setTodayStr] = useState(() => fmt(new Date()))
  const [sel, setSel] = useState(todayStr)
  const now = new Date()
  const [cal, setCalState] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [hm, setHmState] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [em, setEmState] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [editor, setEditor] = useState(null)

  // Keep "today" live. Without this, a tab left open past midnight keeps the
  // old date everywhere (DateBar badge, quick-add target, rollover). Checked on
  // focus/visibility + a 1-min interval; the state change re-renders the tree
  // so every fmt(new Date()) downstream is recomputed too.
  useEffect(() => {
    const check = () => {
      const t = fmt(new Date())
      setTodayStr((prev) => (prev === t ? prev : t))
    }
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    const iv = setInterval(check, 60_000)
    return () => {
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
      clearInterval(iv)
    }
  }, [])

  // When the day flips, follow the selection to the new day (only if the user
  // was sitting on "today") so quick-add etc. don't silently target yesterday.
  const prevTodayRef = useRef(todayStr)
  useEffect(() => {
    if (prevTodayRef.current !== todayStr) {
      const prev = prevTodayRef.current
      prevTodayRef.current = todayStr
      setSel((s) => (s === prev ? todayStr : s))
    }
  }, [todayStr])

  // Persist on every change. Wrapped in try/catch because localStorage.setItem
  // throws on quota-exceeded (esp. private browsing on Safari, ~5 MB cap).
  // lastSavedRef skips redundant writes (e.g. echoing back a storage-event
  // update we just received from another tab).
  const lastSavedRef = useRef(null)
  useEffect(() => {
    try {
      const json = JSON.stringify(data)
      if (json === lastSavedRef.current) return
      localStorage.setItem(KEY, json)
      lastSavedRef.current = json
    } catch (e) {
      console.error('Dashboard: failed to persist to localStorage', e)
    }
  }, [data])

  // Cross-tab sync: another tab writing dashboard_v1 fires `storage` here
  // (never in the writing tab). Without this, two open tabs silently clobber
  // each other with last-write-wins.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return
      try {
        lastSavedRef.current = e.newValue
        setData(sanitizeData(JSON.parse(e.newValue)))
      } catch {
        /* ignore malformed writes */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Auto-rollover: move incomplete to-dos from past days to today. Runs on
  // mount and again whenever the day flips while the app stays open.
  // Idempotent — re-running finds nothing left to move (id-dedup).
  useEffect(() => {
    setData((prev) => {
      const today = todayStr
      const todos = { ...prev.todos }
      const todayList = [...(todos[today] || [])]
      const todayIds = new Set(todayList.map((t) => t.id))
      let changed = false
      Object.keys(todos).forEach((ds) => {
        if (ds >= today) return
        const list = todos[ds] || []
        const keep = []
        list.forEach((item) => {
          if (item.done) {
            keep.push(item)
          } else {
            if (!todayIds.has(item.id)) {
              todayList.push({ ...item, rolledFrom: item.rolledFrom || ds })
              todayIds.add(item.id)
            }
            changed = true
          }
        })
        if (keep.length !== list.length) todos[ds] = keep
      })
      if (!changed) return prev
      todos[today] = todayList
      return { ...prev, todos }
    })
  }, [todayStr])

  const setCal = (y, m) => setCalState({ y, m })
  const setHm = (y, m) => setHmState({ y, m })
  const setEm = (y, m) => setEmState({ y, m })
  const upd = (k, v) => setEditor((e) => ({ ...e, draft: { ...e.draft, [k]: v } }))

  // ---- Data mutations -----------------------------------------------------
  const toggleCompletion = (habitId, ds) =>
    setData((p) => {
      const day = { ...(p.completions[ds] || {}) }
      if (day[habitId]) delete day[habitId]
      else day[habitId] = true
      const completions = { ...p.completions }
      if (Object.keys(day).length === 0) delete completions[ds]
      else completions[ds] = day
      return { ...p, completions }
    })

  const toggleTodo = (ds, id) =>
    setData((p) => ({
      ...p,
      todos: { ...p.todos, [ds]: (p.todos[ds] || []).map((t) => (t.id === id ? { ...t, done: !t.done } : t)) },
    }))

  const deleteTodo = (ds, id) =>
    setData((p) => ({ ...p, todos: { ...p.todos, [ds]: (p.todos[ds] || []).filter((t) => t.id !== id) } }))

  const quickAddTodo = (ds, text) => {
    if (!text.trim()) return
    setData((p) => ({ ...p, todos: { ...p.todos, [ds]: [...(p.todos[ds] || []), { id: uid(), text: text.trim(), done: false }] } }))
  }

  const deleteTask = (id) => setData((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== id) }))

  const importData = (parsed) => {
    const clean = sanitizeData(parsed)
    const counts = `${clean.habits.length} habits, ${clean.expenses.length + clean.incomes.length} finance entries, ${Object.values(clean.todos).flat().length} to-dos, ${clean.tasks.length} tasks`
    if (!window.confirm(`Replace ALL current data with this backup?\n(${counts})`)) return
    setData(clean)
  }

  const openEditor = (kind, mode, item) => {
    let draft
    if (kind === 'habit') draft = mode === 'edit' ? { ...item } : { name: '', freq: 'daily', color: PALETTE[0] }
    if (kind === 'expense') draft = mode === 'edit' ? { ...item } : { amount: '', category: 'Food', note: '', date: sel }
    if (kind === 'income') draft = mode === 'edit' ? { ...item } : { amount: '', source: 'Salary', note: '', date: sel }
    if (kind === 'todo') draft = mode === 'edit' ? { ...item } : { text: '', date: sel }
    if (kind === 'task') draft = mode === 'edit' ? { ...item } : { text: '', date: sel }
    setEditor({ kind, mode, draft, id: item ? item.id : undefined })
  }

  const saveEditor = () => {
    const { kind, mode, draft, id } = editor
    setData((p) => {
      if (kind === 'habit') {
        if (!draft.name.trim()) return p
        const rec = { id: id || uid(), name: draft.name.trim(), freq: draft.freq, color: draft.color }
        return mode === 'add' ? { ...p, habits: [...p.habits, rec] } : { ...p, habits: p.habits.map((h) => (h.id === id ? rec : h)) }
      }
      if (kind === 'expense') {
        if (!(Number(draft.amount) > 0)) return p
        const rec = { id: id || uid(), amount: Number(draft.amount), category: draft.category, note: (draft.note || '').trim(), date: draft.date }
        return mode === 'add' ? { ...p, expenses: [...p.expenses, rec] } : { ...p, expenses: p.expenses.map((x) => (x.id === id ? rec : x)) }
      }
      if (kind === 'income') {
        if (!(Number(draft.amount) > 0)) return p
        const rec = { id: id || uid(), amount: Number(draft.amount), source: draft.source, note: (draft.note || '').trim(), date: draft.date }
        return mode === 'add' ? { ...p, incomes: [...p.incomes, rec] } : { ...p, incomes: p.incomes.map((x) => (x.id === id ? rec : x)) }
      }
      if (kind === 'todo') {
        if (!draft.text.trim()) return p
        const todos = { ...p.todos }
        if (id) {
          // remove the existing item from wherever it lives (date may have changed)
          Object.keys(todos).forEach((d) => {
            const f = todos[d].filter((t) => t.id !== id)
            if (f.length !== todos[d].length) todos[d] = f
          })
        }
        const item = { id: id || uid(), text: draft.text.trim(), done: draft.done || false }
        if (draft.rolledFrom) item.rolledFrom = draft.rolledFrom
        todos[draft.date] = [...(todos[draft.date] || []), item]
        return { ...p, todos }
      }
      if (kind === 'task') {
        if (!draft.text.trim()) return p
        return mode === 'add'
          ? { ...p, tasks: [...p.tasks, { id: uid(), text: draft.text.trim(), date: draft.date, ts: Date.now() }] }
          : { ...p, tasks: p.tasks.map((t) => (t.id === id ? { ...t, text: draft.text.trim(), date: draft.date } : t)) }
      }
      return p
    })
    setEditor(null)
  }

  const deleteEditor = () => {
    const { kind, id } = editor
    const noun = { habit: 'habit (and its completion history)', expense: 'expense', income: 'income', todo: 'to-do', task: 'task' }[kind]
    if (!window.confirm(`Delete this ${noun}? This cannot be undone.`)) return
    setData((p) => {
      if (kind === 'habit') {
        // also drop the habit's completion history so it doesn't linger as
        // orphaned data forever
        const completions = {}
        Object.keys(p.completions).forEach((ds) => {
          const day = { ...p.completions[ds] }
          delete day[id]
          if (Object.keys(day).length) completions[ds] = day
        })
        return { ...p, habits: p.habits.filter((h) => h.id !== id), completions }
      }
      if (kind === 'expense') return { ...p, expenses: p.expenses.filter((x) => x.id !== id) }
      if (kind === 'income') return { ...p, incomes: p.incomes.filter((x) => x.id !== id) }
      if (kind === 'todo') {
        const todos = { ...p.todos }
        Object.keys(todos).forEach((d) => {
          todos[d] = todos[d].filter((t) => t.id !== id)
        })
        return { ...p, todos }
      }
      if (kind === 'task') return { ...p, tasks: p.tasks.filter((t) => t.id !== id) }
      return p
    })
    setEditor(null)
  }

  const api = { toggleCompletion, toggleTodo, deleteTodo, quickAddTodo, deleteTask, openEditor }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '18px 14px 48px', minHeight: '100vh' }}>
      <Header data={data} onImport={importData} />
      <TabBar tab={tab} setTab={setTab} />

      {tab === 0 && <RingsTab data={data} sel={sel} setSel={setSel} api={api} />}
      {tab === 1 && <CalendarTab data={data} sel={sel} setSel={setSel} api={api} calY={cal.y} calM={cal.m} setCal={setCal} />}
      {tab === 2 && <HabitsTab data={data} sel={sel} setSel={setSel} api={api} habitY={hm.y} habitM={hm.m} setHabitMonth={setHm} />}
      {tab === 3 && <ExpensesTab data={data} sel={sel} setSel={setSel} api={api} expY={em.y} expM={em.m} setExpMonth={setEm} />}
      {tab === 4 && <TodoTab data={data} sel={sel} setSel={setSel} api={api} />}
      {tab === 5 && <TasksTab data={data} sel={sel} setSel={setSel} api={api} />}

      {editor && (
        <EditSheet title={sheetTitle(editor)} onClose={() => setEditor(null)} onSave={saveEditor}>
          {editor.kind === 'habit' && (
            <>
              <Field label="Name">
                <input style={inp} value={editor.draft.name} onChange={(e) => upd('name', e.target.value)} placeholder="e.g. 🏃 Morning Run" autoFocus />
              </Field>
              <Field label="Frequency">
                <select
                  style={inp}
                  value={typeof editor.draft.freq === 'string' ? editor.draft.freq : 'custom'}
                  onChange={(e) => {
                    const v = e.target.value
                    upd('freq', v === 'custom' ? [1, 2, 3, 4, 5] : v)
                  }}
                >
                  <option value="daily">Every Day</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekends">Weekends</option>
                  <option value="custom">Custom Days</option>
                </select>
              </Field>
              {Array.isArray(editor.draft.freq) && (
                <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
                  {DOW.map((d, i) => {
                    const on = editor.draft.freq.includes(i)
                    return (
                      <button
                        key={i}
                        onClick={() => {
                          const arr = editor.draft.freq.includes(i)
                            ? editor.draft.freq.filter((x) => x !== i)
                            : [...editor.draft.freq, i].sort((a, b) => a - b)
                          upd('freq', arr)
                        }}
                        style={{ ...dayBtn, background: on ? C.purple : 'transparent', color: on ? '#0a0e14' : C.label, borderColor: on ? C.purple : C.border }}
                      >
                        {d}
                      </button>
                    )
                  })}
                </div>
              )}
              <Field label="Color">
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {PALETTE.map((c) => (
                    <button
                      key={c}
                      onClick={() => upd('color', c)}
                      style={{ width: 32, height: 32, borderRadius: '50%', background: c, border: editor.draft.color === c ? '3px solid #fff' : '3px solid transparent', cursor: 'pointer' }}
                    />
                  ))}
                </div>
              </Field>
              {editor.mode === 'edit' && (
                <button onClick={deleteEditor} style={deleteBtn}>
                  🗑 Delete Habit
                </button>
              )}
            </>
          )}

          {editor.kind === 'expense' && (
            <>
              <Field label="Amount (₹)">
                <input type="number" min="0" style={inp} value={editor.draft.amount} onChange={(e) => upd('amount', e.target.value)} placeholder="0" autoFocus />
              </Field>
              <Field label="Category">
                <select style={inp} value={editor.draft.category} onChange={(e) => upd('category', e.target.value)}>
                  {EXPENSE_CATS.map((c) => (
                    <option key={c.label} value={c.label}>
                      {c.emoji} {c.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Note">
                <input style={inp} value={editor.draft.note} onChange={(e) => upd('note', e.target.value)} placeholder="Optional note" />
              </Field>
              <Field label="Date">
                <input type="date" style={inp} value={editor.draft.date} max={fmt(new Date())} onChange={(e) => upd('date', e.target.value)} />
              </Field>
              {editor.mode === 'edit' && (
                <button onClick={deleteEditor} style={deleteBtn}>
                  🗑 Delete Expense
                </button>
              )}
            </>
          )}

          {editor.kind === 'income' && (
            <>
              <Field label="Amount (₹)">
                <input type="number" min="0" style={inp} value={editor.draft.amount} onChange={(e) => upd('amount', e.target.value)} placeholder="0" autoFocus />
              </Field>
              <Field label="Source">
                <select style={inp} value={editor.draft.source} onChange={(e) => upd('source', e.target.value)}>
                  {INCOME_SRCS.map((c) => (
                    <option key={c.label} value={c.label}>
                      {c.emoji} {c.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Note">
                <input style={inp} value={editor.draft.note} onChange={(e) => upd('note', e.target.value)} placeholder="Optional note" />
              </Field>
              <Field label="Date">
                <input type="date" style={inp} value={editor.draft.date} max={fmt(new Date())} onChange={(e) => upd('date', e.target.value)} />
              </Field>
              {editor.mode === 'edit' && (
                <button onClick={deleteEditor} style={deleteBtn}>
                  🗑 Delete Income
                </button>
              )}
            </>
          )}

          {editor.kind === 'todo' && (
            <>
              <Field label="To-Do">
                <input style={inp} value={editor.draft.text} onChange={(e) => upd('text', e.target.value)} placeholder="What needs doing?" autoFocus />
              </Field>
              <Field label="Date">
                <input type="date" style={inp} value={editor.draft.date} onChange={(e) => upd('date', e.target.value)} />
              </Field>
              {editor.mode === 'edit' && (
                <button onClick={deleteEditor} style={deleteBtn}>
                  🗑 Delete To-Do
                </button>
              )}
            </>
          )}

          {editor.kind === 'task' && (
            <>
              <Field label="Task">
                <input style={inp} value={editor.draft.text} onChange={(e) => upd('text', e.target.value)} placeholder="What did you accomplish?" autoFocus />
              </Field>
              <Field label="Date">
                <input type="date" style={inp} value={editor.draft.date} max={fmt(new Date())} onChange={(e) => upd('date', e.target.value)} />
              </Field>
              {editor.mode === 'edit' && (
                <button onClick={deleteEditor} style={deleteBtn}>
                  🗑 Delete Task
                </button>
              )}
            </>
          )}
        </EditSheet>
      )}
    </div>
  )
}
