import React, { useMemo } from 'react'
import { Box, Flex, Text, SimpleGrid, GridItem, Tooltip } from '@chakra-ui/react'

function getDayKey(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  return d.toISOString().split('T')[0]
}

function calculateCorrelation(vecA, vecB) {
  const n = vecA.length
  if (n < 2) return 0
  
  const meanA = vecA.reduce((a, b) => a + b, 0) / n
  const meanB = vecB.reduce((a, b) => a + b, 0) / n
  
  let num = 0
  let denA = 0
  let denB = 0
  
  for (let i = 0; i < n; i++) {
    const da = vecA[i] - meanA
    const db = vecB[i] - meanB
    num += da * db
    denA += da * da
    denB += db * db
  }
  
  if (denA === 0 || denB === 0) return 0
  return num / Math.sqrt(denA * denB)
}

export default function CorrelationMatrix({ trades, selectedStrategies }) {
  // 1. Group trades by strategy
  const strategies = useMemo(() => {
    // If no strategies selected, maybe show top N? 
    // Or just use the ones present in trades if selectedStrategies is empty?
    // Usually selectedStrategies comes from the parent context.
    // If empty, we might want to show all available in 'trades'.
    if (selectedStrategies && selectedStrategies.length > 0) {
      return selectedStrategies
    }
    const set = new Set()
    trades.forEach(t => { if(t.strategy) set.add(t.strategy) })
    return Array.from(set).sort()
  }, [trades, selectedStrategies])

  const matrixData = useMemo(() => {
    if (strategies.length < 2) return null

    // 2. Build Daily PnL Map for each strategy
    const strategyDailyPnL = {} 
    const allDates = new Set()

    strategies.forEach(strat => {
      strategyDailyPnL[strat] = new Map()
    })

    trades.forEach(t => {
      if (!strategies.includes(t.strategy)) return
      const day = getDayKey(t.closeTime || t.openTime)
      if (!day) return
      allDates.add(day)
      
      const current = strategyDailyPnL[t.strategy].get(day) || 0
      strategyDailyPnL[t.strategy].set(day, current + (t.netProfit || 0))
    })

    const sortedDates = Array.from(allDates).sort()
    if (sortedDates.length === 0) return null

    // 3. Create aligned vectors
    const vectors = {}
    strategies.forEach(strat => {
      vectors[strat] = sortedDates.map(date => strategyDailyPnL[strat].get(date) || 0)
    })

    // 4. Calculate Correlation Matrix
    const matrix = []
    for (let i = 0; i < strategies.length; i++) {
      const row = []
      for (let j = 0; j < strategies.length; j++) {
        if (i === j) {
          row.push(1)
        } else if (j < i) {
          // Symmetric
          row.push(matrix[j][i])
        } else {
          const corr = calculateCorrelation(vectors[strategies[i]], vectors[strategies[j]])
          row.push(corr)
        }
      }
      matrix.push(row)
    }
    return matrix
  }, [trades, strategies])

  if (!matrixData) {
    return (
      <Flex justify="center" align="center" h="200px" bg="gray.800" borderRadius="md">
        <Text color="gray.500">Selecciona al menos 2 estrategias para ver la correlación.</Text>
      </Flex>
    )
  }

  // Render Logic
  // We'll use a CSS Grid. 
  // Columns: 1 (Header) + N (Strategies)
  const gridSize = strategies.length + 1
  
  const getCellColor = (val) => {
    if (val === 1) return 'whiteAlpha.50' // Diagonal (Same strategy)
    
    // Continuous Gradient
    // 0 -> Transparent
    // +1 -> Red (Danger/Correlated)
    // -1 -> Green (Hedge/Inverse)
    
    if (val > 0) {
        // Red Gradient
        // 0 -> 0 opacity
        // 1 -> 0.8 opacity
        const opacity = Math.max(0.1, val * 0.9)
        return `rgba(239, 68, 68, ${opacity})` // red.500
    } else {
        // Green Gradient
        const opacity = Math.max(0.1, Math.abs(val) * 0.9)
        return `rgba(16, 185, 129, ${opacity})` // emerald.500
    }
  }

  const getTextColor = (val) => {
      if (Math.abs(val) > 0.4) return 'white'
      return 'gray.400'
  }

  return (
    <Box overflowX="auto">
        <Box display="grid" gridTemplateColumns={`auto repeat(${strategies.length}, minmax(60px, 1fr))`} gap={1}>
            {/* Header Row */}
            <Box></Box> {/* Empty top-left */}
            {strategies.map(s => (
                <Flex key={s} justify="center" align="center" p={2} bg="gray.900">
                    <Text fontSize="xs" fontWeight="bold" noOfLines={1} title={s}>{s.substring(0, 8)}</Text>
                </Flex>
            ))}

            {/* Matrix Rows */}
            {strategies.map((rowStrat, i) => (
                <React.Fragment key={rowStrat}>
                    {/* Row Label */}
                    <Flex justify="flex-end" align="center" p={2} bg="gray.900">
                         <Text fontSize="xs" fontWeight="bold" noOfLines={1} title={rowStrat}>{rowStrat.substring(0, 8)}</Text>
                    </Flex>
                    {/* Cells */}
                    {matrixData[i].map((val, j) => (
                         <Tooltip.Root key={`${i}-${j}`} openDelay={0} closeDelay={0}>
                           <Tooltip.Trigger asChild>
                              <Flex 
                                  justify="center" 
                                  align="center" 
                                  bg={getCellColor(val)} 
                                  border="1px solid" 
                                  borderColor="whiteAlpha.100"
                                  h="40px"
                                  cursor="pointer"
                                  transition="all 0.2s"
                                  _hover={{ zIndex: 10, boxShadow: '0 0 8px rgba(0,0,0,0.5)' }}
                                  title={`${strategies[i]} vs ${strategies[j]}: ${val.toFixed(2)}`}
                              >
                                  <Text fontSize="xs" color={getTextColor(val)}>{val.toFixed(2)}</Text>
                              </Flex>
                           </Tooltip.Trigger>
                           <Tooltip.Positioner>
                              <Tooltip.Content bg="gray.900" color="white" px={3} py={2} borderRadius="md" fontSize="xs" border="1px solid" borderColor="whiteAlpha.300">
                                  <Tooltip.Arrow />
                                  {`${strategies[i]} vs ${strategies[j]}: ${val.toFixed(2)}`}
                              </Tooltip.Content>
                           </Tooltip.Positioner>
                         </Tooltip.Root>
                    ))}
                </React.Fragment>
            ))}
        </Box>
        
        {/* Legend */}
        <Flex mt={4} align="center" justify="flex-end" gap={3}>
            <Text fontSize="xs" color="gray.400">-1 (Hedge)</Text>
            <Box w="100px" h="8px" borderRadius="full" background="linear-gradient(to right, #10b981, transparent, #ef4444)" />
            <Text fontSize="xs" color="gray.400">+1 (Correlacionado)</Text>
        </Flex>
    </Box>
  )
}
