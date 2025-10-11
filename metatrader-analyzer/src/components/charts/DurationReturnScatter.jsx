import React, { useMemo } from 'react'
import { ScatterChart, Scatter, CartesianGrid, XAxis, YAxis, ZAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { COLORS } from '../../shared/constants/colors'

function buildScatter(trades, selectedStrategies) {
  const set = new Set(selectedStrategies)
  const by = new Map()
  for (const s of selectedStrategies) by.set(s, [])
  for (const t of trades) {
    if (set.size && !set.has(t.strategy)) continue
    const arr = by.get(t.strategy)
    if (!arr) continue
    arr.push({ x: t.durationHours || 0, y: t.netProfit || 0, z: t.lots || 0, strategy: t.strategy })
  }
  return by
}

// colores compartidos

export default function DurationReturnScatter({ trades, selectedStrategies }) {
  const data = useMemo(() => buildScatter(trades, selectedStrategies), [trades, selectedStrategies])
  const entries = Array.from(data.entries())
  return (
    <section className="panel">
      <h2>Duración vs Retorno</h2>
      <div style={{ width: '100%', height: '80vh' }}>
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid />
            <XAxis type="number" dataKey="x" name="Duración (h)" tick={{ fontSize: 12 }} />
            <YAxis type="number" dataKey="y" name="Retorno" tick={{ fontSize: 12 }} />
            <ZAxis type="number" dataKey="z" range={[60, 180]} name="Lotes" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Legend />
            {entries.map(([s, arr], idx) => (
              <Scatter key={s} name={s} data={arr} fill={COLORS[idx % COLORS.length]} />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}