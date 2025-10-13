import React from 'react'
import { fmtCurrency } from './utils'

export default function WeekSidebar({ weekSummaries = [], onSelectWeek }) {
  return (
    <div style={{ width: 220, height: '80vh', display: 'grid', gridTemplateRows: `repeat(${weekSummaries.length}, 1fr)`, gap: 12 }}>
      {weekSummaries.map((w, idx) => (
        <div
          key={idx}
          onClick={() => onSelectWeek && onSelectWeek(w, idx)}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #e5e7eb', borderRadius: 12, padding: '12px', background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,0.06)', cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Week {idx + 1}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <span style={{ fontSize: 12, padding: '2px 6px', borderRadius: 999, background: '#f3f4f6', border: '1px solid #e5e7eb', color: w.pnl >= 0 ? '#065f46' : '#7f1d1d' }}>
                {w.pnl >= 0 ? '+' : ''}{fmtCurrency(w.pnl)}
              </span>
              <span style={{ fontSize: 12, padding: '2px 6px', borderRadius: 999, background: '#f3f4f6', border: '1px solid #e5e7eb', color: '#374151' }}>
                {w.trades} trades
              </span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 600, color: w.pnl >= 0 ? '#10b981' : '#ef4444' }}>{w.pnl >= 0 ? '+' : ''}{fmtCurrency(w.pnl)}</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>{w.days} días</div>
          </div>
        </div>
      ))}
    </div>
  )
}