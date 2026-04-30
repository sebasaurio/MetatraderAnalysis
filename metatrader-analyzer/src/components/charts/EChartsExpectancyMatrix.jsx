import React, { useMemo } from 'react'
import { Box, Text, VStack, HStack, Badge } from '@chakra-ui/react'
import { BaseEChart } from './BaseEChart'
import { formatCurrency } from '../../shared/config/format'
import { motion } from 'framer-motion'

const MotionBox = motion(Box)

export default function EChartsExpectancyMatrix({ currentWinRate, currentRR }) {
  const { option, currentCell, quadrants } = useMemo(() => {
    const winRates = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]
    const rrs = [0.5, 1, 1.5, 2, 2.5, 3, 3.5]

    const data = []

    winRates.forEach((wr, yIndex) => {
        rrs.forEach((rr, xIndex) => {
            // Exp = (Win% * Reward) - (Loss% * Risk)
            // Assuming Risk = 1R
            const exp = (wr * rr) - ((1 - wr) * 1)
            data.push([xIndex, yIndex, parseFloat(exp.toFixed(3))])
        })
    })

    // Find closest cell for current stats
    let markPointData = null
    let currentCell = null
    if (currentWinRate != null && currentRR != null) {
        // Find closest WR index
        let closestWrIndex = 0
        let minWrDiff = Infinity
        winRates.forEach((wr, i) => {
            const diff = Math.abs(wr - currentWinRate)
            if (diff < minWrDiff) {
                minWrDiff = diff
                closestWrIndex = i
            }
        })

        // Find closest RR index
        let closestRrIndex = 0
        let minRrDiff = Infinity
        rrs.forEach((rr, i) => {
            const diff = Math.abs(rr - currentRR)
            if (diff < minRrDiff) {
                minRrDiff = diff
                closestRrIndex = i
            }
        })

        markPointData = {
            coord: [closestRrIndex, closestWrIndex],
            value: 'TÚ',
            itemStyle: {
                color: '#fff',
                borderColor: '#818cf8',
                borderWidth: 3,
                shadowBlur: 10,
                shadowColor: 'rgba(129, 140, 248, 0.5)'
            }
        }
        currentCell = {
            winRate: winRates[closestWrIndex],
            rr: rrs[closestRrIndex]
        }
    }

    // Quadrant analysis
    const quadrants = {
        topRight: { label: 'Excelente', desc: 'Alta WR, Alto R:R', color: '#4ade80' },
        topLeft: { label: 'Prometedor', desc: 'Alta WR, Bajo R:R', color: '#22d3ee' },
        bottomRight: { label: 'Eficiente', desc: 'Baja WR, Alto R:R', color: '#fbbf24' },
        bottomLeft: { label: 'Riesgoso', desc: 'Baja WR, Bajo R:R', color: '#f87171' }
    }

    const option = {
        tooltip: {
            position: 'top',
            formatter: (params) => {
                const rr = rrs[params.value[0]]
                const wr = winRates[params.value[1]]
                const exp = params.value[2]
                const isGood = exp >= 0.2
                return `
                    <div style="font-weight:bold;margin-bottom:6px;font-size:1rem;border-bottom:1px solid #444;padding-bottom:6px">
                        Esperanza Matemática
                    </div>
                    <div style="display:grid;grid-template-columns:auto auto;gap:4px 20px;font-size:0.85rem">
                        <span style="color:#9ca3af">Esperanza:</span>
                        <span style="font-weight:bold;color:${isGood ? '#4ade80' : '#f87171'}">${exp.toFixed(3)}R</span>
                        <span style="color:#9ca3af">Win Rate:</span>
                        <span style="font-weight:bold">${(wr * 100).toFixed(0)}%</span>
                        <span style="color:#9ca3af">R:R:</span>
                        <span style="font-weight:bold">${rr}:1</span>
                        <span style="color:#9ca3af">Resultado:</span>
                        <span style="color:${isGood ? '#4ade80' : '#f87171'}">${isGood ? '✓ Rentable' : '✗ No rentable'}</span>
                    </div>
                `
            },
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            borderColor: '#334155',
            textStyle: { color: '#e2e8f0' },
            padding: 12,
            extraCssText: 'box-shadow: 0 4px 20px rgba(0,0,0,0.4);border-radius:8px;'
        },
        grid: {
            height: '65%',
            top: '15%',
            left: '15%',
            right: '8%',
            bottom: '15%'
        },
        xAxis: {
            type: 'category',
            data: rrs.map(r => `${r}:1`),
            name: 'Ratio Riesgo:Beneficio',
            nameLocation: 'middle',
            nameGap: 35,
            splitArea: { show: true },
            axisLabel: { color: '#94a3b8', fontSize: 10 },
            axisLine: { lineStyle: { color: '#334155' } }
        },
        yAxis: {
            type: 'category',
            data: winRates.map(w => `${(w * 100).toFixed(0)}%`),
            name: 'Win Rate',
            nameLocation: 'middle',
            nameGap: 50,
            splitArea: { show: true },
            axisLabel: { color: '#94a3b8', fontSize: 10 },
            axisLine: { lineStyle: { color: '#334155' } }
        },
        visualMap: {
            min: -1,
            max: 2,
            calculable: false,
            orient: 'horizontal',
            left: 'center',
            bottom: '2%',
            inRange: {
                color: ['#ef4444', '#fb923c', '#fde047', '#86efac', '#22c55e']
            },
            textStyle: { color: '#94a3b8' },
            formatter: (val) => `${val.toFixed(1)}R`
        },
        series: [{
            name: 'Esperanza',
            type: 'heatmap',
            data: data,
            label: {
                show: true,
                color: '#1e293b',
                fontWeight: 'bold',
                fontSize: 10,
                formatter: (p) => `${p.value[2].toFixed(1)}R`
            },
            itemStyle: {
                borderColor: '#0f172a',
                borderWidth: 2
            },
            emphasis: {
                itemStyle: {
                    shadowBlur: 10,
                    shadowColor: 'rgba(0, 0, 0, 0.5)'
                }
            },
            markPoint: markPointData ? {
                data: [markPointData],
                symbol: 'circle',
                symbolSize: 50,
                label: {
                    color: '#1e293b',
                    fontWeight: 'bold',
                    fontSize: 12,
                    formatter: 'TÚ'
                }
            } : undefined
        }]
    }

    return { option, currentCell, quadrants }
  }, [currentWinRate, currentRR])

  const getQuadrant = (wr, rr) => {
    if (!wr || !rr) return null
    const highWR = wr >= 0.5
    const highRR = rr >= 2
    if (highWR && highRR) return quadrants.topRight
    if (highWR && !highRR) return quadrants.topLeft
    if (!highWR && highRR) return quadrants.bottomRight
    return quadrants.bottomLeft
  }

  const currentQuadrant = getQuadrant(currentCell?.winRate, currentCell?.rr)

  return (
    <VStack spacing={4} align="stretch">
        <Box p={4} bg="blackAlpha.400" borderRadius="xl" border="1px solid" borderColor="gray.700">
            <Text fontSize="md" fontWeight="bold" mb={3} textAlign="center" color="white">
                Matriz de Esperanza Matemática
            </Text>
            <BaseEChart option={option} height="350px" />
        </Box>

        {currentCell && (
            <MotionBox
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                p={4}
                bg="blackAlpha.400"
                borderRadius="xl"
                border="2px solid"
                borderColor={currentQuadrant?.color || 'gray.600'}
            >
                <HStack justify="space-between" align="center">
                    <VStack align="start" spacing={1}>
                        <Text fontSize="sm" color="gray.400">Tu Sistema Actual</Text>
                        <HStack spacing={3}>
                            <Badge colorScheme="purple" variant="subtle" fontSize="sm" px={2} py={1}>
                                WR: {(currentCell.winRate * 100).toFixed(0)}%
                            </Badge>
                            <Badge colorScheme="blue" variant="subtle" fontSize="sm" px={2} py={1}>
                                R:R: {currentCell.rr}:1
                            </Badge>
                        </HStack>
                    </VStack>
                    <VStack align="end" spacing={1}>
                        <Badge
                            px={3}
                            py={1}
                            borderRadius="full"
                            bg={`${currentQuadrant?.color}20`}
                            color={currentQuadrant?.color}
                            fontWeight="bold"
                        >
                            {currentQuadrant?.label}
                        </Badge>
                        <Text fontSize="xs" color="gray.400">
                            {currentQuadrant?.desc}
                        </Text>
                    </VStack>
                </HStack>
            </MotionBox>
        )}
    </VStack>
  )
}
