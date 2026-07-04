export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DOWF = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const MONTHF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const EXPENSE_CATS = [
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

export const INCOME_SRCS = [
  { label: 'Salary', emoji: '💼' },
  { label: 'Business', emoji: '🏢' },
  { label: 'Freelance', emoji: '🎯' },
  { label: 'Investment', emoji: '📈' },
  { label: 'Gift', emoji: '🎁' },
  { label: 'Other Income', emoji: '💰' },
]

export const DEFAULT_HABITS = [
  { name: '💧 Drink Water', freq: 'daily', color: '#63c5f2' },
  { name: '🏃 Exercise', freq: [1, 3, 5], color: '#ff9a5a' },
  { name: '📖 Read 20 min', freq: 'daily', color: '#b39dfc' },
  { name: '🧘 Meditate', freq: 'daily', color: '#5bd6aa' },
  { name: '🛌 Sleep by 11', freq: 'daily', color: '#f692c0' },
]

export const TABS = [
  ['🫧', 'Rings'],
  ['📅', 'Calendar'],
  ['🔄', 'Habits'],
  ['💸', 'Expenses'],
  ['✅', 'To-Do'],
  ['📝', 'Tasks'],
]

export const catEmoji = (label) => (EXPENSE_CATS.find((c) => c.label === label) || {}).emoji || '💰'
export const srcEmoji = (label) => (INCOME_SRCS.find((c) => c.label === label) || {}).emoji || '💰'

