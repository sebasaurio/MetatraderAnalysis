import { useMemo } from 'react'
import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { motion, AnimatePresence } from 'framer-motion'
import { Box, Flex, Text, Button, Badge, VStack, HStack } from '@chakra-ui/react'
import { BaseEChart } from '../charts/BaseEChart'
import { fmtCurrency, buildDayHistogram, buildSparklineData } from './utils'
import { FiChevronLeft, FiChevronRight, FiFilter, FiX } from 'react-icons/fi'
import { FiClock, FiTrendingUp, FiActivity, FiLayers } from 'react-icons/fi'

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

function MetricBox({ label, value, color }) {
  return (
    <Box
      bg="var(--surface)"
      border="1px solid var(--border)"
      borderRadius="10px"
      p={3}
      flex="1"
      minW="90px"
    >
      <Text fontSize="10px" fontWeight="700" color="var(--muted)" textTransform="uppercase" mb={1}>
        {label}
      </Text>
      <Text fontSize="lg" fontWeight="800" color={color || 'var(--text)'} fontFamily="mono">
        {value}
      </Text>
    </Box>
  )
}

function TradeRow({ trade, isHighlighted, onToggleStrategy }) {
  const pnl = Number(trade.netProfit || 0)
  const side = (trade.operationType || trade.side || 'buy').toLowerCase()
  const time = trade.closeTime ? format(trade.closeTime, 'HH:mm') : trade.openTime ? format(trade.openTime, 'HH:mm') : '—'
  const strategy = trade.strategy || '—'
  const strategyName = strategy.split('[')[0].trim()

  return (
    <Box
      p={3}
      borderBottom="1px solid var(--border)"
      cursor="pointer"
      _hover={{ bg: 'rgba(99,102,241,0.08)' }}
      bg={isHighlighted ? 'rgba(99,102,241,0.12)' : 'transparent'}
      transition="background 0.15s"
      onClick={() => onToggleStrategy(strategy)}
    >
      <Flex justify="space-between" align="center">
        <HStack gap={3}>
          <Box
            w={2}
            h={2}
            borderRadius="full"
            bg={pnl >= 0 ? 'var(--profit)' : 'var(--loss)'}
          />
          <Box>
            <Text fontWeight="700" fontSize="14px">{trade.symbol || '—'}</Text>
            <HStack gap={2}>
              <Badge
                size="sm"
                bg={side === 'buy' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'}
                color={side === 'buy' ? '#4ade80' : '#ef4444'}
                fontSize="10px"
                fontWeight="700"
                px={2}
                borderRadius="4px"
              >
                {side.toUpperCase()}
              </Badge>
              <Text fontSize="11px" color="var(--muted)">{strategyName}</Text>
            </HStack>
          </Box>
        </HStack>
        <VStack align="flex-end" gap={0}>
          <Text
            fontWeight="700"
            fontSize="14px"
            color={pnl >= 0 ? 'var(--profit)' : 'var(--loss)'}
            fontFamily="mono"
          >
            {pnl >= 0 ? '+' : ''}{fmtCurrency(pnl)}
          </Text>
          <Text fontSize="11px" color="var(--muted)">{time}</Text>
        </VStack>
      </Flex>
    </Box>
  )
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

  const stats = useMemo(() => {
    const wins = items.filter(t => Number(t.netProfit || 0) > 0)
    const losses = items.filter(t => Number(t.netProfit || 0) < 0)
    const totalNet = items.reduce((a, b) => a + Number(b.netProfit || 0), 0)
    const winRate = total ? wins.length / total : 0
    const sumWins = wins.reduce((a, b) => a + Number(b.netProfit || 0), 0)
    const sumLosses = losses.reduce((a, b) => a + Number(b.netProfit || 0), 0)
    const profitFactor = losses.length ? sumWins / Math.abs(sumLosses) : Infinity
    const bestTrade = items.reduce((best, t) => (best == null || Number(t.netProfit || 0) > Number(best.netProfit || 0)) ? t : best, null)
    const worstTrade = items.reduce((worst, t) => (worst == null || Number(t.netProfit || 0) < Number(worst.netProfit || 0)) ? t : worst, null)
    const topStrategies = [...new Set(items.map(t => t.strategy || '—'))].slice(0, 6)
    const totalLots = items.reduce((a, b) => a + Number(b.lots || 0), 0)
    const totalFees = items.reduce((a, b) => a + Number(b.commission || 0) + Number(b.swap || 0), 0)
    const avgPnL = total ? totalNet / total : 0
    const pnlStdDev = total > 1 ? Math.sqrt(items.reduce((acc, t) => acc + Math.pow(Number(t.netProfit || 0) - avgPnL, 2), 0) / (total - 1)) : 0

    return {
      wins: wins.length,
      losses: losses.length,
      totalNet,
      winRate,
      profitFactor,
      bestTrade,
      worstTrade,
      topStrategies,
      totalLots,
      totalFees,
      avgPnL,
      pnlStdDev
    }
  }, [items, total])

  const pnlValue = Number(detailEvent.resource?.pnl || 0)
  const pnlColor = pnlValue >= 0 ? 'var(--profit)' : 'var(--loss)'

  const histogramData = useMemo(() => buildDayHistogram(items), [items])
  const sparklineData = useMemo(() => buildSparklineData(items), [items])

  const durationData = useMemo(() => {
    return items
      .map(t => {
        const dh = Number(t.durationHours || 0)
        const dur = (dh > 0 && Number.isFinite(dh)) ? dh :
          (t.openTime && t.closeTime && t.openTime.getTime && t.closeTime.getTime)
            ? Math.max(0, (t.closeTime.getTime() - t.openTime.getTime()) / 3600000)
            : 0
        return dur
      })
      .filter(d => d > 0)
      .sort((a, b) => a - b)
  }, [items])

  const durationBins = useMemo(() => {
    if (!durationData.length) return []
    const min = durationData[0]
    const max = durationData[durationData.length - 1]
    const binCount = 6
    const step = Math.max(0.1, (max - min) / binCount)
    const bins = Array.from({ length: binCount }, (_, i) => ({
      start: min + i * step,
      end: min + (i + 1) * step,
      label: `${(min + i * step).toFixed(1)}h`,
      count: 0
    }))
    durationData.forEach(d => {
      let idx = Math.floor((d - min) / step)
      if (idx >= bins.length) idx = bins.length - 1
      if (idx < 0) idx = 0
      bins[idx].count++
    })
    return bins
  }, [durationData])

  const avgDuration = durationData.length ? durationData.reduce((a, b) => a + b, 0) / durationData.length : 0

  // Hourly activity distribution
  const hourlyData = useMemo(() => {
    const hours = {}
    for (let h = 0; h < 24; h++) hours[h] = 0
    items.forEach(t => {
      const time = t.closeTime || t.openTime
      if (time && time.getHours) {
        hours[time.getHours()]++
      }
    })
    const labels = ['00', '03', '06', '09', '12', '15', '18', '21']
    const data = labels.map((_, i) => {
      const base = i * 3
      return { label: labels[i], count: (hours[base] || 0) + (hours[base + 1] || 0) + (hours[base + 2] || 0) }
    })
    return data
  }, [items])

  // Cumulative intraday P&L
  const cumulativeData = useMemo(() => {
    const sorted = [...items].sort((a, b) => {
      const ta = a.closeTime || a.openTime
      const tb = b.closeTime || b.openTime
      return (ta && tb) ? ta - tb : 0
    })
    let cum = 0
    return sorted.map((t, i) => {
      cum += Number(t.netProfit || 0)
      const time = t.closeTime || t.openTime
      return { idx: i, pnl: cum, time }
    })
  }, [items])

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
          {/* Compact Header */}
          <Flex
            className="modal-header"
            justify="space-between"
            align="center"
            px={5}
            py={4}
            borderBottom="1px solid var(--border)"
            bg="var(--surface)"
          >
            <HStack gap={4}>
              {onNavigateDay && (
                <HStack gap={1}>
                  <Button size="xs" variant="ghost" onClick={() => onNavigateDay(-1)}>
                    <FiChevronLeft />
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => onNavigateDay(1)}>
                    <FiChevronRight />
                  </Button>
                </HStack>
              )}
              <Box>
                <Text fontSize="xl" fontWeight="800" color="var(--text)">
                  {format(detailEvent.start, "EEEE, d 'de' MMMM", { locale: esLocale })}
                </Text>
                <HStack gap={3} fontSize="13px" color="var(--muted)">
                  <Text>{total} trades</Text>
                  <Text>·</Text>
                  <Text>{(stats.winRate * 100).toFixed(0)}% Win Rate</Text>
                  <Text>·</Text>
                  <Text>{stats.wins}w / {stats.losses}l</Text>
                </HStack>
              </Box>
            </HStack>

            <HStack gap={4}>
              <Box textAlign="right">
                <Text fontSize="12px" color="var(--muted)" mb={0}>PnL del día</Text>
                <Text fontSize="2xl" fontWeight="800" color={pnlColor} fontFamily="mono">
                  {pnlValue >= 0 ? '+' : ''}{fmtCurrency(pnlValue)}
                </Text>
              </Box>

              <HStack gap={2}>
                {onFilterByDate && (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<FiFilter size={14} />}
                    onClick={() => {
                      const ds = format(detailEvent.start, 'yyyy-MM-dd')
                      onFilterByDate(ds)
                      onClose()
                    }}
                  >
                    Filtrar
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={onClose}>
                  <FiX size={18} />
                </Button>
              </HStack>
            </HStack>
          </Flex>

          {/* Body */}
          <Box className="modal-body" p={5} overflowY="auto">
            {/* Top Stats Row */}
            <HStack gap={3} mb={5}>
              <MetricBox label="Profit Factor" value={Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'} />
              <MetricBox
                label="Mejor Trade"
                value={stats.bestTrade ? fmtCurrency(Number(stats.bestTrade.netProfit || 0)) : '—'}
                color="var(--profit)"
              />
              <MetricBox
                label="Peor Trade"
                value={stats.worstTrade ? fmtCurrency(Number(stats.worstTrade.netProfit || 0)) : '—'}
                color={Number(stats.worstTrade?.netProfit || 0) < 0 ? 'var(--loss)' : 'var(--text)'}
              />
            </HStack>

            {/* Main Content - Two Columns */}
            <Flex gap={5}>
              {/* Left: Trades List */}
              <Box flex="1" bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" overflow="hidden">
                <Flex justify="space-between" align="center" p={3} borderBottom="1px solid var(--border)">
                  <Text fontSize="13px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                    Operaciones
                  </Text>
                  <Button size="xs" variant="ghost" onClick={() => setIsCompact(!isCompact)}>
                    {isCompact ? `Ver ${Math.min(10, items.length)}` : 'Compactar'}
                  </Button>
                </Flex>
                <Box maxH="400px" overflowY="auto">
                  {items.slice(0, isCompact ? 10 : items.length).map((t, idx) => (
                    <TradeRow
                      key={t.ticket || idx}
                      trade={t}
                      isHighlighted={highlightStrategy && t.strategy === highlightStrategy}
                      onToggleStrategy={(str) => setHighlightStrategy && setHighlightStrategy(prev => prev === str ? '' : str)}
                    />
                  ))}
                </Box>
                {isCompact && items.length > 10 && (
                  <Box p={2} textAlign="center" borderTop="1px solid var(--border)">
                    <Button size="sm" variant="ghost" onClick={() => setIsCompact(false)}>
                      Ver {items.length - 10} más
                    </Button>
                  </Box>
                )}
              </Box>

              {/* Right: Chart + Stats */}
              <VStack w="280px" gap={4} align="stretch">
                {/* Chart Toggle */}
                <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                  <Flex justify="space-between" align="center" mb={3}>
                    <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                      Distribución
                    </Text>
                    <HStack gap={1}>
                      {['hist', 'spark'].map(m => (
                        <Button
                          key={m}
                          size="xs"
                          variant={chartMode === m ? 'solid' : 'outline'}
                          colorScheme="blue"
                          onClick={() => setChartMode && setChartMode(m)}
                        >
                          {m === 'hist' ? 'Bars' : 'Curve'}
                        </Button>
                      ))}
                    </HStack>
                  </Flex>
                  <Box h="120px">
                    {chartMode === 'hist' ? (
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
                        grid: { top: 4, right: 4, bottom: 0, left: 4, containLabel: false },
                        xAxis: { type: 'category', show: false, data: histogramData.map(d => d.bin) },
                        yAxis: { type: 'value', show: false },
                        series: [{
                          type: 'bar',
                          data: histogramData.map(d => ({
                            value: d.count,
                            start: d.start,
                            end: d.end,
                            itemStyle: { color: d.center >= 0 ? '#10b981' : '#ef4444' }
                          })),
                          barMaxWidth: 14
                        }]
                      }} height="100%" />
                    ) : (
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
                        grid: { top: 4, right: 4, bottom: 0, left: 4, containLabel: false },
                        xAxis: { type: 'category', show: false, data: sparklineData.map(d => d.idx) },
                        yAxis: { type: 'value', show: false },
                        series: [{
                          type: 'line',
                          data: sparklineData.map(d => ({ value: d.pnl, time: d.time })),
                          smooth: true,
                          symbol: 'none',
                          lineStyle: { color: '#3b82f6', width: 2 },
                          areaStyle: { color: 'rgba(59,130,246,0.2)' }
                        }]
                      }} height="100%" />
                    )}
                  </Box>
                </Box>

                {/* Strategies */}
                {stats.topStrategies.length > 0 && (
                  <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                    <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase" mb={3}>
                      Estrategias
                    </Text>
                    <Flex gap={2} flexWrap="wrap">
                      {stats.topStrategies.map(s => (
                        <Badge
                          key={s}
                          cursor="pointer"
                          px={2}
                          py={1}
                          borderRadius="6px"
                          bg={highlightStrategy === s ? 'blue.600' : 'var(--surface)'}
                          color={highlightStrategy === s ? 'white' : 'var(--text)'}
                          border="1px solid var(--border)"
                          _hover={{ borderColor: 'var(--accent)' }}
                          onClick={() => setHighlightStrategy && setHighlightStrategy(prev => prev === s ? '' : s)}
                        >
                          {s.split('[')[0].trim()}
                        </Badge>
                      ))}
                    </Flex>
                  </Box>
                )}

                {/* Duration Distribution */}
                {durationData.length > 0 && (
                  <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                    <Flex justify="space-between" align="center" mb={3}>
                      <HStack gap={2}>
                        <FiClock size={14} color="var(--muted)" />
                        <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                          Duración
                        </Text>
                      </HStack>
                      <Text fontSize="12px" color="var(--accent)" fontWeight="600">
                        avg: {avgDuration.toFixed(1)}h
                      </Text>
                    </Flex>
                    <Box h="100px">
                      <BaseEChart option={{
                        tooltip: {
                          trigger: 'axis',
                          backgroundColor: 'var(--panel)',
                          borderColor: 'var(--border)',
                          textStyle: { color: 'var(--text)' },
                          formatter: (params) => {
                            const d = params[0].data
                            return `${d.label}<br/>${d.count} trades`
                          }
                        },
                        grid: { top: 8, right: 8, bottom: 0, left: 8 },
                        xAxis: {
                          type: 'category',
                          data: durationBins.map(d => d.label),
                          axisLabel: { color: '#64748b', fontSize: 10 },
                          axisLine: { lineStyle: { color: 'var(--border)' } }
                        },
                        yAxis: {
                          type: 'value',
                          show: false
                        },
                        series: [{
                          type: 'bar',
                          data: durationBins.map(d => ({ value: d.count, label: d.label, count: d.count })),
                          barMaxWidth: 32,
                          itemStyle: {
                            color: (params) => {
                              const idx = params.dataIndex
                              const colors = ['#3b82f6', '#60a5fa', '#93c5fd', '#93c5fd', '#60a5fa', '#3b82f6']
                              return colors[idx % colors.length]
                            },
                            borderRadius: [4, 4, 0, 0]
                          }
                        }]
                      }} height="100%" />
                    </Box>
                  </Box>
                )}

                {/* Symbol Breakdown */}
                {(() => {
                  const bySymbol = items.reduce((m, t) => {
                    const k = t.symbol || '—'
                    m.set(k, (m.get(k) || 0) + 1)
                    return m
                  }, new Map())
                  const topSymbols = Array.from(bySymbol.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4)
                  if (topSymbols.length < 2) return null
                  return (
                    <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                      <Flex gap={2} align="center" mb={3}>
                        <FiTrendingUp size={14} color="var(--muted)" />
                        <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                          Símbolos
                        </Text>
                      </Flex>
                      <VStack gap={2} align="stretch">
                        {topSymbols.map(([sym, count]) => (
                          <Flex key={sym} justify="space-between" align="center">
                            <Text fontSize="12px" color="var(--text)" fontWeight="600">{sym}</Text>
                            <Badge bg="var(--surface)" color="var(--muted)" fontSize="11px">{count}</Badge>
                          </Flex>
                        ))}
                      </VStack>
                    </Box>
                  )
                })()}

                {/* Hourly Activity */}
                {hourlyData.some(h => h.count > 0) && (
                  <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                    <Flex gap={2} align="center" mb={3}>
                      <FiActivity size={14} color="var(--muted)" />
                      <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                        Actividad
                      </Text>
                    </Flex>
                    <Box h="80px">
                      <BaseEChart option={{
                        tooltip: { trigger: 'axis', backgroundColor: 'var(--panel)', borderColor: 'var(--border)', textStyle: { color: 'var(--text)' } },
                        grid: { top: 4, right: 4, bottom: 0, left: 4 },
                        xAxis: { type: 'category', data: hourlyData.map(d => d.label), axisLabel: { color: '#64748b', fontSize: 10 }, axisLine: { lineStyle: { color: 'var(--border)' } }, splitLine: { show: false } },
                        yAxis: { type: 'value', show: false },
                        series: [{
                          type: 'bar',
                          data: hourlyData.map(d => d.count),
                          barMaxWidth: 20,
                          itemStyle: { color: '#8b5cf6', borderRadius: [3, 3, 0, 0] }
                        }]
                      }} height="100%" />
                    </Box>
                  </Box>
                )}

                {/* Cumulative Intraday P&L */}
                {cumulativeData.length > 2 && (
                  <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                    <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase" mb={3}>
                      P&L Acumulado
                    </Text>
                    <Box h="80px">
                      <BaseEChart option={{
                        tooltip: {
                          trigger: 'axis',
                          backgroundColor: 'var(--panel)',
                          borderColor: 'var(--border)',
                          textStyle: { color: 'var(--text)' },
                          formatter: (p) => `${fmtCurrency(p[0].value)}`
                        },
                        grid: { top: 4, right: 4, bottom: 0, left: 4 },
                        xAxis: { type: 'category', show: false, data: cumulativeData.map(d => d.idx) },
                        yAxis: { type: 'value', show: false },
                        series: [{
                          type: 'line',
                          data: cumulativeData.map(d => d.pnl),
                          smooth: true,
                          symbol: 'none',
                          lineStyle: { color: '#10b981', width: 2 },
                          areaStyle: { color: cumulativeData[cumulativeData.length - 1].pnl >= 0 ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)' }
                        }]
                      }} height="100%" />
                    </Box>
                  </Box>
                )}

                {/* Volume & Fees */}
                {stats.totalLots > 0 && (
                  <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                    <Flex gap={2} align="center" mb={2}>
                      <FiLayers size={14} color="var(--muted)" />
                      <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                        Volumen
                      </Text>
                    </Flex>
                    <HStack gap={4}>
                      <Box>
                        <Text fontSize="10px" color="var(--muted)">Lotes</Text>
                        <Text fontSize="15px" fontWeight="700" fontFamily="mono">{stats.totalLots.toFixed(2)}</Text>
                      </Box>
                      {stats.totalFees > 0 && (
                        <Box>
                          <Text fontSize="10px" color="var(--muted)">Fees</Text>
                          <Text fontSize="15px" fontWeight="700" fontFamily="mono" color="var(--loss)">{fmtCurrency(stats.totalFees)}</Text>
                        </Box>
                      )}
                    </HStack>
                  </Box>
                )}

                {/* Comments highlight */}
                {(() => {
                  const withComments = items.filter(t => t.comment && String(t.comment).trim())
                  if (!withComments.length) return null
                  return (
                    <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                      <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase" mb={2}>
                        Notas ({withComments.length})
                      </Text>
                      <VStack gap={1} align="stretch">
                        {withComments.slice(0, 3).map((t, i) => (
                          <Text key={i} fontSize="11px" color="var(--text)" bg="var(--surface)" p={2} borderRadius="6px">
                            {String(t.comment).replace(/\[.*?\]/g, '').trim()}
                          </Text>
                        ))}
                        {withComments.length > 3 && (
                          <Text fontSize="10px" color="var(--muted)">+{withComments.length - 3} más</Text>
                        )}
                      </VStack>
                    </Box>
                  )
                })()}
              </VStack>
            </Flex>
          </Box>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}