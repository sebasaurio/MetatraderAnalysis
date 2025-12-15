import { useMemo, useRef, useEffect } from 'react'
import { computeStats, computeScore } from '../features/strategy/selectors'
import { getAlertThresholds } from '../shared/config/alerts'

export default function StrategyReport({ trades, selected = [], onSelectStrategies }) {
  const TH = useMemo(() => getAlertThresholds(), [])
  const stats = useMemo(() => computeStats(trades), [trades])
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
  const statsWithScore = useMemo(() => stats.map(s => {
    const arr = byStrategyTrades.get(s.strategy) || []
    const extra = computeScore(s, arr, TH)
    return { ...s, ...extra }
  }), [stats, byStrategyTrades, TH])
  const strategiesInView = useMemo(() => statsWithScore.map(s => s.strategy), [statsWithScore])
  const allSelected = strategiesInView.length > 0 && strategiesInView.every(st => selected.includes(st))
  const someSelected = !allSelected && selected.some(st => strategiesInView.includes(st))
  const selectAllRef = useRef(null)

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected
    }
  }, [someSelected])

  function toggle(strategy) {
    const set = new Set(selected)
    if (set.has(strategy)) set.delete(strategy)
    else set.add(strategy)
    onSelectStrategies(Array.from(set))
  }

  function toggleSelectAll() {
    if (allSelected) {
      onSelectStrategies([])
    } else {
      onSelectStrategies(strategiesInView)
    }
  }

  return (
    <section className="panel">
      <h2>Reporte por Estrategia</h2>
      <div className="actions" style={{ marginBottom: 8 }}>
        <label>
          <input
            type="checkbox"
            ref={selectAllRef}
            checked={allSelected}
            onChange={toggleSelectAll}
          />{' '}
          Seleccionar todos
        </label>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Sel</th>
              <th>Estrategia</th>
              <th>Score</th>
              <th>Trades</th>
              <th>Win rate</th>
              <th>Avg win</th>
              <th>Avg loss</th>
              <th>Profit factor</th>
              <th>Expectancy</th>
              <th>Net total</th>
              <th>Payoff</th>
              <th>Pips totales</th>
              <th>Pips promedio</th>
              <th>Comisión total</th>
              <th>Comisión promedio</th>
              <th>Swap total</th>
              <th>Swap promedio</th>
              <th>Duración media (h)</th>
              <th>Duración mediana (h)</th>
              <th>Racha wins</th>
              <th>Racha losses</th>
              <th>Std dev profit</th>
              <th>Max drawdown</th>
              <th>Recovery factor</th>
              <th>Severidad</th>
            </tr>
          </thead>
          <tbody>
            {statsWithScore.map(s => (
              <tr key={s.strategy}>
                <td>
                  <input type="checkbox" checked={selected.includes(s.strategy)} onChange={() => toggle(s.strategy)} />
                </td>
                <td>{s.strategy}</td>
                <td>{s.score.toFixed(2)}</td>
                <td>{s.total}</td>
                <td>{(s.winRate * 100).toFixed(1)}%</td>
                <td className="pos">{s.avgWin.toFixed(2)}</td>
                <td className="neg">{s.avgLoss.toFixed(2)}</td>
                <td>{s.profitFactor === Infinity ? '∞' : s.profitFactor.toFixed(2)}</td>
                <td>{s.expectancy.toFixed(2)}</td>
                <td className={s.totalNet >= 0 ? 'pos' : 'neg'}>{s.totalNet.toFixed(2)}</td>
                <td>{s.payoffRatio === Infinity ? '∞' : (s.payoffRatio || 0).toFixed(2)}</td>
                <td>{(s.totalPips || 0).toFixed(1)}</td>
                <td>{(s.avgPips || 0).toFixed(2)}</td>
                <td>{(s.totalCommission || 0).toFixed(2)}</td>
                <td>{(s.avgCommission || 0).toFixed(2)}</td>
                <td>{(s.totalSwap || 0).toFixed(2)}</td>
                <td>{(s.avgSwap || 0).toFixed(2)}</td>
                <td>{(s.avgDurationHours || 0).toFixed(2)}</td>
                <td>{(s.medianDurationHours || 0).toFixed(2)}</td>
                <td>{s.maxWinStreak || 0}</td>
                <td>{s.maxLossStreak || 0}</td>
                <td>{(s.stdDevProfit || 0).toFixed(2)}</td>
                <td>{(s.maxDdAbs || 0).toFixed(2)}</td>
                <td>{s.recoveryFactor === Infinity ? '∞' : (s.recoveryFactor || 0).toFixed(2)}</td>
                <td><span className={`tag ${s.maxLevel === 'critical' ? 'tag-critical' : s.maxLevel === 'warning' ? 'tag-warning' : 'tag-ok'}`}>{s.maxLevel}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">Sugerencia: prioriza estrategias con Profit Factor alto y Expectancy positivo estable.</p>
    </section>
  )
}
