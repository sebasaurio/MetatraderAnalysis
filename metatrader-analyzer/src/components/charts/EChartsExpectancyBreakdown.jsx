import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { SimpleGrid, Box, Text, VStack, HStack } from '@chakra-ui/react'
import Card from '../ui/Card'
import { formatCurrency } from '../../shared/config/format'

export default function EChartsExpectancyBreakdown({ trades }) {
  const stats = useMemo(() => {
    if (!trades || !trades.length) return null

    // --- Long vs Short ---
    const longs = trades.filter(t => t.side === 'buy' || t.type === 'buy' || t.operationType === 'buy')
    const shorts = trades.filter(t => t.side === 'sell' || t.type === 'sell' || t.operationType === 'sell')

    const calc = (subset) => {
        if (!subset.length) return { count: 0, expectancy: 0, winRate: 0, net: 0 }
        const net = subset.reduce((a, b) => a + (b.netProfit || 0), 0)
        const wins = subset.filter(t => (t.netProfit || 0) > 0).length
        return {
            count: subset.length,
            expectancy: net / subset.length,
            winRate: (wins / subset.length) * 100,
            net
        }
    }

    const longStats = calc(longs)
    const shortStats = calc(shorts)

    // --- Day of Week ---
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const dayBuckets = {}
    
    trades.forEach(t => {
        if (!t.openTime) return
        const day = days[t.openTime.getDay()]
        if (!dayBuckets[day]) dayBuckets[day] = { count: 0, net: 0, wins: 0 }
        
        dayBuckets[day].count++
        dayBuckets[day].net += (t.netProfit || 0)
        if ((t.netProfit || 0) > 0) dayBuckets[day].wins++
    })

    const dayData = days.map(d => {
        const b = dayBuckets[d]
        if (!b) return null
        return {
            day: d,
            expectancy: b.net / b.count,
            count: b.count,
            winRate: (b.wins / b.count) * 100
        }
    }).filter(Boolean)

    const chartOption = {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            formatter: (params) => {
                const d = params[0]
                const item = dayData.find(x => x.day === d.name)
                return `
                    <div style="font-weight:bold">${d.name}</div>
                    <div>Esperanza: ${formatCurrency(d.value)}</div>
                    <div>Trades: ${item?.count}</div>
                    <div>Win Rate: ${item?.winRate.toFixed(1)}%</div>
                `
            }
        },
        grid: {
            left: 80,
            right: 20,
            top: 10,
            bottom: 20
        },
        xAxis: {
            type: 'value',
            axisLabel: { show: false },
            splitLine: { show: false }
        },
        yAxis: {
            type: 'category',
            data: dayData.map(d => d.day),
            axisLabel: { color: '#A0AEC0' },
            inverse: true // Sunday at top usually? Or follow array order. Array order is Sun-Sat. 
            // Standard charts usually put first item at top if inverse=true.
        },
        series: [
            {
                name: 'Esperanza',
                type: 'bar',
                data: dayData.map(d => ({
                    value: d.expectancy,
                    itemStyle: {
                        color: d.expectancy >= 0 ? '#48BB78' : '#F56565',
                        borderRadius: [0, 4, 4, 0]
                    }
                })),
                label: {
                    show: true,
                    position: 'right',
                    formatter: (params) => formatCurrency(params.value),
                    color: '#fff'
                }
            }
        ]
    }

    return { longStats, shortStats, chartOption }
  }, [trades])

  if (!stats) return null

  return (
    <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={12}>
        {/* Long vs Short Card */}
        <Card title="Long vs Short">
            <VStack spacing={4} align="stretch">
                <HStack justify="space-between" p={3} bg="rgba(0,0,0,0.2)" borderRadius="md" borderLeft="4px solid" borderLeftColor="green.400">
                    <Box>
                        <Text fontWeight="bold" color="green.300">Compras (Long)</Text>
                        <Text fontSize="xs" color="gray.400">{stats.longStats.count} trades</Text>
                    </Box>
                    <Box textAlign="right">
                        <Text fontWeight="bold" fontSize="lg" color={stats.longStats.expectancy >= 0 ? 'white' : 'red.300'}>
                            {formatCurrency(stats.longStats.expectancy)}
                        </Text>
                        <Text fontSize="xs" color="gray.400">Win Rate: {stats.longStats.winRate.toFixed(1)}%</Text>
                    </Box>
                </HStack>

                <HStack justify="space-between" p={3} bg="rgba(0,0,0,0.2)" borderRadius="md" borderLeft="4px solid" borderLeftColor="red.400">
                    <Box>
                        <Text fontWeight="bold" color="red.300">Ventas (Short)</Text>
                        <Text fontSize="xs" color="gray.400">{stats.shortStats.count} trades</Text>
                    </Box>
                    <Box textAlign="right">
                        <Text fontWeight="bold" fontSize="lg" color={stats.shortStats.expectancy >= 0 ? 'white' : 'red.300'}>
                            {formatCurrency(stats.shortStats.expectancy)}
                        </Text>
                        <Text fontSize="xs" color="gray.400">Win Rate: {stats.shortStats.winRate.toFixed(1)}%</Text>
                    </Box>
                </HStack>
                
                <Text fontSize="xs" color="gray.500" mt={2}>
                    Identifica si tu sistema tiene un sesgo direccional. Una gran discrepancia sugiere sobreajuste o condiciones de mercado específicas.
                </Text>
            </VStack>
        </Card>

        {/* Day of Week Card */}
        <Card title="Esperanza por Día">
            <BaseEChart option={stats.chartOption} height="200px" />
        </Card>
    </SimpleGrid>
  )
}
