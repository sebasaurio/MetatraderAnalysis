import { useMemo } from 'react'
import { format } from 'date-fns'
import Card from './ui/Card'
import { formatCurrency } from '../shared/config/format'
import { buildEquitySeries, buildDailyPnl, computeMaxDrawdown } from '../shared/utils/series'
import { Box, SimpleGrid, Stat, Heading, Text, Flex, Badge, Progress } from '@chakra-ui/react'
import { EChartsCalendarHeatmap, EChartsDrawdownChart, EChartsBarChart, EChartsReturnsHistogram } from './charts'
import { FiTrendingUp, FiTrendingDown, FiActivity, FiTarget } from 'react-icons/fi'

function useOverall(trades) {
  return useMemo(() => {
    const total = trades.length
    const wins = trades.filter(t => (t.netProfit || 0) > 0)
    const losses = trades.filter(t => (t.netProfit || 0) < 0)
    const sumWins = wins.reduce((a, b) => a + (b.netProfit || 0), 0)
    const sumLosses = losses.reduce((a, b) => a + (b.netProfit || 0), 0)
    const totalNet = trades.reduce((a, b) => a + (b.netProfit || 0), 0)
    const winRate = total ? wins.length / total : 0
    const avgWin = wins.length ? sumWins / wins.length : 0
    const avgLoss = losses.length ? sumLosses / losses.length : 0
    const profitFactor = losses.length ? sumWins / Math.abs(sumLosses) : Infinity
    const expectancy = total ? totalNet / total : 0
    const payoffRatio = (avgLoss && avgLoss !== 0) ? (avgWin / Math.abs(avgLoss)) : Infinity

    const pnls = trades.map(t => t.netProfit || 0)
    const mean = expectancy
    const variance = total > 1 ? pnls.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / (total - 1) : 0
    const stdDev = Math.sqrt(variance)
    const sqn = (stdDev > 0 && total > 0) ? (mean / stdDev) * Math.sqrt(total) : 0

    const sumDuration = trades.reduce((acc, t) => {
      const dh = Number(t.durationHours || 0)
      if (Number.isFinite(dh) && dh > 0) return acc + dh
      const o = t.openTime, c = t.closeTime
      const calc = (o && c && o.getTime && c.getTime) ? Math.max(0, (c.getTime() - o.getTime()) / 3600000) : 0
      return acc + calc
    }, 0)
    const avgDurationHours = trades.length ? (sumDuration / trades.length) : 0
    const totalFees = trades.reduce((a, b) => a + Number(b.commission || 0) + Number(b.swap || 0), 0)
    return { total, totalNet, winRate, profitFactor, expectancy, payoffRatio, avgDurationHours, totalFees, sqn }
  }, [trades])
}

function getSQNColor(s) {
    if (s < 1.6) return '#ef4444'
    if (s < 2.0) return '#f97316'
    if (s < 2.5) return '#eab308'
    if (s < 3.0) return '#22c55e'
    if (s < 5.0) return '#4ade80'
    return '#a78bfa'
}

