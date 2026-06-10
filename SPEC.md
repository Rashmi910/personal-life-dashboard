Here's a comprehensive prompt you can paste directly into Claude Code:

---

**Build a Personal Life Dashboard — Habit Tracker, Finance Manager & Daily Planner**

---

## Overview

Build a fully functional personal dashboard as a single-page React application. It is a combination of an iOS Fitness-style habit tracker, a personal finance manager with income/expense tracking, a daily to-do list with automatic rollover, and a task/achievement log. The app must be entirely self-contained, use localStorage for persistence, and work offline with no backend.

---

## Tech Stack

- **React** (functional components, hooks only — useState, useEffect, useRef)
- **No external UI libraries** — all styling via inline styles
- **localStorage** for all data persistence
- **Google Fonts** — DM Sans (import via link tag)
- **No TypeScript**, plain JSX

---

## Design Language

- **Dark theme only**: background `#0a0e14`, cards `#111827`, borders `#1e2a3a`
- **Text**: primary `#e6edf3`, muted `#6e7b8b`, labels `#8b9ab0`
- **Accent colors**: green `#34d399`, blue `#38bdf8`, purple `#a78bfa`, orange `#f97316`, pink `#f472b6`, yellow `#fbbf24`
- **Border radius**: cards `20px`, buttons `8px`, pills `20px`
- **Font**: DM Sans throughout
- Glowing drop-shadows on active rings: `drop-shadow(0 0 8px COLOR88)`
- Cards have subtle border `1px solid #1e2a3a`

---

## App Structure — 6 Tabs

Navigation is a horizontal scrollable tab bar at the top. Tabs:

1. 🫧 Rings
2. 📅 Calendar
3. 🔄 Habits
4. 💸 Expenses
5. ✅ To-Do
6. 📝 Tasks

---

## Data Model (localStorage key: `dashboard_v1`)

```js
{
  habits: [{ id, name, freq, color }],
  completions: { "YYYY-MM-DD": { habitId: true/false } },
  expenses: [{ id, amount, category, note, date }],
  incomes: [{ id, amount, source, note, date }],
  todos: { "YYYY-MM-DD": [{ id, text, done, rolledFrom? }] },
  tasks: [{ id, text, date, ts }]
}
```

**Habit `freq` values**: `"daily"` | `"weekdays"` | `"weekends"` | `number[]` (array of day-of-week indices 0–6 for custom days)

---

## Shared Components

### `Ring({ pct, size, stroke, color, bg, label })`
SVG arc ring. Rotated -90deg. Animated from 0 to `pct` using `requestAnimationFrame` with an ease-out cubic curve over 900ms. Shows `{pct}%` text centered inside. Optional label below.

### `DateBar({ selected, onChange })`
Horizontal scrollable pill strip showing the last 6 days (today + 5 days back). Each pill shows short day name, date number, and "TODAY" badge on current day. Selected day highlighted in purple `#a78bfa` with glow. Past days in muted style.

### `EditSheet({ title, onClose, onSave, children })`
Bottom sheet modal with dark overlay. Slides up from bottom. Has title, × close button, Cancel + Save buttons. Max height 82vh with scroll. Clicking overlay closes it.

**Critical**: Never define form field components (like `HabitFields`, `ExpenseFields`) as inline components inside another component. Always inline the JSX directly inside the modal to avoid React unmount/remount on every keystroke resetting input values.

---

## Tab 1 — 🫧 Rings

**Top section — Overall Ring:**
- `DateBar` for selecting any of the last 6 days
- One large `Ring` (size 160, stroke 18, color `#a78bfa`) showing overall % for selected day (habits completed / habits scheduled)
- Subtitle: "X of Y habits done"

**Below — Habit Checklist:**
- List of all habits scheduled for the selected day
- Each row: circular checkbox (30px, colored border, fills with habit color when done, glows), habit name, streak label (`🔥 N day streak`), monthly % pill, pencil edit button
- Tapping checkbox toggles completion for the selected date
- Tap pencil → opens Edit Habit sheet

