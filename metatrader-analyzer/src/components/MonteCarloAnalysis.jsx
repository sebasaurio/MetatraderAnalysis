import React, { useState, useEffect, useRef } from 'react'
import { Box, Button, Heading, Text, SimpleGrid, VStack, HStack, Spinner, Badge, Flex, Input } from '@chakra-ui/react'
import { BaseEChart } from './charts/BaseEChart'
import Card from './ui/Card'

export default function MonteCarloAnalysis({ trades = [] }) {
  const [simulations, setSimulations] = useState(null)
  const [running, setRunning] = useState(false)
  const [numSims, setNumSims] = useState(500) // 500 simulaciones por defecto
  const workerRef = useRef(null)

  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/analysis.worker.js', import.meta.url), { type: 'module' })
    
    workerRef.current.onmessage = (e) => {
        if (e.data.type === 'MONTE_CARLO') {
            setSimulations(e.data.result)
            setRunning(false)
        }
    }

    return () => {
        workerRef.current.terminate()
    }
  }, [])

  const runSimulation = () => {
    if (!trades.length) return
    setRunning(true)
    
    workerRef.current.postMessage({
        type: 'MONTE_CARLO',
        payload: { trades, numSims }
    })
  }

  if (!trades.length) return null

  return (
    <Card title="Análisis de Monte Carlo (Robustez)">
      <VStack spacing={8} align="stretch">
        <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
          <Box>
            <Text fontWeight="bold" fontSize="md">
              Simulaciones
            </Text>
            <Input 
              type="number" 
              value={numSims} 
              onChange={(e) => setNumSims(Number(e.target.value))}
              min={100} 
              max={10000} 
              step={100}
              placeholder="Ej: 500"
            />
            <Text fontSize="xs" color="gray.500" mt={1}>
                Reordenamientos aleatorios para estimar robustez y riesgo (100 - 10000).
            </Text>
          </Box>
          <Button 
            size="sm" 
            colorScheme="blue" 
            onClick={runSimulation} 
            isLoading={running}
            loadingText="Simulando..."
            minW="150px"
          >
            Ejecutar Simulación
          </Button>
        </Flex>

        {simulations && (
          <>
            <SimpleGrid columns={{ base: 1, md: 3 }} gap={4}>
              <Box p={4} bg="whiteAlpha.50" borderRadius="md">
                <Text fontSize="xs" color="gray.400">Max Drawdown (Original)</Text>
                <Text fontSize="lg" fontWeight="bold" color="red.300">
                  {simulations.stats.original.maxDd.toFixed(2)}
                </Text>
              </Box>
              <Box p={4} bg="whiteAlpha.50" borderRadius="md">
                <Text fontSize="xs" color="gray.400">Max Drawdown (95% Confianza)</Text>
                <Text fontSize="lg" fontWeight="bold" color="red.400">
                  {simulations.stats.p95Dd.toFixed(2)}
                </Text>
                <Text fontSize="xs" color="gray.500">
                  El 95% de los casos tienen un DD menor a esto.
                </Text>
              </Box>
              <Box p={4} bg="whiteAlpha.50" borderRadius="md">
                <Text fontSize="xs" color="gray.400">Beneficio Esperado (Mediana)</Text>
                <Text fontSize="lg" fontWeight="bold" color="green.300">
                  {simulations.stats.medianProfit.toFixed(2)}
                </Text>
              </Box>
            </SimpleGrid>

            <Box height="300px" width="100%">
              <BaseEChart option={{
                tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'cross' }
                },
                grid: { left: 40, right: 20, top: 20, bottom: 20 },
                xAxis: { type: 'category', data: simulations.chartData.map(d => d.index), show: false },
                yAxis: { 
                    type: 'value', 
                    splitLine: { lineStyle: { color: '#333' } },
                    axisLabel: { color: '#666' }
                },
                series: [
                    // Simulations (first 20)
                    ...Array.from({ length: 20 }).map((_, i) => ({
                        name: `Sim ${i}`,
                        type: 'line',
                        data: simulations.chartData.map(d => d[`sim${i}`]),
                        lineStyle: { width: 1, opacity: 0.05, color: '#FFFFFF' },
                        symbol: 'none',
                        silent: true // optimization
                    })),
                    // Original
                    {
                        name: 'Original',
                        type: 'line',
                        data: simulations.chartData.map(d => d.original),
                        lineStyle: { width: 2, color: '#3182CE' },
                        symbol: 'none'
                    }
                ]
              }} height="100%" />
            </Box>

            <SimpleGrid columns={2} gap={4} fontSize="sm">
              <Box>
                 <Text fontWeight="bold" mb={2}>Escenarios de Drawdown</Text>
                 <HStack justify="space-between">
                   <Text color="gray.400">Optimista (5%):</Text>
                   <Text>{simulations.stats.p05Dd.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Medio (50%):</Text>
                   <Text>{simulations.stats.medianDd.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Pesimista (95%):</Text>
                   <Text color="red.300">{simulations.stats.p95Dd.toFixed(2)}</Text>
                 </HStack>
              </Box>
              <Box>
                 <Text fontWeight="bold" mb={2}>Escenarios de Beneficio</Text>
                 <HStack justify="space-between">
                   <Text color="gray.400">Pesimista (5%):</Text>
                   <Text>{simulations.stats.p05Profit.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Medio (50%):</Text>
                   <Text>{simulations.stats.medianProfit.toFixed(2)}</Text>
                 </HStack>
                 <HStack justify="space-between">
                   <Text color="gray.400">Optimista (95%):</Text>
                   <Text color="green.300">{simulations.stats.p95Profit.toFixed(2)}</Text>
                 </HStack>
              </Box>
            </SimpleGrid>
          </>
        )}
      </VStack>
    </Card>
  )
}
