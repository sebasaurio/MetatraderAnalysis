import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { motion, AnimatePresence } from 'framer-motion'
import { BaseEChart } from '../charts/BaseEChart'
import { fmtCurrency, buildDayHistogram, buildSparklineData } from './utils'

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } }
}

const modalVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] } },
  exit: { opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.15 } }
}

export default function DayDetailModal({
  detailEvent,
  isCompact,
  setIsCompact,
  chartMode,
  setChartMode,
  highlightStrategy,
  setHighlightStrategy,
  onClose,
  onFilterByDate,
  onNavigateDay,
}) {
  if (!detailEvent) return null

  const items = detailEvent?.resource?.items || []
  const total = items.length
  const winsArr = items.filter(t => Number(t.netProfit || 0) > 0)
  const lossesArr = items.filter(t => Number(t.netProfit || 0) < 0)
  const wins = winsArr.length
  const losses = lossesArr.length
  const sumWins = winsArr.reduce((a, b) => a + Number(b.netProfit || 0), 0)
  const sumLosses = lossesArr.reduce((a, b) => a + Number(b.netProfit || 0), 0)
  const totalNet = items.reduce((a, b) => a + Number(b.netProfit || 0), 0)
  const winRate = total ? wins / total : 0
  const profitFactor = losses ? sumWins / Math.abs(sumLosses) : Infinity
  const expectancy = total ? totalNet / total : 0
  const sumDuration = items.reduce((acc, t) => {
    const dh = Number(t.durationHours || 0)
    if (Number.isFinite(dh) && dh > 0) return acc + dh
    const o = t.openTime, c = t.closeTime
    const calc = (o && c && o.getTime && c.getTime) ? Math.max(0, (c.getTime() - o.getTime()) / 3600000) : 0
    return acc + calc
  }, 0)
  const avgDurationHours = total ? (sumDuration / total) : 0
  const totalFees = items.reduce((a, b) => a + Number(b.commission || 0) + Number(b.swap || 0), 0)
  const totalLots = items.reduce((a, b) => a + Number(b.lots || 0), 0)
  const totalPips = items.reduce((a, b) => a + Number(b.pips || 0), 0)
  const bestTrade = items.reduce((best, t) => (best == null || Number(t.netProfit || 0) > Number(best.netProfit || 0)) ? t : best, null)
  const worstTrade = items.reduce((worst, t) => (worst == null || Number(t.netProfit || 0) < Number(worst.netProfit || 0)) ? t : worst, null)
  const bySymbol = items.reduce((m, t) => { const k = t.symbol || '—'; m.set(k, (m.get(k) || 0) + 1); return m }, new Map())
  const byStrategy = items.reduce((m, t) => { const k = t.strategy || '—'; m.set(k, (m.get(k) || 0) + 1); return m }, new Map())
  const topSymbols = Array.from(bySymbol.entries()).sort((a,b)=>b[1]-a[1]).slice(0,5)
  const topStrategies = Array.from(byStrategy.entries()).sort((a,b)=>b[1]-a[1]).slice(0,5)

  const pnlValue = Number(detailEvent.resource?.pnl || 0)
  const pnlColor = pnlValue >= 0 ? 'var(--profit)' : 'var(--loss)'

  return (
    <AnimatePresence>
      <motion.div
        className="modal-overlay"
        variants={backdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={onClose}
      >
        <motion.div
          className="modal-day-detail"
          variants={modalVariants}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-header">
            <div className="modal-header-left">
              <div className="btn-group-nav">
                {onNavigateDay && (
                  <motion.button
                    className="btn-icon-nav"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onNavigateDay(-1)}
                    title="Día anterior"
                  >
                    ‹
                  </motion.button>
                )}
                {onNavigateDay && (
                  <motion.button
                    className="btn-icon-nav"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onNavigateDay(1)}
                    title="Día siguiente"
                  >
                    ›
                  </motion.button>
                )}
              </div>
              <div className="modal-title-group">
                <h3 className="modal-title">{format(detailEvent.start, 'PPP', { locale: esLocale })}</h3>
                <div className="modal-subtitle">
                  <span>{detailEvent.resource?.count || 0} operaciones</span>
                  <span className="separator-dot" />
                  <span>{(winRate*100).toFixed(0)}% Win Rate</span>
                </div>
              </div>
            </div>

            <div className="modal-header-right">
              <motion.div
                className="modal-pnl"
                style={{ color: pnlColor }}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.3 }}
              >
                {pnlValue >= 0 ? '+' : ''}{fmtCurrency(pnlValue)}
              </motion.div>
              <div className="modal-actions">
                <motion.button
                  className="btn-text-action"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    if (onFilterByDate) {
                      try {
                        const ds = format(detailEvent.start, 'yyyy-MM-dd')
                        onFilterByDate(ds)
                        onClose()
                      } catch (e) { /* noop */ }
                    }
                  }}
                >
                  Filtrar tabla
                </motion.button>
                <motion.button
                  className="btn-text-action btn-close"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                >
                  Cerrar
                </motion.button>
              </div>
            </div>
          </div>

          <div className="modal-body">
            <motion.div
              className="metrics-row"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05, duration: 0.3 }}
            >
              <div className="metric-chip">
                <span className="metric-chip-label">Profit Factor</span>
                <span className="metric-chip-value">{Number.isFinite(profitFactor) ? profitFactor.toFixed(2) : '∞'}</span>
              </div>
              <div className="metric-chip">
                <span className="metric-chip-label">Expectativa</span>
                <span className="metric-chip-value" style={{ color: expectancy >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                  {fmtCurrency(expectancy)}
                </span>
              </div>
              <div className="metric-chip">
                <span className="metric-chip-label">Comisiones</span>
                <span className="metric-chip-value">{fmtCurrency(totalFees)}</span>
              </div>
              <div className="metric-chip">
                <span className="metric-chip-label">Lotes</span>
                <span className="metric-chip-value">{(totalLots || 0).toFixed(2)}</span>
              </div>
              <div className="metric-chip">
                <span className="metric-chip-label">Duración Media</span>
                <span className="metric-chip-value">{(avgDurationHours || 0).toFixed(1)}h</span>
              </div>
            </motion.div>

            <div className="modal-grid">
              <motion.div
                className="panel chart-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
              >
                <div className="chart-panel-header">
                  <span className="chart-panel-title">Distribución Intradía</span>
                  <div className="btn-group-toggle">
                    <motion.button
                      className={`btn-toggle ${chartMode==='hist'?'active':''}`}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setChartMode && setChartMode('hist')}
                    >
                      Histograma
                    </motion.button>
                    <motion.button
                      className={`btn-toggle ${chartMode==='spark'?'active':''}`}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setChartMode && setChartMode('spark')}
                    >
                      Curva
                    </motion.button>
                  </div>
                </div>
                {chartMode === 'hist' ? (
                  <div className="chart-container">
                    <BaseEChart option={{
                      tooltip: {
                        trigger: 'item',
                        backgroundColor: 'var(--panel)',
                        borderColor: 'var(--border)',
                        textStyle: { color: 'var(--text)' },
                        formatter: (params) => {
                          const d = params.data
                          return `${fmtCurrency(d.start)} – ${fmtCurrency(d.end)}<br/>${d.value} Trades`
                        }
                      },
                      grid: { top: 4, right: 12, bottom: 0, left: 12, containLabel: false },
                      xAxis: { type: 'category', show: false, data: buildDayHistogram(items).map(d => d.bin) },
                      yAxis: { type: 'value', show: false },
                      series: [{
                        type: 'bar',
                        data: buildDayHistogram(items).map(d => ({
                          value: d.count,
                          start: d.start,
                          end: d.end,
                          itemStyle: { color: d.center >= 0 ? '#10b981' : '#ef4444' }
                        })),
                        barMaxWidth: 12
                      }]
                    }} height="100%" />
                  </div>
                ) : (
                  <div className="chart-container">
                    <BaseEChart option={{
                      tooltip: {
                        trigger: 'axis',
                        backgroundColor: 'var(--panel)',
                        borderColor: 'var(--border)',
                        textStyle: { color: 'var(--text)' },
                        formatter: (params) => {
                          const p = params[0]
                          return `${format(p.data.time, 'HH:mm')}<br/>${fmtCurrency(p.value)} P/L`
                        }
                      },
                      grid: { top: 4, right: 12, bottom: 0, left: 12, containLabel: false },
                      xAxis: { type: 'category', show: false, data: buildSparklineData(items).map(d => d.idx) },
                      yAxis: { type: 'value', show: false },
                      series: [{
                        type: 'line',
                        data: buildSparklineData(items).map(d => ({
                          value: d.pnl,
                          time: d.time
                        })),
                        smooth: true,
                        symbol: 'none',
                        lineStyle: { color: '#3b82f6', width: 2 }
                      }]
                    }} height="100%" />
                  </div>
                )}
              </motion.div>

              <div className="modal-side-panels">
                <motion.div
                  className="panel info-panel"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12, duration: 0.3 }}
                >
                  <div className="info-panel-label">Estrategias</div>
                  <div className="chips-container">
                    {topStrategies.map(([s, c]) => (
                      <motion.span
                        key={s}
                        className={`chip ${highlightStrategy === s ? 'chip-active' : ''}`}
                        onClick={() => setHighlightStrategy && setHighlightStrategy(prev => (prev === s ? '' : s))}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {s} <span className="chip-count">{c}</span>
                      </motion.span>
                    ))}
                  </div>
                </motion.div>

                <motion.div
                  className="panel info-panel"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15, duration: 0.3 }}
                >
                  <div className="info-panel-label">Mejor / Peor</div>
                  {bestTrade && (
                    <div className="trade-extreme">
                      <span className="extreme-label best">Mejor</span>
                      <span className="extreme-value" style={{ color: 'var(--profit)' }}>
                        {fmtCurrency(Number(bestTrade.netProfit || 0))}
                      </span>
                    </div>
                  )}
                  {worstTrade && (
                    <div className="trade-extreme">
                      <span className="extreme-label worst">Peor</span>
                      <span className="extreme-value" style={{ color: 'var(--loss)' }}>
                        {fmtCurrency(Number(worstTrade.netProfit || 0))}
                      </span>
                    </div>
                  )}
                </motion.div>
              </div>
            </div>

            <motion.div
              className="panel trades-list-panel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.3 }}
            >
              <div className="trades-list-header">
                <span className="trades-list-title">Operaciones ({items.length})</span>
                <motion.button
                  className="btn-toggle-view"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsCompact(!isCompact)}
                >
                  {isCompact ? 'Expandir' : 'Compactar'}
                </motion.button>
              </div>
              <div className="trades-list-body">
                <table className="table trades-table">
                  <thead>
                    <tr>
                      <th>Símbolo</th>
                      <th>Estrategia</th>
                      <th>Tipo</th>
                      <th>Hora</th>
                      <th>P/L</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.slice(0, isCompact ? 10 : items.length).map((t, idx) => (
                      <motion.tr
                        key={t.ticket || idx}
                        className={(highlightStrategy && t.strategy === highlightStrategy) ? 'row-highlight' : ''}
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.02, duration: 0.2 }}
                        whileHover={{ backgroundColor: 'var(--hover)' }}
                      >
                        <td>
                          <span className="symbol-text">{t.symbol}</span>
                          <span className="ticket-text">#{t.ticket}</span>
                        </td>
                        <td className="strategy-text">{t.strategy}</td>
                        <td>
                          <span className={`chip-operation ${t.operationType === 'buy' ? 'buy' : 'sell'}`}>
                            {t.operationType === 'buy' ? 'BUY' : 'SELL'}
                          </span>
                        </td>
                        <td className="time-text">
                          {t.closeTime ? format(t.closeTime, 'HH:mm') : '-'}
                        </td>
                        <td className="pnl-text" style={{ color: Number(t.netProfit || 0) >= 0 ? 'var(--profit)' : 'var(--loss)' }}>
                          {fmtCurrency(Number(t.netProfit || 0))}
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
                {isCompact && items.length > 10 && (
                  <div className="trades-list-footer">
                    <motion.button
                      className="btn-text-action"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setIsCompact(false)}
                    >
                      Ver {items.length - 10} más
                    </motion.button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
