# 🫧 Personal Life Dashboard

A fully self-contained **personal life dashboard** built as a single-page React app. It combines an iOS Fitness-style **habit tracker**, a **monthly calendar** with progress rings, a **personal finance manager** (income & expense tracking), a **daily to-do list with automatic rollover**, and a **task/achievement log** — all in one dark-themed, mobile-first interface.

Everything runs **100% offline in the browser**. There is no backend, no accounts, and no external UI libraries — all data is persisted to `localStorage`.

![Tech](https://img.shields.io/badge/React-18-38bdf8) ![Build](https://img.shields.io/badge/Vite-5-a78bfa) ![Storage](https://img.shields.io/badge/Persistence-localStorage-34d399) ![License](https://img.shields.io/badge/Backend-none-f97316)

---

## Table of Contents

- [Features](#features)
- [Screenshots / Tabs Overview](#tabs-overview)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [Data Model & Persistence](#data-model--persistence)
- [Backup: Export / Import](#backup-export--import)
- [How the Calculations Work](#how-the-calculations-work)
- [Architecture Notes](#architecture-notes)
- [Tech Stack](#tech-stack)
- [Customization](#customization)
- [Known Limitations](#known-limitations)

---

## Features

- 🫧 **Animated progress rings** — SVG arc rings animated with `requestAnimationFrame` (ease-out cubic, 900 ms) with glowing drop-shadows
- 🔄 **Flexible habit scheduling** — daily, weekdays, weekends, or custom days of the week
- 🔥 **Streak tracking** — walks backwards through scheduled days; today doesn't break the streak if not yet done
- 📅 **Month calendar heat-view** — every day gets a mini progress ring, color-coded by completion %
- 🟩 **21-day habit heatmaps** — at-a-glance consistency per habit
- 💸 **Finance manager** — income vs. expenses, monthly balance, surplus/deficit indicator, category breakdown with percentage bars (₹, Indian number formatting)
- ✅ **To-do list with auto-rollover** — unfinished to-dos from previous days automatically carry over to today, labeled `↩ Carried from …`
- 📝 **Task / achievement log** — record what you accomplished each day, with an "Older Tasks" archive view
- 📆 **6-day date bar** — quickly flip between today and the previous 5 days on every tab, with an "Editing &lt;day&gt;" badge when backfilling
- ⬇⬆ **JSON export / import** — one-tap backup and restore of all your data
- 🛡️ **Defensive data loading** — stale or malformed `localStorage`/imported data is sanitized field-by-field instead of crashing the app
- 🌙 **Dark theme, mobile-first** — DM Sans typography, bottom-sheet modals, hidden scrollbars, max-width 480 px layout

---

## Tabs Overview

The app is organized into **6 tabs** behind a horizontal scrollable tab bar:

| Tab | What it does |
|-----|--------------|
| 🫧 **Rings** | Big overall ring for the selected day, habit checklist with streaks & monthly %, and a 2×2 quick-stats grid (today's habits %, today's to-do %, month habits %, today's spend) |
| 📅 **Calendar** | Full month grid where each day shows a mini completion ring (100% green → 0% grey), plus a detail panel for the selected day with per-habit mini rings and Mark/✓ toggles |
| 🔄 **Habits** | Monthly consistency rings (overall + per habit), habit check-in with 21-day heatmaps, and the Add/Edit Habit sheet (name, frequency, custom days, 8-color picker) |
| 💸 **Expenses** | Monthly summary (income / expenses / balance tiles, spend-vs-income progress bar, category breakdown) and a daily entries view with per-day IN / OUT / NET tiles |
| ✅ **To-Do** | Per-day to-do lists with progress bar, quick-add input (today only), and automatic rollover of unfinished items |
| 📝 **Tasks** | A simple "what did I accomplish today" log, with the last 6 days browsable and up to 10 older tasks listed below |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ (any recent LTS)
- npm (ships with Node)

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server (Vite, with HMR)
npm run dev
```

Open the printed URL (typically `http://localhost:5173`) in your browser. The app ships with **5 default habits** pre-loaded on first run:

| Habit | Frequency | Color |
|-------|-----------|-------|
| 💧 Drink Water | Every day | Blue |
| 🏃 Exercise | Mon / Wed / Fri | Orange |
| 📖 Read 20 min | Every day | Purple |
| 🧘 Meditate | Every day | Green |
| 🛌 Sleep by 11 | Every day | Pink |

### Production Build

```bash
npm run build      # outputs a static bundle to dist/
npm run preview    # serve the production build locally
```

Because there is no backend, the contents of `dist/` can be hosted on **any static host** (GitHub Pages, Netlify, Vercel, an S3 bucket…) — or even opened from a local web server.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server with hot module replacement |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Project Structure

```
.
├── index.html          # HTML shell: DM Sans font, global dark-theme CSS, #root
├── vite.config.js      # Vite + @vitejs/plugin-react
├── package.json
├── SPEC.md             # The full original build specification
├── src/
│   ├── main.jsx        # React entry point (createRoot)
│   └── App.jsx         # The ENTIRE app — all components, helpers, state
└── dist/               # Production build output (generated)
```

The app is intentionally a **single file** (`src/App.jsx`, ~1,650 lines). It contains:

- **Theme constants** (`C`, `PALETTE`) and category/source lists
- **Helpers** — `fmt`, `parseDate`, `uid`, `isTargetDay`, `friendlyDate`, `getMonthDates`, money formatting, `sanitizeData`, `loadData`
- **Shared components** — `Ring`, `DateBar`, `ProgressBar`, `EditSheet`, `Field`, `StatTile`, `Heatmap`, `HabitRow`
- **Tab components** — `RingsTab`, `CalendarTab`, `HabitsTab`, `ExpensesTab`, `TodoTab`, `TasksTab`
- **Chrome** — `Header` (with export/import), `TabBar`, and the root `App` with all state + the editor sheets

---

## Data Model & Persistence

All state lives under a single, **versioned** `localStorage` key: **`dashboard_v1`**.

```js
{
  habits:      [{ id, name, freq, color }],
  completions: { "YYYY-MM-DD": { habitId: true } },
  expenses:    [{ id, amount, category, note, date }],
  incomes:     [{ id, amount, source,   note, date }],
  todos:       { "YYYY-MM-DD": [{ id, text, done, rolledFrom? }] },
  tasks:       [{ id, text, date, ts }]
}
```

**Habit `freq` values:**

| Value | Meaning |
|-------|---------|
| `"daily"` | Every day |
| `"weekdays"` | Mon–Fri |
| `"weekends"` | Sat & Sun |
| `number[]` | Custom day-of-week indices, `0` = Sunday … `6` = Saturday (e.g. `[1,3,5]` = Mon/Wed/Fri) |

**Expense categories:** 🍔 Food · 🚗 Transport · 🛍️ Shopping · 🏠 Housing · 💊 Health · 🎮 Entertainment · 📚 Education · 💡 Utilities · ✈️ Travel · 💰 Other

**Income sources:** 💼 Salary · 🏢 Business · 🎯 Freelance · 📈 Investment · 🎁 Gift · 💰 Other Income

On every load, raw data passes through `sanitizeData()`, which validates each collection and entry against the expected shape — malformed entries are dropped rather than crashing the app. If nothing valid is found, the default habits are seeded.

---

## Backup: Export / Import

Since `localStorage` is the **only** store, clearing browser data wipes everything. The header provides:

- **⬇ Export** — downloads `life-dashboard-backup-YYYY-MM-DD.json` containing the full data blob
- **⬆ Import** — select a previously exported JSON file; it is parsed, sanitized, and replaces the current data

> 💡 Export regularly if your data matters to you.

---

## How the Calculations Work

### Streaks 🔥
Walk backwards from today (up to 400 days). Skip days where the habit isn't scheduled. Each completed scheduled day increments the streak; the first **missed** scheduled day stops it. **Today is exempt** — an unfinished today doesn't break the streak, since the day isn't over yet.

### Monthly %
For a habit: take all dates in the month that are **≤ today** and scheduled for that habit, then `round(done / total × 100)`. The overall monthly % sums target-day slots across all habits.

### Day %
`completed scheduled habits / scheduled habits` for that date (0% if nothing is scheduled).

### Calendar color coding

| Completion | Color |
|------------|-------|
| 100% | 🟢 Green `#34d399` |
| 75%+ | 🔵 Blue `#38bdf8` |
| 40%+ | 🟠 Orange `#f97316` |
| >0% | 🩷 Pink `#f472b6` |
| 0% | ⚫ Grey `#21262d` |

### To-do auto-rollover
Runs **once on mount**: every incomplete to-do dated before today is moved into today's list with a `rolledFrom` marker (deduplicated by `id`); completed items stay on their original day.

---

## Architecture Notes

A few deliberate decisions worth knowing before editing:

1. **Form fields are inlined in the modal JSX**, never extracted into components defined inside another component — otherwise React remounts them on every parent render and inputs reset mid-typing.
2. **Local dates everywhere.** `fmt()` builds `YYYY-MM-DD` from local date parts (not `toISOString()`) to avoid UTC off-by-one-day shifts.
3. **Ring animation** uses `pct` as its `useEffect` dependency so it re-triggers whenever the value changes.
4. **Ternaries inside JSX style objects are parenthesized** — `cond ? a : b` written as `(cond) ? a : b`; `cond?.5:1` would parse as optional chaining.
5. **Versioned storage key** (`dashboard_v1`) so future data-shape changes can migrate cleanly.
6. **No CSS files** — global resets live in `index.html`; everything else is inline style objects sharing a small set of constants (`card`, `pill`, `inp`, …).

See [`SPEC.md`](./SPEC.md) for the complete original specification the app was built from.

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| UI | React 18 — functional components & hooks only (`useState`, `useEffect`, `useMemo`, `useRef`) |
| Build | Vite 5 + `@vitejs/plugin-react` |
| Styling | Inline styles only — no CSS frameworks, no UI libraries |
| Font | [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts |
| Persistence | `localStorage` (key `dashboard_v1`) |
| Backend | None — fully offline |
| Language | Plain JSX (no TypeScript) |

---

## Customization

- **Theme** — edit the `C` color object at the top of `src/App.jsx` (background, cards, accent colors).
- **Habit color palette** — edit `PALETTE` (8 swatches shown in the habit color picker).
- **Default habits** — edit `DEFAULT_HABITS` (only applied on first run / empty storage).
- **Expense categories & income sources** — edit `EXPENSE_CATS` and `INCOME_SRCS`.
- **Currency** — the `money()` helper currently formats as `₹` with `en-IN` locale; change it there.

---

## Known Limitations

- **Single device** — data lives in one browser's `localStorage`; there is no sync. Use export/import to move data between devices.
- **No authentication** — anyone with access to the browser profile can see the data.
- **Date bar covers 6 days** — older days are still editable via the 📅 Calendar tab; older tasks appear in the Tasks tab's archive list.
- **Streak lookback caps at 400 days.**
