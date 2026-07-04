import { DOW, DOWF, MON, MONTHF } from '../constants'

export const fmt = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const parseDate = (str) => {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate()

export const getMonthDates = (y, m) => {
  const n = getDaysInMonth(y, m)
  const out = []
  for (let d = 1; d <= n; d++) out.push(fmt(new Date(y, m, d)))
  return out
}

export const friendlyDate = (dateStr) => {
  const today = fmt(new Date())
  const y = new Date()
  y.setDate(y.getDate() - 1)
  const yest = fmt(y)
  if (dateStr === today) return 'Today'
  if (dateStr === yest) return 'Yesterday'
  const d = parseDate(dateStr)
  return `${DOW[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}`
}

export const longDate = (dateStr) => {
  const d = parseDate(dateStr)
  return `${DOWF[d.getDay()]}, ${d.getDate()} ${MONTHF[d.getMonth()]} ${d.getFullYear()}`
}

