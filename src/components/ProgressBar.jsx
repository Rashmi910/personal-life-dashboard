import { C } from '../constants'

export default function ProgressBar({ pct, color, over }) {
  const fill = over ? C.red : color
  return (
    <div style={{ height: 10, background: C.bg, borderRadius: 20, overflow: 'hidden', border: `1px solid ${C.border}` }}>
      <div
        style={{
          height: '100%',
          width: Math.min(100, Math.max(0, pct)) + '%',
          background: fill,
          borderRadius: 20,
          boxShadow: pct > 0 ? `0 0 8px ${fill}88` : 'none',
          transition: 'width 0.4s ease',
        }}
      />
    </div>
  )
}

