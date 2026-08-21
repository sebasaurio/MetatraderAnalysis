import React, { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import MonthlyTradesCalendar from '../components/MonthlyTradesCalendar'
import TradesTable from '../components/TradesTable'
import { selectFilteredTrades } from '../features/trades/selectors'
import FilterBar from '../components/FilterBar'
import { Box, Flex, Button, SimpleGrid } from '@chakra-ui/react'
import { EChartsEquityCurve, EChartsTimeDistribution, EChartsDurationScatter } from '../components/charts'
import PageHeader from '../components/ui/PageHeader'

export default function Trades() {
  const { trades, headers, rawByTicket, filters, setFilters, selectedStrategies } = useStore()
  const [showAnalytics, setShowAnalytics] = useState(false)

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  const equityData = useMemo(() => {
    const sorted = [...filteredTrades].sort((a, b) => {
      const tA = a.closeTime || a.openTime
      const tB = b.closeTime || b.openTime
      return (tA && tB) ? (tA - tB) : 0
    })

    let runningTotal = 0
    return sorted.map(t => {
      runningTotal += Number(t.netProfit || 0)
      return {
        time: t.closeTime || t.openTime,
        balance: runningTotal
      }
    })
  }, [filteredTrades])

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <PageHeader
          title="Trades"
          actions={
            <Button size="sm" onClick={() => setShowAnalytics(!showAnalytics)} variant={showAnalytics ? 'solid' : 'outline'} colorScheme="blue">
              {showAnalytics ? 'Ocultar Análisis' : 'Ver Análisis'}
            </Button>
          }
        />
        <FilterBar />
      </Flex>
      
      {showAnalytics && (
          <Box mb={6} display="flex" flexDirection="column" gap={6}>
            <div className="panel" style={{ height: 350 }}>
              <h3 style={{ margin: '0 0 16px', fontSize: '1rem' }}>Curva de Equidad</h3>
              <EChartsEquityCurve data={equityData} height="100%" />
            </div>
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
                <EChartsTimeDistribution trades={filteredTrades} />
                <EChartsDurationScatter trades={filteredTrades} />
            </SimpleGrid>
          </Box>
      )}

      <Box display="grid" gap={6}>
          <MonthlyTradesCalendar
            trades={filteredTrades}
            onFilterByDate={(ds) => setFilters({ ...filters, start: ds, end: ds })}
          />
          <Box overflowX="auto">
            <TradesTable trades={filteredTrades} headers={headers} rawByTicket={rawByTicket} />
          </Box>
      </Box>
    </Box>
  )
}
