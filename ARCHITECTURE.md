# Architecture & API Documentation

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    User's Browser                        │
│  ┌──────────────────────────────────────────────────┐  │
│  │              React Application                   │  │
│  │  ┌────────────────────────────────────────────┐  │  │
│  │  │  AuthContext.Provider (App wrapper)        │  │  │
│  │  │  ├─ User State                             │  │  │
│  │  │  ├─ Auth Functions (signup, signin, out)   │  │  │
│  │  │  └─ Session Management                     │  │  │
│  │  └────────────────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────────────────┐  │  │
│  │  │  AuthScreen (Login/Signup UI)              │  │  │
│  │  │  OR                                         │  │  │
│  │  │  DashboardApp (Main App)                   │  │  │
│  │  │  ├─ RingsTab, CalendarTab, etc.            │  │  │
│  │  │  ├─ EditSheet (Modals)                     │  │  │
│  │  │  └─ Header (User info, Logout)             │  │  │
│  │  └────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────┘  │
│                      ↓                                  │
│  ┌──────────────────────────────────────────────────┐  │
│  │           Local State Management                │  │
│  │  ├─ data (habits, completions, expenses, etc)  │  │
│  │  ├─ tab, sel, cal, editor states               │  │
│  │  └─ setData, toggleCompletion, etc. handlers   │  │
│  └──────────────────────────────────────────────────┘  │
│                      ↓                                  │
│  ┌──────────────────────────────────────────────────┐  │
│  │           Data Persistence Layer                │  │
│  │  ┌──────────────┐                               │  │
│  │  │ localStorage │ (cache_v1)                    │  │
│  │  └──────────────┘                               │  │
│  │  ↑                                               │  │
│  │  sync                                            │  │
│  │  ↓                                               │  │
│  │  ┌──────────────┐                               │  │
│  │  │ cloudService │ (CRUD abstraction)            │  │
│  │  └──────────────┘                               │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
         HTTPS ↓
┌─────────────────────────────────────────────────────────┐
│            Supabase Cloud (PostgreSQL)                  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Authentication Service                         │  │
│  │  ├─ signUp(email, password)                    │  │
│  │  ├─ signIn(email, password)                    │  │
│  │  ├─ signOut()                                  │  │
│  │  └─ Session Management                        │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Database (with Row-Level Security)            │  │
│  │  ├─ habits                                     │  │
│  │  ├─ completions                                │  │
│  │  ├─ expenses                                   │  │
│  │  ├─ incomes                                    │  │
│  │  ├─ todos                                      │  │
│  │  └─ tasks                                      │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagram

### Add New Habit Flow

```
User Action (Click "+ Habit")
    ↓
EditSheet Modal Opens
    ↓
User Enters Form (name, freq, color)
    ↓
User Clicks Save
    ↓
saveEditor() Function:
    ├→ Create habit object { id: uid(), name, freq, color }
    ├→ Update React state: setData(...)
    │  └→ Triggers re-render
    ├→ Cache to localStorage
    │  └→ Save to CACHE_KEY
    └→ Sync to cloud (async):
       └→ cloudService.createHabit(userId, habitData)
          └→ POST to Supabase
             └→ Returns: { id, user_id, name, freq, color, created_at }
    ↓
Close EditSheet
    ↓
Habit appears in HabitsTab list
    ↓
Synced to Supabase (background)
    ↓
Available on all user's devices
```

### Toggle Habit Completion Flow

```
User Clicks Checkbox
    ↓
toggleCompletion(habitId, date)
    ├→ Update React state
    │  └→ Add/remove from completions[date][habitId]
    ├→ Cache to localStorage
    └→ Sync to cloud (async):
       └→ cloudService.toggleCompletion(userId, habitId, date, true/false)
          └→ DELETE or INSERT into completions table
    ↓
Progress rings re-calculate (useMemo)
    ↓
UI updates with new completion %
    ↓
Change synced to cloud
```

---

## API Interfaces

### AuthContext Hook

