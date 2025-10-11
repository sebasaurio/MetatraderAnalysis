import React, { useMemo } from 'react'
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'
import { DASHES } from '../../shared/constants/dashes'

function buildSeries(trades, selectedStrategies) {
  const by = new Map()
  for (const s of selectedStrategies) by.set(s, [])
  // ordenar por fecha
  const ordered = [...trades].sort((a, b) => {
    const ta = (a.closeTime || a.openTime || 0).getTime?.() || 0
    const tb = (b.closeTime || b.openTime || 0).getTime?.() || 0
    return ta - tb
  })
  const cum = new Map()
  for (const t of ordered) {
    const k = t.strategy
    if (!by.has(k)) continue
    const prev = cum.get(k) || 0
    const next = prev + (t.netProfit || 0)
    cum.set(k, next)
    by.get(k).push({
      time: (t.closeTime || t.openTime)?.toLocaleString?.() || '',
      [k]: next,
    })
  }
  // fusionar por tiempo en un único array de puntos
  const timeMap = new Map()
  for (const [k, arr] of by.entries()) {
    for (const p of arr) {
      const existing = timeMap.get(p.time) || { time: p.time }
      existing[k] = p[k]
      timeMap.set(p.time, existing)
    }
  }
  return Array.from(timeMap.values())
}

// colores y patrones compartidos

export default function EquityChart({ trades, selectedStrategies }) {
  const data = useMemo(() => buildSeries(trades, selectedStrategies), [trades, selectedStrategies])
  return (
    <section className="panel">
      <h2>Equity por Estrategia</h2>
      <div style={{ width: '100%', height: '80vh' }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {selectedStrategies.map((s, idx) => (
              <Line
                key={s}
                type="monotone"
                dataKey={s}
                stroke={COLORS[idx % COLORS.length]}
                strokeWidth={2}
                strokeDasharray={DASHES[idx % DASHES.length]}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}