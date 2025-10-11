import React, { useMemo } from 'react'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'

function buildBins(trades, selectedStrategies, binCount = 20) {
  const set = new Set(selectedStrategies)
  const filtered = trades.filter(t => !set.size || set.has(t.strategy))
  const profits = filtered.map(t => Number(t.netProfit || 0))
  const min = Math.min(...profits, 0)
  const max = Math.max(...profits, 0)
  if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) {
    const label = `${min.toFixed(2)}`
    const base = { bin: label }
    for (const s of selectedStrategies) base[s] = filtered.filter(t => t.strategy === s).length
    return [base]
  }
  const step = (max - min) / binCount
  const bins = Array.from({ length: binCount }, (_, i) => ({ bin: `${(min + i * step).toFixed(2)}–${(min + (i + 1) * step).toFixed(2)}` }))
  for (const t of filtered) {
    const v = Number(t.netProfit || 0)
    let idx = Math.floor((v - min) / step)
    if (idx < 0) idx = 0
    if (idx >= binCount) idx = binCount - 1
    const s = t.strategy
    bins[idx][s] = (bins[idx][s] || 0) + 1
  }
  return bins
}

// colores compartidos

export default function ReturnsHistogram({ trades, selectedStrategies }) {
  const data = useMemo(() => buildBins(trades, selectedStrategies), [trades, selectedStrategies])
  return (
    <section className="panel">
      <h2>Histograma de Retornos por Trade</h2>
      <div style={{ width: '100%', height: '80vh' }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="bin" tick={{ fontSize: 10 }} interval={0} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Bar key={s} dataKey={s} fill={COLORS[idx % COLORS.length]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}