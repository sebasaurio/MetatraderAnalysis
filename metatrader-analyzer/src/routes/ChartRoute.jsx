import React, { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'
import Card from '../components/ui/Card'
import Filters from '../components/Filters'
import StrategyKpiCards from '../components/StrategyKpiCards'
import MetricsSummary from '../components/MetricsSummary'
import StrategyReport from '../components/StrategyReport'
import { selectFilteredTrades } from '../features/trades/selectors'
import StrategyBenchmark from '../components/StrategyBenchmark'
import {
  EquityChart,
  UnderwaterChart,
  MonthlyPerformance,
  ReturnsHistogram,
  DurationReturnScatter,
  WeekHourPerformance,
  StrategyDispersion,
  StrategyCorrelation,
  RollingMetrics,
} from '../components/charts'

const CHARTS = {
  equity: { title: 'Equity', Comp: EquityChart },
  underwater: { title: 'Underwater', Comp: UnderwaterChart },
  monthly: { title: 'Monthly Performance', Comp: MonthlyPerformance },
  histogram: { title: 'Returns Histogram', Comp: ReturnsHistogram },
  duration: { title: 'Duration vs Return', Comp: DurationReturnScatter },
  weekhour: { title: 'Performance por día y hora', Comp: WeekHourPerformance },
  dispersion: { title: 'Returns Dispersion', Comp: StrategyDispersion },
  correlation: { title: 'Correlation Matrix', Comp: StrategyCorrelation },
  rolling: { title: 'Rolling Metrics', Comp: RollingMetrics },
  benchmark: { title: 'Benchmarking de Estrategias', Comp: StrategyBenchmark },
}

export default function ChartRoute() {
  const { section } = useParams()
  const cfg = CHARTS[section]
  const {
    trades,
    filters,
    headers,
    rawByTicket,
    selectedStrategies,
    setFilters,
    setSelectedStrategies,
  } = useStore()

  const symbols = useMemo(() => {
    const s = new Set(trades.map(t => t.symbol).filter(Boolean))
    return Array.from(s).sort()
  }, [trades])

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  if (!cfg) {
  return <div className="panel panel--flat"><h2>Gráfico no encontrado</h2><p>Revisa el menú de Gráficos.</p></div>
  }

  const { title, Comp } = cfg

  return (
    <>
      <header className="header">
        <h1>Gráficos · {title}</h1>
      </header>

      <StrategyKpiCards
        trades={filteredTrades}
        selectedStrategies={selectedStrategies}
        onSelectStrategies={setSelectedStrategies}
      />
      <MetricsSummary trades={filteredTrades} />

      <div className="charts-rows">
        <Card title="Filtros">
          <Filters symbols={symbols} filters={filters} onChange={setFilters} />
        </Card>

        <Card title="Reporte por Estrategia">
          <StrategyReport
            trades={filteredTrades}
            selected={selectedStrategies}
            onSelectStrategies={setSelectedStrategies}
          />
        </Card>

        <Card title={title}>
          <Comp trades={filteredTrades} selectedStrategies={selectedStrategies} />
        </Card>
      </div>
    </>
  )
}