**Quick Stats Grid (2×2):**
- Today Habits % (orange)
- Today To-Do % (blue)
- Month Habits % (purple)
- Today Spend ₹ (green)

---

## Tab 2 — 📅 Calendar

**Calendar component:**
- Full month grid (7 columns, Sun–Sat headers)
- Each day cell shows a circular SVG progress ring around the date number
- Color coding by completion %: 100% = `#34d399`, 75%+ = `#38bdf8`, 40%+ = `#f97316`, >0% = `#f472b6`, 0% = `#21262d`
- Today highlighted with `#21262d` background + `#30363d` outline
- Selected day highlighted with `#a78bfa22` background + `#a78bfa` outline
- Future days greyed out, not selectable
- Month navigation with ‹ › buttons. Next month button is dimmed if already on current month
- **Bug to avoid**: the next-month button opacity must use proper ternary: `(condition) ? 0.5 : 1` — not `condition?.5:1`
- Color-coded legend at the bottom

**Selected Day Detail Panel (below calendar):**
- Shows date in large text + full formatted date
- `Ring` (size 72) showing overall % for that day
- Scrollable row of per-habit mini rings (size 62), each with a "Mark / ✓" toggle button underneath
- Full habit checklist for that day with checkboxes, streaks, monthly %, edit button

---

## Tab 3 — 🔄 Habits

**Monthly Consistency card:**
- Month selector (‹ MONTH YEAR ›)
- Large centered `Ring` (size 100) for overall month %
- Row of smaller rings (size 65) per habit, labeled with habit name (emoji stripped)

**Habit Check-In card:**
- `DateBar` shared with Rings tab
- Orange "📅 Editing DAY" badge when not on today
- Per-habit rows with: checkbox, name, frequency label, 21-day heatmap, monthly % pill, 🔥 streak, pencil edit
- 21-day heatmap: 14×14px colored squares, color = habit color when done, `#1e2a3a` when missed, `#0a0e14` (near-invisible) when not scheduled. Selected date gets `1.5px solid #a78bfa` border
- **+ Habit** button → Add Habit sheet

**Add/Edit Habit sheet fields:**
- Name (text input)
- Frequency (select: Every Day / Weekdays / Weekends / Custom Days)
- If Custom: day picker buttons (Sun Mon Tue Wed Thu Fri Sat), toggle selected
- Color picker: 8 colored circles, selected one has white 3px border
- Edit mode: red "🗑 Delete Habit" button at bottom

---

## Tab 4 — 💸 Expenses

**Monthly Summary card:**
- Buttons: **+ Income** (green) and **+ Expense** (blue)
- 3-tile grid: INCOME (green, dark green bg), EXPENSES (orange, dark red bg), BALANCE (green if positive, red if negative)
- Balance = income − expenses
- Progress bar: expenses as % of income. Turns red if over 100%. Shows "✓ Surplus" or "⚠ Deficit"
- Category breakdown bars (expense categories only): name, ₹ amount, %, horizontal fill bar

**Daily Entries card:**
- `DateBar` for selecting day
- When not today: orange "📅 Editing DAY" badge
- 3-tile day summary: IN (green) / OUT (orange) / NET (green or red)
- Income entries: green `INCOME` badge tag + source name, note, `+₹ amount`, pencil edit
- Expense entries: category, note, `-₹ amount` in orange, pencil edit

**Add Expense sheet fields**: Amount (₹), Category (dropdown of 10 categories with emojis), Note, Date
**Add Income sheet fields**: Amount (₹), Source (dropdown: 💼 Salary / 🏢 Business / 🎯 Freelance / 📈 Investment / 🎁 Gift / 💰 Other Income), Note, Date
Both sheets have delete button in edit mode.

**Expense categories**: 🍔 Food, 🚗 Transport, 🛍️ Shopping, 🏠 Housing, 💊 Health, 🎮 Entertainment, 📚 Education, 💡 Utilities, ✈️ Travel, 💰 Other

