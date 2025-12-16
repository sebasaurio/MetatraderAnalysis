import React, { useMemo } from 'react'
import { useStore } from '../store/useStore'
import Overview from '../components/Overview'
import { selectFilteredTrades, applyWeights } from '../features/trades/selectors'
import FilterBar from '../components/FilterBar'
import { Box, Flex, Heading } from '@chakra-ui/react'

export default function OverviewPage() {
  const { trades, filters, selectedStrategies, strategyWeights } = useStore()

  const filteredByInputs = useMemo(() => selectFilteredTrades(trades, filters, selectedStrategies), [trades, filters, selectedStrategies])
  const weightedTrades = useMemo(() => applyWeights(filteredByInputs, strategyWeights), [filteredByInputs, strategyWeights])

  return (
    <Box p={6}>
      <Flex direction="column" gap={4} mb={6}>
        <Heading size="lg" color="white">Resumen</Heading>
        <FilterBar />
      </Flex>
      <Overview trades={weightedTrades} />
    </Box>
  )
}
