import React, { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import Card from '../components/ui/Card'
import FilterBar from '../components/FilterBar'
import StrategyKpiCards from '../components/StrategyKpiCards'
import MetricsSummary from '../components/MetricsSummary'
import StrategyReport from '../components/StrategyReport'
import { selectFilteredTrades } from '../features/trades/selectors'
import StrategyBenchmark from '../components/StrategyBenchmark'
import { Box, Flex, Heading, Text, SimpleGrid } from '@chakra-ui/react'
import {
  EChartsEquityComparison,
  EChartsUnderwaterComparison,
  EChartsMonthlyPerformance,
  EChartsReturnsHistogram,
  EChartsDurationReturnScatter,
  EChartsWeekHourPerformance,
  EChartsStrategyDispersion,
  EChartsStrategyCorrelation,
  EChartsRollingMetrics,
} from '../components/charts'

const CHARTS = {
  equity: { title: 'Equity', Comp: EChartsEquityComparison },
  underwater: { title: 'Drawdown', Comp: EChartsUnderwaterComparison },
  monthly: { title: 'Rendimiento Mensual', Comp: EChartsMonthlyPerformance },
  histogram: { title: 'Histograma de Retornos', Comp: EChartsReturnsHistogram },
  duration: { title: 'Duración vs Retorno', Comp: EChartsDurationReturnScatter },
  weekhour: { title: 'Performance por Día y Hora', Comp: EChartsWeekHourPerformance },
  dispersion: { title: 'Dispersión de Retornos', Comp: EChartsStrategyDispersion },
  correlation: { title: 'Matriz de Correlación', Comp: EChartsStrategyCorrelation },
  rolling: { title: 'Métricas Rodantes', Comp: EChartsRollingMetrics },
  benchmark: { title: 'Benchmarking', Comp: StrategyBenchmark },
}

export default function ChartRoute() {
  const { section } = useParams()
  const cfg = CHARTS[section]
  const {
    trades,
    filters,
    selectedStrategies,
    setFilters,
    setSelectedStrategies,
  } = useStore()

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])
  const allStrategiesTrades = useMemo(() => selectFilteredTrades(trades, filters, []), [trades, filters])

  if (!cfg) {
    return (
      <Box p={6} textAlign="center">
        <Heading size="md">Gráfico no encontrado</Heading>
        <Text>Revisa el menú de Gráficos.</Text>
      </Box>
    )
  }

  const { title, Comp } = cfg

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Heading size="lg" color="white">Gráficos · {title}</Heading>
        <FilterBar />
      </Flex>

      <StrategyKpiCards
        trades={allStrategiesTrades}
        selectedStrategies={selectedStrategies}
        onSelectStrategies={setSelectedStrategies}
      />

      <Box mt={6}>
        <MetricsSummary trades={filteredTrades} />
      </Box>

      <SimpleGrid columns={{ base: 1 }} gap={5} mt={5}>
        <Card title="Reporte por Estrategia" style={{ padding: '16px' }}>
          <StrategyReport
            trades={allStrategiesTrades}
            selected={selectedStrategies}
            onSelectStrategies={setSelectedStrategies}
          />
        </Card>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1 }} gap={5} mt={5}>
        <Card title={title} style={{ padding: '20px' }}>
          <Comp trades={section === 'benchmark' ? allStrategiesTrades : filteredTrades} selectedStrategies={selectedStrategies} />
        </Card>
      </SimpleGrid>
    </Box>
  )
}
