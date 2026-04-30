import { fmtCurrency } from './utils'

export default function WeekSidebar({ weekSummaries = [], onSelectWeek }) {
  const maxAbsPnl = weekSummaries.reduce((max, w) => Math.max(max, Math.abs(w.pnl)), 0) || 1

  return (
    <aside
      className="week-sidebar"
      style={{ gridTemplateRows: `44px repeat(${Math.max(weekSummaries.length, 1)}, minmax(0, 1fr))` }}
    >
      <div className="week-sidebar-spacer" />
      {weekSummaries.map((w, idx) => {
        const pct = Math.min(Math.abs(w.pnl) / maxAbsPnl, 1) * 100
        return (
          <button
            key={idx}
            type="button"
            className="week-card"
            onClick={() => onSelectWeek && onSelectWeek(w, idx)}
          >
            <div
              className={`week-card-progress ${w.pnl >= 0 ? 'positive' : 'negative'}`}
              style={{ width: `${pct}%` }}
            />
            <div className="week-card-top">
              <div className="week-card-title">Semana {idx + 1}</div>
              <div className="week-card-days">{w.days} dias</div>
            </div>
            <div className="week-card-bottom">
              <span className={`week-card-pnl ${w.pnl >= 0 ? 'positive' : 'negative'}`}>
                {w.pnl >= 0 ? '+' : ''}
                {fmtCurrency(w.pnl)}
              </span>
              <span className="week-card-trades">{w.trades} trades</span>
            </div>
          </button>
        )
      })}
      {weekSummaries.length === 0 && <div className="week-card week-card-empty">Sin datos semanales</div>}
    </aside>
  )
}
