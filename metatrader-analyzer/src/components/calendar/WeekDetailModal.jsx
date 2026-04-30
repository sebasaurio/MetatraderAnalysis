import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Box, 
  Flex, 
  Text, 
  NativeSelect, 
  SimpleGrid, 
  Badge,
  HStack,
  ButtonGroup,
  Button
} from '@chakra-ui/react'
import { fmtCurrency, buildDayHistogram, buildSparklineData, buildWeekDailyPnl, buildWeekDailyStack } from './utils'
import { COLORS } from '../../shared/constants/colors'
import { useMemo } from 'react'
import { BaseEChart } from '../charts/BaseEChart'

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

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1
    }
  }
}

const fadeInUp = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2 } }
}

export default function WeekDetailModal({
  weekDetail,
  onClose,
  weekFilter,
  setWeekFilter,
  weekChartMode,
  setWeekChartMode,
  weekStackMode,
  setWeekStackMode,
  isWeekCompact,
  setIsWeekCompact,
}) {
  const filteredTrades = useMemo(() => {
    if (!weekDetail?.items) return []
    return weekDetail.items.filter(t => 
      (!weekFilter?.symbol || t.symbol === weekFilter.symbol) && 
      (!weekFilter?.strategy || t.strategy === weekFilter.strategy)
    )
  }, [weekDetail, weekFilter])

  const metrics = useMemo(() => {
    if (!filteredTrades.length) return null
    const wins = filteredTrades.filter(t => (t.netProfit || 0) > 0)
    const losses = filteredTrades.filter(t => (t.netProfit || 0) < 0)
    const totalPnl = filteredTrades.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    const totalWins = wins.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    const totalLosses = losses.reduce((acc, t) => acc + (t.netProfit || 0), 0)
    
    const winRate = filteredTrades.length ? wins.length / filteredTrades.length : 0
    const profitFactor = Math.abs(totalLosses) > 0 ? totalWins / Math.abs(totalLosses) : Infinity
    const avgWin = wins.length ? totalWins / wins.length : 0
    const avgLoss = losses.length ? totalLosses / losses.length : 0
    const largestWin = wins.length ? Math.max(...wins.map(t => t.netProfit || 0)) : 0
    const largestLoss = losses.length ? Math.min(...losses.map(t => t.netProfit || 0)) : 0
    const expectancy = filteredTrades.length ? totalPnl / filteredTrades.length : 0

    return {
      totalPnl,
      winRate,
      profitFactor,
      avgWin,
      avgLoss,
      largestWin,
      largestLoss,
      expectancy,
      count: filteredTrades.length
    }
  }, [filteredTrades])

  const symbols = useMemo(() => Array.from(new Set((weekDetail?.items || []).map(t => t.symbol).filter(Boolean))), [weekDetail])
  const strategies = useMemo(() => Array.from(new Set((weekDetail?.items || []).map(t => t.strategy).filter(Boolean))), [weekDetail])

  if (!weekDetail) return null

  const isPositive = metrics?.totalPnl >= 0

  return (
    <AnimatePresence>
      {weekDetail && (
        <motion.div
          className="modal-overlay"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
        >
          <motion.div
            className="modal-week-detail"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div 
              className="modal-header"
              variants={fadeInUp}
              initial="hidden"
              animate="visible"
            >
              <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
                <Box>
                  <Text className="modal-title">
                    Semana {weekDetail.index} · {format(weekDetail.start, 'dd MMM', { locale: esLocale })} – {format(weekDetail.end, 'dd MMM', { locale: esLocale })}
                  </Text>
                  <Text className="modal-subtitle">
                    {metrics?.count || 0} operaciones · {weekDetail.days} días activos
                  </Text>
                </Box>
                <Badge 
                  className={isPositive ? 'badge-positive' : 'badge-negative'}
                >
                  {metrics ? fmtCurrency(metrics.totalPnl) : '$0.00'}
                </Badge>
              </Flex>
              <button className="modal-close-btn" onClick={onClose} aria-label="Cerrar">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M15 5L5 15M5 5l10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </motion.div>

            <motion.div 
              className="modal-body"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              <motion.div className="filters-row" variants={fadeInUp}>
                <Box className="filter-group">
                  <Text className="filter-label">Símbolo</Text>
                  <NativeSelect.Root className="filter-select" size="sm">
                    <NativeSelect.Field
                      value={weekFilter?.symbol || ''} 
                      onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter||{}), symbol: e.target.value })}
                    >
                      <option value="">Todos</option>
                      {symbols.map(s => <option key={s} value={s}>{s}</option>)}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Box>
                <Box className="filter-group">
                  <Text className="filter-label">Estrategia</Text>
                  <NativeSelect.Root className="filter-select" size="sm">
                    <NativeSelect.Field
                      value={weekFilter?.strategy || ''} 
                      onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter||{}), strategy: e.target.value })}
                    >
                      <option value="">Todas</option>
                      {strategies.map(s => <option key={s} value={s}>{s}</option>)}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Box>
              </motion.div>

              {metrics && (
                <motion.div className="metrics-grid" variants={fadeInUp}>
                  <Box className="metric-card glass-card">
                    <Text className="metric-label">Win Rate</Text>
                    <Text className="metric-value">{(metrics.winRate * 100).toFixed(1)}%</Text>
                    <Text className={isPositive ? 'metric-subtitle-positive' : 'metric-subtitle-negative'}>
                      Exp: {fmtCurrency(metrics.expectancy)}
                    </Text>
                  </Box>
                  <Box className="metric-card glass-card">
                    <Text className="metric-label">Profit Factor</Text>
                    <Text className="metric-value">{isFinite(metrics.profitFactor) ? metrics.profitFactor.toFixed(2) : '∞'}</Text>
                  </Box>
                  <Box className="metric-card glass-card">
                    <Text className="metric-label">Avg Win / Loss</Text>
                    <HStack gap={2}>
                      <Text className="metric-value-positive">{fmtCurrency(metrics.avgWin)}</Text>
                      <Text className="metric-divider">/</Text>
                      <Text className="metric-value-negative">{fmtCurrency(metrics.avgLoss)}</Text>
                    </HStack>
                  </Box>
                  <Box className="metric-card glass-card">
                    <Text className="metric-label">Best / Worst</Text>
                    <HStack gap={2}>
                      <Text className="metric-value-positive">{fmtCurrency(metrics.largestWin)}</Text>
                      <Text className="metric-divider">/</Text>
                      <Text className="metric-value-negative">{fmtCurrency(metrics.largestLoss)}</Text>
                    </HStack>
                  </Box>
                </motion.div>
              )}

              <motion.div className="chart-panel glass-card" variants={fadeInUp}>
                <Flex justify="space-between" align="center" mb={4} wrap="wrap" gap={2}>
                  <Text className="section-title">Distribución Semanal</Text>
                  <ButtonGroup size="xs" isAttached variant="outline" className="chart-toggle-group">
                    <Button 
                      onClick={() => setWeekChartMode && setWeekChartMode('hist')} 
                      className={weekChartMode==='hist' ? 'active' : ''}
                    >
                      Histograma
                    </Button>
                    <Button 
                      onClick={() => setWeekChartMode && setWeekChartMode('spark')} 
                      className={weekChartMode==='spark' ? 'active' : ''}
                    >
                      Sparkline
                    </Button>
                    <Button 
                      onClick={() => setWeekChartMode && setWeekChartMode('daily')} 
                      className={weekChartMode==='daily' ? 'active' : ''}
                    >
                      P/L por día
                    </Button>
                  </ButtonGroup>
                </Flex>

                <Box height="200px" width="100%">
                  {weekChartMode === 'hist' ? (
                    <BaseEChart option={{
                        tooltip: {
                            trigger: 'item',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' },
                            formatter: (params) => {
                                const d = params.data;
                                return `${fmtCurrency(d.start)} – ${fmtCurrency(d.end)}<br/>${d.value} Trades`;
                            }
                        },
                        grid: { top: 10, right: 10, bottom: 10, left: 10, containLabel: false },
                        xAxis: { type: 'category', show: false, data: buildDayHistogram(filteredTrades).map(d => d.bin) },
                        yAxis: { type: 'value', show: false },
                        series: [{
                            type: 'bar',
                            data: buildDayHistogram(filteredTrades).map(d => ({
                                value: d.count,
                                start: d.start,
                                end: d.end,
                                itemStyle: { color: d.center >= 0 ? 'var(--positive)' : 'var(--negative)' }
                            })),
                            barMaxWidth: 20
                        }]
                    }} height="100%" />
                  ) : weekChartMode === 'spark' ? (
                    <BaseEChart option={{
                        tooltip: {
                            trigger: 'axis',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' },
                            formatter: (params) => {
                                const p = params[0];
                                return `${format(p.data.time, 'dd/MM HH:mm')}<br/>${fmtCurrency(p.value)} P/L`;
                            }
                        },
                        grid: { top: 10, right: 10, bottom: 10, left: 10, containLabel: false },
                        xAxis: { type: 'category', show: false, data: buildSparklineData(filteredTrades).map(d => d.idx) },
                        yAxis: { type: 'value', show: false },
                        series: [{
                            type: 'line',
                            data: buildSparklineData(filteredTrades).map(d => ({
                                value: d.pnl,
                                time: d.time
                            })),
                            smooth: true,
                            symbol: 'none',
                            lineStyle: { color: 'var(--accent)', width: 2 }
                        }]
                    }} height="100%" />
                  ) : (
                    <>
                       {weekChartMode === 'daily' && (
                        <Flex justify="flex-end" mb={2}>
                           <HStack spacing={2}>
                              <Text className="filter-label">Apilar por:</Text>
                              <ButtonGroup size="xs" isAttached variant="outline" className="chart-toggle-group">
                                <Button onClick={() => setWeekStackMode('none')} className={weekStackMode==='none' ? 'active' : ''}>Ninguno</Button>
                                <Button onClick={() => setWeekStackMode('symbol')} className={weekStackMode==='symbol' ? 'active' : ''}>Símbolo</Button>
                                <Button onClick={() => setWeekStackMode('strategy')} className={weekStackMode==='strategy' ? 'active' : ''}>Estrategia</Button>
                              </ButtonGroup>
                           </HStack>
                        </Flex>
                       )}
                       <BaseEChart option={{
                            tooltip: {
                                trigger: 'axis',
                                backgroundColor: 'var(--panel)',
                                borderColor: 'var(--border)',
                                textStyle: { color: 'var(--text)' },
                                valueFormatter: (value) => fmtCurrency(value)
                            },
                            legend: { show: weekStackMode !== 'none', textStyle: { color: 'var(--text)' }, bottom: 0 },
                            grid: { top: 10, right: 10, bottom: 30, left: 10, containLabel: true },
                            xAxis: { 
                                type: 'category', 
                                data: (weekStackMode==='none' ? buildWeekDailyPnl(filteredTrades) : buildWeekDailyStack(filteredTrades, weekStackMode).data).map(d => d.label),
                                axisLabel: { color: 'var(--muted)', fontSize: 12 }
                            },
                            yAxis: { 
                                type: 'value',
                                axisLabel: { color: 'var(--muted)', fontSize: 12, formatter: (v) => fmtCurrency(v, 0) },
                                splitLine: { lineStyle: { color: 'var(--border)' } }
                            },
                            series: weekStackMode !== 'none' ? 
                                buildWeekDailyStack(filteredTrades, weekStackMode).categories.map((c, idx) => ({
                                    name: c,
                                    type: 'bar',
                                    stack: 'pnl',
                                    data: buildWeekDailyStack(filteredTrades, weekStackMode).data.map(d => d[c] || 0),
                                    itemStyle: { color: COLORS[idx % COLORS.length] }
                                }))
                                :
                                [{
                                    type: 'bar',
                                    data: buildWeekDailyPnl(filteredTrades).map(d => ({
                                        value: d.pnl,
                                        itemStyle: { color: d.pnl >= 0 ? 'var(--positive)' : 'var(--negative)' }
                                    })),
                                    barMaxWidth: 40
                                }]
                       }} height="100%" />
                    </>
                  )}
                </Box>
              </motion.div>

              <motion.div className="trades-list-panel" variants={fadeInUp}>
                <Flex justify="space-between" align="center" mb={4}>
                  <HStack>
                    <Text className="section-title">Detalle de Operaciones</Text>
                    <Badge className="badge-info">{filteredTrades.length}</Badge>
                  </HStack>
                  
                  {filteredTrades.length > 10 && (
                    <Button 
                      size="xs" 
                      onClick={() => setIsWeekCompact(!isWeekCompact)}
                      variant="ghost"
                      className="btn-ghost"
                    >
                      {isWeekCompact ? 'Ver Todos' : 'Compactar'}
                    </Button>
                  )}
                </Flex>

                <Box className="table-container glass-card">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Símbolo</th>
                        <th>Estrategia</th>
                        <th>Apertura</th>
                        <th>Cierre</th>
                        <th className="numeric">P/L</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTrades.slice(0, isWeekCompact ? 10 : filteredTrades.length).map((t, idx) => (
                        <tr key={t.ticket || idx} className="table-row-hover">
                          <td className="cell-symbol">{t.symbol}</td>
                          <td className="cell-strategy">{t.strategy}</td>
                          <td className="cell-time">{t.openTime ? format(t.openTime, 'dd/MM HH:mm') : ''}</td>
                          <td className="cell-time">{t.closeTime ? format(t.closeTime, 'dd/MM HH:mm') : ''}</td>
                          <td className={Number(t.netProfit || 0) >= 0 ? 'cell-pnl-positive numeric' : 'cell-pnl-negative numeric'}>
                            {fmtCurrency(Number(t.netProfit || 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
                {isWeekCompact && filteredTrades.length > 10 && (
                  <Text className="table-footer-text">
                    Mostrando 10 de {filteredTrades.length} operaciones
                  </Text>
                )}
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}