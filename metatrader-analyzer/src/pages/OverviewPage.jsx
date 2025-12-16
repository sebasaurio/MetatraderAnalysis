import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Overview from '../components/Overview'
import { selectFilteredTrades } from '../features/trades/selectors'
import FilterBar from '../components/FilterBar'
import { Box, Flex, Heading } from '@chakra-ui/react'

export default function OverviewPage() {
  const { trades, filters, selectedStrategies } = useStore()

  const filteredByInputs = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Heading size="lg" color="white">Resumen</Heading>
        <FilterBar />
      </Flex>
      <Overview trades={filteredByInputs} />
    </Box>
  )
}
