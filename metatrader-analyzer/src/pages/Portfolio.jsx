import React, { useMemo, useRef, useEffect, useState } from 'react'
import { Box, Flex, Heading, Text, SimpleGrid, Badge, Table, Button, Spinner } from '@chakra-ui/react'
import { useStore } from '../store/useStore'
import { selectFilteredTrades } from '../features/trades/selectors'
import { computeStats } from '../features/strategy/selectors'
import Card from '../components/ui/Card'
import { EChartsEquityRaceChart } from '../components/charts'
import { EChartsCorrelationMatrix } from '../components/charts'
import { EChartsEfficientFrontier } from '../components/charts'
import FilterBar from '../components/FilterBar'
import { formatCurrency } from '../shared/config/format'

export default function Portfolio() {
  const { trades, filters, selectedStrategies } = useStore()
  const allTrades = useMemo(() => selectFilteredTrades(trades, filters, []), [trades, filters])
  const stats = useMemo(() => computeStats(allTrades), [allTrades])
  const workerRef = useRef(null)
  const [frontierData, setFrontierData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url), { type: 'module' })
    workerRef.current.onmessage = (e) => {
      if (e.data.type === 'EFFICIENT_FRONTIER_RESULT' && e.data.success) {
        setFrontierData(e.data.result)
        setIsLoading(false)
      }
    }
    return () => workerRef.current?.terminate()
  }, [])

  useEffect(() => {
    if (stats.length >= 2 && workerRef.current) {
      setIsLoading(true)
      workerRef.current.postMessage({
        type: 'RUN_EFFICIENT_FRONTIER',
        payload: {
          trades: allTrades,
          strategies: stats.map(s => s.strategy)
        }
      })
    }
  }, [allTrades, stats])

  // Correlation data
  const selectedForCorr = selectedStrategies.length >= 2 ? selectedStrategies : stats.slice(0, 4).map(s => s.strategy)
  const corrTrades = useMemo(() => allTrades.filter(t => selectedForCorr.includes(t.strategy)), [allTrades, selectedForCorr])

  // Equity race chart
  const raceData = useMemo(() => {
    return stats.slice(0, 10).map(s => {
      const stratTrades = allTrades.filter(t => t.strategy === s.strategy)
        .sort((a, b) => new Date(a.closeTime || a.openTime) - new Date(b.closeTime || b.openTime))
      let cum = 0
      return {
        name: s.strategy,
        data: stratTrades.map(t => {
          cum += t.netProfit || 0
          return cum
        })
      }
    })
  }, [stats, allTrades])

  if (stats.length === 0) {
    return (
      <Box p={6}>
        <Heading size="lg" color="white" mb={6}>Portfolio Analytics</Heading>
        <Card>
          <Text color="gray.400" textAlign="center" p={8}>
            Sube un CSV para ver el análisis de portfolio multi-bot.
          </Text>
        </Card>
      </Box>
    )
  }

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Heading size="lg" color="white">Portfolio Analytics</Heading>
        <FilterBar />
      </Flex>

      {/* Comparative Table */}
      <Card title="Comparativa de Bots/Estrategias" mb={6}>
        <Table.Root size="sm" variant="simple">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader color="gray.400">Bot</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Total</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Sharpe (Anual.)</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Max DD</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Win Rate</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Profit Factor</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Expectancy</Table.ColumnHeader>
              <Table.ColumnHeader color="gray.400" isNumeric>Kelly %</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {stats.map(s => (
              <Table.Row key={s.strategy}>
                <Table.Cell fontWeight="bold">{s.strategy}</Table.Cell>
                <Table.Cell isNumeric color={s.totalNet >= 0 ? 'green.300' : 'red.300'}>
                  {formatCurrency(s.totalNet)}
                </Table.Cell>
                <Table.Cell isNumeric color={s.sharpeAnnualized > 1 ? 'green.300' : s.sharpeAnnualized > 0 ? 'yellow.300' : 'red.300'}>
                  {s.sharpeAnnualized.toFixed(2)}
                </Table.Cell>
                <Table.Cell isNumeric color="red.300">
                  {formatCurrency(-s.maxDdAbs)}
                </Table.Cell>
                <Table.Cell isNumeric>{(s.winRate * 100).toFixed(1)}%</Table.Cell>
                <Table.Cell isNumeric>{s.profitFactor.toFixed(2)}</Table.Cell>
                <Table.Cell isNumeric>{formatCurrency(s.expectancy)}</Table.Cell>
                <Table.Cell isNumeric>
                  <Badge colorScheme={s.kellyPct > 0 ? 'green' : 'red'}>
                    {(s.kellyPct * 100).toFixed(1)}%
                  </Badge>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Card>

      {/* Equity Race */}
      <Card title="Carrera de Equidad (Top 10)" mb={6}>
        {raceData.length > 0 ? (
          <EChartsEquityRaceChart trades={allTrades} selectedStrategies={stats.slice(0, 10).map(s => s.strategy)} />
        ) : (
          <Text color="gray.500" textAlign="center" p={4}>Sin datos</Text>
        )}
      </Card>

      {/* Correlation Matrix */}
      <Card title="Correlación entre Bots" mb={6}>
        <EChartsCorrelationMatrix trades={corrTrades} selectedStrategies={selectedForCorr} />
      </Card>

      {/* Efficient Frontier */}
      <Card title="Efficient Frontier (Markowitz con Covarianza)">
        {isLoading ? (
          <Flex justify="center" align="center" minH="300px">
            <Spinner size="xl" color="blue.500" />
            <Text ml={4} color="gray.400">Calculando frontera eficiente...</Text>
          </Flex>
        ) : frontierData && frontierData.length > 0 ? (
          <Box>
            <Text fontSize="sm" color="gray.400" mb={4}>
              {frontierData.length} simulaciones de portfolio. Cada punto = una combinación de pesos.
              Puntos más arriba = mayor retorno, más a la izquierda = menor riesgo.
            </Text>
            <EChartsEfficientFrontier data={frontierData} height="350px" />
            <SimpleGrid columns={3} gap={4} mt={4}>
              <Box bg="gray.900" p={4} borderRadius="md">
                <Text fontSize="sm" color="gray.400">Portfolios Simulados</Text>
                <Text fontSize="xl" fontWeight="bold">{frontierData.length}</Text>
              </Box>
              <Box bg="gray.900" p={4} borderRadius="md">
                <Text fontSize="sm" color="gray.400">Mejor Sharpe Ratio</Text>
                <Text fontSize="xl" fontWeight="bold" color="green.300">
                  {Math.max(...frontierData.map(p => p.sharpe)).toFixed(2)}
                </Text>
              </Box>
              <Box bg="gray.900" p={4} borderRadius="md">
                <Text fontSize="sm" color="gray.400">Mejor Retorno</Text>
                <Text fontSize="xl" fontWeight="bold" color="blue.300">
                  {formatCurrency(Math.max(...frontierData.map(p => p.return)))}
                </Text>
              </Box>
            </SimpleGrid>
          </Box>
        ) : (
          <Text color="gray.500" textAlign="center" p={4}>
            Se necesitan al menos 2 estrategias para calcular la frontera eficiente.
          </Text>
        )}
      </Card>
    </Box>
  )
}
