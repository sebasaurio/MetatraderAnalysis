import React, { useMemo } from 'react'
import { ComposedChart, Line, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, ReferenceLine, Legend } from 'recharts'
import { formatCurrency } from '../../shared/config/format'

export default function ProbabilityConeChart({ expectancy, stdDev, startBalance = 0, numTrades = 100 }) {
  const data = useMemo(() => {
    if (!expectancy || !stdDev) return []

    const points = []
    for (let i = 0; i <= numTrades; i += 5) {
      const expectedPnl = i * expectancy
      const sigma = Math.sqrt(i) * stdDev

      points.push({
        trade: i,
        mean: startBalance + expectedPnl,
        upper1: startBalance + expectedPnl + sigma,
        lower1: startBalance + expectedPnl - sigma,
        upper2: startBalance + expectedPnl + (2 * sigma),
        lower2: startBalance + expectedPnl - (2 * sigma),
      })
    }
    return points
  }, [expectancy, stdDev, startBalance, numTrades])

  if (!data.length) {
    return (
        <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'gray' }}>
            Faltan datos para proyectar (Esperanza/StdDev)
        </div>
    )
  }

  return (
    <div style={{ height: 300, width: '100%' }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
          <XAxis dataKey="trade" type="number" label={{ value: 'Trades Futuros', position: 'bottom', offset: 0 }} />
          <YAxis domain={['auto', 'auto']} tickFormatter={(v) => formatCurrency(v, 0)} />
          <Tooltip 
            formatter={(value) => formatCurrency(value)}
            contentStyle={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)', color: 'var(--text)' }}
            labelFormatter={(v) => `Trade +${v}`}
          />
          <Legend />
          
          <Line type="monotone" dataKey="upper2" stroke="#8884d8" strokeDasharray="3 3" dot={false} strokeWidth={1} name="+2 SD (95%)" />
          <Line type="monotone" dataKey="upper1" stroke="#82ca9d" strokeDasharray="5 5" dot={false} strokeWidth={1} name="+1 SD (68%)" />
          
          <Line type="monotone" dataKey="mean" stroke="#ffffff" dot={false} strokeWidth={2} name="Esperado" />
          
          <Line type="monotone" dataKey="lower1" stroke="#82ca9d" strokeDasharray="5 5" dot={false} strokeWidth={1} name="-1 SD" />
          <Line type="monotone" dataKey="lower2" stroke="#8884d8" strokeDasharray="3 3" dot={false} strokeWidth={1} name="-2 SD" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
