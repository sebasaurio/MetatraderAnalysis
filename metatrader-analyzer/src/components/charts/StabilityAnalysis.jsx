import React, { useMemo } from 'react'
import { Box, Text, Table, Badge, SimpleGrid } from '@chakra-ui/react'
import { formatCurrency, formatPercent } from '../../shared/config/format'

export default function StabilityAnalysis({ trades }) {
  const analysis = useMemo(() => {
    if (!trades || trades.length < 20) return null

    // Ensure chronological order
    const sorted = [...trades].sort((a, b) => (a.closeTime || 0) - (b.closeTime || 0))
    const total = sorted.length
    const mid = Math.floor(total / 2)

    const firstHalf = sorted.slice(0, mid)
    const secondHalf = sorted.slice(mid)

    const calcMetrics = (subset) => {
        const count = subset.length
        if (count === 0) return { net: 0, pf: 0, wr: 0, avg: 0 }
        
        const wins = subset.filter(t => (t.netProfit || 0) > 0)
        const losses = subset.filter(t => (t.netProfit || 0) < 0)
        const net = subset.reduce((acc, t) => acc + (t.netProfit || 0), 0)
        const grossWin = wins.reduce((acc, t) => acc + (t.netProfit || 0), 0)
        const grossLoss = Math.abs(losses.reduce((acc, t) => acc + (t.netProfit || 0), 0))
        
        return {
            net,
            pf: grossLoss > 0 ? grossWin / grossLoss : 100,
            wr: wins.length / count,
            avg: net / count,
            count
        }
    }

    const m1 = calcMetrics(firstHalf)
    const m2 = calcMetrics(secondHalf)

    return { m1, m2 }
  }, [trades])

  if (!analysis) return null

  const { m1, m2 } = analysis
  
  const getDelta = (curr, prev) => {
      if (!prev) return 0
      return (curr - prev) / Math.abs(prev)
  }

  const renderRow = (label, v1, v2, formatFn, inverse = false) => {
      const delta = getDelta(v2, v1)
      const isGood = inverse ? delta < 0 : delta >= -0.1 // Tolerance of -10%
      const color = isGood ? 'green' : delta < -0.3 ? 'red' : 'yellow'
      
      return (
          <Table.Row>
              <Table.Cell fontWeight="medium">{label}</Table.Cell>
              <Table.Cell textAlign="right" color="gray.400">{formatFn(v1)}</Table.Cell>
              <Table.Cell textAlign="right" fontWeight="bold">{formatFn(v2)}</Table.Cell>
              <Table.Cell textAlign="right">
                  <Badge colorScheme={color} variant="subtle">
                      {delta > 0 ? '+' : ''}{(delta * 100).toFixed(1)}%
                  </Badge>
              </Table.Cell>
          </Table.Row>
      )
  }

  return (
    <Box p={4} bg="var(--panel)" borderRadius="lg" border="1px solid" borderColor="var(--border)">
      <Text fontSize="md" fontWeight="bold" mb={2}>Análisis de Estabilidad (Alpha Decay)</Text>
      <Text fontSize="xs" color="gray.500" mb={4}>
         Comparación del rendimiento entre la primera mitad ({analysis.m1.count} trades) y la segunda mitad ({analysis.m2.count} trades) de la historia.
         Una caída drástica en la 2da mitad indica que la estrategia podría estar degradándose.
      </Text>

      <Table.Root size="sm" variant="simple">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Métrica</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="right">1ª Mitad</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="right">2ª Mitad (Reciente)</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="right">Cambio</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
           {renderRow('Net Profit', m1.net, m2.net, formatCurrency)}
           {renderRow('Profit Factor', m1.pf, m2.pf, (v) => v.toFixed(2))}
           {renderRow('Win Rate', m1.wr, m2.wr, formatPercent)}
           {renderRow('Esperanza (Avg Trade)', m1.avg, m2.avg, formatCurrency)}
        </Table.Body>
      </Table.Root>
    </Box>
  )
}
