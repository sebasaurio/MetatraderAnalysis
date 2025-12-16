import React, { useMemo } from 'react'
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts'
import { fmtCurrency } from '../calendar/utils'

export default function DurationScatter({ trades = [] }) {
  const data = useMemo(() => {
    return trades.map(t => {
      const o = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
      const c = t.closeTime instanceof Date ? t.closeTime : new Date(t.closeTime)
      
      const durationMs = (c && o) ? (c.getTime() - o.getTime()) : 0
      const durationHours = durationMs / (1000 * 60 * 60)
      
      // Filter out insane outliers > 1 year? No, let user see them.
      
      return {
        duration: durationHours,
        pnl: Number(t.netProfit || 0),
        symbol: t.symbol,
        ticket: t.ticket
      }
    }).filter(d => d.duration > 0 && Number.isFinite(d.pnl))
  }, [trades])

  if (!data.length) return (
      <div className="panel" style={{ height: 350, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
        Sin datos
      </div>
  )

  return (
    <div className="panel" style={{ height: 350 }}>
      <h3 style={{ margin: '0 0 16px', fontSize: '1rem' }}>Duración vs Beneficio</h3>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
          <XAxis 
             type="number" 
             dataKey="duration" 
             name="Duración" 
             unit="h" 
             tick={{ fontSize: 11, fill: 'var(--muted)' }}
             tickFormatter={(v) => v > 100 ? v.toFixed(0) : v.toFixed(1)}
             label={{ value: 'Horas', position: 'insideBottomRight', offset: -5, fill: 'var(--muted)', fontSize: 11 }}
          />
          <YAxis 
             type="number" 
             dataKey="pnl" 
             name="P/L" 
             tickFormatter={fmtCurrency}
             width={60}
             tick={{ fontSize: 11, fill: 'var(--muted)' }}
          />
          <Tooltip 
             cursor={{ strokeDasharray: '3 3' }}
             content={({ active, payload }) => {
                 if (active && payload && payload.length) {
                     const d = payload[0].payload
                     return (
                         <div style={{ background: 'var(--panel)', padding: 8, border: '1px solid var(--border)', borderRadius: 4, fontSize: 12 }}>
                             <div><strong>{d.symbol} #{d.ticket}</strong></div>
                             <div>Duración: {d.duration.toFixed(2)}h</div>
                             <div style={{ color: d.pnl >= 0 ? '#10b981' : '#ef4444', fontWeight: 700 }}>{fmtCurrency(d.pnl)}</div>
                         </div>
                     )
                 }
                 return null
             }}
          />
          <Scatter data={data} fill="#8884d8" r={4}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? 'rgba(16, 185, 129, 0.6)' : 'rgba(239, 68, 68, 0.6)'} strokeWidth={0} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}
