import { useMemo } from 'react'
import { format } from 'date-fns'
import esLocale from 'date-fns/locale/es'
import { motion, AnimatePresence } from 'framer-motion'
import { Box, Flex, Text, Button, Badge, VStack, HStack } from '@chakra-ui/react'
import { BaseEChart } from '../charts/BaseEChart'
import { fmtCurrency, buildDayHistogram, buildSparklineData, buildWeekDailyPnl, buildWeekDailyStack } from './utils'
import { COLORS } from '../../shared/constants/colors'
import { FiChevronLeft, FiChevronRight, FiFilter, FiX, FiClock, FiTrendingUp, FiActivity, FiLayers } from 'react-icons/fi'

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
  const time = trade.closeTime ? format(trade.closeTime, 'dd/MM HH:mm') : '—'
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
      onClick={() => onToggleStrategy && onToggleStrategy(strategy)}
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
  onNavigateWeek,
}) {
  const filteredTrades = useMemo(() => {
    if (!weekDetail?.items) return []
    return weekDetail.items.filter(t =>
      (!weekFilter?.symbol || t.symbol === weekFilter.symbol) &&
      (!weekFilter?.strategy || t.strategy === weekFilter.strategy)
    )
  }, [weekDetail, weekFilter])

  const stats = useMemo(() => {
    if (!filteredTrades.length) return null
    const wins = filteredTrades.filter(t => Number(t.netProfit || 0) > 0)
    const losses = filteredTrades.filter(t => Number(t.netProfit || 0) < 0)
    const totalNet = filteredTrades.reduce((a, b) => a + Number(b.netProfit || 0), 0)
    const winRate = filteredTrades.length ? wins.length / filteredTrades.length : 0
    const sumWins = wins.reduce((a, b) => a + Number(b.netProfit || 0), 0)
    const sumLosses = losses.reduce((a, b) => a + Number(b.netProfit || 0), 0)
    const profitFactor = losses.length ? sumWins / Math.abs(sumLosses) : Infinity
    const bestTrade = filteredTrades.reduce((best, t) => (best == null || Number(t.netProfit || 0) > Number(best.netProfit || 0)) ? t : best, null)
    const worstTrade = filteredTrades.reduce((worst, t) => (worst == null || Number(t.netProfit || 0) < Number(worst.netProfit || 0)) ? t : worst, null)
    const totalLots = filteredTrades.reduce((a, b) => a + Number(b.lots || 0), 0)
    const totalFees = filteredTrades.reduce((a, b) => a + Number(b.commission || 0) + Number(b.swap || 0), 0)
    const topStrategies = [...new Set(filteredTrades.map(t => t.strategy || '—'))].slice(0, 6)

    const durationData = filteredTrades.map(t => {
      const dh = Number(t.durationHours || 0)
      return (dh > 0 && Number.isFinite(dh)) ? dh :
        (t.openTime && t.closeTime && t.openTime.getTime && t.closeTime.getTime)
          ? Math.max(0, (t.closeTime.getTime() - t.openTime.getTime()) / 3600000)
          : 0
    }).filter(d => d > 0)
    const avgDuration = durationData.length ? durationData.reduce((a, b) => a + b, 0) / durationData.length : 0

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
      avgDuration
    }
  }, [filteredTrades])

  const symbols = useMemo(() => Array.from(new Set((weekDetail?.items || []).map(t => t.symbol).filter(Boolean))), [weekDetail])
  const strategies = useMemo(() => Array.from(new Set((weekDetail?.items || []).map(t => t.strategy).filter(Boolean))), [weekDetail])

  if (!weekDetail) return null

  const pnlValue = stats?.totalNet || 0
  const pnlColor = pnlValue >= 0 ? 'var(--profit)' : 'var(--loss)'

  const histogramData = useMemo(() => buildDayHistogram(filteredTrades), [filteredTrades])
  const sparklineData = useMemo(() => buildSparklineData(filteredTrades), [filteredTrades])
  const dailyPnlData = useMemo(() => buildWeekDailyPnl(filteredTrades), [filteredTrades])

  const durationData = useMemo(() => {
    return filteredTrades.map(t => {
      const dh = Number(t.durationHours || 0)
      return (dh > 0 && Number.isFinite(dh)) ? dh :
        (t.openTime && t.closeTime && t.openTime.getTime && t.closeTime.getTime)
          ? Math.max(0, (t.closeTime.getTime() - t.openTime.getTime()) / 3600000)
          : 0
    }).filter(d => d > 0).sort((a, b) => a - b)
  }, [filteredTrades])

  const durationBins = useMemo(() => {
    if (!durationData.length) return []
    const min = durationData[0]
    const max = durationData[durationData.length - 1]
    const binCount = 6
    const step = Math.max(0.1, (max - min) / binCount)
    return Array.from({ length: binCount }, (_, i) => ({
      label: `${(min + i * step).toFixed(1)}h`,
      count: durationData.filter(d => d >= min + i * step && d < min + (i + 1) * step).length
    }))
  }, [durationData])

  const dailyHoursData = useMemo(() => {
    const days = {}
    for (let d = 0; d < 7; d++) days[d] = 0
    filteredTrades.forEach(t => {
      const time = t.closeTime || t.openTime
      if (time && time.getDay) days[time.getDay()]++
    })
    const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
    return labels.map((label, i) => ({ label, count: days[i] }))
  }, [filteredTrades])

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
                {onNavigateWeek && (
                  <HStack gap={1}>
                    <Button size="xs" variant="ghost" onClick={() => onNavigateWeek(-1)}>
                      <FiChevronLeft />
                    </Button>
                    <Button size="xs" variant="ghost" onClick={() => onNavigateWeek(1)}>
                      <FiChevronRight />
                    </Button>
                  </HStack>
                )}
                <Box>
                  <Text fontSize="xl" fontWeight="800" color="var(--text)">
                    {format(weekDetail.start, "d MMM", { locale: esLocale })} – {format(weekDetail.end, "d MMM yyyy", { locale: esLocale })}
                  </Text>
                  <HStack gap={3} fontSize="13px" color="var(--muted)">
                    <Text>{filteredTrades.length} trades</Text>
                    <Text>·</Text>
                    <Text>{(stats?.winRate * 100).toFixed(0)}% Win Rate</Text>
                    <Text>·</Text>
                    <Text>{stats?.wins}w / {stats?.losses}l</Text>
                  </HStack>
                </Box>
              </HStack>

              <HStack gap={4}>
                <Box textAlign="right">
                  <Text fontSize="12px" color="var(--muted)" mb={0}>PnL semanal</Text>
                  <Text fontSize="2xl" fontWeight="800" color={pnlColor} fontFamily="mono">
                    {pnlValue >= 0 ? '+' : ''}{fmtCurrency(pnlValue)}
                  </Text>
                </Box>
                <Button size="sm" variant="ghost" onClick={onClose}>
                  <FiX size={18} />
                </Button>
              </HStack>
            </Flex>

            {/* Body */}
            <Box className="modal-body" p={5} overflowY="auto">
              {/* Top Stats Row */}
              <HStack gap={3} mb={5}>
                <MetricBox label="Profit Factor" value={Number.isFinite(stats?.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'} />
                <MetricBox
                  label="Mejor Trade"
                  value={stats?.bestTrade ? fmtCurrency(Number(stats.bestTrade.netProfit || 0)) : '—'}
                  color="var(--profit)"
                />
                <MetricBox
                  label="Peor Trade"
                  value={stats?.worstTrade ? fmtCurrency(Number(stats.worstTrade.netProfit || 0)) : '—'}
                  color={Number(stats?.worstTrade?.netProfit || 0) < 0 ? 'var(--loss)' : 'var(--text)'}
                />
                {stats?.avgDuration > 0 && (
                  <MetricBox label="Duración Avg" value={`${stats.avgDuration.toFixed(1)}h`} />
                )}
              </HStack>

              {/* Filters */}
              <HStack gap={3} mb={5}>
                <Box>
                  <Text fontSize="10px" color="var(--muted)" mb={1}>Símbolo</Text>
                  <Box as="select"
                    value={weekFilter?.symbol || ''}
                    onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter || {}), symbol: e.target.value })}
                    bg="var(--surface)"
                    border="1px solid var(--border)"
                    borderRadius="8px"
                    px={3}
                    py={1}
                    color="var(--text)"
                    fontSize="13px"
                  >
                    <option value="">Todos</option>
                    {symbols.map(s => <option key={s} value={s}>{s}</option>)}
                  </Box>
                </Box>
                <Box>
                  <Text fontSize="10px" color="var(--muted)" mb={1}>Estrategia</Text>
                  <Box as="select"
                    value={weekFilter?.strategy || ''}
                    onChange={(e) => setWeekFilter && setWeekFilter({ ...(weekFilter || {}), strategy: e.target.value })}
                    bg="var(--surface)"
                    border="1px solid var(--border)"
                    borderRadius="8px"
                    px={3}
                    py={1}
                    color="var(--text)"
                    fontSize="13px"
                  >
                    <option value="">Todas</option>
                    {strategies.map(s => <option key={s} value={s}>{s}</option>)}
                  </Box>
                </Box>
              </HStack>

              {/* Main Content */}
              <Flex gap={5}>
                {/* Left: Trades List */}
                <Box flex="1" bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" overflow="hidden">
                  <Flex justify="space-between" align="center" p={3} borderBottom="1px solid var(--border)">
                    <Text fontSize="13px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                      Operaciones
                    </Text>
                    <Button size="xs" variant="ghost" onClick={() => setIsWeekCompact && setIsWeekCompact(!isWeekCompact)}>
                      {isWeekCompact ? `Ver ${Math.min(10, filteredTrades.length)}` : 'Compactar'}
                    </Button>
                  </Flex>
                  <Box maxH="400px" overflowY="auto">
                    {filteredTrades.slice(0, isWeekCompact ? 10 : filteredTrades.length).map((t, idx) => (
                      <TradeRow
                        key={t.ticket || idx}
                        trade={t}
                        onToggleStrategy={(str) => setWeekFilter && setWeekFilter({ ...(weekFilter || {}), strategy: str })}
                      />
                    ))}
                  </Box>
                  {isWeekCompact && filteredTrades.length > 10 && (
                    <Box p={2} textAlign="center" borderTop="1px solid var(--border)">
                      <Button size="sm" variant="ghost" onClick={() => setIsWeekCompact && setIsWeekCompact(false)}>
                        Ver {filteredTrades.length - 10} más
                      </Button>
                    </Box>
                  )}
                </Box>

                {/* Right: Charts + Stats */}
                <VStack w="300px" gap={4} align="stretch">
                  {/* Chart Toggle */}
                  <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                    <Flex justify="space-between" align="center" mb={3}>
                      <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                        Distribución
                      </Text>
                      <HStack gap={1}>
                        {[
                          { key: 'hist', label: 'Bars' },
                          { key: 'spark', label: 'Curve' },
                          { key: 'daily', label: 'Daily' }
                        ].map(m => (
                          <Button
                            key={m.key}
                            size="xs"
                            variant={weekChartMode === m.key ? 'solid' : 'outline'}
                            colorScheme="blue"
                            onClick={() => setWeekChartMode && setWeekChartMode(m.key)}
                          >
                            {m.label}
                          </Button>
                        ))}
                      </HStack>
                    </Flex>

                    {weekChartMode === 'daily' && (
                      <Flex mb={2}>
                        <HStack gap={1}>
                          {['none', 'symbol', 'strategy'].map(m => (
                            <Button
                              key={m}
                              size="xs"
                              variant={weekStackMode === m ? 'solid' : 'outline'}
                              colorScheme="purple"
                              onClick={() => setWeekStackMode && setWeekStackMode(m)}
                            >
                              {m === 'none' ? 'Sin' : m === 'symbol' ? 'Símbolo' : 'Strat'}
                            </Button>
                          ))}
                        </HStack>
                      </Flex>
                    )}

                    <Box h="120px">
                      {weekChartMode === 'hist' ? (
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
                      ) : weekChartMode === 'spark' ? (
                        <BaseEChart option={{
                          tooltip: {
                            trigger: 'axis',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' },
                            formatter: (params) => {
                              const p = params[0]
                              return `${format(p.data.time, 'dd/MM HH:mm')}<br/>${fmtCurrency(p.value)} P/L`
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
                      ) : (
                        <BaseEChart option={{
                          tooltip: {
                            trigger: 'axis',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' }
                          },
                          legend: { show: weekStackMode !== 'none', textStyle: { color: 'var(--text)' }, bottom: 0 },
                          grid: { top: 4, right: 4, bottom: 20, left: 4 },
                          xAxis: {
                            type: 'category',
                            data: (weekStackMode === 'none' ? dailyPnlData : buildWeekDailyStack(filteredTrades, weekStackMode).data).map(d => d.label),
                            axisLabel: { color: '#64748b', fontSize: 11 },
                            axisLine: { lineStyle: { color: 'var(--border)' } }
                          },
                          yAxis: {
                            type: 'value',
                            show: false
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
                              data: dailyPnlData.map(d => ({
                                value: d.pnl,
                                itemStyle: { color: d.pnl >= 0 ? '#10b981' : '#ef4444' }
                              })),
                              barMaxWidth: 28
                            }]
                        }} height="100%" />
                      )}
                    </Box>
                  </Box>

                  {/* Strategies */}
                  {stats?.topStrategies.length > 0 && (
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
                            bg={weekFilter?.strategy === s ? 'blue.600' : 'var(--surface)'}
                            color={weekFilter?.strategy === s ? 'white' : 'var(--text)'}
                            border="1px solid var(--border)"
                            _hover={{ borderColor: 'var(--accent)' }}
                            onClick={() => setWeekFilter && setWeekFilter({ ...(weekFilter || {}), strategy: weekFilter?.strategy === s ? '' : s })}
                          >
                            {s.split('[')[0].trim()}
                          </Badge>
                        ))}
                      </Flex>
                    </Box>
                  )}

                  {/* Activity by Day */}
                  {dailyHoursData.some(d => d.count > 0) && (
                    <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                      <Flex gap={2} align="center" mb={3}>
                        <FiActivity size={14} color="var(--muted)" />
                        <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                          Actividad Semanal
                        </Text>
                      </Flex>
                      <Box h="70px">
                        <BaseEChart option={{
                          tooltip: { trigger: 'axis', backgroundColor: 'var(--panel)', borderColor: 'var(--border)', textStyle: { color: 'var(--text)' } },
                          grid: { top: 4, right: 4, bottom: 0, left: 4 },
                          xAxis: {
                            type: 'category',
                            data: dailyHoursData.map(d => d.label),
                            axisLabel: { color: '#64748b', fontSize: 10 },
                            axisLine: { lineStyle: { color: 'var(--border)' } }
                          },
                          yAxis: { type: 'value', show: false },
                          series: [{
                            type: 'bar',
                            data: dailyHoursData.map(d => d.count),
                            barMaxWidth: 20,
                            itemStyle: { color: '#8b5cf6', borderRadius: [3, 3, 0, 0] }
                          }]
                        }} height="100%" />
                      </Box>
                    </Box>
                  )}

                  {/* Duration Distribution */}
                  {durationBins.length > 0 && (
                    <Box bg="var(--panel)" border="1px solid var(--border)" borderRadius="12px" p={4}>
                      <Flex justify="space-between" align="center" mb={3}>
                        <HStack gap={2}>
                          <FiClock size={14} color="var(--muted)" />
                          <Text fontSize="12px" fontWeight="700" color="var(--muted)" textTransform="uppercase">
                            Duración
                          </Text>
                        </HStack>
                        {stats?.avgDuration > 0 && (
                          <Text fontSize="12px" color="var(--accent)" fontWeight="600">
                            avg: {stats.avgDuration.toFixed(1)}h
                          </Text>
                        )}
                      </Flex>
                      <Box h="70px">
                        <BaseEChart option={{
                          tooltip: {
                            trigger: 'axis',
                            backgroundColor: 'var(--panel)',
                            borderColor: 'var(--border)',
                            textStyle: { color: 'var(--text)' }
                          },
                          grid: { top: 8, right: 8, bottom: 0, left: 8 },
                          xAxis: {
                            type: 'category',
                            data: durationBins.map(d => d.label),
                            axisLabel: { color: '#64748b', fontSize: 9 },
                            axisLine: { lineStyle: { color: 'var(--border)' } }
                          },
                          yAxis: { type: 'value', show: false },
                          series: [{
                            type: 'bar',
                            data: durationBins.map(d => d.count),
                            barMaxWidth: 28,
                            itemStyle: { color: '#3b82f6', borderRadius: [3, 3, 0, 0] }
                          }]
                        }} height="100%" />
                      </Box>
                    </Box>
                  )}

                  {/* Symbol Breakdown */}
                  {(() => {
                    const bySymbol = filteredTrades.reduce((m, t) => {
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

                  {/* Volume & Fees */}
                  {stats?.totalLots > 0 && (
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
                </VStack>
              </Flex>
            </Box>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}