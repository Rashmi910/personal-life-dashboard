import { C, card } from '../constants'

export default function StatTile({ label, value, color }) {
  return (
    <div style={{ ...card, marginBottom: 0, padding: 14 }}>
      <div style={{ fontSize: 11, color: C.muted, letterSpacing: 0.5, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color, marginTop: 6 }}>{value}</div>
    </div>
  )
}

