import { useEffect, useState } from 'react'
import { C } from '../constants'

export default function Ring({ pct, size = 120, stroke = 14, color = C.purple, bg = C.border, label }) {
  const [anim, setAnim] = useState(0)

  useEffect(() => {
    const start = performance.now()
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 900)
      const eased = 1 - Math.pow(1 - t, 3)
      setAnim(pct * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [pct])

  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const off = circ * (1 - anim / 100)

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={bg} strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circ}
            strokeDashoffset={off}
            strokeLinecap="round"
            style={{ filter: anim > 0.5 ? `drop-shadow(0 0 8px ${color}88)` : 'none' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.max(11, size * 0.22),
            fontWeight: 700,
            color: C.text,
          }}
        >
          {Math.round(anim)}%
        </div>
      </div>
      {label && <div style={{ fontSize: 12, color: C.label }}>{label}</div>}
    </div>
  )
}

