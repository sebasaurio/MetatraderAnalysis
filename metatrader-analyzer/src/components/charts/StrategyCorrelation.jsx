import { useMemo, useState } from 'react'
import { computeStats, computeScore } from '../../features/strategy/selectors'
import { getAlertThresholds } from '../../shared/config/alerts'

function dayKey(d) {
  if (!d || !d.getFullYear) return ''
  const y = d.getFullYear()
  const m = (d.getMonth() + 1).toString().padStart(2, '0')
  const day = d.getDate().toString().padStart(2, '0')
  return `${y}-${m}-${day}`
}

function pearson(x, y) {
  const n = Math.min(x.length, y.length)
  if (!n) return 0
  let sx = 0, sy = 0
  for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i] }
  const mx = sx / n, my = sy / n
  let num = 0, dx = 0, dy = 0
  for (let i = 0; i < n; i++) {
    const vx = x[i] - mx
    const vy = y[i] - my
    num += vx * vy
    dx += vx * vx
    dy += vy * vy
  }
  const den = Math.sqrt(dx * dy)
  return den === 0 ? 0 : (num / den)
}

function buildDailyByStrategy(trades, selectedStrategies) {
  const set = new Set(selectedStrategies)
  const days = new Map() // dayKey -> { [strategy]: sum }
  for (const t of trades) {
    if (set.size && !set.has(t.strategy)) continue
    const k = dayKey(t.closeTime || t.openTime)
    if (!k) continue
    const row = days.get(k) || {}
    row[t.strategy] = (row[t.strategy] || 0) + (t.netProfit || 0)
    days.set(k, row)
  }
  const dayKeys = Array.from(days.keys()).sort()
  const strategies = Array.from(new Set(selectedStrategies))
  const series = new Map()
  for (const s of strategies) {
    const arr = []
    for (const dk of dayKeys) arr.push(days.get(dk)[s] || 0)
    series.set(s, arr)
  }
  return { strategies, series }
}

function colorFor(rho) {
  // Mapear [-1,1] a rojo->gris->verde
  const v = Math.max(-1, Math.min(1, rho))
  const hue = ((v + 1) / 2) * 120 // -1 => 0 (rojo), 1 => 120 (verde)
  const light = 60 - Math.abs(v) * 20 // más saturado cuanto más lejos de 0
  return `hsl(${hue}, 70%, ${light}%)`
}

export default function StrategyCorrelation({ trades, selectedStrategies }) {
  const [orderBy, setOrderBy] = useState('score')
  const TH = useMemo(() => getAlertThresholds(), [])
  const stats = useMemo(() => computeStats(trades), [trades])
  const { strategies: baseStrategies, series } = useMemo(() => buildDailyByStrategy(trades, selectedStrategies), [trades, selectedStrategies])
  const set = useMemo(() => new Set(selectedStrategies), [selectedStrategies])
  const byStrategyTrades = useMemo(() => {
    const map = new Map()
    for (const t of trades) {
      if (set.size && !set.has(t.strategy)) continue
      const k = t.strategy || 'Unknown'
      const arr = map.get(k) || []
      arr.push(t)
      map.set(k, arr)
    }
    return map
  }, [trades, set])
  const scoreByStrategy = useMemo(() => {
    const res = new Map()
    for (const s of stats) {
      if (set.size && !set.has(s.strategy)) continue
      const arr = byStrategyTrades.get(s.strategy) || []
      const extra = computeScore(s, arr, TH)
      res.set(s.strategy, extra.score)
    }
    return res
  }, [stats, byStrategyTrades, set, TH])
  const strategies = useMemo(() => {
    const arr = [...baseStrategies]
    if (orderBy === 'score') arr.sort((a,b)=> (scoreByStrategy.get(b) || 0) - (scoreByStrategy.get(a) || 0))
    else arr.sort((a,b)=> a.localeCompare(b))
    return arr
  }, [baseStrategies, orderBy, scoreByStrategy])
  const matrix = useMemo(() => {
    const m = []
    for (let i = 0; i < strategies.length; i++) {
      const row = []
      for (let j = 0; j < strategies.length; j++) {
        const a = series.get(strategies[i]) || []
        const b = series.get(strategies[j]) || []
        row.push(pearson(a, b))
      }
      m.push(row)
    }
    return m
  }, [strategies, series])

  return (
    <section className="panel">
      <h2>Correlación entre Estrategias (diaria)</h2>
      <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span className="hint">Ordenar por</span>
        <select value={orderBy} onChange={(e)=>setOrderBy(e.target.value)}>
          <option value="score">Score</option>
          <option value="name">Nombre</option>
        </select>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th></th>
              {strategies.map(s => <th key={s}>{s}</th>)}
            </tr>
          </thead>
          <tbody>
            {strategies.map((si, i) => (
              <tr key={si}>
                <td>{si}</td>
                {strategies.map((sj, j) => {
                  const v = matrix[i]?.[j] ?? 0
                  const bg = colorFor(v)
                  return (
                    <td key={sj} style={{ background: bg }} title={v.toFixed(2)}>
                      {v.toFixed(2)}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
