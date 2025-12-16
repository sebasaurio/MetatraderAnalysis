import React, { useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import MonthlyTradesCalendar from '../components/MonthlyTradesCalendar'
import TradesTable from '../components/TradesTable'
import { selectFilteredTrades } from '../features/trades/selectors'
import FilterBar from '../components/FilterBar'
import { Box, Flex, Heading, Button, SimpleGrid } from '@chakra-ui/react'
import EquityCurve from '../components/charts/EquityCurve'
import TimeDistribution from '../components/charts/TimeDistribution'
import DurationScatter from '../components/charts/DurationScatter'

export default function Trades() {
  const { trades, headers, rawByTicket, filters, setFilters, selectedStrategies } = useStore()
  const [showAnalytics, setShowAnalytics] = useState(false)

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Flex justify="space-between" align="center">
           <Heading size="lg" color="white">Trades</Heading>
           <Button size="sm" onClick={() => setShowAnalytics(!showAnalytics)} variant={showAnalytics ? 'solid' : 'outline'} colorScheme="blue">
             {showAnalytics ? 'Ocultar Análisis' : 'Ver Análisis'}
           </Button>
        </Flex>
        <FilterBar />
      </Flex>
      
      {showAnalytics && (
          <Box mb={6} display="flex" flexDirection="column" gap={6}>
            <EquityCurve trades={filteredTrades} />
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
                <TimeDistribution trades={filteredTrades} />
                <DurationScatter trades={filteredTrades} />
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
