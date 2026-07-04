# Daily Dashboard

Daily Dashboard is a React + Vite personal tracker with:

- Habit tracking (rings, streaks, monthly consistency)
- Calendar progress view
- Expenses + income tracking
- Daily to-dos (with rollover)
- Task/achievement log

This project now uses Supabase for authentication and cloud sync.

## Current Stack

- React 18
- Vite 5
- Supabase Auth + Postgres
- Local cache in `localStorage`

## Project Entry Points

- App: `src/App.jsx`
- Bootstrap: `src/main.jsx`
- Supabase client: `src/lib/supabase.js`
- Cloud data layer: `src/services/cloudService.js`

## Environment

This workspace uses an existing `.env` file (project root) for runtime variables:

```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Database Setup

Run `SUPABASE_SETUP.sql` in Supabase SQL Editor.

## Main Docs

- Setup: `CLOUD_SETUP_GUIDE.md`
- Deployment: `DEPLOYMENT_CHECKLIST.md`
- Technical reference: `ARCHITECTURE.md`

## Notes

- `src/App.jsx` is the canonical app implementation.
- Existing backup export/import in UI still works.
