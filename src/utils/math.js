import { DOW } from '../constants'
import { fmt, getMonthDates, parseDate } from './date'

export const stripEmoji = (s) => s.replace(/^[^A-Za-z0-9]+/, '').trim() || s

export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

export const signed = (n) => (n < 0 ? '-' : '') + money(Math.abs(n))

export const freqLabel = (freq) => {
  if (freq === 'daily') return 'Every day'
  if (freq === 'weekdays') return 'Weekdays'
  if (freq === 'weekends') return 'Weekends'
  if (Array.isArray(freq)) return freq.length ? freq.map((d) => DOW[d]).join(' ') : 'No days'
  return ''
}

export const isTargetDay = (dateStr, freq) => {
  const dow = parseDate(dateStr).getDay()
  if (freq === 'daily') return true
  if (freq === 'weekdays') return dow >= 1 && dow <= 5
  if (freq === 'weekends') return dow === 0 || dow === 6
  if (Array.isArray(freq)) return freq.includes(dow)
  return false
}

export const calcStreak = (habit, completions) => {
  let streak = 0
  const today = fmt(new Date())
  const d = new Date()
  for (let i = 0; i < 400; i++) {
    const ds = fmt(d)
    if (isTargetDay(ds, habit.freq)) {
      if (completions[ds] && completions[ds][habit.id]) streak++
      else if (ds !== today) break
    }
    d.setDate(d.getDate() - 1)
  }
  return streak
}

export const habitMonthPct = (habit, completions, y, m) => {
  const today = fmt(new Date())
  const dates = getMonthDates(y, m).filter((ds) => ds <= today && isTargetDay(ds, habit.freq))
  if (!dates.length) return 0
  const done = dates.filter((ds) => completions[ds] && completions[ds][habit.id]).length
  return Math.round((done / dates.length) * 100)
}

export const overallMonthPct = (habits, completions, y, m) => {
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

export const dayPct = (habits, completions, ds) => {
  const scheduled = habits.filter((h) => isTargetDay(ds, h.freq))
  if (!scheduled.length) return 0
  const done = scheduled.filter((h) => completions[ds] && completions[ds][h.id]).length
  return Math.round((done / scheduled.length) * 100)
}

