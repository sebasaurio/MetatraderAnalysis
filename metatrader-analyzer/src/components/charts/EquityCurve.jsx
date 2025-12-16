import React, { useMemo } from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { format } from 'date-fns'
import { fmtCurrency } from '../calendar/utils'

export default function EquityCurve({ trades = [] }) {
  const data = useMemo(() => {
    // Sort by close time
    const sorted = [...trades].sort((a, b) => {
      const tA = a.closeTime || a.openTime
      const tB = b.closeTime || b.openTime
      return (tA && tB) ? (tA - tB) : 0
    })

    let runningTotal = 0
    // Start with 0 point? Optional. Let's just plot trades.
    return sorted.map(t => {
      runningTotal += Number(t.netProfit || 0)
      return {
        time: t.closeTime || t.openTime,
        balance: runningTotal,
        tradePnl: Number(t.netProfit || 0)
      }
    })
  }, [trades])

  if (!data.length) return (
    <div className="panel" style={{ height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
      Sin datos para graficar
    </div>
  )

  return (
    <div className="panel" style={{ height: 350 }}>
      <h3 style={{ margin: '0 0 16px', fontSize: '1rem' }}>Curva de Equidad</h3>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
          <XAxis 
            dataKey="time" 
            tickFormatter={(t) => t ? format(t, 'dd/MM') : ''}
            minTickGap={50}
            tick={{ fontSize: 11, fill: 'var(--muted)' }}
          />
          <YAxis 
            tickFormatter={(v) => fmtCurrency(v)} 
            width={60}
            tick={{ fontSize: 11, fill: 'var(--muted)' }}
          />
          <Tooltip 
            formatter={(val) => [fmtCurrency(val), 'Balance']}
            labelFormatter={(label) => label ? format(label, 'dd MMM yyyy HH:mm') : ''}
            contentStyle={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)', borderRadius: 8 }}
          />
          <Line 
            type="monotone" 
            dataKey="balance" 
            stroke="#3b82f6" 
            strokeWidth={2} 
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