---

## Tab 5 — ✅ To-Do

**To-Do card:**
- `DateBar` for selecting day
- Progress bar (blue `#38bdf8` with glow) showing done/total %
- Done count + % pill
- Quick-add inline input (only shown when today is selected) — pressing Enter or clicking Add appends to list
- List items: checkbox, text, pencil edit, × delete
- Rolled-over items show `↩ Carried from DAY` in orange below the text

**Auto-rollover logic (runs once on mount via useEffect):**
- Scan all days before today in `todos`
- For each incomplete (not done) to-do, move it to today's list, adding `rolledFrom: originalDate`
- Remove moved items from their original day (keep done ones in place)
- Avoid duplicating if item with same `id` already exists in today's list

**Add/Edit To-Do sheet fields**: text input, date picker. Edit mode: delete button.

---

## Tab 6 — 📝 Tasks

**Task Log card:**
- `DateBar` for selecting day
- Shows tasks logged for selected day
- Each task: ✅ prefix, text, pencil edit, × delete
- Below, "Older Tasks" section for tasks not in the last 6 days (up to 10 shown)

**Add/Edit Task sheet fields**: text input ("What did you accomplish?"), date picker. Edit mode: delete button.

---

## Helper Functions

```js
fmt(date)           // Date → "YYYY-MM-DD"
isTargetDay(dateStr, freq)  // returns boolean — is this date scheduled for this habit?
uid()               // random short ID
friendlyDate(dateStr)       // "Today" / "Yesterday" / "Mon, 26 May"
getDaysInMonth(y, m)
getMonthDates(y, m)         // array of "YYYY-MM-DD" strings for all days in month
```

`isTargetDay` logic:
- `"daily"` → always true
- `"weekdays"` → Mon–Fri (getDay 1–5)
- `"weekends"` → Sat–Sun (getDay 0 or 6)
- `number[]` → getDay() must be in the array

---

## Streak Calculation

Walk backwards from today. For each day, skip if not a scheduled day for that habit. If completed, increment streak. Stop at first missed scheduled day. Return count.

---

## Monthly % Calculation

For a habit: filter all dates in the selected month that are ≤ today AND are target days for that habit. Count how many are completed. Return `Math.round(done/total * 100)`.

Overall: sum all target-day slots across all habits for all days in month ≤ today. Count completed. Return %.

---

## Default Habits (pre-loaded)

```js
{ name: "💧 Drink Water", freq: "daily",   color: "#38bdf8" }
{ name: "🏃 Exercise",    freq: [1,3,5],   color: "#f97316" }
{ name: "📖 Read 20 min", freq: "daily",   color: "#a78bfa" }
{ name: "🧘 Meditate",    freq: "daily",   color: "#34d399" }
{ name: "🛌 Sleep by 11", freq: "daily",   color: "#f472b6" }
```

---

## Known Pitfalls to Avoid

1. **Never define form-field components inside another component** — causes React to remount on every parent render, resetting inputs mid-typing. Always inline form JSX directly inside the modal.
2. **Ternary in JSX style objects** must be wrapped in parens: `(condition) ? a : b`, not `condition?.a:b` (that parses as optional chaining).
3. **Ring animation** must re-trigger when `pct` changes — use `pct` as the `useEffect` dependency.
4. **Calendar next-month button** opacity: `(cal.y===TODAY.getFullYear()&&cal.m===TODAY.getMonth()) ? 0.5 : 1`.
5. **localStorage key** should be versioned (e.g. `dashboard_v1`) to avoid conflicts with stale data shapes.
6. **DateBar** must use `scrollbarWidth: "none"` to hide scrollbar on mobile.
7. **Rollover useEffect** must only run once on mount with an empty dependency array `[]`.

---

This is a complete spec. Build it as a single `App.jsx` file. All components can live in the same file. No routing needed.