```javascript
import { useAuth } from './contexts/AuthContext'

const { 
  user,           // { id, email, aud, role, ... } or null
  loading,        // boolean
  error,          // string or null
  signUp,         // async (email, password) => { success, error? }
  signIn,         // async (email, password) => { success, error? }
  signOut         // async () => { success, error? }
} = useAuth()

// Usage
const result = await signUp('user@example.com', 'password')
if (result.success) {
  // User created and logged in
} else {
  console.error(result.error)
}
```

### CloudService API

#### Habits
```javascript
import { cloudService } from './services/cloudService'

// Get all habits for user
const habits = await cloudService.getHabits(userId)

// Create new habit
const habit = await cloudService.createHabit(userId, {
  name: '🏃 Exercise',
  freq: [1, 3, 5],  // or 'daily', 'weekdays', 'weekends'
  color: '#f97316'
})

// Update habit
const updated = await cloudService.updateHabit(userId, habitId, {
  name: '🏃 Morning Run',
  freq: [1, 3, 5],
  color: '#ff5733'
})

// Delete habit (also deletes all completions)
await cloudService.deleteHabit(userId, habitId)
```

#### Completions
```javascript
// Get completions for date range
const completions = await cloudService.getCompletions(
  userId, 
  '2026-07-01',  // startDate
  '2026-07-31'   // endDate
)

// Toggle completion (insert or delete)
await cloudService.toggleCompletion(
  userId,
  habitId,       // which habit
  '2026-07-31',  // which date
  true           // completed status
)
```

#### Expenses
```javascript
// Get all expenses for month
const expenses = await cloudService.getExpenses(userId, '2026-07-01', '2026-07-31')

// Create expense
const expense = await cloudService.createExpense(userId, {
  amount: 500,
  category: 'Food',
  note: 'Grocery shopping',
  expense_date: '2026-07-31'
})

// Update expense
const updated = await cloudService.updateExpense(userId, expenseId, {
  amount: 600,
  category: 'Food',
  note: 'Updated: was 500',
  expense_date: '2026-07-31'
})

// Delete expense
await cloudService.deleteExpense(userId, expenseId)
```

#### Incomes
```javascript
// Similar to expenses
const incomes = await cloudService.getIncomes(userId, startDate, endDate)
const income = await cloudService.createIncome(userId, {
  amount: 50000,
  source: 'Salary',
  note: 'Monthly salary',
  income_date: '2026-07-31'
})
await cloudService.updateIncome(userId, incomeId, { ... })
await cloudService.deleteIncome(userId, incomeId)
```

#### Todos
```javascript
// Get todos for date range
const todos = await cloudService.getTodos(userId, startDate, endDate)

// Create todo
const todo = await cloudService.createTodo(userId, {
  text: 'Buy groceries',
  done: false,
  todo_date: '2026-07-31',
  rolled_from: null  // null if new, or date if rolled over
})

// Toggle completion status
await cloudService.toggleTodo(userId, todoId, true)  // mark done

// Update todo (change text, date, etc)
const updated = await cloudService.updateTodo(userId, todoId, {
  text: 'Buy groceries and cook dinner',
  done: false,
  todo_date: '2026-07-31',
  rolled_from: null
})

// Delete todo
await cloudService.deleteTodo(userId, todoId)
```

#### Tasks
```javascript
// Get tasks for date range
const tasks = await cloudService.getTasks(userId, startDate, endDate)

// Create task (achievement log)
const task = await cloudService.createTask(userId, {
  text: 'Completed morning workout',
  task_date: '2026-07-31'
})

// Update task
const updated = await cloudService.updateTask(userId, taskId, {
  text: 'Completed 1-hour morning workout',
  task_date: '2026-07-31'
})

// Delete task
await cloudService.deleteTask(userId, taskId)
```

---

## Database Schema Details

### Habits Table
```sql
Column          Type        Constraints
────────────────────────────────────────
id              UUID        PRIMARY KEY
user_id         UUID        FOREIGN KEY (auth.users)
name            TEXT        NOT NULL
freq            TEXT        NOT NULL
color           TEXT        NOT NULL
created_at      TIMESTAMP   DEFAULT now()
```

**Freq Format:**
- String: `'daily'`, `'weekdays'`, `'weekends'`
- Array (as JSON): `[1, 3, 5]` (day indices 0-6)

