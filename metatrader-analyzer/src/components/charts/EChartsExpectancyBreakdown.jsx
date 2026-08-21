import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { SimpleGrid, Box, Text, VStack, HStack, Badge } from '@chakra-ui/react'
import Card from '../ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function EChartsExpectancyBreakdown({ trades }) {
  const stats = useMemo(() => {
    if (!trades || !trades.length) return null

    // --- Long vs Short ---
    const longs = trades.filter(t =>
      t.side === 'buy' || t.type === 'buy' || t.operationType === 'buy' ||
      (t.direction && t.direction.toLowerCase().includes('long'))
    )
    const shorts = trades.filter(t =>
      t.side === 'sell' || t.type === 'sell' || t.operationType === 'sell' ||
      (t.direction && t.direction.toLowerCase().includes('short'))
    )

    const calc = (subset) => {
        if (!subset.length) return { count: 0, expectancy: 0, winRate: 0, net: 0, avgWin: 0, avgLoss: 0 }
        const net = subset.reduce((a, b) => a + (b.netProfit || 0), 0)
        const wins = subset.filter(t => (t.netProfit || 0) > 0)
        const losses = subset.filter(t => (t.netProfit || 0) < 0)
        const sumWins = wins.reduce((a, b) => a + (b.netProfit || 0), 0)
        const sumLosses = Math.abs(losses.reduce((a, b) => a + (b.netProfit || 0), 0))
        return {
            count: subset.length,
            expectancy: net / subset.length,
            winRate: (wins.length / subset.length) * 100,
            net,
            avgWin: wins.length > 0 ? sumWins / wins.length : 0,
            avgLoss: losses.length > 0 ? sumLosses / losses.length : 0
        }
    }

    const longStats = calc(longs)
    const shortStats = calc(shorts)

    // --- Day of Week ---
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
    const dayBuckets = {}

    trades.forEach(t => {
        if (!t.openTime) return
        const dt = t.openTime instanceof Date ? t.openTime : new Date(t.openTime)
        if (Number.isNaN(dt.getTime())) return
        const dayIndex = dt.getDay()
        if (!dayBuckets[dayIndex]) dayBuckets[dayIndex] = { count: 0, net: 0, wins: 0 }
        dayBuckets[dayIndex].count++
        dayBuckets[dayIndex].net += (t.netProfit || 0)
        if ((t.netProfit || 0) > 0) dayBuckets[dayIndex].wins++
    })

    const dayData = days.map((d, i) => {
        const b = dayBuckets[i]
        if (!b) return { day: d, expectancy: 0, count: 0, winRate: 0 }
        return {
            day: d,
            expectancy: b.count > 0 ? b.net / b.count : 0,
            count: b.count,
            winRate: b.count > 0 ? (b.wins / b.count) * 100 : 0
        }
    })

    const chartOption = {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params) => {
                const d = params[0]
                const item = dayData.find(x => x.day === d.name)
                if (!item || item.count === 0) return `${d.name}: Sin datos`
                return `
                    <div style="font-weight:bold;margin-bottom:6px">${d.name}</div>
                    <div style="display:grid;grid-template-columns:auto auto;gap:3px 16px;font-size:0.8rem">
                        <span style="color:#9ca3af">Esperanza:</span>
                        <span style="font-weight:bold;color:${item.expectancy >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(item.expectancy)}</span>
                        <span style="color:#9ca3af">Trades:</span>
                        <span style="font-weight:bold">${item.count}</span>
                        <span style="color:#9ca3af">Win Rate:</span>
                        <span style="font-weight:bold">${item.winRate.toFixed(1)}%</span>
                    </div>
                `
            },
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            borderColor: '#334155',
            textStyle: { color: '#e2e8f0' },
            padding: 10,
            extraCssText: 'box-shadow: 0 4px 20px rgba(0,0,0,0.4);border-radius:8px;'
        },
        grid: {
            left: 50,
            right: 20,
            top: 10,
            bottom: 10
        },
        xAxis: {
            type: 'category',
            data: dayData.map(d => d.day),
            axisLabel: { color: '#94a3b8', fontSize: 11 },
            axisLine: { lineStyle: { color: '#334155' } }
        },
        yAxis: {
            type: 'value',
            axisLabel: {
                formatter: (val) => formatCurrency(val, 0),
                color: '#94a3b8',
                fontSize: 10
            },
            splitLine: {
                lineStyle: { type: 'dashed', opacity: 0.15 }
            },
            axisLine: { lineStyle: { color: '#334155' } }
        },
        series: [
            {
                name: 'Esperanza',
                type: 'bar',
                data: dayData.map(d => ({
                    value: d.expectancy,
                    itemStyle: {
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: d.expectancy >= 0
                                ? [
                                    { offset: 0, color: '#4ade80' },
                                    { offset: 1, color: 'rgba(74, 222, 128, 0.3)' }
                                ]
                                : [
                                    { offset: 0, color: 'rgba(248, 113, 113, 0.3)' },
                                    { offset: 1, color: '#f87171' }
                                ]
                        },
                        borderRadius: d.expectancy >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4]
                    }
                })),
                barWidth: '50%',
                label: {
                    show: true,
                    position: 'top',
                    formatter: (params) => params.value !== 0 ? formatCurrency(params.value, 0) : '',
                    color: '#e2e8f0',
                    fontSize: 9
                }
            }
        ]
    }

    return { longStats, shortStats, chartOption }
  }, [trades])

  if (!stats) return null

  const DirectionCard = ({ title, statsData, colorScheme, borderColor }) => {
    const isPositive = statsData.expectancy >= 0
    return (
        <MotionBox
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            p={4}
            bg="blackAlpha.400"
            borderRadius="xl"
            border="1px solid"
            borderColor={borderColor}
            borderLeftWidth="4px"
        >
            <VStack align="stretch" spacing={3}>
                <HStack justify="space-between">
                    <Text fontWeight="bold" color={`${colorScheme}.300`} fontSize="md">
                        {title}
                    </Text>
                    <Badge
                        colorScheme={isPositive ? 'green' : 'red'}
                        variant="subtle"
                        fontSize="xs"
                    >
                        {statsData.count} trades
                    </Badge>
                </HStack>

                <Box textAlign="center" py={2}>
                    <Text
                        fontSize="2xl"
                        fontWeight="bold"
                        color={isPositive ? 'green.300' : 'red.300'}
                    >
                        {formatCurrency(statsData.expectancy)}
                    </Text>
                    <Text fontSize="xs" color="gray.400">por trade</Text>
                </Box>

                <SimpleGrid columns={2} spacing={3} pt={2}>
                    <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
                        <Text fontSize="xs" color="gray.400">Win Rate</Text>
                        <Text fontWeight="bold" fontSize="sm" color="white">
                            {statsData.winRate.toFixed(1)}%
                        </Text>
                    </Box>
                    <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
                        <Text fontSize="xs" color="gray.400">Net</Text>
                        <Text fontWeight="bold" fontSize="sm" color={isPositive ? 'green.300' : 'red.300'}>
                            {formatCurrency(statsData.net)}
                        </Text>
                    </Box>
                    <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
                        <Text fontSize="xs" color="gray.400">Avg Win</Text>
                        <Text fontWeight="bold" fontSize="sm" color="green.300">
                            {formatCurrency(statsData.avgWin)}
                        </Text>
                    </Box>
                    <Box textAlign="center" p={2} bg="blackAlpha.300" borderRadius="md">
                        <Text fontSize="xs" color="gray.400">Avg Loss</Text>
                        <Text fontWeight="bold" fontSize="sm" color="red.300">
                            {formatCurrency(statsData.avgLoss)}
                        </Text>
                    </Box>
                </SimpleGrid>
            </VStack>
        </MotionBox>
    )
  }

  return (
    <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
        {/* Long vs Short Card */}
        <Card title="Long vs Short">
            <VStack spacing={4} align="stretch">
                <DirectionCard
                    title="Compras (Long)"
                    statsData={stats.longStats}
                    colorScheme="green"
                    borderColor="green.400"
                />
                <DirectionCard
                    title="Ventas (Short)"
                    statsData={stats.shortStats}
                    colorScheme="red"
                    borderColor="red.400"
                />

                <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
                    Identifica si tu sistema tiene un sesgo direccional
                </Text>
            </VStack>
        </Card>

        {/* Day of Week Card */}
        <Card title="Esperanza por Día de la Semana">
            <BaseEChart option={stats.chartOption} height="220px" />
            <Text fontSize="xs" color="gray.500" mt={3} textAlign="center">
                Distribución de esperanza matemática por día de la semana
            </Text>
        </Card>
    </SimpleGrid>
  )
}
