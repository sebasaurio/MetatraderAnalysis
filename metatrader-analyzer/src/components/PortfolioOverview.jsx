import React, { useMemo } from 'react'
import { Box, SimpleGrid, Text } from '@chakra-ui/react'
import Card from './ui/Card'
import { EChartsEquityCurve } from './charts/EChartsEquityCurve'
import { formatCurrency, formatPercent, formatFloat } from '../shared/config/format'

function computePortfolioStats(trades) {
  if (!trades || trades.length === 0) return null

  const wins = trades.filter(t => (t.netProfit || 0) > 0)
  const losses = trades.filter(t => (t.netProfit || 0) < 0)
  
  const sumWins = wins.reduce((a, b) => a + (b.netProfit || 0), 0)
  const sumLosses = losses.reduce((a, b) => a + (b.netProfit || 0), 0)
  const totalNet = trades.reduce((a, b) => a + (b.netProfit || 0), 0)
  
  const winRate = trades.length ? wins.length / trades.length : 0
  const profitFactor = Math.abs(sumLosses) > 0 ? sumWins / Math.abs(sumLosses) : (sumWins > 0 ? Infinity : 0)
  const expectancy = trades.length ? totalNet / trades.length : 0

  let peak = -Infinity
  let currentEquity = 0
  let maxDd = 0

  const equityData = trades.map((t, i) => {
    currentEquity += (t.netProfit || 0)
    if (currentEquity > peak) peak = currentEquity
    const dd = peak - currentEquity
    if (dd > maxDd) maxDd = dd
    
    return {
      trade: i + 1,
      balance: currentEquity,
      profit: t.netProfit || 0,
      time: new Date(t.closeTime || t.openTime).getTime()
    }
  })

  const pnls = trades.map(t => t.netProfit || 0)
  const mean = expectancy
  const variance = pnls.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / pnls.length
  const stdDev = Math.sqrt(variance)
  const sqn = stdDev > 0 ? (expectancy / stdDev) * Math.sqrt(trades.length) : 0

  return {
    totalNet,
    winRate,
    profitFactor,
    expectancy,
    maxDd,
    sqn,
    tradesCount: trades.length,
    equityData
  }
}

export default function PortfolioOverview({ trades }) {
  const stats = useMemo(() => computePortfolioStats(trades), [trades])

  if (!stats) return null

  return (
    <Box mb={6}>
      <Card title="Resumen de Portafolio Combinado" mb={6}>
        <SimpleGrid columns={{ base: 2, md: 3, lg: 6 }} gap={4} mb={6}>
          <Box p={4} bg="whiteAlpha.50" borderRadius="md">
            <Box>
              <Text fontSize="sm" color="gray.400">Net Profit</Text>
              <Text fontSize="2xl" fontWeight="semibold" color={stats.totalNet >= 0 ? 'green.300' : 'red.300'}>
                {formatCurrency(stats.totalNet)}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {stats.tradesCount} trades
              </Text>
            </Box>
          </Box>
          
          <Box p={4} bg="whiteAlpha.50" borderRadius="md">
            <Box>
              <Text fontSize="sm" color="gray.400">Profit Factor</Text>
              <Text fontSize="2xl" fontWeight="semibold">
                {formatFloat(stats.profitFactor)}
              </Text>
            </Box>
          </Box>

          <Box p={4} bg="whiteAlpha.50" borderRadius="md">
            <Box>
              <Text fontSize="sm" color="gray.400">Win Rate</Text>
              <Text fontSize="2xl" fontWeight="semibold">
                {formatPercent(stats.winRate)}
              </Text>
            </Box>
          </Box>

          <Box p={4} bg="whiteAlpha.50" borderRadius="md">
            <Box>
              <Text fontSize="sm" color="gray.400">Max DD ($)</Text>
              <Text fontSize="2xl" fontWeight="semibold" color="red.300">
                ${formatFloat(stats.maxDd)}
              </Text>
            </Box>
          </Box>

          <Box p={4} bg="whiteAlpha.50" borderRadius="md">
            <Box>
              <Text fontSize="sm" color="gray.400">Expectancy</Text>
              <Text fontSize="2xl" fontWeight="semibold">
                {formatCurrency(stats.expectancy)}
              </Text>
            </Box>
          </Box>

          <Box p={4} bg="whiteAlpha.50" borderRadius="md">
            <Box>
              <Text fontSize="sm" color="gray.400">SQN Score</Text>
              <Text fontSize="2xl" fontWeight="semibold" color={stats.sqn > 2 ? 'green.300' : stats.sqn > 1 ? 'yellow.300' : 'red.300'}>
                {formatFloat(stats.sqn)}
              </Text>
              <Text fontSize="xs" color="gray.500">
                 {stats.sqn > 5 ? 'Holy Grail' : stats.sqn > 2 ? 'Excellent' : stats.sqn > 1.6 ? 'Average' : 'Poor'}
              </Text>
            </Box>
          </Box>
        </SimpleGrid>

        <Box h="300px">
          <EChartsEquityCurve data={stats.equityData} />
        </Box>
      </Card>
    </Box>
  )
}
