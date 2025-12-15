import { useMemo, useState } from 'react'
import { ComposedChart, Bar, Scatter, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'
import { computeStats, computeScore } from '../../features/strategy/selectors'
import { getAlertThresholds } from '../../shared/config/alerts'

function stats(values) {
  const arr = [...values].sort((a, b) => a - b)
  const n = arr.length
  if (!n) return { min: 0, q1: 0, median: 0, q3: 0, max: 0 }
  const q = p => arr[Math.floor((n - 1) * p)]
  return { min: arr[0], q1: q(0.25), median: q(0.5), q3: q(0.75), max: arr[n - 1] }
}

function buildDispersion(trades, selectedStrategies) {
  const set = new Set(selectedStrategies)
  const by = new Map()
  for (const t of trades) {
    if (set.size && !set.has(t.strategy)) continue
    const arr = by.get(t.strategy) || []
    arr.push(Number(t.netProfit || 0))
    by.set(t.strategy, arr)
  }
  const res = []
  for (const [strategy, arr] of by.entries()) {
    const s = stats(arr)
    res.push({ strategy, offset: s.min, range: s.max - s.min, median: s.median })
  }
  return res
}

export default function StrategyDispersion({ trades, selectedStrategies }) {
  const [orderBy, setOrderBy] = useState('score')
  const TH = useMemo(() => getAlertThresholds(), [])
  const dataBase = useMemo(() => buildDispersion(trades, selectedStrategies), [trades, selectedStrategies])
  const stats = useMemo(() => computeStats(trades), [trades])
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
  const data = useMemo(() => {
    const arr = [...dataBase]
    if (orderBy === 'score') {
      arr.sort((a,b)=> (scoreByStrategy.get(b.strategy) || 0) - (scoreByStrategy.get(a.strategy) || 0))
    }
    return arr
  }, [dataBase, orderBy, scoreByStrategy])
  return (
    <section className="panel">
      <h2>Dispersión de Retornos (min–mediana–max)</h2>
      <div className="actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span className="hint">Ordenar por</span>
        <select value={orderBy} onChange={(e)=>setOrderBy(e.target.value)}>
          <option value="score">Score</option>
          <option value="name">Nombre</option>
        </select>
      </div>
      <div style={{ width: '100%', height: '80vh' }}>
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="strategy" tick={{ fontSize: 10 }} interval={0} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {/* Barra de rango desde min hasta max usando offset invisible */}
            <Bar dataKey="offset" stackId="range" fill="transparent" />
            <Bar dataKey="range" stackId="range" fill={COLORS[0]} name="Rango (min–max)" />
            {/* Punto de mediana */}
            <Scatter dataKey="median" name="Mediana" fill="#ef4444" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