function MetricTile({ label, value, color = 'gray.100', icon: IconEl, trend, badge }) {
    return (
        <Box
            bg="linear-gradient(135deg, rgba(30,41,59,0.8) 0%, rgba(15,23,42,0.9) 100%)"
            border="1px solid"
            borderColor="var(--border-default)"
            borderRadius="16px"
            p={5}
            position="relative"
            overflow="hidden"
        >
            {IconEl && (
                <Box position="absolute" right={3} top={3} opacity={0.08}>
                    <IconEl size={60} />
                </Box>
            )}
            <Text fontSize="11px" fontWeight="600" color="#64748b" textTransform="uppercase" letterSpacing="0.05em" mb={2}>
                {label}
            </Text>
            <Text fontSize="2xl" fontWeight="800" color={color} fontFamily="Inter, system-ui" lineHeight="1.1">
                {value}
            </Text>
            {badge && (
                <Badge
                    mt={2}
                    colorScheme={badge.positive ? 'green' : 'red'}
                    bg={badge.positive ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'}
                    color={badge.positive ? '#4ade80' : '#ef4444'}
                    borderRadius="full"
                    px={2}
                    py={0.5}
                    fontSize="10px"
                    fontWeight="700"
                >
                    {badge.text}
                </Badge>
            )}
        </Box>
    )
}

function StatTile({ label, value, color = 'gray.100', icon: IconEl, help }) {
    return (
        <Box
            bg="linear-gradient(135deg, rgba(30,41,59,0.6) 0%, rgba(15,23,42,0.8) 100%)"
            border="1px solid"
            borderColor="var(--border-default)"
            borderRadius="12px"
            p={4}
        >
            <Flex align="center" gap={2} mb={3}>
                {IconEl && <Box color="#64748b"><IconEl size={14} /></Box>}
                <Text fontSize="10px" fontWeight="600" color="#64748b" textTransform="uppercase" letterSpacing="0.05em">
                    {label}
                </Text>
            </Flex>
            <Text fontSize="xl" fontWeight="800" color={color} fontFamily="Inter, system-ui">
                {value}
            </Text>
            {help && <Text fontSize="10px" color="#64748b" mt={1}>{help}</Text>}
        </Box>
    )
}

function RecentlyClosed({ trades }) {
    const last = useMemo(() =>
        trades.slice().sort((a,b) => new Date(b.closeTime||b.openTime||0)-new Date(a.closeTime||a.openTime||0)).slice(0,20),
        [trades]
    )
    return (
        <Box>
            <Text fontSize="11px" fontWeight="600" color="#64748b" textTransform="uppercase" letterSpacing="0.05em" mb={3}>
                Últimos Trades
            </Text>
            <Box display="grid" gap={2} overflowY="auto" maxH="340px" pr={1}>
                {last.map((t, idx) => (
                    <Flex key={t.ticket || idx}
                        justify="space-between"
                        align="center"
                        p={3}
                        bg="#0f172a"
                        borderRadius="10px"
                        border="1px solid"
                        borderColor="var(--border-default)"
                        _hover={{ borderColor: 'var(--accent)', transition: 'all 0.15s' }}
                    >
                        <Flex align="center" gap={3}>
                            <Box
                                w={2}
                                h={2}
                                borderRadius="full"
                                bg={Number(t.netProfit||0) >= 0 ? '#22c55e' : '#ef4444'}
                            />
                            <Box>
                                <Text fontWeight="700" fontSize="13px" color="gray.100">{t.symbol}</Text>
                                <Text fontSize="10px" color="#64748b">{t.side || t.type || '—'}</Text>
                            </Box>
                        </Flex>
                        <Box textAlign="right">
                            <Text fontWeight="700" fontSize="13px" color={Number(t.netProfit||0) >= 0 ? '#22c55e' : '#ef4444'}>
                                {Number(t.netProfit||0) >= 0 ? '+' : ''}{Number(t.netProfit||0).toFixed(2)}
                            </Text>
                            <Text fontSize="10px" color="#64748b">
                                {t.strategy || '—'}
                            </Text>
                            <Text fontSize="9px" color="#475569">
                                {format(new Date(t.closeTime || t.openTime || Date.now()), 'dd MMM')}
                            </Text>
                        </Box>
                    </Flex>
                ))}
            </Box>
        </Box>
    )
}

export default function Overview({ trades }) {
    const stats = useOverall(trades)

    const wins = useMemo(() => trades.filter(t => (t.netProfit || 0) > 0), [trades])
    const losses = useMemo(() => trades.filter(t => (t.netProfit || 0) < 0), [trades])
    const avgWin = wins.length ? wins.reduce((a, b) => a + (b.netProfit || 0), 0) / wins.length : 0
    const avgLoss = losses.length ? losses.reduce((a, b) => a + (b.netProfit || 0), 0) / losses.length : 0

    const equitySeries = useMemo(() => buildEquitySeries(trades), [trades])
    const daily = useMemo(() => buildDailyPnl(trades), [trades])
    const maxDD = useMemo(() => computeMaxDrawdown(equitySeries), [equitySeries])

    const sqnColor = getSQNColor(stats.sqn)
    const wrColor = stats.winRate >= 0.5 ? '#22c55e' : stats.winRate >= 0.35 ? '#eab308' : '#ef4444'

    return (
        <Box id="overview" mt={12}>
            <Heading size="md" mb={6} color="gray.200" fontWeight="700">Resumen de Portfolio</Heading>

            {/* Top Metrics Row */}
            <SimpleGrid columns={{ base: 2, md: 4, lg: 6 }} gap={4} mb={8}>
                <MetricTile
                    label="PNL Total"
                    value={formatCurrency(stats.totalNet)}
                    color={stats.totalNet >= 0 ? '#22c55e' : '#ef4444'}
                    icon={FiTrendingUp}
                />
                <MetricTile
                    label="Win Rate"
                    value={`${(stats.winRate * 100).toFixed(1)}%`}
                    color={wrColor}
                    icon={FiActivity}
                />
                <MetricTile
                    label="Profit Factor"
                    value={Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'}
                    color={stats.profitFactor >= 1.5 ? '#22c55e' : stats.profitFactor >= 1 ? '#eab308' : '#ef4444'}
                    icon={FiTarget}
                />
                <MetricTile
                    label="Expectancy"
                    value={formatCurrency(stats.expectancy)}
                    color={stats.expectancy >= 0 ? '#22c55e' : '#ef4444'}
                    icon={FiTrendingUp}
                />
                <MetricTile
                    label="Max Drawdown"
                    value={formatCurrency(-maxDD)}
                    color="#ef4444"
                    icon={FiTrendingDown}
                />
                <MetricTile
                    label="SQN Score"
                    value={stats.sqn.toFixed(2)}
                    color={sqnColor}
                    badge={{
                        text: stats.sqn > 3 ? 'Excelente' : stats.sqn > 2 ? 'Bueno' : stats.sqn > 1.6 ? 'Promedio' : 'Pobre',
                        positive: stats.sqn > 2
                    }}
                />
            </SimpleGrid>

            {/* Secondary Stats */}
            <SimpleGrid columns={{ base: 2, md: 4, lg: 6 }} gap={3} mb={10}>
                <StatTile label="Trades" value={stats.total} />
                <StatTile label="Payoff Ratio" value={Number.isFinite(stats.payoffRatio) ? stats.payoffRatio.toFixed(2) : '∞'} />
                <StatTile label="Avg Win" value={formatCurrency(avgWin)} color="#22c55e" />
                <StatTile label="Avg Loss" value={formatCurrency(avgLoss)} color="#ef4444" />
                <StatTile label="Avg Duration" value={`${stats.avgDurationHours.toFixed(1)}h`} />
                <StatTile label="Fees Paid" value={formatCurrency(stats.totalFees)} color="#94a3b8" />
            </SimpleGrid>

            {/* Returns Distribution + Recent Trades */}
            <SimpleGrid columns={{ base: 1, xl: 3 }} gap={6} mb={10}>
                <Box gridColumn={{ xl: "span 2" }}>
                    <Card title="Distribución de Retornos" style={{ padding: '20px' }}>
                        <EChartsReturnsHistogram trades={trades} selectedStrategies={[]} height="360px" />
                    </Card>
                </Box>
                <Box h="360px">
                    <Card title="Últimos Trades" style={{ padding: '20px', height: '100%' }}>
                        <RecentlyClosed trades={trades} />
                    </Card>
                </Box>
            </SimpleGrid>

            {/* Drawdown + Daily PNL */}
            <SimpleGrid columns={{ base: 1, xl: 2 }} gap={6} mb={10}>
                <Card title="Drawdown" style={{ padding: '20px' }}>
                    <EChartsDrawdownChart data={equitySeries} height="300px" />
                </Card>
                <Card title="Distribución PNL Diario" style={{ padding: '20px' }}>
                    <EChartsBarChart
                        data={daily}
                        dataKey="pnl"
                        categoryKey="day"
                        height="300px"
                        color="#22c55e"
                    />
                </Card>
            </SimpleGrid>

            {/* Calendar Heatmap */}
            <EChartsCalendarHeatmap trades={trades} />
        </Box>
    )
}
