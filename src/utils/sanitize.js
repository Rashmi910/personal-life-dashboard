import { PALETTE } from '../constants'

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const validFreq = (f) =>
  f === 'daily' || f === 'weekdays' || f === 'weekends' || (Array.isArray(f) && f.every((d) => Number.isInteger(d) && d >= 0 && d <= 6))
const validDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

export function sanitizeData(d) {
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

