import React from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, Tooltip } from 'recharts'
import { fmtCurrency, buildDayHistogram } from './utils'

export default function EventWithTooltip({ event }) {
  const breakdown = event?.resource?.breakdown || []
  const items = event?.resource?.items || []
  const bySymbol = new Map()
  for (const t of items) {
    const k = t.symbol || '—'
    const obj = bySymbol.get(k) || { symbol: k, count: 0, pnl: 0 }
    obj.count += 1
    obj.pnl += Number(t.netProfit || 0)
    bySymbol.set(k, obj)
  }
  const topSymbols = Array.from(bySymbol.values()).sort((a, b) => b.count - a.count).slice(0, 3)
  const histData = buildDayHistogram(items)

  return (
    <div className='event-tooltip'>
      <span>{event.title}</span>
      <div className='event-tooltip-content'>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Estrategias</div>
        {breakdown.map(b => (
          <div key={b.strategy}>
            {b.strategy}: {b.count} • {b.pnl >= 0 ? '+' : ''}{b.pnl.toFixed(2)}
          </div>
        ))}
        <div style={{ fontWeight: 600, margin: '8px 0 6px' }}>Símbolos top</div>
        {topSymbols.map(s => (
          <div key={s.symbol}>
            {s.symbol}: {s.count} • {s.pnl >= 0 ? '+' : ''}{s.pnl.toFixed(2)}
          </div>
        ))}
        {histData.length > 0 && (
          <>
            <div style={{ fontWeight: 600, margin: '8px 0 6px' }}>Distribución P/L del día</div>
            <div style={{ width: 180, height: 60 }}>
              <ResponsiveContainer>
                <BarChart data={histData} margin={{ top: 2, right: 6, bottom: 0, left: 6 }}>
                  <XAxis dataKey='bin' hide />
                  <YAxis hide />
                  <Tooltip formatter={(val) => [val, 'Trades']} labelFormatter={(label, payload) => {
                    const p = payload && payload[0] && payload[0].payload
                    if (!p) return ''
                    return `${fmtCurrency(p.start)} – ${fmtCurrency(p.end)}`
                  }} />
                  <Bar dataKey='count' barSize={6}>
                    {histData.map((d, i) => (
                      <Cell key={`c-${i}`} fill={d.center >= 0 ? '#10b981' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </div>
  )
}