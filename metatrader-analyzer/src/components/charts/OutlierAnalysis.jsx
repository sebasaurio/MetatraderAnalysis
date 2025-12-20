import React, { useMemo } from 'react'
import { Box, Text, VStack, HStack, SimpleGrid, Table, Badge } from '@chakra-ui/react'
import { formatCurrency } from '../../shared/config/format'

export default function OutlierAnalysis({ trades }) {
  const analysis = useMemo(() => {
    if (!trades || trades.length === 0) return null

    // 1. Sort by Net Profit (High to Low)
    const sortedTrades = [...trades].sort((a, b) => (b.netProfit || 0) - (a.netProfit || 0))
    const totalTrades = sortedTrades.length
    
    // Function to calculate stats for a subset
    const calcStats = (subset) => {
        const net = subset.reduce((acc, t) => acc + (t.netProfit || 0), 0)
        const count = subset.length
        const avg = count > 0 ? net / count : 0
        
        // SQN approx
        // Note: Full SQN requires stdDev calculation, which is heavy. 
        // We'll calculate a simplified version or full if performance allows.
        // Let's do full for accuracy as N is usually < 10000.
        
        const variance = subset.reduce((sum, t) => sum + Math.pow((t.netProfit || 0) - avg, 2), 0) / count
        const stdDev = Math.sqrt(variance)
        const sqn = stdDev > 0 ? (avg / stdDev) * Math.sqrt(count) : 0
        
        return { net, avg, sqn, count }
    }

    const original = calcStats(sortedTrades)
    
    // Remove Top 1%
    const top1Count = Math.max(1, Math.floor(totalTrades * 0.01))
    const withoutTop1 = calcStats(sortedTrades.slice(top1Count))
    
    // Remove Top 5%
    const top5Count = Math.max(1, Math.floor(totalTrades * 0.05))
    const withoutTop5 = calcStats(sortedTrades.slice(top5Count))

    // Remove Top 10%
    const top10Count = Math.max(1, Math.floor(totalTrades * 0.10))
    const withoutTop10 = calcStats(sortedTrades.slice(top10Count))

    return {
        original,
        withoutTop1,
        withoutTop5,
        withoutTop10,
        top1Count,
        top5Count,
        top10Count
    }
  }, [trades])

  if (!analysis) return null

  const getDeltaColor = (current, original) => {
      const pctChange = (current - original) / Math.abs(original)
      if (pctChange < -0.5) return 'red.500' // Dropped by > 50%
      if (pctChange < -0.2) return 'orange.400'
      return 'gray.200'
  }

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={4} textAlign="center">
        Análisis de Sensibilidad a Outliers (Robustez)
      </Text>
      
      <Table.Root size="sm" variant="simple">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader color="gray.400">Escenario</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" textAlign="right">Net Profit</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" textAlign="right">Esperanza</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" textAlign="right">SQN</Table.ColumnHeader>
            <Table.ColumnHeader color="gray.400" textAlign="right">Impacto</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {/* Original */}
          <Table.Row bg="whiteAlpha.50">
            <Table.Cell fontWeight="bold">Original ({analysis.original.count})</Table.Cell>
            <Table.Cell textAlign="right" color="green.300">{formatCurrency(analysis.original.net)}</Table.Cell>
            <Table.Cell textAlign="right" color="green.300">{formatCurrency(analysis.original.avg)}</Table.Cell>
            <Table.Cell textAlign="right" fontWeight="bold">{analysis.original.sqn.toFixed(2)}</Table.Cell>
            <Table.Cell textAlign="right">-</Table.Cell>
          </Table.Row>

          {/* No Top 1% */}
          <Table.Row>
            <Table.Cell>Sin Top 1% (-{analysis.top1Count})</Table.Cell>
            <Table.Cell textAlign="right">{formatCurrency(analysis.withoutTop1.net)}</Table.Cell>
            <Table.Cell textAlign="right">{formatCurrency(analysis.withoutTop1.avg)}</Table.Cell>
            <Table.Cell textAlign="right">{analysis.withoutTop1.sqn.toFixed(2)}</Table.Cell>
            <Table.Cell textAlign="right">
                <Badge colorScheme={analysis.withoutTop1.net > 0 ? 'gray' : 'red'}>
                   {((analysis.withoutTop1.net - analysis.original.net) / analysis.original.net * 100).toFixed(1)}%
                </Badge>
            </Table.Cell>
          </Table.Row>

          {/* No Top 5% */}
          <Table.Row>
            <Table.Cell>Sin Top 5% (-{analysis.top5Count})</Table.Cell>
            <Table.Cell textAlign="right" color={getDeltaColor(analysis.withoutTop5.net, analysis.original.net)}>
                {formatCurrency(analysis.withoutTop5.net)}
            </Table.Cell>
            <Table.Cell textAlign="right">{formatCurrency(analysis.withoutTop5.avg)}</Table.Cell>
            <Table.Cell textAlign="right">{analysis.withoutTop5.sqn.toFixed(2)}</Table.Cell>
            <Table.Cell textAlign="right">
                <Badge colorScheme={analysis.withoutTop5.net > 0 ? 'gray' : 'red'}>
                   {((analysis.withoutTop5.net - analysis.original.net) / analysis.original.net * 100).toFixed(1)}%
                </Badge>
            </Table.Cell>
          </Table.Row>
          
           {/* No Top 10% */}
           <Table.Row>
            <Table.Cell>Sin Top 10% (-{analysis.top10Count})</Table.Cell>
            <Table.Cell textAlign="right" color={getDeltaColor(analysis.withoutTop10.net, analysis.original.net)}>
                {formatCurrency(analysis.withoutTop10.net)}
            </Table.Cell>
            <Table.Cell textAlign="right">{formatCurrency(analysis.withoutTop10.avg)}</Table.Cell>
            <Table.Cell textAlign="right">{analysis.withoutTop10.sqn.toFixed(2)}</Table.Cell>
            <Table.Cell textAlign="right">
                <Badge colorScheme={analysis.withoutTop10.net > 0 ? 'gray' : 'red'}>
                   {((analysis.withoutTop10.net - analysis.original.net) / analysis.original.net * 100).toFixed(1)}%
                </Badge>
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>
      <Text fontSize="xs" color="gray.500" mt={2} textAlign="center">
        * Si el sistema colapsa (se vuelve perdedor o cae drásticamente) al quitar el Top 5%, 
        es probable que esté sobreajustado a unos pocos "Lucky Trades".
      </Text>
    </Box>
  )
}
