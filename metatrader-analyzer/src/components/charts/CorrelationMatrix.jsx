import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Box, Flex, Text, Tooltip } from '@chakra-ui/react'

export default function CorrelationMatrix({ trades, selectedStrategies }) {
  const [matrixData, setMatrixData] = useState(null)
  const workerRef = useRef(null)

  // 1. Group trades by strategy
  const strategies = useMemo(() => {
    if (selectedStrategies && selectedStrategies.length > 0) {
      return selectedStrategies
    }
    const set = new Set()
    trades.forEach(t => { if(t.strategy) set.add(t.strategy) })
    return Array.from(set).sort()
  }, [trades, selectedStrategies])

  useEffect(() => {
    workerRef.current = new Worker(new URL('../../workers/analysis.worker.js', import.meta.url))
    workerRef.current.onmessage = (e) => {
        if (e.data.type === 'CORRELATION_MATRIX') {
            setMatrixData(e.data.result.matrix)
        }
    }
    return () => workerRef.current.terminate()
  }, [])

  useEffect(() => {
    if (!trades.length || strategies.length < 2) {
        setMatrixData(null)
        return
    }
    
    workerRef.current.postMessage({
        type: 'CORRELATION_MATRIX',
        payload: { trades, selectedStrategies: strategies }
    })
  }, [trades, strategies])

  if (!matrixData) {
    return (
      <Flex justify="center" align="center" h="200px" bg="gray.800" borderRadius="md">
        <Text color="gray.500">Selecciona al menos 2 estrategias para ver la correlación.</Text>
      </Flex>
    )
  }

  const getCellColor = (val) => {
    if (val === 1) return 'whiteAlpha.50' // Diagonal (Same strategy)
    
    // Continuous Gradient
    if (val > 0) {
        // Red Gradient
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
