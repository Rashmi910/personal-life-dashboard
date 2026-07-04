import { useEffect, useState } from 'react'
import { C, iconBtn } from '../constants'

export default function EditSheet({ title, onClose, onSave, children }) {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(r)
  }, [])

  const close = () => {
    setShown(false)
    setTimeout(onClose, 200)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div
      onClick={close}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        zIndex: 100,
        opacity: shown ? 1 : 0,
        transition: 'opacity 0.2s',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.card,
          borderRadius: '20px 20px 0 0',
          border: `1px solid ${C.border}`,
          width: '100%',
          maxWidth: 480,
          maxHeight: '82vh',
          overflowY: 'auto',
          padding: 20,
          transform: shown ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform 0.25s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 18, color: C.text }}>{title}</div>
          <button onClick={close} aria-label="Close" style={{ ...iconBtn, fontSize: 24, opacity: 1 }}>
            ×
          </button>
        </div>
        {children}
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <button
            onClick={close}
            style={{ flex: 1, background: 'transparent', border: `1px solid ${C.border}`, color: C.label, borderRadius: 8, padding: '12px', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            style={{ flex: 1, background: C.purple, border: 'none', color: '#0a0e14', borderRadius: 8, padding: '12px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}


