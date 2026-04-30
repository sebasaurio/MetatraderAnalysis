import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { format, subDays, eachDayOfInterval, getDay } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { fmtCurrency } from './utils'

export default function YearlyHeatmap({ trades = [] }) {
  const today = new Date()
  const startDate = subDays(today, 364)

  const dailyData = useMemo(() => {
    const map = new Map()
    let maxAbsPnl = 0

    trades.forEach(t => {
      if (!t.closeTime) return
      const dateKey = format(t.closeTime, 'yyyy-MM-dd')
      const current = map.get(dateKey) || { pnl: 0, count: 0 }
      const pnl = Number(t.netProfit || 0)
      current.pnl += pnl
      current.count += 1
      map.set(dateKey, current)
    })

    for (const val of map.values()) {
      const abs = Math.abs(val.pnl)
      if (abs > maxAbsPnl) maxAbsPnl = abs
    }

    return { map, maxAbsPnl: maxAbsPnl || 1 }
  }, [trades])

  const days = useMemo(() => {
    return eachDayOfInterval({ start: startDate, end: today })
  }, [startDate, today])

  const paddedDays = useMemo(() => {
    let startDayIdx = getDay(startDate) - 1
    if (startDayIdx === -1) startDayIdx = 6
    const padding = Array(startDayIdx).fill(null)
    return [...padding, ...days]
  }, [days, startDate])

  const getColor = (day) => {
    if (!day) return 'transparent'
    const dateKey = format(day, 'yyyy-MM-dd')
    const data = dailyData.map.get(dateKey)

    if (!data) return 'var(--border)'

    const { pnl } = data
    if (pnl === 0) return 'var(--border)'

    const intensity = Math.min(Math.abs(pnl) / dailyData.maxAbsPnl, 1)
    const alpha = 0.2 + (intensity * 0.8)

    return pnl > 0
      ? `rgba(16, 185, 129, ${alpha})`
      : `rgba(239, 68, 68, ${alpha})`
  }

  return (
    <motion.div
      className="yearly-heatmap glass-card"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="heatmap-header">
        <h3>Actividad Anual</h3>
        <div className="heatmap-legend">
          <span className="legend-label">Menos</span>
          <div className="legend-swatch empty" />
          <div className="legend-swatch low" />
          <div className="legend-swatch high" />
          <span className="legend-label">Más</span>
        </div>
      </div>

      <div className="heatmap-body">
        <div className="heatmap-day-labels">
          <span></span>
          <span>Mon</span>
          <span></span>
          <span>Wed</span>
          <span></span>
          <span>Fri</span>
          <span></span>
        </div>

        <div className="heatmap-grid">
          {paddedDays.map((day, i) => {
            const dateKey = day ? format(day, 'yyyy-MM-dd') : `empty-${i}`
            const data = day ? dailyData.map.get(dateKey) : null
            const title = day
              ? `${format(day, 'PPP', { locale: esLocale })}\n${data ? `${data.count} trades, ${fmtCurrency(data.pnl)}` : 'Sin actividad'}`
              : ''

            return (
              <motion.div
                key={dateKey}
                className="heatmap-cell"
                title={title}
                style={{ backgroundColor: getColor(day) }}
                whileHover={{ scale: 1.3, zIndex: 10 }}
                transition={{ duration: 0.15 }}
              />
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}