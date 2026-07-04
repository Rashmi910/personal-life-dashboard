import { C } from '../constants'

export default function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 12, color: C.label, marginBottom: 6, fontWeight: 600 }}>{label}</div>
      {children}
    </div>
  )
}

