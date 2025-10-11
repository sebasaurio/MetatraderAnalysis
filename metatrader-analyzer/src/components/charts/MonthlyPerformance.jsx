import React, { useMemo } from 'react'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'

function monthKey(d) {
  if (!d || !d.getFullYear) return ''
  const y = d.getFullYear()
  const m = (d.getMonth() + 1).toString().padStart(2, '0')
  return `${y}-${m}`
}

function buildMonthly(trades, selectedStrategies) {
  const byMonth = new Map()
  const set = new Set(selectedStrategies)
  for (const t of trades) {
    if (set.size && !set.has(t.strategy)) continue
    const k = monthKey(t.closeTime || t.openTime)
    if (!k) continue
    const obj = byMonth.get(k) || { month: k }
    obj[t.strategy] = (obj[t.strategy] || 0) + (t.netProfit || 0)
    byMonth.set(k, obj)
  }
  return Array.from(byMonth.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v)
}

// colores compartidos

export default function MonthlyPerformance({ trades, selectedStrategies }) {
  const data = useMemo(() => buildMonthly(trades, selectedStrategies), [trades, selectedStrategies])
  return (
    <section className="panel">
      <h2>Rendimiento Mensual (apilado)</h2>
      <div style={{ width: '100%', height: '80vh' }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Bar key={s} dataKey={s} stackId="sum" fill={COLORS[idx % COLORS.length]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}