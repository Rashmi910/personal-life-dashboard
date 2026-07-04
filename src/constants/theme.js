export const C = {
  bg: '#0d1320',
  card: '#141c2b',
  border: '#253247',
  text: '#e6edf3',
  muted: '#8190a3',
  label: '#9aabc1',
  green: '#5bd6aa',
  blue: '#63c5f2',
  purple: '#b39dfc',
  orange: '#ff9a5a',
  pink: '#f692c0',
  yellow: '#ffd46a',
  red: '#ff8b8b',
}

export const PALETTE = ['#5bd6aa', '#63c5f2', '#b39dfc', '#ff9a5a', '#f692c0', '#ffd46a', '#7fb4ff', '#ff8b8b']

export const card = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: 16, marginBottom: 14 }
export const pill = { fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20, border: `1px solid ${C.border}`, whiteSpace: 'nowrap' }
export const iconBtn = { background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 16, opacity: 0.7, padding: 4, color: C.muted, lineHeight: 1 }
export const editBadge = { fontSize: 11, color: C.orange, background: C.orange + '22', padding: '3px 8px', borderRadius: 20, marginLeft: 8, fontWeight: 600 }
export const navBtn = { background: C.bg, border: `1px solid ${C.border}`, color: C.text, width: 34, height: 34, borderRadius: 8, fontSize: 18, cursor: 'pointer' }
export const inp = { width: '100%', background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: '11px 12px', color: C.text, fontSize: 15, outline: 'none' }
export const dayBtn = { width: 40, height: 36, borderRadius: 8, border: '1px solid', fontSize: 12, fontWeight: 600, cursor: 'pointer' }
export const deleteBtn = {
  width: '100%',
  background: C.red + '22',
  color: C.red,
  border: `1px solid ${C.red}55`,
  borderRadius: 8,
  padding: '11px',
  fontWeight: 600,
  fontSize: 14,
  cursor: 'pointer',
  marginTop: 8,
}
export const miniTile = { borderRadius: 14, padding: '12px 6px', textAlign: 'center', border: `1px solid ${C.border}` }
export const tileLbl = { fontSize: 10, color: C.muted, letterSpacing: 0.5, fontWeight: 600 }
export const tileVal = { fontSize: 20, fontWeight: 700, marginTop: 4 }
export const entryRow = { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: `1px solid ${C.border}` }
export const tag = { fontSize: 10, fontWeight: 700, padding: '3px 7px', borderRadius: 6, letterSpacing: 0.5 }
export const addBtn = (color) => ({
  background: color + '22',
  color,
  border: `1px solid ${color}55`,
  borderRadius: 8,
  padding: '7px 12px',
  fontWeight: 600,
  fontSize: 13,
  cursor: 'pointer',
})

