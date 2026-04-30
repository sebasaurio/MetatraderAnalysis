import React, { useMemo } from 'react'
import { Box, Text, SimpleGrid, VStack, HStack, Badge } from '@chakra-ui/react'
import { BaseEChart } from './BaseEChart'
import Card from '../ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function EChartsDrawdownDeepDive({ trades }) {
  const analysis = useMemo(() => {
    if (!trades || trades.length === 0) return null

    // Sort chronologically
    const sorted = [...trades].sort((a, b) => (a.closeTime || 0) - (b.closeTime || 0))

    // Build equity curve
    let peak = 0
    let equity = 0
    const equityCurve = []

    sorted.forEach((t, i) => {
      equity += (t.netProfit || 0)
      if (equity > peak) peak = equity
      const drawdown = peak - equity
      equityCurve.push({
        trade: i + 1,
        equity,
        peak,
        drawdown,
        drawdownPct: peak > 0 ? (drawdown / peak) * 100 : 0,
        timestamp: t.closeTime
      })
    })

    // Find all drawdown periods
    const drawdownPeriods = []
    let inDrawdown = false
    let drawdownStart = null
    let maxDrawdown = 0
    let maxDrawdownStart = null
    let maxDrawdownEnd = null

    equityCurve.forEach((point, i) => {
      if (point.drawdown > 0 && !inDrawdown) {
        inDrawdown = true
        drawdownStart = point
      } else if (point.drawdown === 0 && inDrawdown) {
        inDrawdown = false
        drawdownPeriods.push({
          start: drawdownStart,
          end: equityCurve[i - 1],
          depth: equityCurve[i - 1].drawdown,
          depthPct: equityCurve[i - 1].drawdownPct,
          duration: i - 1 - equityCurve.indexOf(drawdownStart)
        })
      }

      if (point.drawdown > maxDrawdown) {
        maxDrawdown = point.drawdown
        maxDrawdownStart = drawdownStart
        maxDrawdownEnd = point
      }
    })

    // Time in drawdown
    const tradesInDrawdown = equityCurve.filter(p => p.drawdown > 0).length
    const timeInDrawdownPct = (tradesInDrawdown / equityCurve.length) * 100

    // Average drawdown
    const totalDrawdown = equityCurve.reduce((sum, p) => sum + p.drawdown, 0)
    const avgDrawdown = totalDrawdown / equityCurve.length

    // Recovery time analysis
    const recoveryTimes = []
    let lastPeakTrade = 0
    sorted.forEach((t, i) => {
      const equity = equityCurve[i].equity
      if (equity >= equityCurve[lastPeakTrade].peak) {
        if (lastPeakTrade > 0 && i > lastPeakTrade) {
          recoveryTimes.push(i - lastPeakTrade)
        }
        lastPeakTrade = i
      }
    })

    // Drawdown distribution by depth buckets
    const ddBuckets = [
      { label: '0-5%', count: 0, color: '#fbbf24' },
      { label: '5-10%', count: 0, color: '#fb923c' },
      { label: '10-20%', count: 0, color: '#f87171' },
      { label: '20-30%', count: 0, color: '#ef4444' },
      { label: '>30%', count: 0, color: '#dc2626' }
    ]

    equityCurve.forEach(p => {
      const pct = p.drawdownPct
      if (pct <= 5) ddBuckets[0].count++
      else if (pct <= 10) ddBuckets[1].count++
      else if (pct <= 20) ddBuckets[2].count++
      else if (pct <= 30) ddBuckets[3].count++
      else ddBuckets[4].count++
    })

    // Deepest drawdowns (top 5)
    const deepestDrawdowns = [...equityCurve]
      .filter(p => p.drawdown > 0)
      .sort((a, b) => b.drawdown - a.drawdown)
      .slice(0, 5)

    // Chart: Drawdown Timeline
    const timelineOption = {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' },
        padding: 12,
        formatter: (params) => {
          const point = equityCurve[params[0].dataIndex]
          if (!point) return ''
          return `
            <div style="font-weight:bold;margin-bottom:6px">Trade #${point.trade}</div>
            <div style="display:grid;grid-template-columns:auto auto;gap:3px 20px;font-size:0.85rem">
              <span style="color:#9ca3af">Equity:</span>
              <span style="font-weight:bold;color:#4ade80">${formatCurrency(point.equity)}</span>
              <span style="color:#9ca3af">Peak:</span>
              <span style="font-weight:bold">${formatCurrency(point.peak)}</span>
              <span style="color:#9ca3af">Drawdown:</span>
              <span style="font-weight:bold;color:#f87171">${formatCurrency(point.drawdown)} (${point.drawdownPct.toFixed(1)}%)</span>
            </div>
          `
        }
      },
      grid: { left: 60, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'category',
        data: equityCurve.map(p => p.trade),
        show: false
      },
      yAxis: {
        type: 'value',
        name: 'Drawdown ($)',
        nameLocation: 'middle',
        nameGap: 45,
        axisLabel: {
          formatter: (v) => formatCurrency(v, 0),
          color: '#94a3b8',
          fontSize: 10
        },
        splitLine: { lineStyle: { type: 'dashed', opacity: 0.15 } },
        axisLine: { lineStyle: { color: '#334155' }
        }
      },
      series: [{
        type: 'bar',
        data: equityCurve.map(p => ({
          value: -p.drawdown,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: p.drawdownPct > 20
                ? [{ offset: 0, color: '#ef4444' }, { offset: 1, color: 'rgba(239,68,68,0.2)' }]
                : [{ offset: 0, color: '#fbbf24' }, { offset: 1, color: 'rgba(251,191,36,0.2)' }]
            },
            borderRadius: [4, 4, 0, 0]
          }
        })),
        barWidth: '60%'
      }]
    }

    // Distribution chart
    const distributionOption = {
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' }
      },
      grid: { left: 50, right: 20, top: 10, bottom: 30 },
      xAxis: {
        type: 'category',
        data: ddBuckets.map(b => b.label),
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      yAxis: {
        type: 'value',
        name: 'Frecuencia',
        nameLocation: 'middle',
        nameGap: 35,
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { lineStyle: { type: 'dashed', opacity: 0.15 } },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      series: [{
        type: 'bar',
        data: ddBuckets.map(b => ({
          value: b.count,
          itemStyle: {
            color: b.color,
            borderRadius: [4, 4, 0, 0]
          }
        })),
        label: {
          show: true,
          position: 'top',
          color: '#e2e8f0',
          fontSize: 10,
          formatter: (p) => p.value > 0 ? p.value : ''
        }
      }]
    }

    return {
      timelineOption,
      distributionOption,
      stats: {
        maxDrawdown,
        maxDrawdownPct: equityCurve.find(p => p.drawdown === maxDrawdown)?.drawdownPct || 0,
        timeInDrawdownPct,
        avgDrawdown,
        tradesInDrawdown,
        totalTrades: sorted.length,
        longestDrawdownTrade: deepestDrawdowns[0]?.trade || null,
        avgRecoveryTime: recoveryTimes.length > 0
          ? recoveryTimes.reduce((a, b) => a + b, 0) / recoveryTimes.length
          : 0,
        recoveryTimes,
        deepestDrawdowns,
        totalDrawdownPeriods: drawdownPeriods.length
      }
    }
  }, [trades])

  if (!analysis) return null

  const { timelineOption, distributionOption, stats } = analysis

  const StatCard = ({ label, value, subValue, color }) => (
    <Box
      p={4}
      bg="blackAlpha.400"
      borderRadius="xl"
      border="1px solid"
      borderColor="gray.700"
      textAlign="center"
    >
      <Text fontSize="xs" color="gray.400" mb={2}>{label}</Text>
      <Text fontSize="2xl" fontWeight="bold" color={color || 'white'}>
        {value}
      </Text>
      {subValue && <Text fontSize="xs" color="gray.500" mt={1}>{subValue}</Text>}
    </Box>
  )

  return (
    <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
      {/* Main Stats */}
      <Card title="Análisis de Drawdown">
        <VStack spacing={4} align="stretch">
          {/* Max Drawdown Highlight */}
          <MotionBox
            p={5}
            bg="red.900"
            bgOpacity={0.2}
            borderRadius="xl"
            border="1px solid"
            borderColor="red.500"
            textAlign="center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Text fontSize="sm" color="red.300" mb={1}>Máximo Drawdown</Text>
            <Text fontSize="3xl" fontWeight="bold" color="red.300">
              {formatCurrency(stats.maxDrawdown)}
            </Text>
            <Text fontSize="lg" color="red.400">
              {stats.maxDrawdownPct.toFixed(1)}%
            </Text>
          </MotionBox>

          <SimpleGrid columns={2} spacing={3}>
            <StatCard
              label="Tiempo en DD"
              value={`${stats.timeInDrawdownPct.toFixed(1)}%`}
              subValue={`${stats.tradesInDrawdown} de ${stats.totalTrades} trades`}
              color={stats.timeInDrawdownPct > 50 ? 'red.300' : stats.timeInDrawdownPct > 30 ? 'yellow.300' : 'green.300'}
            />
            <StatCard
              label="Drawdown Promedio"
              value={formatCurrency(stats.avgDrawdown)}
              subValue="promedio por trade"
              color="yellow.300"
            />
            <StatCard
              label="Períodos de DD"
              value={stats.totalDrawdownPeriods}
              subValue="episodios completos"
            />
            <StatCard
              label="Recovery Promedio"
              value={stats.avgRecoveryTime > 0 ? `${stats.avgRecoveryTime.toFixed(0)}` : 'N/A'}
              subValue="trades para recuperar"
              color="green.300"
            />
          </SimpleGrid>

          {/* Timeline Chart */}
          <Box>
            <Text fontSize="sm" color="gray.400" mb={2}>Historial de Drawdown</Text>
            <BaseEChart option={timelineOption} height="200px" />
          </Box>
        </VStack>
      </Card>

      {/* Distribution & Deepest */}
      <Card title="Distribución y Top Drawdowns">
        <VStack spacing={4} align="stretch">
          {/* Distribution */}
          <Box>
            <Text fontSize="sm" color="gray.400" mb={2}>Distribución por Profundidad</Text>
            <BaseEChart option={distributionOption} height="180px" />
          </Box>

          {/* Legend */}
          <SimpleGrid columns={5} spacing={2}>
            {[
              { label: '0-5%', color: '#fbbf24' },
              { label: '5-10%', color: '#fb923c' },
              { label: '10-20%', color: '#f87171' },
              { label: '20-30%', color: '#ef4444' },
              { label: '>30%', color: '#dc2626' }
            ].map(b => (
              <HStack key={b.label} justify="center">
                <Box w="10px" h="10px" bg={b.color} borderRadius="sm" />
                <Text fontSize="xs" color="gray.400">{b.label}</Text>
              </HStack>
            ))}
          </SimpleGrid>

          {/* Top 5 Deepest Drawdowns */}
          <Box>
            <Text fontSize="sm" color="gray.400" mb={3}>Top 5 Drawdowns Más Profundos</Text>
            <VStack spacing={2} align="stretch">
              {stats.deepestDrawdowns.map((dd, i) => (
                <HStack
                  key={i}
                  p={2}
                  bg="blackAlpha.300"
                  borderRadius="lg"
                  justify="space-between"
                >
                  <HStack>
                    <Badge colorScheme="red" variant="subtle" fontSize="xs">
                      #{dd.trade}
                    </Badge>
                    <Text fontSize="xs" color="gray.400">
                      {new Date(dd.timestamp).toLocaleDateString()}
                    </Text>
                  </HStack>
                  <HStack>
                    <Text fontSize="sm" fontWeight="bold" color="red.300">
                      {formatCurrency(dd.drawdown)}
                    </Text>
                    <Text fontSize="xs" color="red.400">
                      ({dd.drawdownPct.toFixed(1)}%)
                    </Text>
                  </HStack>
                </HStack>
              ))}
            </VStack>
          </Box>
        </VStack>
      </Card>
    </SimpleGrid>
  )
}
