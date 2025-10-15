import React, { useMemo } from 'react'
import Card from './ui/Card'
import { getAlertThresholds } from '../shared/config/alerts'

function median(arr) {
  const a = arr.filter(v => Number.isFinite(v)).sort((x, y) => x - y)
  const n = a.length
  if (!n) return 0
  const m = Math.floor(n / 2)
  return n % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

function assessProfitFactor(pf, TH) {
  if (!Number.isFinite(pf)) return 'ok'
  if (pf < TH.profitFactor.critical) return 'critical'
  if (pf < TH.profitFactor.warning) return 'warning'
  return 'ok'
}

function assessWinRate(wr, TH) {
  const pct = (wr || 0) * 100
  if (pct < TH.winRatePct.critical) return 'critical'
  if (pct < TH.winRatePct.warning) return 'warning'
  return 'ok'
}

function assessDrawdown(maxDdAbs, trades, TH) {
  const base = median(trades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1
  const dd = Math.abs(Number(maxDdAbs || 0))
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.critical) return 'critical'
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.warning) return 'warning'
  return 'ok'
}

function tagClass(level) {
  if (level === 'critical') return 'tag tag-critical'
  if (level === 'warning') return 'tag tag-warning'
  return 'tag tag-ok'
}

export default function StrategyGatingDetails({ strategy, stats, trades = [], onClose }) {
  const TH = useMemo(() => getAlertThresholds(), [])
  const wrLevel = assessWinRate(stats.winRate, TH)
  const pfLevel = assessProfitFactor(stats.profitFactor, TH)
  const ddLevel = assessDrawdown(stats.maxDdAbs, trades, TH)
  const medAbs = useMemo(() => median(trades.map(t => Math.abs(Number(t.netProfit || 0)))) || 1, [trades])
  const ddMultiple = stats.maxDdAbs > 0 ? (stats.maxDdAbs / medAbs) : 0
  const recent = useMemo(() => trades.slice().sort((a,b)=>{
    const ta = (a.closeTime || a.openTime || 0).getTime?.() || 0
    const tb = (b.closeTime || b.openTime || 0).getTime?.() || 0
    return tb - ta
  }).slice(0, 12), [trades])

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Detalles de gating · {strategy}</h2>
          <button className="btn-secondary" onClick={onClose}>Cerrar</button>
        </div>
        <div className="modal-body">
          <div className="cards" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Card title="Umbrales y severidad">
              <div className="kpi-grid">
                <div className="kpi-item">
                  <div className="metric-label">Win Rate</div>
                  <div className="metric-value"><span>{(stats.winRate * 100).toFixed(1)}%</span> <span className={tagClass(wrLevel)}>{wrLevel}</span></div>
                  <div className="hint">warning &lt; {TH.winRatePct.warning}% · critical &lt; {TH.winRatePct.critical}%</div>
                </div>
                <div className="kpi-item">
                  <div className="metric-label">Profit Factor</div>
                  <div className="metric-value"><span>{Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'}</span> <span className={tagClass(pfLevel)}>{pfLevel}</span></div>
                  <div className="hint">warning &lt; {TH.profitFactor.warning} · critical &lt; {TH.profitFactor.critical}</div>
                </div>
                <div className="kpi-item">
                  <div className="metric-label">Max Drawdown</div>
                  <div className="metric-value"><span>{(stats.maxDdAbs || 0).toFixed(2)}</span> <span className={tagClass(ddLevel)}>{ddLevel}</span></div>
                  <div className="hint">warning ≥ {TH.drawdownMultipleOfMedianProfitAbs.warning}× mediana ({medAbs.toFixed(2)}) · critical ≥ {TH.drawdownMultipleOfMedianProfitAbs.critical}×</div>
                </div>
                <div className="kpi-item">
                  <div className="metric-label">Expectancy</div>
                  <div className="metric-value"><span className={(stats.expectancy>=0)?'pos':'neg'}>{stats.expectancy.toFixed(2)}</span></div>
                </div>
                <div className="kpi-item">
                  <div className="metric-label">Recovery Factor</div>
                  <div className="metric-value"><span>{Number.isFinite(stats.recoveryFactor) ? stats.recoveryFactor.toFixed(2) : '∞'}</span></div>
                </div>
                <div className="kpi-item">
                  <div className="metric-label">Ulcer Index</div>
                  <div className="metric-value"><span>{(stats.ulcerIndexPct || 0).toFixed(2)}%</span></div>
                </div>
              </div>
            </Card>
            <Card title="Trades recientes">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Símbolo</th>
                      <th>PNL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((t, idx) => (
                      <tr key={`${t.ticket || idx}`}>
                        <td>{(t.closeTime || t.openTime)?.toLocaleString?.() || ''}</td>
                        <td>{t.symbol || ''}</td>
                        <td className={(t.netProfit || 0) >= 0 ? 'pos' : 'neg'}>{Number(t.netProfit || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="hint">DD múltiplo vs mediana: {ddMultiple.toFixed(2)}×</div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}