### Completions Table
```sql
Column              Type        Constraints
────────────────────────────────────────────
id                  UUID        PRIMARY KEY
user_id             UUID        FOREIGN KEY
habit_id            UUID        FOREIGN KEY (habits)
completion_date     DATE        NOT NULL
completed           BOOLEAN     DEFAULT false
created_at          TIMESTAMP   DEFAULT now()

UNIQUE(user_id, habit_id, completion_date)
```

### Expenses Table
```sql
Column          Type        Constraints
──────────────────────────���─────────────
id              UUID        PRIMARY KEY
user_id         UUID        FOREIGN KEY
amount          NUMERIC     NOT NULL (> 0)
category        TEXT        NOT NULL
note            TEXT        (nullable)
expense_date    DATE        NOT NULL
created_at      TIMESTAMP   DEFAULT now()
```

### Incomes Table
```sql
Column          Type        Constraints
────────────────────────────────────────
id              UUID        PRIMARY KEY
user_id         UUID        FOREIGN KEY
amount          NUMERIC     NOT NULL (> 0)
source          TEXT        NOT NULL
note            TEXT        (nullable)
income_date     DATE        NOT NULL
created_at      TIMESTAMP   DEFAULT now()
```

### Todos Table
```sql
Column          Type        Constraints
────────────────────────────────────────
id              UUID        PRIMARY KEY
user_id         UUID        FOREIGN KEY
text            TEXT        NOT NULL
done            BOOLEAN     DEFAULT false
todo_date       DATE        NOT NULL
rolled_from     DATE        (nullable)
created_at      TIMESTAMP   DEFAULT now()
```

**rolled_from**: If todo rolled over from previous day, contains original date

### Tasks Table
```sql
Column          Type        Constraints
────────────────────────────────────────
id              UUID        PRIMARY KEY
user_id         UUID        FOREIGN KEY
text            TEXT        NOT NULL
task_date       DATE        NOT NULL
created_at      TIMESTAMP   DEFAULT now()
```

---

## Error Handling

### Auth Errors
```javascript
const result = await signUp('test@example.com', 'password')
if (!result.success) {
  // result.error contains message:
  // "User already registered"
  // "Password should be at least 6 characters"
  // "Unable to validate email address: invalid format"
  // etc.
}
```

### Cloud Service Errors
```javascript
try {
  await cloudService.createHabit(userId, { name, freq, color })
} catch (error) {
  // Network error, auth error, or database constraint violation
  console.error('Failed to create habit:', error.message)
}
```

### Best Practices
- Always await cloud operations
- Wrap in try/catch for error handling
- Show user-friendly error messages
- Log errors to console for debugging
- Implement retry logic for network failures

---

## Performance Considerations

### Caching Strategy
- **Write**: Update state → cache to localStorage → sync to cloud
- **Read**: Load from cache first, verify with cloud
- **Benefit**: Instant UI updates, works offline

### Query Optimization
- All queries have indexes on user_id and date fields
- RLS policies filter by user_id automatically
- Date ranges limit result set size

### Batch Operations
- Consider implementing batch inserts for multiple habits
- Group updates when possible
- Implement debouncing for frequent changes (e.g., checkboxes)

---

## Security Model

### Authentication
- Email/password via Supabase Auth
- Passwords never exposed to client
- Session tokens managed by Supabase
- Automatic refresh on expiry

### Authorization (Row-Level Security)
- All tables have RLS enabled
- Policies check `auth.uid() = user_id`
- User can only access their own data
- Enforced at database level (not just app)

### Data Protection
- HTTPS required for all connections
- Passwords encrypted (bcrypt)
- Data encrypted at rest
- API keys stored in `.env` (not committed)

---

## Offline-First Design

### How It Works
```
Online State:
  User action → State → localStorage + Supabase

Offline State:
  User action → State → localStorage (Supabase unavailable)
                  ↓
                  (queued)

Back Online:
  Queued changes → Sync to Supabase
  State reconciliation happens automatically
```

### Implementation Details
- localStorage serves as source of truth when offline
- Cloud is source of truth when online
- On reconnect, app syncs all local changes
- No data loss even if offline for days

---

**Architecture Version**: 1.0
**Last Updated**: July 31, 2026


