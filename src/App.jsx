import { useEffect, useRef, useState } from 'react'
import { useAuth } from './contexts/AuthContext'
import AuthScreen from './screens/AuthScreen'
import { EditSheet, Field } from './components'
import { CalendarTab, ExpensesTab, HabitsTab, RingsTab, TasksTab, TodoTab } from './tabs'
import {
  C,
  DEFAULT_HABITS,
  DOW,
  EXPENSE_CATS,
  INCOME_SRCS,
  PALETTE,
  TABS,
  dayBtn,
  deleteBtn,
  iconBtn,
  inp,
} from './constants'
import { fmt, longDate, sanitizeData, uid } from './utils'
import { cloudService } from './services/cloudService'

const CACHE_KEY = 'dashboard_cache_v1'
const SYNC_QUEUE_KEY = 'dashboard_sync_queue_v1'
const MAX_IMPORT_BYTES = 2 * 1024 * 1024
const CLOUD_SYNC_YEARS_BACK = 10
const CLOUD_SYNC_YEARS_FORWARD = 1
const CLOUD_RETRY_COUNT = 2
const MAX_SYNC_QUEUE_ITEMS = 300

function loadCachedData() {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) return sanitizeData(JSON.parse(cached))
  } catch {
    // Fall through to defaults.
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

function loadSyncQueue() {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x) => x && typeof x === 'object' && typeof x.op === 'string' && x.payload && typeof x.payload === 'object')
  } catch {
    return []
  }
}

