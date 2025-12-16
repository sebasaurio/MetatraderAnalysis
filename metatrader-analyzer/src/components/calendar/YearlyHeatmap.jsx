import { useMemo } from 'react'
import { format, subDays, eachDayOfInterval, isSameDay, getDay, startOfWeek, endOfWeek } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { fmtCurrency } from './utils'

export default function YearlyHeatmap({ trades = [] }) {
  // 1. Calculate Date Range (Last 365 days)
  const today = new Date()
  const startDate = subDays(today, 364) // 365 days total including today
  
  // 2. Aggregate PnL by Date
  const dailyData = useMemo(() => {
    const map = new Map()
    let maxAbsPnl = 0

    trades.forEach(t => {
      if (!t.closeTime) return
      // Normalize date to YYYY-MM-DD to avoid time issues
      const dateKey = format(t.closeTime, 'yyyy-MM-dd')
      const current = map.get(dateKey) || { pnl: 0, count: 0 }
      
      const pnl = Number(t.netProfit || 0)
      current.pnl += pnl
      current.count += 1
      map.set(dateKey, current)
    })

    // Find max for scaling
    for (const val of map.values()) {
      const abs = Math.abs(val.pnl)
      if (abs > maxAbsPnl) maxAbsPnl = abs
    }

    return { map, maxAbsPnl: maxAbsPnl || 1 }
  }, [trades])

  // 3. Generate Calendar Grid
  // We want weeks as columns.
  // We need to align start date to a Sunday/Monday to make the grid nice? 
  // GitHub starts with the day corresponding to the start date.
  
  const days = useMemo(() => {
    return eachDayOfInterval({ start: startDate, end: today })
  }, [startDate, today])

  // Group by weeks for column rendering
  // We need to ensure the grid aligns correctly.
  // We use CSS Grid with 7 rows. The items fill column by column.
  // We must pad the start so the first date falls on the correct weekday row.
  // 0 = Mon, 1 = Tue ... 6 = Sun
  const paddedDays = useMemo(() => {
    let startDayIdx = getDay(startDate) - 1
    if (startDayIdx === -1) startDayIdx = 6 // Sunday
    
    const padding = Array(startDayIdx).fill(null)
    return [...padding, ...days]
  }, [days, startDate])

  // Helper for color
  const getColor = (day) => {
    if (!day) return 'transparent'
    const dateKey = format(day, 'yyyy-MM-dd')
    const data = dailyData.map.get(dateKey)
    
    if (!data) return 'var(--border)' // Empty
    
    const { pnl } = data
    if (pnl === 0) return 'var(--border)'

    const intensity = Math.min(Math.abs(pnl) / dailyData.maxAbsPnl, 1)
    // Scale intensity: 0.2 to 1.0
    const alpha = 0.2 + (intensity * 0.8)
    
    return pnl > 0 
      ? `rgba(16, 185, 129, ${alpha})` // Green
      : `rgba(239, 68, 68, ${alpha})`  // Red
  }

  return (
    <div className="panel" style={{ marginBottom: 20, overflowX: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Actividad Anual</h3>
        <div style={{ display: 'flex', gap: 8, fontSize: 11, color: 'var(--muted)', alignItems: 'center' }}>
          <span>Menos</span>
          <div style={{ width: 10, height: 10, background: 'var(--border)', borderRadius: 2 }}></div>
          <div style={{ width: 10, height: 10, background: 'rgba(16, 185, 129, 0.4)', borderRadius: 2 }}></div>
          <div style={{ width: 10, height: 10, background: 'rgba(16, 185, 129, 1)', borderRadius: 2 }}></div>
          <span>Más</span>
        </div>
      </div>
      
      <div style={{ display: 'flex' }}>
        {/* Day Labels */}
        <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 12px)', gap: 3, marginRight: 8, paddingTop: 20 }}>
          <span style={{ fontSize: 9, lineHeight: '12px', color: 'var(--muted)' }}></span>
          <span style={{ fontSize: 9, lineHeight: '12px', color: 'var(--muted)' }}>Mon</span>
          <span style={{ fontSize: 9, lineHeight: '12px', color: 'var(--muted)' }}></span>
          <span style={{ fontSize: 9, lineHeight: '12px', color: 'var(--muted)' }}>Wed</span>
          <span style={{ fontSize: 9, lineHeight: '12px', color: 'var(--muted)' }}></span>
          <span style={{ fontSize: 9, lineHeight: '12px', color: 'var(--muted)' }}>Fri</span>
          <span style={{ fontSize: 9, lineHeight: '12px', color: 'var(--muted)' }}></span>
        </div>

        {/* Heatmap Grid */}
        <div style={{ 
          display: 'grid', 
          gridTemplateRows: 'repeat(7, 12px)', 
          gridAutoFlow: 'column', 
          gap: 3 
        }}>
          {paddedDays.map((day, i) => {
             const dateKey = day ? format(day, 'yyyy-MM-dd') : `empty-${i}`
             const data = day ? dailyData.map.get(dateKey) : null
             const title = day ? `${format(day, 'PPP', { locale: esLocale })}\n${data ? `${data.count} trades, ${fmtCurrency(data.pnl)}` : 'Sin actividad'}` : ''
             
             return (
               <div
                 key={dateKey}
                 title={title}
                 style={{
                   width: 12,
                   height: 12,
                   borderRadius: 2,
                   backgroundColor: getColor(day),
                 }}
               />
             )
          })}
        </div>
      </div>
    </div>
  )
}
