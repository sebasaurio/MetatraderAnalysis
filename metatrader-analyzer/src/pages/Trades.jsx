import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import MonthlyTradesCalendar from '../components/MonthlyTradesCalendar'
import TradesTable from '../components/TradesTable'
import { selectFilteredTrades } from '../features/trades/selectors'
import FilterBar from '../components/FilterBar'
import { Box, Flex, Heading } from '@chakra-ui/react'

export default function Trades() {
  const { trades, headers, rawByTicket, filters, setFilters, selectedStrategies } = useStore()

  const filteredTrades = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Heading size="lg" color="white">Trades</Heading>
        <FilterBar />
      </Flex>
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
