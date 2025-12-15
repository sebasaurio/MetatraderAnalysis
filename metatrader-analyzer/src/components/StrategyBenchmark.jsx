import { useMemo, useState } from 'react'
import { computeStats, computeScore } from '../features/strategy/selectors'
import { usePrefsStore } from '../store/usePrefsStore'
import { getAlertThresholds } from '../shared/config/alerts'

function tagClass(level) {
  if (level === 'critical') return 'tag tag-critical'
  if (level === 'warning') return 'tag tag-warning'
  return 'tag tag-ok'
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

function median(arr) {
  const a = arr.filter(v => Number.isFinite(v)).sort((x, y) => x - y)
  const n = a.length
  if (!n) return 0
  const m = Math.floor(n / 2)
  return n % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

function assessDrawdown(maxDdAbs, trades, TH) {
  const base = median(trades.map(t => Math.abs(Number(t.netProfit || 0))))
  const dd = Math.abs(Number(maxDdAbs || 0))
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.critical) return 'critical'
  if (dd >= base * TH.drawdownMultipleOfMedianProfitAbs.warning) return 'warning'
  return 'ok'
}

function levelScore(level) {
  if (level === 'critical') return 3
  if (level === 'warning') return 2
  return 1
}

export default function StrategyBenchmark({ trades = [], selectedStrategies = [] }) {
  const TH = useMemo(() => getAlertThresholds(), [])
  const { scoreWeights, gatingMinFilters, normalizeWeights, setNormalizeWeights, scoreWeightPresets, setScoreWeights } = usePrefsStore()
  const stats = useMemo(() => computeStats(trades), [trades])
  const set = useMemo(() => new Set(selectedStrategies), [selectedStrategies])
  const shown = useMemo(() => stats.filter(s => set.size === 0 || set.has(s.strategy)), [stats, set])
  const [sortBySeverity, setSortBySeverity] = useState(true)
  const [severityTab, setSeverityTab] = useState('all') // all | critical | warning | ok

  const byStrategyTrades = useMemo(() => {
    const map = new Map()
    for (const t of trades) {
      const k = t.strategy || 'Unknown'
      const arr = map.get(k) || []
      arr.push(t)
      map.set(k, arr)
    }
    return map
  }, [trades])

  const weightsForScoring = useMemo(() => {
    const sum = (Number(scoreWeights.pf||0)+Number(scoreWeights.wr||0)+Number(scoreWeights.recovery||0)+Number(scoreWeights.expectancy||0)+Number(scoreWeights.stability||0)) || 0
    if (!normalizeWeights || sum <= 0) return scoreWeights
    return {
      pf: scoreWeights.pf / sum,
      wr: scoreWeights.wr / sum,
      recovery: scoreWeights.recovery / sum,
      expectancy: scoreWeights.expectancy / sum,
      stability: scoreWeights.stability / sum,
    }
  }, [scoreWeights, normalizeWeights])

  const withScores = useMemo(() => shown.map(s => {
    const arr = byStrategyTrades.get(s.strategy) || []
    const extra = computeScore(s, arr, TH, weightsForScoring)
    return { ...s, ...extra }
  }), [shown, byStrategyTrades, TH, weightsForScoring])

  const gated = useMemo(() => {
    const minTrades = Number(gatingMinFilters?.minTrades || 0)
    const minPF = Number(gatingMinFilters?.minProfitFactor || 0)
    const maxDDM = Number(gatingMinFilters?.maxDrawdownMultiple || 0)
    return withScores.filter(s => {
      const okTrades = minTrades > 0 ? (s.total >= minTrades) : true
      const okPF = minPF > 0 ? ((Number.isFinite(s.profitFactor) ? s.profitFactor : 0) >= minPF) : true
      const okDDM = maxDDM > 0 ? ((s.ddMultiple || 0) <= maxDDM) : true
      return okTrades && okPF && okDDM
    })
  }, [withScores, gatingMinFilters])

  const filtered = useMemo(() => {
    const base = sortBySeverity ? [...gated].sort((a,b)=>b.score - a.score) : gated
    if (severityTab === 'all') return base
    return base.filter(s => s.maxLevel === severityTab)
  }, [gated, sortBySeverity, severityTab])

  return (
    <section className="panel">
      <h2>Benchmarking de Estrategias</h2>
      <div className="kpi-controls">
        <label><input type="checkbox" checked={sortBySeverity} onChange={e => setSortBySeverity(e.target.checked)} /> Ordenar por severidad</label>
        <div className="kpi-tabs" style={{ marginLeft: 12 }}>
          {['all','critical','warning','ok'].map(tab => (
            <button
              key={tab}
              className={`kpi-tab ${severityTab === tab ? 'active' : ''}`}
              onClick={() => setSeverityTab(tab)}
            >
              {tab === 'all' ? 'Todas' : tab === 'critical' ? 'Críticas' : tab === 'warning' ? 'Advertencias' : 'OK'}
            </button>
          ))}
        </div>
        <div style={{ marginLeft: 12 }}>
          <label><input type="checkbox" checked={normalizeWeights} onChange={e => setNormalizeWeights(e.target.checked)} /> Normalizar pesos (suma=1)</label>
        </div>
        <div style={{ marginLeft: 12, display: 'flex', gap: 8 }}>
          {['Balanced','Risk-averse','Return-focused'].map(name => (
            <button key={name} className="btn-secondary" onClick={()=>{
              const p = scoreWeightPresets.find(x => x.name === name)
              if (p) setScoreWeights(p.weights)
            }}>{name}</button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Estrategia</th>
              <th>Score</th>
              <th>PF</th>
              <th>WR</th>
              <th>DD máx</th>
              <th>Recovery</th>
              <th>Racha Wins</th>
              <th>Racha Losses</th>
              <th>Severidad</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => (
              <tr key={s.strategy}>
                <td>{s.strategy}</td>
                <td>{s.score.toFixed(2)}</td>
                <td>
                  <span className={`chip ${tagClass(s.pfLevel)}`}>{Number.isFinite(s.profitFactor) ? s.profitFactor.toFixed(2) : '∞'}</span>
                </td>
                <td>
                  <span className={`chip ${tagClass(s.wrLevel)}`}>{(s.winRate * 100).toFixed(1)}%</span>
                </td>
                <td>
                  <span className={`chip ${tagClass(s.ddLevel)}`}>{(s.maxDdAbs || 0).toFixed(2)}</span>
                </td>
                <td>{Number.isFinite(s.recoveryFactor) ? s.recoveryFactor.toFixed(2) : '∞'}</td>
                <td>{s.maxWinStreak || 0}</td>
                <td>{s.maxLossStreak || 0}</td>
                <td>
                  <span className={`tag ${s.maxLevel === 'critical' ? 'tag-critical' : s.maxLevel === 'warning' ? 'tag-warning' : 'tag-ok'}`}>{s.maxLevel}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
