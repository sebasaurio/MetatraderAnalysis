import React, { useMemo } from 'react'
import { BaseEChart } from './BaseEChart'
import { Box, Text } from '@chakra-ui/react'
import Card from '../ui/Card'
import { formatCurrency } from '../../shared/config/format'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function EChartsRollingPortfolioExpectancy({ trades, windowSize = 50 }) {
  const { option, stats } = useMemo(() => {
    if (!trades || trades.length < windowSize) return { option: null, stats: null }

    // Calculate rolling data with standard deviation bands
    const data = []
    const upperBand = []
    const lowerBand = []

    for (let i = windowSize; i <= trades.length; i++) {
        const windowTrades = trades.slice(i - windowSize, i)
        const windowNet = windowTrades.reduce((acc, t) => acc + (t.netProfit || 0), 0)
        const windowExpectancy = windowNet / windowSize

        // Calculate standard deviation for this window
        const mean = windowExpectancy
        const squaredDiffs = windowTrades.map(t => Math.pow((t.netProfit || 0) - mean, 2))
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / windowSize
        const stdDev = Math.sqrt(variance)

        data.push([i, windowExpectancy])
        upperBand.push([i, windowExpectancy + stdDev])
        lowerBand.push([i, windowExpectancy - stdDev])
    }

    // Find min/max for y-axis
    const allValues = [...data, ...upperBand, ...lowerBand].map(d => d[1])
    const minVal = Math.min(...allValues)
    const maxVal = Math.max(...allValues)
    const padding = (maxVal - minVal) * 0.15

    // Calculate trend line
    const n = data.length
    const xSum = data.reduce((sum, d) => sum + d[0], 0)
    const ySum = data.reduce((sum, d) => sum + d[1], 0)
    const xySum = data.reduce((sum, d) => sum + d[0] * d[1], 0)
    const xSqSum = data.reduce((sum, d) => sum + d[0] * d[0], 0)
    const slope = (n * xySum - xSum * ySum) / (n * xSqSum - xSum * xSum)
    const intercept = (ySum - slope * xSum) / n

    const trendData = data.map(d => [d[0], slope * d[0] + intercept])

    // Overall stats
    const avgExpectancy = data.reduce((sum, d) => sum + d[1], 0) / data.length
    const finalExpectancy = data[data.length - 1][1]
    const isImproving = finalExpectancy > avgExpectancy

    const option = {
        tooltip: {
            trigger: 'axis',
            formatter: (params) => {
                if (!params.length) return ''
                const tradeNum = params[0].data[0]
                const exp = params[0].data[1]
                const upper = upperBand.find(d => d[0] === tradeNum)?.[1] || exp
                const lower = lowerBand.find(d => d[0] === tradeNum)?.[1] || exp

                return `
                    <div style="font-weight:bold;margin-bottom:6px;font-size:1rem">
                        Trade #${tradeNum}
                    </div>
                    <div style="display:grid;grid-template-columns:auto auto;gap:3px 20px;font-size:0.85rem">
                        <span style="color:#9ca3af">Esperanza:</span>
                        <span style="font-weight:bold;color:${exp >= 0 ? '#4ade80' : '#f87171'}">${formatCurrency(exp)}</span>
                        <span style="color:#9ca3af">Upper (±1σ):</span>
                        <span style="color:#818cf8">${formatCurrency(upper)}</span>
                        <span style="color:#9ca3af">Lower (±1σ):</span>
                        <span style="color:#f87171">${formatCurrency(lower)}</span>
                    </div>
                `
            },
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            borderColor: '#334155',
            textStyle: { color: '#e2e8f0' },
            padding: 12,
            extraCssText: 'box-shadow: 0 4px 20px rgba(0,0,0,0.4);border-radius:8px;'
        },
        legend: {
            data: ['Esperanza', 'Banda ±1σ', 'Tendencia'],
            textStyle: { color: '#94a3b8', fontSize: 10 },
            top: 0,
            right: 0
        },
        grid: {
            left: 60,
            right: 30,
            top: 35,
            bottom: 30,
            containLabel: false
        },
        xAxis: {
            type: 'value',
            name: 'Número de Trade',
            nameLocation: 'middle',
            nameGap: 25,
            min: windowSize,
            axisLabel: { color: '#94a3b8', fontSize: 10 },
            splitLine: { show: false },
            axisLine: { lineStyle: { color: '#334155' } }
        },
        yAxis: {
            type: 'value',
            name: 'Esperanza ($)',
            nameLocation: 'middle',
            nameGap: 45,
            min: minVal - padding,
            max: maxVal + padding,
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
            // Confidence band (lower first for z-index)
            {
                name: 'Banda ±1σ',
                type: 'custom',
                renderItem: (params, api) => {
                    const xValue = api.value(0)
                    const upperValue = api.coord([xValue, upperBand[params.dataIndex][1]])
                    const lowerValue = api.coord([xValue, lowerBand[params.dataIndex][1]])
                    const xPixel = api.coord([xValue, 0])[0]

                    return {
                        type: 'rect',
                        shape: {
                            x: xPixel - 3,
                            y: lowerValue[1],
                            width: 6,
                            height: upperValue[1] - lowerValue[1]
                        },
                        style: {
                            fill: 'rgba(129, 140, 248, 0.15)'
                        }
                    }
                },
                data: data.map(d => d[0]),
                z: 1,
                tooltip: { show: false }
            },
            // Main expectancy line
            {
                name: 'Esperanza',
                type: 'line',
                data: data,
                smooth: 0.3,
                showSymbol: false,
                lineStyle: {
                    width: 3,
                    color: {
                        type: 'linear',
                        x: 0, y: 0, x2: 1, y2: 0,
                        colorStops: [
                            { offset: 0, color: '#818cf8' },
                            { offset: 1, color: isImproving ? '#4ade80' : '#f87171' }
                        ]
                    }
                },
                emphasis: {
                    lineStyle: { width: 4 }
                },
                markLine: {
                    data: [{ yAxis: 0 }],
                    lineStyle: { color: '#64748b', type: 'dashed', width: 1 },
                    label: { show: false },
                    symbol: 'none'
                },
                z: 3
            },
            // Trend line
            {
                name: 'Tendencia',
                type: 'line',
                data: trendData,
                smooth: false,
                showSymbol: false,
                lineStyle: {
                    width: 2,
                    color: '#fbbf24',
                    type: 'dashed',
                    opacity: 0.8
                },
                tooltip: { show: false },
                z: 2
            }
        ]
    }

    return {
        option,
        stats: {
            avgExpectancy,
            finalExpectancy,
            isImproving,
            slope: slope * 100 // Per 100 trades
        }
    }
  }, [trades, windowSize])

  if (!option) return null

  return (
    <Card>
        <Box mb={3}>
            <Text fontSize="lg" fontWeight="bold" color="gray.200">
                Evolución de la Esperanza (Rolling {windowSize} trades)
            </Text>
            <Text fontSize="sm" color="gray.400" mt={1}>
                La banda morada muestra ±1 desviación estándar. La línea punteada amarilla es la tendencia.
            </Text>
        </Box>

        <BaseEChart option={option} height="300px" />

        {/* Stats Footer */}
        <MotionBox
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            mt={4}
            pt={4}
            borderTop="1px solid"
            borderColor="gray.700"
        >
            <SimpleGrid columns={3} spacing={4} textAlign="center">
                <Box>
                    <Text fontSize="xs" color="gray.400">Esperanza Promedio</Text>
                    <Text fontSize="lg" fontWeight="bold" color={stats.avgExpectancy >= 0 ? 'green.300' : 'red.300'}>
                        {formatCurrency(stats.avgExpectancy)}
                    </Text>
                </Box>
                <Box>
                    <Text fontSize="xs" color="gray.400">Última Esperanza</Text>
                    <Text fontSize="lg" fontWeight="bold" color={stats.finalExpectancy >= 0 ? 'green.300' : 'red.300'}>
                        {formatCurrency(stats.finalExpectancy)}
                    </Text>
                </Box>
                <Box>
                    <Text fontSize="xs" color="gray.400">Tendencia</Text>
                    <Text fontSize="lg" fontWeight="bold" color={stats.isImproving ? 'green.300' : 'red.300'}>
                        {stats.slope >= 0 ? '+' : ''}{stats.slope.toFixed(2)}%
                        <Text as="span" fontSize="xs" color="gray.400"> /100 trades</Text>
                    </Text>
                </Box>
            </SimpleGrid>
        </MotionBox>
    </Card>
  )
}

function SimpleGrid({ columns, spacing, children }) {
    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${typeof columns === 'number' ? columns : 3}, 1fr)`,
            gap: typeof spacing === 'number' ? `${spacing * 0.25}rem` : '1rem'
        }}>
            {children}
        </div>
    )
}