function Header({ data, onImport, user, onLogout, onUpdateProfile }) {
  const today = fmt(new Date())
  const fileRef = useRef(null)
  const profileRef = useRef(null)
  const [showProfile, setShowProfile] = useState(false)
  const [editingName, setEditingName] = useState('')
  const [profileMsg, setProfileMsg] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const fallbackName = String(user?.email || 'Profile')
    .split('@')[0]
    .trim() || 'Profile'
  const displayName = String(user?.user_metadata?.full_name || user?.user_metadata?.name || fallbackName).trim() || fallbackName
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'
  const emailVerified = Boolean(user?.email_confirmed_at)

  useEffect(() => {
    if (!showProfile) return
    setEditingName(displayName)
    setProfileMsg('')
  }, [showProfile, displayName])

  useEffect(() => {
    if (!showProfile) return

    const onPointerDown = (event) => {
      if (!profileRef.current?.contains(event.target)) {
        setShowProfile(false)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [showProfile])

  const saveProfile = async () => {
    const nextName = String(editingName || '').trim() || fallbackName
    if (nextName === displayName) {
      setProfileMsg('Display name is already up to date.')
      return
    }

    setSavingProfile(true)
    setProfileMsg('')
    const result = await onUpdateProfile({ full_name: nextName })
    setSavingProfile(false)

    if (!result?.success) {
      setProfileMsg(result?.error || 'Could not save your display name.')
      return
    }

    setEditingName(nextName)
    setProfileMsg('Display name saved.')
  }

  const exportData = () => {
    const payload = {
      __meta: {
        app: 'daily-dashboard',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        userId: user?.id || null,
      },
      data,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `daily-dashboard-backup-${today}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importFile = (e) => {
    const file = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (file.size > MAX_IMPORT_BYTES) {
      alert('Import failed: file is too large (max 2 MB).')
      return
    }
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
        <div style={{ fontSize: 24, fontWeight: 700, color: C.text }}>Daily Dashboard</div>
        <div style={{ fontSize: 13, color: C.muted }}>{longDate(today)}</div>
      </div>
      <div ref={profileRef} style={{ display: 'flex', gap: 6, alignItems: 'center', position: 'relative' }}>
        <button onClick={exportData} title="Export backup" aria-label="Export backup" style={{ ...iconBtn, fontSize: 15, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 9px' }}>
          ⬇
        </button>
        <button onClick={() => fileRef.current && fileRef.current.click()} title="Import backup" aria-label="Import backup" style={{ ...iconBtn, fontSize: 15, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 9px' }}>
          ⬆
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={importFile} style={{ display: 'none' }} />
        <button
          onClick={() => setShowProfile((v) => !v)}
          title="Open profile"
          aria-label="Open profile"
          style={{
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: `1px solid ${showProfile ? C.purple : C.border}`,
            background: showProfile ? `${C.purple}22` : C.card,
            color: C.text,
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 700,
            boxShadow: showProfile ? `0 0 12px ${C.purple}44` : 'none',
          }}
        >
          {initials}
        </button>
        {showProfile && (
          <div
            style={{
              position: 'absolute',
              top: 44,
              right: 0,
              width: 280,
              padding: 14,
              borderRadius: 18,
              border: `1px solid ${C.border}`,
              background: C.card,
              boxShadow: '0 14px 34px rgba(0,0,0,.35)',
              zIndex: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: `${C.purple}22`,
                  border: `1px solid ${C.purple}55`,
                  display: 'grid',
                  placeItems: 'center',
                  color: C.text,
                  fontWeight: 700,
                }}
              >
                {initials}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: C.text, fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayName}</div>
                <div style={{ color: C.muted, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email || 'No email'}</div>
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: C.label, marginBottom: 6 }}>Display name</div>
              <input
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    saveProfile()
                  }
                }}
                placeholder="What should we call you?"
                style={{ ...inp, marginBottom: 8 }}
              />
              <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.4 }}>
                This name is shown in your profile and can be different from your email.
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ fontSize: 12, color: C.label }}>Email status</div>
              <div style={{ fontSize: 12, color: emailVerified ? C.green : C.orange, fontWeight: 600 }}>{emailVerified ? 'Verified' : 'Pending verification'}</div>
            </div>

            {profileMsg && (
              <div style={{ marginBottom: 10, fontSize: 12, color: profileMsg.toLowerCase().includes('saved') ? C.green : C.orange }}>
                {profileMsg}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={saveProfile}
                disabled={savingProfile}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: `1px solid ${C.purple}`,
                  background: C.purple,
                  color: '#0a0e14',
                  cursor: savingProfile ? 'not-allowed' : 'pointer',
                  fontWeight: 700,
                  opacity: savingProfile ? 0.7 : 1,
                }}
              >
                {savingProfile ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={onLogout}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: `1px solid ${C.border}`,
                  background: C.bg,
                  color: C.text,
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Sign out
              </button>
            </div>
          </div>
        )}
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

function mapCloudToLocal(habitsRows, completionRows, expenseRows, incomeRows, todoRows, taskRows) {
  const habits = habitsRows.map((h) => ({ id: String(h.id), name: h.name, freq: h.freq, color: h.color }))

  const completions = {}
  completionRows.forEach((r) => {
    if (!r.completed) return
    const ds = String(r.completion_date)
    const hid = String(r.habit_id)
    if (!completions[ds]) completions[ds] = {}
    completions[ds][hid] = true
  })

  const expenses = expenseRows.map((e) => ({
    id: String(e.id),
    amount: Number(e.amount),
    category: e.category,
    note: e.note || '',
    date: String(e.expense_date),
  }))

  const incomes = incomeRows.map((e) => ({
    id: String(e.id),
    amount: Number(e.amount),
    source: e.source,
    note: e.note || '',
    date: String(e.income_date),
  }))

  const todos = {}
  todoRows.forEach((t) => {
    const ds = String(t.todo_date)
    if (!todos[ds]) todos[ds] = []
    todos[ds].push({
      id: String(t.id),
      text: t.text,
      done: !!t.done,
      ...(t.rolled_from ? { rolledFrom: String(t.rolled_from) } : {}),
    })
  })

  const tasks = taskRows.map((t) => ({
    id: String(t.id),
    text: t.text,
    date: String(t.task_date),
    ts: t.created_at ? new Date(t.created_at).getTime() : 0,
  }))

  return sanitizeData({ habits, completions, expenses, incomes, todos, tasks })
}

function DashboardApp({ user, onLogout, onUpdateProfile }) {
  const [data, setData] = useState(loadCachedData)
  const [syncWarning, setSyncWarning] = useState('')
  const [syncQueue, setSyncQueue] = useState(loadSyncQueue)
  const [tab, setTab] = useState(0)
  const [todayStr, setTodayStr] = useState(() => fmt(new Date()))
  const [sel, setSel] = useState(todayStr)
  const now = new Date()
  const [cal, setCalState] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [hm, setHmState] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [em, setEmState] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [editor, setEditor] = useState(null)
  const syncQueueRef = useRef(syncQueue)
  const flushingRef = useRef(false)
  const seedAttemptedRef = useRef({})

  const cloudRange = (() => {
    const current = new Date()
    const start = new Date(current.getFullYear() - CLOUD_SYNC_YEARS_BACK, 0, 1)
    const end = new Date(current.getFullYear() + CLOUD_SYNC_YEARS_FORWARD, 11, 31)
    return { start: fmt(start), end: fmt(end) }
  })()

  useEffect(() => {
    syncQueueRef.current = syncQueue
    try {
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(syncQueue))
    } catch (e) {
      console.error('Failed to persist sync queue:', e)
    }
  }, [syncQueue])

  const enqueueSyncTask = (task) => {
    setSyncQueue((prev) => {
      const base = task.dedupeKey ? prev.filter((x) => x.dedupeKey !== task.dedupeKey) : prev
      const next = [...base, task]
      return next.slice(-MAX_SYNC_QUEUE_ITEMS)
    })
  }

  const removeSyncTask = (taskId) => {
    setSyncQueue((prev) => prev.filter((x) => x.id !== taskId))
  }

  const bumpSyncTaskFailure = (taskId, errMsg) => {
    setSyncQueue((prev) => prev.map((x) => (x.id === taskId ? { ...x, failCount: (x.failCount || 0) + 1, lastError: errMsg || 'sync_failed' } : x)))
  }

  const reconcileCreatedId = (kind, tempId, serverId) => {
    if (!tempId || !serverId || tempId === serverId) return
    setData((prev) => {
      if (kind === 'habit') {
        const habits = prev.habits.map((h) => (h.id === tempId ? { ...h, id: serverId } : h))
        const completions = {}
        Object.keys(prev.completions).forEach((ds) => {
          const day = { ...prev.completions[ds] }
          if (day[tempId]) {
            day[serverId] = day[tempId]
            delete day[tempId]
          }
          completions[ds] = day
        })
        return { ...prev, habits, completions }
      }

      if (kind === 'expense') {
        return { ...prev, expenses: prev.expenses.map((x) => (x.id === tempId ? { ...x, id: serverId } : x)) }
      }

      if (kind === 'income') {
        return { ...prev, incomes: prev.incomes.map((x) => (x.id === tempId ? { ...x, id: serverId } : x)) }
      }

      if (kind === 'todo') {
        const todos = {}
        Object.keys(prev.todos).forEach((ds) => {
          todos[ds] = (prev.todos[ds] || []).map((t) => (t.id === tempId ? { ...t, id: serverId } : t))
        })
        return { ...prev, todos }
      }

      if (kind === 'task') {
        return { ...prev, tasks: prev.tasks.map((t) => (t.id === tempId ? { ...t, id: serverId } : t)) }
      }

      return prev
    })
  }

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const executeQueuedTask = async (task) => {
    const p = task.payload || {}
    switch (task.op) {
      case 'toggleCompletion':
        await cloudService.toggleCompletion(task.userId, p.habitId, p.ds, p.completed)
        return null
      case 'toggleTodo':
        await cloudService.toggleTodo(task.userId, p.id, p.done)
        return null
      case 'deleteTodo':
        await cloudService.deleteTodo(task.userId, p.id)
        return null
      case 'deleteTask':
        await cloudService.deleteTask(task.userId, p.id)
        return null
      case 'createHabit':
        if (p.isSeedDefault) {
          const existing = await cloudService.getHabits(task.userId)
          const match = existing.find((h) => String(h.name).trim().toLowerCase() === String(p.record?.name || '').trim().toLowerCase())
          if (match) return { id: match.id }
        }
        return cloudService.createHabit(task.userId, p.record)
      case 'updateHabit':
        await cloudService.updateHabit(task.userId, p.id, p.record)
        return null
      case 'deleteHabit':
        await cloudService.deleteHabit(task.userId, p.id)
        return null
      case 'createExpense':
        return cloudService.createExpense(task.userId, p.record)
      case 'updateExpense':
        await cloudService.updateExpense(task.userId, p.id, p.record)
        return null
      case 'deleteExpense':
        await cloudService.deleteExpense(task.userId, p.id)
        return null
      case 'createIncome':
        return cloudService.createIncome(task.userId, p.record)
      case 'updateIncome':
        await cloudService.updateIncome(task.userId, p.id, p.record)
        return null
      case 'deleteIncome':
        await cloudService.deleteIncome(task.userId, p.id)
        return null
      case 'createTodo':
        return cloudService.createTodo(task.userId, p.record)
      case 'updateTodo':
        await cloudService.updateTodo(task.userId, p.id, p.record)
        return null
      case 'createTask':
        return cloudService.createTask(task.userId, p.record)
      case 'updateTask':
        await cloudService.updateTask(task.userId, p.id, p.record)
        return null
      default:
        throw new Error(`Unknown queued operation: ${task.op}`)
    }
  }

  const flushSyncQueue = async () => {
    if (flushingRef.current || !user?.id) return
    if (typeof navigator !== 'undefined' && !navigator.onLine) return

    const currentQueue = syncQueueRef.current.filter((t) => t.userId === user.id)
    if (currentQueue.length === 0) return

    flushingRef.current = true
    try {
      for (const task of currentQueue) {
        try {
          const res = await executeQueuedTask(task)

          if (task.op === 'createHabit' && res?.id) reconcileCreatedId('habit', task.payload?.tempId, String(res.id))
          if (task.op === 'createExpense' && res?.id) reconcileCreatedId('expense', task.payload?.tempId, String(res.id))
          if (task.op === 'createIncome' && res?.id) reconcileCreatedId('income', task.payload?.tempId, String(res.id))
          if (task.op === 'createTodo' && res?.id) reconcileCreatedId('todo', task.payload?.tempId, String(res.id))
          if (task.op === 'createTask' && res?.id) reconcileCreatedId('task', task.payload?.tempId, String(res.id))

          removeSyncTask(task.id)
          setSyncWarning('')
        } catch (e) {
          bumpSyncTaskFailure(task.id, e?.message)
          setSyncWarning('Some changes are queued for sync. Keep the app open while online.')
          break
        }
      }
    } finally {
      flushingRef.current = false
    }
  }

  const runCloudWithRetry = async (label, fn, queueTask, retries = CLOUD_RETRY_COUNT) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (queueTask) enqueueSyncTask(queueTask)
      setSyncWarning('Offline: changes saved locally and queued for sync.')
      return { ok: false, queued: true }
    }

    let attempt = 0
    while (attempt <= retries) {
      try {
        const result = await fn()
        if (syncWarning) setSyncWarning('')
        return { ok: true, result }
      } catch (e) {
        if (attempt >= retries) {
          console.error(`${label} failed after retries:`, e)
          if (queueTask) enqueueSyncTask({ ...queueTask, lastError: e?.message || 'sync_failed' })
          setSyncWarning('Some changes are queued for sync. Keep the app open while online.')
          return { ok: false, queued: Boolean(queueTask) }
        }
        await sleep(300 * 2 ** attempt)
      }
      attempt += 1
    }

    return { ok: false, queued: false }
  }

  useEffect(() => {
    const loadCloudData = async () => {
      if (!user?.id) return
      try {
        const [habitsRows, completionRows, expenseRows, incomeRows, todoRows, taskRows] = await Promise.all([
          cloudService.getHabits(user.id),
          cloudService.getCompletions(user.id, cloudRange.start, cloudRange.end),
          cloudService.getExpenses(user.id, cloudRange.start, cloudRange.end),
          cloudService.getIncomes(user.id, cloudRange.start, cloudRange.end),
          cloudService.getTodos(user.id, cloudRange.start, cloudRange.end),
          cloudService.getTasks(user.id, cloudRange.start, cloudRange.end),
        ])

        const next = mapCloudToLocal(habitsRows, completionRows, expenseRows, incomeRows, todoRows, taskRows)
        if (next.habits.length === 0) {
          if (seedAttemptedRef.current[user.id]) {
            return
          }
          seedAttemptedRef.current[user.id] = true

          // Re-check cloud right before seed to avoid duplicate default insertion races.
          const latestHabits = await cloudService.getHabits(user.id)
          if (latestHabits.length > 0) {
            const refreshed = mapCloudToLocal(latestHabits, completionRows, expenseRows, incomeRows, todoRows, taskRows)
            setData(refreshed)
            return
          }

          const seeded = {
            ...next,
            habits: DEFAULT_HABITS.map((h) => ({ id: uid(), ...h })),
          }
          setData(seeded)
          seeded.habits.forEach((h) => {
            const tempId = h.id
            runCloudWithRetry(
              'Seed habit',
              () => cloudService.createHabit(user.id, h),
              {
                id: uid(),
                userId: user.id,
                op: 'createHabit',
                payload: { tempId, record: { name: h.name, freq: h.freq, color: h.color }, isSeedDefault: true },
                dedupeKey: `seedHabit:${user.id}:${String(h.name).trim().toLowerCase()}`,
                createdAt: Date.now(),
              },
            ).then((res) => {
              if (res?.ok && res.result?.id) {
                reconcileCreatedId('habit', tempId, String(res.result.id))
              }
            })
          })
          return
        }

        setData(next)
      } catch (e) {
        console.error('Failed to load cloud data:', e)
      }
    }

    loadCloudData()
  }, [user?.id])

  useEffect(() => {
    if (!user?.id) return

    const onOnline = () => {
      flushSyncQueue()
    }
    const onFocus = () => {
      flushSyncQueue()
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('focus', onFocus)
    const iv = setInterval(() => flushSyncQueue(), 15_000)

    flushSyncQueue()

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('focus', onFocus)
      clearInterval(iv)
    }
  }, [user?.id])

  useEffect(() => {
    if (!user?.id) return
    if (syncQueue.filter((t) => t.userId === user.id).length === 0) return
    flushSyncQueue()
  }, [syncQueue, user?.id])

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

  const prevTodayRef = useRef(todayStr)
  useEffect(() => {
    if (prevTodayRef.current !== todayStr) {
      const prev = prevTodayRef.current
      prevTodayRef.current = todayStr
      setSel((s) => (s === prev ? todayStr : s))
    }
  }, [todayStr])

  const lastSavedRef = useRef(null)
  useEffect(() => {
    const timeout = setTimeout(() => {
      try {
        const json = JSON.stringify(data)
        if (json === lastSavedRef.current) return
        localStorage.setItem(CACHE_KEY, json)
        lastSavedRef.current = json
      } catch (e) {
        console.error('Failed to cache data:', e)
      }
    }, 250)

    return () => clearTimeout(timeout)
  }, [data])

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

  const toggleCompletion = (habitId, ds) => {
    const completed = !Boolean(data.completions[ds]?.[habitId])
    setData((p) => {
      const day = { ...(p.completions[ds] || {}) }
      if (day[habitId]) delete day[habitId]
      else day[habitId] = true
      const completions = { ...p.completions }
      if (Object.keys(day).length === 0) delete completions[ds]
      else completions[ds] = day
      return { ...p, completions }
    })

    if (user?.id) {
      runCloudWithRetry(
        'Sync completion',
        () => cloudService.toggleCompletion(user.id, habitId, ds, completed),
        {
          id: uid(),
          userId: user.id,
          op: 'toggleCompletion',
          payload: { habitId, ds, completed },
          dedupeKey: `toggleCompletion:${habitId}:${ds}`,
          createdAt: Date.now(),
        },
      )
    }
  }

  const toggleTodo = (ds, id) => {
    const nextDone = !Boolean((data.todos[ds] || []).find((t) => t.id === id)?.done)
    setData((p) => ({
      ...p,
      todos: { ...p.todos, [ds]: (p.todos[ds] || []).map((t) => (t.id === id ? { ...t, done: !t.done } : t)) },
    }))

    if (user?.id) {
      runCloudWithRetry(
        'Sync todo toggle',
        () => cloudService.toggleTodo(user.id, id, nextDone),
        {
          id: uid(),
          userId: user.id,
          op: 'toggleTodo',
          payload: { id, done: nextDone },
          dedupeKey: `toggleTodo:${id}`,
          createdAt: Date.now(),
        },
      )
    }
  }

  const deleteTodo = (ds, id) => {
    setData((p) => ({ ...p, todos: { ...p.todos, [ds]: (p.todos[ds] || []).filter((t) => t.id !== id) } }))
    if (user?.id) {
      runCloudWithRetry(
        'Delete todo',
        () => cloudService.deleteTodo(user.id, id),
        {
          id: uid(),
          userId: user.id,
          op: 'deleteTodo',
          payload: { id },
          dedupeKey: `deleteTodo:${id}`,
          createdAt: Date.now(),
        },
      )
    }
  }

  const quickAddTodo = (ds, text) => {
    if (!text.trim()) return
    const newId = uid()
    setData((p) => ({ ...p, todos: { ...p.todos, [ds]: [...(p.todos[ds] || []), { id: newId, text: text.trim(), done: false }] } }))

    if (user?.id) {
      runCloudWithRetry(
        'Create todo',
        () => cloudService.createTodo(user.id, { text: text.trim(), done: false, todo_date: ds, rolled_from: null }),
        {
          id: uid(),
          userId: user.id,
          op: 'createTodo',
          payload: {
            tempId: newId,
            record: { text: text.trim(), done: false, todo_date: ds, rolled_from: null },
          },
          createdAt: Date.now(),
        },
      ).then((res) => {
        if (res?.ok && res.result?.id) {
          reconcileCreatedId('todo', newId, String(res.result.id))
        }
      })
    }
  }

  const deleteTask = (id) => {
    setData((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== id) }))
    if (user?.id) {
      runCloudWithRetry(
        'Delete task',
        () => cloudService.deleteTask(user.id, id),
        {
          id: uid(),
          userId: user.id,
          op: 'deleteTask',
          payload: { id },
          dedupeKey: `deleteTask:${id}`,
          createdAt: Date.now(),
        },
      )
    }
  }

  const importData = (parsed) => {
    const payload = parsed && typeof parsed === 'object' && parsed.data ? parsed.data : parsed
    const meta = parsed && typeof parsed === 'object' ? parsed.__meta : null

    if (meta?.app && meta.app !== 'daily-dashboard') {
      alert('Import failed: this backup file is from another app.')
      return
    }
    if (meta?.userId && user?.id && meta.userId !== user.id) {
      alert('Import blocked: backup belongs to a different account.')
      return
    }

    const clean = sanitizeData(payload)
    const counts = `${clean.habits.length} habits, ${clean.expenses.length + clean.incomes.length} finance entries, ${Object.values(clean.todos).flat().length} to-dos, ${clean.tasks.length} tasks`
    if (!window.confirm(`Replace ALL current data with this backup?\n(${counts})`)) return
    setSyncQueue((prev) => prev.filter((x) => x.userId !== user?.id))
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
        const rec = { id: id || uid(), name: draft.name.trim(), freq: draft.freq, color: draft.color || PALETTE[0] }
        const next = mode === 'add' ? { ...p, habits: [...p.habits, rec] } : { ...p, habits: p.habits.map((h) => (h.id === id ? rec : h)) }

        if (user?.id) {
          if (mode === 'add') {
            const tempId = rec.id
            runCloudWithRetry(
              'Create habit',
              () => cloudService.createHabit(user.id, rec),
              {
                id: uid(),
                userId: user.id,
                op: 'createHabit',
                payload: { tempId, record: { name: rec.name, freq: rec.freq, color: rec.color } },
                createdAt: Date.now(),
              },
            ).then((res) => {
              if (res?.ok && res.result?.id) {
                reconcileCreatedId('habit', tempId, String(res.result.id))
              }
            })
          } else {
            runCloudWithRetry(
              'Update habit',
              () => cloudService.updateHabit(user.id, id, rec),
              {
                id: uid(),
                userId: user.id,
                op: 'updateHabit',
                payload: { id, record: { name: rec.name, freq: rec.freq, color: rec.color } },
                dedupeKey: `updateHabit:${id}`,
                createdAt: Date.now(),
              },
            )
          }
        }

        return next
      }

      if (kind === 'expense') {
        if (!(Number(draft.amount) > 0)) return p
        const rec = { id: id || uid(), amount: Number(draft.amount), category: draft.category, note: (draft.note || '').trim(), date: draft.date }
        const next = mode === 'add' ? { ...p, expenses: [...p.expenses, rec] } : { ...p, expenses: p.expenses.map((x) => (x.id === id ? rec : x)) }

        if (user?.id) {
          if (mode === 'add') {
            const tempId = rec.id
            runCloudWithRetry(
              'Create expense',
              () => cloudService.createExpense(user.id, { amount: rec.amount, category: rec.category, note: rec.note, expense_date: rec.date }),
              {
                id: uid(),
                userId: user.id,
                op: 'createExpense',
                payload: { tempId, record: { amount: rec.amount, category: rec.category, note: rec.note, expense_date: rec.date } },
                createdAt: Date.now(),
              },
            ).then((res) => {
              if (res?.ok && res.result?.id) {
                reconcileCreatedId('expense', tempId, String(res.result.id))
              }
            })
          } else {
            runCloudWithRetry(
              'Update expense',
              () => cloudService.updateExpense(user.id, id, { amount: rec.amount, category: rec.category, note: rec.note, expense_date: rec.date }),
              {
                id: uid(),
                userId: user.id,
                op: 'updateExpense',
                payload: { id, record: { amount: rec.amount, category: rec.category, note: rec.note, expense_date: rec.date } },
                dedupeKey: `updateExpense:${id}`,
                createdAt: Date.now(),
              },
            )
          }
        }

        return next
      }

      if (kind === 'income') {
        if (!(Number(draft.amount) > 0)) return p
        const rec = { id: id || uid(), amount: Number(draft.amount), source: draft.source, note: (draft.note || '').trim(), date: draft.date }
        const next = mode === 'add' ? { ...p, incomes: [...p.incomes, rec] } : { ...p, incomes: p.incomes.map((x) => (x.id === id ? rec : x)) }

        if (user?.id) {
          if (mode === 'add') {
            const tempId = rec.id
            runCloudWithRetry(
              'Create income',
              () => cloudService.createIncome(user.id, { amount: rec.amount, source: rec.source, note: rec.note, income_date: rec.date }),
              {
                id: uid(),
                userId: user.id,
                op: 'createIncome',
                payload: { tempId, record: { amount: rec.amount, source: rec.source, note: rec.note, income_date: rec.date } },
                createdAt: Date.now(),
              },
            ).then((res) => {
              if (res?.ok && res.result?.id) {
                reconcileCreatedId('income', tempId, String(res.result.id))
              }
            })
          } else {
            runCloudWithRetry(
              'Update income',
              () => cloudService.updateIncome(user.id, id, { amount: rec.amount, source: rec.source, note: rec.note, income_date: rec.date }),
              {
                id: uid(),
                userId: user.id,
                op: 'updateIncome',
                payload: { id, record: { amount: rec.amount, source: rec.source, note: rec.note, income_date: rec.date } },
                dedupeKey: `updateIncome:${id}`,
                createdAt: Date.now(),
              },
            )
          }
        }

        return next
      }

      if (kind === 'todo') {
        if (!draft.text.trim()) return p
        const todos = { ...p.todos }
        if (id) {
          Object.keys(todos).forEach((d) => {
            const filtered = todos[d].filter((t) => t.id !== id)
            if (filtered.length !== todos[d].length) todos[d] = filtered
          })
        }

        const item = { id: id || uid(), text: draft.text.trim(), done: draft.done || false }
        if (draft.rolledFrom) item.rolledFrom = draft.rolledFrom
        todos[draft.date] = [...(todos[draft.date] || []), item]

        if (user?.id) {
          if (mode === 'add') {
            const tempId = item.id
            runCloudWithRetry(
              'Create todo',
              () => cloudService.createTodo(user.id, { text: item.text, done: item.done, todo_date: draft.date, rolled_from: item.rolledFrom || null }),
              {
                id: uid(),
                userId: user.id,
                op: 'createTodo',
                payload: { tempId, record: { text: item.text, done: item.done, todo_date: draft.date, rolled_from: item.rolledFrom || null } },
                createdAt: Date.now(),
              },
            ).then((res) => {
              if (res?.ok && res.result?.id) {
                reconcileCreatedId('todo', tempId, String(res.result.id))
              }
            })
          } else {
            runCloudWithRetry(
              'Update todo',
              () => cloudService.updateTodo(user.id, id, { text: item.text, done: item.done, todo_date: draft.date, rolled_from: item.rolledFrom || null }),
              {
                id: uid(),
                userId: user.id,
                op: 'updateTodo',
                payload: { id, record: { text: item.text, done: item.done, todo_date: draft.date, rolled_from: item.rolledFrom || null } },
                dedupeKey: `updateTodo:${id}`,
                createdAt: Date.now(),
              },
            )
          }
        }

        return { ...p, todos }
      }

      if (kind === 'task') {
        if (!draft.text.trim()) return p
        const next = mode === 'add'
          ? { ...p, tasks: [...p.tasks, { id: uid(), text: draft.text.trim(), date: draft.date, ts: Date.now() }] }
          : { ...p, tasks: p.tasks.map((t) => (t.id === id ? { ...t, text: draft.text.trim(), date: draft.date } : t)) }

        if (user?.id) {
          if (mode === 'add') {
            const newTask = next.tasks[next.tasks.length - 1]
            const tempId = newTask.id
            runCloudWithRetry(
              'Create task',
              () => cloudService.createTask(user.id, { text: newTask.text, task_date: newTask.date }),
              {
                id: uid(),
                userId: user.id,
                op: 'createTask',
                payload: { tempId, record: { text: newTask.text, task_date: newTask.date } },
                createdAt: Date.now(),
              },
            ).then((res) => {
              if (res?.ok && res.result?.id) {
                reconcileCreatedId('task', tempId, String(res.result.id))
              }
            })
          } else {
            runCloudWithRetry(
              'Update task',
              () => cloudService.updateTask(user.id, id, { text: draft.text.trim(), task_date: draft.date }),
              {
                id: uid(),
                userId: user.id,
                op: 'updateTask',
                payload: { id, record: { text: draft.text.trim(), task_date: draft.date } },
                dedupeKey: `updateTask:${id}`,
                createdAt: Date.now(),
              },
            )
          }
        }

        return next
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
        const completions = {}
        Object.keys(p.completions).forEach((ds) => {
          const day = { ...p.completions[ds] }
          delete day[id]
          if (Object.keys(day).length) completions[ds] = day
        })

        if (user?.id) {
          runCloudWithRetry(
            'Delete habit',
            () => cloudService.deleteHabit(user.id, id),
            {
              id: uid(),
              userId: user.id,
              op: 'deleteHabit',
              payload: { id },
              dedupeKey: `deleteHabit:${id}`,
              createdAt: Date.now(),
            },
          )
        }

        return { ...p, habits: p.habits.filter((h) => h.id !== id), completions }
      }

      if (kind === 'expense') {
        if (user?.id) {
          runCloudWithRetry(
            'Delete expense',
            () => cloudService.deleteExpense(user.id, id),
            {
              id: uid(),
              userId: user.id,
              op: 'deleteExpense',
              payload: { id },
              dedupeKey: `deleteExpense:${id}`,
              createdAt: Date.now(),
            },
          )
        }
        return { ...p, expenses: p.expenses.filter((x) => x.id !== id) }
      }

      if (kind === 'income') {
        if (user?.id) {
          runCloudWithRetry(
            'Delete income',
            () => cloudService.deleteIncome(user.id, id),
            {
              id: uid(),
              userId: user.id,
              op: 'deleteIncome',
              payload: { id },
              dedupeKey: `deleteIncome:${id}`,
              createdAt: Date.now(),
            },
          )
        }
        return { ...p, incomes: p.incomes.filter((x) => x.id !== id) }
      }

      if (kind === 'todo') {
        const todos = { ...p.todos }
        Object.keys(todos).forEach((d) => {
          todos[d] = todos[d].filter((t) => t.id !== id)
        })

        if (user?.id) {
          runCloudWithRetry(
            'Delete todo',
            () => cloudService.deleteTodo(user.id, id),
            {
              id: uid(),
              userId: user.id,
              op: 'deleteTodo',
              payload: { id },
              dedupeKey: `deleteTodo:${id}`,
              createdAt: Date.now(),
            },
          )
        }
        return { ...p, todos }
      }

      if (kind === 'task') {
        if (user?.id) {
          runCloudWithRetry(
            'Delete task',
            () => cloudService.deleteTask(user.id, id),
            {
              id: uid(),
              userId: user.id,
              op: 'deleteTask',
              payload: { id },
              dedupeKey: `deleteTask:${id}`,
              createdAt: Date.now(),
            },
          )
        }
        return { ...p, tasks: p.tasks.filter((t) => t.id !== id) }
      }

      return p
    })

    setEditor(null)
  }

  const api = { toggleCompletion, toggleTodo, deleteTodo, quickAddTodo, deleteTask, openEditor }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '18px 14px 48px', minHeight: '100vh' }}>
      <Header data={data} onImport={importData} user={user} onLogout={onLogout} onUpdateProfile={onUpdateProfile} />
      {syncWarning && (
        <div style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.orange}`, color: C.orange, background: `${C.orange}1A`, fontSize: 12 }}>
          {syncWarning}
        </div>
      )}
      {syncQueue.filter((x) => x.userId === user?.id).length > 0 && (
        <div style={{ marginBottom: 12, fontSize: 12, color: C.label }}>
          Pending sync: {syncQueue.filter((x) => x.userId === user?.id).length}
        </div>
      )}
      <TabBar tab={tab} setTab={setTab} />

      {tab === 0 && <RingsTab data={data} sel={sel} setSel={setSel} api={api} />}
      {tab === 1 && <CalendarTab data={data} sel={sel} setSel={setSel} calY={cal.y} calM={cal.m} setCal={setCal} />}
      {tab === 2 && <HabitsTab data={data} sel={sel} setSel={setSel} api={api} habitY={hm.y} habitM={hm.m} setHabitMonth={setHm} />}
      {tab === 3 && <ExpensesTab data={data} sel={sel} setSel={setSel} api={api} expY={em.y} expM={em.m} setExpMonth={setEm} />}
      {tab === 4 && <TodoTab data={data} sel={sel} setSel={setSel} api={api} />}
      {tab === 5 && <TasksTab data={data} sel={sel} setSel={setSel} api={api} />}

      {editor && (
        <EditSheet title={sheetTitle(editor)} onClose={() => setEditor(null)} onSave={saveEditor}>
          {editor.kind === 'habit' && (
            <>
              <Field label="Name">
                <input style={inp} value={editor.draft.name} onChange={(e) => upd('name', e.target.value)} placeholder="e.g. Morning Run" autoFocus />
              </Field>
              <Field label="Frequency">
                <select style={inp} value={typeof editor.draft.freq === 'string' ? editor.draft.freq : 'custom'} onChange={(e) => upd('freq', e.target.value === 'custom' ? [1, 2, 3, 4, 5] : e.target.value)}>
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
                      <button key={i} onClick={() => upd('freq', on ? editor.draft.freq.filter((x) => x !== i) : [...editor.draft.freq, i].sort((a, b) => a - b))} style={{ ...dayBtn, background: on ? C.purple : 'transparent', color: on ? '#0a0e14' : C.label, borderColor: on ? C.purple : C.border }}>
                        {d}
                      </button>
                    )
                  })}
                </div>
              )}
              <Field label="Color">
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {PALETTE.map((c) => (
                    <button key={c} onClick={() => upd('color', c)} style={{ width: 32, height: 32, borderRadius: '50%', background: c, border: editor.draft.color === c ? '3px solid #fff' : '3px solid transparent', cursor: 'pointer' }} />
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
                  <input type="color" value={editor.draft.color} onChange={(e) => upd('color', e.target.value)} aria-label="Pick custom habit color" style={{ width: 44, height: 32, border: `1px solid ${C.border}`, borderRadius: 6, background: C.bg, cursor: 'pointer' }} />
                  <div style={{ fontSize: 12, color: C.label }}>Custom: {String(editor.draft.color || '').toUpperCase()}</div>
                </div>
              </Field>
              {editor.mode === 'edit' && <button onClick={deleteEditor} style={deleteBtn}>🗑 Delete Habit</button>}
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
                    <option key={c.label} value={c.label}>{c.emoji} {c.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Note"><input style={inp} value={editor.draft.note} onChange={(e) => upd('note', e.target.value)} placeholder="Optional note" /></Field>
              <Field label="Date"><input type="date" style={inp} value={editor.draft.date} max={fmt(new Date())} onChange={(e) => upd('date', e.target.value)} /></Field>
              {editor.mode === 'edit' && <button onClick={deleteEditor} style={deleteBtn}>🗑 Delete Expense</button>}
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
                    <option key={c.label} value={c.label}>{c.emoji} {c.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Note"><input style={inp} value={editor.draft.note} onChange={(e) => upd('note', e.target.value)} placeholder="Optional note" /></Field>
              <Field label="Date"><input type="date" style={inp} value={editor.draft.date} max={fmt(new Date())} onChange={(e) => upd('date', e.target.value)} /></Field>
              {editor.mode === 'edit' && <button onClick={deleteEditor} style={deleteBtn}>🗑 Delete Income</button>}
            </>
          )}

          {editor.kind === 'todo' && (
            <>
              <Field label="To-Do"><input style={inp} value={editor.draft.text} onChange={(e) => upd('text', e.target.value)} placeholder="What needs doing?" autoFocus /></Field>
              <Field label="Date"><input type="date" style={inp} value={editor.draft.date} onChange={(e) => upd('date', e.target.value)} /></Field>
              {editor.mode === 'edit' && <button onClick={deleteEditor} style={deleteBtn}>🗑 Delete To-Do</button>}
            </>
          )}

          {editor.kind === 'task' && (
            <>
              <Field label="Task"><input style={inp} value={editor.draft.text} onChange={(e) => upd('text', e.target.value)} placeholder="What did you accomplish?" autoFocus /></Field>
              <Field label="Date"><input type="date" style={inp} value={editor.draft.date} max={fmt(new Date())} onChange={(e) => upd('date', e.target.value)} /></Field>
              {editor.mode === 'edit' && <button onClick={deleteEditor} style={deleteBtn}>🗑 Delete Task</button>}
            </>
          )}
        </EditSheet>
      )}
    </div>
  )
}

export default function App() {
  const { user, loading, signOut, updateProfile } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: C.bg }}>
        <div style={{ color: C.text }}>Loading...</div>
      </div>
    )
  }

  if (!user) {
    return <AuthScreen />
  }

  return <DashboardApp user={user} onLogout={signOut} onUpdateProfile={updateProfile} />
}

