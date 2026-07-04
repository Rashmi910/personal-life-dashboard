import { C, MONTHF, addBtn, card, editBadge, entryRow, miniTile, navBtn, tag, tileLbl, tileVal } from '../constants'
import { DateBar, ProgressBar } from '../components'
import { catEmoji, srcEmoji } from '../constants'
import { fmt, friendlyDate, money, signed } from '../utils'

export default function ExpensesTab({ data, sel, setSel, api, expY, expM, setExpMonth }) {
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
            <button onClick={() => api.openEditor('income', 'edit', e)} aria-label="Edit income entry" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 16, opacity: 0.7, padding: 4, color: C.muted, lineHeight: 1 }}>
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
            <button onClick={() => api.openEditor('expense', 'edit', e)} aria-label="Edit expense entry" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 16, opacity: 0.7, padding: 4, color: C.muted, lineHeight: 1 }}>
              ✏️
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

