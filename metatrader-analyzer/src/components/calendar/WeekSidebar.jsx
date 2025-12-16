import { fmtCurrency } from './utils'

export default function WeekSidebar({ weekSummaries = [], onSelectWeek }) {
  const maxAbsPnl = weekSummaries.reduce((max, w) => Math.max(max, Math.abs(w.pnl)), 0) || 1

  return (
    <div style={{ width: 220, height: '80vh', display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
      {weekSummaries.map((w, idx) => {
        const pct = Math.min(Math.abs(w.pnl) / maxAbsPnl, 1) * 100
        return (
        <div
          key={idx}
          onClick={() => onSelectWeek && onSelectWeek(w, idx)}
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 8, 
            border: '1px solid var(--border)', 
            borderRadius: 12, 
            padding: '12px', 
            background: 'var(--panel)', 
            boxShadow: '0 1px 2px rgba(0,0,0,0.06)', 
            cursor: 'pointer',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Background Bar */}
          <div style={{ 
            position: 'absolute', 
            bottom: 0, 
            left: 0, 
            height: 4, 
            width: `${pct}%`, 
            background: w.pnl >= 0 ? 'var(--positive)' : 'var(--negative)',
            opacity: 0.8
          }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>Semana {idx + 1}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>{w.days} días</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: w.pnl >= 0 ? 'var(--positive)' : 'var(--negative)', lineHeight: 1 }}>
                {w.pnl >= 0 ? '+' : ''}{fmtCurrency(w.pnl)}
              </span>
              <span style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4, fontWeight: 600 }}>
                {w.trades} trades
              </span>
            </div>
          </div>
        </div>
      )})}
    </div>
  )
}